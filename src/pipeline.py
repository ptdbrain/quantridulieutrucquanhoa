"""End-to-end Data Engineering & ETL Pipeline Orchestrator.

Usage:
    python -m src.pipeline --mode synthetic --seed 42
    python -m src.pipeline --mode existing
"""

from __future__ import annotations

import argparse
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from src.build_warehouse import build_warehouse, load_aggregates_to_sqlite, load_bi_tables_to_sqlite
from src.calculate_kpis import calculate_all_aggregates
from src.clean import clean_all_tables
from src.export import build_bi_ready_datasets, export_final_delivery
from src.extract import extract_raw_data
from src.generate_data import generate_synthetic_raw_data
from src.sql_validator import run_sql_validation_and_reconciliation
from src.transform import transform_to_star_schema
from src.utils import ensure_directories, load_config, setup_logging, write_json
from src.validate import run_data_quality_checks

logger = logging.getLogger("university_etl.pipeline")


def _render_data_quality_markdown(
    extraction_meta: dict[str, Any],
    cleaning_audit: dict[str, Any],
    dq_summary: dict[str, Any],
    sql_report: dict[str, Any],
    bi_tables: dict[str, Any],
    seed: int | None,
) -> str:
    """Render quantitative before/after Data Quality Report markdown from real run results."""
    lines = [
        "# Data Quality Report (Before & After ETL)",
        "",
        "> **Data Classification:** SYNTHETIC DEMO DATA (`seed=" + str(seed) + "`)",
        f"> **Generated At (UTC):** {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}",
        "",
        "## 1. Executive Summary",
        "",
        f"- **Total Raw Records Extracted:** {cleaning_audit['total_raw_rows']:,}",
        f"- **Total Clean Records Retained:** {cleaning_audit['total_clean_rows']:,}",
        f"- **Total Quarantined (Rejected) Records:** {cleaning_audit['total_rejected_rows']:,}",
        f"- **Total Normalized / Derived Fields:** {cleaning_audit['total_normalized_values']:,}",
        f"- **Automated 6-Dimension DQ Checks:** {dq_summary['passed_checks']}/{dq_summary['total_checks']} PASSED (`overall_passed={dq_summary['overall_passed']}`)",
        f"- **SQL Integrity Checks:** {'ALL PASSED (0 violations)' if sql_report['all_sql_checks_passed'] else 'FAILED'}",
        f"- **SQL vs Python KPI Reconciliation:** {'100% RECONCILED' if sql_report['all_reconciled'] else 'MISMATCH DETECTED'}",
        "",
        "## 2. Raw Extraction vs Clean vs Quarantine Reconciliation",
        "",
        "| Entity | Raw Rows | Raw Null Cells | Clean Rows | Quarantined Rows | Normalized Fields | Clean + Quarantined == Raw |",
        "|---|---:|---:|---:|---:|---:|:---:|",
    ]

    for entity, tbl_stat in cleaning_audit["tables"].items():
        raw_nulls = extraction_meta["table_stats"][entity]["total_raw_null_cells"]
        ok_eq = (tbl_stat["clean_rows"] + tbl_stat["rejected_rows"]) == tbl_stat["raw_rows"]
        lines.append(
            f"| `{entity}` | {tbl_stat['raw_rows']:,} | {raw_nulls:,} | "
            f"{tbl_stat['clean_rows']:,} | {tbl_stat['rejected_rows']:,} | "
            f"{tbl_stat['normalized_values']:,} | {'YES' if ok_eq else 'NO'} |"
        )

    lines.extend([
        "",
        "## 3. Quarantine (Rejected Rows) Breakdown by Rule",
        "",
        "| Entity | Rejection Reason | Quarantined Count | Quarantine File |",
        "|---|---|---:|---|",
    ])
    for entity, tbl_stat in cleaning_audit["tables"].items():
        for reason, cnt in sorted(tbl_stat["rejection_breakdown"].items()):
            lines.append(f"| `{entity}` | `{reason}` | {cnt:,} | `data/rejected/rejected_{entity}.csv` |")

    lines.extend([
        "",
        "## 4. Six-Dimension Data Quality Test Suite",
        "",
        "| Dimension | Check Name | Status | Expected | Actual | Failed Count |",
        "|---|---|:---:|---|---|---:|",
    ])
    for chk in dq_summary["checks"]:
        status_str = "PASS" if chk["passed"] else "FAIL"
        lines.append(
            f"| {chk['dimension']} | {chk['check_name']} | {status_str} | "
            f"{chk['expected']} | {chk['actual']} | {chk['failed_count']} |"
        )

    lines.extend([
        "",
        "## 5. SQL Integrity Assertions (`sql/validation_queries.sql`)",
        "",
        "| SQL Check Name | Violation Count | Status |",
        "|---|---:|:---:|",
    ])
    for name, v_cnt in sql_report["sql_integrity_checks"].items():
        lines.append(f"| `{name}` | {v_cnt} | {'PASS' if v_cnt == 0 else 'FAIL'} |")

    lines.extend([
        "",
        "## 6. SQL vs Python KPI Reconciliation (`sql/benchmark_queries.sql`)",
        "",
        "| KPI Query | Rows Compared | Max Absolute Diff | Reconciled |",
        "|---|---:|---:|:---:|",
    ])
    for q_name, rec in sql_report["sql_vs_python_reconciliation"].items():
        lines.append(
            f"| `{q_name}` | {rec['rows_compared']:,} | {rec['max_abs_diff']} | "
            f"{'YES' if rec['matched'] else 'NO'} |"
        )

    lines.extend([
        "",
        "## 7. BI-Ready Output Row Counts",
        "",
        "| BI Dataset | Rows | Columns |",
        "|---|---:|---:|",
    ])
    for b_name, df in bi_tables.items():
        lines.append(f"| `{b_name}.csv` | {len(df):,} | {len(df.columns)} |")

    lines.append("")
    return "\n".join(lines)


