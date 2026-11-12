"""Data Quality Framework: 6-dimension automated validation and reconciliation checks.

Evaluates:
1. Completeness
2. Uniqueness
3. Validity
4. Consistency
5. Referential Integrity
6. Accuracy & Reconciliation

Produces quantitative audit records (never blind 'Passed' strings without counts).
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from typing import Any

import pandas as pd

from src.calculate_kpis import AggregateResult
from src.clean import CleaningResult, derive_grade_category
from src.transform import WarehouseTables
from src.utils import load_config

logger = logging.getLogger("university_etl.validate")


@dataclass
class DataQualityCheck:
    """Single automated data quality check outcome."""

    dimension: str
    check_name: str
    passed: bool
    expected: str
    actual: str
    failed_count: int
    details: str = ""


@dataclass
class DataQualityReport:
    """Full quantitative data quality report across all 6 dimensions."""

    checks: list[DataQualityCheck] = field(default_factory=list)
    passed: bool = True

    def summary_dict(self) -> dict[str, Any]:
        """Serialize DQ check outcomes into a summary dictionary."""
        return {
            "overall_passed": self.passed,
            "total_checks": len(self.checks),
            "passed_checks": sum(1 for c in self.checks if c.passed),
            "failed_checks": sum(1 for c in self.checks if not c.passed),
            "checks": [
                {
                    "dimension": c.dimension,
                    "check_name": c.check_name,
                    "passed": c.passed,
                    "expected": c.expected,
                    "actual": c.actual,
                    "failed_count": c.failed_count,
                    "details": c.details,
                }
                for c in self.checks
            ],
        }


def run_data_quality_checks(
    cleaning: CleaningResult,
    warehouse: WarehouseTables,
    aggregates: AggregateResult,
    config: dict[str, Any] | None = None,
) -> DataQualityReport:
    """Execute all 6-dimension automated checks across cleaned, warehouse, and aggregate layers."""
    cfg = config if config is not None else load_config()
    rules = cfg["cleaning_rules"]
    grade_scale = rules["grade_scale"]
    pass_threshold = float(rules["pass_threshold"])
    checks: list[DataQualityCheck] = []

    dims = warehouse.dimensions
    facts = warehouse.facts
    aggs = aggregates.tables

    def record(
        dimension: str,
        name: str,
        failed_count: int,
        expected: str,
        actual: str,
        details: str = "",
    ) -> None:
        ok = failed_count == 0
        checks.append(
            DataQualityCheck(
                dimension=dimension,
                check_name=name,
                passed=ok,
                expected=expected,
                actual=actual,
                failed_count=int(failed_count),
                details=details,
            )
        )
        log_fn = logger.info if ok else logger.error
        log_fn("[%s] %-42s | %s | actual=%s", dimension, name, "PASS" if ok else "FAIL", actual)

    # ------------------------------------------------------------------
    # 1. COMPLETENESS
    # ------------------------------------------------------------------
    pk_map = {
        "dim_faculty": "faculty_id",
        "dim_instructor": "instructor_id",
        "dim_course": "course_id",
        "dim_semester": "semester_id",
        "dim_student": "student_id",
        "dim_survey_question": "question_id",
        "dim_section": "section_id",
        "fact_enrollment": "enrollment_id",
        "fact_survey_response": "response_id",
        "fact_survey_rating": "rating_id",
    }
    all_wh = warehouse.all_tables()
    null_pk_total = sum(int(all_wh[t][pk].isna().sum()) for t, pk in pk_map.items())
    record("Completeness", "Zero NULL primary keys across Star Schema", null_pk_total, "0", str(null_pk_total))

    fe = facts["fact_enrollment"]
    comp_null_grade = int(((fe["completion_status"] == "Completed") & fe["final_grade"].isna()).sum())
    record(
        "Completeness",
        "Completed enrollments have non-null final_grade",
        comp_null_grade,
        "0 missing",
        f"{comp_null_grade} missing",
    )

    fr = facts["fact_survey_rating"]
    null_rating = int(fr["rating"].isna().sum())
    record("Completeness", "Zero NULL ratings in fact_survey_rating", null_rating, "0", str(null_rating))

    # ------------------------------------------------------------------
    # 2. UNIQUENESS
    # ------------------------------------------------------------------
    dup_pk_total = sum(int(all_wh[t][pk].duplicated().sum()) for t, pk in pk_map.items())
    record("Uniqueness", "Unique primary keys across all 10 tables", dup_pk_total, "0 duplicates", str(dup_pk_total))

    dup_enr_biz = int(fe.duplicated(subset=["student_id", "section_id"]).sum())
    record(
        "Uniqueness",
        "Unique (student_id, section_id) in fact_enrollment",
        dup_enr_biz,
        "0 duplicates",
        str(dup_enr_biz),
    )

    fsr = facts["fact_survey_response"]
    dup_rsp_biz = int(fsr.duplicated(subset=["student_id", "section_id"]).sum())
    record(
        "Uniqueness",
        "Unique (student_id, section_id) in fact_survey_response",
        dup_rsp_biz,
        "0 duplicates",
        str(dup_rsp_biz),
    )

    dup_rat_biz = int(fr.duplicated(subset=["response_id", "question_id"]).sum())
    record(
        "Uniqueness",
        "Unique (response_id, question_id) in fact_survey_rating",
        dup_rat_biz,
        "0 duplicates",
        str(dup_rat_biz),
    )

    # ------------------------------------------------------------------
    # 3. VALIDITY
    # ------------------------------------------------------------------
    bad_likert = int((~fr["rating"].between(rules["likert_min"], rules["likert_max"])).sum())
    record("Validity", "Clean Likert ratings strictly within [1, 5]", bad_likert, "0 invalid", str(bad_likert))

    graded_mask = fe["final_grade"].notna()
    bad_grades = int((~fe.loc[graded_mask, "final_grade"].between(rules["grade_min"], rules["grade_max"])).sum())
    record("Validity", "Clean final_grade values strictly within [0.0, 10.0]", bad_grades, "0 invalid", str(bad_grades))

    bad_cap = int((dims["dim_section"]["room_capacity"] <= 0).sum())
    record("Validity", "All sections have positive room_capacity > 0", bad_cap, "0 invalid", str(bad_cap))

    sec_kpi = aggs["agg_section_kpi"]
    bad_rr = int(
        (
            sec_kpi["response_rate_pct"].notna()
            & (~sec_kpi["response_rate_pct"].between(0.0, 100.0))
        ).sum()
    )
    record(
        "Validity",
        "Section response_rate_pct within [0, 100]",
        bad_rr,
        "0 out-of-bounds",
        str(bad_rr),
    )

    bad_cr = int(
        (
            sec_kpi["completion_rate_pct"].notna()
            & (~sec_kpi["completion_rate_pct"].between(0.0, 100.0))
        ).sum()
    )
    record(
        "Validity",
        "Section completion_rate_pct within [0, 100]",
        bad_cr,
        "0 out-of-bounds",
        str(bad_cr),
    )

    # ------------------------------------------------------------------
    # 4. CONSISTENCY
    # ------------------------------------------------------------------
    comp_rows = fe.loc[fe["completion_status"] == "Completed"]
    expected_cats = comp_rows["final_grade"].map(lambda g: derive_grade_category(float(g), grade_scale))
    cat_mismatch = int((comp_rows["grade_category"] != expected_cats).sum())
    record(
        "Consistency",
        "grade_category matches final_grade scale",
        cat_mismatch,
        "0 mismatches",
        str(cat_mismatch),
    )

    pass_mismatch = int((comp_rows["is_passed"] != (comp_rows["final_grade"] >= pass_threshold)).sum())
    record(
        "Consistency",
        "is_passed flag matches pass_threshold",
        pass_mismatch,
        "0 mismatches",
        str(pass_mismatch),
    )

    resp_gt_elig = int((sec_kpi["valid_response_count"] > sec_kpi["survey_eligible_count"]).sum())
    record(
        "Consistency",
        "Valid survey responses <= eligible students per section",
        resp_gt_elig,
        "0 violations",
        str(resp_gt_elig),
    )

    # ------------------------------------------------------------------
    # 5. REFERENTIAL INTEGRITY
    # ------------------------------------------------------------------
    fk_violations = 0
    fk_details: list[str] = []

    fk_checks = [
        (dims["dim_instructor"], "faculty_id", dims["dim_faculty"], "faculty_id", "dim_instructor->dim_faculty"),
        (dims["dim_course"], "faculty_id", dims["dim_faculty"], "faculty_id", "dim_course->dim_faculty"),
        (dims["dim_student"], "major_faculty_id", dims["dim_faculty"], "faculty_id", "dim_student->dim_faculty"),
        (dims["dim_section"], "course_id", dims["dim_course"], "course_id", "dim_section->dim_course"),
        (dims["dim_section"], "instructor_id", dims["dim_instructor"], "instructor_id", "dim_section->dim_instructor"),
        (dims["dim_section"], "semester_id", dims["dim_semester"], "semester_id", "dim_section->dim_semester"),
        (fe, "student_id", dims["dim_student"], "student_id", "fact_enrollment->dim_student"),
        (fe, "section_id", dims["dim_section"], "section_id", "fact_enrollment->dim_section"),
        (fsr, "student_id", dims["dim_student"], "student_id", "fact_survey_response->dim_student"),
        (fsr, "section_id", dims["dim_section"], "section_id", "fact_survey_response->dim_section"),
        (fr, "response_id", fsr, "response_id", "fact_survey_rating->fact_survey_response"),
        (fr, "question_id", dims["dim_survey_question"], "question_id", "fact_survey_rating->dim_survey_question"),
    ]
    for child_df, child_col, parent_df, parent_col, label in fk_checks:
        orphans = int((~child_df[child_col].isin(set(parent_df[parent_col]))).sum())
        if orphans > 0:
            fk_violations += orphans
            fk_details.append(f"{label}:{orphans}")
    record(
        "Referential Integrity",
        "Zero orphan foreign keys across Star Schema",
        fk_violations,
        "0 orphans",
        str(fk_violations),
        details="; ".join(fk_details),
    )

    valid_enr_pairs = set(
        zip(
            fe.loc[fe["is_valid_enrollment"], "student_id"],
            fe.loc[fe["is_valid_enrollment"], "section_id"],
        )
    )
    ineligible_rsp = sum(1 for pair in zip(fsr["student_id"], fsr["section_id"]) if pair not in valid_enr_pairs)
    record(
        "Referential Integrity",
        "All survey responses belong to active enrolled students",
        ineligible_rsp,
        "0 ineligible",
        str(ineligible_rsp),
    )

    # ------------------------------------------------------------------
    # 6. ACCURACY & RECONCILIATION
    # ------------------------------------------------------------------
    raw_vs_clean_mismatch = sum(
        1
        for tbl_stats in cleaning.audit_summary["tables"].values()
        if tbl_stats["clean_rows"] + tbl_stats["rejected_rows"] != tbl_stats["raw_rows"]
    )
    record(
        "Accuracy & Reconciliation",
        "Row accounting: clean + rejected == raw (all tables)",
        raw_vs_clean_mismatch,
        "0 mismatched tables",
        str(raw_vs_clean_mismatch),
    )

    total_graded_fact = int((fe["completion_status"] == "Completed").sum())
    total_graded_agg = int(aggs["agg_grade_distribution"]["student_count"].sum())
    grade_rec_diff = abs(total_graded_fact - total_graded_agg)
    record(
        "Accuracy & Reconciliation",
        "Grade distribution sum == Completed enrollments",
        grade_rec_diff,
        str(total_graded_fact),
        str(total_graded_agg),
    )

    active_sec_cnt = int((dims["dim_section"]["section_status"] == "Active").sum())
    agg_sec_cnt = int(sec_kpi["section_id"].nunique())
    agg_cs_class_cnt = int(aggs["agg_course_semester"]["class_count"].sum())
    class_rec_diff = abs(active_sec_cnt - agg_sec_cnt) + abs(active_sec_cnt - agg_cs_class_cnt)
    record(
        "Accuracy & Reconciliation",
        "Class count consistent (dim_section == section == course_sem)",
        class_rec_diff,
        str(active_sec_cnt),
        f"sec={agg_sec_cnt}, course_sem={agg_cs_class_cnt}",
    )

    enr_fact_cnt = int(fe["is_valid_enrollment"].sum())
    enr_sec_cnt = int(sec_kpi["valid_enrollment_count"].sum())
    enr_cs_cnt = int(aggs["agg_course_semester"]["valid_enrollment_count"].sum())
    enr_fs_cnt = int(aggs["agg_faculty_semester"]["valid_enrollment_count"].sum())
    enr_rec_diff = (
        abs(enr_fact_cnt - enr_sec_cnt)
        + abs(enr_fact_cnt - enr_cs_cnt)
        + abs(enr_fact_cnt - enr_fs_cnt)
    )
    record(
        "Accuracy & Reconciliation",
        "No double counting across enrollment rollups",
        enr_rec_diff,
        str(enr_fact_cnt),
        f"sec={enr_sec_cnt}, cs={enr_cs_cnt}, fs={enr_fs_cnt}",
    )

    # Reconcile institution OVERALL benchmark directly from valid fact_survey_rating
    valid_rsp_ids = set(fsr.loc[fsr["response_status"] == "Valid", "response_id"])
    valid_ratings = fr.loc[fr["response_id"].isin(valid_rsp_ids)]
    direct_inst = (
        valid_ratings.groupby("semester_id")["rating"]
        .agg(["sum", "count"])
        .reset_index()
    )
    direct_inst["direct_avg"] = (direct_inst["sum"] / direct_inst["count"]).round(4)

    qb_inst = aggs["agg_question_benchmark"]
    qb_inst = qb_inst.loc[
        (qb_inst["benchmark_scope"] == "INSTITUTION") & (qb_inst["question_id"] == "OVERALL")
    ]
    merged_bench = direct_inst.merge(qb_inst, on="semester_id", how="outer")
    bench_diff = int(((merged_bench["direct_avg"] - merged_bench["benchmark_avg_rating"]).abs() > 1e-4).sum())
    record(
        "Accuracy & Reconciliation",
        "Institution OVERALL benchmark reconciles with micro ratings",
        bench_diff,
        "0 diffs > 1e-4",
        str(bench_diff),
    )

    overall_passed = all(c.passed for c in checks)
    return DataQualityReport(checks=checks, passed=overall_passed)

