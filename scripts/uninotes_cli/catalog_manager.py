"""Strict Pydantic validator and atomic writer for `src/data/courses.json`."""

from __future__ import annotations

import json
import os
import tempfile
from datetime import date
from pathlib import Path

from pydantic import ValidationError

from .models import Course, ExamType, FileFormat, ResourceItem, ResourceType


class CatalogValidationError(ValueError):
    """Raised when `courses.json` fails schema or uniqueness validation."""


def format_file_size(num_bytes: int) -> str:
    """Format byte size consistently with frontend display (e.g. `3.8 KB`, `1.2 MB`)."""
    if num_bytes < 0:
        raise ValueError("File size cannot be negative.")
    if num_bytes < 1024:
        return f"{num_bytes} B"
    kb = num_bytes / 1024
    if kb < 1024:
        return f"{kb:.1f} KB"
    mb = kb / 1024
    return f"{mb:.1f} MB"


def validate_courses_uniqueness(courses: list[Course]) -> None:
    """Ensure course IDs, resource IDs, and per-course tip IDs are unique."""
    seen_course_ids: set[str] = set()
    seen_resource_ids: set[str] = set()

    for course in courses:
        if course.id in seen_course_ids:
            raise CatalogValidationError(f"发现重复课程 ID：{course.id!r}")
        seen_course_ids.add(course.id)

        seen_tip_ids: set[str] = set()
        for tip in course.tips:
            if tip.id in seen_tip_ids:
                raise CatalogValidationError(
                    f"课程 {course.id!r} 下发现重复避坑提示 ID：{tip.id!r}"
                )
            seen_tip_ids.add(tip.id)

        for resource in course.resources:
            if resource.id in seen_resource_ids:
                raise CatalogValidationError(f"发现重复资料 ID：{resource.id!r}")
            seen_resource_ids.add(resource.id)


def load_and_validate_catalog(catalog_path: Path) -> list[Course]:
    """Load and strictly validate `courses.json` against `Course` schema."""
    if not catalog_path.is_file():
        raise FileNotFoundError(f"未找到课程索引文件：{catalog_path}")

    try:
        raw_data = json.loads(catalog_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise CatalogValidationError(f"courses.json JSON 格式错误：{exc}") from exc

    if not isinstance(raw_data, list):
        raise CatalogValidationError("courses.json 顶层结构必须是 JSON 数组。")

    courses: list[Course] = []
    for idx, item in enumerate(raw_data):
        try:
            courses.append(Course.model_validate(item))
        except ValidationError as exc:
            raise CatalogValidationError(
                f"courses.json 第 {idx + 1} 门课程校验失败：\n{exc}"
            ) from exc

    validate_courses_uniqueness(courses)
    return courses


def save_catalog_atomic(catalog_path: Path, courses: list[Course]) -> None:
    """Atomically write validated courses back to JSON (UTF-8, camelCase, 2 spaces)."""
    validate_courses_uniqueness(courses)
    payload = [
        course.model_dump(by_alias=True, exclude_none=True) for course in courses
    ]
    serialized = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"

    catalog_path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(suffix=".json.tmp", dir=str(catalog_path.parent))
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as fp:
            fp.write(serialized)
        os.replace(tmp_path, catalog_path)
    except Exception:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
        raise


def add_resource_to_catalog(
    *,
    catalog_path: Path,
    course_id: str,
    resource_id: str,
    title: str,
    resource_type: ResourceType,
    teacher: str,
    semester: str,
    file_format: FileFormat,
    storage_key: str,
    contributor: str,
    local_file: Path | None = None,
    file_size: str | None = None,
    highlight_tag: str | None = None,
    description: str | None = None,
    updated_at: str | None = None,
    # Optional fields required only when creating a new course:
    course_name: str | None = None,
    college: str | None = None,
    exam_type: ExamType | None = None,
    course_code: str | None = None,
) -> tuple[Course, ResourceItem]:
    """Validate and atomically insert a new `ResourceItem` into `courses.json`."""
    courses = load_and_validate_catalog(catalog_path)
    today_str = updated_at or date.today().isoformat()

    computed_size = file_size
    if local_file is not None:
        if not local_file.is_file():
            raise FileNotFoundError(f"用于计算大小的本地文件不存在：{local_file}")
        computed_size = format_file_size(local_file.stat().st_size)

    if not computed_size:
        raise ValueError("必须提供 `--file`（自动计算大小）或 `--file-size`。")

    new_resource = ResourceItem(
        id=resource_id,
        title=title,
        type=resource_type,
        teacher=teacher,
        semester=semester,
        fileFormat=file_format,
        fileSize=computed_size,
        storageKey=storage_key,
        contributor=contributor,
        highlightTag=highlight_tag,
        description=description,
        updatedAt=today_str,
    )

    target_course = next((c for c in courses if c.id == course_id), None)
    if target_course is None:
        if not (course_name and college and exam_type):
            raise CatalogValidationError(
                f"课程 {course_id!r} 不存在；如需自动新建课程，请同时提供 "
                "`--course-name`、`--college`、`--exam-type`。"
            )
        target_course = Course(
            id=course_id,
            code=course_code,
            name=course_name,
            college=college,
            examType=exam_type,
            tips=[],
            resources=[new_resource],
            updatedAt=today_str,
        )
        courses.append(target_course)
    else:
        target_course.resources.append(new_resource)
        target_course.updated_at = today_str

    save_catalog_atomic(catalog_path, courses)
    return target_course, new_resource
