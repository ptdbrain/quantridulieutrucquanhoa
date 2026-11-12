"""Regression checks for the independent public survey preparation path."""

import csv
import tempfile
import unittest
from pathlib import Path

from src.prepare_real_data import QUESTION_CODES, SOURCE_COLUMNS, prepare, question_comparisons, read_source


def make_response(instructor: int, course: int, rating: int) -> dict[str, int]:
    """Construct a tiny response with a known item mean."""
    return {"instr": instructor, "class": course, "nb.repeat": 1, "attendance": 2,
            "difficulty": 3, **{q: rating for q in QUESTION_CODES}}


class TestRealData(unittest.TestCase):
    """Check weighting, source preservation, and rejection of invalid real ratings."""

    def test_sample_benchmark_uses_response_weights(self) -> None:
        rows = [make_response(1, 1, 1), make_response(2, 2, 5), make_response(2, 2, 5)]
        comparisons = question_comparisons(rows)
        self.assertEqual(len(comparisons), 56)
        self.assertAlmostEqual(comparisons[0]["sample_benchmark"], 11 / 3)
        self.assertEqual(comparisons[0]["sample_rating_count"], 3)
        self.assertAlmostEqual(comparisons[0]["diff_vs_sample"], 1 - 11 / 3)

    def test_identical_patterns_retained_and_ratings_reconcile(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            source = root / "input.csv"
            with source.open("w", newline="") as handle:
                writer = csv.DictWriter(handle, fieldnames=SOURCE_COLUMNS)
                writer.writeheader()
                writer.writerows([make_response(1, 1, 4)] * 2)
            report = prepare(source, root / "output", expected_rows=2)
            self.assertEqual(report["source_row_count"], 2)
            self.assertEqual(report["identical_value_extra_rows_retained"], 1)
            with (root / "output/processed/survey_ratings.csv").open(encoding="utf-8-sig") as handle:
                ratings = list(csv.DictReader(handle))
            self.assertEqual(len(ratings), 56)
            self.assertEqual(sum(int(r["rating"]) for r in ratings), report["overall_rating_sum"])
            self.assertEqual(len({(r["response_id"], r["question_code"]) for r in ratings}), 56)
            self.assertEqual(len({r["response_id"] for r in ratings}), 2)

    def test_invalid_rating_rejected_before_exports(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            source = root / "input.csv"
            with source.open("w", newline="") as handle:
                writer = csv.DictWriter(handle, fieldnames=SOURCE_COLUMNS)
                writer.writeheader()
                writer.writerow(make_response(1, 1, 6))
            with self.assertRaisesRegex(ValueError, "Rating outside"):
                prepare(source, root / "output", expected_rows=1)
            self.assertFalse((root / "output").exists())

    def test_incomplete_source_does_not_pass_full_dataset_validation(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            source = Path(temporary) / "input.csv"
            with source.open("w", newline="") as handle:
                writer = csv.DictWriter(handle, fieldnames=SOURCE_COLUMNS)
                writer.writeheader()
                writer.writerow(make_response(1, 1, 4))
            with self.assertRaisesRegex(ValueError, "Expected 5820"):
                read_source(source)


if __name__ == "__main__":
    unittest.main()
