# Synthetic Data Generation Methodology & Scenarios

> **IMPORTANT DISCLAIMER:** All datasets in this project are **100% SYNTHETIC** and generated deterministically by [`src/generate_data.py`](../src/generate_data.py) using a fixed random seed (`seed=42`). They exist solely to test, validate, and demonstrate the ETL pipeline and BI dashboard capabilities—never present synthetic findings as real university statistics.

## 1. Source Discovery & Evaluation Rationale ("Tìm nguồn dữ liệu")

Before generating synthetic data, we audited both the local workspace and relevant open/public datasets against our 9-entity relational schema and 11 required KPIs:

1. **Local Workspace Audit:** The workspace contains the project specification (`s.md`) and the full reference book PDF (*The Big Book of Dashboards*, Chapter 2, pp. 38–46). No real institutional CSV/Excel transactional exports (student enrollments, room capacities, academic grades, or survey microdata) exist in the workspace.
2. **Candidate Open Source #1 — *The Big Book of Dashboards*, Chapter 2 ("Course Metrics Dashboard", pp. 38–46):**
   - *Origin:* Steve Wexler, Jeffrey A. Shaffer, Andy Cotgreave (University of Cincinnati Lindner College of Business case study — course `BANA6037`, sections `001`/`002`, Instructor Shaffer).
   - *Assessment:* Directly defines our dashboard visual blueprint (`Figs. 2.1–2.8`), 3-tier hierarchy (`Course/Section` vs `Department/Faculty` vs `College/Institution`), `>= 50%` survey response rule (p. 42), recent-period Blue highlight (`is_recent_rating_period`, p. 44), and instructor course load tracking (p. 40). However, as a visualization textbook case study using a `1–8` rating scale, it does not supply raw multi-semester student-level microdata, classroom capacities, academic grade records, or the **1–5 Likert scale** mandated by `s.md` and the Master Prompt.
3. **Candidate Open Source #2 — Kaggle / UCI *Turkiye Student Evaluation Dataset*:**
   - *Origin:* Gazi University, Ankara (`5,820` survey rows across `Q1`–`Q28` Likert `1–5` items plus `instr`, `class`, `nb.repeat`, `attendance`, `difficulty`).
   - *Assessment:* Useful as structural confirmation of university Likert `1–5` student course evaluation items, **unsuitable as the sole pipeline source** because it lacks multi-year academic semester timelines (`semester_id`), faculty hierarchy (`faculty_id`), classroom `room_capacity`, enrollment/withdrawal status (required for Response Rate denominators and Completion Rate), and numeric/letter grades (`final_grade`, `grade_category`).
4. **Architectural Decision:**
   - Per project rules, no external online download dependency is required at runtime, and no real university data is fabricated or misrepresented.
   - We built a relational, business-logic-driven synthetic generator (`src/generate_data.py`) seeded deterministically (`numpy.random.default_rng(42)`), while supporting `--mode existing` in `src/extract.py` (`read_tabular_file`) so real institutional `.csv` or `.xlsx` tables conforming to `EXPECTED_RAW_SCHEMAS` can replace synthetic inputs at any time.

## 2. Scale & Structural Logic

- **Institution:** `INST01` (*Trường Đại học Mô phỏng Công nghệ & Kinh tế (Demo)*)
- **Academic Timeline:** 3 consecutive academic years (`2022-2023`, `2023-2024`, `2024-2025`), 2 semesters per year = **6 completed semesters** (`2022-2023-S1` through `2024-2025-S2`).
- **Faculties (3):**
  - `FAC01`: Khoa Công nghệ Thông tin (7 courses)
  - `FAC02`: Khoa Kinh tế & Quản trị (7 courses)
  - `FAC03`: Khoa Kỹ thuật & Công nghệ (6 courses)
- **Instructors:** 18 instructors (6 per faculty), each assigned a latent teaching effect parameter influencing evaluation scores across classes and semesters.
- **Students:** 1,200 synthetic students (`STU0001`–`STU1200`), 80% taking courses within their major faculty and 20% cross-faculty electives.
- **Sections:** 1–3 `Active` sections per course per semester scaled dynamically by course enrollment demand, plus 2 intentionally `Cancelled` sections (`SEC0268`, `SEC0269`) for KPI 2 filtering tests.
- **Survey Instrument:** 5 Likert 1–5 questions (`Q01`–`Q05`, version `v1.0`, equivalence groups `EQ_Q1_V1`–`EQ_Q5_V1`), with distinct per-question baseline offsets (`Q01`/`Q04` higher, `Q03` lower) and ~2.5% partial responses (3–4 of 5 questions answered).

