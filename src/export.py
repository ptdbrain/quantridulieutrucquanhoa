"""Stage 6 (BI Preparation & Export): Generate BI-ready datasets, Excel workbooks,
Data Dictionary (.xlsx), and consolidated final_delivery package.
"""

from __future__ import annotations

import logging
import shutil
from pathlib import Path
from typing import Any

import numpy as np
import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
import pandas as pd

from src.calculate_kpis import AggregateResult, _safe_avg, _safe_pct
from src.transform import WarehouseTables
from src.utils import ensure_directories, load_config, write_json

logger = logging.getLogger("university_etl.export")


def build_bi_ready_datasets(
    warehouse: WarehouseTables,
    aggregates: AggregateResult,
    config: dict[str, Any] | None = None,
    base_dir: Path | None = None,
    save_outputs: bool = True,
) -> dict[str, pd.DataFrame]:
    """Construct all BI-ready datasets at explicit, non-duplicating grains."""
    cfg = config if config is not None else load_config()
    inst_id = cfg["project"]["institution_id"]
    kpi_cfg = cfg["kpi_rules"]
    recent_n = int(kpi_cfg.get("recent_rating_periods_count", 2))
    min_excellence_rr = float(kpi_cfg.get("min_excellence_response_rate_pct", 50.0))

    dim_fac = warehouse.dimensions["dim_faculty"][["faculty_id", "faculty_name"]]
    dim_ins = warehouse.dimensions["dim_instructor"][["instructor_id", "instructor_name"]]
    dim_crs = warehouse.dimensions["dim_course"][["course_id", "course_code", "course_name", "credits", "faculty_id"]]
    dim_sem = warehouse.dimensions["dim_semester"][
        ["semester_id", "academic_year", "semester_number", "semester_label", "semester_order", "semester_status"]
    ]
    dim_q = warehouse.dimensions["dim_survey_question"]

    agg_sec = aggregates.tables["agg_section_kpi"]
    agg_cs = aggregates.tables["agg_course_semester"]
    agg_is = aggregates.tables["agg_instructor_semester"]
    agg_qb = aggregates.tables["agg_question_benchmark"]
    agg_gd = aggregates.tables["agg_grade_distribution"]

    # Chapter 2 (p. 44): Identify the 2 most recent rated periods (highlighted in Blue)
    rated_sem_orders = (
        agg_sec.loc[agg_sec["valid_rating_count"] > 0, ["semester_order", "semester_id"]]
        .drop_duplicates()
        .sort_values("semester_order")
    )
    if rated_sem_orders.empty:
        rated_sem_orders = dim_sem[["semester_order", "semester_id"]].drop_duplicates().sort_values("semester_order")
    recent_rating_semester_ids = set(rated_sem_orders["semester_id"].tail(recent_n))
    latest_rating_semester_id = str(rated_sem_orders["semester_id"].iloc[-1]) if not rated_sem_orders.empty else ""

    # Chapter 2 Fig 2.1 (p. 41): Course & Faculty historical average class size reference lines
    crs_avg_size = (
        agg_sec.groupby("course_id", as_index=False)
        .agg(_sum_enr=("valid_enrollment_count", "sum"), _cnt_sec=("section_id", "nunique"))
    )
    crs_avg_size["course_avg_class_size"] = np.round(
        _safe_avg(crs_avg_size["_sum_enr"], crs_avg_size["_cnt_sec"]), 2
    )
    fac_avg_size = (
        agg_sec.groupby("faculty_id", as_index=False)
        .agg(_sum_enr=("valid_enrollment_count", "sum"), _cnt_sec=("section_id", "nunique"))
    )
    fac_avg_size["faculty_avg_class_size"] = np.round(
        _safe_avg(fac_avg_size["_sum_enr"], fac_avg_size["_cnt_sec"]), 2
    )

    # ------------------------------------------------------------------
    # Dataset A: bi_course_overview (Grain: course_id x semester_id)
    # ------------------------------------------------------------------
    bi_course_overview = (
        agg_cs.merge(dim_crs[["course_id", "course_code", "course_name", "credits"]], on="course_id", how="left")
        .merge(dim_fac, on="faculty_id", how="left")
        .merge(
            dim_sem[["semester_id", "academic_year", "semester_number", "semester_label"]],
            on="semester_id",
            how="left",
        )
    )
    bi_course_overview["avg_class_size"] = np.round(
        _safe_avg(bi_course_overview["valid_enrollment_count"], bi_course_overview["class_count"]), 2
    )
    bi_course_overview["meets_min_response_50pct"] = (
        bi_course_overview["response_rate_pct"].notna()
        & (bi_course_overview["response_rate_pct"] >= min_excellence_rr)
    )
    bi_course_overview["is_recent_rating_period"] = bi_course_overview["semester_id"].isin(recent_rating_semester_ids)
    bi_course_overview["is_latest_rating_period"] = bi_course_overview["semester_id"] == latest_rating_semester_id
    bi_course_overview = bi_course_overview[
        [
            "academic_year",
            "semester_id",
            "semester_number",
            "semester_label",
            "semester_order",
            "semester_status",
            "is_recent_rating_period",
            "is_latest_rating_period",
            "faculty_id",
            "faculty_name",
            "course_id",
            "course_code",
            "course_name",
            "credits",
            "class_count",
            "cancelled_class_count",
            "total_room_capacity",
            "valid_enrollment_count",
            "unique_student_count",
            "avg_class_size",
            "withdrawn_count",
            "remaining_seats",
            "capacity_utilization_pct",
            "utilization_status",
            "completion_eligible_count",
            "completed_count",
            "incomplete_count",
            "in_progress_count",
            "passed_count",
            "completion_rate_pct",
            "pass_rate_among_completed_pct",
            "pass_rate_among_eligible_pct",
            "final_grade_sum",
            "graded_count",
            "avg_final_grade",
            "survey_eligible_count",
            "valid_response_count",
            "complete_response_count",
            "response_rate_pct",
            "meets_min_response_50pct",
            "rating_sum",
            "valid_rating_count",
            "overall_avg_rating",
        ]
    ].sort_values(["semester_order", "faculty_id", "course_code"]).reset_index(drop=True)

    # ------------------------------------------------------------------
    # Dataset B1: bi_survey_comparison (Grain: course_id x semester_id x question_id)
    # ------------------------------------------------------------------
    bi_survey_comparison = _build_course_survey_comparison(
        warehouse=warehouse,
        agg_qb=agg_qb,
        dim_fac=dim_fac,
        dim_crs=dim_crs,
        dim_sem=dim_sem,
        dim_q=dim_q,
        inst_id=inst_id,
        recent_rating_semester_ids=recent_rating_semester_ids,
        latest_rating_semester_id=latest_rating_semester_id,
    )

    # ------------------------------------------------------------------
    # Dataset B2: bi_section_survey_comparison (Grain: section_id x question_id, supports Instructor filter)
    # ------------------------------------------------------------------
    bi_section_survey_comparison = _build_section_survey_comparison(
        warehouse=warehouse,
        agg_qb=agg_qb,
        dim_fac=dim_fac,
        dim_crs=dim_crs,
        dim_ins=dim_ins,
        dim_sem=dim_sem,
        dim_q=dim_q,
        inst_id=inst_id,
        recent_rating_semester_ids=recent_rating_semester_ids,
        latest_rating_semester_id=latest_rating_semester_id,
    )

    # ------------------------------------------------------------------
    # Dataset C: bi_grade_distribution (Grain: course_id x semester_id x grade_category)
    # ------------------------------------------------------------------
    gd_cs = (
        agg_gd.groupby(["course_id", "semester_id", "faculty_id", "semester_order", "grade_category", "grade_order"], as_index=False)
        .agg(student_count=("student_count", "sum"))
    )
    gd_tot = (
        gd_cs.groupby(["course_id", "semester_id"], as_index=False)
        .agg(course_graded_total=("student_count", "sum"))
    )
    bi_grade_distribution = (
        gd_cs.merge(gd_tot, on=["course_id", "semester_id"], how="left")
        .merge(dim_crs[["course_id", "course_code", "course_name"]], on="course_id", how="left")
        .merge(dim_fac, on="faculty_id", how="left")
        .merge(
            dim_sem[["semester_id", "academic_year", "semester_number", "semester_label"]],
            on="semester_id",
            how="left",
        )
    )
    bi_grade_distribution["grade_share_pct"] = np.round(
        _safe_pct(bi_grade_distribution["student_count"], bi_grade_distribution["course_graded_total"]), 2
    )
    bi_grade_distribution = bi_grade_distribution[
        [
            "academic_year",
            "semester_id",
            "semester_number",
            "semester_label",
            "semester_order",
            "faculty_id",
            "faculty_name",
            "course_id",
            "course_code",
            "course_name",
            "grade_category",
            "grade_order",
            "student_count",
            "course_graded_total",
            "grade_share_pct",
        ]
    ].sort_values(["semester_order", "course_code", "grade_order"]).reset_index(drop=True)

    # Dataset C2: bi_section_grade_distribution (Grain: section_id x grade_category, supports Instructor filter)
    bi_section_grade_distribution = (
        agg_gd.merge(dim_crs[["course_id", "course_code", "course_name"]], on="course_id", how="left")
        .merge(dim_ins, on="instructor_id", how="left")
        .merge(dim_fac, on="faculty_id", how="left")
        .merge(
            dim_sem[["semester_id", "academic_year", "semester_number", "semester_label"]],
            on="semester_id",
            how="left",
        )
    )[
        [
            "academic_year",
            "semester_id",
            "semester_number",
            "semester_label",
            "semester_order",
            "faculty_id",
            "faculty_name",
            "course_id",
            "course_code",
            "course_name",
            "instructor_id",
            "instructor_name",
            "section_id",
            "grade_category",
            "grade_order",
            "student_count",
            "section_graded_total",
            "grade_share_pct",
        ]
    ].sort_values(["semester_order", "course_code", "section_id", "grade_order"]).reset_index(drop=True)

    # ------------------------------------------------------------------
    # Dataset D & Section Performance: bi_section_performance & bi_capacity_overview
    # ------------------------------------------------------------------
    bi_section_performance = (
        agg_sec.merge(dim_crs[["course_id", "course_code", "course_name", "credits"]], on="course_id", how="left")
        .merge(dim_ins, on="instructor_id", how="left")
        .merge(dim_fac, on="faculty_id", how="left")
        .merge(
            dim_sem[["semester_id", "academic_year", "semester_number", "semester_label"]],
            on="semester_id",
            how="left",
        )
        .merge(crs_avg_size[["course_id", "course_avg_class_size"]], on="course_id", how="left")
        .merge(fac_avg_size[["faculty_id", "faculty_avg_class_size"]], on="faculty_id", how="left")
    )
    bi_section_performance["section_period_label"] = (
        bi_section_performance["semester_label"].astype(str)
        + " - "
        + bi_section_performance["section_id"].astype(str)
    )
    bi_section_performance["is_recent_rating_period"] = bi_section_performance["semester_id"].isin(
        recent_rating_semester_ids
    )
    bi_section_performance["is_latest_rating_period"] = (
        bi_section_performance["semester_id"] == latest_rating_semester_id
    )
    bi_section_performance["meets_min_response_50pct"] = (
        bi_section_performance["response_rate_pct"].notna()
        & (bi_section_performance["response_rate_pct"] >= min_excellence_rr)
    )
    bi_section_performance = bi_section_performance[
        [
            "academic_year",
            "semester_id",
            "semester_number",
            "semester_label",
            "semester_order",
            "semester_status",
            "is_recent_rating_period",
            "is_latest_rating_period",
            "faculty_id",
            "faculty_name",
            "course_id",
            "course_code",
            "course_name",
            "credits",
            "instructor_id",
            "instructor_name",
            "section_id",
            "section_period_label",
            "section_status",
            "room_capacity",
            "valid_enrollment_count",
            "course_avg_class_size",
            "faculty_avg_class_size",
            "withdrawn_count",
            "remaining_seats",
            "capacity_utilization_pct",
            "is_near_capacity",
            "is_over_capacity",
            "utilization_status",
            "completion_eligible_count",
            "completed_count",
            "incomplete_count",
            "passed_count",
            "completion_rate_pct",
            "pass_rate_among_completed_pct",
            "avg_final_grade",
            "survey_eligible_count",
            "valid_response_count",
            "complete_response_count",
            "response_rate_pct",
            "is_low_response_alert",
            "meets_min_response_50pct",
            "rating_sum",
            "valid_rating_count",
            "overall_avg_rating",
        ]
    ].sort_values(["semester_order", "faculty_id", "course_code", "section_id"]).reset_index(drop=True)

    bi_capacity_overview = bi_section_performance[
        [
            "academic_year",
            "semester_id",
            "semester_number",
            "semester_label",
            "semester_order",
            "is_recent_rating_period",
            "faculty_id",
            "faculty_name",
            "course_id",
            "course_code",
            "course_name",
            "instructor_id",
            "instructor_name",
            "section_id",
            "section_period_label",
            "room_capacity",
            "valid_enrollment_count",
            "course_avg_class_size",
            "faculty_avg_class_size",
            "remaining_seats",
            "capacity_utilization_pct",
            "is_near_capacity",
            "is_over_capacity",
            "utilization_status",
        ]
    ].copy()

    # ------------------------------------------------------------------
    # Dataset E: bi_enrollment_trends (Grain: course_id x semester_id)
    # ------------------------------------------------------------------
    bi_enrollment_trends = (
        agg_cs.merge(dim_crs[["course_id", "course_code", "course_name"]], on="course_id", how="left")
        .merge(dim_fac, on="faculty_id", how="left")
        .merge(
            dim_sem[["semester_id", "academic_year", "semester_number", "semester_label"]],
            on="semester_id",
            how="left",
        )
    )
    bi_enrollment_trends["is_recent_rating_period"] = bi_enrollment_trends["semester_id"].isin(
        recent_rating_semester_ids
    )
    bi_enrollment_trends = bi_enrollment_trends[
        [
            "academic_year",
            "semester_id",
            "semester_number",
            "semester_label",
            "semester_order",
            "is_recent_rating_period",
            "faculty_id",
            "faculty_name",
            "course_id",
            "course_code",
            "course_name",
            "class_count",
            "cancelled_class_count",
            "valid_enrollment_count",
            "unique_student_count",
            "prev_semester_enrollment",
            "abs_change_vs_prev_sem",
            "pct_change_vs_prev_sem",
            "yoy_same_sem_enrollment",
            "abs_change_yoy",
            "pct_change_yoy",
            "is_abnormal_drop_alert",
        ]
    ].sort_values(["course_code", "semester_order"]).reset_index(drop=True)

    # ------------------------------------------------------------------
    # Dataset F: bi_instructor_overview (Chapter 2 p. 40: Instructor teaching load & metrics over time)
    # ------------------------------------------------------------------
    bi_instructor_overview = (
        agg_is.merge(dim_ins, on="instructor_id", how="left")
        .merge(dim_fac, on="faculty_id", how="left")
        .merge(
            dim_sem[["semester_id", "academic_year", "semester_number", "semester_label"]],
            on="semester_id",
            how="left",
        )
    )
    bi_instructor_overview["avg_class_size"] = np.round(
        _safe_avg(bi_instructor_overview["valid_enrollment_count"], bi_instructor_overview["class_count"]), 2
    )
    bi_instructor_overview["meets_min_response_50pct"] = (
        bi_instructor_overview["response_rate_pct"].notna()
        & (bi_instructor_overview["response_rate_pct"] >= min_excellence_rr)
    )
    bi_instructor_overview["is_recent_rating_period"] = bi_instructor_overview["semester_id"].isin(
        recent_rating_semester_ids
    )
    bi_instructor_overview["is_latest_rating_period"] = (
        bi_instructor_overview["semester_id"] == latest_rating_semester_id
    )
    bi_instructor_overview = bi_instructor_overview[
        [
            "academic_year",
            "semester_id",
            "semester_number",
            "semester_label",
            "semester_order",
            "semester_status",
            "is_recent_rating_period",
            "is_latest_rating_period",
            "faculty_id",
            "faculty_name",
            "instructor_id",
            "instructor_name",
            "class_count",
            "total_room_capacity",
            "valid_enrollment_count",
            "unique_student_count",
            "avg_class_size",
            "capacity_utilization_pct",
            "completion_eligible_count",
            "completed_count",
            "passed_count",
            "completion_rate_pct",
            "pass_rate_among_completed_pct",
            "avg_final_grade",
            "survey_eligible_count",
            "valid_response_count",
            "response_rate_pct",
            "meets_min_response_50pct",
            "rating_sum",
            "valid_rating_count",
            "overall_avg_rating",
        ]
    ].sort_values(["semester_order", "faculty_id", "instructor_id"]).reset_index(drop=True)

    bi_tables = {
        "bi_course_overview": bi_course_overview,
        "bi_survey_comparison": bi_survey_comparison,
        "bi_section_survey_comparison": bi_section_survey_comparison,
        "bi_grade_distribution": bi_grade_distribution,
        "bi_section_grade_distribution": bi_section_grade_distribution,
        "bi_capacity_overview": bi_capacity_overview,
        "bi_section_performance": bi_section_performance,
        "bi_enrollment_trends": bi_enrollment_trends,
        "bi_instructor_overview": bi_instructor_overview,
    }

    if save_outputs:
        dirs = ensure_directories(cfg, base_dir=base_dir)
        for name, df in bi_tables.items():
            df.to_csv(dirs["bi_ready"] / f"{name}.csv", index=False, encoding="utf-8-sig")
            logger.info("Exported BI dataset %-28s -> %d rows", name, len(df))

    return bi_tables


