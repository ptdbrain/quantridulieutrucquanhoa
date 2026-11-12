"""Unit tests for Stage B data cleaning, normalization, deduplication, and quarantine."""

from __future__ import annotations

from pathlib import Path

import pandas as pd
import pytest

from src.clean import (
    clean_all_tables,
    normalize_course_code,
    normalize_id,
    normalize_semester_value,
    parse_date_iso,
    parse_decimal_number,
    parse_strict_int,
)
from src.extract import ExtractionError, ExtractionResult, read_tabular_file
from src.utils import load_config


def test_normalization_helpers() -> None:
    """Verify deterministic normalization of semester, course code, IDs, dates, and numbers."""
    assert normalize_id(" fac_01 ") == "FAC01"
    assert normalize_course_code(" cs-101 ") == "CS101"
    assert normalize_course_code("ec 305") == "EC305"

    assert normalize_semester_value("HK1 2022-2023") == "2022-2023-S1"
    assert normalize_semester_value("2022-2023_S2") == "2022-2023-S2"
    assert normalize_semester_value("2023/2024 - Kỳ 2") == "2023-2024-S2"
    assert normalize_semester_value("Fall 2023") == "2023-2024-S1"
    assert normalize_semester_value("Spring 2025") == "2024-2025-S2"

    assert parse_date_iso("04/09/2023") == "2023-09-04"
    assert parse_date_iso("15/01/2023 14:22", include_time=True) == "2023-01-15 14:22:00"
    assert parse_date_iso("Jan 10, 2024 16:05", include_time=True) == "2024-01-10 16:05:00"
    assert parse_date_iso("invalid-date") is None

    assert parse_decimal_number(" 8,5 ") == 8.5
    assert parse_decimal_number("N/A") is None
    assert parse_strict_int(" 4 ") == 4
    assert parse_strict_int("5.0") == 5
    assert parse_strict_int("4.5") is None