## 3. Intentional Synthetic Scenarios (For Dashboard & Analyst Validation)

| # | Scenario | Target Entities | Exact Signal Observed (`seed=42`) |
|---|---|---|---|
| 1 | **Sustained Enrollment Decline** | `CS204` (`CRS004`, *Kiến trúc Máy tính & Hệ nhúng*) | Drops steadily across all 6 semesters: `116 → 96 → 76 → 55 → 39 → 24` (`-17.24%` to `-38.46%` QoQ), scaling sections down from `3 → 1` and triggering `is_abnormal_drop_alert = True` for 5 consecutive semesters. |
| 2 | **Below-Benchmark Course Evaluation** | `EC305` (`CRS013`, *Kinh tế Lượng Ứng dụng*) | Scores `2.86–3.24` (`OVERALL`) vs `3.94–4.08` `FAC02` Faculty and `4.06–4.15` Institution benchmarks (`-0.83` to `-1.16` vs Faculty), with weakest scores in `2024-2025-S2` on `Q5` (`2.60`, `-1.33` vs Faculty) and `Q3` (`2.68`, `-1.17`). |
| 3 | **Low Survey Response Rate Sections** | `EN102` (`2023-2024-S2`, `2024-2025-S1`) and `CS301` (`2024-2025-S2`) | 7 sections fall in `8.82%–27.50%` (e.g. `SEC0213 EN102` at `8.82%`, `3/34`) vs `<40%` threshold and `~75%` institutional norm; all 7 trigger `is_low_response_alert = True`. |
| 4 | **Near-Max & Over-Capacity Rooms** | High-demand `CS101` & `EC101` sections | 3 over-capacity sections (`SEC0224 CS101` `106.06%`, `SEC0134 CS101` `103.33%`, `SEC0239 EC101` `101.96%`) plus multiple near-capacity (`93.88%–97.56%`) sections, testing unclipped KPI 9 calculation. |
| 5 | **Distinct Grade Distributions** | `EN203` (*Cơ học Kỹ thuật*) vs `CS401` (*Đồ án Chuyên ngành CNTT*) | `EN203` shows heavy `D` (`30.85%`) and `F` (`20.91%`) concentration (`39` withdrawn, `29` incomplete), whereas `CS401` concentrates in `A` (`44.27%`) and `B` (`50.64%`) with `0%` `D`/`F`. |

## 4. Controlled Dirty Data Injection (ETL Stress Testing)

When `dirty_injection.enabled = true`, `generate_data.py` injects deterministic raw defects into `data/raw/` to verify before/after cleaning:
- **Recoverable Format Noise:** Mixed course code casing/hyphens (`" cs-101 "`, `"ec 101"`), non-canonical semester strings (`"HK1 2022-2023"`, `"Fall 2023"`, `"2023/2024 - Kỳ 2"`), mixed date formats (`"04/09/2023"`, `"15/01/2023 14:22"`, `"Jan 10, 2024 16:05"`), comma-decimal grades (`" 8,5 "`), missing derivable `semester_label` & `grade_category`, and whitespace-padded valid Likert strings (`" 4 "`, `"5.0"`).
- **Quarantine Defects (Never Imputed / Never Silently Dropped):** Missing primary/foreign keys, `Completed` rows missing `final_grade`, out-of-range grades (`12.5`, `-1.5`), invalid credits (`0`) / negative `room_capacity` (`-10`), exact PK duplicates & `(student_id, section_id)` / `(response_id, question_id)` duplicates, invalid Likert scores (`0`, `6`, `-1`, `4.5`, `"N/A"`), enrollments in `Cancelled` sections, and surveys submitted by `Withdrawn` or non-enrolled students (with cascade quarantine to orphan ratings).

Full provenance metadata is saved alongside raw files at `data/raw/provenance.json`.

