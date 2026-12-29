"""Audit orchestrator merging deterministic heuristics and pluggable AI screening."""

from __future__ import annotations

from pathlib import Path

from .config import AppConfig, load_config
from .heuristics import analyze_pdf_heuristics
from .models import (
    AuditInput,
    AuditLevel,
    AuditReport,
    HeuristicResult,
    max_audit_level,
)
from .providers.base import BaseAuditProvider
from .providers.factory import create_audit_provider


def _select_sample_page_indices(
    page_count: int,
    flagged_pages: list[int],
) -> list[int]:
    if page_count <= 0:
        return []
    indices: set[int] = set()
    # First 3 pages
    for idx in range(1, min(4, page_count + 1)):
        indices.add(idx)
    # Heuristic-flagged pages
    for idx in flagged_pages:
        if 1 <= idx <= page_count:
            indices.add(idx)
    # Up to 3 evenly sampled middle pages
    if page_count > 5:
        for fraction in (0.35, 0.55, 0.75):
            indices.add(max(1, min(page_count, round(page_count * fraction))))
    # Last 2 pages
    for idx in range(max(1, page_count - 1), page_count + 1):
        indices.add(idx)
    return sorted(indices)


def build_audit_input(
    pdf_path: Path,
    course_name: str,
    heuristic_result: HeuristicResult,
    max_chars: int = 12000,
) -> AuditInput:
    """Prepare a bounded, representative page sample for AI audit providers."""
    flagged_pages = sorted(
        {page for signal in heuristic_result.signals for page in signal.pages}
    )
    selected_indices = _select_sample_page_indices(
        heuristic_result.page_count, flagged_pages
    )

    sampled_pages: list[tuple[int, str]] = []
    remaining = max_chars
    for idx in selected_indices:
        if remaining <= 0:
            break
        raw_text = heuristic_result.page_texts[idx - 1]
        snippet = raw_text[: min(len(raw_text), 2000, remaining)]
        sampled_pages.append((idx, snippet))
        remaining -= len(snippet)

    heuristic_summary = [
        f"[{signal.level.value}] {signal.message}" for signal in heuristic_result.signals
    ]

    return AuditInput(
        file_path=pdf_path,
        course_name=course_name,
        page_count=heuristic_result.page_count,
        sampled_pages=sampled_pages,
        heuristic_summary=heuristic_summary,
    )


def audit_pdf(
    pdf_path: Path,
    course_name: str,
    config: AppConfig | None = None,
    *,
    offline_only: bool = False,
    provider: BaseAuditProvider | None = None,
    provider_name: str | None = None,
) -> AuditReport:
    """Run local heuristics plus optional AI audit and merge with max severity."""
    cfg = config if config is not None else load_config()
    heuristic = analyze_pdf_heuristics(pdf_path)

    heuristic_pages = sorted(
        {page for signal in heuristic.signals for page in signal.pages}
    )
    reasons = [f"[本地] {signal.message}" for signal in heuristic.signals]

    should_skip_ai = offline_only or (provider is None and not cfg.ai_api_key.strip())
    if should_skip_ai:
        if not offline_only and not cfg.ai_api_key.strip():
            reasons.append(
                "[提示] 未配置 AI_API_KEY，已自动降级为纯本地离线排雷模式。"
            )
        if not reasons:
            reasons.append("[本地] 前置排雷未发现明显风险信号。")
        return AuditReport(
            file_path=str(pdf_path),
            course_name=course_name,
            final_level=heuristic.level,
            heuristic_level=heuristic.level,
            ai_level=None,
            offline_only=True,
            page_count=heuristic.page_count,
            avg_chars_per_page=heuristic.avg_chars_per_page,
            landscape_ratio=heuristic.landscape_ratio,
            reasons=reasons,
            flagged_pages=heuristic_pages,
            signals=heuristic.signals,
            provider_name=None,
        )

    audit_input = build_audit_input(pdf_path, course_name, heuristic)
    active_provider = provider
    if active_provider is None:
        active_provider = create_audit_provider(cfg, provider_name=provider_name)

    try:
        ai_result = active_provider.audit(audit_input)
        ai_level = ai_result.level
        ai_reasons = ai_result.reasons
        ai_pages = ai_result.flagged_pages
        used_provider_name = ai_result.provider_name
    except Exception as exc:
        ai_level = AuditLevel.YELLOW
        ai_reasons = [f"AI 审核器执行异常（{type(exc).__name__}: {exc}），已降级为 YELLOW。"]
        ai_pages = []
        used_provider_name = active_provider.name

    for reason in ai_reasons:
        reasons.append(f"[AI] {reason}")

    final_level = max_audit_level(heuristic.level, ai_level)
    merged_pages = sorted(set(heuristic_pages) | set(ai_pages))

    return AuditReport(
        file_path=str(pdf_path),
        course_name=course_name,
        final_level=final_level,
        heuristic_level=heuristic.level,
        ai_level=ai_level,
        offline_only=False,
        page_count=heuristic.page_count,
        avg_chars_per_page=heuristic.avg_chars_per_page,
        landscape_ratio=heuristic.landscape_ratio,
        reasons=reasons,
        flagged_pages=merged_pages,
        signals=heuristic.signals,
        provider_name=used_provider_name,
    )
