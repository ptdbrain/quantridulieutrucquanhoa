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
    return {enrollments: sum(rows, 'valid_enrollment_count'), classes: new Set(rows.map(r => r.section_id)).size,
      responses: sum(rows, 'valid_response_count'), eligible: sum(rows, 'survey_eligible_count'),
      responseRate: ratio(sum(rows, 'valid_response_count'), sum(rows, 'survey_eligible_count'), 100),
      rating: ratio(sum(rows, 'rating_sum'), sum(rows, 'valid_rating_count')),
      completion: ratio(sum(rows, 'completed_count'), sum(rows, 'completion_eligible_count'), 100),
      capacity: ratio(sum(rows, 'valid_enrollment_count'), sum(rows, 'room_capacity'), 100)};
  }
  function surveyComparison(allRatings, selectedSections) {
    const sections = new Set(selectedSections.map(r => r.section_id));
    const semesters = new Set(selectedSections.map(r => r.semester_id));
    const faculties = new Set(selectedSections.map(r => r.faculty_id));
    const eligible = allRatings.filter(r => semesters.has(r.semester_id));
    const selected = eligible.filter(r => sections.has(r.section_id));
    const questionIds = [...new Set(selected.map(r => r.question_id))].sort((a, b) => a === 'OVERALL' ? 1 : b === 'OVERALL' ? -1 : a.localeCompare(b));
    return questionIds.map(question_id => {
      const target = selected.filter(r => r.question_id === question_id);
      const faculty = eligible.filter(r => r.question_id === question_id && faculties.has(r.faculty_id));
      const institution = eligible.filter(r => r.question_id === question_id);
      const mean = rows => ratio(sum(rows, 'section_rating_sum'), sum(rows, 'section_valid_rating_count'));
      return {question_id, question_text: target[0].question_text, target: mean(target), faculty: mean(faculty), institution: mean(institution), rating_sum: sum(target, 'section_rating_sum'), rating_count: sum(target, 'section_valid_rating_count')};
    });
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
  const api = {number, sum, ratio, filterSections, summarize, surveyComparison, gradeDistribution, compareThreshold};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.HUSTAnalytics = api;
})(typeof window === 'undefined' ? globalThis : window);
