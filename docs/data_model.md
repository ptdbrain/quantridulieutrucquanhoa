# Analytical Data Model & Star Schema Architecture

> **Data Classification:** SYNTHETIC DEMO DATA (`seed=42`)

## 1. Why Star Schema + Pre-Aggregated BI Layer?

We implement a **two-tier analytical architecture**:

1. **Core Star Schema (`data/warehouse/` & `university_teaching.sqlite`)**:
   - **7 Conformed Dimension Tables** (`dim_faculty`, `dim_instructor`, `dim_course`, `dim_semester`, `dim_student`, `dim_section`, `dim_survey_question`)
   - **3 Grain-Separated Fact Tables** (`fact_enrollment`, `fact_survey_response`, `fact_survey_rating`)
   - **SQLite Unified Warehouse (`outputs/final_delivery/university_teaching.sqlite`):** Materializes **all 25 tables** (the 10 Star Schema tables + 6 `agg_*` tables + all 9 `bi_*` datasets) so SQLite/Web tools can query any tier directly.
   - **1-Hop Fact-to-Dimension Design:** Each fact table carries authoritative FKs (`section_id`, `course_id`, `instructor_id`, `semester_id`, `faculty_id`, `student_id`) derived cleanly from `dim_section` and `dim_course` during Stage C transformation. This eliminates multi-hop snowflake ambiguity and makes Power BI / Tableau relationship filtering direct and fast.
   - **Separation of Enrollment vs Survey Facts:** Storing `fact_enrollment`, `fact_survey_response`, and `fact_survey_rating` in separate fact tables prevents the classic many-to-many fan-out trap where joining enrollment rows directly to 5 rating rows per respondent inflates enrollment, capacity, and completion numbers by up to 5×.

2. **Aggregate & BI-Ready Layer (`data/aggregates/` & `data/bi_ready/`)**:
   - Pre-computes exact numerators, denominators, micro-weighted benchmarks, and trend lags so Member 2 can connect Power BI, Tableau, or a web app directly without risking wrong unweighted averages ("average of averages").

---

## 2. Table Grains, Primary Keys & Foreign Keys

| Layer | Table Name | Grain (1 row represents...) | Primary Key | Foreign Keys |
|---|---|---|---|---|
| Dimension | `dim_faculty` | One academic faculty (Khoa) | `faculty_id` | — |
| Dimension | `dim_instructor` | One instructor | `instructor_id` | `faculty_id -> dim_faculty` |
| Dimension | `dim_course` | One academic course | `course_id` | `faculty_id -> dim_faculty` |
| Dimension | `dim_semester` | One academic semester | `semester_id` | — |
| Dimension | `dim_student` | One synthetic student | `student_id` | `major_faculty_id -> dim_faculty` |
| Dimension | `dim_survey_question` | One survey evaluation item (with version) | `question_id` | — |
| Dimension | `dim_section` | One class section offered in a semester | `section_id` | `course_id`, `instructor_id`, `semester_id`, `faculty_id` |
| Fact | `fact_enrollment` | One student's enrollment in one section (`UNIQUE(student_id, section_id)`) | `enrollment_id` | `student_id`, `section_id`, `course_id`, `instructor_id`, `semester_id`, `faculty_id` |
| Fact | `fact_survey_response` | One submitted survey response per student & section (`UNIQUE(student_id, section_id)`) | `response_id` | `student_id`, `section_id`, `course_id`, `instructor_id`, `semester_id`, `faculty_id` |
| Fact | `fact_survey_rating` | One Likert rating (1–5) for one question in one response (`UNIQUE(response_id, question_id)`) | `rating_id` | `response_id`, `question_id`, `student_id`, `section_id`, `course_id`, `instructor_id`, `semester_id`, `faculty_id` |
| Aggregate | `agg_section_kpi` | One `Active` class section | `section_id` | `course_id`, `instructor_id`, `semester_id`, `faculty_id` |
| Aggregate | `agg_course_semester` | One course offered in one semester | `(course_id, semester_id)` | `course_id`, `semester_id`, `faculty_id` |
| Aggregate | `agg_instructor_semester` | One instructor's workload & metrics in one semester | `(instructor_id, semester_id)` | `instructor_id`, `semester_id`, `faculty_id` |
| Aggregate | `agg_faculty_semester` | One faculty's rolled-up metrics in one semester | `(faculty_id, semester_id)` | `faculty_id`, `semester_id` |
| Aggregate | `agg_question_benchmark` | One benchmark scope (`FACULTY` / `INSTITUTION`) × semester × question (incl. `OVERALL`) | `(benchmark_scope, scope_id, semester_id, question_id)` | `semester_id` |
| Aggregate | `agg_grade_distribution` | One grade category (`A`–`F`) in one `Active` section | `(section_id, grade_category)` | `section_id`, `course_id`, `instructor_id`, `semester_id`, `faculty_id` |
| BI-Ready | `bi_course_overview` | One course × semester (enrollment, classes, completion, capacity, ratings) | `(course_id, semester_id)` | Denormalized labels included |
| BI-Ready | `bi_survey_comparison` | One course × semester × question (incl. `OVERALL`) with Faculty & Institution benchmarks | `(course_id, semester_id, question_id)` | Denormalized labels included |
| BI-Ready | `bi_section_survey_comparison` | One section × question (incl. `OVERALL`) supporting Instructor drill-down | `(section_id, question_id)` | Denormalized labels included |
| BI-Ready | `bi_grade_distribution` | One course × semester × grade category (`A`–`F`) | `(course_id, semester_id, grade_category)` | Denormalized labels included |
| BI-Ready | `bi_section_grade_distribution` | One section × grade category (`A`–`F`) with instructor context | `(section_id, grade_category)` | Denormalized labels included |
| BI-Ready | `bi_capacity_overview` | One `Active` section (capacity vs valid enrollments, unclipped %) | `section_id` | Denormalized labels included |
| BI-Ready | `bi_section_performance` | One `Active` section (full performance metrics + instructor filter) | `section_id` | Denormalized labels included |
| BI-Ready | `bi_enrollment_trends` | One course × semester with previous-semester & YoY lag trends | `(course_id, semester_id)` | Denormalized labels included |
| BI-Ready | `bi_instructor_overview` | One instructor × semester (Chapter 2 p. 40 teaching load, enrollments, ratings) | `(instructor_id, semester_id)` | Denormalized labels included |