def _build_course_survey_comparison(
    warehouse: WarehouseTables,
    agg_qb: pd.DataFrame,
    dim_fac: pd.DataFrame,
    dim_crs: pd.DataFrame,
    dim_sem: pd.DataFrame,
    dim_q: pd.DataFrame,
    inst_id: str,
    recent_rating_semester_ids: set[str],
    latest_rating_semester_id: str,
) -> pd.DataFrame:
    """Build Dataset B: Course x Semester x Question vs Faculty & Institution Benchmarks."""
    fact_rsp = warehouse.facts["fact_survey_response"]
    valid_rsp_ids = set(fact_rsp.loc[fact_rsp["response_status"] == "Valid", "response_id"])
    valid_rat = warehouse.facts["fact_survey_rating"].loc[
        warehouse.facts["fact_survey_rating"]["response_id"].isin(valid_rsp_ids)
    ]

    per_q = valid_rat.groupby(["course_id", "semester_id", "faculty_id", "question_id"], as_index=False).agg(
        course_rating_sum=("rating", "sum"),
        course_valid_rating_count=("rating", "count"),
        course_valid_response_count=("response_id", "nunique"),
    )
    overall = valid_rat.groupby(["course_id", "semester_id", "faculty_id"], as_index=False).agg(
        course_rating_sum=("rating", "sum"),
        course_valid_rating_count=("rating", "count"),
        course_valid_response_count=("response_id", "nunique"),
    )
    overall["question_id"] = "OVERALL"

    cs_rat = pd.concat([per_q, overall], ignore_index=True)
    cs_rat["course_avg_rating"] = np.round(
        _safe_avg(cs_rat["course_rating_sum"], cs_rat["course_valid_rating_count"]), 4
    )

    fac_b = agg_qb.loc[agg_qb["benchmark_scope"] == "FACULTY"][
        ["scope_id", "semester_id", "question_id", "rating_sum", "valid_rating_count", "benchmark_avg_rating"]
    ].rename(
        columns={
            "scope_id": "faculty_id",
            "rating_sum": "fac_rating_sum",
            "valid_rating_count": "fac_rating_count",
            "benchmark_avg_rating": "faculty_benchmark",
        }
    )

    inst_b = agg_qb.loc[(agg_qb["benchmark_scope"] == "INSTITUTION") & (agg_qb["scope_id"] == inst_id)][
        ["semester_id", "question_id", "rating_sum", "valid_rating_count", "benchmark_avg_rating"]
    ].rename(
        columns={
            "rating_sum": "inst_rating_sum",
            "valid_rating_count": "inst_rating_count",
            "benchmark_avg_rating": "institution_benchmark",
        }
    )

    q_sorted = dim_q[["question_id", "question_code", "question_text", "question_category", "question_version", "equivalence_group_id"]].sort_values("question_id").copy()
    q_sorted["question_order"] = range(1, len(q_sorted) + 1)
    q_meta = pd.concat(
        [
            q_sorted,
            pd.DataFrame(
                [
                    {
                        "question_id": "OVERALL",
                        "question_code": "OVERALL",
                        "question_text": f"Điểm trung bình tổng hợp toàn bộ {len(q_sorted)} tiêu chí đánh giá",
                        "question_category": "Overall",
                        "question_version": "v1.0",
                        "equivalence_group_id": "EQ_OVERALL_V1",
                        "question_order": len(q_sorted) + 1,
                    }
                ]
            ),
        ],
        ignore_index=True,
    )

    comp = (
        cs_rat.merge(fac_b, on=["faculty_id", "semester_id", "question_id"], how="left")
        .merge(inst_b, on=["semester_id", "question_id"], how="left")
        .merge(dim_crs[["course_id", "course_code", "course_name"]], on="course_id", how="left")
        .merge(dim_fac, on="faculty_id", how="left")
        .merge(
            dim_sem[["semester_id", "academic_year", "semester_number", "semester_label", "semester_order"]],
            on="semester_id",
            how="left",
        )
        .merge(q_meta, on="question_id", how="left")
    )

    comp["is_recent_rating_period"] = comp["semester_id"].isin(recent_rating_semester_ids)
    comp["is_latest_rating_period"] = comp["semester_id"] == latest_rating_semester_id
    comp["diff_vs_faculty"] = np.round(comp["course_avg_rating"] - comp["faculty_benchmark"], 4)
    comp["diff_vs_institution"] = np.round(comp["course_avg_rating"] - comp["institution_benchmark"], 4)

    # Leave-one-out benchmarks (excluding target course itself for fair comparison)
    comp["faculty_benchmark_excl_course"] = np.round(
        _safe_avg(
            comp["fac_rating_sum"] - comp["course_rating_sum"],
            comp["fac_rating_count"] - comp["course_valid_rating_count"],
        ),
        4,
    )
    comp["institution_benchmark_excl_course"] = np.round(
        _safe_avg(
            comp["inst_rating_sum"] - comp["course_rating_sum"],
            comp["inst_rating_count"] - comp["course_valid_rating_count"],
        ),
        4,
    )
    comp["diff_vs_faculty_excl_course"] = np.round(
        comp["course_avg_rating"] - comp["faculty_benchmark_excl_course"], 4
    )
    comp["diff_vs_institution_excl_course"] = np.round(
        comp["course_avg_rating"] - comp["institution_benchmark_excl_course"], 4
    )
    comp["below_faculty_benchmark_flag"] = comp["diff_vs_faculty"] < 0
    comp["below_institution_benchmark_flag"] = comp["diff_vs_institution"] < 0

    return comp[
        [
            "academic_year",
            "semester_id",
            "semester_number",
            "semester_label",
            "semester_order",
            "is_recent_rating_period",
            "is_latest_rating_period",
            "faculty_id",
            "faculty_name",
            "course_id",
            "course_code",
            "course_name",
            "question_id",
            "question_code",
            "question_order",
            "question_text",
            "question_category",
            "question_version",
            "equivalence_group_id",
            "course_rating_sum",
            "course_valid_rating_count",
            "course_valid_response_count",
            "course_avg_rating",
            "faculty_benchmark",
            "institution_benchmark",
            "diff_vs_faculty",
            "diff_vs_institution",
            "faculty_benchmark_excl_course",
            "institution_benchmark_excl_course",
            "diff_vs_faculty_excl_course",
            "diff_vs_institution_excl_course",
            "below_faculty_benchmark_flag",
            "below_institution_benchmark_flag",
        ]
    ].sort_values(["semester_order", "course_code", "question_order"]).reset_index(drop=True)


