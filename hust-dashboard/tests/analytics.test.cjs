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
test('peer benchmarks can leave the target course out', () => {
    const ratings = [{section_id:'A',course_id:'C1',faculty_id:'F1',semester_id:'T1',question_id:'Q1',question_text:'Example',section_rating_sum:8,section_valid_rating_count:2,section_valid_response_count:2},
        {section_id:'B',course_id:'C2',faculty_id:'F1',semester_id:'T1',question_id:'Q1',section_rating_sum:3,section_valid_rating_count:1,section_valid_response_count:1},
        {section_id:'C',course_id:'C3',faculty_id:'F2',semester_id:'T1',question_id:'Q1',section_rating_sum:20,section_valid_rating_count:4,section_valid_response_count:4}];
    const result = A.surveyComparison(ratings, [{section_id:'A',faculty_id:'F1',semester_id:'T1'}], {excludeCourseIds:['C1']})[0];
    assert.equal(result.target, 4);
    assert.equal(result.faculty, 3);
    assert.equal(result.institution, 23/5);
    assert.equal(result.response_count, 2);
});
test('course trend pools sections per semester and compares with the previous taught semester', () => {
    const base = {faculty_id:'F1',academic_year:'Y1',is_recent_rating_period:false,survey_eligible_count:10,valid_response_count:5,completed_count:0,completion_eligible_count:0};
    const sections = [
        {...base,section_id:'A',course_id:'C1',instructor_id:'I1',semester_id:'T1',semester_label:'T1',semester_order:1,valid_enrollment_count:40,room_capacity:50,rating_sum:40,valid_rating_count:10},
        {...base,section_id:'B',course_id:'C1',instructor_id:'I2',semester_id:'T2',semester_label:'T2',semester_order:2,valid_enrollment_count:20,room_capacity:20,rating_sum:30,valid_rating_count:10},
        {...base,section_id:'C',course_id:'C1',instructor_id:'I1',semester_id:'T2',semester_label:'T2',semester_order:2,valid_enrollment_count:10,room_capacity:20,rating_sum:50,valid_rating_count:10},
        {...base,section_id:'D',course_id:'C2',instructor_id:'I3',semester_id:'T2',semester_label:'T2',semester_order:2,valid_enrollment_count:60,room_capacity:60,rating_sum:0,valid_rating_count:0}];
    const ratings = [{section_id:'D',course_id:'C2',faculty_id:'F1',semester_id:'T2',question_id:'OVERALL',section_rating_sum:9,section_valid_rating_count:3}];
    const trend = A.courseTrend(sections, ratings, {course_id:'C1',instructor_id:'all'});
    assert.equal(trend[1].enrollments, 30);
    assert.equal(trend[1].classes, 2);
    assert.equal(trend[1].utilization, 75);
    assert.equal(trend[1].rating, 4);
    assert.equal(trend[1].pct_change_vs_previous, -25);
    assert.equal(trend[1].faculty_peer_rating, 3);
    assert.equal(trend[1].faculty_avg_enrollment_per_course, 45);
    const one = A.courseTrend(sections, ratings, {course_id:'C1',instructor_id:'I2'});
    assert.equal(one[0].classes, 0);
    assert.equal(one[1].pct_change_vs_previous, null);
});
test('expansion signal follows its published thresholds', () => {
    const trend = [{academic_year:'Y1',classes:1,enrollments:100},{academic_year:'Y2',classes:1,enrollments:80}];
    const full = [{valid_enrollment_count:48,room_capacity:50,capacity_utilization_pct:96,rating_sum:30,valid_rating_count:10,valid_response_count:20,survey_eligible_count:48}];
    assert.equal(A.expansionSignal(trend, full).code, 'shrink');
    assert.equal(A.expansionSignal([trend[0], {...trend[1], enrollments: 100}], full).code, 'expand');
    const signal = A.expansionSignal([trend[0], {...trend[1], enrollments: 95}], [{...full[0], valid_enrollment_count:35, capacity_utilization_pct:70}], 3.5);
    assert.equal(signal.code, 'hold');
    assert.deepEqual(signal.flags, ['low_response', 'below_peers']);
});
test('instructor load counts classes, students and distinct courses per instructor', () => {
    const rows = [{faculty_id:'F1',semester_id:'T1',instructor_id:'I1',instructor_name:'A',course_id:'C1',valid_enrollment_count:10},
        {faculty_id:'F1',semester_id:'T1',instructor_id:'I1',instructor_name:'A',course_id:'C2',valid_enrollment_count:5},
        {faculty_id:'F1',semester_id:'T1',instructor_id:'I2',instructor_name:'B',course_id:'C2',valid_enrollment_count:30},
        {faculty_id:'F2',semester_id:'T1',instructor_id:'I3',instructor_name:'C',course_id:'C9',valid_enrollment_count:99}];
    assert.deepEqual(A.instructorLoad(rows, 'F1', ['T1'], 'C1'), [
        {instructor_id:'I1',instructor_name:'A',classes:2,enrollments:15,courses:2,teaches_course:true,course_classes:1},
        {instructor_id:'I2',instructor_name:'B',classes:1,enrollments:30,courses:1,teaches_course:false,course_classes:0}]);
});
test('section weighting gives every class the same weight, response weighting pools rating points', () => {
    const rows = [{section_id:'S1',rating_sum:450,valid_rating_count:100},{section_id:'S2',rating_sum:30,valid_rating_count:10}];
    assert.equal(A.courseRating(rows, 'response'), 480/110);
    assert.equal(A.courseRating(rows, 'section'), (4.5 + 3) / 2);
    const ratings = [{section_id:'A',course_id:'C1',faculty_id:'F1',semester_id:'T1',question_id:'Q1',question_text:'x',section_rating_sum:45,section_valid_rating_count:10,section_valid_response_count:10},
        {section_id:'B',course_id:'C2',faculty_id:'F1',semester_id:'T1',question_id:'Q1',section_rating_sum:400,section_valid_rating_count:100,section_valid_response_count:100},
        {section_id:'C',course_id:'C3',faculty_id:'F1',semester_id:'T1',question_id:'Q1',section_rating_sum:20,section_valid_rating_count:10,section_valid_response_count:10}];
    const pooledPeers = A.surveyComparison(ratings, [{section_id:'A',faculty_id:'F1',semester_id:'T1'}], {excludeCourseIds:['C1']})[0];
    const sectionPeers = A.surveyComparison(ratings, [{section_id:'A',faculty_id:'F1',semester_id:'T1'}], {excludeCourseIds:['C1'], weight:'section'})[0];
    assert.equal(pooledPeers.faculty, 420/110);
    assert.equal(sectionPeers.faculty, (4 + 2) / 2);
});
test('course portfolio summarizes all 20 courses with operational flags', () => {
  const fs = require('node:fs'), path = require('node:path');
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../../outputs/hust_delivery/dashboard_data.json'), 'utf8'));
  const portfolio = A.coursePortfolio(data.demo.sections, data.demo.survey, ['2024-2025-S1', '2024-2025-S2'], 'response');
  assert.equal(portfolio.length, 20);
  const ec305 = portfolio.find(c => c.course_code === 'EC305');
  const cs204 = portfolio.find(c => c.course_code === 'CS204');
  const cs101 = portfolio.find(c => c.course_code === 'CS101');
  assert.ok(ec305.flags.includes('below_peers'));
  assert.equal(cs204.signal_code, 'shrink');
  assert.ok(cs101.flags.includes('over_capacity'));
});

