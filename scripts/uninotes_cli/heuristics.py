"""Zero-API-cost deterministic pre-screening heuristics for submitted PDFs."""

from __future__ import annotations

import re
from pathlib import Path

from pypdf import PdfReader

from .models import AuditLevel, HeuristicResult, HeuristicSignal, max_audit_level

PPT_METADATA_PATTERN = re.compile(
    r"(PowerPoint|Impress|WPS\s*Presentation|WPS\s*演示|Keynote|Google\s*Slides)",
    re.IGNORECASE,
)

REDLINE_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("期末考试试题", re.compile(r"期末考试试题")),
    ("期中考试试题", re.compile(r"期中考试试题")),
    ("A卷/B卷标识", re.compile(r"(?<![A-Za-z])[AB]\s*卷")),
    ("标准答案及评分标准", re.compile(r"(?:标准答案|参考答案)及评分标准")),
    ("评分细则", re.compile(r"评分细则")),
    ("仅供课堂/教学使用", re.compile(r"仅供(?:课堂|教学)使用")),
    ("禁止/严禁/不得外传", re.compile(r"(?:禁止|严禁|不得)外传")),
    ("押题", re.compile(r"押题")),
    ("内部/官方原卷", re.compile(r"(?<!非)(?:考试原卷|内部原卷|官方原卷|内部真题)")),
]

PHONE_PATTERN = re.compile(r"(?<!\d)(1[3-9]\d)\d{4}(\d{4})(?!\d)")
EMAIL_PATTERN = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
STUDENT_ID_CONTEXT_PATTERN = re.compile(
    r"(?:学号|姓名|考号|准考证号)[^\d\n]{0,8}(\d{8,12})(?!\d)"
)
STUDENT_ID_REVERSE_PATTERN = re.compile(
    r"(?<!\d)(\d{8,12})[^\d\n]{0,6}(?:学号|姓名|考号|准考证号)"
)

LANDSCAPE_RATIO_THRESHOLD = 0.60
LOW_TEXT_AVG_THRESHOLD = 30.0
METADATA_KEYS_OF_INTEREST = (
    "/Creator",
    "/Producer",
    "/Author",
    "/Title",
    "/Subject",
    "/Keywords",
)


def _get_effective_dimensions(page) -> tuple[float, float]:
    width = float(page.mediabox.width)
    height = float(page.mediabox.height)
    rotation = int(page.rotation or 0) % 360
    if rotation in (90, 270):
        return height, width
    return width, height


def _mask_email(value: str) -> str:
    local, _, domain = value.partition("@")
    if not domain:
        return "***"
    prefix = local[:2] if len(local) >= 2 else local[:1]
    return f"{prefix}***@{domain}"


def _mask_student_id(value: str) -> str:
    if len(value) <= 4:
        return "****"
    return f"{value[:2]}{'*' * (len(value) - 4)}{value[-2:]}"


def _extract_metadata(reader: PdfReader) -> dict[str, str]:
    metadata = reader.metadata
    if not metadata:
        return {}
    result: dict[str, str] = {}
    for key in METADATA_KEYS_OF_INTEREST:
        val = metadata.get(key)
        if val is not None:
            text = str(val).strip()
            if text:
                result[key] = text
    return result


