# Data Quality Report (Before & After ETL)

> **Data Classification:** SYNTHETIC DEMO DATA (`seed=42`)
> **Generated At (UTC):** 2026-11-09 10:22:12 UTC

## 1. Executive Summary

- **Total Raw Records Extracted:** 60,475
- **Total Clean Records Retained:** 60,401
- **Total Quarantined (Rejected) Records:** 74
- **Total Normalized / Derived Fields:** 578
- **Automated 6-Dimension DQ Checks:** 22/22 PASSED (`overall_passed=True`)
- **SQL Integrity Checks:** ALL PASSED (0 violations)
- **SQL vs Python KPI Reconciliation:** 100% RECONCILED

## 2. Raw Extraction vs Clean vs Quarantine Reconciliation

| Entity | Raw Rows | Raw Null Cells | Clean Rows | Quarantined Rows | Normalized Fields | Clean + Quarantined == Raw |
|---|---:|---:|---:|---:|---:|:---:|
| `faculties` | 3 | 0 | 3 | 0 | 0 | YES |
| `instructors` | 18 | 0 | 18 | 0 | 0 | YES |
| `courses` | 22 | 0 | 20 | 2 | 3 | YES |
| `semesters` | 6 | 1 | 6 | 0 | 1 | YES |
| `students` | 1,200 | 0 | 1,200 | 0 | 0 | YES |
| `sections` | 271 | 0 | 269 | 2 | 21 | YES |
| `survey_questions` | 5 | 0 | 5 | 0 | 0 | YES |
| `enrollments` | 11,407 | 1,962 | 11,374 | 33 | 284 | YES |
| `survey_responses` | 7,983 | 1 | 7,969 | 14 | 239 | YES |
| `survey_ratings` | 39,560 | 1 | 39,537 | 23 | 30 | YES |

## 3. Quarantine (Rejected Rows) Breakdown by Rule

| Entity | Rejection Reason | Quarantined Count | Quarantine File |
|---|---|---:|---|
| `courses` | `FK_MISSING_FACULTY` | 1 | `data/rejected/rejected_courses.csv` |
| `courses` | `INVALID_CREDITS_VALUE` | 1 | `data/rejected/rejected_courses.csv` |
| `sections` | `FK_MISSING_SEMESTER` | 1 | `data/rejected/rejected_sections.csv` |
| `sections` | `INVALID_ROOM_CAPACITY` | 1 | `data/rejected/rejected_sections.csv` |
| `enrollments` | `CANCELLED_SECTION_ENROLLMENT` | 1 | `data/rejected/rejected_enrollments.csv` |
| `enrollments` | `COMPLETED_MISSING_FINAL_GRADE` | 1 | `data/rejected/rejected_enrollments.csv` |
| `enrollments` | `DUPLICATE_BUSINESS_KEY_STUDENT_SECTION` | 10 | `data/rejected/rejected_enrollments.csv` |
| `enrollments` | `DUPLICATE_PRIMARY_KEY` | 15 | `data/rejected/rejected_enrollments.csv` |
| `enrollments` | `FK_MISSING_SECTION` | 1 | `data/rejected/rejected_enrollments.csv` |
| `enrollments` | `FK_MISSING_STUDENT` | 1 | `data/rejected/rejected_enrollments.csv` |
| `enrollments` | `GRADE_OUT_OF_RANGE` | 2 | `data/rejected/rejected_enrollments.csv` |
| `enrollments` | `MISSING_REQUIRED_FIELD` | 2 | `data/rejected/rejected_enrollments.csv` |
| `survey_responses` | `DUPLICATE_PRIMARY_KEY` | 10 | `data/rejected/rejected_survey_responses.csv` |
| `survey_responses` | `INVALID_DATE_FORMAT` | 1 | `data/rejected/rejected_survey_responses.csv` |
| `survey_responses` | `MISSING_REQUIRED_FIELD` | 1 | `data/rejected/rejected_survey_responses.csv` |
| `survey_responses` | `UNELIGIBLE_OR_NON_ENROLLED_RESPONDENT` | 2 | `data/rejected/rejected_survey_responses.csv` |
| `survey_ratings` | `DUPLICATE_RESPONSE_QUESTION` | 15 | `data/rejected/rejected_survey_ratings.csv` |
| `survey_ratings` | `FK_MISSING_OR_REJECTED_RESPONSE` | 2 | `data/rejected/rejected_survey_ratings.csv` |
| `survey_ratings` | `FK_MISSING_QUESTION` | 1 | `data/rejected/rejected_survey_ratings.csv` |
| `survey_ratings` | `INVALID_LIKERT_RATING` | 5 | `data/rejected/rejected_survey_ratings.csv` |

## 4. Six-Dimension Data Quality Test Suite

