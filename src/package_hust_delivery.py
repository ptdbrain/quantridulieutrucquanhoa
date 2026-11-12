"""Package the three-member HUST deliverables, blank request templates and audits."""

from __future__ import annotations

import ast
import csv
import hashlib
import json
import shutil
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZIP_DEFLATED, ZipFile

from pptx import Presentation

from src.build_hust_delivery import DELIVERY, ROOT, SITE


def make_templates() -> None:
    """Export headers only; do not invent any institutional or student observations."""
    directory = DELIVERY / "data_request_templates"
    directory.mkdir(exist_ok=True)
    tree = ast.parse((ROOT / "src/extract.py").read_text())
    schemas = next(ast.literal_eval(node.value) for node in tree.body
                   if isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name)
                   and node.target.id == "EXPECTED_RAW_SCHEMAS")
    for table, columns in schemas.items():
        with (directory / f"{table}.csv").open("w", encoding="utf-8-sig", newline="") as handle:
            csv.writer(handle).writerow(columns)
    with (directory / "aggregate_survey_alternative.csv").open("w", encoding="utf-8-sig", newline="") as handle:
        csv.writer(handle).writerow(["source_id", "institution_id", "faculty_id", "course_id", "section_id",
                                    "instructor_id", "semester_id", "question_id", "question_version",
                                    "scale_min", "scale_max", "rating_sum", "valid_rating_count",
                                    "valid_response_count", "survey_eligible_count"])
    shutil.copy2(ROOT / "docs/hust_delivery/hust_data_request.md", directory / "request_letter_draft.md")
    (directory / "README.md").write_text(
        "# Mẫu đề nghị dữ liệu HUST\n\n"
        "Các CSV chỉ có header, không có dữ liệu mẫu. Mười bảng mô tả cấu trúc pipeline chi tiết; "
        "nhà trường có thể xuất theo cấu trúc sẵn có để nhóm ánh xạ sau. "
        "`aggregate_survey_alternative.csv` dành cho trường hợp chỉ nhận tổng theo lớp–câu hỏi.\n\n"
        "Không yêu cầu họ tên hoặc thông tin liên hệ sinh viên. Mã thay thế phải ổn định nếu cần nối bảng; "
        "khảo sát hoàn toàn ẩn danh thì không giả tạo khóa nối. Trước khi dùng pipeline chi tiết, "
        "cần xác minh thang đo thật, đồng giảng, học kỳ hè, mẫu số và các trạng thái.\n\n"
        "Thư đề nghị là bản nháp, chưa gửi. Điền phạm vi và thông tin nhóm trước khi gửi qua đầu mối của trường.\n",
        encoding="utf-8")
    archive = SITE / "dist/downloads/hust_data_request_templates.zip"
    with ZipFile(archive, "w", ZIP_DEFLATED) as output:
        for path in sorted(directory.iterdir()):
            output.write(path, "hust_data_request_templates/" + path.name)


