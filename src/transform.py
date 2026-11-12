"""Stage C (Transformation): Build analytical Star Schema dimensions and fact tables.

All business and surrogate keys are deterministic across identical inputs and configs.
Dimension foreign keys on fact tables are derived authoritatively from `dim_section`
and `dim_course` to guarantee 1-hop Star Schema consistency in BI tools and SQL.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import pandas as pd

from src.clean import CleaningResult
from src.utils import ensure_directories, load_config

logger = logging.getLogger("university_etl.transform")


@dataclass
class WarehouseTables:
    """Container holding Star Schema dimension and fact DataFrames."""

    dimensions: dict[str, pd.DataFrame]
    facts: dict[str, pd.DataFrame]

    def all_tables(self) -> dict[str, pd.DataFrame]:
        """Return merged dictionary of all dimension and fact tables."""
        merged: dict[str, pd.DataFrame] = {}
        merged.update(self.dimensions)
        merged.update(self.facts)
        return merged


def transform_to_star_schema(
    cleaning: CleaningResult,
    config: dict[str, Any] | None = None,
) -> WarehouseTables:
    """Transform cleaned entity DataFrames into Star Schema dimensions and fact tables."""
    cfg = config if config is not None else load_config()
    clean = cleaning.clean_tables
    rules = cfg["cleaning_rules"]
    inst_name = cfg["project"]["institution_name"]

    # ------------------------------------------------------------------
    # Dimension Tables
    # ------------------------------------------------------------------
    dim_faculty = clean["faculties"].copy()
    dim_faculty["institution_name"] = inst_name
    dim_faculty = dim_faculty[
        ["faculty_id", "faculty_name", "institution_id", "institution_name"]
    ].sort_values("faculty_id").reset_index(drop=True)

    dim_instructor = clean["instructors"].copy()[
        ["instructor_id", "instructor_name", "faculty_id"]
    ].sort_values("instructor_id").reset_index(drop=True)

    dim_course = clean["courses"].copy()[
        ["course_id", "course_code", "course_name", "credits", "faculty_id"]
    ].sort_values("course_id").reset_index(drop=True)

    dim_semester = clean["semesters"].copy()[
        [
            "semester_id",
            "academic_year",
            "semester_number",
            "semester_label",
            "semester_order",
            "start_date",
            "end_date",
            "semester_status",
        ]
    ].sort_values("semester_order").reset_index(drop=True)

    dim_student = clean["students"].copy()[
        ["student_id", "cohort_year", "major_faculty_id", "student_status"]
    ].sort_values("student_id").reset_index(drop=True)

    dim_survey_question = clean["survey_questions"].copy()
    q_cols = [
        "question_id",
        "question_code",
        "question_text",
        "question_category",
        "scale_min",
        "scale_max",
        "question_version",
        "equivalence_group_id",
    ]
    for col in q_cols:
        if col not in dim_survey_question.columns:
            dim_survey_question[col] = "v1.0" if col == "question_version" else None
    dim_survey_question = dim_survey_question[q_cols].sort_values("question_id").reset_index(drop=True)

    # Enrich dim_section with authoritative faculty_id from dim_course
    dim_section = clean["sections"].merge(
        dim_course[["course_id", "faculty_id"]],
        on="course_id",
        how="left",
        validate="many_to_one",
    )[
        [
            "section_id",
            "course_id",
            "instructor_id",
            "semester_id",
            "faculty_id",
            "room_capacity",
            "section_status",
        ]
    ].sort_values("section_id").reset_index(drop=True)

    dimensions = {
        "dim_faculty": dim_faculty,
        "dim_instructor": dim_instructor,
        "dim_course": dim_course,
        "dim_semester": dim_semester,
        "dim_student": dim_student,
        "dim_section": dim_section,
        "dim_survey_question": dim_survey_question,
    }

    # Lookup helper from dim_section + dim_semester
    sec_ctx = dim_section[
        ["section_id", "course_id", "instructor_id", "semester_id", "faculty_id", "section_status"]
    ].merge(
        dim_semester[["semester_id", "semester_status"]],
        on="semester_id",
        how="left",
        validate="many_to_one",
    )

    # ------------------------------------------------------------------
    # Fact Tables (1-hop Star Schema FKs)
    # ------------------------------------------------------------------
    fact_enr = clean["enrollments"].merge(
        sec_ctx,
        on="section_id",
        how="left",
        validate="many_to_one",
    )
    fact_enr["is_valid_enrollment"] = (
        fact_enr["enrollment_status"].isin(rules["valid_enrollment_statuses"])
        & fact_enr["section_status"].isin(rules["active_section_statuses"])
    )
    fact_enr["is_completed"] = fact_enr["completion_status"] == "Completed"
    fact_enr["is_completion_eligible"] = (
        fact_enr["semester_status"].isin(rules["completed_semester_statuses"])
        & fact_enr["section_status"].isin(rules["active_section_statuses"])
        & fact_enr["enrollment_status"].isin(rules["allowed_enrollment_statuses"])
    )
    fact_enr["is_passed"] = fact_enr["is_passed"].astype(bool)

    fact_enrollment = fact_enr[
        [
            "enrollment_id",
            "student_id",
            "section_id",
            "course_id",
            "instructor_id",
            "semester_id",
            "faculty_id",
            "enrollment_status",
            "completion_status",
            "final_grade",
            "grade_category",
            "is_passed",
            "is_valid_enrollment",
            "is_completed",
            "is_completion_eligible",
        ]
    ].sort_values("enrollment_id").reset_index(drop=True)

    # Survey ratings & responses
    expected_q_cnt = int(len(dim_survey_question))
    raw_rat = clean["survey_ratings"].copy()
    answered_counts = (
        raw_rat.groupby("response_id")["question_id"].nunique().rename("answered_question_count")
    )

    fact_rsp = clean["survey_responses"].merge(
        sec_ctx[["section_id", "course_id", "instructor_id", "semester_id", "faculty_id"]],
        on="section_id",
        how="left",
        validate="many_to_one",
    ).merge(
        answered_counts,
        on="response_id",
        how="left",
    )
    fact_rsp["answered_question_count"] = fact_rsp["answered_question_count"].fillna(0).astype(int)
    fact_rsp["expected_question_count"] = expected_q_cnt
    fact_rsp["is_complete_response"] = fact_rsp["answered_question_count"] >= expected_q_cnt

    # If a submitted response had 0 valid ratings after cleaning (e.g. all invalid ratings quarantined),
    # mark response_status as Invalid_No_Ratings? Keep Valid only if answered_question_count >= 1!
    has_zero_ratings = fact_rsp["answered_question_count"] == 0
    if has_zero_ratings.any():
        logger.warning(
            "Found %d survey responses with 0 remaining valid ratings; flagging response_status='Invalid'",
            int(has_zero_ratings.sum()),
        )
        fact_rsp.loc[has_zero_ratings, "response_status"] = "Invalid"

    fact_survey_response = fact_rsp[
        [
            "response_id",
            "student_id",
            "section_id",
            "course_id",
            "instructor_id",
            "semester_id",
            "faculty_id",
            "submitted_at",
            "response_status",
            "answered_question_count",
            "expected_question_count",
            "is_complete_response",
        ]
    ].sort_values("response_id").reset_index(drop=True)

    fact_rat = raw_rat.merge(
        fact_survey_response[
            [
                "response_id",
                "student_id",
                "section_id",
                "course_id",
                "instructor_id",
                "semester_id",
                "faculty_id",
            ]
        ],
        on="response_id",
        how="inner",
        validate="many_to_one",
    )
    fact_rat["rating_id"] = fact_rat["response_id"] + "_" + fact_rat["question_id"]
    fact_survey_rating = fact_rat[
        [
            "rating_id",
            "response_id",
            "question_id",
            "student_id",
            "section_id",
            "course_id",
            "instructor_id",
            "semester_id",
            "faculty_id",
            "rating",
        ]
    ].sort_values(["response_id", "question_id"]).reset_index(drop=True)

    facts = {
        "fact_enrollment": fact_enrollment,
        "fact_survey_response": fact_survey_response,
        "fact_survey_rating": fact_survey_rating,
    }

    for name, df in {**dimensions, **facts}.items():
        logger.info("Transformed %-22s -> %d rows", name, len(df))

    return WarehouseTables(dimensions=dimensions, facts=facts)

