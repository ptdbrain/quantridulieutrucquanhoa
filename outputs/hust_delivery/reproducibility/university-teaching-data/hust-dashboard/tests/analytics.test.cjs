const {test} = require('node:test');
const assert = require('node:assert/strict');
const A = require('../site/analytics.js');

test('ratios preserve missing denominator and over-capacity values', () => {
    assert.equal(A.ratio(3, 0, 100), null);
    assert.equal(A.ratio(5, 4, 100), 125);
});
test('summary uses pooled numerators, not mean of class rates', () => {
    const rows = [{section_id:'S1',valid_enrollment_count:4,valid_response_count:2,survey_eligible_count:4,rating_sum:10,valid_rating_count:2,room_capacity:3,completed_count:2,completion_eligible_count:4},
        {section_id:'S2',valid_enrollment_count:5,valid_response_count:1,survey_eligible_count:5,rating_sum:1,valid_rating_count:1,room_capacity:4,completed_count:3,completion_eligible_count:5}];
    const result = A.summarize(rows);
    assert.equal(result.rating, 11/3);
    assert.ok(Math.abs(result.responseRate - 100/3) < 1e-12);
    assert.equal(result.capacity, 9/7*100);
    assert.equal(result.completion, 5/9*100);
    assert.equal(result.classes, 2);
});
test('course and instructor filters intersect, semester is only ignored explicitly', () => {
    const rows = [{section_id:'A',faculty_id:'F1',course_id:'C1',instructor_id:'I1',semester_id:'T1'},
        {section_id:'B',faculty_id:'F1',course_id:'C1',instructor_id:'I1',semester_id:'T2'},
        {section_id:'C',faculty_id:'F1',course_id:'C1',instructor_id:'I2',semester_id:'T1'}];
    const filters = {faculty_id:'F1',course_id:'C1',instructor_id:'I1',semester_id:'T1'};
    assert.deepEqual(A.filterSections(rows,filters).map(r=>r.section_id), ['A']);
    assert.deepEqual(A.filterSections(rows,filters,true).map(r=>r.section_id), ['A','B']);
});
test('survey benchmark uses unfiltered peers within matched semester, never mean of means', () => {
    const ratings = [{section_id:'A',faculty_id:'F1',semester_id:'T1',question_id:'Q1',question_text:'Example',section_rating_sum:8,section_valid_rating_count:2},
        {section_id:'B',faculty_id:'F1',semester_id:'T1',question_id:'Q1',section_rating_sum:1,section_valid_rating_count:1},
        {section_id:'C',faculty_id:'F2',semester_id:'T1',question_id:'Q1',section_rating_sum:20,section_valid_rating_count:4},
        {section_id:'D',faculty_id:'F1',semester_id:'T2',question_id:'Q1',section_rating_sum:100,section_valid_rating_count:20}];
    const result = A.surveyComparison(ratings,[{section_id:'A',faculty_id:'F1',semester_id:'T1'}])[0];
    assert.equal(result.target, 4);
    assert.equal(result.faculty, 3);
    assert.equal(result.institution, 29/7);
});
test('grade counts include F and exclude unselected sections', () => {
    const result = A.gradeDistribution([{section_id:'A',grade_category:'A',student_count:2},{section_id:'A',grade_category:'F',student_count:3},{section_id:'B',grade_category:'A',student_count:99}], [{section_id:'A'}]);
    assert.equal(result.reduce((sum,r)=>sum+r.value,0), 5);
    assert.equal(result.find(r=>r.label==='F').value, 3);
});
test('published thresholds preserve opposite directions and negative thresholds', () => {
    assert.equal(A.compareThreshold(4.3,10,'<='), true);
    assert.equal(A.compareThreshold(85.2,70,'>='), true);
    assert.equal(A.compareThreshold(-7.1,-30,'>='), true);
    assert.equal(A.compareThreshold(4.3,1,'<='), false);
    assert.equal(A.compareThreshold(null,70,'>='), null);
});