def validate_artifacts() -> dict:
    """Check saved office files, SQL reconciliation, static links and source classifications."""
    checks = []

    def check(condition, message):
        if not condition:
            raise ValueError(message)
        checks.append(message)

    data = json.loads((DELIVERY / "dashboard_data.json").read_text())
    check(len(data["hust"]["metrics"]) == 22, "22 verified HUST metrics exported")
    check(len(data["hust"]["legacy"]) == 5 and len(data["hust"]["graduates"]) == 38,
          "Existing HUST source tables retained: 5 metrics and 38 distribution rows")
    with sqlite3.connect(DELIVERY / "hust_public_data.sqlite") as connection:
        check(connection.execute("PRAGMA integrity_check").fetchone()[0] == "ok", "SQLite integrity check")
        counts = connection.execute("SELECT SUM(timetable_count),SUM(survey_count) FROM uit_participation_by_unit").fetchone()
        check(counts == (31250, 26689), "SQLite UIT denominators and numerators reconcile")
        means = connection.execute("SELECT COUNT(*),MIN(value_relation),MAX(value_relation) FROM hust_verified_metrics").fetchone()
        check(means == (22, "eq", "gt"), "SQLite preserves exact and strict-bound metrics")
        diff = connection.execute("SELECT MAX(ABS(reported_satisfaction_index_pct-institution_benchmark_index_pct-diff_vs_institution_pp)) FROM haui_unit_comparison").fetchone()[0]
        check(diff < 1e-9, "SQLite HaUI 407 benchmark differences reconcile")
    with ZipFile(DELIVERY / "hust_public_data.xlsx") as archive:
        check(archive.testzip() is None, "Excel ZIP integrity")
        for path in archive.namelist():
            ET.fromstring(archive.read(path))
        check(len([name for name in archive.namelist() if name.startswith("xl/worksheets/sheet")]) == 10,
              "Excel contains ten public-source sheets, no synthetic student tables")
    pptx = DELIVERY / "slides/hust_teaching_insights.pptx"
    presentation = Presentation(pptx)
    check(len(presentation.slides) == 12, "PowerPoint contains 12 slides")
    check(all("THÀNH VIÊN" in slide.notes_slide.notes_text_frame.text for slide in presentation.slides),
          "All PowerPoint slides contain assigned speaker notes")
    check(any("MÔ PHỎNG" in shape.text for shape in presentation.slides[9].shapes if shape.has_text_frame),
          "Synthetic slide carries a visible classification")
    audit = json.loads((DELIVERY / "slides/presentation_audit.json").read_text())
    check(not audit["layout_overflows"], "Slide layout text fits designated bounds")
    check((DELIVERY / "slides/hust_teaching_insights.pdf").read_bytes().startswith(b"%PDF"), "PDF export signature")
    dist = SITE / "dist"
    for name in ["index.html", "styles.css", "data.js", "analytics.js", "app.js", "presentation.html",
                 "presentation.css", "presentation.js", "slides.js"]:
        check((dist / name).is_file(), "Static asset present: " + name)
    for name in ["hust_public_data.xlsx", "hust_public_data.sqlite", "hust_teaching_insights.pptx",
                 "hust_teaching_insights.pdf", "hust_data_request_templates.zip"]:
        check((dist / "downloads" / name).is_file(), "Download target exists: " + name)
    for path in (DELIVERY / "data_request_templates").glob("*.csv"):
        with path.open(encoding="utf-8-sig", newline="") as handle:
            check(len(list(csv.reader(handle))) == 1, "Blank request template contains headers only: " + path.name)
    return {"status": "passed", "checks": checks,
            "verification_limitations": ["Browser startup failed due to environment socket permissions; interactive layout not verified.",
                                         "Official PDF text was read; original PDF bytes and visual page verification remain unavailable."]}


