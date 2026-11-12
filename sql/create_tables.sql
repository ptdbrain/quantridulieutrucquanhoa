-- =============================================================================
-- Star Schema & Analytical Warehouse DDL (SQLite 3 Compatible)
-- Project: University Teaching & Course Evaluation Data Pipeline (Synthetic Demo)
-- =============================================================================

PRAGMA foreign_keys = OFF;

DROP TABLE IF EXISTS agg_grade_distribution;
DROP TABLE IF EXISTS agg_question_benchmark;
DROP TABLE IF EXISTS agg_faculty_semester;
DROP TABLE IF EXISTS agg_instructor_semester;
DROP TABLE IF EXISTS agg_course_semester;
DROP TABLE IF EXISTS agg_section_kpi;

DROP TABLE IF EXISTS fact_survey_rating;
DROP TABLE IF EXISTS fact_survey_response;
DROP TABLE IF EXISTS fact_enrollment;

DROP TABLE IF EXISTS dim_section;
DROP TABLE IF EXISTS dim_survey_question;
DROP TABLE IF EXISTS dim_student;
DROP TABLE IF EXISTS dim_semester;
DROP TABLE IF EXISTS dim_course;
DROP TABLE IF EXISTS dim_instructor;
DROP TABLE IF EXISTS dim_faculty;

PRAGMA foreign_keys = ON;

-- -----------------------------------------------------------------------------
-- Dimension Tables
-- -----------------------------------------------------------------------------

CREATE TABLE dim_faculty (
    faculty_id       TEXT PRIMARY KEY,
    faculty_name     TEXT NOT NULL,
    institution_id   TEXT NOT NULL,
    institution_name TEXT NOT NULL
);

CREATE TABLE dim_instructor (
    instructor_id    TEXT PRIMARY KEY,
    instructor_name  TEXT NOT NULL,
    faculty_id       TEXT NOT NULL,
    FOREIGN KEY (faculty_id) REFERENCES dim_faculty (faculty_id)
);

CREATE TABLE dim_course (
    course_id        TEXT PRIMARY KEY,
    course_code      TEXT NOT NULL UNIQUE,
    course_name      TEXT NOT NULL,
    credits          INTEGER NOT NULL CHECK (credits BETWEEN 1 AND 6),
    faculty_id       TEXT NOT NULL,
    FOREIGN KEY (faculty_id) REFERENCES dim_faculty (faculty_id)
);

CREATE TABLE dim_semester (
    semester_id      TEXT PRIMARY KEY,
    academic_year    TEXT NOT NULL,
    semester_number  INTEGER NOT NULL CHECK (semester_number IN (1, 2)),
    semester_label   TEXT NOT NULL,
    semester_order   INTEGER NOT NULL UNIQUE,
    start_date       TEXT NOT NULL,
    end_date         TEXT NOT NULL,
    semester_status  TEXT NOT NULL CHECK (semester_status IN ('Completed', 'Ongoing'))
);

CREATE TABLE dim_student (
    student_id       TEXT PRIMARY KEY,
    cohort_year      INTEGER NOT NULL,
    major_faculty_id TEXT NOT NULL,
    student_status   TEXT NOT NULL,
    FOREIGN KEY (major_faculty_id) REFERENCES dim_faculty (faculty_id)
);

CREATE TABLE dim_survey_question (
    question_id          TEXT PRIMARY KEY,
    question_code        TEXT NOT NULL,
    question_text        TEXT NOT NULL,
    question_category    TEXT NOT NULL,
    scale_min            INTEGER NOT NULL CHECK (scale_min = 1),
    scale_max            INTEGER NOT NULL CHECK (scale_max = 5),
    question_version     TEXT NOT NULL,
    equivalence_group_id TEXT NOT NULL
);

CREATE TABLE dim_section (
    section_id       TEXT PRIMARY KEY,
    course_id        TEXT NOT NULL,
    instructor_id    TEXT NOT NULL,
    semester_id      TEXT NOT NULL,
    faculty_id       TEXT NOT NULL,
    room_capacity    INTEGER NOT NULL CHECK (room_capacity > 0),
    section_status   TEXT NOT NULL CHECK (section_status IN ('Active', 'Cancelled')),
    FOREIGN KEY (course_id)     REFERENCES dim_course (course_id),
    FOREIGN KEY (instructor_id) REFERENCES dim_instructor (instructor_id),
    FOREIGN KEY (semester_id)   REFERENCES dim_semester (semester_id),
    FOREIGN KEY (faculty_id)    REFERENCES dim_faculty (faculty_id)
);

-- -----------------------------------------------------------------------------
-- Fact Tables (1-Hop Star Schema FKs)
-- -----------------------------------------------------------------------------

