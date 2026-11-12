"""Hand-verified unit tests for all 11 KPIs, edge cases, and non-double-counting rules."""

from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from src.calculate_kpis import calculate_all_aggregates
from src.clean import clean_all_tables
from src.export import build_bi_ready_datasets
from src.extract import ExtractionResult
from src.transform import transform_to_star_schema
from src.utils import load_config


def _build_handcrafted_warehouse(semester_status: str = "Completed"):
    cfg = load_config()
    raw_tables = {
        "faculties": pd.DataFrame([
            {"faculty_id": "FAC01", "faculty_name": "Khoa CNTT", "institution_id": "INST01"},
        ]),
        "instructors": pd.DataFrame([
            {"instructor_id": "INS001", "instructor_name": "GV 1", "faculty_id": "FAC01"},
        ]),
        "courses": pd.DataFrame([
            {"course_id": "CRS001", "course_code": "CS101", "course_name": "Môn 1", "credits": "3", "faculty_id": "FAC01"},
            {"course_id": "CRS002", "course_code": "CS102", "course_name": "Môn 2", "credits": "3", "faculty_id": "FAC01"},
        ]),
        "semesters": pd.DataFrame([
            {
                "semester_id": "2024-2025-S1",
                "academic_year": "2024-2025",
                "semester_number": "1",
                "semester_label": "2024-2025 HK1",
                "start_date": "2024-09-02",
                "end_date": "2025-01-12",
                "semester_status": semester_status,
            },
        ]),
        "students": pd.DataFrame([
            {"student_id": f"STU000{i}", "cohort_year": "2023", "major_faculty_id": "FAC01", "student_status": "Active"}
            for i in range(1, 10)
        ]),
        "survey_questions": pd.DataFrame([
            {"question_id": "Q01", "question_code": "Q1", "question_text": "Q1", "question_category": "Design", "scale_min": "1", "scale_max": "5", "question_version": "v1.0", "equivalence_group_id": "EQ1"},
            {"question_id": "Q02", "question_code": "Q2", "question_text": "Q2", "question_category": "Teach", "scale_min": "1", "scale_max": "5", "question_version": "v1.0", "equivalence_group_id": "EQ2"},
        ]),
        "sections": pd.DataFrame([
            {"section_id": "SEC01", "course_id": "CRS001", "instructor_id": "INS001", "semester_id": "2024-2025-S1", "room_capacity": "10", "section_status": "Active"},
            # Over-capacity room: 5 enrolled / 4 capacity = 125%
            {"section_id": "SEC02", "course_id": "CRS002", "instructor_id": "INS001", "semester_id": "2024-2025-S1", "room_capacity": "4", "section_status": "Active"},
            # Cancelled section: excluded from class_count
            {"section_id": "SEC_CAN", "course_id": "CRS001", "instructor_id": "INS001", "semester_id": "2024-2025-S1", "room_capacity": "30", "section_status": "Cancelled"},
        ]),
        "enrollments": pd.DataFrame([
            # SEC01: 4 Enrolled (9.0 A pass, 7.0 B pass, 3.0 F completed-but-fail, 1 Incomplete) + 1 Withdrawn
            {"enrollment_id": "ENR01", "student_id": "STU0001", "section_id": "SEC01", "enrollment_status": "Enrolled", "completion_status": "Completed" if semester_status == "Completed" else "In_Progress", "final_grade": "9.0" if semester_status == "Completed" else None, "grade_category": "A" if semester_status == "Completed" else None},
            {"enrollment_id": "ENR02", "student_id": "STU0002", "section_id": "SEC01", "enrollment_status": "Enrolled", "completion_status": "Completed" if semester_status == "Completed" else "In_Progress", "final_grade": "7.0" if semester_status == "Completed" else None, "grade_category": "B" if semester_status == "Completed" else None},
            {"enrollment_id": "ENR03", "student_id": "STU0003", "section_id": "SEC01", "enrollment_status": "Enrolled", "completion_status": "Completed" if semester_status == "Completed" else "In_Progress", "final_grade": "3.0" if semester_status == "Completed" else None, "grade_category": "F" if semester_status == "Completed" else None},
            {"enrollment_id": "ENR04", "student_id": "STU0004", "section_id": "SEC01", "enrollment_status": "Enrolled", "completion_status": "Incomplete" if semester_status == "Completed" else "In_Progress", "final_grade": None, "grade_category": None},
            {"enrollment_id": "ENR05", "student_id": "STU0005", "section_id": "SEC01", "enrollment_status": "Withdrawn", "completion_status": "Withdrawn", "final_grade": None, "grade_category": None},
            # SEC02: 5 Enrolled (STU0001 overlaps across SEC01 & SEC02 to verify headcount vs enrollment!)
            {"enrollment_id": "ENR06", "student_id": "STU0001", "section_id": "SEC02", "enrollment_status": "Enrolled", "completion_status": "Completed" if semester_status == "Completed" else "In_Progress", "final_grade": "8.0" if semester_status == "Completed" else None, "grade_category": "B" if semester_status == "Completed" else None},
            {"enrollment_id": "ENR07", "student_id": "STU0006", "section_id": "SEC02", "enrollment_status": "Enrolled", "completion_status": "Completed" if semester_status == "Completed" else "In_Progress", "final_grade": "8.0" if semester_status == "Completed" else None, "grade_category": "B" if semester_status == "Completed" else None},
            {"enrollment_id": "ENR08", "student_id": "STU0007", "section_id": "SEC02", "enrollment_status": "Enrolled", "completion_status": "Completed" if semester_status == "Completed" else "In_Progress", "final_grade": "8.0" if semester_status == "Completed" else None, "grade_category": "B" if semester_status == "Completed" else None},
            {"enrollment_id": "ENR09", "student_id": "STU0008", "section_id": "SEC02", "enrollment_status": "Enrolled", "completion_status": "Completed" if semester_status == "Completed" else "In_Progress", "final_grade": "8.0" if semester_status == "Completed" else None, "grade_category": "B" if semester_status == "Completed" else None},
            {"enrollment_id": "ENR10", "student_id": "STU0009", "section_id": "SEC02", "enrollment_status": "Enrolled", "completion_status": "Completed" if semester_status == "Completed" else "In_Progress", "final_grade": "8.0" if semester_status == "Completed" else None, "grade_category": "B" if semester_status == "Completed" else None},
        ]),
        "survey_responses": pd.DataFrame([
            {"response_id": "RSP01", "student_id": "STU0001", "section_id": "SEC01", "submitted_at": "2025-01-05 10:00:00", "response_status": "Valid"},
            {"response_id": "RSP02", "student_id": "STU0002", "section_id": "SEC01", "submitted_at": "2025-01-05 11:00:00", "response_status": "Valid"},
            {"response_id": "RSP03", "student_id": "STU0006", "section_id": "SEC02", "submitted_at": "2025-01-06 09:00:00", "response_status": "Valid"},
        ]),
        "survey_ratings": pd.DataFrame([
            # SEC01: RSP01 answers Q01=5, Q02=4; RSP02 partial response answers Q01=3 only
            {"response_id": "RSP01", "question_id": "Q01", "rating": "5"},
            {"response_id": "RSP01", "question_id": "Q02", "rating": "4"},
            {"response_id": "RSP02", "question_id": "Q01", "rating": "3"},
            # SEC02: RSP03 answers Q01=1, Q02=1
            {"response_id": "RSP03", "question_id": "Q01", "rating": "1"},
            {"response_id": "RSP03", "question_id": "Q02", "rating": "1"},
        ]),
    }
    cleaning = clean_all_tables(ExtractionResult(tables=raw_tables), config=cfg, save_outputs=False)
    wh = transform_to_star_schema(cleaning, config=cfg)
    aggs = calculate_all_aggregates(wh, config=cfg, save_outputs=False)
    bi = build_bi_ready_datasets(wh, aggs, config=cfg, save_outputs=False)
    return cfg, wh, aggs, bi


