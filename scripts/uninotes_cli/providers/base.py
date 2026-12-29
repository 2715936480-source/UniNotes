"""Abstract base protocol for UniNotes AI audit providers."""

from __future__ import annotations

from abc import ABC, abstractmethod

from ..models import AuditInput, ProviderAuditResult


class BaseAuditProvider(ABC):
    """Strategy interface decoupling audit workflow from LLM vendor SDKs.

    Extension guide:
        To add a native multimodal SDK provider (for example `GeminiNativeProvider`
        using `google-genai` to inspect scanned PDF pages directly):
        1. Create a subclass in `scripts/uninotes_cli/providers/gemini_native.py`.
        2. Implement `name` and `audit(doc_summary: AuditInput) -> ProviderAuditResult`
           (you can read `doc_summary.file_path` directly for multimodal upload).
        3. Register the provider builder inside `factory.py` using
           `register_provider("gemini_native", builder)`.
    """

    @property
    @abstractmethod
    def name(self) -> str:
        """Stable identifier of the provider (used in logs and reports)."""

    @abstractmethod
    def audit(self, doc_summary: AuditInput) -> ProviderAuditResult:
        """Evaluate the prepared audit payload and return a structured result."""
