# University Teaching & Course Evaluation Data Pipeline

> **Original pipeline role:** Member 1 – Data Engineering & ETL
> **Original pipeline data:** **SYNTHETIC DEMO DATA** (100% simulated via reproducible seed `42`; not real university records)

**HUST delivery for all three members:** [Open the complete handoff](outputs/hust_delivery/README.md),
[dashboard](outputs/hust_delivery/dashboard/index.html) (opens on the **Course Metrics** page, Big Book of Dashboards Chapter 2; HUST public-data pages are an appendix), [PowerPoint](outputs/hust_delivery/slides/hust_teaching_insights.pptx),
and [PDF slides](outputs/hust_delivery/slides/hust_teaching_insights.pdf).
The new public-data workflow adds 22 verified HUST indicators, interactive BI,
12 slides with notes for three speakers, an analyst briefing and Q&A.
See [design and usage](docs/hust_delivery/member2_design_and_usage.md) and
[business analysis](docs/hust_delivery/member3_analyst_briefing.md).

After editing `hust-dashboard/site/`, run `node hust-dashboard/scripts/sync-site.mjs` to refresh both dashboard copies.

Rebuild from the project directory:

```bash
python -m src.build_hust_delivery
node hust-dashboard/scripts/render-check.mjs
python -m src.build_hust_presentation
python -m src.package_hust_delivery
```

This separate aggregate-data workflow uses Python 3.11+, `python-pptx`, Pillow,
ImageMagick and Node 22. It preserves the original synthetic pipeline and does
not invent HUST student records. Online publication is currently blocked by
executor DNS; browser layout/interaction QA is unverified because Chrome
startup is denied by the environment. See delivery audit files for limits.

**Public real-data supplement:** A separately collected Gazi University survey
contains 5,820 evaluations and 28 Likert items. See [`data/real/README.md`](data/real/README.md)
for source attribution, the mirror collection method, prepared CSVs, and KPI limits.
The [Vietnam collection](data/real/vietnam/README.md) adds 1,537 published
aggregate rows from five universities, including HUST, plus 407 derived BI
comparisons and a catalog of 23 Vietnamese sources.
Prepare it with `python -m src.prepare_real_data`; the main pipeline and its
existing deliverables remain the synthetic demonstration described below.

---

## 1. Introduction & Objectives

This project implements a complete, reproducible, and auditable **Data Engineering & ETL Pipeline** supporting an academic teaching analytics and course evaluation BI dashboard:

`Raw Data → Extraction & Schema Check → Cleaning & Quarantine → Star Schema Transformation → KPI & Benchmark Engineering → BI-Ready Export → SQL & Pytest Verification`

It bridges raw transactional university datasets and downstream BI tools (Power BI, Tableau, Web Dashboards) with strict guarantees on **data correctness, referential integrity, non-double-counting, and numerical reconciliation between Python and SQL**.

### 1.1. Data Source Discovery & Ingestion Strategy ("Tìm nguồn → Tạo → Làm sạch")

