"""Unit tests for AI audit orchestrator, Mock Provider merging, and JSON fault tolerance."""

from __future__ import annotations

import io
from pathlib import Path
from types import SimpleNamespace

import pytest
from pypdf import PdfReader, PdfWriter
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
from reportlab.pdfgen import canvas

from scripts.uninotes_cli.ai_auditor import audit_pdf
from scripts.uninotes_cli.config import AppConfig
from scripts.uninotes_cli.models import AuditInput, AuditLevel, ProviderAuditResult
from scripts.uninotes_cli.providers import (
    BaseAuditProvider,
    OpenAICompatibleProvider,
    create_audit_provider,
    list_registered_providers,
    parse_provider_response,
    register_provider,
)


class MockAuditProvider(BaseAuditProvider):
    def __init__(self, result: ProviderAuditResult, *, raise_exc: Exception | None = None):
        self._result = result
        self._raise_exc = raise_exc
        self.called = False

    @property
    def name(self) -> str:
        return "mock_provider"

    def audit(self, doc_summary: AuditInput) -> ProviderAuditResult:
        self.called = True
        if self._raise_exc is not None:
            raise self._raise_exc
        return self._result


def _make_pdf(path: Path, text: str) -> Path:
    font_name = "STSong-Light"
    if font_name not in pdfmetrics.getRegisteredFontNames():
        pdfmetrics.registerFont(UnicodeCIDFont(font_name))
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=(595, 842))
    c.setFont(font_name, 11)
    c.drawString(48, 780, text)
    c.save()
    buf.seek(0)
    writer = PdfWriter()
    writer.add_page(PdfReader(buf).pages[0])
    with path.open("wb") as fp:
        writer.write(fp)
    return path


def test_parse_provider_response_handles_valid_fenced_and_broken_json() -> None:
    valid = parse_provider_response(
        '{"level":"GREEN","reasons":["未见风险","2","3","4"],"flagged_pages":[3,1,3,-1,"x",true]}',
        "test",
    )
    assert valid.level == AuditLevel.GREEN
    assert len(valid.reasons) == 3
    assert valid.flagged_pages == [1, 3]

    fenced = parse_provider_response(
        '分析如下：\n```json\n{"level": "RED", "reasons": ["疑似期末原卷"], "flagged_pages": [2]}\n```',
        "test",
    )
    assert fenced.level == AuditLevel.RED
    assert fenced.flagged_pages == [2]

    broken = parse_provider_response("这不是合法的JSON返回", "test")
    assert broken.level == AuditLevel.YELLOW
    assert "解析失败" in broken.reasons[0]

    unknown_level = parse_provider_response('{"level":"PURPLE","reasons":["未知"]}', "test")
    assert unknown_level.level == AuditLevel.YELLOW

    empty = parse_provider_response("   ", "test")
    assert empty.level == AuditLevel.YELLOW


def test_openai_compat_provider_tolerates_api_error() -> None:
    class FailingClient:
        class _Chat:
            class _Completions:
                def create(self, **kwargs):
                    raise RuntimeError("network timeout")

            completions = _Completions()

        chat = _Chat()

    provider = OpenAICompatibleProvider(
        api_key="dummy-key",
        base_url="http://localhost:11434/v1",
        model="fake-model",
        client=FailingClient(),
    )
    result = provider.audit(
        AuditInput(
            file_path=Path("demo.pdf"),
            course_name="高等数学",
            page_count=1,
            sampled_pages=[(1, "测试文本")],
        )
    )
    assert result.level == AuditLevel.YELLOW
    assert "RuntimeError" in result.reasons[0]


