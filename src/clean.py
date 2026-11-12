"""Stage B (Cleaning): Normalization, missing-value rules, deduplication, and quarantine.

Every raw record is strictly accounted for:
    raw_row_count == clean_row_count + rejected_row_count
Invalid, unrepairable, duplicate, or referentially broken records are quarantined
into `data/rejected/` with explicit `rejection_reason` metadata rather than
being silently dropped or artificially imputed.
"""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Any

import pandas as pd

from src.extract import ExtractionResult
from src.utils import ensure_directories, load_config, write_json

logger = logging.getLogger("university_etl.clean")


@dataclass
class CleaningResult:
    """Outputs and audit counts from Stage B cleaning."""

    clean_tables: dict[str, pd.DataFrame]
    rejected_tables: dict[str, pd.DataFrame]
    audit_summary: dict[str, Any] = field(default_factory=dict)


def normalize_id(value: Any) -> str | None:
    """Normalize standard identifier tokens (strip, uppercase, remove separators)."""
    if value is None or pd.isna(value):
        return None
    text = str(value).strip().upper()
    if not text or text in {"NAN", "NONE", "NULL", "NA", "N/A"}:
        return None
    # Remove spaces, underscores, hyphens inside codes like 'fac_01' -> 'FAC01', 'ins-003' -> 'INS003'
    cleaned = re.sub(r"[\s_\-]+", "", text)
    return cleaned or None


def normalize_course_code(value: Any) -> str | None:
    """Normalize course code to compact uppercase alphanumeric format (e.g. ' cs-101 ' -> 'CS101')."""
    return normalize_id(value)


def normalize_semester_value(value: Any) -> str | None:
    """Normalize messy semester representations into canonical 'YYYY-YYYY-S[1|2]'."""
    if value is None or pd.isna(value):
        return None
    text = str(value).strip()
    if not text or text.upper() in {"NAN", "NONE", "NULL", "NA", "N/A"}:
        return None

    # Canonical or underscore/slash/space variants: 2022-2023-S1, 2022-2023_s2, 2022/2023-S1
    m = re.match(r"^(\d{4})[-_/](\d{4})[-_\s/]*[Ss](\d+)$", text)
    if m:
        return f"{m.group(1)}-{m.group(2)}-S{int(m.group(3))}"

    # Vietnamese variants: 'HK1 2022-2023', '2022-2023 HK1', '2022/2023 - Kỳ 1', '2022_2023_1'
    m = re.match(r"^(?:HK|Kỳ|Ky|Học\s*kỳ|Hoc\s*ky)\s*(\d+)\s*[-_/,\s]*(\d{4})[-_/](\d{4})$", text, re.IGNORECASE)
    if m:
        return f"{m.group(2)}-{m.group(3)}-S{int(m.group(1))}"

    m = re.match(r"^(\d{4})[-_/](\d{4})\s*[-_/,\s]*(?:HK|Kỳ|Ky|Học\s*kỳ|Hoc\s*ky)?\s*(\d+)$", text, re.IGNORECASE)
    if m:
        return f"{m.group(1)}-{m.group(2)}-S{int(m.group(3))}"

    # Seasonal English variants: 'Fall 2023' -> '2023-2024-S1', 'Spring 2025' -> '2024-2025-S2'
    m = re.match(r"^(Fall|Autumn)\s+(\d{4})$", text, re.IGNORECASE)
    if m:
        yr = int(m.group(2))
        return f"{yr}-{yr + 1}-S1"

    m = re.match(r"^Spring\s+(\d{4})$", text, re.IGNORECASE)
    if m:
        yr = int(m.group(1))
        return f"{yr - 1}-{yr}-S2"

    return text.upper()