- **Workspace & Public Source Assessment:** The workspace provides the team specification (`s.md`) and *The Big Book of Dashboards* PDF (Chapter 2 *Course Metrics Dashboard*, pp. 38–46), both directly analyzed and aligned; however, no real institutional CSV/Excel exports were provided. Two external candidates were also evaluated—*The Big Book of Dashboards* Chapter 2 (visual blueprint without downloadable student/grade/capacity microdata, and using UC's `1–8` scale) and the Kaggle/UCI *Turkiye Student Evaluation Dataset* (lacks semester timelines, faculty hierarchy, room capacity, enrollment/withdrawal denominators, and grades).
- **Reproducible Synthetic Generator (`--mode synthetic`):** Generates a 100% synthetic, business-logic-driven 3-year university dataset (`seed=42`) plus controlled messy/invalid test records (`data/raw/`). See [`docs/synthetic_data_methodology.md`](docs/synthetic_data_methodology.md).
- **Drop-in Real Data Ready (`--mode existing`):** [`src/extract.py`](src/extract.py) supports `.csv` and `.xlsx`/`.xls` files placed in `data/raw/` matching `EXPECTED_RAW_SCHEMAS`, so real institutional extracts can run through the exact same cleaning, Star Schema, and validation pipeline.

---

## 2. Data Architecture

1. **Raw Layer (`data/raw/`):** Synthetic raw CSV files containing realistic academic relationships plus controlled formatting noise and defect records (plus `provenance.json`).
2. **Quarantine Layer (`data/rejected/`):** Unrepairable records (missing keys, duplicates, invalid Likert values outside `1–5`, out-of-range grades, cancelled-section enrollments, ineligible survey respondents) isolated with explicit `rejection_reason` columns (`raw == clean + rejected`).
3. **Clean Layer (`data/clean/`):** Normalized, deduplicated, referentially valid entity CSVs.
4. **Warehouse Layer (`data/warehouse/`):** Star Schema **7 Dimension tables** (`dim_faculty`, `dim_instructor`, `dim_course`, `dim_semester`, `dim_student`, `dim_section`, `dim_survey_question`) and **3 Grain-Separated Fact tables** (`fact_enrollment`, `fact_survey_response`, `fact_survey_rating`), materialized both as CSVs and a constraint-enforced **SQLite 3** database (`university_teaching.sqlite`).
5. **Aggregate Layer (`data/aggregates/`):** Pre-computed KPI rollups (`agg_section_kpi`, `agg_course_semester`, `agg_instructor_semester`, `agg_faculty_semester`, `agg_question_benchmark`, `agg_grade_distribution`) storing numerators and denominators explicitly.
6. **BI-Ready & Delivery Layer (`data/bi_ready/` & `outputs/final_delivery/`):** Self-contained BI tables (**9 datasets:** `bi_course_overview.csv`, `bi_survey_comparison.csv`, `bi_section_survey_comparison.csv`, `bi_grade_distribution.csv`, `bi_section_grade_distribution.csv`, `bi_capacity_overview.csv`, `bi_section_performance.csv`, `bi_enrollment_trends.csv`, `bi_instructor_overview.csv`), consolidated Excel workbook (`university_teaching_bi_workbook.xlsx`), `data_dictionary.xlsx`, and `data_quality_report.md`.

---

## 3. Directory Structure

```text
university-teaching-data/
├── README.md
├── requirements.txt
├── pyproject.toml
├── .gitignore
├── config/
│   └── settings.yaml
├── data/
│   ├── raw/
│   ├── clean/
│   ├── warehouse/
│   ├── aggregates/
│   ├── bi_ready/
│   └── rejected/
├── src/
│   ├── __init__.py
│   ├── utils.py
│   ├── generate_data.py
│   ├── extract.py
│   ├── clean.py
│   ├── transform.py
│   ├── build_warehouse.py
│   ├── calculate_kpis.py
│   ├── validate.py
│   ├── sql_validator.py
│   ├── export.py
│   └── pipeline.py
├── sql/
│   ├── create_tables.sql
│   ├── benchmark_queries.sql
│   ├── validation_queries.sql
│   └── bi_chapter2_queries.sql
├── tests/
│   ├── __init__.py
│   ├── test_cleaning.py
│   ├── test_integrity.py
│   ├── test_kpis.py
│   └── test_pipeline.py
├── docs/
│   ├── data_dictionary.xlsx
│   ├── data_model.md
│   ├── erd.md
│   ├── kpi_definitions.md
│   ├── data_quality_report.md
│   ├── synthetic_data_methodology.md
│   ├── handoff_to_bi.md
│   └── analyst_briefing.md
└── outputs/
    └── final_delivery/
```

---

## 4. Tech Stack

- **Python 3.11+** (tested on Python 3.13.7)
- **pandas**, **NumPy**, **PyYAML**, **openpyxl**
- **SQLite 3** (standard library `sqlite3`) for relational DDL, FK validation, and SQL KPI verification
- **pytest** for automated unit, integrity, KPI math, and end-to-end reproducibility tests

---

## 5. Setup & Installation

Run from inside the `university-teaching-data/` project root:

```bash
pip install -r requirements.txt
```

---

## 6. Usage Commands

### Run Full End-to-End Pipeline (Generate Synthetic Raw Data + ETL + Warehouse + KPIs + SQL Check + Export)

```bash
python -m src.pipeline --mode synthetic --seed 42
```

### Run Pipeline on Existing Files in `data/raw/` (CSV or Excel)

```bash
python -m src.pipeline --mode existing
```

### Generate Only Synthetic Raw Datasets

```bash
python -m src.generate_data
```

### Run Automated Test Suite (`pytest`)

```bash
python -m pytest tests/ -v
```

### Run SQL Validation Queries Manually via Python/SQLite

The SQLite database is created at `data/warehouse/university_teaching.sqlite` (and copied to `outputs/final_delivery/university_teaching.sqlite`), containing **all 25 tables** (7 Dimension, 3 Fact, 6 Aggregate, and 9 BI-Ready tables). Every run of `src.pipeline` automatically executes `sql/validation_queries.sql` and `sql/benchmark_queries.sql` and reconciles SQL results against Python outputs. Member 2/3 can also run ready-made Chapter 2 & analyst SQL templates in [`sql/bi_chapter2_queries.sql`](sql/bi_chapter2_queries.sql) via DB Browser for SQLite, DBeaver, or `sqlite3`.

---

## 7. BI-Ready Datasets & Handoff

- **Member 2 (BI & Visual Designer):** See [`docs/handoff_to_bi.md`](docs/handoff_to_bi.md), [`docs/data_model.md`](docs/data_model.md), and [`docs/data_dictionary.xlsx`](docs/data_dictionary.xlsx).
- **Member 3 (Business Analyst):** See [`docs/analyst_briefing.md`](docs/analyst_briefing.md), [`docs/kpi_definitions.md`](docs/kpi_definitions.md), and [`docs/synthetic_data_methodology.md`](docs/synthetic_data_methodology.md).

---

## 8. Limitations & Assumptions

- **Synthetic Data:** All figures, names, evaluations, and enrollment trends are simulated for demonstration; never treat synthetic findings as real institutional research.
- **Chapter 2 Alignment (Verified):** All BI datasets, benchmarks, and visual helper fields (`is_recent_rating_period`, `is_latest_rating_period`, `meets_min_response_50pct`, `avg_class_size`, `course_avg_class_size`, `faculty_avg_class_size`, `section_period_label`, `question_order`, and `bi_instructor_overview.csv`) have been verified directly against **Chapter 2 – Course Metrics Dashboard** (*The Big Book of Dashboards*, pp. 38–46, University of Cincinnati). Deliberate adaptations per `s.md` and Master Prompt: **1–5 Likert scale** instead of UC's `1–8` scale, all 6 semesters having finalized survey ratings, plus extended Grade Distribution & Capacity Utilization datasets.
- **Grade Scale Assumption:** Letter categories (`A >= 8.5`, `B >= 7.0`, `C >= 5.5`, `D >= 4.0`, `F < 4.0`) assume a standard 10-point higher-education grading system configured in [`config/settings.yaml`](config/settings.yaml).
- **Partial Survey Responses:** Overall evaluation scores weight `Q1`–`Q5` equally using micro-level `SUM(valid_rating) / COUNT(valid_rating)` without imputing unanswered questions.

