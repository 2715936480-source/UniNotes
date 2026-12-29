"""Default OpenAI-compatible AI audit provider (Gemini compat / DeepSeek / Ollama)."""

from __future__ import annotations

import json
import re
from typing import Any

from openai import OpenAI

from ..models import AuditInput, AuditLevel, ProviderAuditResult
from .base import BaseAuditProvider

AUDIT_SYSTEM_PROMPT = """你是高校开源课程笔记平台 UniNotes 的合规初筛助手。
你的审核标准必须严格收窄，只排查以下三类真实风险：
1. 疑似官方期末/期中考试原卷、老师原版 PPT 导出的课件 PDF、或老师在课程群发放的练习卷原件（非学生原创整理）。
2. 明显的个人隐私泄露（手机号、真实邮箱、带姓名或上下文的学号/准考证号、私人聊天记录等）。
3. 违背学科常识的基础公式致命硬伤（恶意投毒）或与所报课程完全无关的灌水/广告/引流内容。

严格禁止误报：
- 必须忽略排版简陋、字迹/格式不统一、符号书写习惯差异、个人口语化表述以及省略中间推导步骤。
- 学生原创整理的开卷速查表、复习提纲、实验避坑指南、脱敏考点回忆（不含原题逐字稿）均应判定为 GREEN。

输出格式要求：
你必须只输出一个合法的 JSON 对象，不要包含任何额外说明文字或 Markdown 标记。字段如下：
{
  "level": "GREEN" | "YELLOW" | "RED",
  "reasons": ["最多 3 条简明中文要点"],
  "flagged_pages": [可疑页码整数列表，无则为空数组 []]
}
其中：
- GREEN：未发现上述三类风险，建议正常进入人工复核/批处理。
- YELLOW：存在不确定疑点（如信息不足、疑似轻微隐私或需确认来源），建议站长人工重点抽查。
- RED：明显命中红线（疑似原卷/原版 PPT/严重隐私泄露/恶意投毒或完全无关灌水），建议阻断入库。
"""

CODE_FENCE_PATTERN = re.compile(r"```(?:json)?\s*([\s\S]*?)\s*```", re.IGNORECASE)
JSON_OBJECT_PATTERN = re.compile(r"\{[\s\S]*\}")


def _extract_json_candidate(raw_text: str) -> str:
    stripped = raw_text.strip()
    fence_match = CODE_FENCE_PATTERN.search(stripped)
    if fence_match:
        return fence_match.group(1).strip()
    obj_match = JSON_OBJECT_PATTERN.search(stripped)
    if obj_match:
        return obj_match.group(0).strip()
    return stripped


def parse_provider_response(raw_text: str, provider_name: str) -> ProviderAuditResult:
    """Safely parse LLM text output into `ProviderAuditResult` with YELLOW fallback."""
    if not raw_text or not raw_text.strip():
        return ProviderAuditResult(
            level=AuditLevel.YELLOW,
            reasons=["AI 返回内容为空，已安全降级为 YELLOW，请人工抽查。"],
            flagged_pages=[],
            provider_name=provider_name,
            raw_response=raw_text,
        )

    candidate = _extract_json_candidate(raw_text)
    try:
        payload = json.loads(candidate)
    except json.JSONDecodeError as exc:
        return ProviderAuditResult(
            level=AuditLevel.YELLOW,
            reasons=[f"AI 输出 JSON 解析失败（{exc.msg}），已安全降级为 YELLOW，请人工复核。"],
            flagged_pages=[],
            provider_name=provider_name,
            raw_response=raw_text,
        )

    if not isinstance(payload, dict):
        return ProviderAuditResult(
            level=AuditLevel.YELLOW,
            reasons=["AI 输出不是合法 JSON 对象，已安全降级为 YELLOW，请人工复核。"],
            flagged_pages=[],
            provider_name=provider_name,
            raw_response=raw_text,
        )

    raw_level = str(payload.get("level", "")).strip().upper()
    try:
        level = AuditLevel(raw_level)
    except ValueError:
        return ProviderAuditResult(
            level=AuditLevel.YELLOW,
            reasons=[f"AI 返回未知风险等级 {raw_level!r}，已安全降级为 YELLOW，请人工复核。"],
            flagged_pages=[],
            provider_name=provider_name,
            raw_response=raw_text,
        )

    raw_reasons = payload.get("reasons", [])
    if isinstance(raw_reasons, list):
        reasons = [str(item).strip() for item in raw_reasons if str(item).strip()][:3]
    elif isinstance(raw_reasons, str) and raw_reasons.strip():
        reasons = [raw_reasons.strip()]
    else:
        reasons = []

    if not reasons:
        reasons = ["AI 未给出具体原因，请结合本地规则结果查看。"]

    raw_pages = payload.get("flagged_pages", [])
    flagged_pages: list[int] = []
    if isinstance(raw_pages, list):
        for page in raw_pages:
            if isinstance(page, bool):
                continue
            try:
                page_num = int(page)
                if page_num > 0:
                    flagged_pages.append(page_num)
            except (TypeError, ValueError):
                continue
    flagged_pages = sorted(set(flagged_pages))

    return ProviderAuditResult(
        level=level,
        reasons=reasons,
        flagged_pages=flagged_pages,
        provider_name=provider_name,
        raw_response=raw_text,
    )