def test_cleaning_quarantine_dedup_and_no_imputation() -> None:
    """Verify bad records are quarantined (not silently dropped or mean-imputed) and identical valid ratings are kept."""
    cfg = load_config()

    raw_tables = {
        "faculties": pd.DataFrame([{"faculty_id": "fac_01", "faculty_name": "CNTT", "institution_id": "inst01"}]),
        "instructors": pd.DataFrame([{"instructor_id": "ins-001", "instructor_name": "GV A", "faculty_id": "FAC01"}]),
        "courses": pd.DataFrame([
            {"course_id": "CRS001", "course_code": " cs-101 ", "course_name": "Lập trình", "credits": "3", "faculty_id": "FAC01"},
            {"course_id": "CRS_BAD", "course_code": "BAD000", "course_name": "Lỗi", "credits": "0", "faculty_id": "FAC01"},
        ]),
        "semesters": pd.DataFrame([
            {"semester_id": "2024-2025-S1", "academic_year": "2024-2025", "semester_number": "1", "semester_label": None, "start_date": "02/09/2024", "end_date": "2025-01-12", "semester_status": "Completed"},
        ]),
        "students": pd.DataFrame([
            {"student_id": "STU0001", "cohort_year": "2023", "major_faculty_id": "FAC01", "student_status": "Active"},
            {"student_id": "STU0002", "cohort_year": "2023", "major_faculty_id": "FAC01", "student_status": "Active"},
            {"student_id": "STU0003", "cohort_year": "2023", "major_faculty_id": "FAC01", "student_status": "Active"},
        ]),
        "survey_questions": pd.DataFrame([
            {"question_id": "Q01", "question_code": "Q1", "question_text": "Rõ ràng", "question_category": "Design", "scale_min": "1", "scale_max": "5", "question_version": "v1.0", "equivalence_group_id": "EQ1"},
            {"question_id": "Q02", "question_code": "Q2", "question_text": "Hiệu quả", "question_category": "Teach", "scale_min": "1", "scale_max": "5", "question_version": "v1.0", "equivalence_group_id": "EQ2"},
        ]),
        "sections": pd.DataFrame([
            {"section_id": "SEC0001", "course_id": "CRS001", "instructor_id": "INS001", "semester_id": "Fall 2024", "room_capacity": "40", "section_status": "Active"},
            {"section_id": "SEC_CAN", "course_id": "CRS001", "instructor_id": "INS001", "semester_id": "2024-2025-S1", "room_capacity": "40", "section_status": "Cancelled"},
        ]),
        "enrollments": pd.DataFrame([
            # Valid completed with comma decimal and missing derivable grade_category
            {"enrollment_id": "ENR001", "student_id": "STU0001", "section_id": "SEC0001", "enrollment_status": "Enrolled", "completion_status": "Completed", "final_grade": " 8,5 ", "grade_category": None},
            # Valid duplicate business key (should quarantine second row)
            {"enrollment_id": "ENR001_DUP", "student_id": "STU0001", "section_id": "SEC0001", "enrollment_status": "Enrolled", "completion_status": "Completed", "final_grade": "7.0", "grade_category": "B"},
            # Valid withdrawn student (no grade)
            {"enrollment_id": "ENR002", "student_id": "STU0002", "section_id": "SEC0001", "enrollment_status": "Withdrawn", "completion_status": "Withdrawn", "final_grade": None, "grade_category": None},
            # Completed but missing grade -> MUST quarantine (never mean-imputed)
            {"enrollment_id": "ENR003", "student_id": "STU0003", "section_id": "SEC0001", "enrollment_status": "Enrolled", "completion_status": "Completed", "final_grade": None, "grade_category": None},
            # Valid enrolled STU0003 in second test? Let's keep STU0003 valid as Incomplete or add STU0003 missing grade quarantine
            # Cancelled section enrollment -> quarantine
            {"enrollment_id": "ENR004", "student_id": "STU0002", "section_id": "SEC_CAN", "enrollment_status": "Enrolled", "completion_status": "Completed", "final_grade": "8.0", "grade_category": "B"},
        ]),
        "survey_responses": pd.DataFrame([
            {"response_id": "RSP001", "student_id": "STU0001", "section_id": "SEC0001", "submitted_at": "10/01/2025 09:00", "response_status": "Valid"},
            # Duplicate response_id
            {"response_id": "RSP001", "student_id": "STU0001", "section_id": "SEC0001", "submitted_at": "10/01/2025 09:00", "response_status": "Valid"},
            # Withdrawn student submitting survey -> MUST quarantine
            {"response_id": "RSP_BAD_W", "student_id": "STU0002", "section_id": "SEC0001", "submitted_at": "2025-01-10 10:00:00", "response_status": "Valid"},
        ]),
        "survey_ratings": pd.DataFrame([
            # Valid ratings (two questions with identical rating value 5 must NOT be deduplicated!)
            {"response_id": "RSP001", "question_id": "Q01", "rating": " 5 "},
            {"response_id": "RSP001", "question_id": "Q02", "rating": "5.0"},
            # Out of range Likert (0, 6) -> quarantine without masking valid Q01/Q02!
            {"response_id": "RSP001", "question_id": "Q01", "rating": "6"},
            # Rating belonging to quarantined withdrawn survey -> cascade quarantine
            {"response_id": "RSP_BAD_W", "question_id": "Q01", "rating": "4"},
        ]),
    }

    res = clean_all_tables(ExtractionResult(tables=raw_tables), config=cfg, save_outputs=False)

    # Semesters derived label and normalized ISO date
    assert res.clean_tables["semesters"].loc[0, "semester_label"] == "2024-2025 HK1"
    assert res.clean_tables["semesters"].loc[0, "start_date"] == "2024-09-02"

    # Courses normalized & invalid credits quarantined
    assert res.clean_tables["courses"].loc[0, "course_code"] == "CS101"
    assert len(res.rejected_tables["courses"]) == 1

    # Sections normalized 'Fall 2024' -> '2024-2025-S1'
    assert res.clean_tables["sections"].loc[0, "semester_id"] == "2024-2025-S1"

    # Enrollments: ENR001 + ENR002 clean; ENR001_DUP, ENR003 (missing grade), ENR004 (cancelled) quarantined
    assert len(res.clean_tables["enrollments"]) == 2
    assert len(res.rejected_tables["enrollments"]) == 3
    enr1 = res.clean_tables["enrollments"].set_index("enrollment_id").loc["ENR001"]
    assert enr1["final_grade"] == 8.5
    assert enr1["grade_category"] == "A"

    # Survey ratings: both Q01=5 and Q02=5 kept (not deduped by identical value!); rating=6 & cascade quarantined
    assert len(res.clean_tables["survey_ratings"]) == 2
    assert len(res.rejected_tables["survey_ratings"]) == 2
    assert set(res.rejected_tables["survey_ratings"]["rejection_reason"]) == {
        "INVALID_LIKERT_RATING",
        "FK_MISSING_OR_REJECTED_RESPONSE",
    }


def test_extract_excel_and_missing_file_error(tmp_path: Path) -> None:
    """Verify Excel (.xlsx) input parsing preserves raw strings and missing files raise ExtractionError."""
    xlsx_path = tmp_path / "sample.xlsx"
    pd.DataFrame([{"course_code": " cs-101 ", "final_grade": " 8,5 "}]).to_excel(xlsx_path, index=False)

    df = read_tabular_file(xlsx_path)
    assert df.loc[0, "course_code"] == " cs-101 "
    assert df.loc[0, "final_grade"] == " 8,5 "

    with pytest.raises(ExtractionError):
        read_tabular_file(tmp_path / "does_not_exist.xlsx")

