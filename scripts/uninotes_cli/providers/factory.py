"""Provider factory supporting pluggable registration of future AI SDKs."""

from __future__ import annotations

from collections.abc import Callable

from ..config import AppConfig
from .base import BaseAuditProvider
from .openai_compat import OpenAICompatibleProvider

ProviderBuilder = Callable[[AppConfig], BaseAuditProvider]


def _build_openai_compat(config: AppConfig) -> BaseAuditProvider:
    if not config.ai_api_key.strip():
        raise ValueError(
            "未配置 AI_API_KEY。请在 `.env` 中填入密钥，或使用 `--offline-only` 仅运行本地排雷。"
        )
    return OpenAICompatibleProvider(
        api_key=config.ai_api_key,
        base_url=config.ai_base_url,
        model=config.ai_model,
        timeout=config.ai_timeout_seconds,
    )


_REGISTRY: dict[str, ProviderBuilder] = {
    "openai_compat": _build_openai_compat,
    # Future native multimodal extension example:
    # "gemini_native": _build_gemini_native,
}


def register_provider(name: str, builder: ProviderBuilder) -> None:
    """Register a custom `BaseAuditProvider` builder under a normalized name."""
    key = name.strip().lower()
    if not key:
        raise ValueError("Provider name cannot be empty.")
    _REGISTRY[key] = builder


def list_registered_providers() -> list[str]:
    """Return sorted identifiers of all registered audit providers."""
    return sorted(_REGISTRY.keys())


def create_audit_provider(
    config: AppConfig,
    provider_name: str | None = None,
) -> BaseAuditProvider:
    """Instantiate an audit provider based on configuration or explicit override."""
    key = (provider_name or config.ai_provider).strip().lower()
    builder = _REGISTRY.get(key)
    if builder is None:
        supported = ", ".join(list_registered_providers())
        raise ValueError(f"未知的 AI Provider：{key!r}。当前已注册：{supported}")
    return builder(config)
