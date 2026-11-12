# KPI Definitions & Governance Specification

> **Data Classification:** SYNTHETIC DEMO DATA (`seed=42`)
> **Chapter 2 Verified Alignment:** Mapping of `Faculty` (*Khoa*) ↔ Chapter 2 **Department (`BANA`)** and `Institution` (`INST01`) ↔ Chapter 2 **College** is verified directly against **Chapter 2 – Course Metrics Dashboard** (*The Big Book of Dashboards*, pp. 38–46, Jeffrey A. Shaffer, University of Cincinnati). Deliberate adaptation per `s.md` & Master Prompt: **1–5 Likert scale** instead of University of Cincinnati's `1–8` scale.

---

## KPI 1 – Student Enrollment (`valid_enrollment_count`)

- **Business Definition:** Total valid course registrations (`Enrolled`) across active class sections. Explicitly distinguished from `unique_student_count` (unique student headcount, because one student commonly registers for multiple courses in a semester).
- **Formula:** `COUNT(DISTINCT enrollment_id)` where `is_valid_enrollment = 1`.
- **Numerator / Denominator:** Count metric (no denominator).
- **Grain:** `section_id`, `(course_id, semester_id)`, `(instructor_id, semester_id)`, `(faculty_id, semester_id)`.
- **Filtering Rules:** Include `enrollment_status = 'Enrolled'` AND `section_status = 'Active'`. Exclude `Withdrawn` enrollments and `Cancelled` sections.
- **Aggregation Method:** `SUM(valid_enrollment_count)` across non-overlapping sections/courses. **Never** `SUM(unique_student_count)` across courses or semesters—always recompute `COUNT(DISTINCT student_id)` at the target slice.
- **Missing Values:** Missing `student_id`, `section_id`, or `enrollment_status` are quarantined in `data/rejected/rejected_enrollments.csv`.
- **Verification Example:** Student `STU0001` enrolls in `SEC01` (`CS101`) and `SEC02` (`CS102`), while `STU0005` withdraws from `SEC01`. Result: `valid_enrollment_count = 2` registrations, `unique_student_count = 1` unique student (among these two), `withdrawn_count = 1`.

---

## KPI 2 – Class Count (`class_count`)

- **Business Definition:** Number of active class sections opened for instruction.
- **Formula:** `COUNT(DISTINCT section_id)` where `section_status = 'Active'`.
- **Numerator / Denominator:** Count metric.
- **Grain:** `(course_id, semester_id)`, `(instructor_id, semester_id)`, `(faculty_id, semester_id)`.
- **Filtering Rules:** Strictly include `section_status = 'Active'`. `Cancelled` sections are excluded and tracked separately in `cancelled_class_count`.
- **Aggregation Method:** `SUM(class_count)` across disjoint `(course_id, semester_id)` or `section_id` rows, OR `COUNT(DISTINCT section_id)` on `dim_section` / `agg_section_kpi`.
- **Chapter 2 Extension (`Fig. 2.1` & `p. 40`):** Combine `class_count` with `avg_class_size = SUM(valid_enrollment_count) / SUM(class_count)` (`course_avg_class_size`, `faculty_avg_class_size` reference lines) to tell whether enrollment growth came from opening more sections or larger room allocations, and track instructor teaching load (`bi_instructor_overview`).
- **Missing Values:** Sections missing `section_id`, `course_id`, `instructor_id`, or `semester_id` are quarantined.
- **Verification Example:** `CRS001` opens `SEC01` (`Active`), `SEC02` (`Active`), and `SEC_CAN` (`Cancelled`). Result: `class_count = 2`, `cancelled_class_count = 1`.

---

## KPI 3 – Average Course Evaluation (`avg_rating` / `overall_avg_rating`)

