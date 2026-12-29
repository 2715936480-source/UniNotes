"""Unit tests for deterministic local PDF pre-screening heuristics."""

from __future__ import annotations

import io
from pathlib import Path

from pypdf import PdfReader, PdfWriter
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
from reportlab.pdfgen import canvas

from scripts.uninotes_cli.heuristics import analyze_pdf_heuristics
from scripts.uninotes_cli.models import AuditLevel


def _ensure_cid_font() -> str:
    name = "STSong-Light"
    if name not in pdfmetrics.getRegisteredFontNames():
        pdfmetrics.registerFont(UnicodeCIDFont(name))
    return name


def _create_pdf(
    path: Path,
    pages: list[tuple[tuple[float, float], str]],
    *,
    metadata: dict[str, str] | None = None,
    rotate_pages: dict[int, int] | None = None,
) -> Path:
    font_name = _ensure_cid_font()
    writer = PdfWriter()
    for idx, (pagesize, text) in enumerate(pages, start=1):
        buf = io.BytesIO()
        c = canvas.Canvas(buf, pagesize=pagesize)
        c.setFont(font_name, 11)
        y = pagesize[1] - 60
        for line in text.splitlines():
            c.drawString(48, y, line)
            y -= 18
        c.save()
        buf.seek(0)
        page = PdfReader(buf).pages[0]
        if rotate_pages and idx in rotate_pages:
            page.rotate(rotate_pages[idx])
        writer.add_page(page)

    if metadata:
        writer.add_metadata(metadata)

    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("wb") as fp:
        writer.write(fp)
    return path


def test_clean_portrait_student_notes_is_green(tmp_path: Path) -> None:
    pdf_path = _create_pdf(
        tmp_path / "clean_notes.pdf",
        [
            (
                (595, 842),
                "个人复习笔记：空间分析基础总结。投影坐标系用于面积量算，"
                "缓冲区分析前需要统一坐标系统，并对照课本检查关键公式条件。",
            ),
            (
                (595, 842),
                "第二章复习提纲：叠加分析包括相交、联合与裁剪三种常见操作，"
                "克里金插值需要结合变异函数评估拟合误差和留一交叉验证结果。",
            ),
        ],
    )
    result = analyze_pdf_heuristics(pdf_path)
    assert result.level == AuditLevel.GREEN
    assert result.page_count == 2
    assert result.landscape_ratio == 0.0
    assert result.avg_chars_per_page >= 30
    assert result.signals == []


def test_landscape_ppt_layout_and_metadata_detection(tmp_path: Path) -> None:
    # 3 of 4 landscape -> 75% > 60% -> YELLOW layout warning
    layout_pdf = _create_pdf(
        tmp_path / "slides_layout.pdf",
        [
            ((842, 595), "课程导学与核心知识点梳理第一页，内容足够长避免误触发低文本预警。"),
            ((842, 595), "第二页关于算法时间复杂度与空间复杂度的详细比较整理内容。"),
            ((842, 595), "第三页介绍动态规划状态转移方程与边界条件分析经验总结。"),
            ((595, 842), "第四页为竖版附录复习清单与参考课本章节索引说明文字。"),
        ],
    )
    layout_res = analyze_pdf_heuristics(layout_pdf)
    assert layout_res.level == AuditLevel.YELLOW
    assert any(s.code == "SUSPECTED_PPT_LAYOUT" for s in layout_res.signals)
    layout_signal = next(s for s in layout_res.signals if s.code == "SUSPECTED_PPT_LAYOUT")
    assert layout_signal.pages == [1, 2, 3]

    # PowerPoint creator metadata -> RED
    meta_pdf = _create_pdf(
        tmp_path / "ppt_meta.pdf",
        [
            (
                (595, 842),
                "这是一份普通长度的课程资料文本内容，用来验证原始元数据幻灯片工具识别规则是否生效。",
            )
        ],
        metadata={"/Creator": "Microsoft PowerPoint", "/Producer": "WPS Presentation"},
    )
    meta_res = analyze_pdf_heuristics(meta_pdf)
    assert meta_res.level == AuditLevel.RED
    assert any(s.code == "SUSPECTED_PPT_METADATA" for s in meta_res.signals)


def test_rotated_portrait_page_counted_as_landscape(tmp_path: Path) -> None:
    pdf_path = _create_pdf(
        tmp_path / "rotated.pdf",
        [
            ((595, 842), "旋转九十度后成为横向幻灯片比例的测试页面文本，确保长度超过低文本阈值。"),
        ],
        rotate_pages={1: 90},
    )
    result = analyze_pdf_heuristics(pdf_path)
    assert result.landscape_ratio == 1.0
    assert any(s.code == "SUSPECTED_PPT_LAYOUT" for s in result.signals)


def test_redline_exam_keywords_return_red(tmp_path: Path) -> None:
    pdf_path = _create_pdf(
        tmp_path / "exam_paper.pdf",
        [
            (
                (595, 842),
                "2026年秋季学期期末考试试题（A卷）—— 仅供课堂使用，禁止外传，以下为相关说明。",
            ),
            (
                (595, 842),
                "标准答案及评分标准：第一题十分，第二题二十分，请阅卷老师注意步骤给分。",
            ),
        ],
    )
    result = analyze_pdf_heuristics(pdf_path)
    assert result.level == AuditLevel.RED
    red_signal = next(s for s in result.signals if s.code == "REDLINE_KEYWORD")
    assert red_signal.pages == [1, 2]
    assert "期末考试试题" in red_signal.message
    assert "A卷/B卷标识" in red_signal.message
    assert "标准答案及评分标准" in red_signal.message
    assert "仅供课堂/教学使用" in red_signal.message
    assert "禁止/严禁/不得外传" in red_signal.message


def test_pii_detection_masks_sensitive_values(tmp_path: Path) -> None:
    raw_phone = "13812345678"
    raw_email = "zhangsan@example.edu.cn"
    raw_student_id = "20240123456"

    pdf_path = _create_pdf(
        tmp_path / "pii_notes.pdf",
        [
            (
                (595, 842),
                f"这是课程复习笔记正文，包含足够的说明文字，联系电话：{raw_phone}，邮箱：{raw_email}，学号：{raw_student_id}。",
            )
        ],
    )
    result = analyze_pdf_heuristics(pdf_path)
    assert result.level == AuditLevel.YELLOW
    pii_signal = next(s for s in result.signals if s.code == "PII_DETECTED")
    assert pii_signal.pages == [1]
    assert raw_phone not in pii_signal.message
    assert raw_email not in pii_signal.message
    assert raw_student_id not in pii_signal.message
    assert "138****5678" in pii_signal.message


def test_low_text_scan_warning_returns_yellow(tmp_path: Path) -> None:
    pdf_path = _create_pdf(
        tmp_path / "scan_like.pdf",
        [
            ((595, 842), "扫描页"),
            ((595, 842), ""),
        ],
    )
    result = analyze_pdf_heuristics(pdf_path)
    assert result.level == AuditLevel.YELLOW
    assert any(s.code == "LOW_TEXT_SCAN" for s in result.signals)
