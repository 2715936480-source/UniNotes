"""PDF metadata sanitizer and subtle anti-reselling Chinese footer stamper."""

from __future__ import annotations

import hashlib
import io
import os
import tempfile
from dataclasses import dataclass
from pathlib import Path

from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

DEFAULT_CID_FONT = "STSong-Light"

SYSTEM_CJK_FONT_CANDIDATES: list[Path] = [
    # Windows
    Path(r"C:\Windows\Fonts\msyh.ttc"),
    Path(r"C:\Windows\Fonts\simhei.ttf"),
    Path(r"C:\Windows\Fonts\simsun.ttc"),
    # macOS
    Path("/System/Library/Fonts/PingFang.ttc"),
    Path("/System/Library/Fonts/STHeiti Light.ttc"),
    Path("/System/Library/Fonts/STHeiti Medium.ttc"),
    # Linux
    Path("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"),
    Path("/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc"),
    Path("/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"),
    Path("/usr/share/fonts/truetype/wqy/wqy-microhei.ttc"),
]


@dataclass(frozen=True)
class ProcessedPdfResult:
    """Summary of one processed PDF file."""

    source_path: Path
    output_path: Path
    page_count: int
    font_used: str
    footer_text: str


def _ensure_cid_font_registered() -> str:
    if DEFAULT_CID_FONT not in pdfmetrics.getRegisteredFontNames():
        pdfmetrics.registerFont(UnicodeCIDFont(DEFAULT_CID_FONT))
    return DEFAULT_CID_FONT


def _register_truetype_font(font_file: Path) -> str:
    digest = hashlib.md5(str(font_file.resolve()).encode("utf-8")).hexdigest()[:8]
    font_name = f"UniNotesCJK_{digest}"
    if font_name in pdfmetrics.getRegisteredFontNames():
        return font_name

    if font_file.suffix.lower() == ".ttc":
        pdfmetrics.registerFont(TTFont(font_name, str(font_file), subfontIndex=0))
    else:
        pdfmetrics.registerFont(TTFont(font_name, str(font_file)))
    return font_name


def resolve_chinese_font(
    font_path: str | Path | None = None,
    *,
    force_cid_fallback: bool = False,
) -> tuple[str, str]:
    """Resolve and register a Chinese-capable font, falling back to `STSong-Light`.

    Returns:
        Tuple of `(reportlab_font_name, human_readable_source)`.
    """
    if force_cid_fallback:
        return _ensure_cid_font_registered(), f"CID:{DEFAULT_CID_FONT}"

    candidates: list[Path] = []
    if font_path:
        explicit = Path(font_path)
        if explicit.is_file():
            candidates.append(explicit)

    candidates.extend(p for p in SYSTEM_CJK_FONT_CANDIDATES if p.is_file())

    for candidate in candidates:
        try:
            name = _register_truetype_font(candidate)
            return name, str(candidate)
        except Exception:
            continue

    return _ensure_cid_font_registered(), f"CID:{DEFAULT_CID_FONT}"


def _build_footer_overlay_page(
    *,
    width: float,
    height: float,
    footer_text: str,
    font_name: str,
    llx: float = 0.0,
    lly: float = 0.0,
):
    buffer = io.BytesIO()
    page_w = max(width, 1.0)
    page_h = max(height, 1.0)
    c = canvas.Canvas(buffer, pagesize=(page_w + llx, page_h + lly))

    font_size = 8.0
    max_text_width = max(page_w - 24.0, 20.0)
    text_width = pdfmetrics.stringWidth(footer_text, font_name, font_size)
    if text_width > max_text_width and text_width > 0:
        font_size = max(6.0, font_size * (max_text_width / text_width))

    bottom_margin = min(14.0, max(6.0, page_h * 0.05))
    c.setFillColorRGB(0.55, 0.55, 0.55)
    c.setFont(font_name, font_size)
    c.drawCentredString(llx + page_w / 2.0, lly + bottom_margin, footer_text)
    c.save()

    buffer.seek(0)
    return PdfReader(buffer).pages[0]


