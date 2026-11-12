"""Stage 5 (KPI Engineering): Calculate all 11 KPIs, benchmarks, and aggregate tables.

All multi-entity aggregations sum numerators and denominators independently
before computing ratios/averages—never averaging pre-computed percentages or
joining 1:N enrollment rows with 1:N survey rating rows.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from src.transform import WarehouseTables
from src.utils import ensure_directories, load_config

logger = logging.getLogger("university_etl.calculate_kpis")


GRADE_ORDER_MAP = {"A": 1, "B": 2, "C": 3, "D": 4, "F": 5}


@dataclass
class AggregateResult:
    """Container holding all computed aggregate tables."""

    tables: dict[str, pd.DataFrame]


def _safe_pct(num: pd.Series | float, den: pd.Series | float) -> pd.Series | float:
    """Compute percentage safely without dividing by zero (returns NaN where den == 0)."""
    if isinstance(num, pd.Series) or isinstance(den, pd.Series):
        den_s = pd.Series(den)
        num_s = pd.Series(num)
        return np.where(den_s > 0, (num_s / den_s) * 100.0, np.nan)
    return (num / den) * 100.0 if den > 0 else np.nan


def _safe_avg(num: pd.Series | float, den: pd.Series | float) -> pd.Series | float:
    """Compute ratio/average safely without dividing by zero (returns NaN where den == 0)."""
    if isinstance(num, pd.Series) or isinstance(den, pd.Series):
        den_s = pd.Series(den)
        num_s = pd.Series(num)
        return np.where(den_s > 0, num_s / den_s, np.nan)
    return (num / den) if den > 0 else np.nan


def _classify_utilization(pct: float, kpi_cfg: dict[str, Any]) -> str:
    """Assign capacity utilization label without clipping values above 100%."""
    if pd.isna(pct):
        return "Unknown"
    over_th = float(kpi_cfg.get("over_capacity_threshold_pct", 100.0))
    warn_th = float(kpi_cfg.get("capacity_warning_threshold_pct", 90.0))
    if pct > over_th:
        return "Over Capacity (>100%)"
    if pct >= warn_th:
        return "Near Capacity (90-100%)"
    return "Normal (<90%)"


def calculate_all_aggregates(
    warehouse: WarehouseTables,
    config: dict[str, Any] | None = None,
    base_dir: Path | None = None,
    save_outputs: bool = True,
) -> AggregateResult:
    """Compute all 6 core aggregate tables cleanly from Star Schema dimensions and facts."""
    cfg = config if config is not None else load_config()
    kpi_cfg = cfg["kpi_rules"]
    rules = cfg["cleaning_rules"]
    inst_id = cfg["project"]["institution_id"]

    dim_sec = warehouse.dimensions["dim_section"]
    dim_sem = warehouse.dimensions["dim_semester"]
    dim_q = warehouse.dimensions["dim_survey_question"]
    fact_enr = warehouse.facts["fact_enrollment"]
    fact_rsp = warehouse.facts["fact_survey_response"]
    fact_rat = warehouse.facts["fact_survey_rating"]

    active_sections = (
        dim_sec.loc[dim_sec["section_status"].isin(rules["active_section_statuses"])]
        .merge(
            dim_sem[["semester_id", "semester_status", "semester_order"]],
            on="semester_id",
            how="left",
            validate="many_to_one",
        )
        .copy()
    )

    # ------------------------------------------------------------------
    # 1. agg_section_kpi (Grain: 1 row per Active section_id)
    # ------------------------------------------------------------------
    enr_active = fact_enr.loc[fact_enr["section_id"].isin(active_sections["section_id"])].copy()
    enr_sec_agg = (
        enr_active.assign(
            _valid_enr=enr_active["is_valid_enrollment"].astype(int),
            _withdrawn=(enr_active["enrollment_status"] == "Withdrawn").astype(int),
            _comp_elig=enr_active["is_completion_eligible"].astype(int),
            _completed=(enr_active["completion_status"] == "Completed").astype(int),
            _incomplete=(enr_active["completion_status"] == "Incomplete").astype(int),
            _in_progress=(enr_active["completion_status"] == "In_Progress").astype(int),
            _passed=enr_active["is_passed"].astype(int),
            _grade_sum=pd.to_numeric(enr_active["final_grade"], errors="coerce").fillna(0.0),
            _graded_cnt=enr_active["final_grade"].notna().astype(int),
        )
        .groupby("section_id", as_index=False)
        .agg(
            valid_enrollment_count=("_valid_enr", "sum"),
            withdrawn_count=("_withdrawn", "sum"),
            completion_eligible_count=("_comp_elig", "sum"),
            completed_count=("_completed", "sum"),
            incomplete_count=("_incomplete", "sum"),
            in_progress_count=("_in_progress", "sum"),
            passed_count=("_passed", "sum"),
            final_grade_sum=("_grade_sum", "sum"),
            graded_count=("_graded_cnt", "sum"),
        )
    )

    valid_rsp = fact_rsp.loc[fact_rsp["response_status"] == "Valid"].copy()
    rsp_sec_agg = (
        valid_rsp.assign(
            _complete_rsp=valid_rsp["is_complete_response"].astype(int),
        )
        .groupby("section_id", as_index=False)
        .agg(
            valid_response_count=("response_id", "nunique"),
            complete_response_count=("_complete_rsp", "sum"),
        )
    )

    valid_rat = fact_rat.loc[fact_rat["response_id"].isin(valid_rsp["response_id"])].copy()
    rat_sec_agg = (
        valid_rat.groupby("section_id", as_index=False)
        .agg(
            rating_sum=("rating", "sum"),
            valid_rating_count=("rating", "count"),
        )
    )

    sec_kpi = (
        active_sections.merge(enr_sec_agg, on="section_id", how="left")
        .merge(rsp_sec_agg, on="section_id", how="left")
        .merge(rat_sec_agg, on="section_id", how="left")
    )

    int_zero_cols = [
        "valid_enrollment_count",
        "withdrawn_count",
        "completion_eligible_count",
        "completed_count",
        "incomplete_count",
        "in_progress_count",
        "passed_count",
        "graded_count",
        "valid_response_count",
        "complete_response_count",
        "rating_sum",
        "valid_rating_count",
    ]
    for col in int_zero_cols:
        sec_kpi[col] = sec_kpi[col].fillna(0).astype(int)
    sec_kpi["final_grade_sum"] = sec_kpi["final_grade_sum"].fillna(0.0).astype(float)

    sec_kpi["survey_eligible_count"] = sec_kpi["valid_enrollment_count"]
    sec_kpi["remaining_seats"] = sec_kpi["room_capacity"] - sec_kpi["valid_enrollment_count"]
    sec_kpi["capacity_utilization_pct"] = np.round(
        _safe_pct(sec_kpi["valid_enrollment_count"], sec_kpi["room_capacity"]), 2
    )
    sec_kpi["is_over_capacity"] = sec_kpi["capacity_utilization_pct"] > float(kpi_cfg["over_capacity_threshold_pct"])
    sec_kpi["is_near_capacity"] = (
        (sec_kpi["capacity_utilization_pct"] >= float(kpi_cfg["capacity_warning_threshold_pct"]))
        & (~sec_kpi["is_over_capacity"])
    )
    sec_kpi["utilization_status"] = sec_kpi["capacity_utilization_pct"].map(
        lambda v: _classify_utilization(v, kpi_cfg)
    )

    sec_kpi["completion_rate_pct"] = np.round(
        _safe_pct(sec_kpi["completed_count"], sec_kpi["completion_eligible_count"]), 2
    )
    sec_kpi["pass_rate_among_completed_pct"] = np.round(
        _safe_pct(sec_kpi["passed_count"], sec_kpi["completed_count"]), 2
    )
    sec_kpi["pass_rate_among_eligible_pct"] = np.round(
        _safe_pct(sec_kpi["passed_count"], sec_kpi["completion_eligible_count"]), 2
    )
    sec_kpi["avg_final_grade"] = np.round(
        _safe_avg(sec_kpi["final_grade_sum"], sec_kpi["graded_count"]), 2
    )
    sec_kpi["response_rate_pct"] = np.round(
        _safe_pct(sec_kpi["valid_response_count"], sec_kpi["survey_eligible_count"]), 2
    )
    sec_kpi["is_low_response_alert"] = sec_kpi["response_rate_pct"] < float(kpi_cfg["low_response_rate_threshold_pct"])
    sec_kpi["overall_avg_rating"] = np.round(
        _safe_avg(sec_kpi["rating_sum"], sec_kpi["valid_rating_count"]), 4
    )
    sec_kpi = sec_kpi.sort_values(["semester_order", "course_id", "section_id"]).reset_index(drop=True)

    # ------------------------------------------------------------------
    # 2. Cancelled class helper counts
    # ------------------------------------------------------------------
    cancelled_sections = dim_sec.loc[~dim_sec["section_status"].isin(rules["active_section_statuses"])]
    cancelled_by_cs = (
        cancelled_sections.groupby(["course_id", "semester_id"], as_index=False)
        .agg(cancelled_class_count=("section_id", "nunique"))
    )
    cancelled_by_fs = (
        cancelled_sections.groupby(["faculty_id", "semester_id"], as_index=False)
        .agg(cancelled_class_count=("section_id", "nunique"))
    )

    # ------------------------------------------------------------------
    # 3. agg_course_semester (Grain: 1 row per (course_id, semester_id))
    # ------------------------------------------------------------------
    valid_enr_only = enr_active.loc[enr_active["is_valid_enrollment"]].copy()
    uniq_stu_cs = (
        valid_enr_only.groupby(["course_id", "semester_id"], as_index=False)
        .agg(unique_student_count=("student_id", "nunique"))
    )

    agg_cs = _aggregate_kpi_rollup(
        sec_kpi=sec_kpi,
        group_cols=["course_id", "semester_id", "faculty_id", "semester_order", "semester_status"],
        kpi_cfg=kpi_cfg,
    )
    agg_cs = (
        agg_cs.merge(uniq_stu_cs, on=["course_id", "semester_id"], how="left")
        .merge(cancelled_by_cs, on=["course_id", "semester_id"], how="left")
    )
    agg_cs["unique_student_count"] = agg_cs["unique_student_count"].fillna(0).astype(int)
    agg_cs["cancelled_class_count"] = agg_cs["cancelled_class_count"].fillna(0).astype(int)

    # KPI 11: Enrollment Trend (Prev Semester & YoY same semester)
    agg_cs = _add_enrollment_trends(
        agg_cs,
        entity_cols=["course_id"],
        drop_alert_pct=float(kpi_cfg["enrollment_drop_alert_pct"]),
    )
    agg_cs = agg_cs.sort_values(["course_id", "semester_order"]).reset_index(drop=True)

    # ------------------------------------------------------------------
    # 4. agg_instructor_semester (Grain: 1 row per (instructor_id, semester_id))
    # ------------------------------------------------------------------
    uniq_stu_is = (
        valid_enr_only.groupby(["instructor_id", "semester_id"], as_index=False)
        .agg(unique_student_count=("student_id", "nunique"))
    )
    agg_is = _aggregate_kpi_rollup(
        sec_kpi=sec_kpi,
        group_cols=["instructor_id", "semester_id", "faculty_id", "semester_order", "semester_status"],
        kpi_cfg=kpi_cfg,
    ).merge(uniq_stu_is, on=["instructor_id", "semester_id"], how="left")
    agg_is["unique_student_count"] = agg_is["unique_student_count"].fillna(0).astype(int)
    agg_is = agg_is.sort_values(["instructor_id", "semester_order"]).reset_index(drop=True)

    # ------------------------------------------------------------------
    # 5. agg_faculty_semester (Grain: 1 row per (faculty_id, semester_id))
    # ------------------------------------------------------------------
    uniq_stu_fs = (
        valid_enr_only.groupby(["faculty_id", "semester_id"], as_index=False)
        .agg(unique_student_count=("student_id", "nunique"))
    )
    agg_fs = (
        _aggregate_kpi_rollup(
            sec_kpi=sec_kpi,
            group_cols=["faculty_id", "semester_id", "semester_order", "semester_status"],
            kpi_cfg=kpi_cfg,
        )
        .merge(uniq_stu_fs, on=["faculty_id", "semester_id"], how="left")
        .merge(cancelled_by_fs, on=["faculty_id", "semester_id"], how="left")
    )
    agg_fs["unique_student_count"] = agg_fs["unique_student_count"].fillna(0).astype(int)
    agg_fs["cancelled_class_count"] = agg_fs["cancelled_class_count"].fillna(0).astype(int)
    agg_fs = _add_enrollment_trends(
        agg_fs,
        entity_cols=["faculty_id"],
        drop_alert_pct=float(kpi_cfg["enrollment_drop_alert_pct"]),
    )
    agg_fs = agg_fs.sort_values(["faculty_id", "semester_order"]).reset_index(drop=True)

    # ------------------------------------------------------------------
    # 6. agg_question_benchmark (Grain: (benchmark_scope, scope_id, semester_id, question_id))
    # Computed directly from valid ratings (fact_survey_rating)
    # ------------------------------------------------------------------
    agg_qb = _build_question_benchmarks(valid_rat, dim_q, inst_id=inst_id)

    # ------------------------------------------------------------------
    # 7. agg_grade_distribution (Grain: (section_id, grade_category))
    # ------------------------------------------------------------------
    agg_gd = _build_grade_distribution(enr_active, active_sections)

    aggregates = {
        "agg_section_kpi": sec_kpi,
        "agg_course_semester": agg_cs,
        "agg_instructor_semester": agg_is,
        "agg_faculty_semester": agg_fs,
        "agg_question_benchmark": agg_qb,
        "agg_grade_distribution": agg_gd,
    }

    for name, df in aggregates.items():
        logger.info("Computed %-24s -> %d rows", name, len(df))

    if save_outputs:
        dirs = ensure_directories(cfg, base_dir=base_dir)
        for name, df in aggregates.items():
            df.to_csv(dirs["aggregates"] / f"{name}.csv", index=False, encoding="utf-8-sig")

    return AggregateResult(tables=aggregates)


def _aggregate_kpi_rollup(
    sec_kpi: pd.DataFrame,
    group_cols: list[str],
    kpi_cfg: dict[str, Any],
) -> pd.DataFrame:
    """Roll up section-level numerators & denominators to course/instructor/faculty grain."""
    grouped = sec_kpi.groupby(group_cols, as_index=False).agg(
        class_count=("section_id", "nunique"),
        total_room_capacity=("room_capacity", "sum"),
        valid_enrollment_count=("valid_enrollment_count", "sum"),
        withdrawn_count=("withdrawn_count", "sum"),
        completion_eligible_count=("completion_eligible_count", "sum"),
        completed_count=("completed_count", "sum"),
        incomplete_count=("incomplete_count", "sum"),
        in_progress_count=("in_progress_count", "sum"),
        passed_count=("passed_count", "sum"),
        final_grade_sum=("final_grade_sum", "sum"),
        graded_count=("graded_count", "sum"),
        survey_eligible_count=("survey_eligible_count", "sum"),
        valid_response_count=("valid_response_count", "sum"),
        complete_response_count=("complete_response_count", "sum"),
        rating_sum=("rating_sum", "sum"),
        valid_rating_count=("valid_rating_count", "sum"),
    )
    grouped["remaining_seats"] = grouped["total_room_capacity"] - grouped["valid_enrollment_count"]
    grouped["capacity_utilization_pct"] = np.round(
        _safe_pct(grouped["valid_enrollment_count"], grouped["total_room_capacity"]), 2
    )
    grouped["utilization_status"] = grouped["capacity_utilization_pct"].map(
        lambda v: _classify_utilization(v, kpi_cfg)
    )
    grouped["completion_rate_pct"] = np.round(
        _safe_pct(grouped["completed_count"], grouped["completion_eligible_count"]), 2
    )
    grouped["pass_rate_among_completed_pct"] = np.round(
        _safe_pct(grouped["passed_count"], grouped["completed_count"]), 2
    )
    grouped["pass_rate_among_eligible_pct"] = np.round(
        _safe_pct(grouped["passed_count"], grouped["completion_eligible_count"]), 2
    )
    grouped["avg_final_grade"] = np.round(
        _safe_avg(grouped["final_grade_sum"], grouped["graded_count"]), 2
    )
    grouped["response_rate_pct"] = np.round(
        _safe_pct(grouped["valid_response_count"], grouped["survey_eligible_count"]), 2
    )
    grouped["overall_avg_rating"] = np.round(
        _safe_avg(grouped["rating_sum"], grouped["valid_rating_count"]), 4
    )
    return grouped


def _add_enrollment_trends(
    df: pd.DataFrame,
    entity_cols: list[str],
    drop_alert_pct: float,
) -> pd.DataFrame:
    """Attach previous-semester and YoY enrollment changes using exact semester_order."""
    out = df.copy()
    prev_lookup = out[entity_cols + ["semester_order", "valid_enrollment_count"]].copy()
    prev_lookup["target_order"] = prev_lookup["semester_order"] + 1
    prev_lookup = prev_lookup.rename(columns={"valid_enrollment_count": "prev_semester_enrollment"})[
        entity_cols + ["target_order", "prev_semester_enrollment"]
    ]

    yoy_lookup = out[entity_cols + ["semester_order", "valid_enrollment_count"]].copy()
    yoy_lookup["target_order"] = yoy_lookup["semester_order"] + 2
    yoy_lookup = yoy_lookup.rename(columns={"valid_enrollment_count": "yoy_same_sem_enrollment"})[
        entity_cols + ["target_order", "yoy_same_sem_enrollment"]
    ]

    out = out.merge(
        prev_lookup,
        left_on=entity_cols + ["semester_order"],
        right_on=entity_cols + ["target_order"],
        how="left",
    ).drop(columns=["target_order"])

    out = out.merge(
        yoy_lookup,
        left_on=entity_cols + ["semester_order"],
        right_on=entity_cols + ["target_order"],
        how="left",
    ).drop(columns=["target_order"])

    out["abs_change_vs_prev_sem"] = np.where(
        out["prev_semester_enrollment"].notna(),
        out["valid_enrollment_count"] - out["prev_semester_enrollment"],
        np.nan,
    )
    out["pct_change_vs_prev_sem"] = np.where(
        out["prev_semester_enrollment"].notna() & (out["prev_semester_enrollment"] > 0),
        np.round(
            (out["valid_enrollment_count"] - out["prev_semester_enrollment"])
            / out["prev_semester_enrollment"]
            * 100.0,
            2,
        ),
        np.nan,
    )

    out["abs_change_yoy"] = np.where(
        out["yoy_same_sem_enrollment"].notna(),
        out["valid_enrollment_count"] - out["yoy_same_sem_enrollment"],
        np.nan,
    )
    out["pct_change_yoy"] = np.where(
        out["yoy_same_sem_enrollment"].notna() & (out["yoy_same_sem_enrollment"] > 0),
        np.round(
            (out["valid_enrollment_count"] - out["yoy_same_sem_enrollment"])
            / out["yoy_same_sem_enrollment"]
            * 100.0,
            2,
        ),
        np.nan,
    )

    out["is_abnormal_drop_alert"] = (
        (out["pct_change_vs_prev_sem"] <= drop_alert_pct)
        | (out["pct_change_yoy"] <= drop_alert_pct)
    ).fillna(False)
    return out


def _build_question_benchmarks(
    valid_rat: pd.DataFrame,
    dim_q: pd.DataFrame,
    inst_id: str,
) -> pd.DataFrame:
    """Compute Faculty & Institution benchmarks directly from micro-level valid ratings."""
    q_meta = dim_q[["question_id", "question_code", "question_version", "equivalence_group_id"]].copy()
    overall_meta = pd.DataFrame(
        [
            {
                "question_id": "OVERALL",
                "question_code": "OVERALL",
                "question_version": "v1.0",
                "equivalence_group_id": "EQ_OVERALL_V1",
            }
        ]
    )
    all_q_meta = pd.concat([q_meta, overall_meta], ignore_index=True)

    # Per-question Faculty benchmark
    fac_q = valid_rat.groupby(["faculty_id", "semester_id", "question_id"], as_index=False).agg(
        rating_sum=("rating", "sum"),
        valid_rating_count=("rating", "count"),
        unique_respondent_count=("response_id", "nunique"),
    )
    fac_q["benchmark_scope"] = "FACULTY"
    fac_q = fac_q.rename(columns={"faculty_id": "scope_id"})

    # Overall Faculty benchmark
    fac_all = valid_rat.groupby(["faculty_id", "semester_id"], as_index=False).agg(
        rating_sum=("rating", "sum"),
        valid_rating_count=("rating", "count"),
        unique_respondent_count=("response_id", "nunique"),
    )
    fac_all["benchmark_scope"] = "FACULTY"
    fac_all["question_id"] = "OVERALL"
    fac_all = fac_all.rename(columns={"faculty_id": "scope_id"})

    # Per-question Institution benchmark
    inst_q = valid_rat.groupby(["semester_id", "question_id"], as_index=False).agg(
        rating_sum=("rating", "sum"),
        valid_rating_count=("rating", "count"),
        unique_respondent_count=("response_id", "nunique"),
    )
    inst_q["benchmark_scope"] = "INSTITUTION"
    inst_q["scope_id"] = inst_id

    # Overall Institution benchmark
    inst_all = valid_rat.groupby(["semester_id"], as_index=False).agg(
        rating_sum=("rating", "sum"),
        valid_rating_count=("rating", "count"),
        unique_respondent_count=("response_id", "nunique"),
    )
    inst_all["benchmark_scope"] = "INSTITUTION"
    inst_all["scope_id"] = inst_id
    inst_all["question_id"] = "OVERALL"

    qb = pd.concat([fac_q, fac_all, inst_q, inst_all], ignore_index=True)
    qb["benchmark_avg_rating"] = np.round(_safe_avg(qb["rating_sum"], qb["valid_rating_count"]), 4)
    qb = qb.merge(all_q_meta, on="question_id", how="left")
    qb = qb[
        [
            "benchmark_scope",
            "scope_id",
            "semester_id",
            "question_id",
            "question_code",
            "question_version",
            "equivalence_group_id",
            "rating_sum",
            "valid_rating_count",
            "unique_respondent_count",
            "benchmark_avg_rating",
        ]
    ].sort_values(["benchmark_scope", "scope_id", "semester_id", "question_id"]).reset_index(drop=True)
    return qb


def _build_grade_distribution(
    enr_active: pd.DataFrame,
    active_sections: pd.DataFrame,
) -> pd.DataFrame:
    """Compute complete A-F grade distribution per active section with reconciliation."""
    graded = enr_active.loc[
        (enr_active["completion_status"] == "Completed") & enr_active["grade_category"].notna()
    ].copy()

    counts = (
        graded.groupby(["section_id", "grade_category"], as_index=False)
        .agg(student_count=("enrollment_id", "nunique"))
    )
    totals = (
        graded.groupby("section_id", as_index=False)
        .agg(section_graded_total=("enrollment_id", "nunique"))
    )

    # Full cartesian grid of active sections x 5 grade categories so 0-count grades appear explicitly
    grade_cats = pd.DataFrame(
        [{"grade_category": g, "grade_order": o} for g, o in GRADE_ORDER_MAP.items()]
    )
    grid = active_sections[
        ["section_id", "course_id", "instructor_id", "semester_id", "faculty_id", "semester_order"]
    ].merge(grade_cats, how="cross")

    dist = (
        grid.merge(counts, on=["section_id", "grade_category"], how="left")
        .merge(totals, on="section_id", how="left")
    )
    dist["student_count"] = dist["student_count"].fillna(0).astype(int)
    dist["section_graded_total"] = dist["section_graded_total"].fillna(0).astype(int)
    dist["grade_share_pct"] = np.round(
        _safe_pct(dist["student_count"], dist["section_graded_total"]), 2
    )
    return dist.sort_values(["semester_order", "section_id", "grade_order"]).reset_index(drop=True)