def parse_date_iso(value: Any, include_time: bool = False) -> str | None:
    """Parse heterogeneous date/timestamp strings into ISO-8601 format."""
    if value is None or pd.isna(value):
        return None
    text = str(value).strip()
    if not text or text.upper() in {"NAN", "NONE", "NULL", "NA", "N/A"}:
        return None

    date_formats = [
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%dT%H:%M:%S",
        "%Y-%m-%d %H:%M",
        "%d/%m/%Y %H:%M:%S",
        "%d/%m/%Y %H:%M",
        "%d-%m-%Y %H:%M:%S",
        "%d-%m-%Y %H:%M",
        "%b %d, %Y %H:%M:%S",
        "%b %d, %Y %H:%M",
        "%Y-%m-%d",
        "%d/%m/%Y",
        "%Y/%m/%d",
        "%d-%m-%Y",
        "%b %d, %Y",
    ]
    for fmt in date_formats:
        try:
            dt = datetime.strptime(text, fmt)
            return dt.strftime("%Y-%m-%d %H:%M:%S") if include_time else dt.strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def parse_decimal_number(value: Any) -> float | None:
    """Parse numeric strings supporting whitespace and comma decimals (' 8,5 ' -> 8.5)."""
    if value is None or pd.isna(value):
        return None
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return None if pd.isna(value) else float(value)
    text = str(value).strip()
    if not text or text.upper() in {"NAN", "NONE", "NULL", "NA", "N/A"}:
        return None
    text = text.replace(" ", "").replace(",", ".")
    try:
        val = float(text)
        return None if pd.isna(val) else val
    except ValueError:
        return None


def parse_strict_int(value: Any) -> int | None:
    """Parse integer values strictly (accepts ' 4 ', '5.0'; rejects '4.5', 'N/A')."""
    num = parse_decimal_number(value)
    if num is None:
        return None
    if not num.is_integer():
        return None
    return int(num)


def derive_grade_category(grade: float, grade_scale: list[dict[str, Any]]) -> str:
    """Derive letter grade category from numeric score using configured thresholds."""
    for rule in grade_scale:
        low = float(rule["min_inclusive"])
        if "max_inclusive" in rule:
            if low <= grade <= float(rule["max_inclusive"]):
                return str(rule["category"])
        else:
            if low <= grade < float(rule["max_exclusive"]):
                return str(rule["category"])
    return "F"


def _reject_rows(
    df: pd.DataFrame,
    mask: pd.Series,
    reason: str,
    rejected_chunks: list[pd.DataFrame],
) -> pd.DataFrame:
    """Move rows matching `mask` into `rejected_chunks` with `rejection_reason`."""
    if not mask.any():
        return df
    bad = df.loc[mask].copy()
    bad["rejection_reason"] = reason
    rejected_chunks.append(bad)
    return df.loc[~mask].copy()


def _finalize_rejected(raw_cols: list[str], rejected_chunks: list[pd.DataFrame]) -> pd.DataFrame:
    """Concatenate rejected chunks cleanly preserving raw columns + rejection_reason."""
    cols = list(raw_cols) + ["rejection_reason"]
    if not rejected_chunks:
        return pd.DataFrame(columns=cols)
    out = pd.concat(rejected_chunks, ignore_index=True)
    for c in cols:
        if c not in out.columns:
            out[c] = None
    return out[cols]


