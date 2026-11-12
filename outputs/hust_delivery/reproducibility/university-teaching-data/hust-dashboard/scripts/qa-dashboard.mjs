import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const output = path.join(root, 'outputs/hust_delivery/screenshots');
fs.mkdirSync(output, {recursive: true});
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files', '--remote-debugging-pipe', '--user-data-dir=/tmp/hust-delivery-chrome'], {stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe']});
let nextId = 1, buffer = Buffer.alloc(0), sessionId, errors = [], log = '', pending = new Map();
chrome.stderr.on('data', chunk => {log = (log + chunk).slice(-6000);});
chrome.stdio[3].on('error', () => {});
chrome.stdio[4].on('error', error => {log += '\n' + error.message;});
chrome.stdio[4].on('data', chunk => {
    buffer = Buffer.concat([buffer, chunk]);
    let end;
    while ((end = buffer.indexOf(0)) !== -1) {
        const message = JSON.parse(buffer.subarray(0, end).toString());
        buffer = buffer.subarray(end + 1);
        if (message.id && pending.has(message.id)) {
            const {resolve, reject, timeout} = pending.get(message.id);
            clearTimeout(timeout); pending.delete(message.id);
            if (message.error) reject(new Error(JSON.stringify(message.error))); else resolve(message.result);
        }
        if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
    }
});
chrome.on('exit', code => {for (const request of pending.values()) request.reject(new Error('Chrome exited ' + code + ': ' + log));});
function send(method, params = {}, useSession = true) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {pending.delete(id); reject(new Error('CDP timeout: ' + method + ': ' + log));}, 20000);
        pending.set(id, {resolve, reject, timeout});
        chrome.stdio[3].write(JSON.stringify({id, method, params, ...(useSession && sessionId ? {sessionId} : {})}) + '\0');
    });
}
async function evaluate(expression) {
    const result = await send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
}
async function ready() {
    for (let i = 0; i < 40; i++) {
        if (await evaluate('Boolean(window.HUST_APP || window.HUST_PRESENTATION)')) return;
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error('Application did not initialize');
}
async function screenshot(name, width = 1600, height = 1100) {
    await send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: width < 600});
    await evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');
    const result = await send('Page.captureScreenshot', {format: 'png', captureBeyondViewport: false});
    fs.writeFileSync(path.join(output, name + '.png'), Buffer.from(result.data, 'base64'));
}
const checks = [];
function assert(condition, message) {if (!condition) throw new Error(message); checks.push(message);}
try {
    const target = await send('Target.createTarget', {url: 'about:blank'}, false);
    const attached = await send('Target.attachToTarget', {targetId: target.targetId, flatten: true}, false);
    sessionId = attached.sessionId;
    await send('Page.enable'); await send('Runtime.enable');
    const url = pathToFileURL(path.join(root, 'hust-dashboard/dist/index.html')).href;
    await send('Page.navigate', {url}); await ready();
    assert((await evaluate('document.querySelectorAll(".kpi").length')) === 4, 'HUST overview renders four KPI cards');
    assert((await evaluate('document.body.innerText.includes("41.581") && document.body.innerText.includes("> 59.000")')), 'HUST headcount and more-than bound render correctly');
    await screenshot('hust_overview');
    for (const route of ['standards', 'graduates', 'reference', 'demo', 'sources']) {
        await evaluate(`location.hash=${JSON.stringify(route)}`);
        for (let i = 0; i < 15 && await evaluate('document.body.dataset.view') !== route; i++) await new Promise(r => setTimeout(r, 60));
        assert((await evaluate('document.body.dataset.view')) === route, route + ' navigation works');
        assert((await evaluate('document.querySelector("main h1").innerText.length')) > 8, route + ' has visible page heading');
        if (route !== 'sources') await screenshot(route === 'reference' ? 'reference_haui' : route === 'demo' ? 'synthetic_demo' : 'hust_' + route, 1600, route === 'demo' ? 1500 : 1100);
    }
    await evaluate('location.hash="standards"');
    await evaluate('new Promise(r=>setTimeout(r,80))');
    await evaluate('document.querySelector("#standard-group").value="5.2";document.querySelector("#standard-group").dispatchEvent(new Event("change"))');
    assert((await evaluate('window.HUST_APP.exportRows.length')) === 2, 'HUST standard group filter selects two dropout measures');
    await evaluate('document.querySelector("#source-button").click()');
    assert((await evaluate('document.querySelector("dialog").open')), 'Source dialog opens');
    await evaluate('document.querySelector("#close-dialog").click()');
    assert(!(await evaluate('document.querySelector("dialog").open')), 'Source dialog closes');
    await evaluate('location.hash="graduates"');await evaluate('new Promise(r=>setTimeout(r,80))');
    await evaluate('document.querySelector("#graduate-group").value="monthly_income";document.querySelector("#graduate-group").dispatchEvent(new Event("change"))');
    assert((await evaluate('window.HUST_APP.exportRows.reduce((s,r)=>s+r.reported_count,0)')) === 212, 'HUST income group retains its own denominator 212');
    await evaluate('location.hash="reference?source=uit"'); await evaluate('new Promise(r=>setTimeout(r,80))');
    assert((await evaluate('window.HUST_APP.exportRows.reduce((s,r)=>s+r.timetable_count,0)')) === 31250, 'UIT uses 31,250 course-registration opportunities');
    await screenshot('reference_uit');
    await evaluate('location.hash="demo"');await evaluate('new Promise(r=>setTimeout(r,80))');
    await evaluate('document.querySelector("#reset-demo").click()');
    assert((await evaluate('window.HUST_APP.exportRows.length')) > 0, 'Demo reset yields real synthetic section records');
    await evaluate('document.querySelector("#demo-faculty_id").value="FAC01";document.querySelector("#demo-faculty_id").dispatchEvent(new Event("change"))');
    await evaluate('document.querySelector("#demo-course_id").value="CRS004";document.querySelector("#demo-course_id").dispatchEvent(new Event("change"))');
    assert((await evaluate('window.HUST_APP.exportRows.every(r=>r.faculty_id==="FAC01" && r.course_id==="CRS004")')), 'Demo faculty/course filters apply to every exported row');
    assert((await evaluate('window.HUST_APP.exportRows.every(r=>r.data_classification==="SYNTHETIC_DEMO_NOT_HUST")')), 'Synthetic exports carry explicit classification');
    await evaluate('location.hash="sources"');await evaluate('new Promise(r=>setTimeout(r,80))');
    await evaluate('document.querySelector("#source-search").value="HUST";document.querySelector("#source-search").dispatchEvent(new Event("input"))');
    assert((await evaluate('window.HUST_APP.exportRows.length')) < (await evaluate('window.HUST_DATA.sources.length')), 'Source search narrows the catalog');
    await screenshot('sources');
    await evaluate('location.hash="overview"');await evaluate('new Promise(r=>setTimeout(r,80))');
    await screenshot('hust_mobile', 390, 844);
    assert((await evaluate('document.documentElement.scrollWidth <= innerWidth + 1')), 'Mobile overview has no horizontal page overflow');
    assert(errors.length === 0, 'No uncaught browser JavaScript exceptions');
    const presentation = pathToFileURL(path.join(root, 'hust-dashboard/dist/presentation.html')).href;
    if (fs.existsSync(path.join(root, 'hust-dashboard/dist/presentation.html'))) {
        await send('Page.navigate', {url: presentation});await ready();
        assert((await evaluate('window.HUST_PRESENTATION.slideCount')) === 12, 'Web presentation contains 12 slides');
        await screenshot('presentation_cover', 1600, 900);
        await evaluate('document.querySelector("#next-slide").click()');
        assert((await evaluate('window.HUST_PRESENTATION.index')) === 1, 'Presentation next-slide control works');
    }
    fs.writeFileSync(path.join(root, 'outputs/hust_delivery/browser_qa.json'), JSON.stringify({status: 'passed', checks, screenshots: fs.readdirSync(output).filter(f => f.endsWith('.png')), uncaught_exceptions: errors}, null, 2));
    console.log('PASS:', checks.length, 'browser checks;', fs.readdirSync(output).filter(f => f.endsWith('.png')).length, 'screenshots');
} catch (error) {
    fs.writeFileSync(path.join(root, 'outputs/hust_delivery/browser_qa.json'), JSON.stringify({status: 'failed', checks, error: String(error), uncaught_exceptions: errors, chrome_log: log}, null, 2));
    console.error(error); process.exitCode = 1;
} finally {
    try {if (chrome.exitCode === null && chrome.signalCode === null) await send('Browser.close', {}, false);} catch {}
    chrome.kill();
}