def _build_section_survey_comparison(
    warehouse: WarehouseTables,
    agg_qb: pd.DataFrame,
    dim_fac: pd.DataFrame,
    dim_crs: pd.DataFrame,
    dim_ins: pd.DataFrame,
    dim_sem: pd.DataFrame,
    dim_q: pd.DataFrame,
    inst_id: str,
    recent_rating_semester_ids: set[str],
    latest_rating_semester_id: str,
) -> pd.DataFrame:
    """Build Section-level Question Comparison supporting Instructor filter & Chapter 2 Fig 2.5 dot plot."""
    fact_rsp = warehouse.facts["fact_survey_response"]
    valid_rsp_ids = set(fact_rsp.loc[fact_rsp["response_status"] == "Valid", "response_id"])
    valid_rat = warehouse.facts["fact_survey_rating"].loc[
        warehouse.facts["fact_survey_rating"]["response_id"].isin(valid_rsp_ids)
    ]

    per_q = valid_rat.groupby(
        ["section_id", "course_id", "instructor_id", "semester_id", "faculty_id", "question_id"], as_index=False
    ).agg(
        section_rating_sum=("rating", "sum"),
        section_valid_rating_count=("rating", "count"),
        section_valid_response_count=("response_id", "nunique"),
    )
    overall = valid_rat.groupby(
        ["section_id", "course_id", "instructor_id", "semester_id", "faculty_id"], as_index=False
    ).agg(
        section_rating_sum=("rating", "sum"),
        section_valid_rating_count=("rating", "count"),
        section_valid_response_count=("response_id", "nunique"),
    )
    overall["question_id"] = "OVERALL"

    sec_rat = pd.concat([per_q, overall], ignore_index=True)
    sec_rat["section_avg_rating"] = np.round(
        _safe_avg(sec_rat["section_rating_sum"], sec_rat["section_valid_rating_count"]), 4
    )

    fac_b = agg_qb.loc[agg_qb["benchmark_scope"] == "FACULTY"][
        ["scope_id", "semester_id", "question_id", "benchmark_avg_rating"]
    ].rename(columns={"scope_id": "faculty_id", "benchmark_avg_rating": "faculty_benchmark"})

    inst_b = agg_qb.loc[(agg_qb["benchmark_scope"] == "INSTITUTION") & (agg_qb["scope_id"] == inst_id)][
        ["semester_id", "question_id", "benchmark_avg_rating"]
    ].rename(columns={"benchmark_avg_rating": "institution_benchmark"})

    q_sorted = dim_q[["question_id", "question_code", "question_text", "question_category", "question_version"]].sort_values("question_id").copy()
    q_sorted["question_order"] = range(1, len(q_sorted) + 1)
    q_meta = pd.concat(
        [
            q_sorted,
            pd.DataFrame(
                [
                    {
                        "question_id": "OVERALL",
                        "question_code": "OVERALL",
                        "question_text": f"Điểm trung bình tổng hợp toàn bộ {len(q_sorted)} tiêu chí đánh giá",
                        "question_category": "Overall",
                        "question_version": "v1.0",
                        "question_order": len(q_sorted) + 1,
                    }
                ]
            ),
        ],
        ignore_index=True,
    )

    comp = (
        sec_rat.merge(fac_b, on=["faculty_id", "semester_id", "question_id"], how="left")
        .merge(inst_b, on=["semester_id", "question_id"], how="left")
        .merge(dim_crs[["course_id", "course_code", "course_name"]], on="course_id", how="left")
        .merge(dim_ins, on="instructor_id", how="left")
        .merge(dim_fac, on="faculty_id", how="left")
        .merge(
            dim_sem[["semester_id", "academic_year", "semester_number", "semester_label", "semester_order"]],
            on="semester_id",
            how="left",
        )
        .merge(q_meta, on="question_id", how="left")
    )
    comp["section_period_label"] = comp["semester_label"].astype(str) + " - " + comp["section_id"].astype(str)
    comp["is_recent_rating_period"] = comp["semester_id"].isin(recent_rating_semester_ids)
    comp["is_latest_rating_period"] = comp["semester_id"] == latest_rating_semester_id
    comp["diff_vs_faculty"] = np.round(comp["section_avg_rating"] - comp["faculty_benchmark"], 4)
    comp["diff_vs_institution"] = np.round(comp["section_avg_rating"] - comp["institution_benchmark"], 4)
    return comp[
        [
            "academic_year",
            "semester_id",
            "semester_label",
            "semester_order",
            "is_recent_rating_period",
            "is_latest_rating_period",
            "faculty_id",
            "faculty_name",
            "course_id",
            "course_code",
            "course_name",
            "instructor_id",
            "instructor_name",
            "section_id",
            "section_period_label",
            "question_id",
            "question_code",
            "question_order",
            "question_text",
            "question_category",
            "question_version",
            "section_rating_sum",
            "section_valid_rating_count",
            "section_valid_response_count",
            "section_avg_rating",
            "faculty_benchmark",
            "institution_benchmark",
            "diff_vs_faculty",
            "diff_vs_institution",
        ]
    ].sort_values(["semester_order", "section_id", "question_order"]).reset_index(drop=True)


# ==============================================================================
# Data Dictionary Generator (docs/data_dictionary.xlsx)
# ==============================================================================

