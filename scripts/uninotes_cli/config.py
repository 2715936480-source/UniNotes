"""Environment configuration loader for the UniNotes local CLI."""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv
from pydantic import BaseModel, Field

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_CATALOG_PATH = PROJECT_ROOT / "src" / "data" / "courses.json"
DEFAULT_ENV_FILE = PROJECT_ROOT / ".env"

DEFAULT_AI_PROVIDER = "openai_compat"
DEFAULT_AI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai/"
DEFAULT_AI_MODEL = "gemini-2.5-flash"
DEFAULT_AI_TIMEOUT_SECONDS = 45.0
DEFAULT_PDF_FOOTER_TEXT = (
    "UniNotes 免费开源资料库｜永久免费无套路，如果你是花钱买到的，说明你被骗了"
)


class AppConfig(BaseModel):
    """Runtime settings sourced from environment variables / `.env`."""

    ai_provider: str = Field(default=DEFAULT_AI_PROVIDER)
    ai_base_url: str = Field(default=DEFAULT_AI_BASE_URL)
    ai_api_key: str = Field(default="")
    ai_model: str = Field(default=DEFAULT_AI_MODEL)
    ai_timeout_seconds: float = Field(default=DEFAULT_AI_TIMEOUT_SECONDS, gt=0)
    pdf_footer_text: str = Field(default=DEFAULT_PDF_FOOTER_TEXT)
    pdf_font_path: str | None = Field(default=None)


def load_config(env_file: Path | None = None) -> AppConfig:
    """Load CLI configuration from `.env` (without overriding explicit env vars)."""
    target_env = env_file if env_file is not None else DEFAULT_ENV_FILE
    if target_env.is_file():
        load_dotenv(dotenv_path=target_env, override=False)

    raw_timeout = os.getenv("AI_TIMEOUT_SECONDS", "").strip()
    timeout_value = DEFAULT_AI_TIMEOUT_SECONDS
    if raw_timeout:
        try:
            parsed = float(raw_timeout)
            if parsed > 0:
                timeout_value = parsed
        except ValueError:
            timeout_value = DEFAULT_AI_TIMEOUT_SECONDS

    font_path_raw = os.getenv("PDF_FONT_PATH", "").strip()
    footer_raw = os.getenv("PDF_FOOTER_TEXT", "").strip()

    return AppConfig(
        ai_provider=os.getenv("AI_PROVIDER", DEFAULT_AI_PROVIDER).strip()
        or DEFAULT_AI_PROVIDER,
        ai_base_url=os.getenv("AI_BASE_URL", DEFAULT_AI_BASE_URL).strip()
        or DEFAULT_AI_BASE_URL,
        ai_api_key=os.getenv("AI_API_KEY", "").strip(),
        ai_model=os.getenv("AI_MODEL", DEFAULT_AI_MODEL).strip() or DEFAULT_AI_MODEL,
        ai_timeout_seconds=timeout_value,
        pdf_footer_text=footer_raw or DEFAULT_PDF_FOOTER_TEXT,
        pdf_font_path=font_path_raw or None,
    )
