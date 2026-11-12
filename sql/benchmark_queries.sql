-- =============================================================================
-- SQL KPI & Benchmark Validation Queries (SQLite 3)
-- Database: data/warehouse/university_teaching.sqlite
-- Purpose: Independently compute all core KPIs from Star Schema fact/dimension
--          tables to reconcile against Python ETL aggregates.
-- =============================================================================

-- [QUERY: total_enrollment_and_unique_students]
-- KPI 1: Valid enrollments vs distinct students per semester
SELECT
    s.semester_id,
    s.semester_label,
    COUNT(DISTINCT CASE WHEN fe.is_valid_enrollment = 1 THEN fe.enrollment_id END) AS valid_enrollment_count,
    COUNT(DISTINCT CASE WHEN fe.is_valid_enrollment = 1 THEN fe.student_id END)    AS unique_student_count,
    COUNT(DISTINCT CASE WHEN fe.enrollment_status = 'Withdrawn' THEN fe.enrollment_id END) AS withdrawn_count
FROM dim_semester s
LEFT JOIN fact_enrollment fe ON fe.semester_id = s.semester_id
GROUP BY s.semester_id, s.semester_label, s.semester_order
ORDER BY s.semester_order;

-- [QUERY: class_count_by_faculty_semester]
-- KPI 2: Active class count vs cancelled sections
SELECT
    sec.semester_id,
    sec.faculty_id,
    COUNT(DISTINCT CASE WHEN sec.section_status = 'Active' THEN sec.section_id END)    AS class_count,
    COUNT(DISTINCT CASE WHEN sec.section_status = 'Cancelled' THEN sec.section_id END) AS cancelled_class_count
FROM dim_section sec
GROUP BY sec.semester_id, sec.faculty_id
ORDER BY sec.semester_id, sec.faculty_id;

-- [QUERY: survey_response_rate_by_course_semester]
-- KPI 7: Response rate computed cleanly by separating enrollment & response aggregations (no fan-out join!)
WITH enr_cs AS (
    SELECT
        course_id,
        semester_id,
        COUNT(DISTINCT CASE WHEN is_valid_enrollment = 1 THEN enrollment_id END) AS survey_eligible_count
    FROM fact_enrollment
    GROUP BY course_id, semester_id
),
rsp_cs AS (
    SELECT
        course_id,
        semester_id,
        COUNT(DISTINCT CASE WHEN response_status = 'Valid' THEN response_id END) AS valid_response_count
    FROM fact_survey_response
    GROUP BY course_id, semester_id
)
SELECT
    e.course_id,
    e.semester_id,
    e.survey_eligible_count,
    COALESCE(r.valid_response_count, 0) AS valid_response_count,
    ROUND(
        CASE WHEN e.survey_eligible_count > 0
             THEN 100.0 * COALESCE(r.valid_response_count, 0) / e.survey_eligible_count
             ELSE NULL END,
        2
    ) AS response_rate_pct
FROM enr_cs e
LEFT JOIN rsp_cs r
  ON e.course_id = r.course_id AND e.semester_id = r.semester_id
ORDER BY e.semester_id, e.course_id;

-- [QUERY: completion_and_pass_rate_by_course_semester]
-- KPI 8: Completion rate vs Pass rate (Completed semesters only)
SELECT
    fe.course_id,
    fe.semester_id,
    SUM(fe.is_completion_eligible) AS completion_eligible_count,
    SUM(fe.is_completed)           AS completed_count,
    SUM(fe.is_passed)              AS passed_count,
    ROUND(
        CASE WHEN SUM(fe.is_completion_eligible) > 0
             THEN 100.0 * SUM(fe.is_completed) / SUM(fe.is_completion_eligible)
             ELSE NULL END,
        2
    ) AS completion_rate_pct,
    ROUND(
        CASE WHEN SUM(fe.is_completed) > 0
             THEN 100.0 * SUM(fe.is_passed) / SUM(fe.is_completed)
             ELSE NULL END,
        2
    ) AS pass_rate_among_completed_pct
