# Handoff Guide to Member 2 (BI & Visual Designer)

> **Data Classification:** SYNTHETIC DEMO DATA (`seed=42`)
> **Chapter 2 Verified Alignment:** All BI tables have been verified against **Chapter 2 – Course Metrics Dashboard** (*The Big Book of Dashboards*, pp. 38–46, Jeffrey A. Shaffer, University of Cincinnati). Hierarchy mapping: `Faculty` (*Khoa*) ↔ Chapter 2 **Department (`BANA`)**, `Institution` (`INST01`) ↔ Chapter 2 **College**. Deliberate project adaptations per Master Prompt & `s.md`: **1–5 Likert scale** (`Q1`–`Q5`) instead of UC's `1–8` scale, plus extended **Grade Distribution**, **Classroom Capacity Utilization**, and **Instructor Course Load** views.

---

## A. BI-Ready Datasets Available

All **9 BI-ready files** are stored in **`data/bi_ready/`** and packaged together in **`outputs/final_delivery/`** (individual UTF-8 BOM CSVs + consolidated workbook `university_teaching_bi_workbook.xlsx`).

| Dataset File | Grain (1 row represents...) | Primary Dashboard Use (Chapter 2 + Extensions) |
|---|---|---|
| `bi_course_overview.csv` | `(course_id, semester_id)` | **Fig. 2.2 & 2.3** Yearly Enrollments & Classes bars, BAN KPIs, Completion/Pass rates |
| `bi_survey_comparison.csv` | `(course_id, semester_id, question_id)` incl. `OVERALL` | **Fig. 2.5** Course vs Faculty (Dept) & Institution (College) Dot Plot / Bullet Chart |
| `bi_section_survey_comparison.csv` | `(section_id, question_id)` incl. `OVERALL` | **Fig. 2.5 (Exact Section Split)** e.g. `2024-2025 HK2 - SEC0224` + Instructor filter |
| `bi_grade_distribution.csv` | `(course_id, semester_id, grade_category)` | Extended View: Grade Distribution (`A/B/C/D/F`) at course × semester grain |
| `bi_section_grade_distribution.csv` | `(section_id, grade_category)` | Extended View: Grade Distribution with Instructor & Section drill-down |
| `bi_capacity_overview.csv` | `section_id` (`Active` sections only) | **Fig. 2.1 Bullet alternative (p. 41)** & Capacity Utilization / Over-Capacity alerts |
| `bi_section_performance.csv` | `section_id` (`Active` sections only) | **Fig. 2.1 (Students per class)**, **Fig. 2.4 (Ratings per section)**, Response alert & 50% Excellence eligibility |
| `bi_enrollment_trends.csv` | `(course_id, semester_id)` | Longitudinal Enrollment Trends & Abnormal Drop (`<=-15%`) detection |
| `bi_instructor_overview.csv` | `(instructor_id, semester_id)` | Chapter 2 *Specifics* (p. 40): Instructor course load (`class_count`) & performance over time |

*(Additional Star Schema tables are available in `data/warehouse/` and `outputs/final_delivery/university_teaching.sqlite`, and section/instructor/faculty aggregates in `data/aggregates/`.)*

---

## A.1. Chapter 2 Visual Blueprint & UX Rules (`The Big Book of Dashboards`, pp. 38–46)

Member 2 should implement these exact Chapter 2 visual patterns directly from our BI-ready columns:

1. **Top Row — 4 KPI Panels + BANs (`Figures 2.1–2.4`):**
   - **Panel 1 — Students per Section (`Fig. 2.1`):** Use `bi_section_performance.csv` (`x`: `section_period_label` sorted by `semester_order, section_id`; `y`: `valid_enrollment_count`; color: `is_recent_rating_period`). Add a horizontal dashed reference line using `MIN/AVERAGE(course_avg_class_size)` (or `faculty_avg_class_size`), or overlay `room_capacity` as a target line for the **Bullet Chart capacity alternative (p. 41)**. BAN below: Cumulative valid enrollments.
   - **Panel 2 — Enrollments by Academic Year (`Fig. 2.2`):** Use `bi_course_overview.csv` (`x`: `academic_year`; `y`: `SUM(valid_enrollment_count)`; color: `is_recent_rating_period`). BAN below: Enrollments in `is_recent_rating_period = True`.
   - **Panel 3 — Classes by Academic Year (`Fig. 2.3`):** Use `bi_course_overview.csv` (`x`: `academic_year`; `y`: `SUM(class_count)`; color: `is_recent_rating_period`). BAN below: Total active classes (`267`).
   - **Panel 4 — Overall Ratings per Section (`Fig. 2.4`):** Use `bi_section_performance.csv` (`x`: `section_period_label`; `y`: `overall_avg_rating`; reference line at `5.0`; color: `is_recent_rating_period`). BAN below: Most recent rating formatted `"X.X / 5.0"` filtered by `is_latest_rating_period = True`.
