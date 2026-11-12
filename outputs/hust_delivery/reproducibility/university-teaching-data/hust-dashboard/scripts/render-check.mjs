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
render('demo');
assert(context.HUST_APP.exportRows.length>0 && context.HUST_APP.exportRows.every(r=>r.data_classification==='SYNTHETIC_DEMO_NOT_HUST'),'Demo default has matching, explicitly classified synthetic sections');
context.HUST_APP.state.demo={academic_year:'all',semester_id:'all',faculty_id:'all',course_id:'all',instructor_id:'all'};render('demo','demo_all');
assert(context.HUST_APP.exportRows.length===267,'Unfiltered demo has exactly 267 active class sections');
const summary=context.HUSTAnalytics.summarize(context.HUST_APP.exportRows);
assert(summary.enrollments===10674 && summary.responses===7969,'Demo source totals reconcile to 10,674 enrollments and 7,969 responses');
render('sources');
assert(context.HUST_APP.exportRows.length===context.HUST_DATA.sources.length,'Source catalog renders all known records');
context.HUST_APP.state.sourceSearch='HUST';render('sources','sources_hust');
assert(context.HUST_APP.exportRows.length<context.HUST_DATA.sources.length,'Source search narrows the catalog');
fs.writeFileSync(path.join(output,'render_qa.json'),JSON.stringify({status:'passed',test_type:'Static VM rendering and aggregation integration, not browser layout/interaction',checks,chart_svg_count:fs.readdirSync(charts).filter(f=>f.endsWith('.svg')).length},null,2));
console.log('PASS:',checks.length,'static rendering/data integration checks; exported actual app SVG charts.');
