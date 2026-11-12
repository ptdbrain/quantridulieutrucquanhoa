"""End-to-end pipeline, reproducibility, scenario, and output verification tests."""

from __future__ import annotations

from pathlib import Path

import pandas as pd

from src.pipeline import run_pipeline


def test_end_to_end_reproducibility_and_scenarios(tmp_path: Path) -> None:
    """Run full pipeline twice in isolated temp workspaces with seed=42 and assert identical outputs."""
    run1_dir = tmp_path / "run1"
    run2_dir = tmp_path / "run2"

    res1 = run_pipeline(mode="synthetic", seed=42, base_dir=run1_dir)
    res2 = run_pipeline(mode="synthetic", seed=42, base_dir=run2_dir)

    assert res1["dq_summary"]["overall_passed"] is True
    assert res1["sql_report"]["all_sql_checks_passed"] is True
    assert res1["sql_report"]["all_reconciled"] is True
    assert res1["bi_row_counts"] == res2["bi_row_counts"]

    # Check exact deterministic equality of BI-ready datasets across runs
    expected_bi_files = [
        "bi_course_overview.csv",
        "bi_survey_comparison.csv",
        "bi_section_survey_comparison.csv",
        "bi_grade_distribution.csv",
        "bi_section_grade_distribution.csv",
        "bi_capacity_overview.csv",
        "bi_section_performance.csv",
        "bi_enrollment_trends.csv",
        "bi_instructor_overview.csv",
    ]
    for fname in expected_bi_files:
        p1 = run1_dir / "data" / "bi_ready" / fname
        p2 = run2_dir / "data" / "bi_ready" / fname
        assert p1.exists(), f"Missing BI output {p1}"
        df1 = pd.read_csv(p1)
        df2 = pd.read_csv(p2)
        pd.testing.assert_frame_equal(df1, df2)

    # Verify intentional synthetic scenarios exist in BI outputs
    trends = pd.read_csv(run1_dir / "data" / "bi_ready" / "bi_enrollment_trends.csv")
    cs204 = trends.loc[trends["course_code"] == "CS204"].sort_values("semester_order")
    assert cs204["valid_enrollment_count"].iloc[0] > cs204["valid_enrollment_count"].iloc[-1] * 2
    assert cs204["is_abnormal_drop_alert"].any()

    survey_comp = pd.read_csv(run1_dir / "data" / "bi_ready" / "bi_survey_comparison.csv")
    ec305_overall = survey_comp.loc[
        (survey_comp["course_code"] == "EC305") & (survey_comp["question_id"] == "OVERALL")
    ]
    assert (ec305_overall["diff_vs_faculty"] < -0.5).all()
    # Chapter 2 highlight check: exactly the latest 2 semesters are marked is_recent_rating_period
    assert set(survey_comp.loc[survey_comp["is_recent_rating_period"], "semester_id"]) == {
        "2024-2025-S1",
        "2024-2025-S2",
    }

    cap = pd.read_csv(run1_dir / "data" / "bi_ready" / "bi_capacity_overview.csv")
    assert cap["is_over_capacity"].any()
    assert (cap["capacity_utilization_pct"] > 100.0).any()

    sec_perf = pd.read_csv(run1_dir / "data" / "bi_ready" / "bi_section_performance.csv")
    assert sec_perf["is_low_response_alert"].any()
    assert "course_avg_class_size" in sec_perf.columns
    assert "section_period_label" in sec_perf.columns

    inst_ov = pd.read_csv(run1_dir / "data" / "bi_ready" / "bi_instructor_overview.csv")
    assert len(inst_ov) == 108  # 18 instructors x 6 semesters

    # Check Data Dictionary & delivery bundle exist
    assert (run1_dir / "docs" / "data_dictionary.xlsx").exists()
    assert (run1_dir / "docs" / "data_quality_report.md").exists()
    assert (run1_dir / "outputs" / "final_delivery" / "university_teaching_bi_workbook.xlsx").exists()
    sqlite_delivery = run1_dir / "outputs" / "final_delivery" / "university_teaching.sqlite"
    assert sqlite_delivery.exists()

    # Verify SQLite delivery contains all 25 tables (7 dim + 3 fact + 6 agg + 9 BI)
    # and all Chapter 2 analytics queries execute cleanly
    import sqlite3
    from src.sql_validator import _parse_named_sql_blocks

    conn = sqlite3.connect(sqlite_delivery)
    try:
        tables = {
            row[0]
            for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
        }
        assert len(tables) == 25
        for fname in expected_bi_files:
            assert fname.removesuffix(".csv") in tables

        ch2_sql_path = Path(__file__).resolve().parent.parent / "sql" / "bi_chapter2_queries.sql"
        blocks = _parse_named_sql_blocks(ch2_sql_path.read_text(encoding="utf-8"), "QUERY")
        assert len(blocks) == 6
        for qname, stmt in blocks.items():
            df_q = pd.read_sql_query(stmt, conn)
            assert not df_q.empty, f"Chapter 2 SQL query '{qname}' returned empty result"
    finally:
        conn.close()

