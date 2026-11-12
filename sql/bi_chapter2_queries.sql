-- =============================================================================
-- Chapter 2 & Analyst Ready-to-Use BI SQL Queries (SQLite 3)
-- Database: outputs/final_delivery/university_teaching.sqlite
-- Companion to: The Big Book of Dashboards, Chapter 2 (pp. 38-46)
-- Note: All numbers represent SYNTHETIC DEMO DATA (seed=42).
-- =============================================================================

-- [QUERY: ch2_top_banners_institution]
-- Chapter 2 Top-Row BANs across all active sections:
-- Total valid enrollments, recent 2-period enrollments, total active classes, most recent rating
SELECT
    SUM(valid_enrollment_count) AS ban_cumulative_enrollments,
    SUM(CASE WHEN is_recent_rating_period = 1 THEN valid_enrollment_count ELSE 0 END) AS ban_recent_2sem_enrollments,
    SUM(class_count) AS ban_total_active_classes,
    ROUND(
        1.0 * SUM(CASE WHEN is_latest_rating_period = 1 THEN rating_sum ELSE 0 END)
        / NULLIF(SUM(CASE WHEN is_latest_rating_period = 1 THEN valid_rating_count ELSE 0 END), 0),
        2
    ) AS ban_latest_period_avg_rating
FROM bi_course_overview;

-- [QUERY: ch2_fig2_1_students_per_section_example]
-- Chapter 2 Fig. 2.1: Chronological per-section enrollment + course average reference line + room capacity
SELECT
    course_code,
    section_period_label,
    instructor_name,
    is_recent_rating_period,
    valid_enrollment_count,
    course_avg_class_size,
    faculty_avg_class_size,
    room_capacity,
    capacity_utilization_pct
FROM bi_section_performance
WHERE course_code = 'CS101'
ORDER BY semester_order, section_id;

-- [QUERY: ch2_fig2_5_dot_plot_recent_periods]
-- Chapter 2 Fig. 2.5: Section x Question Dot Plot for the 2 most recent rating periods
SELECT
    section_period_label,
    instructor_name,
    question_order,
    question_code,
    question_text,
    section_avg_rating AS selected_dot,
    faculty_benchmark AS dept_benchmark_dot,
    institution_benchmark AS college_benchmark_tick,
    diff_vs_faculty,
    diff_vs_institution
FROM bi_section_survey_comparison
WHERE course_code = 'EC305'
  AND is_recent_rating_period = 1
ORDER BY semester_order, section_id, question_order;

-- [QUERY: ch2_instructor_course_load]
-- Chapter 2 p. 40 Specifics: Instructor teaching load (classes, enrollments, avg size, rating) over time
SELECT
    instructor_id,
    instructor_name,
    faculty_name,
    semester_label,
    class_count,
    valid_enrollment_count,
    avg_class_size,
    response_rate_pct,
    meets_min_response_50pct,
    overall_avg_rating
FROM bi_instructor_overview
ORDER BY faculty_name, instructor_name, semester_order;

-- [QUERY: analyst_abnormal_enrollment_drops]
-- Member 3 Scenario: Courses triggering abnormal enrollment drop alert (<= -15% vs prev sem or YoY)
SELECT
    course_code,
    course_name,
    semester_label,
    valid_enrollment_count,
    prev_semester_enrollment,
    pct_change_vs_prev_sem,
    yoy_same_sem_enrollment,
    pct_change_yoy
FROM bi_enrollment_trends
WHERE is_abnormal_drop_alert = 1
ORDER BY course_code, semester_order;

-- [QUERY: analyst_low_response_and_excellence_check]
-- Chapter 2 p. 42 & Analytics Reliability: Sections failing <40% alert vs <50% excellence rule
SELECT
    semester_label,
    course_code,
    section_id,
    instructor_name,
    survey_eligible_count,
    valid_response_count,
    response_rate_pct,
    is_low_response_alert,
    meets_min_response_50pct,
    overall_avg_rating
FROM bi_section_performance
WHERE meets_min_response_50pct = 0
ORDER BY response_rate_pct ASC;