| Dimension | Check Name | Status | Expected | Actual | Failed Count |
|---|---|:---:|---|---|---:|
| Completeness | Zero NULL primary keys across Star Schema | PASS | 0 | 0 | 0 |
| Completeness | Completed enrollments have non-null final_grade | PASS | 0 missing | 0 missing | 0 |
| Completeness | Zero NULL ratings in fact_survey_rating | PASS | 0 | 0 | 0 |
| Uniqueness | Unique primary keys across all 10 tables | PASS | 0 duplicates | 0 | 0 |
| Uniqueness | Unique (student_id, section_id) in fact_enrollment | PASS | 0 duplicates | 0 | 0 |
| Uniqueness | Unique (student_id, section_id) in fact_survey_response | PASS | 0 duplicates | 0 | 0 |
| Uniqueness | Unique (response_id, question_id) in fact_survey_rating | PASS | 0 duplicates | 0 | 0 |
| Validity | Clean Likert ratings strictly within [1, 5] | PASS | 0 invalid | 0 | 0 |
| Validity | Clean final_grade values strictly within [0.0, 10.0] | PASS | 0 invalid | 0 | 0 |
| Validity | All sections have positive room_capacity > 0 | PASS | 0 invalid | 0 | 0 |
| Validity | Section response_rate_pct within [0, 100] | PASS | 0 out-of-bounds | 0 | 0 |
| Validity | Section completion_rate_pct within [0, 100] | PASS | 0 out-of-bounds | 0 | 0 |
| Consistency | grade_category matches final_grade scale | PASS | 0 mismatches | 0 | 0 |
| Consistency | is_passed flag matches pass_threshold | PASS | 0 mismatches | 0 | 0 |
| Consistency | Valid survey responses <= eligible students per section | PASS | 0 violations | 0 | 0 |
| Referential Integrity | Zero orphan foreign keys across Star Schema | PASS | 0 orphans | 0 | 0 |
| Referential Integrity | All survey responses belong to active enrolled students | PASS | 0 ineligible | 0 | 0 |
| Accuracy & Reconciliation | Row accounting: clean + rejected == raw (all tables) | PASS | 0 mismatched tables | 0 | 0 |
| Accuracy & Reconciliation | Grade distribution sum == Completed enrollments | PASS | 10467 | 10467 | 0 |
| Accuracy & Reconciliation | Class count consistent (dim_section == section == course_sem) | PASS | 267 | sec=267, course_sem=267 | 0 |
| Accuracy & Reconciliation | No double counting across enrollment rollups | PASS | 10674 | sec=10674, cs=10674, fs=10674 | 0 |
| Accuracy & Reconciliation | Institution OVERALL benchmark reconciles with micro ratings | PASS | 0 diffs > 1e-4 | 0 | 0 |

## 5. SQL Integrity Assertions (`sql/validation_queries.sql`)

| SQL Check Name | Violation Count | Status |
|---|---:|:---:|
| `invalid_likert_ratings` | 0 | PASS |
| `invalid_final_grades` | 0 | PASS |
| `ineligible_survey_responses` | 0 | PASS |
| `cancelled_section_enrollments` | 0 | PASS |
| `response_rate_over_100` | 0 | PASS |
| `grade_distribution_reconciliation` | 0 | PASS |
| `enrollment_sum_reconciliation` | 0 | PASS |

## 6. SQL vs Python KPI Reconciliation (`sql/benchmark_queries.sql`)

| KPI Query | Rows Compared | Max Absolute Diff | Reconciled |
|---|---:|---:|:---:|
| `1_total_enrollment` | 6 | 0.0 | YES |
| `2_class_count` | 18 | 0.0 | YES |
| `3_response_rate` | 120 | 0.0 | YES |
| `4_completion_and_pass_rate` | 120 | 0.0 | YES |
| `5_average_rating` | 600 | 0.0001 | YES |
| `6_faculty_benchmark` | 90 | 0.0001 | YES |
| `7_institution_benchmark` | 30 | 0.0 | YES |
| `8_capacity_utilization` | 267 | 0.0 | YES |
| `9_grade_distribution` | 515 | 0.0 | YES |

## 7. BI-Ready Output Row Counts

| BI Dataset | Rows | Columns |
|---|---:|---:|
| `bi_course_overview.csv` | 120 | 43 |
| `bi_survey_comparison.csv` | 720 | 33 |
| `bi_section_survey_comparison.csv` | 1,602 | 29 |
| `bi_grade_distribution.csv` | 600 | 15 |
| `bi_section_grade_distribution.csv` | 1,335 | 18 |
| `bi_capacity_overview.csv` | 267 | 24 |
| `bi_section_performance.csv` | 267 | 45 |
| `bi_enrollment_trends.csv` | 120 | 22 |
| `bi_instructor_overview.csv` | 108 | 31 |