test('course trend keeps every section of a semester, whatever the section count', () => {
    const mk = (id, sem, order, enr, total, cnt) => ({section_id:id,course_id:'C1',faculty_id:'F1',instructor_id:'I'+id,instructor_name:'N'+id,semester_id:sem,semester_label:sem,semester_order:order,academic_year:'Y',valid_enrollment_count:enr,room_capacity:50,rating_sum:total,valid_rating_count:cnt,valid_response_count:cnt,survey_eligible_count:enr,capacity_utilization_pct:enr*2,response_rate_pct:100});
    const sections = [mk('A','T1',1,40,160,40), mk('B','T2',2,10,50,10), mk('C','T2',2,40,120,40), mk('D','T2',2,20,80,20)];
    const trend = A.courseTrend(sections, [], {course_id:'C1',instructor_id:'all'}, {weight:'section'});
    assert.equal(trend[0].sections.length, 1);
    assert.deepEqual(trend[1].sections.map(r => r.section_id), ['B','C','D']);
    assert.equal(trend[1].rating, (5 + 3 + 4) / 3);
    assert.equal(trend[1].rating_pooled, 250/70);
});

test('expansion signal distinguishes <40% severe low-response warning from <50% Chapter 2 threshold', () => {
    const trend = [{academic_year:'Y1',classes:1,enrollments:100},{academic_year:'Y2',classes:1,enrollments:100}];
    const mkRow = (resp, elig) => [{valid_enrollment_count:elig,room_capacity:50,capacity_utilization_pct:70,rating_sum:resp*4,valid_rating_count:resp,valid_response_count:resp,survey_eligible_count:elig}];
    assert.equal(A.SIGNAL_RULES.warnResponseRate, 40);
    const mild = A.expansionSignal(trend, mkRow(22, 50), 4.0); // 44% -> <50% only
    assert.deepEqual(mild.flags, ['low_response']);
    const severe = A.expansionSignal(trend, mkRow(15, 50), 4.0); // 30% -> <50% and <40%
    assert.ok(severe.flags.includes('low_response'));
    assert.ok(severe.flags.includes('very_low_response'));
});