def analyze_pdf_heuristics(pdf_path: Path) -> HeuristicResult:
    """Run deterministic local checks on a PDF before calling any LLM."""
    reader = PdfReader(str(pdf_path))
    metadata_detected = _extract_metadata(reader)
    pages = reader.pages
    page_count = len(pages)

    page_texts: list[str] = []
    landscape_pages: list[int] = []
    total_chars = 0

    for idx, page in enumerate(pages, start=1):
        text = page.extract_text() or ""
        page_texts.append(text)
        total_chars += len(re.sub(r"\s+", "", text))
        width, height = _get_effective_dimensions(page)
        if width > height:
            landscape_pages.append(idx)

    landscape_ratio = (len(landscape_pages) / page_count) if page_count > 0 else 0.0
    avg_chars_per_page = (total_chars / page_count) if page_count > 0 else 0.0
    signals: list[HeuristicSignal] = []

    # 1. Suspected teacher PPT detection (metadata + landscape geometry)
    ppt_meta_hits: list[str] = []
    for meta_key in ("/Creator", "/Producer"):
        raw_val = metadata_detected.get(meta_key, "")
        if raw_val and PPT_METADATA_PATTERN.search(raw_val):
            ppt_meta_hits.append(f"{meta_key}={raw_val}")

    if ppt_meta_hits:
        signals.append(
            HeuristicSignal(
                code="SUSPECTED_PPT_METADATA",
                level=AuditLevel.RED,
                message=(
                    "元数据包含幻灯片制作工具特征，疑似老师原版 PPT 导出课件："
                    + "、".join(ppt_meta_hits)
                ),
                pages=landscape_pages,
            )
        )

    if page_count > 0 and landscape_ratio > LANDSCAPE_RATIO_THRESHOLD:
        pct = round(landscape_ratio * 100)
        signals.append(
            HeuristicSignal(
                code="SUSPECTED_PPT_LAYOUT",
                level=AuditLevel.YELLOW,
                message=(
                    f"共 {len(landscape_pages)}/{page_count} 页（{pct}%）为横向幻灯片比例，"
                    "疑似 PPT 导出的课件 PDF，请人工确认是否为原创笔记。"
                ),
                pages=landscape_pages,
            )
        )

    # 2. Exam / forbidden redline keyword detection
    matched_terms: dict[str, set[int]] = {}
    for idx, text in enumerate(page_texts, start=1):
        for label, pattern in REDLINE_PATTERNS:
            if pattern.search(text):
                matched_terms.setdefault(label, set()).add(idx)

    if matched_terms:
        redline_pages = sorted({p for pset in matched_terms.values() for p in pset})
        summary_parts = [
            f"{label}（第 {','.join(str(p) for p in sorted(pset))} 页）"
            for label, pset in matched_terms.items()
        ]
        signals.append(
            HeuristicSignal(
                code="REDLINE_KEYWORD",
                level=AuditLevel.RED,
                message="检测到原卷或禁传高风险字样：" + "；".join(summary_parts),
                pages=redline_pages,
            )
        )

    # 3. Personal Identifiable Information (PII) detection (masked previews only)
    pii_pages: set[int] = set()
    pii_details: list[str] = []

    for idx, text in enumerate(page_texts, start=1):
        page_found = False

        for match in PHONE_PATTERN.finditer(text):
            masked = f"{match.group(1)}****{match.group(2)}"
            detail = f"手机号 {masked}"
            if detail not in pii_details:
                pii_details.append(detail)
            page_found = True

        for match in EMAIL_PATTERN.finditer(text):
            detail = f"邮箱 {_mask_email(match.group(0))}"
            if detail not in pii_details:
                pii_details.append(detail)
            page_found = True

        for pattern in (STUDENT_ID_CONTEXT_PATTERN, STUDENT_ID_REVERSE_PATTERN):
            for match in pattern.finditer(text):
                detail = f"疑似学号 {_mask_student_id(match.group(1))}"
                if detail not in pii_details:
                    pii_details.append(detail)
                page_found = True

        if page_found:
            pii_pages.add(idx)

    if pii_details:
        preview = "、".join(pii_details[:4])
        if len(pii_details) > 4:
            preview += f" 等 {len(pii_details)} 处"
        signals.append(
            HeuristicSignal(
                code="PII_DETECTED",
                level=AuditLevel.YELLOW,
                message=f"疑似包含个人隐私信息（已脱敏展示）：{preview}，请站长核实打码或拦截。",
                pages=sorted(pii_pages),
            )
        )

    # 4. Low-text scan / handwritten PDF warning
    if page_count == 0 or avg_chars_per_page < LOW_TEXT_AVG_THRESHOLD:
        signals.append(
            HeuristicSignal(
                code="LOW_TEXT_SCAN",
                level=AuditLevel.YELLOW,
                message=(
                    f"平均每页仅提取到 {avg_chars_per_page:.1f} 个有效字符（阈值 < {int(LOW_TEXT_AVG_THRESHOLD)}），"
                    "可能为扫描件、图片型 PPT 或手写笔记，请人工抽查内容合规性。"
                ),
                pages=[],
            )
        )

    overall_level = max_audit_level(*(s.level for s in signals))
    return HeuristicResult(
        level=overall_level,
        page_count=page_count,
        landscape_ratio=round(landscape_ratio, 4),
        avg_chars_per_page=round(avg_chars_per_page, 2),
        metadata_detected=metadata_detected,
        signals=signals,
        page_texts=page_texts,
    )
