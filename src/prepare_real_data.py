"""Validate public Gazi survey data and export independent, survey-only BI tables.

Uses only the standard library; never changes the synthetic pipeline's directories.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any


DATASET_ID = "uci_262"
PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_ROOT = PROJECT_ROOT / "data" / "real" / "turkiye_student_evaluation"
SOURCE_NAME = "turkiye-student-evaluation_generic.csv"
QUESTION_CODES = [f"Q{i}" for i in range(1, 29)]
SOURCE_COLUMNS = ["instr", "class", "nb.repeat", "attendance", "difficulty", *QUESTION_CODES]
QUESTION_LABELS_VI = [
    "Thông tin nội dung, phương pháp dạy và đánh giá được cung cấp đầu kỳ",
    "Mục tiêu môn học được nêu rõ đầu kỳ",
    "Môn học tương xứng số tín chỉ",
    "Nội dung giảng dạy tuân theo đề cương đã công bố",
    "Thảo luận, bài tập và hoạt động học tập đáp ứng kỳ vọng",
    "Giáo trình và học liệu đầy đủ, cập nhật",
    "Môn học tạo điều kiện thực hành, thí nghiệm và thảo luận",
    "Bài kiểm tra, bài tập, đồ án và thi hỗ trợ việc học",
    "Người học yêu thích và muốn tham gia tích cực vào môn học",
    "Môn học đáp ứng kỳ vọng ban đầu",
    "Môn học hữu ích cho phát triển nghề nghiệp",
    "Môn học mở rộng góc nhìn về cuộc sống và thế giới",
    "Kiến thức của giảng viên phù hợp và cập nhật",
    "Giảng viên chuẩn bị bài trước khi lên lớp",
    "Giảng viên giảng dạy theo kế hoạch đã công bố",
    "Giảng viên tận tâm và trình bày dễ hiểu",
    "Giảng viên đến lớp đúng giờ",
    "Cách diễn đạt của giảng viên mạch lạc, dễ theo dõi",
    "Giảng viên sử dụng hiệu quả thời gian trên lớp",
    "Giảng viên giải thích và sẵn sàng hỗ trợ sinh viên",
    "Giảng viên có thái độ tích cực với sinh viên",
    "Giảng viên cởi mở, tôn trọng ý kiến sinh viên",
    "Giảng viên khuyến khích tham gia học tập",
    "Giảng viên giao bài tập phù hợp và hướng dẫn thực hiện",
    "Giảng viên giải đáp câu hỏi trong và ngoài lớp",
    "Hệ thống kiểm tra, đánh giá đo lường đúng mục tiêu môn học",
    "Giảng viên cung cấp và thảo luận lời giải bài thi",
    "Giảng viên đối xử công bằng và khách quan",
]


def read_source(path: Path, expected_rows: int | None = 5820) -> list[dict[str, int]]:
    """Read and validate values without removing identical response patterns."""
    with path.open(encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        if reader.fieldnames != SOURCE_COLUMNS:
            raise ValueError(f"Unexpected source columns: {reader.fieldnames}")
        rows = []
        for row_number, raw in enumerate(reader, start=2):
            if None in raw:
                raise ValueError(f"Extra fields at CSV row {row_number}")
            try:
                row = {key: int(raw[key]) for key in SOURCE_COLUMNS}
            except (TypeError, ValueError) as exc:
                raise ValueError(f"Missing or noninteger value at CSV row {row_number}") from exc
            if any(not 1 <= row[q] <= 5 for q in QUESTION_CODES):
                raise ValueError(f"Rating outside 1–5 at CSV row {row_number}")
            if row["instr"] not in {1, 2, 3} or not 1 <= row["class"] <= 13:
                raise ValueError(f"Unknown instructor/course code at CSV row {row_number}")
            if row["nb.repeat"] < 0 or not 0 <= row["attendance"] <= 4:
                raise ValueError(f"Invalid repeat/attendance at CSV row {row_number}")
            if not 1 <= row["difficulty"] <= 5:
                raise ValueError(f"Invalid difficulty at CSV row {row_number}")
            rows.append(row)
    if not rows or (expected_rows is not None and len(rows) != expected_rows):
        raise ValueError(f"Expected {expected_rows} nonempty responses, found {len(rows)}")
    return rows


def write_csv(path: Path, columns: list[str], rows: Any) -> None:
    """Write a UTF-8 CSV suitable for Power BI, Tableau, and Excel imports."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=columns)
        writer.writeheader()
        writer.writerows(rows)


