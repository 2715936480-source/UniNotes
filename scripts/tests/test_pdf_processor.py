"""Unit tests for PDF metadata wiping, Chinese footer stamping, and batch export."""

from __future__ import annotations

import io
from pathlib import Path

import pytest
from pypdf import PdfReader, PdfWriter
from reportlab.pdfgen import canvas

from scripts.uninotes_cli.config import DEFAULT_PDF_FOOTER_TEXT
from scripts.uninotes_cli.pdf_processor import process_pdf_file, process_pdf_path


def _create_dirty_pdf(path: Path) -> Path:
    writer = PdfWriter()
    page_specs = [
        ((595, 842), 0, "Portrait A4 Page"),
        ((842, 595), 0, "Landscape A4 Page"),
        ((595, 842), 90, "Rotated 90 Portrait Page"),
    ]
    for pagesize, rot, label in page_specs:
        buf = io.BytesIO()
        c = canvas.Canvas(buf, pagesize=pagesize)
        c.setFont("Helvetica", 12)
        c.drawString(50, pagesize[1] - 60, label)
        c.save()
        buf.seek(0)
        page = PdfReader(buf).pages[0]
        if rot:
            page.rotate(rot)
        writer.add_page(page)

    writer.add_metadata(
        {
            "/Author": "Teacher Zhang (Secret Laptop)",
            "/Creator": "Microsoft PowerPoint",
            "/Producer": "WPS Presentation",
            "/Title": "Internal Confidential Title",
            "/Subject": "Secret Subject",
            "/Keywords": "keyword1, keyword2",
        }
    )

    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("wb") as fp:
        writer.write(fp)
    return path


def test_process_pdf_wipes_all_metadata_and_preserves_pages(tmp_path: Path) -> None:
    src = _create_dirty_pdf(tmp_path / "input" / "dirty.pdf")
    dst = tmp_path / "out" / "dirty.pdf"

    result = process_pdf_file(src, dst, footer_text=DEFAULT_PDF_FOOTER_TEXT)
    assert result.page_count == 3
    assert dst.is_file()

    # Source file must remain intact with original metadata
    src_reader = PdfReader(str(src))
    assert src_reader.metadata and src_reader.metadata.get("/Author") == "Teacher Zhang (Secret Laptop)"

    # Output file must have completely empty metadata
    out_reader = PdfReader(str(dst))
    assert len(out_reader.pages) == 3
    assert not out_reader.metadata
    for key in ("/Author", "/Creator", "/Producer", "/Title", "/Subject", "/Keywords"):
        assert not (out_reader.metadata and out_reader.metadata.get(key))

    # Footer text should be present in extracted content (or font-mapped reliably)
    assert out_reader.pages[0].extract_text() != ""


def test_process_pdf_cid_fallback_renders_clean_chinese_footer(tmp_path: Path) -> None:
    src = _create_dirty_pdf(tmp_path / "input" / "cid_src.pdf")
    dst = tmp_path / "out" / "cid_dst.pdf"

    result = process_pdf_file(
        src,
        dst,
        footer_text=DEFAULT_PDF_FOOTER_TEXT,
        force_cid_fallback=True,
    )
    assert result.font_used == "CID:STSong-Light"
    out_reader = PdfReader(str(dst))
    assert len(out_reader.pages) == 3
    assert not out_reader.metadata
    first_page_text = out_reader.pages[0].extract_text() or ""
    assert "UniNotes" in first_page_text
    assert "免费开源资料库" in first_page_text


def test_process_pdf_refuses_overwriting_source(tmp_path: Path) -> None:
    src = _create_dirty_pdf(tmp_path / "same.pdf")
    with pytest.raises(ValueError, match="禁止覆盖源文件"):
        process_pdf_file(src, src, footer_text=DEFAULT_PDF_FOOTER_TEXT)


def test_process_pdf_path_batch_directory_preserves_structure(tmp_path: Path) -> None:
    in_dir = tmp_path / "batch_in"
    out_dir = tmp_path / "batch_out"
    _create_dirty_pdf(in_dir / "a.pdf")
    _create_dirty_pdf(in_dir / "sub" / "b.pdf")

    results = process_pdf_path(in_dir, out_dir, footer_text=DEFAULT_PDF_FOOTER_TEXT)
    assert len(results) == 2
    assert (out_dir / "a.pdf").is_file()
    assert (out_dir / "sub" / "b.pdf").is_file()
    for item in results:
        reader = PdfReader(str(item.output_path))
        assert not reader.metadata
        assert len(reader.pages) == 3
