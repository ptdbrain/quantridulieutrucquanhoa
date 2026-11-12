"""Build a separate HUST-first public-data dashboard and auditable delivery bundle.

Does not overwrite the synthetic pipeline or pretend aggregates are student records.
"""

from __future__ import annotations

import csv
import hashlib
import json
import shutil
import sqlite3
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "hust-dashboard"
DELIVERY = ROOT / "outputs" / "hust_delivery"
VN = ROOT / "data" / "real" / "vietnam"


def read_csv(path: Path) -> list[dict]:
    """Preserve identifiers and parse only unambiguous scalar numbers."""
    with path.open(encoding="utf-8-sig", newline="") as handle:
        result = []
        for row in csv.DictReader(handle):
            parsed = {}
            for key, value in row.items():
                if value == "":
                    parsed[key] = None
                elif key.endswith(("_id", "_code")) or key in {"period", "academic_year"}:
                    parsed[key] = value
                elif value in ("True", "False"):
                    parsed[key] = value == "True"
                else:
                    try:
                        parsed[key] = float(value) if "." in value else int(value)
                    except ValueError:
                        parsed[key] = value
            result.append(parsed)
        return result


def save_csv(path: Path, rows: list[dict]) -> None:
    """Export one table with explicit headers and UTF-8 BOM for Excel."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def write_xlsx(path: Path, tables: dict[str, list[dict]]) -> None:
    """Create an editable, dependency-free XLSX with frozen, filterable data sheets."""
    spreadsheet_ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
    rel_ns = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    ET.register_namespace("", spreadsheet_ns)

    def tag(name: str) -> str:
        return f"{{{spreadsheet_ns}}}{name}"

    def letter(index: int) -> str:
        result = ""
        while index:
            index, remainder = divmod(index - 1, 26)
            result = chr(65 + remainder) + result
        return result

    workbook = ET.Element(tag("workbook"), {"xmlns:r": rel_ns})
    sheets = ET.SubElement(workbook, tag("sheets"))
    entries = {}
    for sheet_number, (name, rows) in enumerate(tables.items(), start=1):
        if not rows:
            continue
        ET.SubElement(sheets, tag("sheet"), {"name": name[:31], "sheetId": str(sheet_number),
                                           "r:id": f"rId{sheet_number}"})
        sheet = ET.Element(tag("worksheet"))
        views = ET.SubElement(sheet, tag("sheetViews"))
        view = ET.SubElement(views, tag("sheetView"), {"workbookViewId": "0"})
        ET.SubElement(view, tag("pane"), {"ySplit": "1", "topLeftCell": "A2", "activePane": "bottomLeft", "state": "frozen"})
        columns = list(rows[0])
        data = ET.SubElement(sheet, tag("sheetData"))
        values = [columns] + [[row.get(column) for column in columns] for row in rows]
        for row_index, items in enumerate(values, start=1):
            output_row = ET.SubElement(data, tag("row"), {"r": str(row_index)})
            for col_index, value in enumerate(items, start=1):
                if value is None:
                    continue
                cell = ET.SubElement(output_row, tag("c"), {"r": f"{letter(col_index)}{row_index}"})
                if isinstance(value, (int, float)) and not isinstance(value, bool):
                    ET.SubElement(cell, tag("v")).text = str(value)
                else:
                    cell.set("t", "inlineStr")
                    ET.SubElement(ET.SubElement(cell, tag("is")), tag("t")).text = str(value)
        ET.SubElement(sheet, tag("autoFilter"), {"ref": f"A1:{letter(len(columns))}{len(values)}"})
        entries[f"xl/worksheets/sheet{sheet_number}.xml"] = ET.tostring(sheet, encoding="utf-8", xml_declaration=True)
    entries["xl/workbook.xml"] = ET.tostring(workbook, encoding="utf-8", xml_declaration=True)
    relations = '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    overrides = ''
    for i in range(1, len(tables) + 1):
        relations += f'<Relationship Id="rId{i}" Type="{rel_ns}/worksheet" Target="worksheets/sheet{i}.xml"/>'
        overrides += f'<Override PartName="/xl/worksheets/sheet{i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
    entries["xl/_rels/workbook.xml.rels"] = relations + '</Relationships>'
    entries["_rels/.rels"] = f'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="{rel_ns}/officeDocument" Target="xl/workbook.xml"/></Relationships>'
    entries["[Content_Types].xml"] = '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' + overrides + '</Types>'
    with ZipFile(path, "w", ZIP_DEFLATED) as archive:
        for name, content in entries.items():
            archive.writestr(name, content)


def build_data() -> tuple[dict, dict[str, list[dict]]]:
    """Keep every source and grain explicit while preparing browser-sized tables."""
    extension = VN / "hust" / "research_extension"
    metrics = read_csv(extension / "hust_verified_metrics_unified.csv")
    catalog = json.loads((ROOT / "data/real/source_catalog.json").read_text())["sources"]
    for record in catalog:
        if record["id"] == "hust_annual_reports_2020_2023":
            record["status"] = "partially_collected_2023_standard5"
            record["limitations"] = [
                "Bổ sung: đã đọc văn bản bảng Tiêu chuẩn 5 của báo cáo 2023 qua bản được lập chỉ mục.",
                "Chưa tải byte PDF gốc, chưa đối chiếu hình ảnh; các năm khác chưa trích bảng."
            ]
    extra_sources = [
        ("hust_annual_report_2023_standard5", "HUST • Báo cáo thường niên 2023, Tiêu chuẩn 5", metrics[0]["source_url"]),
        ("HUST_2025_SUPERVISION", "HUST • Quy mô đào tạo và nhân lực, 29/04/2025", next(r["source_url"] for r in metrics if r["source_id"] == "HUST_2025_SUPERVISION")),
        ("HUST_2025_STAFF_CONFERENCE", "HUST • Tổng kết hoạt động 2025, công bố 01/2026", next(r["source_url"] for r in metrics if r["source_id"] == "HUST_2025_STAFF_CONFERENCE")),
    ]
    for source_id, title, url in extra_sources:
        catalog.append({"id": source_id, "institution": "Đại học Bách khoa Hà Nội", "title": title,
                        "country": "Vietnam", "landing_page": url, "status": "collected_aggregate_tables",
                        "license": "Không nêu giấy phép mở trong tài liệu đã đọc",
                        "limitations": ["Dữ liệu tổng hợp cấp đại học; không có phiếu cá nhân hoặc khóa lớp học phần."]})
    tables = {
        "hust_verified_metrics": metrics,
        "hust_legacy_metrics": read_csv(VN / "hust/processed/hust_2020_2024_public_metrics.csv"),
        "hust_graduate_distribution": read_csv(VN / "hust/processed/hust_2017_graduate_distributions.csv"),
        "haui_institution_metrics": read_csv(VN / "haui/processed/haui_2023_institution_metrics.csv"),
        "haui_unit_year_metrics": read_csv(VN / "haui/processed/haui_2021_2023_unit_metrics.csv"),
        "haui_unit_comparison": read_csv(VN / "haui/bi_ready/bi_haui_2023_unit_comparison.csv"),
        "uit_participation_by_unit": read_csv(VN / "uit/processed/uit_2017_2018_s1_participation_by_unit.csv"),
        "uit_participation_by_type": read_csv(VN / "uit/processed/uit_2017_2018_s1_participation_by_type.csv"),
        "uit_student_participation": read_csv(VN / "uit/processed/uit_2017_2018_s1_student_participation.csv"),
    }
    demo = {}
    for key, filename in [("sections", "bi_section_performance"), ("survey", "bi_section_survey_comparison"),
                          ("grades", "bi_section_grade_distribution")]:
        demo[key] = read_csv(ROOT / "data/bi_ready" / f"{filename}.csv")
    source_table = []
    for source in catalog:
        source_table.append({"source_id": source["id"], "title": source["title"],
                             "institution": source.get("institution", source.get("country", "")),
                             "status": source["status"], "source_url": source["landing_page"],
                             "license": source.get("license", ""),
                             "notes": "; ".join(source.get("limitations", []))})
    tables["source_catalog"] = source_table
    data = {"meta": {"title": "HUST Teaching Insights", "updated": "11.11.2026",
                     "classification": "Public institutional aggregates; synthetic demonstration in separate view",
                     "public_source_count": len(catalog), "hust_verified_metric_count": len(metrics)},
            "hust": {"metrics": metrics, "legacy": tables["hust_legacy_metrics"],
                     "graduates": tables["hust_graduate_distribution"]},
            "haui": {"institution": tables["haui_institution_metrics"], "units": tables["haui_unit_year_metrics"],
                     "comparison": tables["haui_unit_comparison"]},
            "uit": {"units": tables["uit_participation_by_unit"], "types": tables["uit_participation_by_type"],
                    "headcount": tables["uit_student_participation"]},
            "demo": demo, "sources": source_table}
    return data, tables


def export_database(path: Path, tables: dict[str, list[dict]]) -> None:
    """Write separate SQLite tables; never join incompatible public sources."""
    if path.exists():
        path.unlink()
    with sqlite3.connect(path) as conn:
        for name, rows in tables.items():
            columns = list(rows[0])
            quoted = ','.join('"' + column + '"' for column in columns)
            conn.execute(f'CREATE TABLE "{name}" ({quoted})')
            conn.executemany(f'INSERT INTO "{name}" VALUES ({",".join("?" for _ in columns)})',
                             [[row.get(column) for column in columns] for row in rows])


def main() -> None:
    """Build the local/static Site and public data exports in an isolated delivery folder."""
    data, tables = build_data()
    dist = SITE / "dist"
    dist.mkdir(parents=True, exist_ok=True)
    DELIVERY.mkdir(parents=True, exist_ok=True)
    for path in (SITE / "site").iterdir():
        if path.is_file():
            shutil.copy2(path, dist / path.name)
    (dist / "data.js").write_text("window.HUST_DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    (DELIVERY / "data").mkdir(exist_ok=True)
    for name, rows in tables.items():
        save_csv(DELIVERY / "data" / f"{name}.csv", rows)
    write_xlsx(DELIVERY / "hust_public_data.xlsx", tables)
    export_database(DELIVERY / "hust_public_data.sqlite", tables)
    (DELIVERY / "dashboard_data.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    downloads = dist / "downloads"
    downloads.mkdir(exist_ok=True)
    shutil.copy2(DELIVERY / "hust_public_data.xlsx", downloads / "hust_public_data.xlsx")
    shutil.copy2(DELIVERY / "hust_public_data.sqlite", downloads / "hust_public_data.sqlite")
    audit = {"classification": data["meta"]["classification"], "public_source_count": len(data["sources"]),
             "tables": {name: {"rows": len(rows), "sha256": hashlib.sha256((DELIVERY / "data" / f"{name}.csv").read_bytes()).hexdigest()} for name, rows in tables.items()},
             "public_original_pdf_bytes_downloaded": False, "visual_pdf_verification": False,
             "new_hust_provenance": str((VN / "hust/research_extension/provenance.json").relative_to(ROOT))}
    (DELIVERY / "data_audit.json").write_text(json.dumps(audit, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Built Site assets, {len(tables)} public tables, XLSX and SQLite at {DELIVERY}")


if __name__ == "__main__":
    main()