def test_openai_compat_provider_parses_mock_client_response() -> None:
    class SuccessClient:
        class _Chat:
            class _Completions:
                def create(self, **kwargs):
                    msg = SimpleNamespace(
                        content='```json\n{"level":"GREEN","reasons":["同学原创速查表"],"flagged_pages":[]}\n```'
                    )
                    return SimpleNamespace(choices=[SimpleNamespace(message=msg)])

            completions = _Completions()

        chat = _Chat()

    provider = OpenAICompatibleProvider(
        api_key="dummy-key",
        base_url="http://localhost:11434/v1",
        model="fake-model",
        client=SuccessClient(),
    )
    result = provider.audit(
        AuditInput(
            file_path=Path("demo.pdf"),
            course_name="线性代数",
            page_count=1,
            sampled_pages=[(1, "原创复习笔记")],
        )
    )
    assert result.level == AuditLevel.GREEN
    assert result.reasons == ["同学原创速查表"]


@pytest.mark.parametrize(
    ("heuristic_text", "ai_level", "expected_final"),
    [
        (
            "同学原创整理的线性代数复习提纲，包含矩阵秩不等式、特征值与实对称矩阵正交对角化的推导条件说明。",
            AuditLevel.GREEN,
            AuditLevel.GREEN,
        ),
        (
            "同学原创整理的线性代数复习提纲，包含矩阵秩不等式、特征值与实对称矩阵正交对角化的推导条件说明。",
            AuditLevel.YELLOW,
            AuditLevel.YELLOW,
        ),
        (
            "同学原创整理的线性代数复习提纲，包含矩阵秩不等式、特征值与实对称矩阵正交对角化的推导条件说明。",
            AuditLevel.RED,
            AuditLevel.RED,
        ),
        (
            "2026年期末考试试题 A卷 禁止外传，以下为完整课程试卷内容说明文字避免触发低文本警告。",
            AuditLevel.GREEN,
            AuditLevel.RED,
        ),
    ],
)
def test_audit_pdf_merges_highest_severity(
    tmp_path: Path,
    heuristic_text: str,
    ai_level: AuditLevel,
    expected_final: AuditLevel,
) -> None:
    pdf_path = _make_pdf(tmp_path / "case.pdf", heuristic_text)
    mock = MockAuditProvider(
        ProviderAuditResult(
            level=ai_level,
            reasons=[f"Mock 判定 {ai_level.value}"],
            flagged_pages=[1] if ai_level != AuditLevel.GREEN else [],
            provider_name="mock_provider",
        )
    )
    report = audit_pdf(pdf_path, "线性代数", provider=mock)
    assert mock.called is True
    assert report.final_level == expected_final
    assert report.ai_level == ai_level


def test_audit_pdf_offline_only_and_missing_key_fallback(tmp_path: Path) -> None:
    pdf_path = _make_pdf(
        tmp_path / "offline.pdf",
        "这是一段长度充足的同学原创复习笔记正文，用于测试离线排雷模式与无密钥自动降级行为。",
    )
    mock = MockAuditProvider(
        ProviderAuditResult(level=AuditLevel.RED, reasons=["不应调用"], provider_name="mock")
    )
    offline_report = audit_pdf(pdf_path, "操作系统", offline_only=True, provider=mock)
    assert mock.called is False
    assert offline_report.offline_only is True
    assert offline_report.final_level == AuditLevel.GREEN

    no_key_report = audit_pdf(pdf_path, "操作系统", config=AppConfig(ai_api_key=""))
    assert no_key_report.offline_only is True
    assert no_key_report.ai_level is None
    assert any("AI_API_KEY" in r for r in no_key_report.reasons)


def test_provider_factory_registration() -> None:
    assert "openai_compat" in list_registered_providers()
    custom_name = "test_dummy_provider"
    register_provider(
        custom_name,
        lambda cfg: MockAuditProvider(
            ProviderAuditResult(level=AuditLevel.GREEN, reasons=["ok"], provider_name=custom_name)
        ),
    )
    assert custom_name in list_registered_providers()
    created = create_audit_provider(AppConfig(ai_provider=custom_name))
    assert created.name == "mock_provider"
    with pytest.raises(ValueError):
        create_audit_provider(AppConfig(ai_provider="non_existent_provider"))
