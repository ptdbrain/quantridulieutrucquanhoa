"""Warehouse builder: Persist Star Schema CSVs and load SQLite relational warehouse."""

from __future__ import annotations

import logging
import sqlite3
from pathlib import Path
from typing import Any

import pandas as pd

from src.transform import WarehouseTables
from src.utils import ensure_directories, get_project_root, load_config, resolve_project_path

logger = logging.getLogger("university_etl.build_warehouse")


DIMENSION_LOAD_ORDER = [
    "dim_faculty",
    "dim_instructor",
    "dim_course",
    "dim_semester",
    "dim_student",
    "dim_survey_question",
    "dim_section",
]

FACT_LOAD_ORDER = [
    "fact_enrollment",
    "fact_survey_response",
    "fact_survey_rating",
]


def _prepare_df_for_sqlite(df: pd.DataFrame) -> pd.DataFrame:
    """Convert pandas boolean columns to 0/1 ints cleanly for SQLite CHECK constraints."""
    out = df.copy()
    for col in out.columns:
        if pd.api.types.is_bool_dtype(out[col]):
            out[col] = out[col].astype(int)
    return out


def build_warehouse(
    warehouse: WarehouseTables,
    config: dict[str, Any] | None = None,
    base_dir: Path | None = None,
) -> Path:
    """Save Star Schema CSVs to `data/warehouse/` and load SQLite database with FK checks."""
    cfg = config if config is not None else load_config()
    dirs = ensure_directories(cfg, base_dir=base_dir)
    wh_dir = dirs["warehouse"]
    sqlite_path = dirs["sqlite_file"]
    ddl_path = resolve_project_path(f"{cfg['paths']['sql']}/create_tables.sql", base_dir=base_dir)
    if not ddl_path.exists():
        ddl_path = get_project_root() / cfg["paths"]["sql"] / "create_tables.sql"

    # 1. Export Star Schema CSVs
    for tbl_name, df in warehouse.all_tables().items():
        csv_path = wh_dir / f"{tbl_name}.csv"
        df.to_csv(csv_path, index=False, encoding="utf-8-sig")
        logger.info("Exported warehouse CSV %-22s -> %s (%d rows)", tbl_name, csv_path.name, len(df))

    # 2. Rebuild SQLite Warehouse with strict Foreign Keys
    if not ddl_path.exists():
        raise FileNotFoundError(f"DDL file not found: {ddl_path}")

    if sqlite_path.exists():
        sqlite_path.unlink()

    ddl_sql = ddl_path.read_text(encoding="utf-8")
    conn = sqlite3.connect(sqlite_path)
    try:
        conn.executescript(ddl_sql)
        conn.execute("PRAGMA foreign_keys = ON;")

        for dim_name in DIMENSION_LOAD_ORDER:
            df = _prepare_df_for_sqlite(warehouse.dimensions[dim_name])
            df.to_sql(dim_name, conn, if_exists="append", index=False)
            logger.info("Loaded SQLite table %-22s (%d rows)", dim_name, len(df))

        for fact_name in FACT_LOAD_ORDER:
            df = _prepare_df_for_sqlite(warehouse.facts[fact_name])
            df.to_sql(fact_name, conn, if_exists="append", index=False)
            logger.info("Loaded SQLite table %-22s (%d rows)", fact_name, len(df))

        conn.commit()
    finally:
        conn.close()

    logger.info("SQLite warehouse successfully built at %s", sqlite_path)
    return sqlite_path


def load_aggregates_to_sqlite(
    aggregates: dict[str, pd.DataFrame],
    sqlite_path: Path,
) -> None:
    """Write aggregate KPI tables into the SQLite database for BI & SQL exploration."""
    conn = sqlite3.connect(sqlite_path)
    try:
        for agg_name, df in aggregates.items():
            prep = _prepare_df_for_sqlite(df)
            prep.to_sql(agg_name, conn, if_exists="replace", index=False)
            logger.info("Loaded SQLite aggregate %-24s (%d rows)", agg_name, len(prep))
        conn.commit()
    finally:
        conn.close()


def load_bi_tables_to_sqlite(
    bi_tables: dict[str, pd.DataFrame],
    sqlite_path: Path,
) -> None:
    """Write BI-ready flat/summary tables into SQLite so all 25 warehouse/BI tables are queryable."""
    conn = sqlite3.connect(sqlite_path)
    try:
        for bi_name, df in bi_tables.items():
            prep = _prepare_df_for_sqlite(df)
            prep.to_sql(bi_name, conn, if_exists="replace", index=False)
            logger.info("Loaded SQLite BI table  %-24s (%d rows)", bi_name, len(prep))
        conn.commit()
    finally:
        conn.close()
