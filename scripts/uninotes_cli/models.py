"""Pydantic v2 schemas mirroring `src/types/course.ts` and audit report models."""

from __future__ import annotations

from enum import Enum
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ExamType = Literal["open-book", "closed-book", "paper", "project", "other"]
ResourceType = Literal["cheat-sheet", "notes", "outline", "recall", "lab-guide"]
FileFormat = Literal["pdf", "docx", "md", "zip"]

DATE_PATTERN = r"^\d{4}-\d{2}-\d{2}$"
COURSE_ID_PATTERN = r"^[a-z0-9]+(?:-[a-z0-9]+)*$"


class CourseTip(BaseModel):
    """Student advice entry matching `CourseTip` in `src/types/course.ts`."""

    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    id: str = Field(min_length=1)
    content: str = Field(min_length=1)
    author: str = Field(min_length=1)
    semester: str = Field(min_length=1)


class ResourceItem(BaseModel):
    """Single study resource entry matching `ResourceItem` in `src/types/course.ts`."""

    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    id: str = Field(min_length=1)
    title: str = Field(min_length=1)
    type: ResourceType
    teacher: str = Field(min_length=1)
    semester: str = Field(min_length=1)
    file_format: FileFormat = Field(alias="fileFormat")
    file_size: str = Field(alias="fileSize", min_length=1)
    storage_key: str = Field(alias="storageKey", min_length=1)
    contributor: str = Field(min_length=1)
    highlight_tag: str | None = Field(default=None, alias="highlightTag")
    description: str | None = Field(default=None)
    updated_at: str = Field(alias="updatedAt", pattern=DATE_PATTERN)


class Course(BaseModel):
    """Course catalog item matching `Course` in `src/types/course.ts`."""

    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    id: str = Field(pattern=COURSE_ID_PATTERN)
    code: str | None = Field(default=None)
    name: str = Field(min_length=1)
    college: str = Field(min_length=1)
    exam_type: ExamType = Field(alias="examType")
    tips: list[CourseTip] = Field(default_factory=list)
    resources: list[ResourceItem] = Field(default_factory=list)
    updated_at: str = Field(alias="updatedAt", pattern=DATE_PATTERN)


class AuditLevel(str, Enum):
    """Three-color risk traffic light level (`RED > YELLOW > GREEN`)."""

    GREEN = "GREEN"
    YELLOW = "YELLOW"
    RED = "RED"


_AUDIT_SEVERITY: dict[AuditLevel, int] = {
    AuditLevel.GREEN: 0,
    AuditLevel.YELLOW: 1,
    AuditLevel.RED: 2,
}


def max_audit_level(*levels: AuditLevel) -> AuditLevel:
    """Return the highest-severity level among the supplied audit levels."""
    if not levels:
        return AuditLevel.GREEN
    return max(levels, key=lambda lvl: _AUDIT_SEVERITY[lvl])


class HeuristicSignal(BaseModel):
    """Single deterministic finding raised by local pre-screen heuristics."""

    code: str
    level: AuditLevel
    message: str
    pages: list[int] = Field(default_factory=list)


class HeuristicResult(BaseModel):
    """Aggregated local PDF inspection result (zero API cost)."""

    level: AuditLevel = AuditLevel.GREEN
    page_count: int = 0
    landscape_ratio: float = 0.0
    avg_chars_per_page: float = 0.0
    metadata_detected: dict[str, str] = Field(default_factory=dict)
    signals: list[HeuristicSignal] = Field(default_factory=list)
    page_texts: list[str] = Field(default_factory=list)


class AuditInput(BaseModel):
    """Normalized payload handed to any `BaseAuditProvider` implementation."""

    model_config = ConfigDict(arbitrary_types_allowed=True)

    file_path: Path
    course_name: str
    page_count: int
    sampled_pages: list[tuple[int, str]] = Field(default_factory=list)
    heuristic_summary: list[str] = Field(default_factory=list)


class ProviderAuditResult(BaseModel):
    """Normalized response returned by an AI audit provider."""

    level: AuditLevel
    reasons: list[str] = Field(default_factory=list, max_length=3)
    flagged_pages: list[int] = Field(default_factory=list)
    provider_name: str = "unknown"
    raw_response: str | None = None


class AuditReport(BaseModel):
    """Final merged report combining local heuristics and optional AI screening."""

    file_path: str
    course_name: str
    final_level: AuditLevel
    heuristic_level: AuditLevel
    ai_level: AuditLevel | None = None
    offline_only: bool = False
    page_count: int = 0
    avg_chars_per_page: float = 0.0
    landscape_ratio: float = 0.0
    reasons: list[str] = Field(default_factory=list)
    flagged_pages: list[int] = Field(default_factory=list)
    signals: list[HeuristicSignal] = Field(default_factory=list)
    provider_name: str | None = None
