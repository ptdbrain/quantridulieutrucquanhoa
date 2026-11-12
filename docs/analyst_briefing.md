# Analyst Briefing Note for Member 3 (Business Analyst & Presenter)

> **Scope of this original briefing:** The demo datasets, metrics, trends, and anomalies discussed below are **100% SYNTHETIC** (`seed=42`). Never present them as actual historical records of a real university. The separate HUST public-data delivery has its own [analyst briefing](hust_delivery/member3_analyst_briefing.md).

---

## 1. Dataset Scope & Coverage

- **Simulated Institution:** `INST01` (*Trường Đại học Mô phỏng Công nghệ & Kinh tế (Demo)*)
- **Academic Years & Semesters (6 Completed Semesters):**
  - `2022-2023`: `2022-2023 HK1` (`2022-2023-S1`), `2022-2023 HK2` (`2022-2023-S2`)
  - `2023-2024`: `2023-2024 HK1` (`2023-2024-S1`), `2023-2024 HK2` (`2023-2024-S2`)
  - `2024-2025`: `2024-2025 HK1` (`2024-2025-S1`), `2024-2025 HK2` (`2024-2025-S2`)
- **Organizational & Curriculum Entities:**
  - **3 Faculties:** Khoa Công nghệ Thông tin (`FAC01`), Khoa Kinh tế & Quản trị (`FAC02`), Khoa Kỹ thuật & Công nghệ (`FAC03`)
  - **20 Courses** (7 in `FAC01`, 7 in `FAC02`, 6 in `FAC03`)
  - **18 Instructors** (6 per faculty)
  - **267 Active Sections** (+ 2 `Cancelled` sections excluded from active KPIs)
  - **1,200 Synthetic Students**, **10,674 valid enrollments** (+ 699 withdrawn enrollments in active sections), **7,969 valid survey responses**, **39,537 valid Likert ratings** across 5 questions (`Q1`–`Q5`).

---

## 2. Analyzable KPIs & Benchmark Interpretation

1. **Enrollment & Class Count (`KPI 1, 2, 11`):** Track demand shifts across semesters (`prev_semester_enrollment`, `yoy_same_sem_enrollment`, `pct_change_*`) and distinguish total course registrations (`valid_enrollment_count`) from unique student headcount (`unique_student_count`).
2. **Evaluations vs Benchmarks (`KPI 3, 4, 5, 6`):**
   - **Faculty Benchmark (`Dept` level):** Micro-weighted mean rating of all valid survey items across the same faculty, semester, and question.
   - **Institution Benchmark (`College/University` level):** Micro-weighted mean rating across the entire simulated university in that semester and question.
   - **Benchmark Difference (`diff_vs_faculty`, `diff_vs_institution`):** Negative values indicate underperformance relative to peers. Supplementary leave-one-out (`_excl_course`) benchmarks are also provided to eliminate self-influence for large courses.
3. **Survey Reliability (`KPI 7`):** Low Response Rate (`< 40%`) warns analysts not to over-interpret extreme evaluation averages based on very small samples.
4. **Academic Outcomes (`KPI 8, 10`):** Completion Rate (`Completed / Eligible`) is kept strictly separate from Pass Rate (`Passed / Completed`) and Grade Distribution (`A, B, C, D, F` on the demo 10-point scale).
5. **Resource Efficiency (`KPI 9`):** Capacity Utilization highlights both underutilized classes and overcrowded sections exceeding 100% (`is_over_capacity`).

---

## 3. Intentional Synthetic Scenarios to Highlight in Storytelling

You can use the dashboard to verify detection of these 5 deliberately engineered scenarios (explicitly labeled as demo validation cases):

1. **Abnormal Enrollment Drop (`CS204` – *Kiến trúc Máy tính & Hệ nhúng*):** Enrollment drops monotonically from `116` (`2022-2023 HK1`) → `96` → `76` → `55` → `39` → `24` (`2024-2025 HK2`), triggering `is_abnormal_drop_alert` for 5 consecutive semesters while opened sections shrink from `3` to `1`.
2. **Consistently Below-Benchmark Course (`EC305` – *Kinh tế Lượng Ứng dụng*):** Evaluates `2.86–3.24` (`OVERALL`) vs `3.94–4.08` `FAC02` Faculty and `4.06–4.15` Institution benchmarks (`-0.83` to `-1.16` vs Faculty), driven particularly by weak scores in `2024-2025-S2` on `Q5` (`2.60`, `-1.33` vs Faculty) and `Q3` (`2.68`, `-1.17`).
3. **Low Survey Response Alerts (`EN102` in `2023-2024 HK2` / `2024-2025 HK1`; `CS301` in `2024-2025 HK2`):** 7 sections drop to `8.82%–27.50%` (lowest: `SEC0213 EN102` at `8.82%`, `3/34`; flagged by `is_low_response_alert`), illustrating potential non-response bias.
4. **Near-Max & Over-Capacity Bottlenecks (`CS101` & `EC101`):** High-demand foundational courses exhibit multiple sections at `93.88%–97.56%` capacity and 3 sections exceeding `100%` (`SEC0224 CS101` `106.06%`, `SEC0134 CS101` `103.33%`, `SEC0239 EC101` `101.96%`, `is_over_capacity = True`), demonstrating room-allocation pressure.
5. **Skewed Grade Distribution (`EN203` vs `CS401`):** `EN203` (*Cơ học Kỹ thuật*) exhibits `30.85%` `D` + `20.91%` `F` (`39` withdrawn, `29` incomplete), whereas `CS401` (*Đồ án Chuyên ngành CNTT*) concentrates in `44.27%` `A` + `50.64%` `B` (`0%` `D`/`F`).

---

## 4. Analytical Framing Aligned with Chapter 2 & Limitations

- **Core Chapter 2 Decision Questions (*The Big Book of Dashboards*, pp. 40–42):** Frame dashboard storytelling around Chapter 2's three core academic questions:
  1. *Are students signing up for the course, and is growth driven by larger class sizes (`avg_class_size`) or more opened sections (`class_count`)?* (See `CS204` dropping `116 → 24` and shrinking `3 → 1` sections vs high-demand `CS101`/`EC101` hitting `>100%` capacity.)
  2. *Are students rating the course/instructor well compared to peers in the Faculty (Dept) and Institution (College)?* (See `EC305` scoring `-0.83` to `-1.16` below `FAC02` overall and `-1.33` on `Q5`.)
  3. *Are survey results reliable (`meets_min_response_50pct` ≥ 50% Chapter 2 excellence criterion vs `is_low_response_alert` < 40%), and do completion/grade distributions reveal hidden friction (`EN203` vs `CS401`)?*
- **Chapter 2 Verified Mapping:** `Faculty` (*Khoa*) corresponds to Chapter 2's **Department (`BANA`)**, `Institution` (`INST01`) corresponds to **College**, and `is_recent_rating_period` highlights the latest 2 rated semesters cleanly. **Adapted differences:** This project uses **Likert 1–5** (per team brief & Master Prompt) instead of University of Cincinnati's `1–8` scale, and all 6 semesters have finalized survey ratings.
- **Synthetic Origin & Demo Grade Scale:** Results validate dashboard logic and analytical storytelling only; never present simulated scenarios as actual university policy findings. Letter grade bands (`A >= 8.5` .. `F < 4.0`) reflect standard Vietnamese 10-point credit conventions.