COLUMN_CATALOG: dict[tuple[str, str], dict[str, str]] = {
    # Star Schema Dimensions & Facts
    ("dim_faculty", "faculty_id"): {"desc": "Mã định danh khoa", "biz": "Khóa chính xác định khoa đào tạo", "key": "PK", "allowed": "FAC01, FAC02, FAC03", "src": "raw/faculties.csv", "rule": "Trim + Uppercase + Remove separators", "ex": "FAC01"},
    ("dim_faculty", "faculty_name"): {"desc": "Tên khoa", "biz": "Tên hiển thị của khoa trên bộ lọc dashboard", "key": "-", "allowed": "Non-empty string", "src": "raw/faculties.csv", "rule": "Trim whitespace", "ex": "Khoa Công nghệ Thông tin"},
    ("dim_faculty", "institution_id"): {"desc": "Mã định danh trường", "biz": "Định danh cơ sở giáo dục (Institution/College level)", "key": "-", "allowed": "INST01", "src": "raw/faculties.csv", "rule": "Trim + Uppercase", "ex": "INST01"},
    ("dim_faculty", "institution_name"): {"desc": "Tên trường mô phỏng", "biz": "Tên cơ sở đào tạo (Synthetic Demo)", "key": "-", "allowed": "Non-empty string", "src": "config/settings.yaml", "rule": "Injected from config", "ex": "Trường Đại học Mô phỏng..."},

    ("dim_instructor", "instructor_id"): {"desc": "Mã giảng viên", "biz": "Khóa chính xác định giảng viên giảng dạy", "key": "PK", "allowed": "INS001..INS018", "src": "raw/instructors.csv", "rule": "Normalize ID format", "ex": "INS001"},
    ("dim_instructor", "instructor_name"): {"desc": "Tên giảng viên mô phỏng", "biz": "Nhãn hiển thị giảng viên trên dashboard", "key": "-", "allowed": "Non-empty string", "src": "raw/instructors.csv", "rule": "Trim whitespace", "ex": "TS. Nguyễn Minh An"},
    ("dim_instructor", "faculty_id"): {"desc": "Mã khoa chủ quản", "biz": "Khoa mà giảng viên trực thuộc", "key": "FK -> dim_faculty", "allowed": "Valid faculty_id", "src": "raw/instructors.csv", "rule": "Normalize ID + FK validated", "ex": "FAC01"},

    ("dim_course", "course_id"): {"desc": "Mã định danh học phần", "biz": "Khóa chính kỹ thuật của môn học", "key": "PK", "allowed": "CRS001..CRS020", "src": "raw/courses.csv", "rule": "Normalize ID", "ex": "CRS001"},
    ("dim_course", "course_code"): {"desc": "Mã môn học chuẩn hóa", "biz": "Mã môn học nghiệp vụ hiển thị cho người dùng", "key": "Unique", "allowed": "[A-Z]{2,4}[0-9]{3}", "src": "raw/courses.csv", "rule": "Strip + Uppercase + Remove space/hyphen", "ex": "CS101"},
    ("dim_course", "course_name"): {"desc": "Tên môn học", "biz": "Tên đầy đủ của học phần", "key": "-", "allowed": "Non-empty string", "src": "raw/courses.csv", "rule": "Trim whitespace", "ex": "Nhập môn Lập trình"},
    ("dim_course", "credits"): {"desc": "Số tín chỉ", "biz": "Khối lượng học tập của môn học", "key": "-", "allowed": "Integer 1..6", "src": "raw/courses.csv", "rule": "Strict integer parse & range check", "ex": "3"},
    ("dim_course", "faculty_id"): {"desc": "Mã khoa phụ trách môn", "biz": "Đơn vị khoa quản lý chuyên môn môn học", "key": "FK -> dim_faculty", "allowed": "Valid faculty_id", "src": "raw/courses.csv", "rule": "Normalize ID + FK validated", "ex": "FAC01"},

    ("dim_semester", "semester_id"): {"desc": "Mã học kỳ chuẩn", "biz": "Khóa chính định danh duy nhất năm học + kỳ", "key": "PK", "allowed": "YYYY-YYYY-S[1|2]", "src": "raw/semesters.csv", "rule": "Standardize HK/Fall/Spring variants", "ex": "2022-2023-S1"},
    ("dim_semester", "academic_year"): {"desc": "Năm học", "biz": "Chu kỳ năm học liên tiếp", "key": "-", "allowed": "YYYY-YYYY", "src": "raw/semesters.csv", "rule": "Trim whitespace", "ex": "2022-2023"},
    ("dim_semester", "semester_number"): {"desc": "Số thứ tự học kỳ trong năm", "biz": "1 = HK1, 2 = HK2", "key": "-", "allowed": "1, 2", "src": "raw/semesters.csv", "rule": "Strict integer in {1,2}", "ex": "1"},
    ("dim_semester", "semester_label"): {"desc": "Nhãn học kỳ hiển thị", "biz": "Tên học kỳ thân thiện cho trục biểu đồ", "key": "-", "allowed": "YYYY-YYYY HK[1|2]", "src": "raw/semesters.csv", "rule": "Derive if missing from academic_year + semester_number", "ex": "2022-2023 HK1"},
    ("dim_semester", "semester_order"): {"desc": "Thứ tự thời gian học kỳ", "biz": "Cột sắp xếp thời gian chuẩn thay vì sắp xếp theo chữ cái", "key": "Unique", "allowed": "Integer >= 1", "src": "Derived in clean.py", "rule": "Dense chronological rank", "ex": "1"},
    ("dim_semester", "start_date"): {"desc": "Ngày bắt đầu học kỳ", "biz": "Mốc thời gian bắt đầu đào tạo", "key": "-", "allowed": "ISO YYYY-MM-DD", "src": "raw/semesters.csv", "rule": "Parse heterogeneous date formats to ISO", "ex": "2022-09-05"},
    ("dim_semester", "end_date"): {"desc": "Ngày kết thúc học kỳ", "biz": "Mốc kết thúc học kỳ; phải sau start_date", "key": "-", "allowed": "ISO YYYY-MM-DD", "src": "raw/semesters.csv", "rule": "ISO date parse + start_date < end_date", "ex": "2023-01-15"},
    ("dim_semester", "semester_status"): {"desc": "Trạng thái học kỳ", "biz": "Phân biệt kỳ đã hoàn tất vs kỳ đang diễn ra cho Completion Rate", "key": "-", "allowed": "Completed, Ongoing", "src": "raw/semesters.csv", "rule": "Whitelist check", "ex": "Completed"},

    ("dim_student", "student_id"): {"desc": "Mã sinh viên mô phỏng", "biz": "Định danh duy nhất sinh viên (dùng tính unique headcount)", "key": "PK", "allowed": "STU0001..STU1200", "src": "raw/students.csv", "rule": "Normalize ID", "ex": "STU0001"},
    ("dim_student", "cohort_year"): {"desc": "Khóa nhập học", "biz": "Năm tuyển sinh của sinh viên", "key": "-", "allowed": "Integer 2000..2035", "src": "raw/students.csv", "rule": "Strict integer range check", "ex": "2022"},
    ("dim_student", "major_faculty_id"): {"desc": "Mã khoa chuyên ngành", "biz": "Khoa quản lý sinh viên", "key": "FK -> dim_faculty", "allowed": "Valid faculty_id", "src": "raw/students.csv", "rule": "FK validated", "ex": "FAC01"},
    ("dim_student", "student_status"): {"desc": "Trạng thái sinh viên", "biz": "Trạng thái hồ sơ sinh viên", "key": "-", "allowed": "Active", "src": "raw/students.csv", "rule": "Trim whitespace", "ex": "Active"},

    ("dim_survey_question", "question_id"): {"desc": "Mã câu hỏi khảo sát", "biz": "Khóa chính xác định tiêu chí khảo sát", "key": "PK", "allowed": "Q01..Q05", "src": "raw/survey_questions.csv", "rule": "Normalize ID", "ex": "Q01"},
    ("dim_survey_question", "question_code"): {"desc": "Mã hiển thị câu hỏi", "biz": "Nhãn ngắn cho biểu đồ Dot Plot / Bullet Chart", "key": "-", "allowed": "Q1..Q5", "src": "raw/survey_questions.csv", "rule": "Normalize ID", "ex": "Q1"},
    ("dim_survey_question", "question_text"): {"desc": "Nội dung câu hỏi", "biz": "Mô tả chi tiết tiêu chí đánh giá giảng dạy", "key": "-", "allowed": "Non-empty string", "src": "raw/survey_questions.csv", "rule": "Trim whitespace", "ex": "Nội dung môn học được trình bày rõ ràng..."},
    ("dim_survey_question", "question_category"): {"desc": "Nhóm tiêu chí", "biz": "Phân nhóm chủ đề câu hỏi khảo sát", "key": "-", "allowed": "Course Design, Teaching Effectiveness, ...", "src": "raw/survey_questions.csv", "rule": "Trim whitespace", "ex": "Course Design"},
    ("dim_survey_question", "scale_min"): {"desc": "Điểm Likert tối thiểu", "biz": "Cận dưới thang đánh giá", "key": "-", "allowed": "1", "src": "raw/survey_questions.csv", "rule": "Must equal 1", "ex": "1"},
    ("dim_survey_question", "scale_max"): {"desc": "Điểm Likert tối đa", "biz": "Cận trên thang đánh giá", "key": "-", "allowed": "5", "src": "raw/survey_questions.csv", "rule": "Must equal 5", "ex": "5"},
    ("dim_survey_question", "question_version"): {"desc": "Phiên bản câu hỏi", "biz": "Kiểm soát tính tương đương đo lường qua các học kỳ", "key": "-", "allowed": "v1.0", "src": "raw/survey_questions.csv", "rule": "Version tracking", "ex": "v1.0"},
    ("dim_survey_question", "equivalence_group_id"): {"desc": "Mã nhóm tương đương", "biz": "Không so sánh các câu hỏi khác equivalence_group_id", "key": "-", "allowed": "EQ_Q*_V1", "src": "raw/survey_questions.csv", "rule": "Trim whitespace", "ex": "EQ_Q1_V1"},

    ("dim_section", "section_id"): {"desc": "Mã lớp học phần", "biz": "Khóa chính xác định 1 lớp mở trong 1 học kỳ", "key": "PK", "allowed": "SEC0001+", "src": "raw/sections.csv", "rule": "Normalize ID", "ex": "SEC0001"},
    ("dim_section", "course_id"): {"desc": "Mã môn học", "biz": "Môn học của lớp học phần", "key": "FK -> dim_course", "allowed": "Valid course_id", "src": "raw/sections.csv", "rule": "FK validated", "ex": "CRS001"},
    ("dim_section", "instructor_id"): {"desc": "Mã giảng viên", "biz": "Giảng viên phụ trách lớp học phần", "key": "FK -> dim_instructor", "allowed": "Valid instructor_id", "src": "raw/sections.csv", "rule": "Normalize ID + FK validated", "ex": "INS001"},
    ("dim_section", "semester_id"): {"desc": "Mã học kỳ", "biz": "Học kỳ mở lớp", "key": "FK -> dim_semester", "allowed": "Valid semester_id", "src": "raw/sections.csv", "rule": "Semester format normalization + FK validated", "ex": "2022-2023-S1"},
    ("dim_section", "faculty_id"): {"desc": "Mã khoa", "biz": "Khoa quản lý môn học (suy ra từ dim_course)", "key": "FK -> dim_faculty", "allowed": "Valid faculty_id", "src": "Derived from dim_course", "rule": "Authoritative join on course_id", "ex": "FAC01"},
    ("dim_section", "room_capacity"): {"desc": "Sức chứa phòng học", "biz": "Số chỗ ngồi tối đa dự kiến của lớp học phần", "key": "-", "allowed": "Integer 1..300", "src": "raw/sections.csv", "rule": "Strict integer > 0", "ex": "50"},
    ("dim_section", "section_status"): {"desc": "Trạng thái lớp học phần", "biz": "Active = lớp mở hợp lệ; Cancelled = lớp bị hủy (không tính Class Count)", "key": "-", "allowed": "Active, Cancelled", "src": "raw/sections.csv", "rule": "Title case + whitelist", "ex": "Active"},

    ("fact_enrollment", "enrollment_id"): {"desc": "Mã lượt đăng ký", "biz": "Khóa chính 1 đăng ký của 1 sinh viên vào 1 lớp học phần", "key": "PK", "allowed": "ENR000001+", "src": "raw/enrollments.csv", "rule": "Normalize ID + Deduplicate", "ex": "ENR000001"},
    ("fact_enrollment", "student_id"): {"desc": "Mã sinh viên", "biz": "Sinh viên đăng ký lớp học phần", "key": "FK -> dim_student", "allowed": "Valid student_id", "src": "raw/enrollments.csv", "rule": "FK validated", "ex": "STU0001"},
    ("fact_enrollment", "section_id"): {"desc": "Mã lớp học phần", "biz": "Lớp học phần sinh viên đăng ký", "key": "FK -> dim_section", "allowed": "Active section_id", "src": "raw/enrollments.csv", "rule": "FK validated (excludes Cancelled sections)", "ex": "SEC0001"},
    ("fact_enrollment", "enrollment_status"): {"desc": "Trạng thái đăng ký", "biz": "Enrolled = đăng ký hợp lệ; Withdrawn = đã rút học phần", "key": "-", "allowed": "Enrolled, Withdrawn", "src": "raw/enrollments.csv", "rule": "Case normalize + whitelist", "ex": "Enrolled"},
    ("fact_enrollment", "completion_status"): {"desc": "Trạng thái hoàn thành học phần", "biz": "Phân biệt Completed / Incomplete / Withdrawn / In_Progress", "key": "-", "allowed": "Completed, Incomplete, Withdrawn, In_Progress", "src": "raw/enrollments.csv", "rule": "Consistency validated", "ex": "Completed"},
    ("fact_enrollment", "final_grade"): {"desc": "Điểm tổng kết môn (thang 10)", "biz": "Kết quả học tập (tách biệt hoàn toàn với điểm Likert 1-5)", "key": "-", "allowed": "0.0..10.0 or NULL if not Completed", "src": "raw/enrollments.csv", "rule": "Comma-to-dot decimal parse; NEVER mean-imputed", "ex": "8.5"},
    ("fact_enrollment", "grade_category"): {"desc": "Xếp loại điểm chữ", "biz": "Phân nhóm A/B/C/D/F theo quy tắc demo thang 10", "key": "-", "allowed": "A, B, C, D, F, or NULL", "src": "raw/enrollments.csv / Derived", "rule": "Derived/reconciled from final_grade when Completed", "ex": "A"},
    ("fact_enrollment", "is_passed"): {"desc": "Cờ qua môn", "biz": "True nếu Completed và final_grade >= 4.0 (khác Completion Rate)", "key": "-", "allowed": "True/False (0/1)", "src": "Derived", "rule": "final_grade >= pass_threshold (4.0)", "ex": "True"},
    ("fact_enrollment", "is_valid_enrollment"): {"desc": "Cờ đăng ký hợp lệ", "biz": "Mẫu số cho Response Rate & tử số KPI 1 Student Enrollment", "key": "-", "allowed": "True/False (0/1)", "src": "Derived", "rule": "enrollment_status=='Enrolled' & section=='Active'", "ex": "True"},
    ("fact_enrollment", "is_completed"): {"desc": "Cờ hoàn thành môn", "biz": "Tử số KPI 8 Course Completion Rate", "key": "-", "allowed": "True/False (0/1)", "src": "Derived", "rule": "completion_status=='Completed'", "ex": "True"},
    ("fact_enrollment", "is_completion_eligible"): {"desc": "Cờ đủ điều kiện tính Completion Rate", "biz": "Mẫu số KPI 8 (chỉ tính các học kỳ Completed)", "key": "-", "allowed": "True/False (0/1)", "src": "Derived", "rule": "semester_status=='Completed' & Active section", "ex": "True"},

    ("fact_survey_response", "response_id"): {"desc": "Mã phiếu khảo sát", "biz": "Khóa chính 1 phiếu khảo sát đã gửi cho 1 lớp", "key": "PK", "allowed": "RSP000001+", "src": "raw/survey_responses.csv", "rule": "Normalize ID + Deduplicate", "ex": "RSP000001"},
    ("fact_survey_response", "submitted_at"): {"desc": "Thời điểm nộp khảo sát", "biz": "Mốc thời gian sinh viên gửi đánh giá", "key": "-", "allowed": "ISO YYYY-MM-DD HH:MM:SS", "src": "raw/survey_responses.csv", "rule": "Multi-format timestamp normalization", "ex": "2023-01-08 15:20:00"},
    ("fact_survey_response", "response_status"): {"desc": "Trạng thái hợp lệ của phiếu", "biz": "Valid = phiếu hợp lệ của SV Enrolled", "key": "-", "allowed": "Valid, Invalid", "src": "raw/survey_responses.csv", "rule": "Eligibility check vs Enrolled students", "ex": "Valid"},
    ("fact_survey_response", "answered_question_count"): {"desc": "Số câu đã trả lời trong phiếu", "biz": "Phân biệt phiếu đầy đủ (5/5) vs partial response", "key": "-", "allowed": "Integer 0..5", "src": "Derived from fact_survey_rating", "rule": "COUNT(DISTINCT question_id)", "ex": "5"},
    ("fact_survey_response", "expected_question_count"): {"desc": "Số câu hỏi chuẩn trong bộ khảo sát", "biz": "Tổng số câu hỏi của kỳ khảo sát", "key": "-", "allowed": "5", "src": "dim_survey_question", "rule": "COUNT(question_id)", "ex": "5"},
    ("fact_survey_response", "is_complete_response"): {"desc": "Cờ trả lời đủ toàn bộ câu hỏi", "biz": "True nếu answered_question_count >= expected_question_count", "key": "-", "allowed": "True/False (0/1)", "src": "Derived", "rule": "answered == expected", "ex": "True"},

    ("fact_survey_rating", "rating_id"): {"desc": "Mã dòng câu trả lời", "biz": "Khóa chính ổn định mức chi tiết (response_id + question_id)", "key": "PK", "allowed": "RSPxxxxxx_Qxx", "src": "Derived", "rule": "response_id + '_' + question_id", "ex": "RSP000001_Q01"},
    ("fact_survey_rating", "response_id"): {"desc": "Mã phiếu khảo sát", "biz": "Liên kết tới phiếu khảo sát chứa câu trả lời", "key": "FK -> fact_survey_response", "allowed": "Valid response_id", "src": "raw/survey_ratings.csv", "rule": "Cascade FK validation", "ex": "RSP000001"},
    ("fact_survey_rating", "question_id"): {"desc": "Mã câu hỏi", "biz": "Tiêu chí đánh giá tương ứng", "key": "FK -> dim_survey_question", "allowed": "Q01..Q05", "src": "raw/survey_ratings.csv", "rule": "FK validated", "ex": "Q01"},
    ("fact_survey_rating", "rating"): {"desc": "Điểm đánh giá Likert", "biz": "Điểm hài lòng của sinh viên (tách biệt với final_grade)", "key": "-", "allowed": "Integer 1..5", "src": "raw/survey_ratings.csv", "rule": "Strict integer in [1,5]; NEVER mean-imputed", "ex": "4"},
}