CREATE TABLE fact_enrollment (
    enrollment_id          TEXT PRIMARY KEY,
    student_id             TEXT NOT NULL,
    section_id             TEXT NOT NULL,
    course_id              TEXT NOT NULL,
    instructor_id          TEXT NOT NULL,
    semester_id            TEXT NOT NULL,
    faculty_id             TEXT NOT NULL,
    enrollment_status      TEXT NOT NULL CHECK (enrollment_status IN ('Enrolled', 'Withdrawn')),
    completion_status      TEXT NOT NULL CHECK (completion_status IN ('Completed', 'Incomplete', 'Withdrawn', 'In_Progress')),
    final_grade            REAL CHECK (final_grade IS NULL OR (final_grade >= 0.0 AND final_grade <= 10.0)),
    grade_category         TEXT CHECK (grade_category IS NULL OR grade_category IN ('A', 'B', 'C', 'D', 'F')),
    is_passed              INTEGER NOT NULL CHECK (is_passed IN (0, 1)),
    is_valid_enrollment    INTEGER NOT NULL CHECK (is_valid_enrollment IN (0, 1)),
    is_completed           INTEGER NOT NULL CHECK (is_completed IN (0, 1)),
    is_completion_eligible INTEGER NOT NULL CHECK (is_completion_eligible IN (0, 1)),
    UNIQUE (student_id, section_id),
    FOREIGN KEY (student_id)    REFERENCES dim_student (student_id),
    FOREIGN KEY (section_id)    REFERENCES dim_section (section_id),
    FOREIGN KEY (course_id)     REFERENCES dim_course (course_id),
    FOREIGN KEY (instructor_id) REFERENCES dim_instructor (instructor_id),
    FOREIGN KEY (semester_id)   REFERENCES dim_semester (semester_id),
    FOREIGN KEY (faculty_id)    REFERENCES dim_faculty (faculty_id)
);

CREATE TABLE fact_survey_response (
    response_id             TEXT PRIMARY KEY,
    student_id              TEXT NOT NULL,
    section_id              TEXT NOT NULL,
    course_id               TEXT NOT NULL,
    instructor_id           TEXT NOT NULL,
    semester_id             TEXT NOT NULL,
    faculty_id              TEXT NOT NULL,
    submitted_at            TEXT NOT NULL,
    response_status         TEXT NOT NULL CHECK (response_status IN ('Valid', 'Invalid')),
    answered_question_count INTEGER NOT NULL CHECK (answered_question_count >= 0),
    expected_question_count INTEGER NOT NULL CHECK (expected_question_count > 0),
    is_complete_response    INTEGER NOT NULL CHECK (is_complete_response IN (0, 1)),
    UNIQUE (student_id, section_id),
    FOREIGN KEY (student_id)    REFERENCES dim_student (student_id),
    FOREIGN KEY (section_id)    REFERENCES dim_section (section_id),
    FOREIGN KEY (course_id)     REFERENCES dim_course (course_id),
    FOREIGN KEY (instructor_id) REFERENCES dim_instructor (instructor_id),
    FOREIGN KEY (semester_id)   REFERENCES dim_semester (semester_id),
    FOREIGN KEY (faculty_id)    REFERENCES dim_faculty (faculty_id)
);

CREATE TABLE fact_survey_rating (
    rating_id     TEXT PRIMARY KEY,
    response_id   TEXT NOT NULL,
    question_id   TEXT NOT NULL,
    student_id    TEXT NOT NULL,
    section_id    TEXT NOT NULL,
    course_id     TEXT NOT NULL,
    instructor_id TEXT NOT NULL,
    semester_id   TEXT NOT NULL,
    faculty_id    TEXT NOT NULL,
    rating        INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    UNIQUE (response_id, question_id),
    FOREIGN KEY (response_id)   REFERENCES fact_survey_response (response_id),
    FOREIGN KEY (question_id)   REFERENCES dim_survey_question (question_id),
    FOREIGN KEY (student_id)    REFERENCES dim_student (student_id),
    FOREIGN KEY (section_id)    REFERENCES dim_section (section_id),
    FOREIGN KEY (course_id)     REFERENCES dim_course (course_id),
    FOREIGN KEY (instructor_id) REFERENCES dim_instructor (instructor_id),
    FOREIGN KEY (semester_id)   REFERENCES dim_semester (semester_id),
    FOREIGN KEY (faculty_id)    REFERENCES dim_faculty (faculty_id)
);

-- -----------------------------------------------------------------------------
-- Indexes for Analytical Queries
-- -----------------------------------------------------------------------------

CREATE INDEX idx_section_sem_course ON dim_section (semester_id, course_id);
CREATE INDEX idx_enr_section ON fact_enrollment (section_id, enrollment_status);
CREATE INDEX idx_enr_course_sem ON fact_enrollment (course_id, semester_id);
CREATE INDEX idx_rsp_section ON fact_survey_response (section_id, response_status);
CREATE INDEX idx_rat_question_sem ON fact_survey_rating (question_id, semester_id, faculty_id);
CREATE INDEX idx_rat_course_sem ON fact_survey_rating (course_id, semester_id, question_id);