test('facultyRatingBoxes computes exact quartiles excluding the target course', () => {
    const mk = (cid, sum, cnt) => ({faculty_id:'F1',course_id:cid,semester_id:'T1',semester_order:1,rating_sum:sum,valid_rating_count:cnt});
    const sections = [mk('C0', 20, 10), mk('C1', 30, 10), mk('C2', 35, 10), mk('C3', 40, 10), mk('C4', 45, 10), mk('C5', 50, 10)];
    const boxes = A.facultyRatingBoxes(sections, 'F1', 'C0');
    assert.equal(boxes.length, 1);
    assert.equal(boxes[0].n, 5);
    assert.equal(boxes[0].min, 3);
    assert.equal(boxes[0].q1, 3.5);
    assert.equal(boxes[0].median, 4);
    assert.equal(boxes[0].q3, 4.5);
    assert.equal(boxes[0].max, 5);
});

test('courseOutcomesScatter and courseOutcomeTrend weight grades and pass/withdraw rates from numerators', () => {
    const s = [
        {semester_id:'T1',semester_label:'T1',semester_order:1,faculty_id:'F1',faculty_name:'Khoa A',course_id:'C1',course_code:'M1',course_name:'Mon 1',instructor_id:'I1',valid_enrollment_count:90,withdrawn_count:10,completed_count:80,passed_count:72,avg_final_grade:6.0,rating_sum:300,valid_rating_count:100},
        {semester_id:'T1',semester_label:'T1',semester_order:1,faculty_id:'F1',faculty_name:'Khoa A',course_id:'C2',course_code:'M2',course_name:'Mon 2',instructor_id:'I2',valid_enrollment_count:95,withdrawn_count:5,completed_count:100,passed_count:98,avg_final_grade:8.0,rating_sum:420,valid_rating_count:100}
    ];
    const pts = A.courseOutcomesScatter(s, ['T1']);
    assert.equal(pts.length, 2);
    assert.equal(pts[0].avg_final_grade, 6.0);
    assert.equal(pts[0].pass_rate, 90);
    assert.equal(pts[0].withdraw_rate, 10);
    const tr = A.courseOutcomeTrend(s, {course_id:'C1',instructor_id:'all'});
    assert.equal(tr[0].pass_rate, 90);
    assert.equal(tr[0].withdraw_rate, 10);
    assert.equal(tr[0].faculty_pass_rate, 98);
    assert.equal(tr[0].faculty_withdraw_rate, 5);
});
