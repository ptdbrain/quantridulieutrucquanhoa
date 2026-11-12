"""Audit the collected Vietnamese public aggregates using the standard library."""

from __future__ import annotations

import csv
import hashlib
import json
from collections import defaultdict
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1] / "data" / "real" / "vietnam"


def read_csv(relative_path: str) -> list[dict[str, str]]:
    """Read one collected CSV without coercing identifiers or missing metadata."""
    with (ROOT / relative_path).open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def validate_collection() -> dict:
    """Reconcile PDF numeric captures, group counts, rates, and derived comparisons."""
    checks = []

    def check(condition: bool, message: str) -> None:
        if not condition:
            raise ValueError(message)
        checks.append(message)

    catalog = json.loads((ROOT / "source_catalog.json").read_text())
    source_ids = {s["id"] for s in catalog["sources"]}
    check(len(source_ids) == len(catalog["sources"]) == 23, "23 distinct Vietnam source records")

    school = read_csv("haui/processed/haui_2023_institution_metrics.csv")
    unit = read_csv("haui/processed/haui_2021_2023_unit_metrics.csv")
    comparison = read_csv("haui/bi_ready/bi_haui_2023_unit_comparison.csv")
    capture = json.loads((ROOT / "haui/source_numeric_tables.json").read_text())
    check(len(school) == 44 and sum(r["row_type"] == "question" for r in school) == 37,
          "HaUI: 37 items, 6 domains, 1 overall indicator")
    check(len(unit) == 1408 and len({r["unit_id"] for r in unit}) == 11,
          "HaUI: 1,408 unit/year indicators across 11 units")
    check(len({(r["unit_id"], r["survey_year"], r["indicator_id"]) for r in unit}) == len(unit),
          "HaUI: unique unit/year/indicator keys")
    for row, original in zip(school, capture["school"], strict=True):
        values = [float(row[k]) for k in ("reported_mean_rating", "reported_satisfaction_index_pct",
                                         "reported_top2box_pct")]
        if values != original["values"]:
            raise ValueError("HaUI institution values differ from numeric capture")
    unit_lookup = {(r["unit_id"], int(r["survey_year"]), r["indicator_id"]): r for r in unit}
    for block_index, block in enumerate(capture["faculty_blocks"]):
        unit_columns = capture["unit_column_order"][:5] if block_index == 0 else capture["unit_column_order"][5:]
        for indicator, original in zip(school, block, strict=True):
            position = 0
            for unit_id, _ in unit_columns:
                years = (2022, 2023) if unit_id == "OTO_DTLX" else (2021, 2022, 2023)
                for year in years:
                    value = float(unit_lookup[(unit_id, year, indicator["indicator_id"])]["reported_satisfaction_index_pct"])
                    if value != original["values"][position]:
                        raise ValueError("HaUI unit/year values differ from numeric capture")
                    position += 1
            if position != len(original["values"]):
                raise ValueError("HaUI faculty column count mismatch")
    checks.append("HaUI: all 1,408 unit values and 132 institution values match PDF numeric captures")
    school_lookup = {r["indicator_id"]: r for r in school}
    check(len(comparison) == 407, "HaUI: 407 same-year item comparisons")
    for row in comparison:
        parent = float(school_lookup[row["indicator_id"]]["reported_satisfaction_index_pct"])
        if (float(row["institution_benchmark_index_pct"]) != parent
                or abs(float(row["reported_satisfaction_index_pct"]) - parent
                       - float(row["diff_vs_institution_pp"])) > 1e-9
                or row["survey_year"] != "2023" or row["row_type"] != "question"):
            raise ValueError("HaUI benchmark or difference mismatch")
    checks.append("HaUI: benchmark joins and percentage-point differences reconcile")

    units = read_csv("uit/processed/uit_2017_2018_s1_participation_by_unit.csv")
    types = read_csv("uit/processed/uit_2017_2018_s1_participation_by_type.csv")
    headcount = read_csv("uit/processed/uit_2017_2018_s1_student_participation.csv")
    check(len(units) == 9 and len(types) == 3 and len(headcount) == 1, "UIT: 9 units, 3 course types, 1 headcount record")
    for group in (units, types):
        check(sum(int(r["timetable_count"]) for r in group) == 31250
              and sum(int(r["survey_count"]) for r in group) == 26689,
              "UIT: registration/survey totals reconcile at one independent grouping")
        for row in group:
            denominator, numerator = int(row["timetable_count"]), int(row["survey_count"])
            rate = numerator / denominator * 100
            if (not 0 <= numerator <= denominator
                    or abs(rate - float(row["calculated_response_rate_pct"])) > 1e-9
                    or abs(rate - float(row["reported_response_rate_pct"])) > 0.1):
                raise ValueError("UIT invalid count or response rate")
    check(int(headcount[0]["target_student_count"]) == 4266
          and int(headcount[0]["participating_student_count"]) == 3645,
          "UIT: 3,645 / 4,266 students kept separate from course survey opportunities")

    hust = read_csv("hust/processed/hust_2017_graduate_distributions.csv")
    hust_recent = read_csv("hust/processed/hust_2020_2024_public_metrics.csv")
    hlu = read_csv("hlu/processed/hlu_2025_library_distributions.csv")
    hcmus = read_csv("hcmus/processed/hcmus_2023_support_satisfaction.csv")
    check(len(hust) == 38 and len(hust_recent) == 5 and len(hlu) == 20 and len(hcmus) == 9,
          "HUST / HLU / HCMUS expected extracted row counts")
    for records, key, denominator_column in ((hust, "group_id", "group_total_count"),
                                              (hlu, "indicator_id", "item_total_count")):
        groups = defaultdict(list)
        for row in records:
            groups[row[key]].append(row)
        for group in groups.values():
            total = sum(int(row["reported_count"]) for row in group)
            if any(int(row[denominator_column]) != total for row in group):
                raise ValueError("Distribution denominator does not match item/category counts")
            if abs(sum(float(row["calculated_share_pct"]) for row in group) - 100) > 1e-9:
                raise ValueError("Recalculated distribution does not total 100 percent")
    checks.append("HUST / HLU category counts and independently calculated shares reconcile")
    check(all(not r["scale_max"] and not r["sample_size"] for r in hcmus),
          "HCMUS: unpublished scale bounds and sample sizes stay missing")

    all_tables = [school, unit, comparison, units, types, headcount, hust, hust_recent, hlu, hcmus]
    check(all(row["source_id"] in source_ids for table in all_tables for row in table),
          "Every collected and derived row has a cataloged source")
    inventory = []
    for path in sorted(ROOT.rglob("*.csv")):
        with path.open(encoding="utf-8-sig", newline="") as handle:
            count = sum(1 for _ in csv.DictReader(handle))
        inventory.append({"path": str(path.relative_to(ROOT)), "rows": count,
                          "sha256": hashlib.sha256(path.read_bytes()).hexdigest()})
    return {"status": "passed", "checks": checks, "vietnam_source_count": 23,
            "institutions_with_collected_tables": ["HUST", "HAUI", "UIT", "HCMUS", "HLU"],
            "collected_aggregate_rows": sum(map(len, all_tables)) - len(comparison),
            "derived_comparison_rows": len(comparison), "files": inventory,
            "limitations": ["PDF screenshots were unavailable; validation uses extracted text and numeric captures.",
                            "Original PDF bytes were not downloaded because shell DNS was unavailable.",
                            "No claim that published report percentages are free of source errors."]}


if __name__ == "__main__":
    report = validate_collection()
    (ROOT / "collection_validation.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"PASS: {len(report['checks'])} checks; "
          f"{report['collected_aggregate_rows']} collected aggregate rows; "
          f"{report['derived_comparison_rows']} derived comparison rows.")
