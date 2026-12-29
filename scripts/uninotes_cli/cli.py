"""Unified argparse CLI entrypoint for the UniNotes Phase 2 local toolchain."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Sequence

from .ai_auditor import audit_pdf
from .catalog_manager import (
    CatalogValidationError,
    add_resource_to_catalog,
    load_and_validate_catalog,
)
from .config import DEFAULT_CATALOG_PATH, load_config
from .models import AuditLevel, AuditReport
from .pdf_processor import process_pdf_path

_LEVEL_DISPLAY: dict[AuditLevel, tuple[str, str]] = {
    AuditLevel.GREEN: ("🟢 GREEN", "\033[32m"),
    AuditLevel.YELLOW: ("🟡 YELLOW", "\033[33m"),
    AuditLevel.RED: ("🔴 RED", "\033[31m"),
}
_ANSI_RESET = "\033[0m"


def _configure_utf8_stdout() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass
    if hasattr(sys.stderr, "reconfigure"):
        try:
            sys.stderr.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def _render_audit_report(report: AuditReport, *, as_json: bool = False) -> str:
    if as_json:
        return json.dumps(report.model_dump(mode="json"), ensure_ascii=False, indent=2)

    badge, color = _LEVEL_DISPLAY[report.final_level]
    use_color = sys.stdout.isatty()
    styled_badge = f"{color}{badge}{_ANSI_RESET}" if use_color else badge

    lines = [
        f"=== UniNotes 三色灯初筛报告 ===",
        f"文件：{report.file_path}",
        f"课程：{report.course_name}",
        f"最终判定：{styled_badge}（本地：{report.heuristic_level.value} / AI：{report.ai_level.value if report.ai_level else '未启用'}）",
        f"页面统计：{report.page_count} 页｜横向页占比 {report.landscape_ratio * 100:.1f}%｜平均每页 {report.avg_chars_per_page:.1f} 字符",
    ]
    if report.provider_name:
        lines.append(f"审核模型：{report.provider_name}")
    if report.flagged_pages:
        lines.append(f"可疑页码：{', '.join(str(p) for p in report.flagged_pages)}")
    lines.append("判定说明：")
    for idx, reason in enumerate(report.reasons, start=1):
        lines.append(f"  {idx}. {reason}")
    return "\n".join(lines)


def _cmd_validate_catalog(args: argparse.Namespace) -> int:
    catalog_path = Path(args.catalog)
    try:
        courses = load_and_validate_catalog(catalog_path)
    except (FileNotFoundError, CatalogValidationError) as exc:
        print(f"[ERROR] 校验失败：{exc}", file=sys.stderr)
        return 1

    total_resources = sum(len(c.resources) for c in courses)
    total_tips = sum(len(c.tips) for c in courses)
    print(
        f"[OK] {catalog_path} 校验通过：{len(courses)} 门课程 / {total_resources} 份资料 / {total_tips} 条避坑提示。"
    )
    return 0


def _cmd_audit(args: argparse.Namespace) -> int:
    config = load_config()
    pdf_path = Path(args.pdf_path)
    if not pdf_path.is_file():
        print(f"[ERROR] PDF 文件不存在：{pdf_path}", file=sys.stderr)
        return 1

    report = audit_pdf(
        pdf_path,
        course_name=args.course,
        config=config,
        offline_only=args.offline_only,
        provider_name=args.provider,
    )
    print(_render_audit_report(report, as_json=args.json))
    return 2 if report.final_level == AuditLevel.RED else 0


def _cmd_process_pdf(args: argparse.Namespace) -> int:
    config = load_config()
    footer_text = args.footer if args.footer is not None else config.pdf_footer_text
    font_path = args.font_path if args.font_path is not None else config.pdf_font_path

    try:
        results = process_pdf_path(
            Path(args.input_path),
            Path(args.output),
            footer_text=footer_text,
            font_path=font_path,
        )
    except (FileNotFoundError, ValueError) as exc:
        print(f"[ERROR] 处理失败：{exc}", file=sys.stderr)
        return 1

    print(f"[OK] 已处理 {len(results)} 个 PDF 文件（元数据已清空并叠加防倒卖页脚）：")
    for item in results:
        print(
            f"  - {item.output_path} ({item.page_count} 页, 字体: {item.font_used})"
        )
    return 0


def _cmd_add_resource(args: argparse.Namespace) -> int:
    try:
        course, resource = add_resource_to_catalog(
            catalog_path=Path(args.catalog),
            course_id=args.course_id,
            resource_id=args.resource_id,
            title=args.title,
            resource_type=args.resource_type,
            teacher=args.teacher,
            semester=args.semester,
            file_format=args.file_format,
            storage_key=args.storage_key,
            contributor=args.contributor,
            local_file=Path(args.file) if args.file else None,
            file_size=args.file_size,
            highlight_tag=args.highlight_tag,
            description=args.description,
            course_name=args.course_name,
            college=args.college,
            exam_type=args.exam_type,
            course_code=args.course_code,
        )
    except (FileNotFoundError, ValueError, CatalogValidationError) as exc:
        print(f"[ERROR] 入库失败：{exc}", file=sys.stderr)
        return 1

    print(
        f"[OK] 已写入课程「{course.name}」({course.id})：{resource.title} "
        f"[{resource.id}, {resource.file_size}, 更新于 {resource.updated_at}]"
    )
    return 0


def _cmd_ingest(args: argparse.Namespace) -> int:
    config = load_config()
    pdf_path = Path(args.pdf_path)
    if not pdf_path.is_file():
        print(f"[ERROR] PDF 文件不存在：{pdf_path}", file=sys.stderr)
        return 1

    report = audit_pdf(
        pdf_path,
        course_name=args.course,
        config=config,
        offline_only=args.offline_only,
        provider_name=args.provider,
    )
    print(_render_audit_report(report, as_json=False))

    if report.final_level == AuditLevel.RED and not args.force:
        print(
            "[BLOCKED] 审核结果为 RED，已阻断入库。如人工确认安全，可显式附加 `--force` 重试。",
            file=sys.stderr,
        )
        return 2

    footer_text = args.footer if args.footer is not None else config.pdf_footer_text
    font_path = args.font_path if args.font_path is not None else config.pdf_font_path

    try:
        processed = process_pdf_path(
            pdf_path,
            Path(args.output),
            footer_text=footer_text,
            font_path=font_path,
        )[0]
    except (FileNotFoundError, ValueError) as exc:
        print(f"[ERROR] PDF 处理失败：{exc}", file=sys.stderr)
        return 1

    print(
        f"[OK] 已输出清洗后 PDF：{processed.output_path} ({processed.page_count} 页, 字体: {processed.font_used})"
    )

    if args.update_catalog:
        missing = [
            flag
            for flag, val in (
                ("--course-id", args.course_id),
                ("--resource-id", args.resource_id),
                ("--title", args.title),
                ("--type", args.resource_type),
                ("--teacher", args.teacher),
                ("--semester", args.semester),
                ("--storage-key", args.storage_key),
                ("--contributor", args.contributor),
            )
            if not val
        ]
        if missing:
            print(
                f"[ERROR] 启用 `--update-catalog` 时缺少必需参数：{', '.join(missing)}",
                file=sys.stderr,
            )
            return 1

        try:
            course, resource = add_resource_to_catalog(
                catalog_path=Path(args.catalog),
                course_id=args.course_id,
                resource_id=args.resource_id,
                title=args.title,
                resource_type=args.resource_type,
                teacher=args.teacher,
                semester=args.semester,
                file_format="pdf",
                storage_key=args.storage_key,
                contributor=args.contributor,
                local_file=processed.output_path,
                highlight_tag=args.highlight_tag,
                description=args.description,
                course_name=args.course,
                college=args.college,
                exam_type=args.exam_type,
                course_code=args.course_code,
            )
        except (FileNotFoundError, ValueError, CatalogValidationError) as exc:
            print(f"[ERROR] 索引更新失败：{exc}", file=sys.stderr)
            return 1

        print(
            f"[OK] 索引已更新：{course.id} / {resource.id} ({resource.file_size}, {resource.updated_at})"
        )

    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="python -m scripts.uninotes_cli",
        description="UniNotes Phase 2 本地自动化审核、PDF 清洗与索引入库工具",
    )
    subparsers = parser.add_subparsers(dest="command", required=True)

    # validate-catalog
    p_val = subparsers.add_parser(
        "validate-catalog", help="校验 src/data/courses.json Schema 与 ID 唯一性"
    )
    p_val.add_argument(
        "--catalog",
        default=str(DEFAULT_CATALOG_PATH),
        help="courses.json 文件路径（默认：src/data/courses.json）",
    )
    p_val.set_defaults(func=_cmd_validate_catalog)

    # audit
    p_audit = subparsers.add_parser(
        "audit", help="对单个 PDF 执行本地启发式排雷与 AI 三色灯初筛"
    )
    p_audit.add_argument("pdf_path", help="待审核 PDF 文件路径")
    p_audit.add_argument("--course", required=True, help="投稿所属课程名称")
    p_audit.add_argument(
        "--offline-only",
        action="store_true",
        help="仅运行零 API 成本的本地前置排雷规则",
    )
    p_audit.add_argument("--provider", default=None, help="指定 AI Provider 名称")
    p_audit.add_argument("--json", action="store_true", help="输出结构化 JSON 报告")
    p_audit.set_defaults(func=_cmd_audit)

    # process-pdf
    p_proc = subparsers.add_parser(
        "process-pdf", help="清空 PDF 元数据并逐页叠加淡色防倒卖中文页脚"
    )
    p_proc.add_argument("input_path", help="输入 PDF 文件路径或目录")
    p_proc.add_argument("--output", required=True, help="输出目录（不会覆盖源文件）")
    p_proc.add_argument("--footer", default=None, help="自定义页脚声明文案")
    p_proc.add_argument("--font-path", default=None, help="手动指定中文字体文件路径")
    p_proc.set_defaults(func=_cmd_process_pdf)

    # add-resource
    p_add = subparsers.add_parser(
        "add-resource", help="向 courses.json 原子新增一条学习资料记录"
    )
    p_add.add_argument("--catalog", default=str(DEFAULT_CATALOG_PATH))
    p_add.add_argument("--course-id", required=True, help="课程 URL 友好 ID")
    p_add.add_argument("--resource-id", required=True, help="全局唯一资料 ID")
    p_add.add_argument("--title", required=True, help="资料标题")
    p_add.add_argument(
        "--type",
        dest="resource_type",
        required=True,
        choices=("cheat-sheet", "notes", "outline", "recall", "lab-guide"),
        help="资料类型",
    )
    p_add.add_argument("--teacher", required=True, help="授课老师")
    p_add.add_argument("--semester", required=True, help="适用学期，如 2026-秋")
    p_add.add_argument(
        "--file-format",
        default="pdf",
        choices=("pdf", "docx", "md", "zip"),
        help="文件格式（默认：pdf）",
    )
    p_add.add_argument("--storage-key", required=True, help="相对对象存储路径")
    p_add.add_argument("--contributor", required=True, help="贡献者署名或 匿名同学")
    p_add.add_argument("--file", default=None, help="本地文件路径（自动计算 fileSize）")
    p_add.add_argument("--file-size", default=None, help="手动指定 fileSize（可选）")
    p_add.add_argument("--highlight-tag", default=None, help="亮点标签（可选）")
    p_add.add_argument("--description", default=None, help="一句话简介（可选）")
    p_add.add_argument("--course-name", default=None, help="新建课程时必填：课程名")
    p_add.add_argument("--college", default=None, help="新建课程时必填：所属学院")
    p_add.add_argument(
        "--exam-type",
        default=None,
        choices=("open-book", "closed-book", "paper", "project", "other"),
        help="新建课程时必填：考核方式",
    )
    p_add.add_argument("--course-code", default=None, help="新建课程时可选：课程号")
    p_add.set_defaults(func=_cmd_add_resource)

    # ingest
    p_ing = subparsers.add_parser(
        "ingest", help="一站式流水线：初筛 -> 阻断/放行 -> PDF 清洗 -> 可选写入索引"
    )
    p_ing.add_argument("pdf_path", help="待入库 PDF 文件路径")
    p_ing.add_argument("--course", required=True, help="投稿所属课程名称")
    p_ing.add_argument("--output", required=True, help="清洗后 PDF 输出目录")
    p_ing.add_argument("--offline-only", action="store_true", help="仅运行本地排雷")
    p_ing.add_argument("--provider", default=None, help="指定 AI Provider 名称")
    p_ing.add_argument("--force", action="store_true", help="忽略 RED 阻断继续处理")
    p_ing.add_argument("--footer", default=None, help="自定义页脚文案")
    p_ing.add_argument("--font-path", default=None, help="指定中文字体路径")
    p_ing.add_argument(
        "--update-catalog",
        action="store_true",
        help="处理完成后自动写入 courses.json",
    )
    p_ing.add_argument("--catalog", default=str(DEFAULT_CATALOG_PATH))
    p_ing.add_argument("--course-id", default=None)
    p_ing.add_argument("--resource-id", default=None)
    p_ing.add_argument("--title", default=None)
    p_ing.add_argument(
        "--type",
        dest="resource_type",
        default=None,
        choices=("cheat-sheet", "notes", "outline", "recall", "lab-guide"),
    )
    p_ing.add_argument("--teacher", default=None)
    p_ing.add_argument("--semester", default=None)
    p_ing.add_argument("--storage-key", default=None)
    p_ing.add_argument("--contributor", default=None)
    p_ing.add_argument("--highlight-tag", default=None)
    p_ing.add_argument("--description", default=None)
    p_ing.add_argument("--college", default=None)
    p_ing.add_argument(
        "--exam-type",
        default=None,
        choices=("open-book", "closed-book", "paper", "project", "other"),
    )
    p_ing.add_argument("--course-code", default=None)
    p_ing.set_defaults(func=_cmd_ingest)

    return parser


def main(argv: Sequence[str] | None = None) -> int:
    _configure_utf8_stdout()
    parser = build_parser()
    args = parser.parse_args(argv)
    return int(args.func(args))