def main() -> None:
    """Assemble the final delivery and a portable ZIP without exposing credentials."""
    docs = DELIVERY / "docs"; docs.mkdir(exist_ok=True)
    for path in (ROOT / "docs/hust_delivery").glob("*.md"):
        shutil.copy2(path, docs / path.name)
    evidence = DELIVERY / "source_evidence/hust_extension"
    evidence.mkdir(parents=True, exist_ok=True)
    for path in (ROOT / "data/real/vietnam/hust/research_extension").iterdir():
        if path.is_file():
            shutil.copy2(path, evidence / path.name)
    make_templates()
    report = validate_artifacts()
    (DELIVERY / "artifact_validation.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    shutil.copytree(SITE / "dist", DELIVERY / "dashboard", dirs_exist_ok=True)
    reproduction = DELIVERY / "reproducibility/university-teaching-data"
    for relative in ["src/__init__.py", "src/extract.py", "src/build_hust_delivery.py",
                     "src/build_hust_presentation.py", "src/package_hust_delivery.py",
                     "requirements-hust.txt", "data/real/source_catalog.json"]:
        target = reproduction / relative; target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / relative, target)
    for relative in ["hust-dashboard/site", "hust-dashboard/scripts", "hust-dashboard/tests",
                     "docs/hust_delivery", "data/real/vietnam"]:
        shutil.copytree(ROOT / relative, reproduction / relative, dirs_exist_ok=True)
    for name in ["bi_section_performance", "bi_section_survey_comparison", "bi_section_grade_distribution"]:
        target = reproduction / "data/bi_ready" / (name + ".csv")
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / "data/bi_ready" / (name + ".csv"), target)
    (DELIVERY / "reproducibility/README.md").write_text(
        "# Mã và đầu vào để tái tạo bộ HUST\n\n"
        "Đây là tập con phục vụ ba lệnh build HUST, không phải bản sao toàn bộ repository. "
        "Vào `university-teaching-data`, cài `requirements-hust.txt`, chuẩn bị Node 22, "
        "ImageMagick và font hỗ trợ tiếng Việt; chạy bốn lệnh trong README bộ bàn giao. "
        "Thư mục `data/bi_ready` trong bản tái tạo là dữ liệu mô phỏng seed 42, dùng riêng "
        "cho góc nhìn kiểm chứng. Không có credentials, `.git` hay phiên đăng nhập Sites.\n",
        encoding="utf-8")
    (DELIVERY / "README.md").write_text(
        "# HUST Teaching Insights · Bộ bàn giao ba thành viên\n\n"
        "## Mở ngay\n\n"
        "- Dashboard: `dashboard/index.html` (mở bằng Chrome/Edge; không cần CDN).\n"
        "- Trình chiếu web: `dashboard/presentation.html`.\n"
        "- PowerPoint: `slides/hust_teaching_insights.pptx`; PDF: `slides/hust_teaching_insights.pdf`.\n"
        "- Kịch bản: `docs/speaking_notes_three_members.md`; Q&A: `docs/qa_answers.md`.\n"
        "- Dữ liệu thực: `data/*.csv`, `hust_public_data.xlsx`, `hust_public_data.sqlite`.\n\n"
        "## Phần công việc đã bàn giao\n\n"
        "| Thành viên | Sản phẩm |\n|---|---|\n"
        "| 1 · Dữ liệu | 22 chỉ tiêu HUST mới; 5 chỉ tiêu và 38 dòng khảo sát cũ; bảng tham chiếu, từ điển, SQLite/Excel, hồ sơ nguồn và kiểm tra |\n"
        "| 2 · BI | 6 góc nhìn dashboard, bộ lọc, xuất CSV, nguồn, design system và demo đủ biểu đồ theo đề bài |\n"
        "| 3 · BA & trình bày | Bài toán, phát hiện đúng phạm vi, 12 slide editable, PDF/web deck, script ba người, Q&A, lộ trình và thư xin dữ liệu nháp |\n\n"
        "## Phạm vi\n\n"
        "HUST là mặc định. HaUI và UIT là hai nghiên cứu tham chiếu độc lập. "
        "Góc nhìn mô phỏng seed 42 ghi nhãn riêng, không phải HUST. "
        "Ngưỡng chuẩn công bố không phải trung bình khoa; tốt nghiệp chương trình khác hoàn thành môn; "
        "số có dấu > là cận dưới. Dữ liệu HUST chi tiết môn–lớp–giảng viên–học kỳ, điểm học tập và sức chứa vẫn cần bổ sung.\n\n"
        "## Kiểm tra\n\n"
        "Xem `render_qa.json`, `artifact_validation.json`, `data_audit.json` và `slides/presentation_audit.json`. "
        "Chrome không khởi động do môi trường từ chối socket; `browser_qa.json` ghi lỗi, "
        "nên chưa tuyên bố đã kiểm thử bố cục hoặc click trong trình duyệt. Các biểu đồ slide là SVG xuất "
        "từ dashboard và chỉnh nhãn cho slide, không phải ảnh chụp trình duyệt. Chưa tải byte PDF gốc hoặc kiểm tra trực quan trang nguồn.\n\n"
        "## Tái tạo trong repository\n\n"
        "```bash\npython -m src.build_hust_delivery\nnode hust-dashboard/scripts/render-check.mjs\n"
        "python -m src.build_hust_presentation\npython -m src.package_hust_delivery\n```\n\n"
        "Python 3.11+, python-pptx, Pillow, ImageMagick và Node 22. Các lệnh không chạy lại pipeline mô phỏng. "
        "Bản dữ liệu/đầu ra mô phỏng ban đầu được giữ riêng.\n",
        encoding="utf-8")
    manifest = {"generated_at_utc": datetime.now(timezone.utc).isoformat(),
                "classification": "HUST public aggregates; independent comparison datasets; clearly labelled synthetic method demo",
                "files": []}
    for path in sorted(DELIVERY.rglob("*")):
        if path.is_file() and path.name != "delivery_manifest.json":
            manifest["files"].append({"path": str(path.relative_to(DELIVERY)), "bytes": path.stat().st_size,
                                      "sha256": hashlib.sha256(path.read_bytes()).hexdigest()})
    (DELIVERY / "delivery_manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    archive = ROOT / "outputs/hust_teaching_insights_complete.zip"
    with ZipFile(archive, "w", ZIP_DEFLATED) as output:
        for path in sorted(DELIVERY.rglob("*")):
            if path.is_file():
                output.write(path, "hust_delivery/" + str(path.relative_to(DELIVERY)))
    with ZipFile(archive) as output:
        if output.testzip() is not None:
            raise ValueError("Delivery ZIP failed integrity check")
    print(f"PASS: {len(report['checks'])} artifact checks. Packaged {len(manifest['files'])} files: {archive}")


if __name__ == "__main__":
    main()