def test_hand_calculated_kpis_exact() -> None:
    """Verify exact mathematical match against hand calculation for all core KPIs."""
    _, _, aggs, bi = _build_handcrafted_warehouse("Completed")
    sec = aggs.tables["agg_section_kpi"].set_index("section_id")

    # KPI 1 & 9: SEC01 (4/10=40%), SEC02 (5/4=125% unclipped!)
    assert sec.loc["SEC01", "valid_enrollment_count"] == 4
    assert sec.loc["SEC01", "capacity_utilization_pct"] == pytest.approx(40.0)
    assert not bool(sec.loc["SEC01", "is_over_capacity"])

    assert sec.loc["SEC02", "valid_enrollment_count"] == 5
    assert sec.loc["SEC02", "capacity_utilization_pct"] == pytest.approx(125.0)
    assert bool(sec.loc["SEC02", "is_over_capacity"])

    # KPI 2: Class count excludes Cancelled SEC_CAN
    fac = aggs.tables["agg_faculty_semester"].iloc[0]
    assert fac["class_count"] == 2
    assert fac["cancelled_class_count"] == 1
    assert fac["valid_enrollment_count"] == 9  # 4 + 5 enrollments
    # STU0001 overlaps across SEC01 & SEC02; STU0005 is Withdrawn -> 8 unique valid enrolled students!
    assert fac["unique_student_count"] == 8

    # KPI 7: Response Rate (2/4 = 50% in SEC01; 1/5 = 20% in SEC02; faculty = 3/9 = 33.33%, NOT avg 35%)
    assert sec.loc["SEC01", "valid_response_count"] == 2
    assert sec.loc["SEC01", "response_rate_pct"] == pytest.approx(50.0)
    assert sec.loc["SEC02", "response_rate_pct"] == pytest.approx(20.0)
    assert fac["response_rate_pct"] == pytest.approx(33.33, abs=0.01)

    # KPI 8: Completion Rate vs Pass Rate on SEC01
    # 5 eligible (4 Enrolled + 1 Withdrawn); 3 Completed (9.0, 7.0, 3.0); 2 Passed (9.0, 7.0)
    assert sec.loc["SEC01", "completion_eligible_count"] == 5
    assert sec.loc["SEC01", "completed_count"] == 3
    assert sec.loc["SEC01", "passed_count"] == 2
    assert sec.loc["SEC01", "completion_rate_pct"] == pytest.approx(60.0)
    assert sec.loc["SEC01", "pass_rate_among_completed_pct"] == pytest.approx(66.67, abs=0.01)
    assert sec.loc["SEC01", "pass_rate_among_eligible_pct"] == pytest.approx(40.0)

    # KPI 3 & 4: Micro-level benchmark for Q01 = (5 + 3 + 1) / 3 = 3.0 (NOT unweighted (4.0 + 1.0)/2 = 2.5!)
    qb = aggs.tables["agg_question_benchmark"]
    q1_fac = qb.loc[(qb["benchmark_scope"] == "FACULTY") & (qb["question_id"] == "Q01"), "benchmark_avg_rating"].iloc[0]
    assert q1_fac == pytest.approx(3.0)

    # KPI 6: Leave-one-out benchmark for CRS001 on Q01 = only CRS002's rating (1.0), diff = 4.0 - 1.0 = +3.0
    comp = bi["bi_survey_comparison"]
    c1_q1 = comp.loc[(comp["course_id"] == "CRS001") & (comp["question_id"] == "Q01")].iloc[0]
    assert c1_q1["course_avg_rating"] == pytest.approx(4.0)
    assert c1_q1["faculty_benchmark"] == pytest.approx(3.0)
    assert c1_q1["diff_vs_faculty"] == pytest.approx(1.0)
    assert c1_q1["faculty_benchmark_excl_course"] == pytest.approx(1.0)
    assert c1_q1["diff_vs_faculty_excl_course"] == pytest.approx(3.0)
    assert c1_q1["question_order"] == 1
    assert comp.loc[comp["question_id"] == "OVERALL", "question_order"].iloc[0] == 3

    # Chapter 2 helper checks: 50% response criterion (SEC01=50% True, SEC02=20% False) & instructor overview
    sec_perf = bi["bi_section_performance"].set_index("section_id")
    assert bool(sec_perf.loc["SEC01", "meets_min_response_50pct"]) is True
    assert bool(sec_perf.loc["SEC02", "meets_min_response_50pct"]) is False
    assert bool(sec_perf.loc["SEC01", "is_recent_rating_period"]) is True
    assert bool(sec_perf.loc["SEC01", "is_latest_rating_period"]) is True
    assert sec_perf.loc["SEC01", "course_avg_class_size"] == pytest.approx(4.0)
    assert bi["bi_instructor_overview"]["class_count"].iloc[0] == 2
    assert bi["bi_instructor_overview"]["avg_class_size"].iloc[0] == pytest.approx(4.5)

    # KPI 10: Grade distribution sums cleanly to total Completed enrollments (3 + 5 = 8)
    assert aggs.tables["agg_grade_distribution"]["student_count"].sum() == 8


def test_ongoing_semester_completion_rate_is_null() -> None:
    """Verify Ongoing semesters do not report misleading 0% completion rate."""
    _, _, aggs, _ = _build_handcrafted_warehouse("Ongoing")
    sec = aggs.tables["agg_section_kpi"]
    assert (sec["completion_eligible_count"] == 0).all()
    assert sec["completion_rate_pct"].isna().all()