MEASURE_CATALOG: dict[str, dict[str, str]] = {
    "class_count": {"dtype": "int64", "unit": "classes", "agg": "SUM(class_count) at course/faculty grain or COUNT(DISTINCT section_id)", "kpi": "KPI 2 - Class Count", "desc": "Số lớp học phần mở hợp lệ (không tính Cancelled)"},
    "cancelled_class_count": {"dtype": "int64", "unit": "classes", "agg": "SUM", "kpi": "KPI 2 (Audit)", "desc": "Số lớp bị hủy (loại khỏi Class Count chuẩn)"},
    "total_room_capacity": {"dtype": "int64", "unit": "seats", "agg": "SUM", "kpi": "KPI 9 (Denominator)", "desc": "Tổng sức chứa phòng học của các lớp mở hợp lệ"},
    "room_capacity": {"dtype": "int64", "unit": "seats", "agg": "SUM across sections", "kpi": "KPI 9 (Denominator)", "desc": "Sức chứa phòng học của 1 lớp học phần"},
    "valid_enrollment_count": {"dtype": "int64", "unit": "enrollments", "agg": "SUM across non-overlapping entities", "kpi": "KPI 1 - Student Enrollment", "desc": "Tổng số lượt sinh viên đăng ký hợp lệ (Enrolled, Active section)"},
    "unique_student_count": {"dtype": "int64", "unit": "students", "agg": "DO NOT SUM across courses/semesters; recompute COUNT(DISTINCT student_id) from fact_enrollment", "kpi": "KPI 1 (Headcount)", "desc": "Số sinh viên duy nhất (chỉ đúng tại grain hiện tại)"},
    "withdrawn_count": {"dtype": "int64", "unit": "enrollments", "agg": "SUM", "kpi": "KPI 8 (Audit)", "desc": "Số lượt sinh viên rút học phần"},
    "remaining_seats": {"dtype": "int64", "unit": "seats", "agg": "SUM", "kpi": "KPI 9 (Supplementary)", "desc": "Số chỗ còn trống (âm nếu vượt sức chứa)"},
    "capacity_utilization_pct": {"dtype": "float64", "unit": "%", "agg": "DO NOT AVG; recompute SUM(valid_enrollment_count)/SUM(room_capacity)*100", "kpi": "KPI 9 - Capacity Utilization", "desc": "Tỷ lệ lấp đầy sức chứa (không cắt ngưỡng 100%)"},
    "is_near_capacity": {"dtype": "bool", "unit": "flag", "agg": "Count/Filter", "kpi": "KPI 9", "desc": "Cảnh báo gần đầy phòng (90% - 100%)"},
    "is_over_capacity": {"dtype": "bool", "unit": "flag", "agg": "Count/Filter", "kpi": "KPI 9", "desc": "Cảnh báo vượt sức chứa (>100%)"},
    "utilization_status": {"dtype": "string", "unit": "category", "agg": "Dimension/Group", "kpi": "KPI 9", "desc": "Phân nhóm trạng thái sức chứa"},
    "completion_eligible_count": {"dtype": "int64", "unit": "enrollments", "agg": "SUM", "kpi": "KPI 8 (Denominator)", "desc": "Số lượt đăng ký đủ điều kiện xét hoàn thành"},
    "completed_count": {"dtype": "int64", "unit": "enrollments", "agg": "SUM", "kpi": "KPI 8 (Numerator)", "desc": "Số lượt sinh viên hoàn thành học phần (có điểm cuối kỳ)"},
    "incomplete_count": {"dtype": "int64", "unit": "enrollments", "agg": "SUM", "kpi": "KPI 8 (State)", "desc": "Số lượt chưa hoàn thành / vắng thi"},
    "in_progress_count": {"dtype": "int64", "unit": "enrollments", "agg": "SUM", "kpi": "KPI 8 (State)", "desc": "Số lượt đang học (kỳ Ongoing)"},
    "passed_count": {"dtype": "int64", "unit": "enrollments", "agg": "SUM", "kpi": "KPI 8 (Pass Rate Numerator)", "desc": "Số lượt qua môn (final_grade >= 4.0)"},
    "completion_rate_pct": {"dtype": "float64", "unit": "%", "agg": "DO NOT AVG; recompute SUM(completed_count)/SUM(completion_eligible_count)*100", "kpi": "KPI 8 - Course Completion Rate", "desc": "Tỷ lệ hoàn thành học phần (%)"},
    "pass_rate_among_completed_pct": {"dtype": "float64", "unit": "%", "agg": "DO NOT AVG; recompute SUM(passed_count)/SUM(completed_count)*100", "kpi": "KPI 8 (Pass Rate)", "desc": "Tỷ lệ qua môn trong nhóm đã hoàn thành (%)"},
    "pass_rate_among_eligible_pct": {"dtype": "float64", "unit": "%", "agg": "DO NOT AVG; recompute SUM(passed_count)/SUM(completion_eligible_count)*100", "kpi": "KPI 8 (Overall Pass)", "desc": "Tỷ lệ qua môn trên tổng đăng ký đủ điều kiện (%)"},
    "final_grade_sum": {"dtype": "float64", "unit": "grade points", "agg": "SUM", "kpi": "KPI 10 / Grade Avg (Numerator)", "desc": "Tổng điểm cuối kỳ để tính điểm TB có trọng số"},
    "graded_count": {"dtype": "int64", "unit": "enrollments", "agg": "SUM", "kpi": "KPI 10 (Denominator)", "desc": "Số lượt có điểm tổng kết hợp lệ"},
    "avg_final_grade": {"dtype": "float64", "unit": "points (0-10)", "agg": "DO NOT AVG; recompute SUM(final_grade_sum)/SUM(graded_count)", "kpi": "Academic Grade Summary", "desc": "Điểm trung bình môn học (thang 10)"},
    "survey_eligible_count": {"dtype": "int64", "unit": "students", "agg": "SUM", "kpi": "KPI 7 (Denominator)", "desc": "Số sinh viên đủ điều kiện khảo sát (Enrolled, loại trừ Withdrawn)"},
    "valid_response_count": {"dtype": "int64", "unit": "responses", "agg": "SUM across sections/courses", "kpi": "KPI 7 (Numerator)", "desc": "Số phiếu khảo sát hợp lệ duy nhất (KHÔNG đếm dòng rating)"},
    "complete_response_count": {"dtype": "int64", "unit": "responses", "agg": "SUM", "kpi": "KPI 3 & 7 (Audit)", "desc": "Số phiếu trả lời đủ toàn bộ 5 câu hỏi"},
    "response_rate_pct": {"dtype": "float64", "unit": "%", "agg": "DO NOT AVG; recompute SUM(valid_response_count)/SUM(survey_eligible_count)*100", "kpi": "KPI 7 - Survey Response Rate", "desc": "Tỷ lệ phản hồi khảo sát (%)"},
    "is_low_response_alert": {"dtype": "bool", "unit": "flag", "agg": "Filter", "kpi": "KPI 7", "desc": "Cờ tỷ lệ phản hồi thấp (<40%)"},
    "rating_sum": {"dtype": "int64", "unit": "Likert points", "agg": "SUM", "kpi": "KPI 3 (Numerator)", "desc": "Tổng điểm Likert hợp lệ để tính trung bình đúng"},
    "valid_rating_count": {"dtype": "int64", "unit": "ratings", "agg": "SUM", "kpi": "KPI 3 (Denominator)", "desc": "Tổng số lượt chấm Likert hợp lệ"},
    "overall_avg_rating": {"dtype": "float64", "unit": "Likert (1-5)", "agg": "DO NOT AVG; recompute SUM(rating_sum)/SUM(valid_rating_count)", "kpi": "KPI 3 - Average Course Evaluation", "desc": "Điểm đánh giá trung bình tổng hợp các câu hỏi"},
    "course_rating_sum": {"dtype": "int64", "unit": "Likert points", "agg": "SUM", "kpi": "KPI 3 (Numerator)", "desc": "Tổng điểm Likert cấp môn học"},
    "course_valid_rating_count": {"dtype": "int64", "unit": "ratings", "agg": "SUM", "kpi": "KPI 3 (Denominator)", "desc": "Số lượt rating hợp lệ cấp môn học"},
    "course_valid_response_count": {"dtype": "int64", "unit": "responses", "agg": "DO NOT SUM across questions (same responses answer Q1..Q5)", "kpi": "KPI 7 (Context)", "desc": "Số phiếu khảo sát hợp lệ có trả lời câu hỏi này"},
    "course_avg_rating": {"dtype": "float64", "unit": "Likert (1-5)", "agg": "DO NOT AVG; recompute SUM(course_rating_sum)/SUM(course_valid_rating_count)", "kpi": "KPI 3 - Average Course Evaluation", "desc": "Điểm đánh giá TB của môn học theo từng câu hỏi hoặc OVERALL"},
    "section_rating_sum": {"dtype": "int64", "unit": "Likert points", "agg": "SUM", "kpi": "KPI 3 (Numerator)", "desc": "Tổng điểm Likert cấp lớp học phần"},
    "section_valid_rating_count": {"dtype": "int64", "unit": "ratings", "agg": "SUM", "kpi": "KPI 3 (Denominator)", "desc": "Số lượt rating hợp lệ cấp lớp học phần"},
    "section_valid_response_count": {"dtype": "int64", "unit": "responses", "agg": "DO NOT SUM across questions", "kpi": "KPI 7 (Context)", "desc": "Số phiếu khảo sát hợp lệ tại lớp"},
    "section_avg_rating": {"dtype": "float64", "unit": "Likert (1-5)", "agg": "DO NOT AVG; recompute SUM(section_rating_sum)/SUM(section_valid_rating_count)", "kpi": "KPI 3", "desc": "Điểm đánh giá TB cấp lớp học phần"},
    "faculty_benchmark": {"dtype": "float64", "unit": "Likert (1-5)", "agg": "DO NOT SUM or AVG; fixed reference per (faculty, semester, question)", "kpi": "KPI 4 - Faculty Benchmark", "desc": "Điểm trung bình toàn khoa cùng học kỳ & câu hỏi"},
    "institution_benchmark": {"dtype": "float64", "unit": "Likert (1-5)", "agg": "DO NOT SUM or AVG; fixed reference per (semester, question)", "kpi": "KPI 5 - Institution Benchmark", "desc": "Điểm trung bình toàn trường cùng học kỳ & câu hỏi"},
    "diff_vs_faculty": {"dtype": "float64", "unit": "Likert diff", "agg": "Recompute course_avg_rating - faculty_benchmark", "kpi": "KPI 6 - Benchmark Difference", "desc": "Chênh lệch so với trung bình khoa (dương = cao hơn)"},
    "diff_vs_institution": {"dtype": "float64", "unit": "Likert diff", "agg": "Recompute course_avg_rating - institution_benchmark", "kpi": "KPI 6 - Benchmark Difference", "desc": "Chênh lệch so với trung bình trường (dương = cao hơn)"},
    "faculty_benchmark_excl_course": {"dtype": "float64", "unit": "Likert (1-5)", "agg": "Reference only (DO NOT SUM)", "kpi": "KPI 6 (Leave-one-out)", "desc": "Benchmark khoa loại trừ chính môn học đang xét"},
    "institution_benchmark_excl_course": {"dtype": "float64", "unit": "Likert (1-5)", "agg": "Reference only (DO NOT SUM)", "kpi": "KPI 6 (Leave-one-out)", "desc": "Benchmark trường loại trừ chính môn học đang xét"},
    "diff_vs_faculty_excl_course": {"dtype": "float64", "unit": "Likert diff", "agg": "Reference only", "kpi": "KPI 6 (Leave-one-out)", "desc": "Chênh lệch với benchmark khoa (đã loại trừ môn đang xét)"},
    "diff_vs_institution_excl_course": {"dtype": "float64", "unit": "Likert diff", "agg": "Reference only", "kpi": "KPI 6 (Leave-one-out)", "desc": "Chênh lệch với benchmark trường (đã loại trừ môn đang xét)"},
    "below_faculty_benchmark_flag": {"dtype": "bool", "unit": "flag", "agg": "Filter", "kpi": "KPI 6", "desc": "True nếu điểm môn học thấp hơn benchmark khoa"},
    "below_institution_benchmark_flag": {"dtype": "bool", "unit": "flag", "agg": "Filter", "kpi": "KPI 6", "desc": "True nếu điểm môn học thấp hơn benchmark trường"},
    "student_count": {"dtype": "int64", "unit": "students", "agg": "SUM across grades/courses", "kpi": "KPI 10 - Grade Distribution", "desc": "Số sinh viên đạt nhóm điểm tương ứng"},
    "course_graded_total": {"dtype": "int64", "unit": "students", "agg": "DO NOT SUM across grade categories A..F (repeated per grade)", "kpi": "KPI 10 (Denominator)", "desc": "Tổng số SV có điểm của môn trong kỳ"},
    "section_graded_total": {"dtype": "int64", "unit": "students", "agg": "DO NOT SUM across grade categories A..F", "kpi": "KPI 10 (Denominator)", "desc": "Tổng số SV có điểm của lớp"},
    "grade_share_pct": {"dtype": "float64", "unit": "%", "agg": "DO NOT AVG; recompute SUM(student_count)/SUM(distinct graded_total)*100", "kpi": "KPI 10 - Grade Distribution", "desc": "Tỷ trọng (%) nhóm điểm trên tổng số SV hoàn thành"},
    "grade_order": {"dtype": "int64", "unit": "order", "agg": "Sort key", "kpi": "KPI 10", "desc": "Thứ tự hiển thị A=1 .. F=5"},
    "prev_semester_enrollment": {"dtype": "float64", "unit": "enrollments", "agg": "SUM at same semester grain only", "kpi": "KPI 11 - Enrollment Trend", "desc": "Số lượt đăng ký học kỳ liền trước"},
    "abs_change_vs_prev_sem": {"dtype": "float64", "unit": "enrollments", "agg": "SUM at same semester grain only", "kpi": "KPI 11", "desc": "Thay đổi tuyệt đối so với học kỳ trước"},
    "pct_change_vs_prev_sem": {"dtype": "float64", "unit": "%", "agg": "Recompute from summed prev & current", "kpi": "KPI 11", "desc": "Tỷ lệ tăng/giảm (%) so với học kỳ trước"},
    "yoy_same_sem_enrollment": {"dtype": "float64", "unit": "enrollments", "agg": "SUM at same semester grain only", "kpi": "KPI 11", "desc": "Số lượt đăng ký cùng kỳ năm học trước"},
    "abs_change_yoy": {"dtype": "float64", "unit": "enrollments", "agg": "SUM at same semester grain only", "kpi": "KPI 11", "desc": "Thay đổi tuyệt đối cùng kỳ năm trước (YoY)"},
    "pct_change_yoy": {"dtype": "float64", "unit": "%", "agg": "Recompute from summed YoY & current", "kpi": "KPI 11", "desc": "Tỷ lệ tăng/giảm (%) cùng kỳ năm trước (YoY)"},
    "is_abnormal_drop_alert": {"dtype": "bool", "unit": "flag", "agg": "Filter", "kpi": "KPI 11", "desc": "Cảnh báo giảm enrollment >= 15% so với kỳ trước hoặc YoY"},
    "benchmark_scope": {"dtype": "string", "unit": "category", "agg": "Dimension", "kpi": "KPI 4 & 5", "desc": "Phạm vi benchmark: FACULTY hoặc INSTITUTION"},
    "scope_id": {"dtype": "string", "unit": "ID", "agg": "Dimension", "kpi": "KPI 4 & 5", "desc": "Mã khoa (FAC01..) hoặc mã trường (INST01)"},
    "unique_respondent_count": {"dtype": "int64", "unit": "respondents", "agg": "DO NOT SUM across questions", "kpi": "KPI 4 & 5", "desc": "Số người trả lời hợp lệ trong nhóm benchmark"},
    "benchmark_avg_rating": {"dtype": "float64", "unit": "Likert (1-5)", "agg": "DO NOT AVG; recompute SUM(rating_sum)/SUM(valid_rating_count)", "kpi": "KPI 4 & 5", "desc": "Điểm chuẩn benchmark của nhóm"},
    "is_recent_rating_period": {"dtype": "bool", "unit": "flag", "agg": "Color/Highlight", "kpi": "Chapter 2 Visual Highlight", "desc": "True nếu thuộc 2 học kỳ có khảo sát gần nhất (tô màu xanh Blue chuẩn Chapter 2)"},
    "is_latest_rating_period": {"dtype": "bool", "unit": "flag", "agg": "Filter", "kpi": "Chapter 2 BAN #4", "desc": "True nếu là học kỳ có điểm khảo sát mới nhất"},
    "meets_min_response_50pct": {"dtype": "bool", "unit": "flag", "agg": "Filter", "kpi": "KPI 7 / Chapter 2 p. 42", "desc": "True nếu tỷ lệ phản hồi đạt ngưỡng >= 50% (tiêu chí Teaching Excellence Chapter 2)"},
    "avg_class_size": {"dtype": "float64", "unit": "students/class", "agg": "DO NOT AVG; recompute SUM(valid_enrollment_count)/SUM(class_count)", "kpi": "Chapter 2 Fig 2.1", "desc": "Sĩ số trung bình mỗi lớp học phần mở hợp lệ"},
    "course_avg_class_size": {"dtype": "float64", "unit": "students/class", "agg": "Reference line (MIN/MAX/AVG within course)", "kpi": "Chapter 2 Fig 2.1", "desc": "Đường tham chiếu sĩ số trung bình lịch sử toàn môn học"},
    "faculty_avg_class_size": {"dtype": "float64", "unit": "students/class", "agg": "Reference line (MIN/MAX/AVG within faculty)", "kpi": "Chapter 2 p. 41 Alternative", "desc": "Đường tham chiếu sĩ số trung bình toàn khoa"},
    "section_period_label": {"dtype": "string", "unit": "label", "agg": "Display Axis/Row", "kpi": "Chapter 2 Fig 2.5", "desc": "Nhãn ghép Học kỳ - Mã lớp (ví dụ: 2024-2025 HK2 - SEC0224)"},
    "question_order": {"dtype": "int64", "unit": "order", "agg": "Sort key", "kpi": "Chapter 2 Fig 2.5", "desc": "Thứ tự sắp xếp câu hỏi khảo sát Q1..Q5 rồi tới OVERALL (6)"},
}