- **Business Definition:** Mean Likert (1–5) student evaluation score for a question (`Q01`–`Q05`) or overall across all valid evaluation items (`OVERALL`).
- **Formula:** $\text{Average Rating} = \frac{\sum \text{valid ratings}}{\text{COUNT}(\text{valid ratings})}$
- **Numerator / Denominator:** Numerator = `rating_sum`; Denominator = `valid_rating_count`.
- **Grain:** `(section_id, question_id)`, `(course_id, semester_id, question_id)`, and section/course `OVERALL`.
- **Filtering Rules:** Include only `response_status = 'Valid'` and `rating` integers in `{1, 2, 3, 4, 5}` belonging to active `Enrolled` students. *(Note: Chapter 2 UC case uses a `1–8` scale; our project retains the Master Prompt's **Likert `1–5` scale** while providing Chapter 2 visual helper flags `is_recent_rating_period` and `is_latest_rating_period`.)*
- **Aggregation Method & Partial Responses:** Equal weight (`1.0`) per question (`Q1`–`Q5`). Partial responses (e.g., 3 of 5 questions answered) are retained at per-question level; overall multi-question scores use micro-level `SUM(rating_sum) / SUM(valid_rating_count)` across all answered valid items (`complete_response_count` is also reported for audit). **Never** take an unweighted mean of section averages!
- **Missing Values:** Missing or out-of-range (`0`, `6`, `4.5`, `N/A`) ratings are **never imputed**; invalid rows are quarantined and unanswered items are excluded from the denominator.
- **Verification Example:** `RSP01` gives `Q01=5, Q02=4`; `RSP02` (partial) gives `Q01=3`. Then `Q01 avg = (5+3)/2 = 4.0`, `Q02 avg = 4/1 = 4.0`, `overall_avg_rating = (5+4+3)/3 = 4.0`.

---

## KPI 4 – Faculty Benchmark (`faculty_benchmark`)

- **Business Definition:** Faculty-wide (Dept/Khoa) mean evaluation score for a specific question (or `OVERALL`) within the same semester.
- **Formula:** $\text{Faculty Benchmark}_{f, s, q} = \frac{\sum_{i \in (f,s,q)} \text{rating}_i}{\text{COUNT}_{i \in (f,s,q)}(\text{rating}_i)}$
- **Numerator / Denominator:** `rating_sum` / `valid_rating_count` at `(faculty_id, semester_id, question_id)` computed directly from `fact_survey_rating`.
- **Grain:** `(faculty_id, semester_id, question_id)` (including `OVERALL`).
- **Filtering Rules:** Same valid response/rating rules as KPI 3; must compare identical `equivalence_group_id` / `question_version`.
- **Aggregation Method:** Micro-level `SUM / COUNT` (weighted by response volume, preventing small sections from distorting the faculty average). **Never** `SUM` or `AVG` benchmark columns in BI visuals!
- **Missing Values:** Same as KPI 3 (no imputation).
- **Verification Example:** `CRS001` has `Q01` ratings `[5, 3]` (avg `4.0`) and `CRS002` in the same faculty has `[1]` (avg `1.0`). Micro Faculty Benchmark = `(5+3+1)/3 = 3.0` (not `(4.0+1.0)/2 = 2.5`).

---

## KPI 5 – Institution Benchmark (`institution_benchmark`)

- **Business Definition:** University-wide (College/Trường) mean evaluation score for a specific question (or `OVERALL`) within the same semester.
- **Formula:** $\text{Institution Benchmark}_{s, q} = \frac{\sum_{i \in (s,q)} \text{rating}_i}{\text{COUNT}_{i \in (s,q)}(\text{rating}_i)}$
- **Numerator / Denominator:** `rating_sum` / `valid_rating_count` at `(INST01, semester_id, question_id)`.
- **Grain:** `(semester_id, question_id)` (including `OVERALL`).
- **Filtering Rules / Aggregation / Missing:** Identical micro-level rules as KPI 4 across all active faculties.
- **Verification Example:** Sum of all valid `Q01` ratings across `FAC01 + FAC02 + FAC03` in `2024-2025-S1` divided by total count of valid `Q01` ratings in `2024-2025-S1`.

---

## KPI 6 – Benchmark Difference (`diff_vs_faculty`, `diff_vs_institution`)

- **Business Definition:** Signed performance gap between a course (or section) average rating and the Faculty or Institution benchmark in the same semester and question.
- **Formula:**
  - `diff_vs_faculty = course_avg_rating - faculty_benchmark`
  - `diff_vs_institution = course_avg_rating - institution_benchmark`
  - Supplementary leave-one-out (`_excl_course`) variants exclude the evaluated course's own ratings from the benchmark pool: $\text{Benchmark}_{\text{excl}} = \frac{\text{GroupSum} - \text{CourseSum}}{\text{GroupCount} - \text{CourseCount}}$.
- **Grain:** `(course_id, semester_id, question_id)` and `(section_id, question_id)`.
- **Interpretation:** `> 0` above benchmark, `< 0` below benchmark, `0` equal to benchmark. Note that standard benchmarks include the target course; large-enrollment courses affect their own faculty average slightly, which is why `_excl_course` columns are also exposed for analytical fairness.
- **Verification Example:** If `CRS001` `Q01 avg = 4.0` (2 ratings, sum 8) and `FAC01` `Q01 = 3.0` (3 ratings, sum 9), `diff_vs_faculty = 4.0 - 3.0 = +1.0`; `faculty_benchmark_excl_course = (9-8)/(3-2) = 1.0`, `diff_vs_faculty_excl_course = +3.0`.

---

## KPI 7 – Survey Response Rate (`response_rate_pct`)

- **Business Definition:** Percentage of survey-eligible enrolled students in active classes who submitted at least one valid survey response.
- **Formula:** $\text{Response Rate (\%)} = \frac{\text{COUNT(DISTINCT valid response\_id)}}{\text{survey\_eligible\_count}} \times 100$
- **Numerator / Denominator:** Numerator = `valid_response_count` (unique submitted surveys with `response_status = 'Valid'` and $\ge 1$ valid rating); Denominator = `survey_eligible_count` (`valid_enrollment_count`, i.e., `Enrolled` students in `Active` sections; `Withdrawn` students excluded).
- **Grain:** Computed at `section_id`, then rolled up by summing numerators and denominators to course/instructor/faculty/institution.
- **Filtering Rules:** **Never** count `fact_survey_rating` rows (which are ~5× higher); **never** take a simple average of section response rates.
- **Reliability Thresholds (`config/settings.yaml`):**
  - `is_low_response_alert = True` when `response_rate_pct < 40.0%` (non-response bias warning).
  - `meets_min_response_50pct = True` when `response_rate_pct >= 50.0%` (minimum response criterion cited in *Chapter 2*, p. 42, for University of Cincinnati Teaching Excellence lists).
- **Missing Values:** If `survey_eligible_count = 0`, rate is `NULL`.
- **Verification Example:** `SEC01` has 4 `Enrolled`, 1 `Withdrawn`, and 2 valid respondents (`RSP01`, `RSP02`): `response_rate_pct = 2 / 4 * 100 = 50.0%`. Combined with `SEC02` (`1 / 5 = 20.0%`), faculty rate = `(2+1)/(4+5)*100 = 33.33%` (not `35.0%`).

---

## KPI 8 – Course Completion Rate (`completion_rate_pct`) & Pass Rate (`pass_rate_*`)

- **Business Definition:** Share of eligible enrollments in completed semesters that finished the course with a recorded final grade (`Completed`), strictly distinguished from **Pass Rate** (`final_grade >= 4.0`).
- **Formula:**
  - $\text{Completion Rate (\%)} = \frac{\text{completed\_count}}{\text{completion\_eligible\_count}} \times 100$
  - $\text{Pass Rate (among Completed)} = \frac{\text{passed\_count}}{\text{completed\_count}} \times 100$
- **State Distinction:**
  1. `Completed` (`is_completed = 1`): finished course & has valid `final_grade` (includes `F`!).
  2. `Passed` (`is_passed = 1`): `Completed` AND `final_grade >= 4.0`.
  3. `Incomplete`: remained `Enrolled` but did not finish / missing final grade (`final_grade` is `NULL`).
  4. `Withdrawn`: withdrew after add/drop (`enrollment_status = 'Withdrawn'`, `final_grade` is `NULL`).
  5. `In_Progress`: `Ongoing` semester (`is_completion_eligible = 0`, `completion_rate_pct = NULL` so ongoing classes are excluded from historical comparisons).
- **Verification Example:** `SEC01` (`Completed` semester) has 3 `Completed` (`9.0`, `7.0`, `3.0`), 1 `Incomplete`, 1 `Withdrawn`. Result: `completion_eligible_count = 5`, `completed_count = 3` (`60.0%`), `passed_count = 2` (`66.67%` of completed, `40.0%` of eligible).

---

## KPI 9 – Capacity Utilization (`capacity_utilization_pct`)

- **Business Definition:** Percentage of classroom seats occupied by valid enrolled students.
- **Formula:** $\text{Capacity Utilization (\%)} = \frac{\text{valid\_enrollment\_count}}{\text{room\_capacity}} \times 100$
- **Grain:** `section_id`, aggregated upward via `SUM(valid_enrollment_count) / SUM(total_room_capacity) * 100`.
- **Filtering Rules:** Active sections only; `room_capacity > 0`. **Values exceeding 100% are NEVER clipped**, and trigger `is_over_capacity = True` (`> 100%`) alongside `is_near_capacity = True` (`90%–100%`).
- **Verification Example:** `SEC02` has 5 valid enrollments and `room_capacity = 4` → `capacity_utilization_pct = 125.0%`, `remaining_seats = -1`, `utilization_status = 'Over Capacity (>100%)'`.

---

## KPI 10 – Grade Distribution (`student_count`, `grade_share_pct`)

- **Business Definition:** Distribution of academic grades across categories `A, B, C, D, F` strictly for `Completed` enrollments (never mixed with Likert 1–5 ratings).
- **Demo Scale Thresholds (`config/settings.yaml`):**
  - `A`: `8.5 <= grade <= 10.0` (Pass)
  - `B`: `7.0 <= grade < 8.5` (Pass)
  - `C`: `5.5 <= grade < 7.0` (Pass)
  - `D`: `4.0 <= grade < 5.5` (Pass)
  - `F`: `0.0 <= grade < 4.0` (Fail, still `Completed`)
- **Formula:** $\text{Grade Share (\%)} = \frac{\text{student\_count}_g}{\text{graded\_total}} \times 100$
- **Reconciliation Rule:** $\sum_{g \in \{A,B,C,D,F\}} \text{student\_count}_g = \text{completed\_count}$.

---

## KPI 11 – Enrollment Trend (`abs_change_*`, `pct_change_*`, `is_abnormal_drop_alert`)

- **Business Definition:** Longitudinal enrollment progression across chronological semesters (`semester_order`) at Course and Faculty grains.
- **Formulas:**
  - $\text{Prev Semester \% Change} = \frac{E_t - E_{t-1}}{E_{t-1}} \times 100$ (only when $E_{t-1} > 0$, else `NULL`)
  - $\text{YoY Same-Semester \% Change} = \frac{E_t - E_{t-2}}{E_{t-2}} \times 100$ (only when $E_{t-2} > 0$, else `NULL`)
  - `is_abnormal_drop_alert = True` if either % change $\le -15.0\%$.
- **Verification Example:** Course `CS204` drops from `116` (`2022-2023-S1`) to `96` (`2022-2023-S2`), `abs_change_vs_prev_sem = -20`, `pct_change_vs_prev_sem = -17.24%` → triggers `is_abnormal_drop_alert = True`.

