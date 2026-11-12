"""Stage A (Extraction): Read raw CSV/Excel sources, validate schemas, and record metadata."""

from __future__ import annotations

import json
import logging
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import pandas as pd

from src.utils import load_config, resolve_project_path

logger = logging.getLogger("university_etl.extract")


class ExtractionError(Exception):
    """Raised when raw input files or required schema columns are missing or unreadable."""


EXPECTED_RAW_SCHEMAS: dict[str, list[str]] = {
    "faculties": ["faculty_id", "faculty_name", "institution_id"],
    "instructors": ["instructor_id", "instructor_name", "faculty_id"],
    "courses": ["course_id", "course_code", "course_name", "credits", "faculty_id"],
    "semesters": [
        "semester_id",
        "academic_year",
        "semester_number",
        "semester_label",
        "start_date",
        "end_date",
        "semester_status",
    ],
    "students": ["student_id", "cohort_year", "major_faculty_id", "student_status"],
    "sections": [
        "section_id",
        "course_id",
        "instructor_id",
        "semester_id",
        "room_capacity",
        "section_status",
    ],
    "survey_questions": [
        "question_id",
        "question_code",
        "question_text",
        "question_category",
        "scale_min",
        "scale_max",
        "question_version",
    ],
    "enrollments": [
        "enrollment_id",
        "student_id",
        "section_id",
        "enrollment_status",
        "completion_status",
        "final_grade",
        "grade_category",
    ],
    "survey_responses": [
        "response_id",
        "student_id",
        "section_id",
        "submitted_at",
        "response_status",
    ],
    "survey_ratings": ["response_id", "question_id", "rating"],
}


@dataclass
class ExtractionResult:
    """Container holding extracted raw DataFrames and source audit metadata."""

    tables: dict[str, pd.DataFrame]
    metadata: dict[str, Any] = field(default_factory=dict)


def read_tabular_file(file_path: Path) -> pd.DataFrame:
    """Read a CSV or Excel file preserving raw string representations for safe cleaning."""
    if not file_path.exists():
        raise ExtractionError(f"Required raw input file does not exist: {file_path}")

    suffix = file_path.suffix.lower()
    try:
        if suffix == ".csv":
            return pd.read_csv(
                file_path,
                dtype=str,
                keep_default_na=True,
                na_values=["", "NA", "N/A", "null", "NULL", "None", "nan"],
                encoding="utf-8-sig",
            )
        if suffix in {".xlsx", ".xls"}:
            return pd.read_excel(
                file_path,
                dtype=str,
                keep_default_na=True,
                na_values=["", "NA", "N/A", "null", "NULL", "None", "nan"],
            )
    except Exception as exc:
        raise ExtractionError(f"Failed to parse input file {file_path}: {exc}") from exc

    raise ExtractionError(f"Unsupported input file format '{suffix}' for {file_path}")


def _resolve_input_file(raw_dir: Path, table_name: str) -> Path:
    """Locate either <table_name>.csv or <table_name>.xlsx in raw_dir."""
    for ext in (".csv", ".xlsx", ".xls"):
        candidate = raw_dir / f"{table_name}{ext}"
        if candidate.exists():
            return candidate
    raise ExtractionError(
        f"Missing raw input file for entity '{table_name}' in {raw_dir} "
        "(expected .csv or .xlsx)"
    )


def extract_raw_data(
    raw_dir: Path | str | None = None,
    config: dict[str, Any] | None = None,
    base_dir: Path | None = None,
) -> ExtractionResult:
    """Extract all required raw entities, validate schemas, and record initial statistics."""
    cfg = config if config is not None else load_config()
    resolved_raw_dir = (
        Path(raw_dir)
        if raw_dir is not None
        else resolve_project_path(cfg["paths"]["raw"], base_dir=base_dir)
    )

    if not resolved_raw_dir.exists():
        raise ExtractionError(f"Raw data directory does not exist: {resolved_raw_dir}")

    provenance_path = resolved_raw_dir / "provenance.json"
    provenance_info: dict[str, Any] = {}
    if provenance_path.exists():
        with provenance_path.open("r", encoding="utf-8") as fh:
            provenance_info = json.load(fh)

    tables: dict[str, pd.DataFrame] = {}
    table_stats: dict[str, dict[str, Any]] = {}

    for entity_name, required_cols in EXPECTED_RAW_SCHEMAS.items():
        file_path = _resolve_input_file(resolved_raw_dir, entity_name)
        df = read_tabular_file(file_path)

        # Normalize column header whitespace only for header comparison
        df.columns = [str(c).strip() for c in df.columns]

        if df.empty:
            raise ExtractionError(f"Raw input file for '{entity_name}' is empty: {file_path}")

        missing_cols = [c for c in required_cols if c not in df.columns]
        if missing_cols:
            raise ExtractionError(
                f"Schema error in '{entity_name}' ({file_path.name}): "
                f"missing required columns {missing_cols}. Found: {list(df.columns)}"
            )

        null_counts = {col: int(df[col].isna().sum()) for col in df.columns}
        tables[entity_name] = df
        table_stats[entity_name] = {
            "source_file": str(file_path.name),
            "source_path": str(file_path),
            "raw_row_count": int(len(df)),
            "column_count": int(len(df.columns)),
            "columns": list(df.columns),
            "raw_null_counts": null_counts,
            "total_raw_null_cells": int(sum(null_counts.values())),
        }
        logger.info(
            "Extracted %-18s | rows=%6d | cols=%2d | null_cells=%d",
            entity_name,
            len(df),
            len(df.columns),
            sum(null_counts.values()),
        )

    metadata = {
        "raw_dir": str(resolved_raw_dir),
        "provenance": provenance_info,
        "table_stats": table_stats,
        "total_raw_rows": int(sum(s["raw_row_count"] for s in table_stats.values())),
    }
    return ExtractionResult(tables=tables, metadata=metadata)