TABLE_GRAINS: dict[str, str] = {
    "dim_faculty": "1 row per faculty_id",
    "dim_instructor": "1 row per instructor_id",
    "dim_course": "1 row per course_id",
    "dim_semester": "1 row per semester_id",
    "dim_student": "1 row per student_id",
    "dim_survey_question": "1 row per question_id",
    "dim_section": "1 row per section_id",
    "fact_enrollment": "1 row per student enrollment in a section (enrollment_id)",
    "fact_survey_response": "1 row per submitted survey response (response_id)",
    "fact_survey_rating": "1 row per question rating in a survey response (response_id, question_id)",
    "agg_section_kpi": "1 row per Active section_id",
    "agg_course_semester": "1 row per (course_id, semester_id)",
    "agg_instructor_semester": "1 row per (instructor_id, semester_id)",
    "agg_faculty_semester": "1 row per (faculty_id, semester_id)",
    "agg_question_benchmark": "1 row per (benchmark_scope, scope_id, semester_id, question_id)",
    "agg_grade_distribution": "1 row per (section_id, grade_category)",
    "bi_course_overview": "1 row per (course_id, semester_id)",
    "bi_survey_comparison": "1 row per (course_id, semester_id, question_id incl. OVERALL)",
    "bi_section_survey_comparison": "1 row per (section_id, question_id incl. OVERALL)",
    "bi_grade_distribution": "1 row per (course_id, semester_id, grade_category)",
    "bi_section_grade_distribution": "1 row per (section_id, grade_category)",
    "bi_capacity_overview": "1 row per Active section_id",
    "bi_section_performance": "1 row per Active section_id",
    "bi_enrollment_trends": "1 row per (course_id, semester_id)",
    "bi_instructor_overview": "1 row per (instructor_id, semester_id)",
}


