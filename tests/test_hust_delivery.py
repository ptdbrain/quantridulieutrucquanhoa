"""Check actual public-data semantics and standalone office export integrity."""

import json
import tempfile
import unittest
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from src.build_hust_delivery import build_data, read_csv, write_xlsx


class TestHustDelivery(unittest.TestCase):
    """Protect bounds, thresholds, source grain and generated workbook structure."""

    def test_source_codes_and_missing_values_preserved(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "input.csv"
            path.write_text("course_id,value,threshold_value,period\n001,3.4,,2023\n", encoding="utf-8")
            row = read_csv(path)[0]
            self.assertEqual(row["course_id"], "001")
            self.assertEqual(row["period"], "2023")
            self.assertEqual(row["value"], 3.4)
            self.assertIsNone(row["threshold_value"])

    def test_hust_bounds_and_thresholds_not_relabelled_as_benchmarks(self):
        data, _ = build_data()
        metrics = data["hust"]["metrics"]
        self.assertEqual(len(metrics), 22)
        self.assertEqual(len({r["metric_id"] for r in metrics}), 22)
        bounds = {r["metric_id"] for r in metrics if r["value_relation"] == "gt"}
        self.assertEqual(bounds, {"blended_learning_participation_count", "employment_or_further_study_within_3_months_pct"})
        standards = [r for r in metrics if r["threshold_value"] is not None]
        self.assertEqual(len(standards), 9)
        for row in standards:
            self.assertEqual(row["threshold_type"], "published_standard_threshold")
            self.assertEqual(row["period"], "2023")
            self.assertTrue(row["value"] >= row["threshold_value"] if row["comparison_operator"] == ">=" else row["value"] <= row["threshold_value"])

    def test_real_workbook_has_no_synthetic_student_tables(self):
        data, tables = build_data()
        self.assertEqual(sum(r["timetable_count"] for r in tables["uit_participation_by_unit"]), 31250)
        self.assertEqual(sum(r["survey_count"] for r in tables["uit_participation_by_unit"]), 26689)
        self.assertNotIn("sections", tables)
        self.assertNotIn("fact_enrollment", tables)
        self.assertEqual(len(data["demo"]["sections"]), 267)
        source_ids = {r["source_id"] for r in tables["source_catalog"]}
        self.assertTrue(all(r["source_id"] in source_ids for r in tables["hust_verified_metrics"]))

    def test_xlsx_xml_and_inline_text_are_well_formed(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "test.xlsx"
            write_xlsx(path, {"Example": [{"name": "Tiếng Việt & dấu <", "number": 3.4, "missing": None}]})
            with ZipFile(path) as archive:
                self.assertIsNone(archive.testzip())
                for name in archive.namelist():
                    ET.fromstring(archive.read(name))
                sheet = archive.read("xl/worksheets/sheet1.xml").decode()
                self.assertIn("Tiếng Việt &amp; dấu &lt;", sheet)
                self.assertIn('<v>3.4</v>', sheet)


if __name__ == "__main__":
    unittest.main()