---

## 3. Relationship Cardinality Summary

- **Dimension → Dimension:**
  - `dim_faculty (1) ──▶ (*) dim_instructor`, `dim_course`, `dim_student`, `dim_section`
  - `dim_course (1) ──▶ (*) dim_section`
  - `dim_instructor (1) ──▶ (*) dim_section`
  - `dim_semester (1) ──▶ (*) dim_section`
- **Dimension → Fact:**
  - Every Dimension links `1 : N` (`Single` cross-filter direction) to `fact_enrollment`, `fact_survey_response`, and `fact_survey_rating`.
- **Fact → Fact:**
  - `fact_survey_response (1) ──▶ (*) fact_survey_rating` via `response_id`.
  - **No direct relationship** between `fact_enrollment` and `fact_survey_response` / `fact_survey_rating`.

---

## 4. Power BI & Tableau Integration Guide

### Power BI
- **Recommended Simple Path:** Import the **9 `data/bi_ready/*.csv` tables** (or `outputs/final_delivery/university_teaching_bi_workbook.xlsx`). Because each BI table is self-contained at a single declared grain with dimension labels already attached, each dashboard chart binds directly to its target table without cross-grain ambiguity.
- **Star Schema Path (Optional Advanced DAX):** Import all 7 `dim_*` and 3 `fact_*` tables from `data/warehouse/` (or via ODBC/SQLite). Set relationships strictly **1-to-Many, Single filter direction** from Dimensions to Facts. Create explicit DAX measures using `DIVIDE(SUM(...), SUM(...))` and `DISTINCTCOUNT(...)`. Synchronize slicers (`academic_year`, `semester_label`, `faculty_name`, `course_code`, `instructor_name`) using a shared conformed dimension or synchronized slicer groups.
- **Sorting Ordinal Columns:** Sort `semester_label` by `semester_order`, `question_text` by `question_order`, and `grade_category` by `grade_order` (Column Tools → *Sort by Column*) so timelines, Chapter 2 Dot Plot items, and letter grades never sort alphabetically.

### Tableau
- **Recommended Simple Path:** Add each `bi_*.csv` as an independent data source (or build a multi-table relationship canvas using shared Dimensions as logical tables with *Many-to-Many* avoided).
- **Important:** Use **Relationships (Noodle)** rather than physical **Inner Joins** between `fact_enrollment` and `fact_survey_rating` if connecting Star Schema tables directly in Tableau, so Tableau evaluates each fact table at its own native grain!