def generate_data_dictionary_xlsx(
    warehouse: WarehouseTables,
    aggregates: AggregateResult,
    bi_tables: dict[str, pd.DataFrame],
    output_path: Path,
    cfg: dict[str, Any],
) -> None:
    """Create a comprehensive, formatted Data Dictionary Excel workbook."""
    wb = openpyxl.Workbook()
    header_fill = PatternFill(start_color="1F4E78", end_color="1F4E78", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True, size=10)
    wrap_align = Alignment(vertical="top", wrap_text=True)

    # Sheet 1: Overview
    ws_ov = wb.active
    ws_ov.title = "Overview"
    ws_ov.append(["University Teaching & Course Evaluation Data Dictionary"])
    ws_ov["A1"].font = Font(bold=True, size=14, color="1F4E78")
    ws_ov.append(["Data Classification", cfg["project"]["data_classification"]])
    ws_ov.append(["Disclaimer", "100% SYNTHETIC DEMO DATA generated deterministically for BI/Analytics demonstration."])
    ws_ov.append(["Pipeline Version", cfg["project"]["version"]])
    ws_ov.append([])
    ws_ov.append(["Layer", "Table Name", "Grain", "Row Count", "Column Count"])
    for cell in ws_ov[6]:
        cell.fill = header_fill
        cell.font = header_font

    for layer, tbl_dict in [
        ("Warehouse - Dimension", warehouse.dimensions),
        ("Warehouse - Fact", warehouse.facts),
        ("Aggregate", aggregates.tables),
        ("BI-Ready", bi_tables),
    ]:
        for tname, df in tbl_dict.items():
            ws_ov.append([layer, tname, TABLE_GRAINS.get(tname, ""), len(df), len(df.columns)])

    # Sheet 2: Star_Schema_Dictionary
    ws_ss = wb.create_sheet("Star_Schema_Dictionary")
    ss_headers = [
        "Table Name",
        "Column Name",
        "Data Type",
        "Description",
        "Business Meaning",
        "Nullable",
        "Primary Key / Foreign Key",
        "Allowed Values / Range",
        "Data Source",
        "Transformation Rule",
        "Example Value",
    ]
    ws_ss.append(ss_headers)
    for cell in ws_ss[1]:
        cell.fill = header_fill
        cell.font = header_font

    for tname, df in warehouse.all_tables().items():
        for col in df.columns:
            # Resolve inherited FK metadata cleanly
            meta = COLUMN_CATALOG.get((tname, col))
            if meta is None:
                # Try matching same column from its canonical dimension
                for (cand_t, cand_c), cand_m in COLUMN_CATALOG.items():
                    if cand_c == col and cand_t.startswith("dim_"):
                        meta = dict(cand_m)
                        meta["key"] = f"FK -> {cand_t}" if col.endswith("_id") else cand_m["key"]
                        break
            meta = meta or {
                "desc": col,
                "biz": f"Thuộc tính {col} trong {tname}",
                "key": "-",
                "allowed": "-",
                "src": "Warehouse",
                "rule": "Direct",
                "ex": "",
            }
            non_null_vals = df[col].dropna()
            ex_val = str(non_null_vals.iloc[0]) if not non_null_vals.empty else meta.get("ex", "")
            nullable = "YES" if df[col].isna().any() or col in {"final_grade", "grade_category"} else "NO"
            ws_ss.append(
                [
                    tname,
                    col,
                    str(df[col].dtype),
                    meta["desc"],
                    meta["biz"],
                    nullable,
                    meta["key"],
                    meta["allowed"],
                    meta["src"],
                    meta["rule"],
                    ex_val,
                ]
            )

    # Sheet 3: KPI_and_BI_Dictionary
    ws_bi = wb.create_sheet("KPI_and_BI_Dictionary")
    bi_headers = [
        "Table Name",
        "Column Name",
        "Data Type",
        "Description",
        "Business Meaning",
        "Nullable",
        "Primary Key / Foreign Key",
        "Allowed Values / Range",
        "Data Source",
        "Transformation Rule",
        "Unit",
        "Aggregation Rule",
        "Grain",
        "KPI Dependency",
        "Example Value",
    ]
    ws_bi.append(bi_headers)
    for cell in ws_bi[1]:
        cell.fill = header_fill
        cell.font = header_font

    for tname, df in {**aggregates.tables, **bi_tables}.items():
        grain = TABLE_GRAINS.get(tname, "")
        for col in df.columns:
            m_info = MEASURE_CATALOG.get(col)
            dim_meta = None
            for (cand_t, cand_c), cand_m in COLUMN_CATALOG.items():
                if cand_c == col:
                    dim_meta = cand_m
                    break

            if m_info is not None:
                desc = m_info["desc"]
                biz = m_info["desc"]
                unit = m_info["unit"]
                agg_rule = m_info["agg"]
                kpi_dep = m_info["kpi"]
                key_type = "-"
                allowed = "0..100%" if unit == "%" else ("1..5" if "Likert" in unit else "Numeric/Flag")
                src = "Aggregated from Star Schema"
                rule = agg_rule
            elif dim_meta is not None:
                desc = dim_meta["desc"]
                biz = dim_meta["biz"]
                unit = "dimension"
                agg_rule = "Group By / Filter"
                kpi_dep = "Filter / Slice"
                key_type = "Key / Attribute"
                allowed = dim_meta["allowed"]
                src = "Star Schema Dimension"
                rule = dim_meta["rule"]
            else:
                desc = col
                biz = col
                unit = "-"
                agg_rule = "-"
                kpi_dep = "-"
                key_type = "-"
                allowed = "-"
                src = "Derived"
                rule = "-"

            non_null_vals = df[col].dropna()
            ex_val = str(non_null_vals.iloc[0]) if not non_null_vals.empty else ""
            nullable = "YES" if df[col].isna().any() else "NO"
            ws_bi.append(
                [
                    tname,
                    col,
                    str(df[col].dtype),
                    desc,
                    biz,
                    nullable,
                    key_type,
                    allowed,
                    src,
                    rule,
                    unit,
                    agg_rule,
                    grain,
                    kpi_dep,
                    ex_val,
                ]
            )

    # Auto-fit column widths & freeze header panes
    for ws in (ws_ov, ws_ss, ws_bi):
        if ws.title != "Overview":
            ws.freeze_panes = "A2"
        for col_cells in ws.columns:
            col_idx = col_cells[0].column
            max_len = max((len(str(c.value or "")) for c in col_cells[:200]), default=12)
            ws.column_dimensions[get_column_letter(col_idx)].width = min(max(max_len + 3, 14), 48)
            for c in col_cells:
                if c.row > 1 or ws.title == "Overview":
                    c.alignment = wrap_align

    output_path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(output_path)
    logger.info("Generated Data Dictionary XLSX -> %s", output_path)