def _wipe_writer_metadata(writer: PdfWriter) -> None:
    """Strip both `/Info` dictionary and XMP `/Metadata` stream from the output PDF."""
    writer._info = None  # type: ignore[attr-defined]
    if hasattr(writer, "_info_obj"):
        writer._info_obj = None  # type: ignore[attr-defined]
    if NameObject("/Info") in writer._root_object:
        del writer._root_object[NameObject("/Info")]
    if NameObject("/Metadata") in writer._root_object:
        del writer._root_object[NameObject("/Metadata")]
    try:
        writer.metadata = None  # type: ignore[assignment]
    except Exception:
        pass


def process_pdf_file(
    input_path: Path,
    output_path: Path,
    footer_text: str,
    font_path: str | Path | None = None,
    *,
    force_cid_fallback: bool = False,
) -> ProcessedPdfResult:
    """Sanitize metadata and stamp a subtle Chinese footer on every page of one PDF."""
    src = input_path.resolve()
    dst = output_path.resolve()
    if not src.is_file():
        raise FileNotFoundError(f"输入文件不存在：{input_path}")
    if src == dst:
        raise ValueError("安全限制：输出路径不能与源文件相同，禁止覆盖源文件。")

    font_name, font_source = resolve_chinese_font(
        font_path, force_cid_fallback=force_cid_fallback
    )

    reader = PdfReader(str(src))
    writer = PdfWriter()

    for page in reader.pages:
        attached = writer.add_page(page)
        if (int(attached.rotation or 0) % 360) != 0:
            attached.transfer_rotation_to_content()

        llx = float(attached.mediabox.left)
        lly = float(attached.mediabox.bottom)
        width = float(attached.mediabox.width)
        height = float(attached.mediabox.height)

        overlay_page = _build_footer_overlay_page(
            width=width,
            height=height,
            footer_text=footer_text,
            font_name=font_name,
            llx=llx,
            lly=lly,
        )
        attached.merge_page(overlay_page)

    _wipe_writer_metadata(writer)

    dst.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(suffix=".pdf", dir=str(dst.parent))
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "wb") as fp:
            writer.write(fp)
        # Double-check pypdf did not re-inject `/Info` (e.g. default /Producer)
        check_reader = PdfReader(str(tmp_path))
        if check_reader.metadata:
            clean_writer = PdfWriter()
            for clean_page in check_reader.pages:
                clean_writer.add_page(clean_page)
            clean_writer.add_metadata({})
            if hasattr(clean_writer, "_info") and clean_writer._info is not None:
                clean_writer._info.clear()
            if NameObject("/Metadata") in clean_writer._root_object:
                del clean_writer._root_object[NameObject("/Metadata")]
            with tmp_path.open("wb") as fp:
                clean_writer.write(fp)
        os.replace(tmp_path, dst)
    except Exception:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
        raise

    return ProcessedPdfResult(
        source_path=src,
        output_path=dst,
        page_count=len(reader.pages),
        font_used=font_source,
        footer_text=footer_text,
    )


def process_pdf_path(
    input_path: Path,
    output_dir: Path,
    footer_text: str,
    font_path: str | Path | None = None,
    *,
    force_cid_fallback: bool = False,
) -> list[ProcessedPdfResult]:
    """Process either a single PDF file or all PDFs inside a directory recursively."""
    src = input_path.resolve()
    out_root = output_dir.resolve()

    if src.is_file():
        if src.suffix.lower() != ".pdf":
            raise ValueError(f"仅支持 PDF 文件：{input_path}")
        target = out_root / src.name
        return [
            process_pdf_file(
                src,
                target,
                footer_text=footer_text,
                font_path=font_path,
                force_cid_fallback=force_cid_fallback,
            )
        ]

    if src.is_dir():
        pdf_files = sorted(
            p for p in src.rglob("*") if p.is_file() and p.suffix.lower() == ".pdf"
        )
        if not pdf_files:
            raise ValueError(f"目录中未找到 PDF 文件：{input_path}")

        results: list[ProcessedPdfResult] = []
        for pdf_file in pdf_files:
            rel = pdf_file.relative_to(src)
            target = out_root / rel
            results.append(
                process_pdf_file(
                    pdf_file,
                    target,
                    footer_text=footer_text,
                    font_path=font_path,
                    force_cid_fallback=force_cid_fallback,
                )
            )
        return results

    raise FileNotFoundError(f"输入路径不存在：{input_path}")
