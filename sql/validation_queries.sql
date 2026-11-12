-- =============================================================================
-- SQL Integrity & Reconciliation Validation Queries (SQLite 3)
-- Every query returns violation counts; all must equal 0 in a valid warehouse.
-- =============================================================================

-- [CHECK: invalid_likert_ratings]
SELECT COUNT(*) AS violation_count
FROM fact_survey_rating
WHERE rating < 1 OR rating > 5 OR rating IS NULL;

-- [CHECK: invalid_final_grades]
SELECT COUNT(*) AS violation_count
FROM fact_enrollment
WHERE (completion_status = 'Completed' AND final_grade IS NULL)
   OR (final_grade IS NOT NULL AND (final_grade < 0.0 OR final_grade > 10.0));

-- [CHECK: ineligible_survey_responses]
SELECT COUNT(*) AS violation_count
FROM fact_survey_response sr
LEFT JOIN fact_enrollment fe
  ON sr.student_id = fe.student_id
 AND sr.section_id = fe.section_id
 AND fe.is_valid_enrollment = 1
WHERE fe.enrollment_id IS NULL;

-- [CHECK: cancelled_section_enrollments]
SELECT COUNT(*) AS violation_count
FROM fact_enrollment fe
INNER JOIN dim_section sec ON fe.section_id = sec.section_id
WHERE sec.section_status = 'Cancelled';

-- [CHECK: response_rate_over_100]
SELECT COUNT(*) AS violation_count
FROM agg_section_kpi
WHERE valid_response_count > survey_eligible_count;

-- [CHECK: grade_distribution_reconciliation]
SELECT
    ABS(
        (SELECT COUNT(*) FROM fact_enrollment WHERE completion_status = 'Completed')
        - (SELECT COALESCE(SUM(student_count), 0) FROM agg_grade_distribution)
    ) AS violation_count;

-- [CHECK: enrollment_sum_reconciliation]
SELECT
    ABS(
        (SELECT COUNT(*) FROM fact_enrollment WHERE is_valid_enrollment = 1)
        - (SELECT COALESCE(SUM(valid_enrollment_count), 0) FROM agg_course_semester)
    ) AS violation_count;