def question_comparisons(rows: list[dict[str, int]]) -> list[dict[str, Any]]:
    """Compute item means and a response-weighted benchmark of this sample only."""
    groups: dict[tuple[int, int], list[dict[str, int]]] = defaultdict(list)
    for row in rows:
        groups[(row["instr"], row["class"])].append(row)
    sample_sums = {q: sum(row[q] for row in rows) for q in QUESTION_CODES}
    result = []
    for (instructor, course), responses in sorted(groups.items()):
        for order, q in enumerate(QUESTION_CODES, start=1):
            rating_sum = sum(row[q] for row in responses)
            mean = rating_sum / len(responses)
            benchmark = sample_sums[q] / len(rows)
            result.append({
                "dataset_id": DATASET_ID,
                "instructor_id": instructor,
                "course_id": course,
                "question_code": q,
                "question_order": order,
                "response_count": len(responses),
                "rating_sum": rating_sum,
                "avg_rating": mean,
                "sample_rating_sum": sample_sums[q],
                "sample_rating_count": len(rows),
                "sample_benchmark": benchmark,
                "diff_vs_sample": mean - benchmark,
            })
    return result


def prepare(source: Path, output_root: Path, expected_rows: int | None = 5820) -> dict[str, Any]:
    """Export complete responses, long ratings, question metadata, and BI aggregates."""
    rows = read_source(source, expected_rows)
    processed = output_root / "processed"
    bi_ready = output_root / "bi_ready"
    response_columns = [
        "dataset_id", "response_id", "source_row_number", "instructor_id", "course_id",
        "repeat_code", "attendance_code", "difficulty", *[q.lower() for q in QUESTION_CODES],
    ]
    responses = []
    for index, row in enumerate(rows, start=1):
        responses.append({
            "dataset_id": DATASET_ID,
            "response_id": f"UCI262_R{index:06d}",
            "source_row_number": index + 1,
            "instructor_id": row["instr"], "course_id": row["class"],
            "repeat_code": row["nb.repeat"], "attendance_code": row["attendance"],
            "difficulty": row["difficulty"],
            **{q.lower(): row[q] for q in QUESTION_CODES},
        })
    write_csv(processed / "survey_responses.csv", response_columns, responses)
    write_csv(processed / "survey_ratings.csv", [
        "dataset_id", "response_id", "instructor_id", "course_id", "question_code", "rating",
    ], ({
        "dataset_id": DATASET_ID, "response_id": response["response_id"],
        "instructor_id": response["instructor_id"], "course_id": response["course_id"],
        "question_code": q, "rating": response[q.lower()],
    } for response in responses for q in QUESTION_CODES))
    write_csv(processed / "survey_questions.csv", [
        "dataset_id", "question_code", "question_order", "question_label_vi", "scale_min", "scale_max",
    ], ({
        "dataset_id": DATASET_ID, "question_code": q, "question_order": order,
        "question_label_vi": QUESTION_LABELS_VI[order - 1], "scale_min": 1, "scale_max": 5,
    } for order, q in enumerate(QUESTION_CODES, start=1)))
    comparisons = question_comparisons(rows)
    write_csv(bi_ready / "bi_course_question_comparison.csv", list(comparisons[0]), comparisons)
    overview = []
    for instructor, course in sorted({(r["instr"], r["class"]) for r in rows}):
        group = [r for r in rows if (r["instr"], r["class"]) == (instructor, course)]
        rating_sum = sum(r[q] for r in group for q in QUESTION_CODES)
        rating_count = len(group) * len(QUESTION_CODES)
        overview.append({
            "dataset_id": DATASET_ID, "instructor_id": instructor, "course_id": course,
            "response_count": len(group), "rating_sum": rating_sum,
            "rating_count": rating_count, "avg_rating_all_items": rating_sum / rating_count,
            "avg_difficulty": sum(r["difficulty"] for r in group) / len(group),
        })
    write_csv(bi_ready / "bi_course_overview.csv", list(overview[0]), overview)
    patterns = Counter(tuple(row[c] for c in SOURCE_COLUMNS) for row in rows)
    report = {
        "dataset_id": DATASET_ID,
        "source_file_sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
        "source_row_count": len(rows), "source_column_count": len(SOURCE_COLUMNS),
        "instructor_count": len({r["instr"] for r in rows}),
        "course_count": len({r["class"] for r in rows}),
        "observed_instructor_course_pairs": len(overview),
        "rating_count": len(rows) * len(QUESTION_CODES),
        "missing_cells": 0, "out_of_range_ratings": 0,
        "identical_value_extra_rows_retained": sum(n - 1 for n in patterns.values()),
        "overall_rating_sum": sum(r[q] for r in rows for q in QUESTION_CODES),
        "response_id_is_generated_row_key_not_student_id": True,
        "unsupported_kpis": ["enrollment", "response_rate", "completion_rate", "grade_distribution",
                             "room_capacity_utilization", "semester_trend", "faculty_benchmark",
                             "institution_benchmark", "unique_student_count", "class_section_count"],
    }
    report_path = output_root / "quality_report.json"
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return report


def main() -> None:
    """Prepare the collected public survey without third-party packages or network access."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-file", type=Path, default=DEFAULT_ROOT / "raw" / SOURCE_NAME)
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_ROOT)
    args = parser.parse_args()
    report = prepare(args.source_file, args.output_dir)
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