def clean_all_tables(
    extraction: ExtractionResult,
    config: dict[str, Any] | None = None,
    base_dir: Path | None = None,
    save_outputs: bool = True,
) -> CleaningResult:
    """Run full Stage B cleaning, normalization, deduplication, and integrity checks."""
    cfg = config if config is not None else load_config()
    rules = cfg["cleaning_rules"]
    grade_scale = rules["grade_scale"]
    pass_threshold = float(rules["pass_threshold"])
    likert_min = int(rules["likert_min"])
    likert_max = int(rules["likert_max"])
    grade_min = float(rules["grade_min"])
    grade_max = float(rules["grade_max"])
    valid_credits = set(int(c) for c in rules["valid_credits"])
    min_cap = int(rules["min_room_capacity"])
    max_cap = int(rules["max_room_capacity"])

    raw = extraction.tables
    clean_tables: dict[str, pd.DataFrame] = {}
    rejected_tables: dict[str, pd.DataFrame] = {}
    stats_per_table: dict[str, dict[str, Any]] = {}

    # ------------------------------------------------------------------
    # 1. FACULTIES
    # ------------------------------------------------------------------
    df = raw["faculties"].copy()
    raw_cols = list(df.columns)
    rej: list[pd.DataFrame] = []
    df["faculty_id"] = df["faculty_id"].map(normalize_id)
    df["institution_id"] = df["institution_id"].map(normalize_id)
    df["faculty_name"] = df["faculty_name"].map(lambda x: str(x).strip() if pd.notna(x) else None)

    df = _reject_rows(
        df,
        df["faculty_id"].isna() | df["faculty_name"].isna() | df["institution_id"].isna(),
        "MISSING_REQUIRED_FIELD",
        rej,
    )
    df = _reject_rows(df, df.duplicated(subset=["faculty_id"], keep="first"), "DUPLICATE_PRIMARY_KEY", rej)
    clean_tables["faculties"] = df.reset_index(drop=True)
    rejected_tables["faculties"] = _finalize_rejected(raw_cols, rej)
    valid_faculty_ids = set(clean_tables["faculties"]["faculty_id"])

    # ------------------------------------------------------------------
    # 2. SEMESTERS
    # ------------------------------------------------------------------
    df = raw["semesters"].copy()
    raw_cols = list(df.columns)
    rej = []
    normalized_count_sem = 0

    df["semester_id"] = df["semester_id"].map(normalize_semester_value)
    df["academic_year"] = df["academic_year"].map(lambda x: str(x).strip() if pd.notna(x) else None)
    df["semester_number"] = df["semester_number"].map(parse_strict_int)
    df["start_date"] = df["start_date"].map(lambda x: parse_date_iso(x, include_time=False))
    df["end_date"] = df["end_date"].map(lambda x: parse_date_iso(x, include_time=False))
    df["semester_status"] = df["semester_status"].map(lambda x: str(x).strip() if pd.notna(x) else None)

    # Derive missing semester_label cleanly from academic_year + semester_number
    missing_label = df["semester_label"].isna() & df["academic_year"].notna() & df["semester_number"].notna()
    normalized_count_sem += int(missing_label.sum())
    df.loc[missing_label, "semester_label"] = df.loc[missing_label].apply(
        lambda r: f"{r['academic_year']} HK{int(r['semester_number'])}", axis=1
    )
    df["semester_label"] = df["semester_label"].map(lambda x: str(x).strip() if pd.notna(x) else None)

    df = _reject_rows(
        df,
        df["semester_id"].isna()
        | df["academic_year"].isna()
        | df["semester_number"].isna()
        | df["start_date"].isna()
        | df["end_date"].isna()
        | df["semester_status"].isna(),
        "MISSING_OR_INVALID_REQUIRED_FIELD",
        rej,
    )
    df = _reject_rows(
        df,
        ~df["semester_number"].isin([1, 2]) | ~df["semester_status"].isin(rules["allowed_semester_statuses"]),
        "INVALID_SEMESTER_VALUE",
        rej,
    )
    df = _reject_rows(df, df["start_date"] >= df["end_date"], "INVALID_DATE_RANGE", rej)
    df = _reject_rows(df, df.duplicated(subset=["semester_id"], keep="first"), "DUPLICATE_PRIMARY_KEY", rej)
    df["semester_number"] = df["semester_number"].astype(int)
    # Deterministic chronological order
    df = df.sort_values(["academic_year", "semester_number", "semester_id"]).reset_index(drop=True)
    df["semester_order"] = range(1, len(df) + 1)
    clean_tables["semesters"] = df
    rejected_tables["semesters"] = _finalize_rejected(raw_cols, rej)
    valid_semester_ids = set(clean_tables["semesters"]["semester_id"])

    # ------------------------------------------------------------------
    # 3. INSTRUCTORS
    # ------------------------------------------------------------------
    df = raw["instructors"].copy()
    raw_cols = list(df.columns)
    rej = []
    df["instructor_id"] = df["instructor_id"].map(normalize_id)
    df["faculty_id"] = df["faculty_id"].map(normalize_id)
    df["instructor_name"] = df["instructor_name"].map(lambda x: str(x).strip() if pd.notna(x) else None)

    df = _reject_rows(
        df,
        df["instructor_id"].isna() | df["instructor_name"].isna() | df["faculty_id"].isna(),
        "MISSING_REQUIRED_FIELD",
        rej,
    )
    df = _reject_rows(df, df.duplicated(subset=["instructor_id"], keep="first"), "DUPLICATE_PRIMARY_KEY", rej)
    df = _reject_rows(df, ~df["faculty_id"].isin(valid_faculty_ids), "FK_MISSING_FACULTY", rej)
    clean_tables["instructors"] = df.reset_index(drop=True)
    rejected_tables["instructors"] = _finalize_rejected(raw_cols, rej)
    valid_instructor_ids = set(clean_tables["instructors"]["instructor_id"])

    # ------------------------------------------------------------------
    # 4. COURSES
    # ------------------------------------------------------------------
    df = raw["courses"].copy()
    raw_cols = list(df.columns)
    rej = []
    orig_codes = df["course_code"].astype(str)
    df["course_id"] = df["course_id"].map(normalize_id)
    df["course_code"] = df["course_code"].map(normalize_course_code)
    df["faculty_id"] = df["faculty_id"].map(normalize_id)
    df["course_name"] = df["course_name"].map(lambda x: str(x).strip() if pd.notna(x) else None)
    df["credits"] = df["credits"].map(parse_strict_int)
    norm_courses_cnt = int((orig_codes != df["course_code"].astype(str)).sum())

    df = _reject_rows(
        df,
        df["course_id"].isna()
        | df["course_code"].isna()
        | df["course_name"].isna()
        | df["credits"].isna()
        | df["faculty_id"].isna(),
        "MISSING_REQUIRED_FIELD",
        rej,
    )
    df = _reject_rows(df, ~df["credits"].isin(valid_credits), "INVALID_CREDITS_VALUE", rej)
    df = _reject_rows(df, df.duplicated(subset=["course_id"], keep="first"), "DUPLICATE_PRIMARY_KEY", rej)
    df = _reject_rows(df, ~df["faculty_id"].isin(valid_faculty_ids), "FK_MISSING_FACULTY", rej)
    df["credits"] = df["credits"].astype(int)
    clean_tables["courses"] = df.reset_index(drop=True)
    rejected_tables["courses"] = _finalize_rejected(raw_cols, rej)
    valid_course_ids = set(clean_tables["courses"]["course_id"])

    # ------------------------------------------------------------------
    # 5. STUDENTS
    # ------------------------------------------------------------------
    df = raw["students"].copy()
    raw_cols = list(df.columns)
    rej = []
    df["student_id"] = df["student_id"].map(normalize_id)
    df["major_faculty_id"] = df["major_faculty_id"].map(normalize_id)
    df["cohort_year"] = df["cohort_year"].map(parse_strict_int)
    df["student_status"] = df["student_status"].map(lambda x: str(x).strip() if pd.notna(x) else None)

    df = _reject_rows(
        df,
        df["student_id"].isna()
        | df["major_faculty_id"].isna()
        | df["cohort_year"].isna()
        | df["student_status"].isna(),
        "MISSING_REQUIRED_FIELD",
        rej,
    )
    df = _reject_rows(df, ~df["cohort_year"].between(2000, 2035), "INVALID_COHORT_YEAR", rej)
    df = _reject_rows(df, df.duplicated(subset=["student_id"], keep="first"), "DUPLICATE_PRIMARY_KEY", rej)
    df = _reject_rows(df, ~df["major_faculty_id"].isin(valid_faculty_ids), "FK_MISSING_FACULTY", rej)
    df["cohort_year"] = df["cohort_year"].astype(int)
    clean_tables["students"] = df.reset_index(drop=True)
    rejected_tables["students"] = _finalize_rejected(raw_cols, rej)
    valid_student_ids = set(clean_tables["students"]["student_id"])

    # ------------------------------------------------------------------
    # 6. SURVEY QUESTIONS
    # ------------------------------------------------------------------
    df = raw["survey_questions"].copy()
    raw_cols = list(df.columns)
    rej = []
    df["question_id"] = df["question_id"].map(normalize_id)
    df["question_code"] = df["question_code"].map(normalize_id)
    df["scale_min"] = df["scale_min"].map(parse_strict_int)
    df["scale_max"] = df["scale_max"].map(parse_strict_int)
    for txt_col in ("question_text", "question_category", "question_version", "equivalence_group_id"):
        if txt_col in df.columns:
            df[txt_col] = df[txt_col].map(lambda x: str(x).strip() if pd.notna(x) else None)

    df = _reject_rows(
        df,
        df["question_id"].isna() | df["question_code"].isna() | df["question_text"].isna(),
        "MISSING_REQUIRED_FIELD",
        rej,
    )
    df = _reject_rows(
        df,
        (df["scale_min"] != likert_min) | (df["scale_max"] != likert_max),
        "INVALID_LIKERT_SCALE_DEFINITION",
        rej,
    )
    df = _reject_rows(df, df.duplicated(subset=["question_id"], keep="first"), "DUPLICATE_PRIMARY_KEY", rej)
    df["scale_min"] = df["scale_min"].astype(int)
    df["scale_max"] = df["scale_max"].astype(int)
    clean_tables["survey_questions"] = df.reset_index(drop=True)
    rejected_tables["survey_questions"] = _finalize_rejected(raw_cols, rej)
    valid_question_ids = set(clean_tables["survey_questions"]["question_id"])

    # ------------------------------------------------------------------
    # 7. CLASS SECTIONS
    # ------------------------------------------------------------------
    df = raw["sections"].copy()
    raw_cols = list(df.columns)
    rej = []
    orig_sem = df["semester_id"].astype(str)
    orig_ins = df["instructor_id"].astype(str)
    df["section_id"] = df["section_id"].map(normalize_id)
    df["course_id"] = df["course_id"].map(normalize_id)
    df["instructor_id"] = df["instructor_id"].map(normalize_id)
    df["semester_id"] = df["semester_id"].map(normalize_semester_value)
    df["room_capacity"] = df["room_capacity"].map(parse_strict_int)
    df["section_status"] = df["section_status"].map(lambda x: str(x).strip().title() if pd.notna(x) else None)
    norm_sec_cnt = int(((orig_sem != df["semester_id"].astype(str)) | (orig_ins != df["instructor_id"].astype(str))).sum())

    df = _reject_rows(
        df,
        df["section_id"].isna()
        | df["course_id"].isna()
        | df["instructor_id"].isna()
        | df["semester_id"].isna()
        | df["room_capacity"].isna()
        | df["section_status"].isna(),
        "MISSING_REQUIRED_FIELD",
        rej,
    )
    df = _reject_rows(
        df,
        ~df["room_capacity"].between(min_cap, max_cap),
        "INVALID_ROOM_CAPACITY",
        rej,
    )
    df = _reject_rows(
        df,
        ~df["section_status"].isin(rules["allowed_section_statuses"]),
        "INVALID_SECTION_STATUS",
        rej,
    )
    df = _reject_rows(df, df.duplicated(subset=["section_id"], keep="first"), "DUPLICATE_PRIMARY_KEY", rej)
    df = _reject_rows(df, ~df["course_id"].isin(valid_course_ids), "FK_MISSING_COURSE", rej)
    df = _reject_rows(df, ~df["instructor_id"].isin(valid_instructor_ids), "FK_MISSING_INSTRUCTOR", rej)
    df = _reject_rows(df, ~df["semester_id"].isin(valid_semester_ids), "FK_MISSING_SEMESTER", rej)
    df["room_capacity"] = df["room_capacity"].astype(int)
    clean_tables["sections"] = df.reset_index(drop=True)
    rejected_tables["sections"] = _finalize_rejected(raw_cols, rej)
    valid_section_ids = set(clean_tables["sections"]["section_id"])
    active_section_ids = set(
        clean_tables["sections"].loc[
            clean_tables["sections"]["section_status"].isin(rules["active_section_statuses"]), "section_id"
        ]
    )

    # ------------------------------------------------------------------
    # 8. ENROLLMENTS
    # ------------------------------------------------------------------
    df = raw["enrollments"].copy()
    raw_cols = list(df.columns)
    rej = []
    orig_grade_str = df["final_grade"].astype(str)
    orig_cat_isna = df["grade_category"].isna()

    df["enrollment_id"] = df["enrollment_id"].map(normalize_id)
    df["student_id"] = df["student_id"].map(normalize_id)
    df["section_id"] = df["section_id"].map(normalize_id)
    status_map_enr = {"ENROLLED": "Enrolled", "WITHDRAWN": "Withdrawn"}
    status_map_comp = {
        "COMPLETED": "Completed",
        "INCOMPLETE": "Incomplete",
        "WITHDRAWN": "Withdrawn",
        "IN_PROGRESS": "In_Progress",
    }
    df["enrollment_status"] = df["enrollment_status"].map(
        lambda x: status_map_enr.get(str(x).strip().upper(), str(x).strip()) if pd.notna(x) else None
    )
    df["completion_status"] = df["completion_status"].map(
        lambda x: status_map_comp.get(str(x).strip().upper(), str(x).strip()) if pd.notna(x) else None
    )
    df["final_grade_raw_unparseable"] = df["final_grade"].notna() & df["final_grade"].map(parse_decimal_number).isna()
    df["final_grade"] = df["final_grade"].map(parse_decimal_number)
    df["grade_category"] = df["grade_category"].map(lambda x: str(x).strip().upper() if pd.notna(x) else None)

    # Reject exact duplicate enrollment rows first? Better: reject missing required, invalid values, then PK/biz dupes
    df = _reject_rows(
        df,
        df["enrollment_id"].isna()
        | df["student_id"].isna()
        | df["section_id"].isna()
        | df["enrollment_status"].isna()
        | df["completion_status"].isna(),
        "MISSING_REQUIRED_FIELD",
        rej,
    )
    df = _reject_rows(
        df,
        ~df["enrollment_status"].isin(rules["allowed_enrollment_statuses"])
        | ~df["completion_status"].isin(rules["allowed_completion_statuses"]),
        "INVALID_ENROLLMENT_OR_COMPLETION_STATUS",
        rej,
    )
    df = _reject_rows(df, df["final_grade_raw_unparseable"], "INVALID_GRADE_FORMAT", rej)
    df = _reject_rows(
        df,
        (df["completion_status"] == "Completed") & df["final_grade"].isna(),
        "COMPLETED_MISSING_FINAL_GRADE",
        rej,
    )
    df = _reject_rows(
        df,
        df["final_grade"].notna() & ~df["final_grade"].between(grade_min, grade_max),
        "GRADE_OUT_OF_RANGE",
        rej,
    )
    df = _reject_rows(
        df,
        (df["enrollment_status"] == "Withdrawn") & (df["completion_status"] != "Withdrawn"),
        "INCONSISTENT_WITHDRAWN_COMPLETION_STATUS",
        rej,
    )

    # Derive / reconcile grade_category for valid Completed enrollments
    completed_mask = df["completion_status"] == "Completed"
    derived_cats = df.loc[completed_mask, "final_grade"].map(lambda g: derive_grade_category(float(g), grade_scale))
    derived_cat_cnt = int((completed_mask & orig_cat_isna.reindex(df.index, fill_value=False)).sum())
    df.loc[completed_mask, "grade_category"] = derived_cats
    df.loc[~completed_mask, "grade_category"] = None
    df["is_passed"] = False
    df.loc[completed_mask, "is_passed"] = df.loc[completed_mask, "final_grade"] >= pass_threshold

    # Deduplicate PK and business key (student_id, section_id)
    df = _reject_rows(df, df.duplicated(subset=["enrollment_id"], keep="first"), "DUPLICATE_PRIMARY_KEY", rej)
    df = _reject_rows(
        df,
        df.duplicated(subset=["student_id", "section_id"], keep="first"),
        "DUPLICATE_BUSINESS_KEY_STUDENT_SECTION",
        rej,
    )

    # Referential Integrity
    df = _reject_rows(df, ~df["student_id"].isin(valid_student_ids), "FK_MISSING_STUDENT", rej)
    df = _reject_rows(df, ~df["section_id"].isin(valid_section_ids), "FK_MISSING_SECTION", rej)
    df = _reject_rows(
        df,
        ~df["section_id"].isin(active_section_ids),
        "CANCELLED_SECTION_ENROLLMENT",
        rej,
    )

    norm_grade_fmt_cnt = int((orig_grade_str.reindex(df.index, fill_value="").str.contains(",", na=False)).sum())
    df = df.drop(columns=["final_grade_raw_unparseable"])
    clean_tables["enrollments"] = df.reset_index(drop=True)
    rejected_tables["enrollments"] = _finalize_rejected(raw_cols, rej)

    # Build authoritative set of survey-eligible (student_id, section_id) pairs
    eligible_pairs = set(
        zip(
            clean_tables["enrollments"].loc[
                clean_tables["enrollments"]["enrollment_status"].isin(rules["valid_enrollment_statuses"]),
                "student_id",
            ],
            clean_tables["enrollments"].loc[
                clean_tables["enrollments"]["enrollment_status"].isin(rules["valid_enrollment_statuses"]),
                "section_id",
            ],
        )
    )

    # ------------------------------------------------------------------
    # 9. SURVEY RESPONSES
    # ------------------------------------------------------------------
    df = raw["survey_responses"].copy()
    raw_cols = list(df.columns)
    rej = []
    orig_sub_at = df["submitted_at"].astype(str)

    df["response_id"] = df["response_id"].map(normalize_id)
    df["student_id"] = df["student_id"].map(normalize_id)
    df["section_id"] = df["section_id"].map(normalize_id)
    df["submitted_at"] = df["submitted_at"].map(lambda x: parse_date_iso(x, include_time=True))
    df["response_status"] = df["response_status"].map(lambda x: str(x).strip().title() if pd.notna(x) else None)

    df = _reject_rows(
        df,
        df["response_id"].isna()
        | df["student_id"].isna()
        | df["section_id"].isna()
        | df["response_status"].isna(),
        "MISSING_REQUIRED_FIELD",
        rej,
    )
    df = _reject_rows(df, df["submitted_at"].isna(), "INVALID_DATE_FORMAT", rej)
    df = _reject_rows(
        df,
        ~df["response_status"].isin(rules["allowed_response_statuses"]),
        "INVALID_RESPONSE_STATUS",
        rej,
    )
    df = _reject_rows(df, df.duplicated(subset=["response_id"], keep="first"), "DUPLICATE_PRIMARY_KEY", rej)
    df = _reject_rows(
        df,
        df.duplicated(subset=["student_id", "section_id"], keep="first"),
        "DUPLICATE_BUSINESS_KEY_STUDENT_SECTION",
        rej,
    )
    df = _reject_rows(df, ~df["student_id"].isin(valid_student_ids), "FK_MISSING_STUDENT", rej)
    df = _reject_rows(df, ~df["section_id"].isin(active_section_ids), "FK_MISSING_OR_CANCELLED_SECTION", rej)

    is_eligible_series = pd.Series(
        [(s, sec) in eligible_pairs for s, sec in zip(df["student_id"], df["section_id"])],
        index=df.index,
    )
    df = _reject_rows(df, ~is_eligible_series, "UNELIGIBLE_OR_NON_ENROLLED_RESPONDENT", rej)
    norm_rsp_dates_cnt = int((orig_sub_at.reindex(df.index, fill_value="") != df["submitted_at"].astype(str)).sum())

    clean_tables["survey_responses"] = df.reset_index(drop=True)
    rejected_tables["survey_responses"] = _finalize_rejected(raw_cols, rej)
    valid_response_ids = set(clean_tables["survey_responses"]["response_id"])

    # ------------------------------------------------------------------
    # 10. SURVEY RATINGS
    # ------------------------------------------------------------------
    df = raw["survey_ratings"].copy()
    raw_cols = list(df.columns)
    rej = []
    orig_rating_str = df["rating"].astype(str)

    df["response_id"] = df["response_id"].map(normalize_id)
    df["question_id"] = df["question_id"].map(normalize_id)
    df["rating"] = df["rating"].map(parse_strict_int)

    df = _reject_rows(
        df,
        df["response_id"].isna() | df["question_id"].isna(),
        "MISSING_REQUIRED_FIELD",
        rej,
    )
    # Validate Likert scale BEFORE business-key deduplication so invalid ratings never mask valid rows
    df = _reject_rows(
        df,
        df["rating"].isna() | ~df["rating"].between(likert_min, likert_max),
        "INVALID_LIKERT_RATING",
        rej,
    )
    df = _reject_rows(
        df,
        df.duplicated(subset=["response_id", "question_id"], keep="first"),
        "DUPLICATE_RESPONSE_QUESTION",
        rej,
    )
    df = _reject_rows(df, ~df["response_id"].isin(valid_response_ids), "FK_MISSING_OR_REJECTED_RESPONSE", rej)
    df = _reject_rows(df, ~df["question_id"].isin(valid_question_ids), "FK_MISSING_QUESTION", rej)

    df["rating"] = df["rating"].astype(int)
    norm_rat_cnt = int((orig_rating_str.reindex(df.index, fill_value="") != df["rating"].astype(str)).sum())
    clean_tables["survey_ratings"] = df.reset_index(drop=True)
    rejected_tables["survey_ratings"] = _finalize_rejected(raw_cols, rej)

    # ------------------------------------------------------------------
    # Audit Reconciliation & Persist
    # ------------------------------------------------------------------
    normalized_counts = {
        "semesters": normalized_count_sem,
        "courses": norm_courses_cnt,
        "sections": norm_sec_cnt,
        "enrollments": derived_cat_cnt + norm_grade_fmt_cnt,
        "survey_responses": norm_rsp_dates_cnt,
        "survey_ratings": norm_rat_cnt,
    }

    for tbl_name, raw_df in raw.items():
        clean_df = clean_tables[tbl_name]
        rej_df = rejected_tables[tbl_name]
        if len(clean_df) + len(rej_df) != len(raw_df):
            raise AssertionError(
                f"Row accounting mismatch for '{tbl_name}': "
                f"clean({len(clean_df)}) + rejected({len(rej_df)}) != raw({len(raw_df)})"
            )
        reason_counts = (
            rej_df["rejection_reason"].value_counts().to_dict() if not rej_df.empty else {}
        )
        stats_per_table[tbl_name] = {
            "raw_rows": int(len(raw_df)),
            "clean_rows": int(len(clean_df)),
            "rejected_rows": int(len(rej_df)),
            "normalized_values": int(normalized_counts.get(tbl_name, 0)),
            "rejection_breakdown": {str(k): int(v) for k, v in reason_counts.items()},
        }
        logger.info(
            "Cleaned %-18s | raw=%6d | clean=%6d | rejected=%4d | normalized=%d",
            tbl_name,
            len(raw_df),
            len(clean_df),
            len(rej_df),
            normalized_counts.get(tbl_name, 0),
        )

    if save_outputs:
        dirs = ensure_directories(cfg, base_dir=base_dir)
        for tbl_name, clean_df in clean_tables.items():
            clean_df.to_csv(dirs["clean"] / f"{tbl_name}.csv", index=False, encoding="utf-8-sig")
        for tbl_name, rej_df in rejected_tables.items():
            rej_df.to_csv(dirs["rejected"] / f"rejected_{tbl_name}.csv", index=False, encoding="utf-8-sig")

    audit_summary = {
        "tables": stats_per_table,
        "total_raw_rows": int(sum(s["raw_rows"] for s in stats_per_table.values())),
        "total_clean_rows": int(sum(s["clean_rows"] for s in stats_per_table.values())),
        "total_rejected_rows": int(sum(s["rejected_rows"] for s in stats_per_table.values())),
        "total_normalized_values": int(sum(s["normalized_values"] for s in stats_per_table.values())),
    }
    if save_outputs:
        dirs = ensure_directories(cfg, base_dir=base_dir)
        write_json(audit_summary, dirs["rejected"] / "cleaning_audit_summary.json")

    return CleaningResult(
        clean_tables=clean_tables,
        rejected_tables=rejected_tables,
        audit_summary=audit_summary,
    )