def export_final_delivery(
    warehouse: WarehouseTables,
    aggregates: AggregateResult,
    bi_tables: dict[str, pd.DataFrame],
    sqlite_path: Path,
    dq_summary: dict[str, Any],
    cleaning_audit: dict[str, Any],
    config: dict[str, Any] | None = None,
    base_dir: Path | None = None,
) -> Path:
    """Export final BI workbook, Data Dictionary XLSX, and consolidated delivery bundle."""
    cfg = config if config is not None else load_config()
    dirs = ensure_directories(cfg, base_dir=base_dir)
    docs_dir = dirs["docs"]
    delivery_dir = dirs["final_delivery"]

    # 1. Data Dictionary Excel in docs/
    dict_path = docs_dir / "data_dictionary.xlsx"
    generate_data_dictionary_xlsx(warehouse, aggregates, bi_tables, dict_path, cfg)

    # 2. Consolidated BI Excel workbook in outputs/final_delivery/
    bi_xlsx_path = delivery_dir / "university_teaching_bi_workbook.xlsx"
    with pd.ExcelWriter(bi_xlsx_path, engine="openpyxl") as writer:
        for name, df in bi_tables.items():
            sheet_name = name[:31]  # Excel sheet name limit
            df.to_excel(writer, sheet_name=sheet_name, index=False)
    logger.info("Exported consolidated BI Excel workbook -> %s", bi_xlsx_path)

    # 3. Copy BI CSVs, SQLite DB, and Data Dictionary into outputs/final_delivery/
    for name, df in bi_tables.items():
        df.to_csv(delivery_dir / f"{name}.csv", index=False, encoding="utf-8-sig")

    shutil.copy2(dict_path, delivery_dir / "data_dictionary.xlsx")
    if sqlite_path.exists():
        shutil.copy2(sqlite_path, delivery_dir / sqlite_path.name)

    manifest = {
        "data_classification": cfg["project"]["data_classification"],
        "version": cfg["project"]["version"],
        "bi_datasets": {name: {"rows": int(len(df)), "columns": list(df.columns)} for name, df in bi_tables.items()},
        "aggregate_tables": {name: int(len(df)) for name, df in aggregates.tables.items()},
        "warehouse_tables": {name: int(len(df)) for name, df in warehouse.all_tables().items()},
        "cleaning_audit_totals": {
            "total_raw_rows": cleaning_audit["total_raw_rows"],
            "total_clean_rows": cleaning_audit["total_clean_rows"],
            "total_rejected_rows": cleaning_audit["total_rejected_rows"],
            "total_normalized_values": cleaning_audit["total_normalized_values"],
        },
        "data_quality_summary": {
            "overall_passed": dq_summary["overall_passed"],
            "passed_checks": dq_summary["passed_checks"],
            "failed_checks": dq_summary["failed_checks"],
        },
    }
    write_json(manifest, delivery_dir / "delivery_manifest.json")
    logger.info("Final delivery bundle packaged at %s", delivery_dir)
    return delivery_dir