def _format_user_prompt(doc_summary: AuditInput) -> str:
    heuristic_block = (
        "\n".join(f"- {item}" for item in doc_summary.heuristic_summary)
        if doc_summary.heuristic_summary
        else "- 本地前置排雷未命中风险信号"
    )
    pages_block = "\n\n".join(
        f"--- 第 {page_num} 页 ---\n{text.strip() or '（本页无文本层）'}"
        for page_num, text in doc_summary.sampled_pages
    )
    if not pages_block:
        pages_block = "（未提取到有效文本内容）"

    return (
        f"所报课程：{doc_summary.course_name}\n"
        f"PDF 文件名：{doc_summary.file_path.name}\n"
        f"总页数：{doc_summary.page_count}\n\n"
        f"本地前置排雷摘要：\n{heuristic_block}\n\n"
        f"抽样页面文本：\n{pages_block}"
    )


class OpenAICompatibleProvider(BaseAuditProvider):
    """Audit provider compatible with any OpenAI Chat Completions endpoint."""

    def __init__(
        self,
        *,
        api_key: str,
        base_url: str,
        model: str,
        timeout: float = 45.0,
        client: Any | None = None,
    ) -> None:
        self._api_key = api_key
        self._base_url = base_url
        self._model = model
        self._timeout = timeout
        self._client = (
            client
            if client is not None
            else OpenAI(api_key=api_key, base_url=base_url, timeout=timeout)
        )

    @property
    def name(self) -> str:
        return f"openai_compat:{self._model}"

    def _request_completion(self, messages: list[dict[str, str]]) -> str:
        try:
            response = self._client.chat.completions.create(
                model=self._model,
                messages=messages,
                temperature=0.0,
                response_format={"type": "json_object"},
            )
        except Exception as first_exc:
            # Some OpenAI-compatible endpoints (e.g., certain Ollama/custom models)
            # reject `response_format={"type": "json_object"}`. Retry once without it.
            if "response_format" in str(first_exc).lower():
                response = self._client.chat.completions.create(
                    model=self._model,
                    messages=messages,
                    temperature=0.0,
                )
            else:
                raise

        content = response.choices[0].message.content
        return content if isinstance(content, str) else ""

    def audit(self, doc_summary: AuditInput) -> ProviderAuditResult:
        messages = [
            {"role": "system", "content": AUDIT_SYSTEM_PROMPT},
            {"role": "user", "content": _format_user_prompt(doc_summary)},
        ]
        try:
            raw_text = self._request_completion(messages)
        except Exception as exc:
            return ProviderAuditResult(
                level=AuditLevel.YELLOW,
                reasons=[f"AI 接口调用异常（{type(exc).__name__}: {exc}），已降级为 YELLOW，请人工核查。"],
                flagged_pages=[],
                provider_name=self.name,
                raw_response=None,
            )

        return parse_provider_response(raw_text, provider_name=self.name)