FROM fact_enrollment fe
GROUP BY fe.course_id, fe.semester_id
ORDER BY fe.semester_id, fe.course_id;

-- [QUERY: course_average_rating_per_question]
-- KPI 3: Course average rating per question (micro-level SUM / COUNT)
SELECT
    r.course_id,
    r.semester_id,
    r.question_id,
    SUM(r.rating) AS rating_sum,
    COUNT(r.rating) AS valid_rating_count,
    ROUND(CAST(SUM(r.rating) AS REAL) / COUNT(r.rating), 4) AS course_avg_rating
FROM fact_survey_rating r
INNER JOIN fact_survey_response sr ON sr.response_id = r.response_id
WHERE sr.response_status = 'Valid'
GROUP BY r.course_id, r.semester_id, r.question_id
ORDER BY r.semester_id, r.course_id, r.question_id;

-- [QUERY: faculty_benchmark_per_question]
-- KPI 4: Faculty benchmark per question and semester from micro-level ratings
SELECT
    r.faculty_id AS scope_id,
    r.semester_id,
    r.question_id,
    SUM(r.rating) AS rating_sum,
    COUNT(r.rating) AS valid_rating_count,
    ROUND(CAST(SUM(r.rating) AS REAL) / COUNT(r.rating), 4) AS benchmark_avg_rating
FROM fact_survey_rating r
INNER JOIN fact_survey_response sr ON sr.response_id = r.response_id
WHERE sr.response_status = 'Valid'
GROUP BY r.faculty_id, r.semester_id, r.question_id
ORDER BY r.faculty_id, r.semester_id, r.question_id;

-- [QUERY: institution_benchmark_per_question]
-- KPI 5: Institution benchmark per question and semester from micro-level ratings
SELECT
    'INST01' AS scope_id,
    r.semester_id,
    r.question_id,
    SUM(r.rating) AS rating_sum,
    COUNT(r.rating) AS valid_rating_count,
    ROUND(CAST(SUM(r.rating) AS REAL) / COUNT(r.rating), 4) AS benchmark_avg_rating
FROM fact_survey_rating r
INNER JOIN fact_survey_response sr ON sr.response_id = r.response_id
WHERE sr.response_status = 'Valid'
GROUP BY r.semester_id, r.question_id
ORDER BY r.semester_id, r.question_id;

-- [QUERY: capacity_utilization_by_section]
-- KPI 9: Capacity utilization per Active section (unclipped >100%)
WITH sec_enr AS (
    SELECT
        section_id,
        COUNT(DISTINCT CASE WHEN is_valid_enrollment = 1 THEN enrollment_id END) AS valid_enrollment_count
    FROM fact_enrollment
    GROUP BY section_id
)
SELECT
    sec.section_id,
    sec.course_id,
    sec.semester_id,
    sec.room_capacity,
    COALESCE(e.valid_enrollment_count, 0) AS valid_enrollment_count,
    ROUND(100.0 * COALESCE(e.valid_enrollment_count, 0) / sec.room_capacity, 2) AS capacity_utilization_pct
FROM dim_section sec
LEFT JOIN sec_enr e ON sec.section_id = e.section_id
WHERE sec.section_status = 'Active'
ORDER BY sec.semester_id, sec.section_id;

-- [QUERY: grade_distribution_by_course_semester]
-- KPI 10: Grade distribution (Completed enrollments only)
SELECT
    fe.course_id,
    fe.semester_id,
    fe.grade_category,
    COUNT(DISTINCT fe.enrollment_id) AS student_count
FROM fact_enrollment fe
WHERE fe.completion_status = 'Completed'
  AND fe.grade_category IS NOT NULL
GROUP BY fe.course_id, fe.semester_id, fe.grade_category
ORDER BY fe.semester_id, fe.course_id, fe.grade_category;

