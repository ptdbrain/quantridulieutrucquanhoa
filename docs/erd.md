# Entity-Relationship Diagram (ERD) — Star Schema

> **Data Classification:** SYNTHETIC DEMO DATA (`seed=42`)

```mermaid
erDiagram
    dim_faculty ||--o{ dim_instructor : "has"
    dim_faculty ||--o{ dim_course : "manages"
    dim_faculty ||--o{ dim_student : "majors_in"
    dim_faculty ||--o{ dim_section : "owns"

    dim_course ||--o{ dim_section : "offered_as"
    dim_instructor ||--o{ dim_section : "teaches"
    dim_semester ||--o{ dim_section : "scheduled_in"

    dim_student ||--o{ fact_enrollment : "enrolls"
    dim_section ||--o{ fact_enrollment : "contains"
    dim_course ||--o{ fact_enrollment : "course_ref"
    dim_instructor ||--o{ fact_enrollment : "instructor_ref"
    dim_semester ||--o{ fact_enrollment : "semester_ref"
    dim_faculty ||--o{ fact_enrollment : "faculty_ref"

    dim_student ||--o{ fact_survey_response : "submits"
    dim_section ||--o{ fact_survey_response : "evaluated_by"
    dim_course ||--o{ fact_survey_response : "course_ref"
    dim_instructor ||--o{ fact_survey_response : "instructor_ref"
    dim_semester ||--o{ fact_survey_response : "semester_ref"
    dim_faculty ||--o{ fact_survey_response : "faculty_ref"

    fact_survey_response ||--o{ fact_survey_rating : "includes"
    dim_survey_question ||--o{ fact_survey_rating : "asks"

    dim_faculty {
        TEXT faculty_id PK
        TEXT faculty_name
        TEXT institution_id
        TEXT institution_name
    }

    dim_instructor {
        TEXT instructor_id PK
        TEXT instructor_name
        TEXT faculty_id FK
    }

    dim_course {
        TEXT course_id PK
        TEXT course_code
        TEXT course_name
        INTEGER credits
        TEXT faculty_id FK
    }

    dim_semester {
        TEXT semester_id PK
        TEXT academic_year
        INTEGER semester_number
        TEXT semester_label
        INTEGER semester_order
        TEXT start_date
        TEXT end_date
        TEXT semester_status
    }

    dim_student {
        TEXT student_id PK
        INTEGER cohort_year
        TEXT major_faculty_id FK
        TEXT student_status
    }

    dim_survey_question {
        TEXT question_id PK
        TEXT question_code
        TEXT question_text
        TEXT question_category
        INTEGER scale_min
        INTEGER scale_max
        TEXT question_version
        TEXT equivalence_group_id
    }

    dim_section {
        TEXT section_id PK
        TEXT course_id FK
        TEXT instructor_id FK
        TEXT semester_id FK
        TEXT faculty_id FK
        INTEGER room_capacity
        TEXT section_status
    }

    fact_enrollment {
        TEXT enrollment_id PK
        TEXT student_id FK
        TEXT section_id FK
        TEXT course_id FK
        TEXT instructor_id FK
        TEXT semester_id FK
        TEXT faculty_id FK
        TEXT enrollment_status
        TEXT completion_status
        REAL final_grade
        TEXT grade_category
        INTEGER is_passed
        INTEGER is_valid_enrollment
        INTEGER is_completed
        INTEGER is_completion_eligible
    }

    fact_survey_response {
        TEXT response_id PK
        TEXT student_id FK
        TEXT section_id FK
        TEXT course_id FK
        TEXT instructor_id FK
        TEXT semester_id FK
        TEXT faculty_id FK
        TEXT submitted_at
        TEXT response_status
        INTEGER answered_question_count
        INTEGER expected_question_count
        INTEGER is_complete_response
    }

    fact_survey_rating {
        TEXT rating_id PK
        TEXT response_id FK
        TEXT question_id FK
        TEXT student_id FK
        TEXT section_id FK
        TEXT course_id FK
        TEXT instructor_id FK
        TEXT semester_id FK
        TEXT faculty_id FK
        INTEGER rating
    }
```

## Critical Anti-Fan-Out Rule

Never join `fact_enrollment` directly with `fact_survey_rating` or `fact_survey_response`! Doing so creates a Cartesian / fan-out multiplication (`1 enrollment x 5 ratings = 5x enrollment count`). Always aggregate each fact table at the target grain (`section_id` or `(course_id, semester_id)`) first, or connect them only through shared Dimension tables (`dim_section`, `dim_course`, `dim_semester`, `dim_faculty`, `dim_instructor`).

