/* Static VM integration checks and actual application SVG exports.
 * This is not a browser layout or interaction test; browser limitations are separate.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dist = path.join(root, 'hust-dashboard/dist');
const output = path.join(root, 'outputs/hust_delivery');
const elements = new Map();
function element(id) {
    if (!elements.has(id)) elements.set(id, {id, innerHTML:'', textContent:'', value:'', dataset:{}, addEventListener(){}, focus(){}, showModal(){this.open=true;}, close(){this.open=false;}});
    return elements.get(id);
}
const document = {getElementById:element,querySelectorAll:()=>[],activeElement:null,body:{dataset:{}},createElement:()=>element('download')};
const context = {document, location:{hash:''}, URLSearchParams, URL, Blob, setTimeout:()=>0, clearTimeout(){}, console, addEventListener(){}, print(){}};
context.window = context;
vm.createContext(context);
for (const file of ['data.js','analytics.js','app.js']) vm.runInContext(fs.readFileSync(path.join(dist,file),'utf8'),context,{filename:file});
const checks=[];
const assert=(condition,message)=>{if(!condition)throw new Error(message);checks.push(message);};
const charts=path.join(output,'charts');fs.mkdirSync(charts,{recursive:true});
const previews=path.join(output,'previews');fs.mkdirSync(previews,{recursive:true});
function render(view,name=view) {
    context.HUST_APP.state.view=view;context.HUST_APP.render();
    const html=element('main').innerHTML;
    assert(html.includes('<h1>') && !html.includes('NaN'),'Page '+name+' renders without invalid numeric content');
    const svgs=[...html.matchAll(/<svg\b[\s\S]*?<\/svg>/g)].map(m=>m[0]);
    svgs.forEach((svg,i)=>fs.writeFileSync(path.join(charts,name+'_'+i+'.svg'),svg));
    fs.writeFileSync(path.join(previews,name+'.html'),'<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+name+' · bản xuất tĩnh</title><style>'+fs.readFileSync(path.join(dist,'styles.css'),'utf8')+'</style><body><main>'+html+'</main></body></html>');
    return html;
}
render('overview');
assert(element('main').innerHTML.includes('41.581') && element('main').innerHTML.includes('&gt; 59.000'),'Observed headcount and strict lower bound appear in overview');
render('standards');
assert(context.HUST_APP.exportRows.length===9,'Nine published standards are available');
context.HUST_APP.state.standardGroup='5.2';render('standards','standards_dropout');
assert(context.HUST_APP.exportRows.length===2,'Dropout filter narrows to two opposite-direction thresholds');
context.HUST_APP.state.standardGroup='all';
render('graduates');
assert(context.HUST_APP.exportRows.reduce((s,r)=>s+r.reported_count,0)===220,'Graduate alignment denominator is 220');
context.HUST_APP.state.graduateGroup='monthly_income';render('graduates','graduates_income');
assert(context.HUST_APP.exportRows.reduce((s,r)=>s+r.reported_count,0)===212,'Income denominator is independently 212');
render('reference','reference_haui');
assert(context.HUST_APP.exportRows.length===37,'HaUI selected unit has 37 item comparisons');
context.HUST_APP.state.reference='uit';render('reference','reference_uit');
assert(context.HUST_APP.exportRows.reduce((s,r)=>s+r.timetable_count,0)===31250,'UIT denominator remains course-registration opportunities');
const uitRateSvg=(element('main').innerHTML.match(/<svg[^>]*aria-label="UIT tỷ lệ phản hồi theo đơn vị"[\s\S]*?<\/svg>/)||[''])[0];
assert(uitRateSvg.includes('>100<') && !uitRateSvg.includes('>23<') && !uitRateSvg.includes('>92<'),'UIT percentage bar chart uses 0-100 round axis ticks');
context.HUST_APP.state.reference='haui';render('reference','reference_haui');
const hauiHtml=element('main').innerHTML;
const hauiSvg=(hauiHtml.match(/<svg[^>]*aria-label="So sánh HaUI năm 2023"[\s\S]*?<\/svg>/)||[''])[0];
assert(hauiSvg.includes('>70<') && hauiSvg.includes('>85<') && !hauiSvg.includes('>74<') && !hauiSvg.includes('>91<'),'HaUI dot plot uses even 5-point axis ticks');
assert(!hauiHtml.includes('<i class="square"></i>Chỉ số cấp trường'),'HaUI legend matches actual benchmark mark');
render('standards');
const stdSvg=(element('main').innerHTML.match(/<svg[^>]*aria-label="Đối chiếu số công bố với ngưỡng chuẩn"[\s\S]*?<\/svg>/)||[''])[0];
assert(stdSvg.includes('>0%<'),'Standards bullet chart marks 0% baseline explicitly');
/* Step 01: Macro Portfolio Overview checks */
render('portfolio');
assert(context.HUST_APP.exportRows.length===20 && context.HUST_APP.exportRows.every(r=>r.data_classification==='SYNTHETIC_DEMO_NOT_HUST'),'Step 01 Portfolio exports 20 classified HUST course rows');
const top10OvCols=(element('main').innerHTML.match(/class="col-pick"/g)||[]).length;
assert(top10OvCols===10 && element('main').innerHTML.includes('Biểu đồ cột ngang xếp hạng các học phần') && !element('main').innerHTML.includes('rotate(-40'),'Step 01 Top 10 mode renders 10 horizontal ranking bars without angled text');
context.HUST_APP.state.portfolioTab='all';context.HUST_APP.render();
const allOvCols=(element('main').innerHTML.match(/class="col-pick"/g)||[]).length;
assert(allOvCols===20 && !element('main').innerHTML.includes('rotate(-40'),'Step 01 All-20 mode renders all 20 courses horizontally without angled text');
const allHeatRows=(element('main').innerHTML.match(/<g class="heat-row"/g)||[]).length;
const richRows=(element('main').innerHTML.match(/class="tr-pick/g)||[]).length;
const dataBars=(element('main').innerHTML.match(/class="dbar-fill"/g)||[]).length;
const tableSparks=(element('main').innerHTML.match(/class="table-spark"/g)||[]).length;
assert(allHeatRows===20 && richRows===20 && dataBars===100 && tableSparks===20,'Step 01 renders 20-row Q01-Q05 Heatmap and 20-row Rich Data Table with 100 Data Bars & 20 Sparklines');
context.HUST_APP.state.portfolio.faculty_id='FAC01';context.HUST_APP.render();
const facOvCols=(element('main').innerHTML.match(/class="col-pick"/g)||[]).length;
const facHeatRows=(element('main').innerHTML.match(/<g class="heat-row"/g)||[]).length;
assert(facOvCols===7 && facHeatRows===7,'Step 01 unit filter scopes Ranking and Heatmap together to 7 CNTT&TT courses');
context.HUST_APP.state.portfolio={faculty_id:'all',period:'recent'};context.HUST_APP.state.portfolioTab='top10';
for (const m of ['rating','enrollments','utilization','fail','withdraw']) {
    context.HUST_APP.state.portfolioMetric=m;context.HUST_APP.render();
    assert(!element('main').innerHTML.includes('NaN'),'Step 01 metric '+m+' renders cleanly without NaN');
}
context.HUST_APP.state.portfolioMetric='rating';

/* Step 02: Single-Course Deep Dive checks (zero duplication with Step 01!) */
render('course');
const courseRows=context.HUST_APP.exportRows;
assert(courseRows.length===6 && courseRows.every(r=>r.data_classification==='SYNTHETIC_DEMO_NOT_HUST'),'Step 02 Course Deep Dive exports six classified semester rows');
assert(element('main').innerHTML.includes('IT3011') && element('main').innerHTML.includes('Cấu trúc dữ liệu và thuật toán') && element('main').innerHTML.includes('Giữ quy mô hiện tại') && element('main').innerHTML.includes('Chất lượng giảng dạy &amp; học tập ổn định'),'Step 02 default IT3011 renders cleanly with balanced status');
assert(!element('main').innerHTML.includes('Biểu đồ nhiệt (Heatmap)') && !element('main').innerHTML.includes('Bảng tổng hợp chỉ số học phần') && !element('main').innerHTML.includes('class="col-pick"'),'Step 02 has zero duplicate macro widgets (no multi-course overview, heatmap, or 20-course table)');
assert(element('main').innerHTML.includes('Tỷ lệ đăng ký lớp') && element('main').innerHTML.includes('Tỷ lệ trượt môn') && element('main').innerHTML.includes('Tỷ lệ hủy học phần') && element('main').innerHTML.includes('/ 5') && !/\/\s*4(?!\d)/.test(element('main').innerHTML) && !element('main').innerHTML.includes('Phản hồi &lt; 50%'),'Step 02 renders 1-5 rating scale, registration, fail rate, and withdrawal rate KPIs');
assert(!/PGS\.TS\.|TS\.|ThS\.|course-instructor_id|Phân công số lớp/.test(element('main').innerHTML),'All personal instructor names, instructor filter, and instructor workload blocks are hidden');
assert(element('main').innerHTML.includes('Đường xu hướng phổ điểm') && element('main').innerHTML.includes('Biểu đồ Pareto') && element('main').innerHTML.includes('Mốc Pareto 80%') && element('main').innerHTML.includes('Xu hướng tỷ lệ trượt môn') && element('main').innerHTML.includes('Xu hướng tỷ lệ hủy học phần'),'Step 02 renders grade distribution curve, 80/20 Pareto root-cause chart, and all 4 6-semester trends');
context.HUST_APP.state.course={faculty_id:'FAC02',course_id:'CRS013',instructor_id:'all',period:'recent'};render('course','course_em3130');
assert(element('main').innerHTML.includes('EM3130') && element('main').innerHTML.includes('Trường Kinh tế') && element('main').innerHTML.includes('Giữ quy mô hiện tại') && element('main').innerHTML.includes('Ưu tiên xem lại chất lượng giảng dạy'),'EM3130 (Kinh tế lượng) keeps size but is flagged below unit peers');
context.HUST_APP.state.course={faculty_id:'FAC01',course_id:'CRS004',instructor_id:'all',period:'recent'};render('course','course_it3030');
assert(element('main').innerHTML.includes('Cân nhắc gộp hoặc giảm lớp') && element('main').innerHTML.includes('IT3030'),'IT3030 sustained decline produces a shrink signal');
assert(!/[▲▼]\s*[+−±]/.test(element('main').innerHTML),'Course Metrics avoids double sign arrows like ▼ −51,9%');
assert(element('main').innerHTML.includes('79%'),'IT3030 KPI summary reconciles the 6-semester -79% decline');
context.HUST_APP.state.course={faculty_id:'FAC01',course_id:'CRS001',instructor_id:'all',period:'2024-2025-S2'};render('course','course_it1110');
assert(element('main').innerHTML.includes('Cân nhắc mở thêm lớp') && element('main').innerHTML.includes('IT1110'),'IT1110 in 2024-2025 HK2 (94% full, demand not falling) produces an expand signal');
context.HUST_APP.state.course={faculty_id:'FAC03',course_id:'CRS018',instructor_id:'all',period:'recent'};context.HUST_APP.render();
assert(element('main').innerHTML.includes('EE2021') && element('main').innerHTML.includes('Theo dõi độ khó'),'EE2021 (Lý thuyết mạch điện I) flags low pass rate (<85%) for academic support');
context.HUST_APP.state.course={faculty_id:'FAC01',course_id:'CRS002',instructor_id:'all',period:'recent',weight:'response'};context.HUST_APP.render();
assert(!element('main').innerHTML.includes('synthetic-banner') && !element('main').innerHTML.includes('preset-bar'),'Yellow synthetic banner and quick presets are removed as requested');
assert(element('navigation').innerHTML.includes('Toàn cảnh học phần') && element('navigation').innerHTML.includes('Chi tiết học phần') && !element('navigation').innerHTML.includes('Tham chiếu Việt Nam') && !element('navigation').innerHTML.includes('Khảo sát & đầu ra') && !element('navigation').innerHTML.includes('Tổng quan & chuẩn HUST'),'Sidebar presents clean 2-step flow: 01 Toàn cảnh học phần -> 02 Chi tiết học phần -> Nguồn & dữ liệu');
for (const c of [...new Map(context.HUST_DATA.demo.sections.map(r=>[r.course_id,r])).values()]) {
    context.HUST_APP.state.course={faculty_id:c.faculty_id,course_id:c.course_id,instructor_id:'all',period:'recent',weight:'section'};context.HUST_APP.render();
    const html=element('main').innerHTML, all=context.HUST_DATA.demo.sections.filter(r=>r.course_id===c.course_id);
    const svgOf=label=>(html.match(new RegExp('<svg[^>]*aria-label="'+label+'[\\s\\S]*?</svg>'))||[''])[0];
    const enrSvg=svgOf('Lượt đăng ký theo học kỳ');
    const segments=(enrSvg.match(/<g><title>/g)||[]).length;
    const deptCircles=[...enrSvg.matchAll(/<circle[^>]*cx="([^"]+)"[^>]*cy="([^"]+)"[^>]*r="3"/g)].map(m=>({x:+m[1],y:+m[2]}));
    const topTexts=[...enrSvg.matchAll(/<text class="halo" x="([^"]+)" y="([^"]+)"/g)].map(m=>({x:+m[1],y:+m[2]}));
    for(const d of deptCircles){
        for(const t of topTexts){
            if(Math.abs(d.x-t.x)<5 && Math.abs(d.y-(t.y-4))<8) throw new Error('Enrollment label hits benchmark dot in '+c.course_code);
        }
    }
    const dots=(svgOf('Điểm đánh giá từng lớp').match(/<circle[^>]*fill="#9dc3e6"/g)||[]).length;
    const boxes=(svgOf('Điểm đánh giá từng lớp').match(/<rect[^>]*fill="#e2e8f0"/g)||[]).length;
    const recent=[...new Set(all.map(r=>r.semester_order))].sort((a,b)=>a-b).slice(-2);
    const capSecs=(html.match(/class="cap-section"/g)||[]).length;
    if(segments!==all.length||dots!==all.length||boxes<6||capSecs!==all.filter(r=>recent.includes(r.semester_order)).length||html.includes('NaN')) throw new Error('Section coverage failed for '+c.course_code+': '+segments+'/'+dots+'/'+boxes+'/'+capSecs+' of '+all.length);
}
assert(true,'All 20 courses draw every section in enrollment segments, rating dots and capacity meters, whatever the section count per semester');
const totals=context.HUST_DATA.demo.sections;
assert(context.HUSTAnalytics.summarize(totals).enrollments===10674 && context.HUSTAnalytics.summarize(totals).responses===7969,'Demo source totals reconcile to 10,674 enrollments and 7,969 responses');
render('sources');
assert(context.HUST_APP.exportRows.length===context.HUST_DATA.sources.length,'Source catalog renders all known records');
context.HUST_APP.state.sourceSearch='HUST';render('sources','sources_hust');
assert(context.HUST_APP.exportRows.length<context.HUST_DATA.sources.length,'Source search narrows the catalog');
fs.writeFileSync(path.join(output,'render_qa.json'),JSON.stringify({status:'passed',test_type:'Static VM rendering and aggregation integration, not browser layout/interaction',checks,chart_svg_count:fs.readdirSync(charts).filter(f=>f.endsWith('.svg')).length},null,2));
console.log('PASS:',checks.length,'static rendering/data integration checks; exported actual app SVG charts.');
