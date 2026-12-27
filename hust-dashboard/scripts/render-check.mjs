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
render('course');
const courseRows=context.HUST_APP.exportRows;
assert(courseRows.length===6 && courseRows.every(r=>r.data_classification==='SYNTHETIC_DEMO_NOT_HUST'),'Course Metrics default exports six classified semester rows');
assert(element('main').innerHTML.includes('Giữ quy mô hiện tại') && element('main').innerHTML.includes('ưu tiên xem lại chất lượng'),'EC305 keeps size but is flagged below department peers');
context.HUST_APP.state.course={faculty_id:'FAC01',course_id:'CRS004',instructor_id:'all',period:'recent'};render('course','course_cs204');
assert(element('main').innerHTML.includes('Cân nhắc gộp hoặc giảm lớp'),'CS204 sustained decline produces a shrink signal');
assert(!/[▲▼]\s*[+−±]/.test(element('main').innerHTML),'Course Metrics avoids double sign arrows like ▼ −51,9%');
assert(element('main').innerHTML.includes('79%'),'CS204 KPI summary reconciles the 6-semester -79% decline shown on preset');
context.HUST_APP.state.course={faculty_id:'FAC01',course_id:'CRS001',instructor_id:'all',period:'2024-2025-S2'};render('course','course_cs101');
assert(element('main').innerHTML.includes('Cân nhắc mở thêm lớp'),'CS101 in 2024-2025 HK2 (94% full, demand not falling) produces an expand signal');
context.HUST_APP.state.course={faculty_id:'FAC03',course_id:'CRS016',instructor_id:'all',period:'2024-2025-S1'};context.HUST_APP.render();
assert(element('main').innerHTML.includes('40%'),'EN102 <40% response triggers explicit <40% warning badge');
for (const preset of [
    {faculty_id:'FAC02',course_id:'CRS013',instructor_id:'all',period:'recent'},
    {faculty_id:'FAC01',course_id:'CRS004',instructor_id:'all',period:'recent'},
    {faculty_id:'FAC01',course_id:'CRS001',instructor_id:'all',period:'2024-2025-S2'},
    {faculty_id:'FAC03',course_id:'CRS016',instructor_id:'all',period:'2024-2025-S1'},
    {faculty_id:'FAC03',course_id:'CRS018',instructor_id:'all',period:'recent'}
]) {
    context.HUST_APP.state.course={...preset,weight:'response'};context.HUST_APP.render();
    const pSvg=(element('main').innerHTML.match(/<svg[^>]*aria-label="Tổng quan 20 học phần[\s\S]*?<\/svg>/)||[''])[0];
    const lastCircle=pSvg.lastIndexOf('<circle');
    const courseLabels=[...pSvg.matchAll(/<text[^>]*data-label-course="([^"]+)"[^>]*x="([^"]+)"[^>]*y="([^"]+)"[^>]*text-anchor="([^"]+)"[^>]*>([^<]+)<\/text>/g)];
    assert(courseLabels.length>=3 && pSvg.indexOf('data-label-course=')>lastCircle,'Portfolio course labels render in a top layer above all circles');
    const circles=[...pSvg.matchAll(/<circle[^>]*cx="([^"]+)"[^>]*cy="([^"]+)"[^>]*r="([^"]+)"/g)].map(m=>({x:+m[1],y:+m[2],r:+m[3]}));
    const boxes=courseLabels.map(m=>{const x=+m[2],y=+m[3],anc=m[4],w=m[5].length*7.2;const x0=anc==='end'?x-w:anc==='middle'?x-w/2:x;return {code:m[1],x0,x1:x0+w,y0:y-10,y1:y+3};});
    for(let i=0;i<boxes.length;i++){
        for(let j=i+1;j<boxes.length;j++){
            const a=boxes[i],b=boxes[j];
            if(a.x0<b.x1&&a.x1>b.x0&&a.y0<b.y1&&a.y1>b.y0) throw new Error('Portfolio label overlap: '+a.code+' vs '+b.code);
        }
        for(const c of circles){
            const b=boxes[i];
            if(c.x+c.r-1.5>b.x0&&c.x-c.r+1.5<b.x1&&c.y+c.r-1.5>b.y0&&c.y-c.r+1.5<b.y1) throw new Error('Portfolio label-circle overlap on '+b.code);
        }
    }
    if(preset.course_id==='CRS016') assert(/data-pick-course="CRS016"[\s\S]*?<circle[^>]*fill="#ffffff"/i.test(pSvg),'Selected low-response course keeps hollow fill');
}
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
    const recent=[...new Set(all.map(r=>r.semester_order))].sort((a,b)=>a-b).slice(-2);
    const meters=(html.match(/class="meter-row"/g)||[]).length;
    if(segments!==all.length||dots!==all.length||meters!==all.filter(r=>recent.includes(r.semester_order)).length||html.includes('NaN')) throw new Error('Section coverage failed for '+c.course_code+': '+segments+'/'+dots+'/'+meters+' of '+all.length);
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
