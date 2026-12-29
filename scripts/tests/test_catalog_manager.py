"""Unit tests for `courses.json` validation, atomic updates, and `ingest` CLI flow."""

from __future__ import annotations

import json
import shutil
from pathlib import Path

import pytest

from scripts.uninotes_cli.catalog_manager import (
    CatalogValidationError,
    add_resource_to_catalog,
    format_file_size,
    load_and_validate_catalog,
    save_catalog_atomic,
)
from scripts.uninotes_cli.cli import main as cli_main
from scripts.uninotes_cli.config import DEFAULT_CATALOG_PATH
from scripts.uninotes_cli.models import Course, ResourceItem


def test_validate_real_courses_json_read_only() -> None:
    courses = load_and_validate_catalog(DEFAULT_CATALOG_PATH)
    assert len(courses) == 5
    assert any(c.id == "gis-spatial-analysis" for c in courses)


def test_format_file_size() -> None:
    assert format_file_size(512) == "512 B"
    assert format_file_size(3851) == "3.8 KB"
    assert format_file_size(2 * 1024 * 1024) == "2.0 MB"


def test_rejects_duplicate_course_and_resource_ids(tmp_path: Path) -> None:
    sample_copy = tmp_path / "courses.json"
    shutil.copy2(DEFAULT_CATALOG_PATH, sample_copy)

    courses = load_and_validate_catalog(sample_copy)
    # Duplicate course ID
    dup_course = courses[0].model_copy(deep=True)
    dup_course.resources = []
    with pytest.raises(CatalogValidationError, match="重复课程 ID"):
        save_catalog_atomic(sample_copy, [*courses, dup_course])

    # Duplicate resource ID
    dup_resource = courses[0].resources[0].model_copy(deep=True)
    courses_with_dup_res = [c.model_copy(deep=True) for c in courses]
    courses_with_dup_res[1].resources.append(dup_resource)
    with pytest.raises(CatalogValidationError, match="重复资料 ID"):
        save_catalog_atomic(sample_copy, courses_with_dup_res)


def test_add_resource_existing_and_new_course_atomic(tmp_path: Path) -> None:
    catalog_copy = tmp_path / "courses.json"
    shutil.copy2(DEFAULT_CATALOG_PATH, catalog_copy)

    dummy_pdf = tmp_path / "new-note.pdf"
    dummy_pdf.write_bytes(b"%PDF-1.4\n" + b"0" * 4096)

    course, res = add_resource_to_catalog(
        catalog_path=catalog_copy,
        course_id="gis-spatial-analysis",
        resource_id="gis-res-test-99",
        title="测试新增复习笔记",
        resource_type="notes",
        teacher="陈志远",
        semester="2026-秋",
        file_format="pdf",
        storage_key="gis/gis-res-test-99.pdf",
        contributor="测试同学",
        local_file=dummy_pdf,
        updated_at="2026-12-29",
    )
    assert course.id == "gis-spatial-analysis"
    assert res.file_size == "4.0 KB"
    assert res.updated_at == "2026-12-29"

    # Verify camelCase JSON format
    raw = json.loads(catalog_copy.read_text(encoding="utf-8"))
    gis = next(item for item in raw if item["id"] == "gis-spatial-analysis")
    assert any(r["id"] == "gis-res-test-99" and r["fileSize"] == "4.0 KB" for r in gis["resources"])

    # Create new course missing metadata fails clearly
    with pytest.raises(CatalogValidationError, match="自动新建课程"):
        add_resource_to_catalog(
            catalog_path=catalog_copy,
            course_id="brand-new-course",
            resource_id="bn-res-1",
            title="新建课程笔记",
            resource_type="outline",
            teacher="李老师",
            semester="2026-秋",
            file_format="pdf",
            storage_key="new/bn-res-1.pdf",
            contributor="匿名同学",
            local_file=dummy_pdf,
        )

    # Create new course with required metadata succeeds
    new_course, _ = add_resource_to_catalog(
        catalog_path=catalog_copy,
        course_id="brand-new-course",
        resource_id="bn-res-1",
        title="新建课程笔记",
        resource_type="outline",
        teacher="李老师",
        semester="2026-秋",
        file_format="pdf",
        storage_key="new/bn-res-1.pdf",
        contributor="匿名同学",
        local_file=dummy_pdf,
        course_name="数据结构与算法",
        college="计算机科学与技术学院",
        exam_type="closed-book",
        course_code="CS201",
        updated_at="2026-12-29",
    )
    assert isinstance(new_course, Course)
    assert isinstance(new_course.resources[0], ResourceItem)
    assert len(load_and_validate_catalog(catalog_copy)) == 6


def test_cli_ingest_blocks_red_and_allows_force_on_tmp_path(tmp_path: Path) -> None:
    import io
    from pypdf import PdfReader, PdfWriter
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.cidfonts import UnicodeCIDFont
    from reportlab.pdfgen import canvas

    font_name = "STSong-Light"
    if font_name not in pdfmetrics.getRegisteredFontNames():
        pdfmetrics.registerFont(UnicodeCIDFont(font_name))

    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=(595, 842))
    c.setFont(font_name, 11)
    c.drawString(48, 760, "期末考试试题 A卷 禁止外传 标准答案及评分标准 仅供课堂使用")
    c.save()
    buf.seek(0)
    writer = PdfWriter()
    writer.add_page(PdfReader(buf).pages[0])
    red_pdf = tmp_path / "red_exam.pdf"
    with red_pdf.open("wb") as fp:
        writer.write(fp)

    catalog_copy = tmp_path / "courses.json"
    shutil.copy2(DEFAULT_CATALOG_PATH, catalog_copy)
    out_dir = tmp_path / "processed"

    # Without --force: blocked with exit code 2
    code_blocked = cli_main(
        [
            "ingest",
            str(red_pdf),
            "--course",
            "地理信息系统空间分析",
            "--output",
            str(out_dir),
            "--offline-only",
            "--catalog",
            str(catalog_copy),
        ]
    )
    assert code_blocked == 2
    assert not (out_dir / "red_exam.pdf").exists()

    # With --force: proceeds and updates temp catalog
    code_forced = cli_main(
        [
            "ingest",
            str(red_pdf),
            "--course",
            "地理信息系统空间分析",
            "--output",
            str(out_dir),
            "--offline-only",
            "--force",
            "--update-catalog",
            "--catalog",
            str(catalog_copy),
            "--course-id",
            "gis-spatial-analysis",
            "--resource-id",
            "gis-forced-test",
            "--title",
            "强制放行测试资料",
            "--type",
            "notes",
            "--teacher",
            "陈志远",
            "--semester",
            "2026-秋",
            "--storage-key",
            "gis/gis-forced-test.pdf",
            "--contributor",
            "匿名同学",
        ]
    )
    assert code_forced == 0
    assert (out_dir / "red_exam.pdf").is_file()
    updated = load_and_validate_catalog(catalog_copy)
    gis = next(item for item in updated if item.id == "gis-spatial-analysis")
    assert any(r.id == "gis-forced-test" for r in gis.resources)
