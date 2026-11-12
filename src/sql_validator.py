"""SQL Validation Runner: Executes SQL checks and reconciles SQL KPIs vs Python KPIs."""

from __future__ import annotations

import logging
import re
import sqlite3
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from src.calculate_kpis import AggregateResult
from src.utils import get_project_root, load_config, resolve_project_path

logger = logging.getLogger("university_etl.sql_validator")


def _parse_named_sql_blocks(sql_text: str, marker_prefix: str) -> dict[str, str]:
    """Split a multi-query SQL file annotated with `-- [QUERY: name]` or `-- [CHECK: name]`."""
    pattern = re.compile(rf"^--\s*\[{marker_prefix}:\s*([A-Za-z0-9_]+)\s*\]\s*$", re.MULTILINE)
    matches = list(pattern.finditer(sql_text))
    blocks: dict[str, str] = {}
    for i, m in enumerate(matches):
        name = m.group(1)
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(sql_text)
        stmt = sql_text[start:end].strip().rstrip(";")
        if stmt:
            blocks[name] = stmt
    return blocks


def run_sql_validation_and_reconciliation(
    sqlite_path: Path,
    aggregates: AggregateResult,
    bi_tables: dict[str, pd.DataFrame],
    config: dict[str, Any] | None = None,
    base_dir: Path | None = None,
) -> dict[str, Any]:
    """Run all SQL integrity assertions and reconcile all 9 SQL benchmark queries vs Python."""
    cfg = config if config is not None else load_config()
    sql_dir = resolve_project_path(cfg["paths"]["sql"], base_dir=base_dir)
    if not (sql_dir / "validation_queries.sql").exists():
        sql_dir = get_project_root() / cfg["paths"]["sql"]
    val_sql_path = sql_dir / "validation_queries.sql"
    bench_sql_path = sql_dir / "benchmark_queries.sql"

    val_blocks = _parse_named_sql_blocks(val_sql_path.read_text(encoding="utf-8"), "CHECK")
    bench_blocks = _parse_named_sql_blocks(bench_sql_path.read_text(encoding="utf-8"), "QUERY")

    conn = sqlite3.connect(sqlite_path)
    try:
        # 1. Integrity checks (all must return violation_count == 0)
        sql_checks: dict[str, int] = {}
        for name, stmt in val_blocks.items():
            df_res = pd.read_sql_query(stmt, conn)
            v_cnt = int(df_res.iloc[0]["violation_count"])
            sql_checks[name] = v_cnt
            logger.info("SQL Integrity Check %-35s -> violations=%d", name, v_cnt)

        # 2. Execute all 9 Benchmark / KPI queries
        sql_results: dict[str, pd.DataFrame] = {}
        for name, stmt in bench_blocks.items():
            sql_results[name] = pd.read_sql_query(stmt, conn)
            logger.info("Executed SQL Query %-38s -> %d rows", name, len(sql_results[name]))
    finally:
        conn.close()

    # 3. Reconcile SQL vs Python DataFrames
    reconciliation: dict[str, dict[str, Any]] = {}

    # Q1: Total enrollment per semester
    py_sem_enr = (
        aggregates.tables["agg_faculty_semester"]
        .groupby("semester_id", as_index=False)["valid_enrollment_count"]
        .sum()
    )
    m1 = sql_results["total_enrollment_and_unique_students"].merge(
        py_sem_enr, on="semester_id", suffixes=("_sql", "_py")
    )
    diff1 = int((m1["valid_enrollment_count_sql"] - m1["valid_enrollment_count_py"]).abs().sum())
    reconciliation["1_total_enrollment"] = {
        "rows_compared": int(len(m1)),
        "max_abs_diff": float(diff1),
        "matched": diff1 == 0 and len(m1) > 0,
    }

    # Q2: Class count by faculty & semester
    py_cc = aggregates.tables["agg_faculty_semester"][
        ["semester_id", "faculty_id", "class_count", "cancelled_class_count"]
    ]
    m2 = sql_results["class_count_by_faculty_semester"].merge(
        py_cc, on=["semester_id", "faculty_id"], suffixes=("_sql", "_py")
    )
    diff2 = int((m2["class_count_sql"] - m2["class_count_py"]).abs().max())
    reconciliation["2_class_count"] = {
        "rows_compared": int(len(m2)),
        "max_abs_diff": float(diff2),
        "matched": diff2 == 0 and len(m2) > 0,
    }

    # Q3: Response rate by course & semester
    py_rr = aggregates.tables["agg_course_semester"][
        ["course_id", "semester_id", "response_rate_pct"]
    ]
    m3 = sql_results["survey_response_rate_by_course_semester"].merge(
        py_rr, on=["course_id", "semester_id"], suffixes=("_sql", "_py")
    )
    diff3 = float((m3["response_rate_pct_sql"] - m3["response_rate_pct_py"]).abs().max())
    reconciliation["3_response_rate"] = {
        "rows_compared": int(len(m3)),
        "max_abs_diff": round(diff3, 6),
        "matched": diff3 <= 0.01 and len(m3) > 0,
    }

    # Q4: Completion rate & Pass rate by course & semester
    py_cr = aggregates.tables["agg_course_semester"][
        ["course_id", "semester_id", "completion_rate_pct", "pass_rate_among_completed_pct"]
    ]
    m4 = sql_results["completion_and_pass_rate_by_course_semester"].merge(
        py_cr, on=["course_id", "semester_id"], suffixes=("_sql", "_py")
    )
    diff4 = float(
        max(
            (m4["completion_rate_pct_sql"] - m4["completion_rate_pct_py"]).abs().max(),
            (m4["pass_rate_among_completed_pct_sql"] - m4["pass_rate_among_completed_pct_py"]).abs().max(),
        )
    )
    reconciliation["4_completion_and_pass_rate"] = {
        "rows_compared": int(len(m4)),
        "max_abs_diff": round(diff4, 6),
        "matched": diff4 <= 0.01 and len(m4) > 0,
    }

    # Q5: Average rating per course & question
    py_avg = bi_tables["bi_survey_comparison"].loc[
        bi_tables["bi_survey_comparison"]["question_id"] != "OVERALL",
        ["course_id", "semester_id", "question_id", "course_avg_rating"],
    ]
    m5 = sql_results["course_average_rating_per_question"].merge(
        py_avg, on=["course_id", "semester_id", "question_id"], suffixes=("_sql", "_py")
    )
    diff5 = float((m5["course_avg_rating_sql"] - m5["course_avg_rating_py"]).abs().max())
    reconciliation["5_average_rating"] = {
        "rows_compared": int(len(m5)),
        "max_abs_diff": round(diff5, 6),
        "matched": diff5 <= 0.0001 and len(m5) > 0,
    }

    # Q6: Faculty benchmark per question
    qb = aggregates.tables["agg_question_benchmark"]
    py_fb = qb.loc[
        (qb["benchmark_scope"] == "FACULTY") & (qb["question_id"] != "OVERALL"),
        ["scope_id", "semester_id", "question_id", "benchmark_avg_rating"],
    ]
    m6 = sql_results["faculty_benchmark_per_question"].merge(
        py_fb, on=["scope_id", "semester_id", "question_id"], suffixes=("_sql", "_py")
    )
    diff6 = float((m6["benchmark_avg_rating_sql"] - m6["benchmark_avg_rating_py"]).abs().max())
    reconciliation["6_faculty_benchmark"] = {
        "rows_compared": int(len(m6)),
        "max_abs_diff": round(diff6, 6),
        "matched": diff6 <= 0.0001 and len(m6) > 0,
    }

    # Q7: Institution benchmark per question
    py_ib = qb.loc[
        (qb["benchmark_scope"] == "INSTITUTION") & (qb["question_id"] != "OVERALL"),
        ["scope_id", "semester_id", "question_id", "benchmark_avg_rating"],
    ]
    m7 = sql_results["institution_benchmark_per_question"].merge(
        py_ib, on=["scope_id", "semester_id", "question_id"], suffixes=("_sql", "_py")
    )
    diff7 = float((m7["benchmark_avg_rating_sql"] - m7["benchmark_avg_rating_py"]).abs().max())
    reconciliation["7_institution_benchmark"] = {
        "rows_compared": int(len(m7)),
        "max_abs_diff": round(diff7, 6),
        "matched": diff7 <= 0.0001 and len(m7) > 0,
    }

    # Q8: Capacity utilization per section
    py_cap = aggregates.tables["agg_section_kpi"][["section_id", "capacity_utilization_pct"]]
    m8 = sql_results["capacity_utilization_by_section"].merge(
        py_cap, on="section_id", suffixes=("_sql", "_py")
    )
    diff8 = float((m8["capacity_utilization_pct_sql"] - m8["capacity_utilization_pct_py"]).abs().max())
    reconciliation["8_capacity_utilization"] = {
        "rows_compared": int(len(m8)),
        "max_abs_diff": round(diff8, 6),
        "matched": diff8 <= 0.01 and len(m8) > 0,
    }

    # Q9: Grade distribution by course & semester
    py_gd = (
        bi_tables["bi_grade_distribution"]
        .loc[bi_tables["bi_grade_distribution"]["student_count"] > 0, ["course_id", "semester_id", "grade_category", "student_count"]]
    )
    m9 = sql_results["grade_distribution_by_course_semester"].merge(
        py_gd, on=["course_id", "semester_id", "grade_category"], suffixes=("_sql", "_py")
    )
    diff9 = float((m9["student_count_sql"] - m9["student_count_py"]).abs().max())
    reconciliation["9_grade_distribution"] = {
        "rows_compared": int(len(m9)),
        "max_abs_diff": float(diff9),
        "matched": diff9 == 0 and len(m9) == len(py_gd) and len(m9) > 0,
    }

    all_sql_checks_passed = all(v == 0 for v in sql_checks.values())
    all_reconciled = all(item["matched"] for item in reconciliation.values())

    return {
        "sql_integrity_checks": sql_checks,
        "all_sql_checks_passed": all_sql_checks_passed,
        "sql_vs_python_reconciliation": reconciliation,
        "all_reconciled": all_reconciled,
    }
