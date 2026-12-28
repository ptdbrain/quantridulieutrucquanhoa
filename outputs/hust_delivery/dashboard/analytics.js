/* Pure aggregation rules shared by the browser and Node verification. */
(function (root) {
  'use strict';
  const number = value => value === '' || value === null || value === undefined ? null : Number(value);
  const sum = (rows, column) => rows.reduce((total, row) => total + (number(row[column]) || 0), 0);
  const ratio = (numerator, denominator, multiplier = 1) => denominator > 0 ? numerator / denominator * multiplier : null;
  function filterSections(rows, filters, ignoreSemester = false) {
    return rows.filter(row => ['faculty_id', 'course_id', 'instructor_id', 'academic_year', ...(ignoreSemester ? [] : ['semester_id'])].every(key => !filters[key] || filters[key] === 'all' || String(row[key]) === String(filters[key])));
  }
  function summarize(rows) {
    const enrolled = sum(rows, 'valid_enrollment_count'), withdrawn = sum(rows, 'withdrawn_count');
    const completed = sum(rows, 'completed_count'), passed = sum(rows, 'passed_count');
    const gradeWeighted = rows.reduce((t, r) => t + (number(r.avg_final_grade) || 0) * (number(r.completed_count) || 0), 0);
    return {enrollments: enrolled, classes: new Set(rows.map(r => r.section_id)).size,
      totalCapacity: sum(rows, 'room_capacity'),
      overSections: rows.filter(r => number(r.capacity_utilization_pct) > 100).length,
      completed, passed, withdrawn,
      passRate: ratio(passed, completed, 100),
      withdrawRate: ratio(withdrawn, enrolled + withdrawn, 100),
      avgFinalGrade: ratio(gradeWeighted, completed),
      responses: sum(rows, 'valid_response_count'), eligible: sum(rows, 'survey_eligible_count'),
      responseRate: ratio(sum(rows, 'valid_response_count'), sum(rows, 'survey_eligible_count'), 100),
      rating: ratio(sum(rows, 'rating_sum'), sum(rows, 'valid_rating_count')),
      completion: ratio(completed, sum(rows, 'completion_eligible_count'), 100),
      capacity: ratio(enrolled, sum(rows, 'room_capacity'), 100)};
  }
  /* Two honest ways to average ratings when sections differ in size:
     'response' pools every rating point (each student counts once, big sections weigh more);
     'section' gives every section the same weight (each class counts once). */
  const pooled = (rows, sumKey, countKey) => ratio(sum(rows, sumKey), sum(rows, countKey));
  const perSection = (rows, sumKey, countKey) => {
    const means = rows.filter(r => number(r[countKey]) > 0).map(r => number(r[sumKey]) / number(r[countKey]));
    return means.length ? means.reduce((t, v) => t + v, 0) / means.length : null;
  };
  const averageBy = (weight, rows, sumKey, countKey) => (weight === 'section' ? perSection : pooled)(rows, sumKey, countKey);
  const ratingMean = (rows, weight = 'response') => averageBy(weight, rows, 'section_rating_sum', 'section_valid_rating_count');
  /* Course rating from section-performance rows. */
  const courseRating = (rows, weight = 'response') => averageBy(weight, rows, 'rating_sum', 'valid_rating_count');
  /* options.excludeCourseIds: peer benchmarks leave the target course out so a large course cannot pull its own benchmark.
     options.weight: 'response' (default) or 'section'; peers use the same rule as the target. */
  function surveyComparison(allRatings, selectedSections, options = {}) {
    const weight = options.weight || 'response';
    const sections = new Set(selectedSections.map(r => r.section_id));
    const semesters = new Set(selectedSections.map(r => r.semester_id));
    const faculties = new Set(selectedSections.map(r => r.faculty_id));
    const excluded = new Set(options.excludeCourseIds || []);
    const eligible = allRatings.filter(r => semesters.has(r.semester_id));
    const peers = eligible.filter(r => !excluded.has(r.course_id));
    const selected = eligible.filter(r => sections.has(r.section_id));
    const questionIds = [...new Set(selected.map(r => r.question_id))].sort((a, b) => a === 'OVERALL' ? 1 : b === 'OVERALL' ? -1 : a.localeCompare(b));
    return questionIds.map(question_id => {
      const target = selected.filter(r => r.question_id === question_id);
      const faculty = peers.filter(r => r.question_id === question_id && faculties.has(r.faculty_id));
      const institution = peers.filter(r => r.question_id === question_id);
      return {question_id, question_text: target[0].question_text, target: ratingMean(target, weight), faculty: ratingMean(faculty, weight), institution: ratingMean(institution, weight),
        rating_sum: sum(target, 'section_rating_sum'), rating_count: sum(target, 'section_valid_rating_count'), response_count: sum(target, 'section_valid_response_count'), section_count: target.length};
    });
  }
  /* One row per semester for a course (optionally one instructor): demand, classes, seats, rating, leave-one-out peers
     and the individual sections, so a semester with many sections is never reduced to an unexplained average. */
  function courseTrend(sections, ratings, filters, options = {}) {
    const weight = options.weight || 'response';
    const semesters = [...new Map(sections.map(r => [r.semester_id, r])).values()].sort((a, b) => a.semester_order - b.semester_order);
    const course = sections.find(r => r.course_id === filters.course_id);
    if (!course) return [];
    let previous = null;
    return semesters.map(semester => {
      const rows = sections.filter(r => r.semester_id === semester.semester_id && r.course_id === filters.course_id && (!filters.instructor_id || filters.instructor_id === 'all' || r.instructor_id === filters.instructor_id))
        .sort((a, b) => String(a.section_id).localeCompare(String(b.section_id)));
      const facultyRows = sections.filter(r => r.semester_id === semester.semester_id && r.faculty_id === course.faculty_id);
      const overall = ratings.filter(r => r.semester_id === semester.semester_id && r.question_id === 'OVERALL' && r.course_id !== filters.course_id);
      const enrollments = sum(rows, 'valid_enrollment_count');
      const facultyCourses = new Set(facultyRows.map(r => r.course_id)).size;
      const pooledRating = courseRating(rows, 'response'), sectionRating = courseRating(rows, 'section');
      const row = {semester_id: semester.semester_id, semester_label: semester.semester_label, semester_order: semester.semester_order,
        academic_year: semester.academic_year, is_recent_rating_period: rows.length ? rows.some(r => r.is_recent_rating_period === true || r.is_recent_rating_period === 'True') : semester.is_recent_rating_period === true,
        enrollments, classes: rows.length, capacity: sum(rows, 'room_capacity'), utilization: ratio(enrollments, sum(rows, 'room_capacity'), 100),
        responses: sum(rows, 'valid_response_count'), eligible: sum(rows, 'survey_eligible_count'),
        response_rate: ratio(sum(rows, 'valid_response_count'), sum(rows, 'survey_eligible_count'), 100),
        rating: weight === 'section' ? sectionRating : pooledRating, rating_pooled: pooledRating, rating_per_section: sectionRating,
        faculty_peer_rating: ratingMean(overall.filter(r => r.faculty_id === course.faculty_id), weight), institution_peer_rating: ratingMean(overall, weight),
        faculty_avg_enrollment_per_course: ratio(sum(facultyRows, 'valid_enrollment_count'), facultyCourses),
        pct_change_vs_previous: previous && previous.enrollments > 0 && rows.length ? (enrollments - previous.enrollments) / previous.enrollments * 100 : null,
        sections: rows.map(r => ({section_id: r.section_id, instructor_id: r.instructor_id, instructor_name: r.instructor_name, enrollments: number(r.valid_enrollment_count),
          capacity: number(r.room_capacity), utilization: number(r.capacity_utilization_pct), responses: number(r.valid_response_count), eligible: number(r.survey_eligible_count),
          response_rate: number(r.response_rate_pct), rating: ratio(number(r.rating_sum), number(r.valid_rating_count))}))};
      if (rows.length) previous = row;
      return row;
    });
  }
  /* Course load per instructor in one faculty and period: classes, students and distinct courses. */
  function instructorLoad(sections, facultyId, semesterIds, courseId) {
    const periods = new Set(semesterIds);
    const rows = sections.filter(r => r.faculty_id === facultyId && periods.has(r.semester_id));
    const ids = [...new Set(rows.map(r => r.instructor_id))];
    return ids.map(id => {
      const own = rows.filter(r => r.instructor_id === id);
      return {instructor_id: id, instructor_name: own[0].instructor_name, classes: own.length, enrollments: sum(own, 'valid_enrollment_count'),
        courses: new Set(own.map(r => r.course_id)).size, teaches_course: own.some(r => r.course_id === courseId), course_classes: own.filter(r => r.course_id === courseId).length};
    }).sort((a, b) => b.classes - a.classes || b.enrollments - a.enrollments || String(a.instructor_name).localeCompare(String(b.instructor_name)));
  }
  /* Grade shares for the course against faculty peers (other courses), completed enrolments only. */
  function gradeComparison(allGrades, courseSectionIds, facultyId, semesterIds, courseId) {
    const ids = new Set(courseSectionIds), periods = new Set(semesterIds);
    const target = allGrades.filter(r => ids.has(r.section_id));
    const peers = allGrades.filter(r => r.faculty_id === facultyId && periods.has(r.semester_id) && r.course_id !== courseId);
    const total = rows => sum(rows, 'student_count');
    return ['A', 'B', 'C', 'D', 'F'].map(grade => {
      const t = target.filter(r => r.grade_category === grade), p = peers.filter(r => r.grade_category === grade);
      return {grade, course_count: total(t), course_share: ratio(total(t), total(target), 100), peer_share: ratio(total(p), total(peers), 100)};
    });
  }
  /* Transparent rule of thumb for the department-head question "open more sections or not". Thresholds are returned with the result. */
  const SIGNAL_RULES = {fullUtilization: 90, lowUtilization: 60, declinePct: -15, ratingGap: -0.3, minResponseRate: 50, warnResponseRate: 40};
  function expansionSignal(trend, comparisonRows, peerRating = null, weight = 'response') {
    const taught = trend.filter(r => r.classes > 0);
    const latest = taught[taught.length - 1];
    if (!latest) return null;
    const yearOf = row => row.academic_year;
    const years = [...new Set(taught.map(yearOf))];
    const yearSum = year => taught.filter(r => yearOf(r) === year).reduce((s, r) => s + r.enrollments, 0);
    const lastYear = years[years.length - 1], priorYear = years[years.length - 2];
    const yoy = priorYear && yearSum(priorYear) > 0 ? (yearSum(lastYear) - yearSum(priorYear)) / yearSum(priorYear) * 100 : null;
    const enrolled = sum(comparisonRows, 'valid_enrollment_count'), seats = sum(comparisonRows, 'room_capacity');
    const utilization = ratio(enrolled, seats, 100);
    const fullSections = comparisonRows.filter(r => Number(r.capacity_utilization_pct) >= SIGNAL_RULES.fullUtilization).length;
    const rating = courseRating(comparisonRows, weight);
    const responseRate = ratio(sum(comparisonRows, 'valid_response_count'), sum(comparisonRows, 'survey_eligible_count'), 100);
    const flags = [];
    let code = 'hold';
    if (utilization !== null && utilization >= SIGNAL_RULES.fullUtilization && (yoy === null || yoy >= 0)) code = 'expand';
    else if ((yoy !== null && yoy <= SIGNAL_RULES.declinePct) || (utilization !== null && utilization < SIGNAL_RULES.lowUtilization)) code = 'shrink';
    if (responseRate !== null && responseRate < SIGNAL_RULES.minResponseRate) flags.push('low_response');
    if (responseRate !== null && responseRate < SIGNAL_RULES.warnResponseRate) flags.push('very_low_response');
    if (rating !== null && peerRating !== null && rating - peerRating <= SIGNAL_RULES.ratingGap) flags.push('below_peers');
    return {code, yoy_pct: yoy, last_year: lastYear, prior_year: priorYear || null, utilization, full_sections: fullSections, sections: comparisonRows.length, rating, peer_rating: peerRating, response_rate: responseRate, flags, rules: SIGNAL_RULES};
  }
  function gradeDistribution(allGrades, selectedSections) {
    const ids = new Set(selectedSections.map(r => r.section_id));
    const selected = allGrades.filter(r => ids.has(r.section_id));
    return ['A', 'B', 'C', 'D', 'F'].map(grade => ({label: grade, value: sum(selected.filter(r => r.grade_category === grade), 'student_count')}));
  }
  function compareThreshold(value, threshold, operator) {
    if (number(value) === null || number(threshold) === null) return null;
    if (operator === '<=' || operator === '≤') return Number(value) <= Number(threshold);
    if (operator === '>=' || operator === '≥') return Number(value) >= Number(threshold);
    if (operator === '<') return Number(value) < Number(threshold);
    if (operator === '>') return Number(value) > Number(threshold);
    return null;
  }
  /* Portfolio overview across all courses (Overview first -> click to drill down). */
  function coursePortfolio(sections, ratings, periodIds, weight = 'response') {
    const periods = new Set(periodIds);
    const courseIds = [...new Set(sections.map(r => r.course_id))];
    return courseIds.map(course_id => {
      const allCourse = sections.filter(r => r.course_id === course_id);
      const info = allCourse[0];
      const periodRows = allCourse.filter(r => periods.has(r.semester_id));
      const trend = courseTrend(sections, ratings, {course_id, instructor_id: 'all'}, {weight});
      const overall = surveyComparison(ratings, periodRows, {excludeCourseIds: [course_id], weight}).find(q => q.question_id === 'OVERALL') || {};
      const sig = expansionSignal(trend, periodRows, overall.faculty ?? null, weight);
      const s = summarize(periodRows);
      const overRows = periodRows.filter(r => number(r.capacity_utilization_pct) > 100);
      const nearRows = periodRows.filter(r => number(r.capacity_utilization_pct) >= SIGNAL_RULES.fullUtilization && number(r.capacity_utilization_pct) <= 100);
      const overCap = overRows.length > 0;
      const maxSecRow = periodRows.slice().sort((a, b) => (number(b.capacity_utilization_pct) || 0) - (number(a.capacity_utilization_pct) || 0))[0] || null;
      return {
        course_id, course_code: info.course_code, course_name: info.course_name,
        faculty_id: info.faculty_id, faculty_name: info.faculty_name,
        enrollments: s.enrollments, capacity: sum(periodRows, 'room_capacity'), classes: s.classes, utilization: s.capacity,
        over_count: overRows.length, near_count: nearRows.length,
        max_section: maxSecRow ? {section_id: maxSecRow.section_id, enrollments: number(maxSecRow.valid_enrollment_count), capacity: number(maxSecRow.room_capacity), utilization: number(maxSecRow.capacity_utilization_pct)} : null,
        response_rate: s.responseRate, rating: overall.target ?? s.rating,
        peer_rating: overall.faculty ?? null,
        rating_gap: overall.target != null && overall.faculty != null ? overall.target - overall.faculty : null,
        avg_final_grade: s.avgFinalGrade,
        pass_rate: s.passRate,
        fail_rate: s.passRate !== null && s.passRate !== undefined ? 100 - s.passRate : null,
        withdraw_rate: s.withdrawRate,
        withdrawn: s.withdrawn,
        rating_series: trend.map(r => r.rating),
        yoy_pct: sig ? sig.yoy_pct : null,
        signal_code: sig ? sig.code : 'hold',
        flags: [...(sig ? sig.flags : []), ...(overCap ? ['over_capacity'] : [])],
      };
    }).sort((a, b) => String(a.course_code).localeCompare(String(b.course_code)));
  }
  /* Exact linear-interpolated quantiles (Min, Q1, Median, Q3, Max) for peer sections in the same faculty per semester. */
  function quantile(sorted, p) {
    if (!sorted.length) return null;
    const idx = (sorted.length - 1) * p, lo = Math.floor(idx), hi = Math.ceil(idx);
    return lo === hi ? sorted[lo] : sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
  }
  function facultyRatingBoxes(sections, facultyId, excludeCourseId) {
    const semesters = [...new Map(sections.map(r => [r.semester_id, r])).values()].sort((a, b) => a.semester_order - b.semester_order);
    return semesters.map(sem => {
      const vals = sections
        .filter(r => r.semester_id === sem.semester_id && r.faculty_id === facultyId && r.course_id !== excludeCourseId && number(r.valid_rating_count) > 0)
        .map(r => number(r.rating_sum) / number(r.valid_rating_count))
        .sort((a, b) => a - b);
      if (!vals.length) return {semester_id: sem.semester_id, n: 0, min: null, q1: null, median: null, q3: null, max: null};
      return {semester_id: sem.semester_id, n: vals.length, min: vals[0], q1: quantile(vals, 0.25), median: quantile(vals, 0.5), q3: quantile(vals, 0.75), max: vals[vals.length - 1]};
    });
  }
  /* Course-level rating vs final-grade scatter points for a comparison window. */
  function courseOutcomesScatter(sections, periodIds) {
    const periods = new Set(periodIds);
    const courseIds = [...new Set(sections.map(r => r.course_id))];
    return courseIds.map(course_id => {
      const rows = sections.filter(r => r.course_id === course_id && periods.has(r.semester_id));
      if (!rows.length) return null;
      const info = rows[0];
      const completed = sum(rows, 'completed_count'), passed = sum(rows, 'passed_count');
      const enrolled = sum(rows, 'valid_enrollment_count'), withdrawn = sum(rows, 'withdrawn_count');
      const gradeWeighted = rows.reduce((t, r) => t + (number(r.avg_final_grade) || 0) * (number(r.completed_count) || 0), 0);
      return {
        course_id, course_code: info.course_code, course_name: info.course_name,
        faculty_id: info.faculty_id, faculty_name: info.faculty_name,
        rating: ratio(sum(rows, 'rating_sum'), sum(rows, 'valid_rating_count')),
        avg_final_grade: ratio(gradeWeighted, completed),
        pass_rate: ratio(passed, completed, 100),
        withdraw_rate: ratio(withdrawn, enrolled + withdrawn, 100),
        completed_count: completed, enrollments: enrolled
      };
    }).filter(Boolean).sort((a, b) => String(a.course_code).localeCompare(String(b.course_code)));
  }
  /* 6-semester pass rate & withdrawal rate trend for a course against faculty peers (excluding the course). */
  function courseOutcomeTrend(sections, filters) {
    const semesters = [...new Map(sections.map(r => [r.semester_id, r])).values()].sort((a, b) => a.semester_order - b.semester_order);
    const course = sections.find(r => r.course_id === filters.course_id);
    if (!course) return [];
    return semesters.map(sem => {
      const rows = sections.filter(r => r.semester_id === sem.semester_id && r.course_id === filters.course_id && (!filters.instructor_id || filters.instructor_id === 'all' || r.instructor_id === filters.instructor_id));
      const peers = sections.filter(r => r.semester_id === sem.semester_id && r.faculty_id === course.faculty_id && r.course_id !== filters.course_id);
      const comp = sum(rows, 'completed_count'), pass = sum(rows, 'passed_count'), enr = sum(rows, 'valid_enrollment_count'), wd = sum(rows, 'withdrawn_count');
      const pComp = sum(peers, 'completed_count'), pPass = sum(peers, 'passed_count'), pEnr = sum(peers, 'valid_enrollment_count'), pWd = sum(peers, 'withdrawn_count');
      const gradeWeighted = rows.reduce((t, r) => t + (number(r.avg_final_grade) || 0) * (number(r.completed_count) || 0), 0);
      return {
        semester_id: sem.semester_id, semester_label: sem.semester_label, classes: rows.length,
        pass_rate: ratio(pass, comp, 100), withdraw_rate: ratio(wd, enr + wd, 100),
        avg_final_grade: ratio(gradeWeighted, comp),
        faculty_pass_rate: ratio(pPass, pComp, 100), faculty_withdraw_rate: ratio(pWd, pEnr + pWd, 100),
        withdrawn_count: wd, passed_count: pass, completed_count: comp
      };
    });
  }
  const api = {number, sum, ratio, filterSections, summarize, courseRating, surveyComparison, courseTrend, instructorLoad, gradeComparison, expansionSignal, SIGNAL_RULES, gradeDistribution, compareThreshold, coursePortfolio, facultyRatingBoxes, courseOutcomesScatter, courseOutcomeTrend};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.HUSTAnalytics = api;
})(typeof window === 'undefined' ? globalThis : window);
