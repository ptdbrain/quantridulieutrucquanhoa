"""Automated tests for referential integrity, primary key uniqueness, and survey eligibility."""

from __future__ import annotations

from pathlib import Path

import pandas as pd

from src.clean import clean_all_tables
from src.extract import ExtractionResult
from src.transform import transform_to_star_schema
from src.utils import load_config


def test_star_schema_pk_fk_and_likert_integrity() -> None:
    """Verify clean Star Schema tables enforce PKs, FKs, survey eligibility, and valid Likert scale."""
    cfg = load_config()
    raw_tables = {
        "faculties": pd.DataFrame([{"faculty_id": "FAC01", "faculty_name": "CNTT", "institution_id": "INST01"}]),
        "instructors": pd.DataFrame([
            {"instructor_id": "INS001", "instructor_name": "GV A", "faculty_id": "FAC01"},
            {"instructor_id": "INS_ORPHAN", "instructor_name": "GV Lỗi", "faculty_id": "FAC99"},
        ]),
        "courses": pd.DataFrame([
            {"course_id": "CRS001", "course_code": "CS101", "course_name": "Lập trình", "credits": "3", "faculty_id": "FAC01"},
        ]),
        "semesters": pd.DataFrame([
            {"semester_id": "2024-2025-S1", "academic_year": "2024-2025", "semester_number": "1", "semester_label": "2024-2025 HK1", "start_date": "2024-09-02", "end_date": "2025-01-12", "semester_status": "Completed"},
        ]),
        "students": pd.DataFrame([
            {"student_id": "STU0001", "cohort_year": "2023", "major_faculty_id": "FAC01", "student_status": "Active"},
            {"student_id": "STU0002", "cohort_year": "2023", "major_faculty_id": "FAC01", "student_status": "Active"},
        ]),
        "survey_questions": pd.DataFrame([
            {"question_id": "Q01", "question_code": "Q1", "question_text": "Q1", "question_category": "Design", "scale_min": "1", "scale_max": "5", "question_version": "v1.0", "equivalence_group_id": "EQ1"},
        ]),
        "sections": pd.DataFrame([
            {"section_id": "SEC0001", "course_id": "CRS001", "instructor_id": "INS001", "semester_id": "2024-2025-S1", "room_capacity": "30", "section_status": "Active"},
            {"section_id": "SEC_BAD_INS", "course_id": "CRS001", "instructor_id": "INS_ORPHAN", "semester_id": "2024-2025-S1", "room_capacity": "30", "section_status": "Active"},
        ]),
        "enrollments": pd.DataFrame([
            {"enrollment_id": "ENR001", "student_id": "STU0001", "section_id": "SEC0001", "enrollment_status": "Enrolled", "completion_status": "Completed", "final_grade": "8.0", "grade_category": "B"},
            {"enrollment_id": "ENR002", "student_id": "STU9999", "section_id": "SEC0001", "enrollment_status": "Enrolled", "completion_status": "Completed", "final_grade": "8.0", "grade_category": "B"},
        ]),
        "survey_responses": pd.DataFrame([
            {"response_id": "RSP001", "student_id": "STU0001", "section_id": "SEC0001", "submitted_at": "2025-01-05 12:00:00", "response_status": "Valid"},
            # Non-enrolled student submitting survey -> must be rejected!
            {"response_id": "RSP002", "student_id": "STU0002", "section_id": "SEC0001", "submitted_at": "2025-01-05 12:00:00", "response_status": "Valid"},
        ]),
        "survey_ratings": pd.DataFrame([
            {"response_id": "RSP001", "question_id": "Q01", "rating": "4"},
            {"response_id": "RSP001", "question_id": "Q99", "rating": "5"},
            {"response_id": "RSP002", "question_id": "Q01", "rating": "5"},
        ]),
    }

    cleaning = clean_all_tables(ExtractionResult(tables=raw_tables), config=cfg, save_outputs=False)
    wh = transform_to_star_schema(cleaning, config=cfg)

    # PK uniqueness
    assert wh.dimensions["dim_faculty"]["faculty_id"].is_unique
    assert wh.dimensions["dim_instructor"]["instructor_id"].is_unique
    assert wh.dimensions["dim_section"]["section_id"].is_unique
    assert wh.facts["fact_enrollment"]["enrollment_id"].is_unique
    assert wh.facts["fact_survey_response"]["response_id"].is_unique
    assert wh.facts["fact_survey_rating"]["rating_id"].is_unique

    # Orphan rejections cascaded cleanly
    assert len(wh.dimensions["dim_instructor"]) == 1
    assert len(wh.dimensions["dim_section"]) == 1
    assert len(wh.facts["fact_enrollment"]) == 1
    assert len(wh.facts["fact_survey_response"]) == 1
    assert len(wh.facts["fact_survey_rating"]) == 1
    assert wh.facts["fact_survey_rating"]["rating"].between(1, 5).all()


def test_warehouse_csv_integrity_if_present() -> None:
    """Verify actual persisted warehouse CSVs have zero PK duplicates or out-of-range ratings."""
    wh_dir = Path(__file__).resolve().parent.parent / "data" / "warehouse"
    if not (wh_dir / "fact_survey_rating.csv").exists():
        return
    fe = pd.read_csv(wh_dir / "fact_enrollment.csv")
    fsr = pd.read_csv(wh_dir / "fact_survey_response.csv")
    fr = pd.read_csv(wh_dir / "fact_survey_rating.csv")

    assert fe["enrollment_id"].is_unique
    assert not fe.duplicated(subset=["student_id", "section_id"]).any()
    assert fsr["response_id"].is_unique
    assert fr["rating_id"].is_unique
    assert fr["rating"].between(1, 5).all()