2. **Bottom Section — Question-Level Dot Plot (`Fig. 2.5`):**
   - Bind `bi_section_survey_comparison.csv` (or `bi_survey_comparison.csv` at course grain) with rows **`section_period_label` (or `semester_label`) → `question_text`** sorted by **`question_order` (`1..5`, `6 = OVERALL`)**, filtered by `is_recent_rating_period = True` (the 2 most recent rating periods, mirroring Chapter 2's 2-section display).
   - Plot 3 markers joined by a horizontal light-gray barbell line:
     - **Blue circle:** `section_avg_rating` / `course_avg_rating` (label **only** this marker outside the dot to **1 decimal place**, e.g. `4.1`, per Author Commentary p. 45).
     - **Dark gray circle:** `faculty_benchmark` (Department average).
     - **Light gray vertical bar (`|`):** `institution_benchmark` (College average).
   - Expose full question-level comparison values (`faculty_benchmark`, `institution_benchmark`, `diff_vs_faculty`, `diff_vs_institution`, response count) inside hover tooltips.
3. **Mandatory Chapter 2 Design & Axis Rules (pp. 43–46):**
   - **3-Color Palette Only (p. 44):** Primary highlight **Blue (`#0070C0`)** tied directly to `is_recent_rating_period = True`, **Light Gray (`#BFBFBF`)** for prior periods and College line, **Dark Gray (`#595959`)** for Faculty dot (avoiding bright red/yellow categorical bars from `Figs. 2.6–2.7`). Use alert colors *only* on extended operational views (`is_over_capacity`, `is_abnormal_drop_alert`, `is_low_response_alert`).
   - **Starting the Axis at Zero (p. 44):** Bar and Bullet charts (`Figs. 2.1–2.4`, Capacity, Grade Distribution) **MUST start at `0`**. The Dot Plot (`Fig. 2.5`, encoding by *position*) **SHOULD break the axis** (e.g., `2.0` to `5.0`) so `0.1`–`1.0` Likert differences are visually legible.
   - **Consistent Bar Width & Spacing (p. 46, `Fig. 2.8`):** Keep uniform bar widths across all 4 top bar charts with `25%–50%` of bar width as spacing between bars.
   - **Teaching Excellence Reliability (p. 42):** `meets_min_response_50pct = True` identifies sections/courses meeting Chapter 2's `>= 50%` minimum response rule, complementing `is_low_response_alert = True` (`< 40%`).

---

## B. Connection Guide

### 1. Power BI Desktop
1. **Recommended:** *Get Data → Text/CSV* (or *Excel Workbook* pointing to `outputs/final_delivery/university_teaching_bi_workbook.xlsx`) and import the **9 `bi_*` tables**.
2. **Sort Categorical Axes Explicitly:**
   - Select `semester_label` → **Column tools → Sort by column → `semester_order`** (`2022-2023 HK1` → `2024-2025 HK2`).
   - Select `question_text` (or `question_code`) → **Sort by column → `question_order`** (`Q1..Q5` = `1..5`, `OVERALL` = `6`) in `bi_survey_comparison` & `bi_section_survey_comparison`.
   - Select `grade_category` → **Sort by column → `grade_order`** (`A=1` .. `F=5`).
3. **Optional Star Schema Mode:** Connect to `data/warehouse/*.csv` (`dim_*` and `fact_*`), set relationships as `1-to-Many (Single)` from Dimensions to Facts, and **never** connect `fact_enrollment` directly to `fact_survey_rating`.

### 2. Tableau Desktop / Tableau Public
1. Connect to *Text File* (or *Microsoft Excel* → `university_teaching_bi_workbook.xlsx`).
2. Load each `bi_*` table as an independent data source for its corresponding dashboard sheet, OR create a logical relationship using shared conformed keys (`course_id`, `semester_id`, `faculty_id`).
3. Ensure `semester_order`, `question_order`, and `grade_order` are configured as manual/field sort keys rather than alphabetical order.

### 3. Python / Web Dashboard (Streamlit / Plotly / React)
- Read directly from `data/bi_ready/*.csv` (`encoding="utf-8-sig"`) or query `outputs/final_delivery/university_teaching.sqlite` via `sqlite3` / SQLAlchemy (contains **all 25 tables**: 7 Dimensions, 3 Facts, 6 Aggregates, and all 9 `bi_*` tables).
- Ready-to-use SQL templates reproducing every Chapter 2 panel and operational alert live in [`sql/bi_chapter2_queries.sql`](../sql/bi_chapter2_queries.sql).

---

## C. Visual-to-Dataset & Column Mapping

| Dashboard Visual | Recommended Dataset | Dimensions (Axes / Legend) | Measures & Exact Columns |
|---|---|---|---|
| **Fig. 2.1 Students per Section** | `bi_section_performance.csv` | `section_period_label` (sort by `semester_order, section_id`), Color: `is_recent_rating_period` | `valid_enrollment_count` + ref line `course_avg_class_size` *(or bullet target `room_capacity`)* |
| **Fig. 2.2 & 2.3 Enrollments & Classes by Year** | `bi_course_overview.csv` | `academic_year` (or `semester_label` sorted by `semester_order`), Color: `is_recent_rating_period` | `SUM(valid_enrollment_count)` & `SUM(class_count)` *(excludes `cancelled_class_count`)* |
| **Fig. 2.4 Overall Ratings Over Time** | `bi_section_performance.csv` | `section_period_label` (sort by `semester_order, section_id`), Color: `is_recent_rating_period` | `overall_avg_rating` *(y-axis starts at `0`, target ref line `5.0`; BAN uses `is_latest_rating_period`)* |
| **Fig. 2.5 Question Dot Plot (Course / Section)** | `bi_section_survey_comparison.csv` or `bi_survey_comparison.csv` | `section_period_label` / `semester_label`, `question_text` (sort by **`question_order`**) | Course/Section dot vs `faculty_benchmark` (dark gray dot) & `institution_benchmark` (light gray line); label course dot 1 decimal |
| **Instructor Course Load (Ch. 2 p. 40)** | `bi_instructor_overview.csv` | `instructor_name`, `semester_label` (sort by `semester_order`) | `SUM(class_count)`, `SUM(valid_enrollment_count)`, `avg_class_size`, `SUM(rating_sum)/SUM(valid_rating_count)` |
| **Grade Distribution Chart (Extended)** | `bi_grade_distribution.csv` *(or `bi_section_grade_distribution.csv` for instructor filter)* | `grade_category` (sort by `grade_order`), `course_code`, `semester_label` | `SUM(student_count)` and recomputed share `SUM(student_count) / total` |
| **Classroom Capacity Utilization (Extended)** | `bi_capacity_overview.csv` | `section_period_label`, `course_code`, `instructor_name`, `utilization_status` | `capacity_utilization_pct` *(at section grain)* or `SUM(valid_enrollment_count) / SUM(room_capacity) * 100` *(when rolled up)* |
| **Response & Completion Monitor (Extended)** | `bi_section_performance.csv` | `section_id`, `course_code`, `instructor_name`, `semester_label` | `SUM(valid_response_count)/SUM(survey_eligible_count)*100` *(flags: `is_low_response_alert <40%`, `meets_min_response_50pct >=50%`)* & completion rate |

---

## D. Interactive Filter Setup

All BI tables carry consistent filter columns:
- **Năm học (`academic_year`):** `2022-2023`, `2023-2024`, `2024-2025`
- **Học kỳ (`semester_label` / `semester_id`):** `2022-2023 HK1` .. `2024-2025 HK2` (sort by `semester_order`)
- **Khoa (`faculty_name` / `faculty_id`):** 3 faculties (`FAC01`, `FAC02`, `FAC03`)
- **Môn học (`course_code` / `course_name`):** 20 courses
- **Giảng viên (`instructor_name` / `instructor_id`):** Present in `bi_instructor_overview.csv`, `bi_section_performance.csv`, `bi_capacity_overview.csv`, `bi_section_survey_comparison.csv`, `bi_section_grade_distribution.csv`, and `agg_grade_distribution.csv` *(Note: Course-semester tables like `bi_course_overview.csv` intentionally omit `instructor_id` because multiple instructors can teach different sections of the same course in one semester).*
- **Đợt khảo sát gần nhất (`is_recent_rating_period` / `is_latest_rating_period`):** Available across `bi_course_overview.csv`, `bi_section_performance.csv`, `bi_survey_comparison.csv`, `bi_section_survey_comparison.csv`, `bi_instructor_overview.csv`, `bi_capacity_overview.csv`, and `bi_enrollment_trends.csv` (`True` marks the 2 most recent rated periods for Chapter 2's Blue highlight & Dot Plot filter; `is_latest_rating_period = True` powers Chapter 2 BAN #4).

**Power BI Cross-Table Slicers:** Create small bridge/conformed lookup tables from `data/warehouse/dim_semester.csv`, `dim_faculty.csv`, `dim_course.csv`, and `dim_instructor.csv`, or enable *Sync Slicers* across sheets using the shared columns (`academic_year`, `semester_label`, `faculty_name`, `course_code`).

---

## E. CRITICAL AGGREGATION & ANTI-DOUBLE-COUNTING WARNINGS

Please read these rules carefully before building DAX / Tableau calculated fields:

1. **Columns You CAN `SUM` Directly:**
   - `valid_enrollment_count`, `class_count`, `cancelled_class_count`, `room_capacity` (in section-grain tables), `total_room_capacity` (in course-grain tables), `valid_response_count`, `survey_eligible_count`, `completed_count`, `completion_eligible_count`, `passed_count`, `rating_sum`, `valid_rating_count`, `final_grade_sum`, `graded_count`, `student_count` (in grade distribution).

2. **Columns You MUST NEVER `SUM` or `AVG` Directly (Recompute Ratio from Numerator / Denominator!):**
   - `response_rate_pct` → **MUST** compute `SUM(valid_response_count) / SUM(survey_eligible_count) * 100`.
   - `completion_rate_pct` → **MUST** compute `SUM(completed_count) / SUM(completion_eligible_count) * 100`.
   - `pass_rate_among_completed_pct` → **MUST** compute `SUM(passed_count) / SUM(completed_count) * 100`.
   - `capacity_utilization_pct` → **MUST** compute `SUM(valid_enrollment_count) / SUM(room_capacity) * 100`.
   - `avg_class_size` → **MUST** compute `SUM(valid_enrollment_count) / SUM(class_count)` when rolling up across semesters or courses.
   - `course_avg_rating` / `overall_avg_rating` / `section_avg_rating` → **MUST** compute `SUM(rating_sum) / SUM(valid_rating_count)` when aggregating across multiple sections/courses/semesters.
   - `avg_final_grade` → **MUST** compute `SUM(final_grade_sum) / SUM(graded_count)`.
   - `grade_share_pct` → **MUST** recompute `SUM(student_count) / SUM(student_count across all A–F in selection) * 100`.

3. **Benchmark & Reference Line Columns MUST NEVER Be Summed:**
   - `faculty_benchmark` and `institution_benchmark` are reference values repeated across courses within the same `(faculty, semester, question)` or `(semester, question)`. In Power BI / Tableau, aggregate them with `MIN`, `MAX`, or `AVERAGE` only **within a single `(semester, question, faculty)` slice**—never `SUM`!
   - `course_avg_class_size` and `faculty_avg_class_size` (`bi_section_performance.csv`, `bi_capacity_overview.csv`) are historical reference-line baselines repeated on every section row for Chapter 2 Fig. 2.1. Aggregate only with `MIN`, `MAX`, or `AVERAGE` within a single selected course/faculty—never `SUM`!

4. **Columns with Repeated Values Across Sub-Grains (Do NOT Sum Across Questions or Grade Categories!):**
   - `course_valid_response_count` in `bi_survey_comparison.csv` is repeated across `Q1`–`Q5` and `OVERALL` for the same course! Never sum it across questions—use `bi_course_overview.csv` for total course response counts.
   - `course_graded_total` in `bi_grade_distribution.csv` is repeated across `A, B, C, D, F`. Never sum it across grades!
   - `unique_student_count` cannot be summed across courses or semesters because the same student takes multiple courses. To get institution-wide unique student headcount across multiple semesters, query `COUNT(DISTINCT student_id)` on `fact_enrollment` (`is_valid_enrollment = 1`).

5. **Capacity > 100% Is Real Data (Do Not Clip):**
   - Several sections intentionally exceed 100% capacity (`is_over_capacity = True`). Format gauges/bars to allow values above 100% and highlight them with an alert accent color!