def run_pipeline(
    mode: str = "synthetic",
    seed: int | None = None,
    config_path: Path | str | None = None,
    base_dir: Path | None = None,
) -> dict[str, Any]:
    """Execute the complete ETL, Warehouse, KPI, Validation, and Export pipeline."""
    cfg = load_config(config_path)
    dirs = ensure_directories(cfg, base_dir=base_dir)
    used_seed = int(seed if seed is not None else cfg["synthetic_generation"]["seed"])

    logger.info("Starting University Teaching ETL Pipeline (mode=%s, seed=%d)", mode, used_seed)

    # Phase 3: Data Generation (if synthetic mode)
    gen_info: dict[str, Any] = {}
    if mode == "synthetic":
        gen_info = generate_synthetic_raw_data(seed=used_seed, config=cfg, base_dir=base_dir)
    elif mode != "existing":
        raise ValueError(f"Unsupported pipeline mode '{mode}'. Use 'synthetic' or 'existing'.")

    # Phase 4A: Extraction
    extraction = extract_raw_data(config=cfg, base_dir=base_dir)

    # Phase 4B: Cleaning & Quarantine
    cleaning = clean_all_tables(extraction, config=cfg, base_dir=base_dir, save_outputs=True)

    # Phase 4C: Analytical Star Schema Transformation & Warehouse Load
    warehouse = transform_to_star_schema(cleaning, config=cfg)
    sqlite_path = build_warehouse(warehouse, config=cfg, base_dir=base_dir)

    # Phase 5: KPI & Benchmark Aggregation
    aggregates = calculate_all_aggregates(warehouse, config=cfg, base_dir=base_dir, save_outputs=True)
    load_aggregates_to_sqlite(aggregates.tables, sqlite_path)

    # Phase 6: BI-Ready Tables (CSV + load into SQLite warehouse)
    bi_tables = build_bi_ready_datasets(
        warehouse=warehouse,
        aggregates=aggregates,
        config=cfg,
        base_dir=base_dir,
        save_outputs=True,
    )
    load_bi_tables_to_sqlite(bi_tables, sqlite_path)

    # Phase 7: Automated Data Quality & SQL Reconciliation
    dq_report = run_data_quality_checks(cleaning, warehouse, aggregates, config=cfg)
    dq_summary = dq_report.summary_dict()
    sql_report = run_sql_validation_and_reconciliation(
        sqlite_path=sqlite_path,
        aggregates=aggregates,
        bi_tables=bi_tables,
        config=cfg,
        base_dir=base_dir,
    )

    if not dq_report.passed:
        raise RuntimeError(
            f"Data Quality checks failed ({dq_summary['failed_checks']} failures). See report for details."
        )
    if not (sql_report["all_sql_checks_passed"] and sql_report["all_reconciled"]):
        raise RuntimeError("SQL validation or Python-vs-SQL reconciliation failed.")

    # Export final delivery bundle
    delivery_dir = export_final_delivery(
        warehouse=warehouse,
        aggregates=aggregates,
        bi_tables=bi_tables,
        sqlite_path=sqlite_path,
        dq_summary=dq_summary,
        cleaning_audit=cleaning.audit_summary,
        config=cfg,
        base_dir=base_dir,
    )

    # Persist dynamic Data Quality Report (Markdown + JSON)
    dq_md = _render_data_quality_markdown(
        extraction_meta=extraction.metadata,
        cleaning_audit=cleaning.audit_summary,
        dq_summary=dq_summary,
        sql_report=sql_report,
        bi_tables=bi_tables,
        seed=used_seed if mode == "synthetic" else None,
    )
    dq_md_path = dirs["docs"] / "data_quality_report.md"
    dq_md_path.write_text(dq_md, encoding="utf-8")
    (delivery_dir / "data_quality_report.md").write_text(dq_md, encoding="utf-8")
    write_json(
        {"dq_summary": dq_summary, "sql_report": sql_report},
        dirs["final_delivery"] / "quality_and_sql_audit.json",
    )

    logger.info("Pipeline completed successfully! Delivery bundle ready at %s", delivery_dir)
    return {
        "mode": mode,
        "seed": used_seed,
        "generation": gen_info,
        "cleaning_audit": cleaning.audit_summary,
        "dq_summary": dq_summary,
        "sql_report": sql_report,
        "sqlite_path": str(sqlite_path),
        "delivery_dir": str(delivery_dir),
        "bi_row_counts": {k: int(len(v)) for k, v in bi_tables.items()},
    }


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    """Parse CLI arguments for pipeline execution."""
    parser = argparse.ArgumentParser(
        description="Run the University Teaching & Course Evaluation ETL Pipeline."
    )
    parser.add_argument(
        "--mode",
        choices=["synthetic", "existing"],
        default="synthetic",
        help="Run with freshly generated synthetic raw data or existing files in data/raw/.",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="Random seed used when --mode synthetic is active (default: 42).",
    )
    parser.add_argument(
        "--config",
        type=str,
        default=None,
        help="Optional custom path to settings.yaml.",
    )
    return parser.parse_args(argv)


def main() -> None:
    """CLI entry point."""
    setup_logging()
    args = parse_args()
    result = run_pipeline(mode=args.mode, seed=args.seed, config_path=args.config)
    print(
        f"ETL Pipeline PASSED | raw={result['cleaning_audit']['total_raw_rows']} | "
        f"clean={result['cleaning_audit']['total_clean_rows']} | "
        f"rejected={result['cleaning_audit']['total_rejected_rows']} | "
        f"DQ={result['dq_summary']['passed_checks']}/{result['dq_summary']['total_checks']} | "
        f"SQL_reconciled={result['sql_report']['all_reconciled']}"
    )


if __name__ == "__main__":
    main()
