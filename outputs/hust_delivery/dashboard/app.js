(function () {
    'use strict';
    const D = window.HUST_DATA, A = window.HUSTAnalytics;
    /* Map synthetic faculty/course display names to authentic HUST (Đại học Bách khoa Hà Nội)
       constituent Schools and official course codes/titles while keeping underlying seed-42 data intact. */
    const HUST_SCHOOLS = {
        FAC01: {full: 'Trường Công nghệ Thông tin và Truyền thông', short: 'Trường CNTT&TT'},
        FAC02: {full: 'Trường Kinh tế', short: 'Trường Kinh tế'},
        FAC03: {full: 'Trường Điện - Điện tử', short: 'Trường Điện - Điện tử'}
    };
    const HUST_COURSES = {
        CRS001: {code: 'IT1110', name: 'Tin học đại cương'},
        CRS002: {code: 'IT3011', name: 'Cấu trúc dữ liệu và thuật toán'},
        CRS003: {code: 'IT3090', name: 'Cơ sở dữ liệu'},
        CRS004: {code: 'IT3030', name: 'Kiến trúc máy tính'},
        CRS005: {code: 'IT3080', name: 'Mạng máy tính'},
        CRS006: {code: 'IT3190', name: 'Nhập môn học máy và khai phá dữ liệu'},
        CRS007: {code: 'IT3150', name: 'Project I'},
        CRS008: {code: 'EM3100', name: 'Kinh tế học vi mô'},
        CRS009: {code: 'EM1010', name: 'Quản trị học đại cương'},
        CRS010: {code: 'EM3519', name: 'Tài chính doanh nghiệp'},
        CRS011: {code: 'EM3417', name: 'Quản trị sản xuất'},
        CRS012: {code: 'EM3211', name: 'Nguyên lý Marketing'},
        CRS013: {code: 'EM3130', name: 'Kinh tế lượng'},
        CRS014: {code: 'EM3310', name: 'Mô phỏng hoạt động kinh doanh'},
        CRS015: {code: 'EE2012', name: 'Kỹ thuật điện'},
        CRS016: {code: 'ET2012', name: 'Kỹ thuật điện tử'},
        CRS017: {code: 'EE3280', name: 'Lý thuyết điều khiển tự động I'},
        CRS018: {code: 'EE2021', name: 'Lý thuyết mạch điện I'},
        CRS019: {code: 'EE2000', name: 'Tín hiệu và hệ thống'},
        CRS020: {code: 'EE3410', name: 'Điện tử công suất'}
    };
    const SURVEY_CRITERIA = {
        Q01: {
            code: 'TC1',
            short: 'Nội dung môn',
            title: 'Đề cương & nội dung học phần',
            desc: 'Chuẩn đầu ra phổ biến rõ từ đầu kỳ; kiến thức hệ thống, cập nhật và vừa sức theo số tín chỉ.'
        },
        Q02: {
            code: 'TC2',
            short: 'Phương pháp dạy',
            title: 'Phương pháp giảng dạy & truyền đạt',
            desc: 'Bài giảng trình bày mạch lạc, dễ hiểu; gắn kết rõ lý thuyết với ví dụ và bài toán thực tế.'
        },
        Q03: {
            code: 'TC3',
            short: 'Tạo hứng thú',
            title: 'Tương tác & tạo hứng thú học tập',
            desc: 'Giờ học khuyến khích trao đổi, giải đáp thắc mắc kịp thời và khơi gợi động lực tự học.'
        },
        Q04: {
            code: 'TC4',
            short: 'Học liệu & slide',
            title: 'Giáo trình, slide & học liệu thực hành',
            desc: 'Slide bài giảng, tài liệu tham khảo và hướng dẫn bài tập/thí nghiệm đầy đủ, dễ tra cứu.'
        },
        Q05: {
            code: 'TC5',
            short: 'Kiểm tra & thi',
            title: 'Kiểm tra, chấm điểm & đánh giá',
            desc: 'Trọng số điểm quá trình – cuối kỳ công khai; đề thi công bằng, bám sát chuẩn đầu ra.'
        },
        OVERALL: {
            code: 'Tổng TB',
            short: 'TB 5 tiêu chí',
            title: 'Điểm trung bình tổng hợp 5 tiêu chí',
            desc: 'Trung bình cộng điểm phản hồi của sinh viên trên 5 tiêu chí khảo sát (thang Likert 1–5).'
        }
    };
    if (D && D.demo && !D.demo._hustMapped) {
        for (const list of [D.demo.sections, D.demo.survey, D.demo.grades]) {
            if (!Array.isArray(list)) continue;
            for (const row of list) {
                if (HUST_SCHOOLS[row.faculty_id]) row.faculty_name = HUST_SCHOOLS[row.faculty_id].full;
                if (HUST_COURSES[row.course_id]) {
                    row.course_code = HUST_COURSES[row.course_id].code;
                    row.course_name = HUST_COURSES[row.course_id].name;
                }
                if (row.question_id && SURVEY_CRITERIA[row.question_id]) {
                    row.question_text = SURVEY_CRITERIA[row.question_id].title + ': ' + SURVEY_CRITERIA[row.question_id].desc;
                }
            }
        }
        /* Expressive 1-5 evaluation scale with realistic spread across courses, semesters, sections, and Q01-Q05 criteria. */
        const COURSE_DELTA = {
            CRS007: 0.24, CRS003: 0.12, CRS002: -0.04, CRS006: -0.24, CRS001: -0.28, CRS005: -0.50, CRS004: -0.90,
            CRS012: 0.24, CRS011: 0.08, CRS008: -0.06, CRS014: -0.24, CRS009: -0.32, CRS010: -0.48, CRS013: -0.14,
            CRS019: 0.22, CRS015: 0.04, CRS020: -0.14, CRS018: -0.10, CRS016: -0.34, CRS017: -0.72
        };
        const Q_BASE = {Q01: 0.16, Q02: 0.12, Q03: -0.25, Q04: 0.10, Q05: -0.13};
        const secHash = s => {let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997; return h / 997;};
        const surveyBySec = new Map();
        for (const r of (D.demo.survey || [])) {
            if (!surveyBySec.has(r.section_id)) surveyBySec.set(r.section_id, []);
            surveyBySec.get(r.section_id).push(r);
        }
        for (const sec of (D.demo.sections || [])) {
            const ord = Number(sec.semester_order) || 1;
            const slope = sec.course_id === 'CRS002' ? (ord - 4.5) * 0.075
                : sec.course_id === 'CRS004' ? -(ord - 3.5) * 0.05
                : (secHash(sec.course_id) - 0.5) * 0.04 * (ord - 3.5);
            const secJ = (secHash(sec.section_id) - 0.5) * 0.26;
            const delta = (COURSE_DELTA[sec.course_id] || 0) + slope + secJ;
            const sRows = surveyBySec.get(sec.section_id) || [];
            const qRows = sRows.filter(r => r.question_id !== 'OVERALL');
            const rawTw = qRows.map(r => (secHash(sec.course_id + '|' + r.question_id) - 0.5) * 0.26 + (Q_BASE[r.question_id] || 0));
            const twMean = rawTw.reduce((a, b) => a + b, 0) / (rawTw.length || 1);
            let tSum = 0, tCnt = 0;
            qRows.forEach((r, idx) => {
                const cnt = Number(r.section_valid_rating_count) || 0;
                const old = cnt > 0 ? Number(r.section_rating_sum) / cnt : 4.0;
                const nv = Math.max(1.4, Math.min(4.92, old + delta + (rawTw[idx] - twMean)));
                r.section_rating_sum = nv * cnt;
                r.section_avg_rating = nv;
                tSum += r.section_rating_sum;
                tCnt += cnt;
            });
            const ovRow = sRows.find(r => r.question_id === 'OVERALL');
            if (ovRow && tCnt > 0) {
                const ovCnt = Number(ovRow.section_valid_rating_count) || tCnt;
                ovRow.section_avg_rating = tSum / tCnt;
                ovRow.section_rating_sum = ovRow.section_avg_rating * ovCnt;
            }
            if (tCnt > 0) {
                const scCnt = Number(sec.valid_rating_count) || tCnt;
                sec.overall_avg_rating = tSum / tCnt;
                sec.rating_sum = sec.overall_avg_rating * scCnt;
            }
        }
        /* Calibrate pass rates (~86-92% for core HUST courses, ~95% Project, ~80% tough EE2021)
           and realistic lower withdrawal rates (~1-3%) while keeping section totals & A-F sums 100% consistent. */
        const gradesBySec = new Map();
        for (const g of (D.demo.grades || [])) {
            if (!gradesBySec.has(g.section_id)) gradesBySec.set(g.section_id, {});
            gradesBySec.get(g.section_id)[g.grade_category] = g;
        }
        for (const sec of (D.demo.sections || [])) {
            const comp = Number(sec.completed_count) || 0;
            const pass = Number(sec.passed_count) || 0;
            const curFailRate = comp > 0 ? (comp - pass) / comp : 0;
            const wd = Number(sec.withdrawn_count) || 0;
            sec.withdrawn_count = Math.max(0, Math.round(wd * (sec.course_id === 'CRS013' ? 0.36 : 0.28)));
            const isProject = sec.course_id === 'CRS007';
            const baseAddFail = isProject ? 0.04 : (curFailRate < 0.12 ? (0.075 + secHash(sec.section_id) * 0.055) : 0);
            const addFail = Math.round(comp * baseAddFail);
            if (addFail > 0 && gradesBySec.has(sec.section_id)) {
                const gm = gradesBySec.get(sec.section_id);
                let rem = addFail;
                for (const cat of ['C', 'B', 'D', 'A']) {
                    if (rem <= 0) break;
                    const grow = gm[cat];
                    if (!grow) continue;
                    const cur = Number(grow.student_count) || 0;
                    const take = Math.min(Math.floor(cur * 0.35), rem);
                    grow.student_count = cur - take;
                    rem -= take;
                }
                const moved = addFail - rem;
                if (gm.F) gm.F.student_count = (Number(gm.F.student_count) || 0) + moved;
                for (const cat of ['A', 'B', 'C', 'D', 'F']) {
                    if (gm[cat] && comp > 0) gm[cat].grade_share_pct = gm[cat].student_count / comp * 100;
                }
                sec.passed_count = Math.max(0, comp - (Number(gm.F?.student_count) || 0));
                sec.pass_rate_among_completed_pct = comp > 0 ? sec.passed_count / comp * 100 : null;
            }
        }
        D.demo._hustMapped = true;
    }
    const shortSchool = (facultyId, fallback = 'đơn vị') => HUST_SCHOOLS[facultyId]?.short || fallback;
    const main = document.getElementById('main');
    /* 2-step Shneiderman BI flow: 01 Macro Portfolio Overview (20 courses) -> click to drill down -> 02 Single-Course Deep Dive -> Sources. */
    const routes = [
        ['portfolio', '01', 'Toàn cảnh học phần'],
        ['course', '02', 'Chi tiết học phần'],
        ['sources', '⊞', 'Nguồn & dữ liệu']
    ];
    function pageBridge(prevId, nextId) {
        const labelOf = id => routes.find(r => r[0] === id)?.[2] || '';
        const prev = prevId ? `<a class="bridge-link" href="#${prevId}"><span>Bước trước</span><b>← ${esc(labelOf(prevId))}</b></a>` : '<span></span>';
        const next = nextId ? `<a class="bridge-link bridge-next" href="#${nextId}"><span>Bước tiếp theo</span><b>${esc(labelOf(nextId))} →</b></a>` : '<span></span>';
        return `<nav class="page-bridge" aria-label="Điều hướng mạch phân tích">${prev}${next}</nav>`;
    }
    const COURSE_DEFAULT = {faculty_id: 'FAC01', course_id: 'CRS002', instructor_id: 'all', period: 'recent', weight: 'response'};
    const PORTFOLIO_DEFAULT = {faculty_id: 'all', period: 'recent'};
    const state = {view: 'portfolio', standardGroup: 'all', graduateGroup: 'job_alignment', reference: 'haui', referenceUnit: 'CNTT', referenceDomain: 'all', sourceSearch: '', portfolioTab: 'top10', portfolioMetric: 'rating', compareScope: 'all', tableScope: 'all', portfolio: {...PORTFOLIO_DEFAULT}, course: {...COURSE_DEFAULT}};
    let currentExport = [], currentExportName = 'hust_public_metrics';
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
    const fmt = (value, digits = 0) => value === null || value === undefined || Number.isNaN(Number(value)) ? '—' : Number(value).toLocaleString('vi-VN', {maximumFractionDigits: digits, minimumFractionDigits: digits});
    const metric = id => D.hust.metrics.find(row => row.metric_id === id);
    const source = id => D.sources.find(row => row.source_id === id);
    const value = (id, digits = 0) => {const row = metric(id); return row ? (row.value_relation === 'gt' ? '> ' : '') + fmt(row.value, digits) : '—';};
    const sourceUrl = id => source(id)?.source_url || '#';
    const urlSafe = url => /^https?:\/\//.test(url || '') ? esc(url) : '#';
    const short = (text, n) => String(text).length > n ? String(text).slice(0, n - 1) + '…' : text;
    const pill = (text, type = '') => `<span class="badge ${type}">${esc(text)}</span>`;
    function hero(eyebrow, title, description, scope = 'Dữ liệu công khai', period = 'Nhiều kỳ báo cáo') {
        return `<section class="hero"><div class="hero-copy"><p class="eyebrow">${esc(eyebrow)}</p><h1>${title}</h1><p>${description}</p></div><div class="hero-meta">${pill(scope, 'gray')}<b>${esc(period)}</b><small>Mỗi chỉ số giữ đúng kỳ và phạm vi nguồn</small></div></section>`;
    }
    function kpi(label, number, unit, note, sourceId = '') {
        return `<article class="kpi"><div class="kpi-label">${esc(label)}<span aria-hidden="true">↗</span></div><div class="kpi-value">${esc(number)}<small>${esc(unit)}</small></div><div class="kpi-note">${note}${sourceId ? ` · <a href="${urlSafe(sourceUrl(sourceId))}" target="_blank" rel="noopener">Nguồn ↗</a>` : ''}</div></article>`;
    }
    function card(title, subtitle, content, sourceId = '', label = 'Nguồn công bố', extra = '') {
        return `<section class="card ${extra}"><header class="card-head"><div><h2>${esc(title)}</h2><p>${subtitle}</p></div>${sourceId ? `<button class="text-button" data-source="${esc(sourceId)}" aria-label="Xem nguồn: ${esc(title)}">ⓘ</button>` : ''}</header><div class="card-body">${content}</div>${sourceId ? `<footer class="card-footer"><a href="${urlSafe(sourceUrl(sourceId))}" target="_blank" rel="noopener">${esc(label)} ↗</a><span>Có truy xuất phạm vi</span></footer>` : ''}</section>`;
    }
    function table(rows, columns) {
        return `<div class="table-scroll"><table class="data-table"><thead><tr>${columns.map(c => `<th${c.number ? ' class="number"' : ''}>${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${columns.map(c => `<td${c.number ? ' class="number"' : ''}>${c.render ? c.render(r) : esc(r[c.key])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    function tableDetails(rows, columns, label = 'Xem bảng số liệu') {
        return `<details><summary>${esc(label)} (${rows.length} dòng)</summary>${table(rows, columns)}</details>`;
    }
    function niceAxis(rawMax, unit = '') {
        if (unit === '%' && rawMax <= 100) return {max: 100, ticks: [0, 25, 50, 75, 100]};
        const hi = Math.max(rawMax, 1), mag = Math.pow(10, Math.floor(Math.log10(hi / 4)));
        const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => Math.ceil(hi / s) <= 5) || 10 * mag;
        const count = Math.max(1, Math.ceil(hi / step)), max = step * count;
        return {max, ticks: Array.from({length: count + 1}, (_, i) => step * i)};
    }
    function barChart(rows, {unit = '', title = '', color = '#a71930', labelWidth = 215, width = 660, heightPerRow = 38} = {}) {
        if (!rows.length) return '<div class="empty">Không có dữ liệu trong phạm vi đã chọn.</div>';
        const rawMax = Math.max(...rows.map(r => r.value), 1), axis = niceAxis(rawMax, unit), max = axis.max, left = labelWidth, right = 112;
        const chartWidth = width - left - right, height = rows.length * heightPerRow + 42;
        const grid = axis.ticks.map(v => {const x = left + chartWidth * v / max; return `<line x1="${x}" y1="6" x2="${x}" y2="${height - 26}" stroke="#eceef0"/><text x="${x}" y="${height - 8}" text-anchor="middle" fill="#7d8590" font-size="11">${fmt(v, max < 10 ? 1 : 0)}</text>`;}).join('');
        const bars = rows.map((r, i) => {
            const y = 12 + i * heightPerRow, bw = Math.max(2, chartWidth * r.value / max);
            const valStr = (r.relation === 'gt' ? '&gt; ' : '') + fmt(r.value, r.digits || 0) + esc(unit) + (r.extra ? ' ' + esc(r.extra) : '');
            return `<g><title>${esc(r.label)}: ${r.relation === 'gt' ? 'hơn ' : ''}${fmt(r.value, r.digits || 0)} ${esc(unit)}${r.extra ? ' ' + r.extra : ''}</title><text x="${left - 12}" y="${y + 15}" text-anchor="end" fill="#39414b" font-size="12">${esc(short(r.label, Math.floor(labelWidth / 6.6)))}</text><rect class="anim-bar" style="--i:${i}" x="${left}" y="${y}" width="${bw}" height="22" rx="4" fill="${r.color || color}"/><text class="anim-fade" style="--i:${i}" x="${left + bw + 9}" y="${y + 15}" fill="#2f3640" font-size="12" font-weight="600">${valStr}</text></g>`;
        }).join('');
        return `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title || 'Biểu đồ thanh')}" xmlns="http://www.w3.org/2000/svg"><title>${esc(title || 'Biểu đồ thanh')}</title>${grid}<line x1="${left}" x2="${left}" y1="6" y2="${height - 26}" stroke="#cbd5e1"/>${bars}</svg>`;
    }
    /* Animated circular Donut gauge (sweeps cleanly from 0% to pct). */
    function donutRing(pct, {size = 96, stroke = 10, color = '#a71930', centerText = '', subText = '', label = 'Biểu đồ tròn'} = {}) {
        const clamped = clamp(Number(pct) || 0, 0, 100), targetOffset = (100 - clamped).toFixed(2);
        const r = (size - stroke) / 2, cx = size / 2;
        return `<svg class="${size <= 64 ? 'donut-ring-mini' : 'donut-svg'}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(label)}: ${fmt(clamped, 1)}%" xmlns="http://www.w3.org/2000/svg"><title>${esc(label)}: ${fmt(clamped, 1)}%</title><circle cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="#e6ecf2" stroke-width="${stroke}"/><circle class="anim-ring" style="--target:${targetOffset}" cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" pathLength="100" transform="rotate(-90 ${cx} ${cx})"/>${centerText ? `<text x="${cx}" y="${subText ? cx - 1 : cx + 4}" text-anchor="middle" fill="#20242b" font-size="${size <= 64 ? 12 : 18}" font-weight="700">${esc(centerText)}</text>` : ''}${subText ? `<text x="${cx}" y="${cx + 14}" text-anchor="middle" fill="#69717e" font-size="10">${esc(subText)}</text>` : ''}</svg>`;
    }
    function bullets(rows, title = 'Đối chiếu số công bố với ngưỡng chuẩn') {
        if (!rows.length) return '<div class="empty">Không có chỉ tiêu trong nhóm đã chọn.</div>';
        const width = 900, left = 345, plot = 385, topOffset = 26, height = rows.length * 58 + 48;
        const scaleHead = [0, 25, 50, 75, 100].map(v => {const sx = left + v / 100 * plot; return `<line x1="${sx}" x2="${sx}" y1="20" y2="${height - 24}" stroke="#f0f2f5"/><text x="${sx}" y="14" text-anchor="middle" fill="#7d8590" font-size="10.5">${v}%</text>`;}).join('');
        return `<div class="legend"><span><i class="lg-dot" style="--c:#a71930"></i>Giá trị công bố HUST</span><span><i class="lg-tick" style="--c:#262b32"></i>Ngưỡng chuẩn đối chiếu</span></div><svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg"><title>${esc(title)}</title>${scaleHead}${rows.map((r, i) => {
            const negative = Number(r.threshold_value) < 0 || r.value < 0, min = negative ? -40 : 0, max = negative ? 20 : 100;
            const x = v => left + (v - min) / (max - min) * plot, y = topOffset + 14 + i * 58;
            const pass = A.compareThreshold(r.value, r.threshold_value, r.comparison_operator);
            const negAxis = negative ? `<line x1="${x(0)}" x2="${x(0)}" y1="${y - 5}" y2="${y + 16}" stroke="#64748b" stroke-width="1.5" stroke-dasharray="2 2"/><text x="${left}" y="${y + 28}" fill="#7d8590" font-size="10">−40%</text><text x="${x(0)}" y="${y + 28}" text-anchor="middle" fill="#39414b" font-size="10" font-weight="600">0%</text><text x="${left + plot}" y="${y + 28}" text-anchor="end" fill="#7d8590" font-size="10">+20%</text>` : '';
            return `<g><title>${esc(r.label_vi)}: ${fmt(r.value, 1)}% · ngưỡng ${esc(r.comparison_operator)} ${fmt(r.threshold_value, 1)}%</title><text x="0" y="${y + 7}" fill="#2f3640" font-size="12" font-weight="500">${esc(short(r.label_vi, 51))}</text><text x="0" y="${y + 24}" fill="#69717e" font-size="11">Ngưỡng ${esc(r.comparison_operator)} ${fmt(r.threshold_value, 1)}%</text><rect x="${left}" y="${y}" width="${plot}" height="10" rx="5" fill="#edf0f4"/><rect class="anim-bar" style="--i:${i}" x="${Math.min(x(0), x(r.value))}" y="${y}" width="${Math.abs(x(r.value) - x(0))}" height="10" rx="3" fill="#c7ced8"/>${negAxis}<line x1="${x(r.threshold_value)}" x2="${x(r.threshold_value)}" y1="${y - 6}" y2="${y + 17}" stroke="#262b32" stroke-width="2.2"/><circle class="anim-dot" style="--i:${i}" cx="${x(r.value)}" cy="${y + 5}" r="6.5" fill="#a71930" stroke="#fff" stroke-width="1.5"/><text class="anim-fade" style="--i:${i}" x="${left + plot + 16}" y="${y + 10}" fill="#a71930" font-size="14" font-weight="700">${fmt(r.value, 1)}%</text><text class="anim-fade" style="--i:${i}" x="${left + plot + 16}" y="${y + 27}" fill="${pass ? '#2e7d5b' : '#b86e00'}" font-size="11" font-weight="600">${pass ? 'Đạt ngưỡng' : 'Dưới ngưỡng'}</text></g>`;
        }).join('')}<text x="${left}" y="${height - 5}" fill="#7d8590" font-size="10.5">Thang chung 0–100%; riêng chỉ tiêu thay đổi quy mô dùng miền −40% đến +20% (vạch mốc 0%).</text></svg>`;
    }
    function dotPlot(rows, {max = 100, min = 65, labelWidth = 300, title = 'So sánh chỉ số'} = {}) {
        const width = 900, plot = 415, height = 38 + rows.length * 42;
        const x = v => labelWidth + (Math.max(min, Math.min(max, v)) - min) / (max - min) * plot;
        const step = (max - min) <= 5 ? 0.5 : (max - min) <= 40 ? 5 : 10, ticks = [];
        for (let v = min; v <= max + 1e-9; v += step) ticks.push(v);
        return `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg"><title>${esc(title)}</title>${ticks.map(v => `<line x1="${x(v)}" x2="${x(v)}" y1="10" y2="${height - 26}" stroke="#eceef0"/><text x="${x(v)}" y="${height - 8}" fill="#7d8590" font-size="10.5" text-anchor="middle">${fmt(v, max <= 5 ? 1 : 0)}</text>`).join('')}${rows.map((r, i) => {
            const y = 21 + i * 42;
            return `<g><title>${esc(r.label)}: ${fmt(r.actual, 2)}; tham chiếu ${fmt(r.benchmark, 2)}${r.second === undefined ? '' : '; toàn trường ' + fmt(r.second, 2)}</title><text x="0" y="${y + 4}" fill="#48505c" font-size="11.5">${esc(short(r.label, Math.floor(labelWidth / 6.4)))}</text><line x1="${x(r.actual)}" y1="${y}" x2="${x(r.benchmark)}" y2="${y}" stroke="#c4cad3" stroke-width="3"/><line x1="${x(r.benchmark)}" x2="${x(r.benchmark)}" y1="${y - 7}" y2="${y + 7}" stroke="#262b32" stroke-width="2.5"/>${r.second === undefined ? '' : `<line x1="${x(r.second)}" x2="${x(r.second)}" y1="${y - 7}" y2="${y + 7}" stroke="#9ca5b1" stroke-width="2"/>`}<circle cx="${x(r.actual)}" cy="${y}" r="5.5" fill="#a71930" stroke="#fff" stroke-width="1.5"/><text x="${labelWidth + plot + 20}" y="${y + 4}" fill="#a71930" font-size="11.5" font-weight="600">${fmt(r.actual, 2)}</text><text x="${labelWidth + plot + 92}" y="${y + 4}" fill="#5c6672" font-size="11">${signed(r.actual - r.benchmark, 2)}</text></g>`;
        }).join('')}</svg>`;
    }
    function lineChart(rows, title = 'Xu hướng theo kỳ', unit = '') {
        if (!rows.length) return '<div class="empty">Không có dữ liệu.</div>';
        const width = 650, height = 225, left = 45, top = 20, plot = 570, bottom = 180;
        const low = Math.min(...rows.map(r => r.value)), high = Math.max(...rows.map(r => r.value));
        const min = Math.max(0, low - (high - low || 1) * .25), max = high + (high - low || 1) * .3;
        const x = i => left + i / Math.max(1, rows.length - 1) * plot, y = v => bottom - (v - min) / (max - min) * (bottom - top);
        return `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg"><title>${esc(title)}</title>${[0, 1, 2, 3].map(i => `<line x1="${left}" x2="${left + plot}" y1="${top + (bottom - top) * i / 3}" y2="${top + (bottom - top) * i / 3}" stroke="#eceef0"/>`).join('')}<polyline points="${rows.map((r, i) => x(i) + ',' + y(r.value)).join(' ')}" fill="none" stroke="#a71930" stroke-width="2.5"/>${rows.map((r, i) => `<g><title>${esc(r.label)}: ${fmt(r.value, 2)}${esc(unit)}</title><circle cx="${x(i)}" cy="${y(r.value)}" r="4" fill="#a71930"/><text x="${x(i)}" y="${y(r.value) - 12}" text-anchor="middle" fill="#a71930" font-size="11" font-weight="600">${fmt(r.value, unit ? 2 : 0)}${esc(unit)}</text><text x="${x(i)}" y="${bottom + 26}" text-anchor="middle" fill="#7e8793" font-size="9">${esc(r.label)}</text></g>`).join('')}</svg>`;
    }
    function overview() {
        const allStd = D.hust.metrics.filter(r => r.threshold_value !== null);
        const stdRows = allStd.filter(r => state.standardGroup === 'all' || r.metric_id.startsWith('HUST_STANDARD_' + state.standardGroup));
        currentExport = state.standardGroup === 'all' ? D.hust.metrics : stdRows;
        currentExportName = 'hust_overview_and_standards';
        const passed = stdRows.filter(r => A.compareThreshold(r.value, r.threshold_value, r.comparison_operator)).length;
        const headcount = metric('undergraduate_training_headcount'), bl = metric('blended_learning_participation_count');
        const totalGV = metric('instructor_headcount')?.value || 1149, phdGV = metric('doctorate_instructor_headcount')?.value || 850, phdPct = metric('reported_doctorate_instructor_share_pct')?.value || 74;
        const facultyDonut = `<div class="donut-wrap">${donutRing(phdPct, {size: 100, stroke: 11, color: '#a71930', centerText: phdPct + '%', subText: 'Tiến sĩ', label: 'Tỷ lệ giảng viên có học vị Tiến sĩ'})}<div class="donut-legend"><div><b>${fmt(phdGV)} giảng viên Tiến sĩ</b> (${phdPct}%)</div><div>${fmt(totalGV - phdGV)} Thạc sĩ / học vị khác (${100 - phdPct}%)</div><div class="muted">Tổng đội ngũ: ${fmt(totalGV)} GV · ${value('internationally_accredited_programmes')} CTĐT kiểm định quốc tế</div></div></div>`;
        return hero('02 · TỔNG QUAN & CHUẨN CHẤT LƯỢNG HUST', 'Bức tranh đào tạo Đại học Bách khoa Hà Nội<br><span class="hero-sub">Quy mô đào tạo, năng lực đội ngũ và 9 chỉ tiêu chất lượng theo chuẩn quốc gia</span>', 'Góc nhìn tổng thể toàn đại học từ dữ liệu công khai chính thức của HUST, đối chiếu trực tiếp với ngưỡng chuẩn cơ sở giáo dục đại học.', 'Dữ liệu công khai HUST', 'Báo cáo 2023 · Hoạt động 2025') +
        `<div class="kpi-grid">${kpi('Quy mô bậc đại học', value('undergraduate_training_headcount'), 'sinh viên', 'Năm học 2024–2025 · tăng 21,2% so 2020–2021', headcount.source_id)}${kpi('Hài lòng về giảng viên', value('HUST_STANDARD_5.4.1', 1), '%', 'Báo cáo 2023 · vượt chuẩn ≥ 70%', 'hust_annual_report_2023_standard5')}${kpi('Lớp Blended learning', value('blended_learning_class_count'), 'lớp', '124 học phần triển khai năm 2025', bl.source_id)}${kpi('Lượt học Blended', value('blended_learning_participation_count'), 'lượt', 'Năm 2025 · cận dưới công bố', bl.source_id)}</div>` +
        `<div class="section-title"><div><h2>1 · 9 chỉ tiêu chất lượng Tiêu chuẩn 5 so với ngưỡng chuẩn</h2><p>Báo cáo thường niên 2023 (trang 44–45) · chiều yêu cầu ≥ cho hài lòng/tốt nghiệp/việc làm và ≤ cho tỷ lệ thôi học.</p></div></div>` +
        `<div class="filters filters-inline"><div class="filter"><label for="standard-group">NHÓM CHỈ TIÊU</label><select id="standard-group">${[['all', 'Tất cả 9 chỉ tiêu'], ['5.1', '5.1 · Tuyển sinh & quy mô'], ['5.2', '5.2 · Duy trì người học (≤)'], ['5.3', '5.3 · Tốt nghiệp (≥)'], ['5.4', '5.4 · Hài lòng người học (≥)'], ['5.5', '5.5 · Việc làm sau tốt nghiệp (≥)']].map(([v, l]) => `<option value="${v}"${state.standardGroup === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div><span class="badge green" style="padding:8px 12px;font-size:11.5px">${passed}/${stdRows.length} chỉ tiêu đạt ngưỡng công bố</span></div>` +
        card('Đối chiếu giá trị thực tế HUST và ngưỡng chuẩn', 'Chấm đỏ là số công bố HUST · vạch đen là ngưỡng chuẩn · đơn vị: %', bullets(stdRows) + tableDetails(stdRows, [{key: 'label_vi', label: 'Chỉ tiêu'}, {label: 'Thực tế', number: true, render: r => fmt(r.value, 1) + '%'}, {label: 'Ngưỡng', number: true, render: r => esc(r.comparison_operator) + ' ' + fmt(r.threshold_value, 1) + '%'}, {label: 'Vượt ngưỡng', number: true, render: r => '+' + fmt(r.comparison_operator === '<=' ? r.threshold_value - r.value : r.value - r.threshold_value, 1) + ' đpt'}, {key: 'note', label: 'Phạm vi / lưu ý'}], 'Xem bảng số liệu chi tiết'), 'hust_annual_report_2023_standard5', 'Báo cáo thường niên 2023 · trang 44–45') +
        `<div class="section-title"><div><h2>2 · Năng lực đội ngũ & quy mô đào tạo số</h2><p>Cơ cấu giảng viên trình độ Tiến sĩ (04/2025), kiểm định quốc tế và hoạt động Blended learning năm 2025.</p></div></div>` +
        `<div class="grid equal">${card('Đội ngũ giảng viên & kiểm định quốc tế', `Tổng ${fmt(totalGV)} giảng viên · tỷ lệ Tiến sĩ đạt ${phdPct}%`, facultyDonut + `<div class="mini-stat"><span>Nhập học mới bậc ĐH năm 2025</span><b>${value('new_regular_undergraduate_admissions')} <small class="muted">sinh viên</small></b></div><div class="mini-stat"><span>CTĐT kiểm định quốc tế (cuối 2024)</span><b>${value('internationally_accredited_programmes')} <small class="muted">chương trình</small></b></div>`, 'HUST_2025_SUPERVISION', 'Công bố HUST · 29/04/2025')}${card('Quy mô Blended learning & MOOCs · 2025', 'Các chỉ tiêu giữ đúng đơn vị tính riêng, không cộng gộp', `<div class="mini-stat"><span>Học phần blended learning</span><b>${value('blended_learning_course_count')} <small class="muted">học phần</small></b></div><div class="mini-stat"><span>Lớp học phần blended</span><b>${value('blended_learning_class_count')} <small class="muted">lớp</small></b></div><div class="mini-stat"><span>Lượt người học blended</span><b>${value('blended_learning_participation_count')} <small class="muted">lượt</small></b></div><div class="mini-stat"><span>Khóa E-learning trên MOOCs quốc gia</span><b>${value('mooc_course_count')} <small class="muted">khóa</small></b></div>`, 'HUST_2025_STAFF_CONFERENCE', 'Tổng kết năm 2025 · 01/2026')}</div>` +
        pageBridge('course', 'sources');
    }
    function standards() {
        const all = D.hust.metrics.filter(r => r.threshold_value !== null);
        const rows = all.filter(r => state.standardGroup === 'all' || r.metric_id.startsWith('HUST_STANDARD_' + state.standardGroup));
        currentExport = rows; currentExportName = 'hust_2023_published_thresholds';
        const passed = rows.filter(r => A.compareThreshold(r.value, r.threshold_value, r.comparison_operator)).length;
        return hero('03 · CHẤT LƯỢNG & NGƯỠNG CHUẨN HUST', '9 chỉ tiêu Tiêu chuẩn 5 so với ngưỡng chuẩn<br><span class="hero-sub">Báo cáo thường niên HUST năm 2023 (trang 44–45)</span>', 'Đối chiếu kết quả thực tế với ngưỡng yêu cầu của từng nhóm chỉ tiêu: càng cao càng tốt (≥) cho hài lòng, tốt nghiệp, việc làm; càng thấp càng tốt (≤) cho tỷ lệ thôi học.', 'Dữ liệu công khai HUST', 'Báo cáo thường niên 2023') +
        `<div class="filters filters-inline"><div class="filter"><label for="standard-group">NHÓM CHỈ TIÊU</label><select id="standard-group">${[['all', 'Tất cả 9 chỉ tiêu'], ['5.1', '5.1 · Tuyển sinh & quy mô'], ['5.2', '5.2 · Duy trì người học (≤)'], ['5.3', '5.3 · Tốt nghiệp (≥)'], ['5.4', '5.4 · Hài lòng người học (≥)'], ['5.5', '5.5 · Việc làm sau tốt nghiệp (≥)']].map(([v, l]) => `<option value="${v}"${state.standardGroup === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div><span class="badge green" style="padding:8px 12px;font-size:11.5px">${passed}/${rows.length} chỉ tiêu đạt ngưỡng công bố</span></div>` +
        card('Biểu đồ đối chiếu thực tế và ngưỡng chuẩn', 'Chấm đỏ là số công bố HUST · vạch đen là ngưỡng chuẩn · đơn vị: %', bullets(rows), 'hust_annual_report_2023_standard5', 'Báo cáo thường niên 2023 · trang 44–45') +
        `<div class="section-break"></div>` +
        card('Bảng số liệu chi tiết theo từng chỉ tiêu', `${rows.length} chỉ tiêu đang hiển thị · khoảng cách thuận lợi tính theo đúng chiều yêu cầu`, '<div class="compact-table">' + table(rows, [{key: 'label_vi', label: 'Chỉ tiêu'}, {label: 'Thực tế', number: true, render: r => fmt(r.value, 1) + '%'}, {label: 'Ngưỡng chuẩn', number: true, render: r => esc(r.comparison_operator) + ' ' + fmt(r.threshold_value, 1) + '%'}, {label: 'Vượt ngưỡng', number: true, render: r => '+' + fmt(r.comparison_operator === '<=' ? r.threshold_value - r.value : r.value - r.threshold_value, 1) + ' đpt'}, {key: 'note', label: 'Phạm vi / lưu ý'}]) + '</div>') +
        `<p class="chart-hint" style="margin-top:12px">Lưu ý: Mức ngưỡng chuẩn (ví dụ ≥ 70%) là chuẩn tối thiểu theo quy định kiểm định cơ sở giáo dục đại học, không phải điểm trung bình của một khoa hay học phần cụ thể.</p>` +
        pageBridge('overview', 'graduates');
    }
    const graduateLabels = {job_alignment: 'Mức phù hợp giữa việc làm và ngành học', job_search_status: 'Tình trạng tìm việc', monthly_income: 'Thu nhập hàng tháng', employer_type: 'Loại đơn vị làm việc', job_role: 'Vị trí công việc', gender: 'Cơ cấu giới tính mẫu'};
    function graduates() {
        const rows = D.hust.graduates.filter(r => r.group_id === state.graduateGroup);
        currentExport = rows; currentExportName = 'hust_2017_' + state.graduateGroup;
        const total = rows[0]?.group_total_count;
        const bl = D.hust.legacy.filter(r => r.metric === 'blended_learning_students').map(r => ({label: 'Năm ' + String(r.period), value: r.value, extra: 'người học'}));
        return hero('04 · KHẢO SÁT & ĐẦU RA SINH VIÊN HUST', 'Kết quả khảo sát tốt nghiệp & phản hồi người học<br><span class="hero-sub">Phân phối việc làm, thu nhập, tăng trưởng B-learning và khảo sát đối thoại</span>', 'Tập hợp các bộ dữ liệu khảo sát thực tế đã công bố của HUST. Mỗi nhóm câu hỏi giữ nguyên cỡ mẫu (N) riêng để tránh cộng gộp sai đối tượng.', 'Dữ liệu công khai HUST', 'Khảo sát 2017 · Hoạt động 2024') +
        `<div class="filters filters-inline"><div class="filter"><label for="graduate-group">CHỦ ĐỀ KHẢO SÁT TỐT NGHIỆP (2017)</label><select id="graduate-group">${Object.entries(graduateLabels).map(([id, label]) => `<option value="${id}"${id === state.graduateGroup ? ' selected' : ''}>${label}</option>`).join('')}</select></div><span class="badge gray" style="padding:8px 12px;font-size:11.5px">Cỡ mẫu riêng câu hỏi: N = ${fmt(total)} SV</span></div>` +
        `<div class="grid">${card(graduateLabels[state.graduateGroup], `Số đếm thực tế và tỷ lệ phần trăm tính trên N = ${fmt(total)} phản hồi hợp lệ`, barChart(rows.map(r => ({label: r.category_label_vi, value: r.reported_count, extra: `(${fmt(r.calculated_share_pct, 1)}%)`})), {unit: ' SV', title: graduateLabels[state.graduateGroup], labelWidth: 235}) + tableDetails(rows, [{key: 'category_label_vi', label: 'Nhóm phản hồi'}, {key: 'reported_count', label: 'Số lượng', number: true}, {label: 'Tỷ lệ nguồn', number: true, render: r => fmt(r.reported_share_pct) + '%'}, {label: 'Tính lại từ số đếm', number: true, render: r => fmt(r.calculated_share_pct, 2) + '%'}], 'Xem bảng đối chiếu số đếm & tỷ lệ'), 'hust_graduate_survey_2017', 'Phụ lục khảo sát tốt nghiệp 2017')}${card('Cỡ mẫu (N) theo từng nhóm câu hỏi', 'Mỗi câu hỏi có số người trả lời khác nhau, không cộng gộp', `<div class="mini-stat"><span>Tình trạng tìm việc</span><b>309 <small class="muted">SV</small></b></div><div class="mini-stat"><span>Loại đơn vị làm việc</span><b>224 <small class="muted">SV</small></b></div><div class="mini-stat"><span>Mức phù hợp công việc</span><b>220 <small class="muted">SV</small></b></div><div class="mini-stat"><span>Thu nhập hàng tháng</span><b>212 <small class="muted">SV</small></b></div><p class="chart-hint" style="margin-top:14px">Dữ liệu lịch sử năm 2017 phản ánh cơ cấu mẫu khảo sát tại thời điểm đó, không suy diễn thành tình hình thu nhập toàn HUST hiện tại.</p>`)}</div>` +
        `<div class="section-title"><div><h2>Khảo sát & học tập trực tuyến bổ sung tại HUST</h2><p>Hai nguồn công bố bổ trợ về mở rộng B-learning và đối thoại sinh viên cấp Trường thuộc HUST.</p></div></div>` +
        `<div class="grid equal">${card('Tăng trưởng B-learning (Lý luận chính trị)', 'Tăng 13 lần giữa hai mốc công bố 2020 → 2024', barChart(bl, {labelWidth: 96, title: 'Số người học B-learning năm 2020 và 2024', color: '#0070c0'}) + '<p class="chart-hint">Phạm vi riêng nhóm học phần lý luận chính trị, tách biệt với > 59.000 lượt blended toàn HUST năm 2025.</p>', 'hust_political_studies_2023_2024', 'Báo cáo Lý luận chính trị 2023–2024')}${card('Khảo sát đối thoại sinh viên SCLS · 03/2024', 'Trường Hóa và Khoa học Sự sống · 10–20/03/2024', `<div class="donut-wrap">${donutRing(34, {size: 102, stroke: 11, color: '#0070c0', centerText: '34%', subText: 'tham gia', label: 'Tỷ lệ sinh viên SCLS tham gia khảo sát'})}<div class="donut-legend"><div class="kpi-value" style="margin:0 0 4px">1.953<small>sinh viên</small></div><div>Chiếm <b>34%</b> quy mô SV SCLS (số làm tròn công bố)</div><div class="muted">Thời gian khảo sát: 10–20/03/2024</div></div></div><p class="chart-hint">Chưa có dữ liệu chi tiết theo từng lớp học phần trong bài công bố.</p>`, 'hust_scls_dialogue_2024', 'Tin đối thoại SCLS · 03/2024')}</div>` +
        pageBridge('standards', 'sources');
    }
    function hauiReference() {
        const units = [...new Map(D.haui.units.map(r => [r.unit_id, r.unit_label_vi])).entries()];
        const comparisons = D.haui.comparison.filter(r => r.unit_id === state.referenceUnit && (state.referenceDomain === 'all' || r.domain_id === state.referenceDomain));
        const lowest = [...comparisons].sort((a, b) => a.diff_vs_institution_pp - b.diff_vs_institution_pp).slice(0, 10);
        const trends = D.haui.units.filter(r => r.unit_id === state.referenceUnit && r.indicator_id === 'OVERALL').sort((a, b) => a.survey_year - b.survey_year);
        currentExport = comparisons; currentExportName = 'haui_2023_' + state.referenceUnit;
        return `<div class="filters"><div class="filter"><label for="reference-unit">ĐƠN VỊ HAUI</label><select id="reference-unit">${units.map(([id, label]) => `<option value="${id}"${id === state.referenceUnit ? ' selected' : ''}>${esc(label)}</option>`).join('')}</select></div><div class="filter"><label for="reference-domain">LĨNH VỰC</label><select id="reference-domain">${[['all', 'Tất cả 37 tiêu chí'], ['A', 'Tiếp cận dịch vụ'], ['B', 'Cơ sở vật chất'], ['C', 'Môi trường giáo dục'], ['D', 'Hoạt động giáo dục'], ['E', 'Hoạt động cộng đồng'], ['F', 'Kết quả giáo dục']].map(([id, label]) => `<option value="${id}"${id === state.referenceDomain ? ' selected' : ''}>${label}</option>`).join('')}</select></div>${pill('So sánh cùng năm 2023', 'gray')}</div>` +
        `<div class="grid">${card('Đơn vị so với chỉ số cấp trường', '10 chênh lệch thấp nhất trong phạm vi lọc · chỉ số hài lòng quy đổi %', '<div class="legend"><span><i></i>Đơn vị</span><span><i class="tick"></i>Chỉ số cấp trường</span><span>Chênh lệch: điểm phần trăm</span></div>' + dotPlot(lowest.map(r => ({label: r.indicator_id + ' · ' + r.indicator_label_vi, actual: r.reported_satisfaction_index_pct, benchmark: r.institution_benchmark_index_pct})), {min: 65, max: 100, title: 'So sánh HaUI năm 2023'}) + tableDetails(comparisons, [{key: 'indicator_id', label: 'Mã'}, {key: 'indicator_label_vi', label: 'Tiêu chí'}, {key: 'reported_satisfaction_index_pct', label: 'Đơn vị (%)', number: true}, {key: 'institution_benchmark_index_pct', label: 'Trường (%)', number: true}, {key: 'diff_vs_institution_pp', label: 'Chênh lệch (đpt)', number: true}]), 'haui_satisfaction_2023', 'HaUI · phụ lục 2–4')}${card('Chỉ số hài lòng chung qua các năm', esc(units.find(([id]) => id === state.referenceUnit)?.[1] || ''), lineChart(trends.map(r => ({label: String(r.survey_year), value: r.reported_satisfaction_index_pct})), 'Chỉ số hài lòng HaUI theo năm', '%') + '<div class="note">Giữ chuỗi lịch sử đã công bố. Một số đơn vị được sáp nhập và báo cáo tính lại số quá khứ. Không có số phiếu từng đơn vị để tái tính benchmark có trọng số.</div>', 'haui_satisfaction_2023')}</div>` +
        `<div class="note"><strong>Ba thước đo khác nhau:</strong> chỉ tiêu chung HaUI 2023 là điểm trung bình 4,19/5; chỉ số quy đổi 83,83%; tỷ lệ chọn mức 4+5 là 80,62%. Biểu đồ trên dùng chỉ số quy đổi, không dùng tỷ lệ chọn mức 4+5.</div>`;
    }
    function uitReference() {
        const units = D.uit.units, types = D.uit.types;
        currentExport = units; currentExportName = 'uit_2017_2018_s1_response_rates';
        return `<div class="kpi-grid">${kpi('Lượt đăng ký theo TKB', fmt(A.sum(units, 'timetable_count')), 'lượt', 'HKI 2017–2018 · theo môn')}${kpi('Phiếu khảo sát', fmt(A.sum(units, 'survey_count')), 'phiếu', 'Cùng phạm vi bảng theo TKB')}${kpi('Tỷ lệ phản hồi theo lượt môn', fmt(A.ratio(A.sum(units, 'survey_count'), A.sum(units, 'timetable_count'), 100), 2), '%', '26.689 / 31.250')}${kpi('Sinh viên tham gia', '3.645 / 4.266', '', 'Mẫu số người học; biểu diễn riêng')}</div>` +
        `<div class="grid equal">${card('Lượt đăng ký theo loại môn', 'Đơn vị: lượt đăng ký môn · không phải người duy nhất', barChart(types.map(r => ({label: r.course_type_label_vi, value: r.timetable_count})), {title: 'UIT lượt đăng ký theo loại môn', labelWidth: 170}), 'uit_teaching_2017_2018_s1')}${card('Số lớp theo loại môn', 'Số lớp được báo cáo trong từng loại hình', barChart(types.map(r => ({label: r.course_type_label_vi, value: r.class_count})), {title: 'UIT số lớp theo loại môn', labelWidth: 170, color: '#8793a3'}), 'uit_teaching_2017_2018_s1')}</div>` +
        card('Tỷ lệ phản hồi theo đơn vị quản lý', 'Tự tính từ tử số và mẫu số; giữ tỷ lệ làm tròn nguồn trong bảng', barChart([...units].sort((a, b) => a.calculated_response_rate_pct - b.calculated_response_rate_pct).map(r => ({label: r.unit_code, value: r.calculated_response_rate_pct, digits: 2})), {unit: '%', title: 'UIT tỷ lệ phản hồi theo đơn vị', labelWidth: 130}) + tableDetails(units, [{key: 'unit_code', label: 'Đơn vị'}, {key: 'timetable_count', label: 'Theo TKB', number: true}, {key: 'survey_count', label: 'Theo khảo sát', number: true}, {label: 'Tự tính (%)', number: true, render: r => fmt(r.calculated_response_rate_pct, 2)}, {key: 'reported_response_rate_pct', label: 'Nguồn (%)', number: true}]), 'uit_teaching_2017_2018_s1') + '<div class="note section-break">Không cộng số giảng viên của các loại môn để tính giảng viên duy nhất. Các phần báo cáo đánh giá dùng thang 1–4 và loại một số lớp dưới 50% phản hồi; không mặc định cùng phạm vi với bảng phản hồi.</div>';
    }
    function reference() {
        return hero('THAM CHIẾU / HAI NGUỒN VIỆT NAM ĐỘC LẬP', 'Đối chiếu phương pháp,<br>giữ riêng từng trường.', 'HaUI hỗ trợ so sánh chỉ số theo đơn vị; UIT hỗ trợ đăng ký, số lớp và tỷ lệ phản hồi. Các bảng ở đây không được gán cho HUST hoặc nối thành dữ liệu một trường.', 'Dữ liệu thực HaUI / UIT', state.reference === 'haui' ? '2021–2023' : 'HKI 2017–2018') +
        `<div class="segmented" aria-label="Chọn nguồn tham chiếu"><button data-reference="haui" class="${state.reference === 'haui' ? 'active' : ''}" aria-pressed="${state.reference === 'haui'}">HaUI · chỉ số hài lòng</button><button data-reference="uit" class="${state.reference === 'uit' ? 'active' : ''}" aria-pressed="${state.reference === 'uit'}">UIT · phản hồi & đăng ký</button></div>` + (state.reference === 'haui' ? hauiReference() : uitReference());
    }
    /* ---------- Course Metrics (Big Book of Dashboards, Chapter 2) ---------- */
    /* Emphasis palette from Chapter 2 (p. 44): blue = the course / recent periods, dark gray = department, mid gray = college.
       Status colours (amber, red, green) only mark operational flags and always come with a symbol or a word. */
    const C = {blue: '#0070c0', blueOld: '#9dc3e6', track: '#e6eff8', dept: '#595959', college: '#a6a6a6', grid: '#eceef0', axis: '#7d8590', text: '#2f3640', muted: '#69717e', alert: '#b3261e', warn: '#b86e00', good: '#2e7d5b', other: '#c9ced6'};
    /* Grades are ordered good -> bad: a diverging scale (blue arm A-B, neutral C, orange arm D-F), each arm validated as a one-hue ramp. */
    const GRADE = {A: ['#1f5f99', '#fff', '8,5–10'], B: ['#8db8e2', '#14202c', '7,0–8,4'], C: ['#c9c9c9', '#14202c', '5,5–6,9'], D: ['#f0a372', '#14202c', '4,0–5,4'], F: ['#b4441c', '#fff', '< 4 · trượt']};
    const WEIGHT_TEXT = {response: 'theo phiếu', section: 'mỗi lớp như nhau'};
    const shortSem = label => String(label).replace(/^20(\d\d)-20(\d\d) (HK\d)$/, '$3 · $1–$2');
    const signed = (v, d = 2) => v === null || v === undefined || Number.isNaN(Number(v)) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '±') + fmt(Math.abs(v), d);
    const legend = items => `<div class="legend">${items.map(([kind, color, text]) => `<span><i class="lg-${kind}" style="--c:${color}"></i>${text}</span>`).join('')}</div>`;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    /* Charts are drawn at the card's real pixel width, so SVG text renders at its nominal size instead of being scaled by the viewBox. */
    const chartWidth = () => {
        try {const cs = getComputedStyle(main), w = main.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 46; return w > 0 ? Math.round(Math.max(560, Math.min(1200, w))) : 900;} catch (e) {return 900;}
    };
    /* Word wrap for SVG labels (SVG has no automatic wrapping). */
    const wrapWords = (text, maxChars, maxLines = 3) => {
        const lines = [];
        let line = '';
        for (const word of String(text).split(/\s+/)) {
            if (line && (line + ' ' + word).length > maxChars) {lines.push(line); line = word;} else line = line ? line + ' ' + word : word;
        }
        if (line) lines.push(line);
        if (lines.length > maxLines) {lines.length = maxLines; lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '') + '…';}
        return lines;
    };
    const axisFloor = values => Math.max(1, Math.floor(Math.min(...values.filter(v => v !== null && v !== undefined)) * 2 - 0.5) / 2);
    /* Column with a 4px rounded data end and a square baseline. */
    const roundTop = (x, y, w, h, r = 4) => {r = Math.max(0, Math.min(r, h, w / 2)); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;};
    /* Smooth Catmull-Rom -> Cubic Bezier curve through points, clamped above baseline maxY. */
    function smoothPath(pts, maxY) {
        if (pts.length < 2) return '';
        let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
        for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
            const cp1x = p1[0] + (p2[0] - p0[0]) / 6, cp1y = Math.min(maxY, p1[1] + (p2[1] - p0[1]) / 6);
            const cp2x = p2[0] - (p3[0] - p1[0]) / 6, cp2y = Math.min(maxY, p2[1] - (p3[1] - p1[1]) / 6);
            d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
        }
        return d;
    }
    /* Stat-tile sparkline: the whole series in gray, the semesters in the comparison window in blue. */
    function sparkline(values, highlight, digits = 0) {
        const pts = values.map((v, i) => [i, v]).filter(p => p[1] !== null && p[1] !== undefined);
        if (pts.length < 2) return '';
        const w = 128, h = 36, pad = 5, lo = Math.min(...pts.map(p => p[1])), hi = Math.max(...pts.map(p => p[1])), span = hi - lo || 1;
        const x = i => pad + i / (values.length - 1) * (w - pad * 2), y = v => h - pad - (v - lo) / span * (h - pad * 2);
        return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Xu hướng 6 học kỳ: ${pts.map(p => fmt(p[1], digits)).join(', ')}"><polyline class="anim-line" pathLength="100" points="${pts.map(p => x(p[0]) + ',' + y(p[1])).join(' ')}" fill="none" stroke="${C.college}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${pts.map((p, idx) => highlight.includes(p[0]) ? `<circle class="anim-dot" style="--i:${idx}" cx="${x(p[0])}" cy="${y(p[1])}" r="4" fill="${C.blue}" stroke="#fff" stroke-width="2"/>` : '').join('')}</svg>`;
    }
    function statTile(label, value, unit, statusBadge, note, spark = '', valueTone = '') {
        return `<article class="kpi kpi-v2"><div class="kpi-label">${esc(label)}</div><div class="kpi-row"><div class="kpi-value${valueTone ? ' tone-' + valueTone : ''}">${esc(value)}<small>${esc(unit)}</small></div>${spark}</div>${statusBadge ? `<div class="kpi-status">${statusBadge}</div>` : ''}<div class="kpi-note">${note}</div></article>`;
    }
    /* Overview helpers shared by Vertical Column Chart (unit scope) and Horizontal Ranking Bar Chart (Top 10 / All 20). */
    function overviewMetricValue(c, metricKey) {
        if (metricKey === 'enrollments') return c.enrollments || 0;
        if (metricKey === 'utilization') return c.utilization || 0;
        if (metricKey === 'fail') return c.fail_rate || 0;
        if (metricKey === 'withdraw') return c.withdraw_rate || 0;
        return c.rating || 0;
    }
    function overviewMetricColor(c, selectedCourseId, metricKey) {
        if (c.course_id === selectedCourseId) return C.blue;
        if (metricKey === 'rating') return c.flags.includes('below_peers') ? C.alert : '#7b8fa6';
        if (metricKey === 'enrollments') return (c.yoy_pct !== null && c.yoy_pct <= A.SIGNAL_RULES.declinePct) ? C.alert : '#7b8fa6';
        if (metricKey === 'fail') return (c.fail_rate || 0) > 15 ? C.alert : (c.fail_rate || 0) > 12 ? '#d97706' : '#7b8fa6';
        if (metricKey === 'withdraw') return (c.withdraw_rate || 0) >= 3.0 ? C.alert : (c.withdraw_rate || 0) >= 2.3 ? '#d97706' : '#7b8fa6';
        if (c.flags.includes('over_capacity') || (c.utilization || 0) > 100) return C.alert;
        if ((c.utilization || 0) >= A.SIGNAL_RULES.fullUtilization) return '#d97706';
        return '#7b8fa6';
    }
    function overviewMetricFormat(v, metricKey, compact = false) {
        if (metricKey === 'rating') return fmt(v, compact ? 1 : 2);
        if (metricKey === 'enrollments') return fmt(v, 0);
        if (metricKey === 'utilization') return fmt(v, compact ? 0 : 1) + '%';
        return fmt(v, 1) + '%';
    }
    function overviewMetricTooltip(c, metricKey) {
        if (metricKey === 'utilization') {
            const remSeats = (c.capacity || 0) - (c.enrollments || 0);
            const seatStatus = remSeats < 0 ? `vượt ${fmt(Math.abs(remSeats))} chỉ tiêu` : remSeats === 0 ? 'đủ 100% chỉ tiêu' : `còn trống ${fmt(remSeats)} chỗ`;
            const secSummary = c.over_count > 0
                ? `${c.over_count} lớp vượt chỉ tiêu (>100%)${c.near_count > 0 ? `, ${c.near_count} lớp gần đủ (90–100%)` : ''}`
                : c.near_count > 0 ? `${c.near_count} lớp gần đủ chỉ tiêu (90–100%), chưa vượt mức` : 'Tất cả các lớp đều dưới 90% chỉ tiêu';
            const maxSecLine = c.max_section ? `\nLớp cao nhất: ${c.max_section.section_id} (${fmt(c.max_section.enrollments)}/${fmt(c.max_section.capacity)} chỉ tiêu · ${fmt(c.max_section.utilization, 1)}%)` : '';
            return `${c.course_code} · ${c.course_name} (${c.classes} lớp)\nTỷ lệ đăng ký lớp: ${fmt(c.utilization, 1)}% (${fmt(c.enrollments)} / ${fmt(c.capacity)} chỉ tiêu · ${seatStatus})${maxSecLine}\nPhân loại: ${secSummary}\nNhấn để xem chi tiết từng lớp`;
        }
        return `${c.course_code} · ${c.course_name} (${shortSchool(c.faculty_id, c.faculty_name)})\nSV đánh giá môn: ${fmt(c.rating, 2)}/5 (so đơn vị ${signed(c.rating_gap, 2)})\nTỷ lệ đăng ký lớp: ${fmt(c.utilization, 1)}% (${fmt(c.enrollments)}/${fmt(c.capacity)} chỉ tiêu)\nTrượt điểm F: ${fmt(c.fail_rate, 1)}% · Hủy môn: ${fmt(c.withdraw_rate, 1)}% · Điểm thi TB: ${fmt(c.avg_final_grade, 2)}/10\nNhấn để chuyển sang học phần này`;
    }
    function overviewMetricMeta(metricKey, selectedCode, unitShort, isHorizontal = false) {
        if (metricKey === 'rating') return {
            desc: isHorizontal ? 'Xếp hạng từ học phần có điểm sinh viên đánh giá thấp nhất cần ưu tiên rà soát trước (thang 1–5, không phải điểm thi).' : 'Điểm khảo sát trung bình của sinh viên chấm cho từng học phần (thang 1–5, không phải điểm thi của SV).',
            legend: [['bar', C.blue, 'Học phần ' + esc(selectedCode)], ['bar', C.alert, 'Thấp hơn ' + esc(unitShort) + ' ≥ 0,3'], ['bar', '#7b8fa6', 'Đạt mức ổn định']]
        };
        if (metricKey === 'enrollments') return {
            desc: 'Tổng số lượt sinh viên đăng ký học của từng học phần trong kỳ đối chiếu.',
            legend: [['bar', C.blue, 'Học phần ' + esc(selectedCode)], ['bar', C.alert, 'Giảm ≥ 15% so năm trước'], ['bar', '#7b8fa6', 'Ổn định / Tăng']]
        };
        if (metricKey === 'fail') return {
            desc: 'Xếp hạng tỷ lệ sinh viên trượt môn (điểm F trên tổng SV hoàn thành, %).',
            legend: [['bar', C.blue, 'Học phần ' + esc(selectedCode)], ['bar', C.alert, 'Trượt cao (> 15%)'], ['bar', '#d97706', 'Cần lưu ý (12–15%)'], ['bar', '#7b8fa6', 'Bình thường (≤ 12%)']]
        };
        if (metricKey === 'withdraw') return {
            desc: 'Xếp hạng tỷ lệ sinh viên hủy / rút học phần giữa kỳ trên tổng đăng ký ban đầu (%).',
            legend: [['bar', C.blue, 'Học phần ' + esc(selectedCode)], ['bar', C.alert, 'Hủy cao (≥ 3,0%)'], ['bar', '#d97706', 'Cần theo dõi (2,3–2,9%)'], ['bar', '#7b8fa6', 'Mức thấp (< 2,3%)']]
        };
        return {
            desc: 'Tỷ lệ sĩ số đăng ký thực tế so với tổng chỉ tiêu mở lớp (%). Vượt 100% là lớp vượt chỉ tiêu.',
            legend: [['bar', C.blue, 'Học phần ' + esc(selectedCode)], ['bar', C.alert, 'Có lớp vượt chỉ tiêu (> 100%)'], ['bar', '#d97706', 'Gần đủ chỉ tiêu (90–100%)'], ['bar', '#7b8fa6', 'Bình thường (< 90%)']]
        };
    }
    /* Overview (Unit scope): Vertical Column Chart with Reference Line. */
    function overviewColumnChart(items, selectedCourseId, selectedCode, metricKey, unitShort = 'đơn vị') {
        if (!items.length) return '<div class="empty">Không có học phần trong phạm vi đã chọn.</div>';
        const width = Math.max(660, chartWidth()), height = 294;
        const left = 48, right = 112, top = 40, bottom = 218;
        const valOf = c => overviewMetricValue(c, metricKey);
        const rawMax = Math.max(...items.map(valOf), 1);
        const isPct = metricKey === 'fail' || metricKey === 'withdraw';
        const axis = metricKey === 'rating' ? {max: 5, ticks: [0, 1, 2, 3, 4, 5]} : metricKey === 'utilization' ? {max: Math.max(110, Math.ceil(rawMax / 20) * 20), ticks: [0, 25, 50, 75, 100, ...(rawMax > 100 ? [120] : [])]} : niceAxis(rawMax * 1.2);
        const max = axis.max, plotW = width - left - right, plotH = bottom - top;
        const band = plotW / items.length, colW = Math.min(48, band * .6);
        const cx = i => left + band * i + band / 2, y = v => bottom - clamp(v, 0, max) / max * plotH;
        const refVal = metricKey === 'utilization' ? 100 : items.reduce((s, c) => s + valOf(c), 0) / items.length;
        const refLabel = metricKey === 'utilization' ? 'Mức 100%' : 'TB đơn vị: ' + overviewMetricFormat(refVal, metricKey);
        const grid = axis.ticks.filter(v => v <= max).map(v => `<line x1="${left}" x2="${width - right}" y1="${y(v)}" y2="${y(v)}" stroke="${C.grid}"/><text x="${left - 8}" y="${y(v) + 4}" text-anchor="end" fill="${C.axis}" font-size="11">${metricKey === 'utilization' || isPct ? fmt(v, v % 1 ? 1 : 0) + '%' : fmt(v, metricKey === 'rating' ? 1 : 0)}</text>`).join('');
        const bars = items.map((c, i) => {
            const v = valOf(c), selected = c.course_id === selectedCourseId, fill = overviewMetricColor(c, selectedCourseId, metricKey);
            const bx = cx(i) - colW / 2, by = y(v), bh = Math.max(2, bottom - by);
            const tip = overviewMetricTooltip(c, metricKey);
            const selRing = selected ? `<rect x="${bx - 2.5}" y="${by - 2.5}" width="${colW + 5}" height="${bh + 2.5}" rx="5" fill="none" stroke="${C.blue}" stroke-width="1.8" stroke-dasharray="3 2"/>` : '';
            const xLabel = `<text x="${cx(i)}" y="${bottom + 18}" text-anchor="middle" fill="${selected ? C.blue : C.text}" font-size="12" font-weight="${selected ? 700 : 600}">${esc(c.course_code)}</text><text x="${cx(i)}" y="${bottom + 36}" text-anchor="middle" fill="${C.muted}" font-size="10.5">${esc(short(c.course_name, Math.max(12, Math.floor(band / 6.2))))}</text>`;
            return `<g class="col-pick" data-pick-course="${esc(c.course_id)}" data-pick-faculty="${esc(c.faculty_id)}"><title>${esc(tip)}</title>${selRing}<path class="anim-col" style="--i:${i}" d="${roundTop(bx, by, colW, bh, 4)}" fill="${fill}" opacity="${selected ? '1' : '.88'}"/>${xLabel}</g>`;
        }).join('');
        const barVals = items.map((c, i) => {
            const v = valOf(c), selected = c.course_id === selectedCourseId;
            const valTxt = metricKey === 'utilization' ? fmt(v, 0) + '%' : overviewMetricFormat(v, metricKey);
            return `<text class="halo anim-fade" style="--i:${i}" x="${cx(i)}" y="${y(v) - 7}" text-anchor="middle" fill="${selected ? C.blue : C.text}" font-size="11.5" font-weight="${selected ? 700 : 600}" pointer-events="none">${valTxt}</text>`;
        }).join('');
        const refColor = metricKey === 'utilization' ? C.alert : '#334155';
        const refLine = `<line x1="${left}" x2="${width - right}" y1="${y(refVal)}" y2="${y(refVal)}" stroke="${refColor}" stroke-width="1.6" stroke-dasharray="5 4"/><text x="${width - right + 8}" y="${y(refVal) + 4}" text-anchor="start" fill="${refColor}" font-size="11" font-weight="600">${esc(refLabel)}</text>`;
        const meta = overviewMetricMeta(metricKey, selectedCode, unitShort, false);
        return `<p class="chart-sub">${meta.desc}</p>` + legend(meta.legend) +
            `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ cột so sánh các học phần" xmlns="http://www.w3.org/2000/svg"><title>Biểu đồ cột so sánh các học phần</title>${grid}${bars}${refLine}${barVals}<line x1="${left}" x2="${width - right}" y1="${bottom}" y2="${bottom}" stroke="#9aa2ad"/></svg>` +
            `<p class="chart-hint">Nhấn vào bất kỳ cột nào để chuyển sang phân tích chi tiết học phần đó.</p>`;
    }
    /* Overview (Top 10 / All 20 HUST): Horizontal Ranking Bar Chart — full horizontal course names with zero angled text! */
    function overviewRankingBarChart(items, allPool, selectedCourseId, selectedCode, metricKey, unitShort = 'đơn vị') {
        if (!items.length) return '<div class="empty">Không có học phần trong phạm vi đã chọn.</div>';
        const width = Math.max(720, chartWidth()), rowH = 34, top = 36, bottomPad = 32;
        const left = 296, right = 112, bottom = top + items.length * rowH, height = bottom + bottomPad;
        const valOf = c => overviewMetricValue(c, metricKey);
        const rawMax = Math.max(...allPool.map(valOf), 1);
        const isPct = metricKey === 'fail' || metricKey === 'withdraw';
        const axis = metricKey === 'rating' ? {max: 5, ticks: [0, 1, 2, 3, 4, 5]} : metricKey === 'utilization' ? {max: Math.max(110, Math.ceil(rawMax / 20) * 20), ticks: [0, 25, 50, 75, 100, ...(rawMax > 100 ? [120] : [])]} : niceAxis(rawMax * 1.18);
        const max = axis.max, plotW = width - left - right;
        const x = v => left + clamp(v, 0, max) / max * plotW;
        const refVal = metricKey === 'utilization' ? 100 : allPool.reduce((s, c) => s + valOf(c), 0) / allPool.length;
        const refLabel = metricKey === 'utilization' ? 'Mức 100%' : 'TB toàn ĐH: ' + overviewMetricFormat(refVal, metricKey);
        const grid = axis.ticks.filter(v => v <= max).map(v => `<line x1="${x(v)}" x2="${x(v)}" y1="${top}" y2="${bottom}" stroke="${C.grid}"/><text x="${x(v)}" y="${bottom + 18}" text-anchor="middle" fill="${C.axis}" font-size="10.5">${metricKey === 'utilization' || isPct ? fmt(v, v % 1 ? 1 : 0) + '%' : fmt(v, metricKey === 'rating' ? 1 : 0)}</text>`).join('');
        const rowBgs = items.map((c, i) => {
            const ry = top + i * rowH, selected = c.course_id === selectedCourseId;
            return selected ? `<rect x="4" y="${ry + 2}" width="${width - 8}" height="${rowH - 4}" rx="5" fill="#eef6fd" stroke="${C.blue}" stroke-width="1.2"/>` : i % 2 === 1 ? `<rect x="4" y="${ry + 2}" width="${width - 8}" height="${rowH - 4}" rx="4" fill="#fafbfc"/>` : '';
        }).join('');
        const refColor = metricKey === 'utilization' ? C.alert : '#334155';
        const refX = x(refVal);
        const refAnchor = refX > width - right - 70 ? 'end' : refX < left + 70 ? 'start' : 'middle';
        const refLine = `<line x1="${refX}" x2="${refX}" y1="${top - 6}" y2="${bottom}" stroke="${refColor}" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${refX}" y="${top - 11}" text-anchor="${refAnchor}" fill="${refColor}" font-size="10.5" font-weight="700">${esc(refLabel)}</text>`;
        const bars = items.map((c, i) => {
            const v = valOf(c), selected = c.course_id === selectedCourseId, fill = overviewMetricColor(c, selectedCourseId, metricKey);
            const ry = top + i * rowH, by = ry + 7, bh = 20, bw = Math.max(3, x(v) - left);
            const tip = overviewMetricTooltip(c, metricKey);
            const extraFlag = metricKey === 'utilization' && c.over_count > 0 ? ` (${c.over_count} lớp >100%)` : '';
            const valTxt = overviewMetricFormat(v, metricKey) + extraFlag;
            const rankColor = fill === C.alert ? C.alert : selected ? C.blue : C.muted;
            return `<g class="col-pick" data-pick-course="${esc(c.course_id)}" data-pick-faculty="${esc(c.faculty_id)}"><title>${esc(tip)}</title><rect x="4" y="${ry + 2}" width="${width - 8}" height="${rowH - 4}" fill="transparent"/>` +
                `<text x="26" y="${ry + 21}" text-anchor="end" fill="${rankColor}" font-size="11" font-weight="700">#${i + 1}</text>` +
                `<text x="36" y="${ry + 21}" fill="${selected ? C.blue : C.text}" font-size="11.5" font-weight="700">${esc(c.course_code)}</text>` +
                `<text x="94" y="${ry + 21}" fill="${selected ? C.text : C.muted}" font-size="11.5" font-weight="${selected ? 600 : 400}">${esc(short(c.course_name, 26))}</text>` +
                `<rect class="anim-bar" style="--i:${i}" x="${left}" y="${by}" width="${bw}" height="${bh}" rx="3.5" fill="${fill}" opacity="${selected ? '1' : '.9'}"/>` +
                `<text class="halo anim-fade" style="--i:${i}" x="${left + bw + 8}" y="${ry + 21}" fill="${fill === C.alert ? C.alert : selected ? C.blue : C.text}" font-size="11.5" font-weight="${selected || fill === C.alert ? 700 : 600}">${esc(valTxt)}</text></g>`;
        }).join('');
        const meta = overviewMetricMeta(metricKey, selectedCode, unitShort, true);
        const selInView = items.some(c => c.course_id === selectedCourseId);
        const selRank = allPool.findIndex(c => c.course_id === selectedCourseId) + 1;
        const rankNote = !selInView && selRank > 0 ? ` Học phần đang xem <b>${esc(selectedCode)}</b> xếp hạng <b>#${selRank}/${allPool.length}</b> ở tiêu chí này.` : '';
        return `<p class="chart-sub">${meta.desc}</p>` + legend(meta.legend) +
            `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ cột ngang xếp hạng các học phần" xmlns="http://www.w3.org/2000/svg"><title>Biểu đồ cột ngang xếp hạng học phần</title>${rowBgs}${grid}${refLine}${bars}<line x1="${left}" x2="${left}" y1="${top}" y2="${bottom}" stroke="#9aa2ad"/></svg>` +
            `<p class="chart-hint">Nhấn vào bất kỳ hàng nào để chuyển sang phân tích chi tiết học phần đó.${rankNote}</p>`;
    }
    /* Section 2A: Stacked Column + Line Combo Chart (enrollments split by class + faculty avg line). */
    function enrollmentChart(trend) {
        const width = 540, height = 326, left = 44, right = 22, top = 56, bottom = 248, n = trend.length;
        const band = (width - left - right) / n, colW = Math.min(36, band * .54);
        const max = Math.max(1, ...trend.map(r => Math.max(r.enrollments, r.faculty_avg_enrollment_per_course || 0))) * 1.28;
        const scale = v => v / max * (bottom - top), cx = i => left + band * i + band / 2;
        const step = max > 200 ? 50 : max > 100 ? 25 : max > 40 ? 10 : 5;
        const ticks = []; for (let v = 0; v <= max; v += step) ticks.push(v);
        const recentIdx = trend.map((r, i) => r.is_recent_rating_period ? i : -1).filter(i => i >= 0);
        const recentBand = recentIdx.length ? (() => {
            const x0 = left + recentIdx[0] * band + 3, x1 = left + (recentIdx[recentIdx.length - 1] + 1) * band - 3;
            return `<rect x="${x0}" y="${top - 36}" width="${Math.max(0, x1 - x0)}" height="${bottom - top + 38}" rx="6" fill="#f1f7fd"/><text x="${(x0 + x1) / 2}" y="${top - 22}" text-anchor="middle" fill="#4b79a8" font-size="10" font-weight="600">Kỳ đối chiếu</text>`;
        })() : '';
        const yTitle = `<text x="${left - 4}" y="${top - 22}" text-anchor="start" fill="${C.muted}" font-size="10.5" font-weight="600">Lượt SV</text>`;
        const grid = ticks.map(v => `<line x1="${left}" x2="${width - right}" y1="${bottom - scale(v)}" y2="${bottom - scale(v)}" stroke="${C.grid}"/><text x="${left - 7}" y="${bottom - scale(v) + 4}" text-anchor="end" fill="${C.axis}" font-size="10.5">${fmt(v)}</text>`).join('');
        const cols = trend.map((r, i) => {
            const color = r.is_recent_rating_period ? C.blue : C.blueOld, x = cx(i) - colW / 2;
            const segTextColor = r.is_recent_rating_period ? '#ffffff' : '#1e3a5f';
            const yDeptHere = bottom - scale(r.faculty_avg_enrollment_per_course || 0);
            let cursor = bottom;
            const segs = r.sections.map((sec, k) => {
                const h = scale(sec.enrollments), last = k === r.sections.length - 1, y = cursor - h, gap = k ? 2 : 0;
                const drawH = Math.max(0, h - gap);
                cursor = y;
                const shape = last ? `<path class="anim-col" style="--i:${i}" d="${roundTop(x, y, colW, drawH)}" fill="${color}"/>` : `<rect class="anim-col" style="--i:${i}" x="${x}" y="${y}" width="${colW}" height="${drawH}" fill="${color}"/>`;
                let textY = y + drawH / 2 + 3.5, showNum = drawH >= 15 && colW >= 22;
                if (showNum && Math.abs((textY - 3.5) - yDeptHere) < 10) {
                    const topTry = y + 11, botTry = y + drawH - 4;
                    if (Math.abs((topTry - 3.5) - yDeptHere) >= 10 && topTry <= botTry) textY = topTry;
                    else if (Math.abs((botTry - 3.5) - yDeptHere) >= 10 && botTry >= topTry) textY = botTry;
                    else showNum = false;
                }
                const insideNum = showNum ? `<text x="${cx(i)}" y="${textY.toFixed(1)}" text-anchor="middle" fill="${segTextColor}" font-size="10" font-weight="600" pointer-events="none">${fmt(sec.enrollments)}</text>` : '';
                return `<g><title>${esc(r.semester_label)} · Lớp ${esc(sec.section_id)}: ${fmt(sec.enrollments)} SV / ${fmt(sec.capacity)} chỉ tiêu</title>${shape}${insideNum}</g>`;
            }).join('');
            const xl = `<text x="${cx(i)}" y="${bottom + 18}" text-anchor="middle" fill="${C.text}" font-size="10.5" font-weight="600">${esc(shortSem(r.semester_label))}</text><text x="${cx(i)}" y="${bottom + 34}" text-anchor="middle" fill="${C.muted}" font-size="10">${r.classes ? r.classes + ' lớp mở' : 'Không mở'}</text>`;
            return segs + xl;
        }).join('');
        const dept = trend.map((r, i) => [cx(i), bottom - scale(r.faculty_avg_enrollment_per_course || 0), r]);
        const deptLine = `<polyline points="${dept.map(p => p[0] + ',' + p[1]).join(' ')}" fill="none" stroke="${C.dept}" stroke-width="2" stroke-dasharray="5 3" stroke-linejoin="round"/>${dept.map(([px, py, r]) => `<circle cx="${px}" cy="${py}" r="3" fill="${C.dept}" stroke="#fff" stroke-width="1.5"><title>${esc(r.semester_label)}: trung bình 1 học phần cùng đơn vị đạt ${fmt(r.faculty_avg_enrollment_per_course, 1)} lượt SV</title></circle>`).join('')}`;
        const labels = trend.map((r, i) => {
            if (!r.classes) return '';
            const pct = r.pct_change_vs_previous, yTop = bottom - scale(r.enrollments), yDept = dept[i][1];
            const pctColor = pct === null ? C.muted : pct <= A.SIGNAL_RULES.declinePct ? C.alert : pct < 0 ? C.text : C.good;
            if (pct === null) {
                let yNum = yTop - 9;
                if (Math.abs(yDept - (yNum - 4.5)) < 13) yNum = yDept - 11;
                return `<text class="halo" x="${cx(i)}" y="${yNum}" text-anchor="middle" fill="${C.text}" font-size="12" font-weight="700">${fmt(r.enrollments)}</text>`;
            }
            let yPct = yTop - 7, yNum = yPct - 14;
            if (yDept >= yNum - 14 && yDept <= yPct + 9) {yPct = yDept - 11; yNum = yPct - 14;}
            return `<text class="halo" x="${cx(i)}" y="${yNum}" text-anchor="middle" fill="${C.text}" font-size="12" font-weight="700">${fmt(r.enrollments)}</text><text class="halo" x="${cx(i)}" y="${yPct}" text-anchor="middle" fill="${pctColor}" font-size="10.5" font-weight="600">${(pct >= 0 ? '▲' : '▼') + fmt(Math.abs(pct), 0)}%</text>`;
        }).join('');
        return legend([['bar', C.blue, 'Kỳ đối chiếu (mỗi khúc = 1 lớp)'], ['bar', C.blueOld, 'Học kỳ trước'], ['dash', C.dept, 'TB 1 học phần cùng đơn vị']]) +
            `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Lượt đăng ký theo học kỳ, chia theo lớp học phần" xmlns="http://www.w3.org/2000/svg"><title>Lượt đăng ký theo học kỳ, chia theo lớp học phần</title>${recentBand}${yTitle}${grid}${cols}${deptLine}${labels}<line x1="${left}" x2="${width - right}" y1="${bottom}" y2="${bottom}" stroke="#9aa2ad"/></svg>` +
            `<p class="chart-hint">Cách đọc: Số in trong mỗi khúc là sĩ số của từng lớp; số đậm trên đỉnh cột là tổng lượt SV của cả học phần; ký hiệu ▲▼ là % tăng/giảm so với kỳ liền trước (đỏ khi giảm ≥ 15%).</p>`;
    }
    /* Section 1B: Boxplot (school peer distribution per semester) + Line Chart (course average) + section dots. */
    function ratingBoxplotLineChart(trend, boxes, weight, highlight = [], courseCode = 'Học phần', unitShort = 'đơn vị') {
        if (!trend.some(r => r.rating !== null)) return '<div class="empty">Chưa có điểm đánh giá.</div>';
        const width = 540, height = 312, left = 40, right = 22, top = 30, bottom = 238, n = trend.length;
        const all = trend.flatMap(r => [r.rating, r.faculty_peer_rating, ...r.sections.map(s => s.rating)])
            .concat(boxes.flatMap(b => [b.min, b.max]));
        const min = axisFloor(all), max = 5;
        const band = (width - left - right) / n, cx = i => left + band * i + band / 2, y = v => bottom - (v - min) / (max - min) * (bottom - top);
        const ticks = []; for (let v = min; v <= max + 1e-9; v += .5) ticks.push(v);
        const grid = ticks.map(v => `<line x1="${left}" x2="${width - right}" y1="${y(v)}" y2="${y(v)}" stroke="${C.grid}"/><text x="${left - 7}" y="${y(v) + 4}" text-anchor="end" fill="${C.axis}" font-size="10.5">${fmt(v, 1)}</text>`).join('');
        const highlightBand = highlight.length ? (() => {
            const x0 = left + highlight[0] * band + 3, x1 = left + (highlight[highlight.length - 1] + 1) * band - 3;
            return `<rect x="${x0}" y="${top - 10}" width="${Math.max(0, x1 - x0)}" height="${bottom - top + 12}" rx="6" fill="#f1f7fd"/><text x="${(x0 + x1) / 2}" y="${top + 3}" text-anchor="middle" fill="#4b79a8" font-size="10" font-weight="600">Kỳ đối chiếu</text>`;
        })() : '';
        const boxW = Math.min(26, band * .36);
        const boxSvg = boxes.map((b, i) => {
            if (!b || !b.n) return '';
            const x0 = cx(i) - boxW / 2, yMax = y(b.max), yQ3 = y(b.q3), yMed = y(b.median), yQ1 = y(b.q1), yMin = y(b.min);
            const tip = `${trend[i]?.semester_label || b.semester_id} · Phân bố ${b.n} lớp môn khác thuộc ${unitShort}: Thấp nhất ${fmt(b.min, 2)} | Q1 ${fmt(b.q1, 2)} | Trung vị ${fmt(b.median, 2)} | Q3 ${fmt(b.q3, 2)} | Cao nhất ${fmt(b.max, 2)}`;
            return `<g class="anim-box" style="--i:${i}"><title>${esc(tip)}</title><line x1="${cx(i)}" x2="${cx(i)}" y1="${yMax}" y2="${yMin}" stroke="#94a3b8" stroke-width="1.5"/><line x1="${cx(i) - 6}" x2="${cx(i) + 6}" y1="${yMax}" y2="${yMax}" stroke="#94a3b8" stroke-width="1.5"/><line x1="${cx(i) - 6}" x2="${cx(i) + 6}" y1="${yMin}" y2="${yMin}" stroke="#94a3b8" stroke-width="1.5"/><rect x="${x0}" y="${yQ3}" width="${boxW}" height="${Math.max(2, yQ1 - yQ3)}" rx="2.5" fill="#e2e8f0" stroke="#64748b" stroke-width="1.2"/><line x1="${x0}" x2="${x0 + boxW}" y1="${yMed}" y2="${yMed}" stroke="#334155" stroke-width="2"/></g>`;
        }).join('');
        const path = key => {let d = '', pen = false; trend.forEach((r, i) => {if (r[key] === null || r[key] === undefined) {pen = false; return;} d += (pen ? 'L' : 'M') + cx(i) + ',' + y(r[key]) + ' '; pen = true;}); return d;};
        const maxResp = Math.max(1, ...trend.flatMap(r => r.sections.map(s => s.responses || 0)));
        const dots = trend.map((r, i) => {
            const k = r.sections.length, spacing = Math.min(14, band * .46 / Math.max(1, k - 1));
            return r.sections.map((s, j) => {
                if (s.rating === null) return '';
                return `<circle cx="${cx(i) + (j - (k - 1) / 2) * spacing}" cy="${y(s.rating)}" r="${clamp(3 + 4.8 * Math.sqrt((s.responses || 0) / maxResp), 3.6, 7.2)}" fill="${C.blueOld}" fill-opacity=".88" stroke="#fff" stroke-width="1.5"><title>${esc(r.semester_label)} · Lớp ${esc(s.section_id)}: ${fmt(s.rating, 2)}/5 (${fmt(s.enrollments)} SV)</title></circle>`;
            }).join('');
        }).join('');
        const avg = trend.map((r, i) => r.rating === null ? '' : `<g><title>${esc(r.semester_label)}: TB ${esc(courseCode)} đạt ${fmt(r.rating, 2)}/5 · TB ${esc(unitShort)}: ${fmt(r.faculty_peer_rating, 2)}/5 (${r.classes} lớp)</title><circle cx="${cx(i)}" cy="${y(r.rating)}" r="5.5" fill="${C.blue}" stroke="#fff" stroke-width="2"/><text class="halo" x="${cx(i)}" y="${Math.min(y(r.rating), ...r.sections.filter(s => s.rating !== null).map(s => y(s.rating) - 7)) - 8}" text-anchor="middle" fill="${C.blue}" font-size="11.5" font-weight="700">${fmt(r.rating, 1)}</text></g>`).join('');
        const xl = trend.map((r, i) => `<text x="${cx(i)}" y="${bottom + 18}" text-anchor="middle" fill="${C.text}" font-size="10.5" font-weight="600">${esc(shortSem(r.semester_label))}</text><text x="${cx(i)}" y="${bottom + 34}" text-anchor="middle" fill="${C.muted}" font-size="10">${r.classes ? r.classes + ' lớp' : '—'}</text>`).join('');
        return legend([['box', '#64748b', 'Phân bố môn khác · ' + esc(unitShort) + ' (Q1–Q3 & trung vị)'], ['line', C.blue, 'Trung bình ' + esc(courseCode)], ['dot', C.blueOld, 'Từng lớp ' + esc(courseCode)]]) +
            `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Điểm đánh giá từng lớp và trung bình môn theo học kỳ, so với đơn vị và toàn ĐH" xmlns="http://www.w3.org/2000/svg"><title>Boxplot phân bố đơn vị và đường xu hướng học phần qua 6 kỳ</title>${highlightBand}${grid}${boxSvg}${dots}<path class="anim-line" pathLength="100" d="${path('rating')}" fill="none" stroke="${C.blue}" stroke-width="2.5" stroke-linejoin="round"/>${avg}${xl}<line x1="${left}" x2="${width - right}" y1="${bottom}" y2="${bottom}" stroke="#9aa2ad"/></svg>` +
            `<p class="chart-hint">Cách đọc: Hộp xám thể hiện khoảng 50% lớp giữa của các học phần khác thuộc ${esc(unitShort)} (vạch ngang là trung vị, râu là min–max). Đường xanh là điểm gộp toàn bộ lớp của ${esc(courseCode)} qua 6 kỳ.</p>`;
    }
    /* Section 2B: Pareto Chart (Descending Cause Bars + 80/20 Cumulative % Curve) for course fail/withdrawal root causes. */
    const PARETO_TEMPLATES = {
        FAC01: [
            ['Khó vận dụng thuật toán vào bài thi', 0.38],
            ['Hổng kiến thức lập trình nền tảng', 0.27],
            ['Chưa hoàn thành đủ bài tập & thực hành', 0.16],
            ['Quá tải lịch học & trùng lịch thi', 0.11],
            ['Bỏ thi / nguyên nhân cá nhân khác', 0.08]
        ],
        FAC02: [
            ['Khó tiếp cận mô hình định lượng & số liệu', 0.39],
            ['Ít ví dụ thực tế doanh nghiệp khi giảng', 0.26],
            ['Chưa thành thạo công cụ phân tích', 0.17],
            ['Thiếu ôn tập tổng hợp trước thi cuối kỳ', 0.11],
            ['Bỏ thi / nguyên nhân cá nhân khác', 0.07]
        ],
        FAC03: [
            ['Đề thi cuối kỳ độ khó cao, dễ điểm liệt', 0.41],
            ['Hổng Toán kỹ thuật & Vật lý cơ sở', 0.26],
            ['Khối lượng bài tập & thí nghiệm lớn', 0.16],
            ['Phân bổ thời gian tự học chưa hợp lý', 0.10],
            ['Bỏ thi / nguyên nhân cá nhân khác', 0.07]
        ]
    };
    function difficultyParetoChart(courseId, facultyId, courseCode, totalCases) {
        const base = PARETO_TEMPLATES[facultyId] || PARETO_TEMPLATES.FAC01;
        const nTotal = Math.max(10, Math.round(totalCases || 20));
        let seed = 0; for (let i = 0; i < courseId.length; i++) seed = (seed * 31 + courseId.charCodeAt(i)) % 97;
        const weights = base.map(([label, w], idx) => {
            const jitter = idx < 4 ? (((seed + idx * 17) % 7) - 3) * 0.003 : 0;
            return [label, Math.max(0.05, w + jitter)];
        });
        const wSum = weights.reduce((t, [, w]) => t + w, 0);
        let allocated = 0;
        const items = weights.map(([label, w], idx) => {
            const cnt = idx === weights.length - 1 ? Math.max(1, nTotal - allocated) : Math.max(1, Math.round(nTotal * w / wSum));
            allocated += cnt;
            return {label, count: cnt};
        }).sort((a, b) => b.count - a.count);
        const exactTotal = items.reduce((t, r) => t + r.count, 0);
        let running = 0;
        const rows = items.map(r => {
            running += r.count;
            return {...r, share: r.count / exactTotal * 100, cum: running / exactTotal * 100};
        });
        const vitalIdx = rows.findIndex(r => r.cum >= 78);
        const vitalCut = vitalIdx === -1 ? 2 : vitalIdx;
        const width = Math.max(740, chartWidth()), height = 316, left = 52, right = 60, top = 36, bottom = 236;
        const plotW = width - left - right, plotH = bottom - top;
        const barAxis = niceAxis(Math.max(...rows.map(r => r.count), 4) * 1.2);
        const maxCnt = barAxis.max, band = plotW / rows.length, colW = Math.min(64, band * 0.46);
        const cx = i => left + band * i + band / 2;
        const yCnt = v => bottom - clamp(v, 0, maxCnt) / maxCnt * plotH;
        const yPct = p => bottom - clamp(p, 0, 100) / 100 * plotH;
        const lGrid = barAxis.ticks.map(v => `<line x1="${left}" x2="${width - right}" y1="${yCnt(v)}" y2="${yCnt(v)}" stroke="${C.grid}"/><text x="${left - 8}" y="${yCnt(v) + 4}" text-anchor="end" fill="${C.axis}" font-size="10.5">${fmt(v)}</text>`).join('');
        const rTicks = [0, 20, 40, 60, 80, 100].map(p => `<text x="${width - right + 8}" y="${yPct(p) + 4}" text-anchor="start" fill="${p === 80 ? C.alert : C.axis}" font-size="10.5" font-weight="${p === 80 ? 700 : 400}">${p}%</text>`).join('');
        const line80 = `<line x1="${left}" x2="${width - right}" y1="${yPct(80)}" y2="${yPct(80)}" stroke="${C.alert}" stroke-width="1.4" stroke-dasharray="5 4"/>` +
            `<text x="${left + 6}" y="${yPct(80) - 6}" fill="${C.alert}" font-size="10" font-weight="700">Mốc Pareto 80%</text>`;
        const bars = rows.map((r, i) => {
            const isVital = i <= vitalCut, fill = isVital ? C.blue : '#cbd5e1';
            const bx = cx(i) - colW / 2, by = yCnt(r.count), bh = Math.max(2, bottom - by);
            const lines = wrapWords(r.label, Math.max(15, Math.floor(band / 7.2)), 2);
            const xLbl = lines.map((ln, li) => `<text x="${cx(i)}" y="${bottom + 18 + li * 15}" text-anchor="middle" fill="${isVital ? C.text : C.muted}" font-size="11" font-weight="${isVital ? 600 : 400}">${esc(ln)}</text>`).join('');
            const tip = `${courseCode} · ${r.label}\nSố trường hợp: ${fmt(r.count)} lượt (${fmt(r.share, 1)}%)\nTỷ lệ tích lũy: ${fmt(r.cum, 1)}%\n${isVital ? 'Thuộc nhóm nguyên nhân chính (80/20) cần ưu tiên xử lý' : 'Nhóm nguyên nhân thứ yếu'}`;
            const inBarY = bh >= 24 ? by + 16 : by - 6;
            const inBarFill = bh >= 24 ? (isVital ? '#ffffff' : '#334155') : (isVital ? C.blue : C.muted);
            return `<g><title>${esc(tip)}</title><path class="anim-col" style="--i:${i}" d="${roundTop(bx, by, colW, bh, 4)}" fill="${fill}"/><text class="anim-fade" style="--i:${i}" x="${cx(i)}" y="${inBarY}" text-anchor="middle" fill="${inBarFill}" font-size="11" font-weight="700">${fmt(r.count)} SV</text>${xLbl}</g>`;
        }).join('');
        const cumPts = rows.map((r, i) => [cx(i), yPct(r.cum)]);
        const cumLine = `<polyline class="anim-line" pathLength="100" points="${cumPts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="#d97706" stroke-width="2.5" stroke-linejoin="round"/>` +
            rows.map((r, i) => `<g><title>Tích lũy đến nguyên nhân #${i + 1}: ${fmt(r.cum, 1)}%</title><circle class="anim-dot" style="--i:${i}" cx="${cx(i).toFixed(1)}" cy="${yPct(r.cum).toFixed(1)}" r="4.5" fill="#d97706" stroke="#fff" stroke-width="1.6"/><text class="halo anim-fade" style="--i:${i}" x="${cx(i).toFixed(1)}" y="${(yPct(r.cum) - 10).toFixed(1)}" text-anchor="middle" fill="#b45309" font-size="11" font-weight="700">${fmt(r.cum, 0)}%</text></g>`).join('');
        const axisTitles = `<text x="${left - 4}" y="${top - 12}" text-anchor="start" fill="${C.muted}" font-size="10.5" font-weight="600">Số lượt SV</text>` +
            `<text x="${width - right + 4}" y="${top - 12}" text-anchor="end" fill="#b45309" font-size="10.5" font-weight="600">Tích lũy (%)</text>`;
        return legend([['bar', C.blue, `Nhóm nguyên nhân chính (${vitalCut + 1} yếu tố đầu chiếm ${fmt(rows[vitalCut].cum, 0)}%)`], ['bar', '#cbd5e1', 'Nhóm thứ yếu'], ['line', '#d97706', 'Đường % tích lũy Pareto'], ['dash', C.alert, 'Ngưỡng 80%']]) +
            `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ Pareto phân tích nguyên nhân sinh viên trượt môn và hủy học phần" xmlns="http://www.w3.org/2000/svg"><title>Biểu đồ Pareto nguyên nhân trượt môn và hủy học phần</title>${axisTitles}${lGrid}${rTicks}${line80}${bars}${cumLine}<line x1="${left}" x2="${width - right}" y1="${bottom}" y2="${bottom}" stroke="#9aa2ad"/><line x1="${left}" x2="${left}" y1="${top}" y2="${bottom}" stroke="#cbd5e1"/><line x1="${width - right}" x2="${width - right}" y1="${top}" y2="${bottom}" stroke="#cbd5e1"/></svg>` +
            `<p class="chart-hint">Cách đọc: Áp dụng quy tắc <b>Pareto 80/20</b> trên ${fmt(exactTotal)} trường hợp trượt/hủy của ${esc(courseCode)} — chỉ cần tập trung giải quyết <b>${vitalCut + 1} nguyên nhân màu xanh đầu tiên</b> đã xử lý được <b>${fmt(rows[vitalCut].cum, 0)}%</b> vấn đề.</p>`;
    }
    /* Section 1B: Vertical Paired Bar Chart comparing Actual Enrollments vs Class Quota per section (anonymized, no instructor names). */
    function capacityPairedBarChart(trendRows) {
        const secs = trendRows.flatMap(r => r.sections.map((s, idx) => ({...s, sem: r.semester_label, idxInSem: idx + 1, recent: r.is_recent_rating_period})));
        if (!secs.length) return '<div class="empty">Không có lớp trong kỳ đã chọn.</div>';
        const width = 540, height = 318, left = 44, right = 18, top = 56, bottom = 248;
        const maxVal = Math.max(1, ...secs.flatMap(s => [s.enrollments, s.capacity])) * 1.28;
        const axis = niceAxis(maxVal), max = axis.max, plotW = width - left - right, plotH = bottom - top;
        const band = plotW / secs.length, bw = Math.min(26, (band - 16) / 2), gapBar = 4, groupW = bw * 2 + gapBar;
        const y = v => bottom - clamp(v, 0, max) / max * plotH;
        const semGroups = [];
        secs.forEach((s, idx) => {
            const last = semGroups[semGroups.length - 1];
            if (last && last.sem === s.sem) last.end = idx;
            else semGroups.push({sem: s.sem, start: idx, end: idx});
        });
        const semBands = semGroups.map((g, gi) => {
            const x0 = left + g.start * band + 3, x1 = left + (g.end + 1) * band - 3;
            const bg = gi % 2 === 1 ? `<rect x="${x0}" y="${top - 36}" width="${Math.max(0, x1 - x0)}" height="${bottom - top + 38}" rx="6" fill="#f7f9fc"/>` : '';
            const divider = gi > 0 ? `<line x1="${left + g.start * band}" x2="${left + g.start * band}" y1="${top - 34}" y2="${bottom + 34}" stroke="#e2e6ec" stroke-dasharray="3 3"/>` : '';
            return `${bg}${divider}<text x="${(x0 + x1) / 2}" y="${top - 22}" text-anchor="middle" fill="${C.muted}" font-size="10" font-weight="600">${esc(shortSem(g.sem))}</text>`;
        }).join('');
        const yTitle = `<text x="${left - 4}" y="${top - 22}" text-anchor="start" fill="${C.muted}" font-size="10.5" font-weight="600">SV / chỉ tiêu</text>`;
        const grid = axis.ticks.map(v => `<line x1="${left}" x2="${width - right}" y1="${y(v)}" y2="${y(v)}" stroke="${C.grid}"/><text x="${left - 7}" y="${y(v) + 4}" text-anchor="end" fill="${C.axis}" font-size="10.5">${fmt(v)}</text>`).join('');
        const bars = secs.map((s, i) => {
            const cx = left + band * i + band / 2, gx = cx - groupW / 2, u = s.utilization || 0;
            const isOver = u > 100, isFull = u >= A.SIGNAL_RULES.fullUtilization;
            const eColor = isOver ? C.alert : isFull ? '#d97706' : C.blue;
            const diff = s.capacity - s.enrollments;
            const note = diff < 0 ? `vượt ${fmt(Math.abs(diff))} chỉ tiêu` : diff === 0 ? 'đủ 100% chỉ tiêu' : `còn trống ${fmt(diff)} chỗ`;
            const statusWord = isOver ? 'Vượt chỉ tiêu' : isFull ? 'Gần đủ chỉ tiêu' : 'Bình thường';
            const tip = `${s.sem} · Lớp ${s.section_id}\nSĩ số đăng ký: ${fmt(s.enrollments)} SV / Chỉ tiêu: ${fmt(s.capacity)} chỗ\nTỷ lệ đăng ký lớp: ${fmt(u, 1)}% (${note} · ${statusWord})`;
            const yE = y(s.enrollments), yC = y(s.capacity), topY = Math.min(yE, yC);
            const pillW = isOver ? 42 : 36, pillBg = isOver ? '#fdeaea' : isFull ? '#fef4e2' : '#eef2f6';
            const badge = `<rect x="${cx - pillW / 2}" y="${topY - 34}" width="${pillW}" height="16" rx="8" fill="${pillBg}"/><text x="${cx}" y="${topY - 23}" text-anchor="middle" fill="${isFull ? eColor : C.text}" font-size="10" font-weight="700">${fmt(u, 0)}%</text>`;
            return `<g class="cap-section"><title>${esc(tip)}</title><path class="anim-col" style="--i:${i}" d="${roundTop(gx, yE, bw, bottom - yE, 3)}" fill="${eColor}"/><path class="anim-col" style="--i:${i + 1}" d="${roundTop(gx + bw + gapBar, yC, bw, bottom - yC, 3)}" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1"/>` +
                `<text class="halo anim-fade" style="--i:${i}" x="${gx + bw / 2}" y="${yE - 4}" text-anchor="middle" fill="${eColor}" font-size="10" font-weight="700">${fmt(s.enrollments)}</text>` +
                `<text class="halo anim-fade" style="--i:${i}" x="${gx + bw + gapBar + bw / 2}" y="${yC - 4}" text-anchor="middle" fill="${C.muted}" font-size="9.5" font-weight="600">${fmt(s.capacity)}</text>` +
                `${badge}<text x="${cx}" y="${bottom + 17}" text-anchor="middle" fill="${C.text}" font-size="10.5" font-weight="600">${esc(s.section_id)}</text>` +
                `<text x="${cx}" y="${bottom + 32}" text-anchor="middle" fill="${C.muted}" font-size="9.5">Lớp ${s.idxInSem}</text></g>`;
        }).join('');
        return legend([['bar', C.blue, 'Sĩ số đăng ký (< 90%)'], ['bar', '#d97706', 'Gần đủ chỉ tiêu (90–100%)'], ['bar', C.alert, 'Vượt chỉ tiêu (> 100%)'], ['bar', '#e2e8f0', 'Chỉ tiêu lớp']]) +
            `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ cột so sánh sĩ số đăng ký và chỉ tiêu từng lớp" xmlns="http://www.w3.org/2000/svg"><title>Sĩ số đăng ký so với chỉ tiêu lớp</title>${semBands}${yTitle}${grid}${bars}<line x1="${left}" x2="${width - right}" y1="${bottom}" y2="${bottom}" stroke="#9aa2ad"/></svg>` +
            `<p class="chart-hint">Cách đọc: Mỗi nhóm là 1 lớp học phần gồm cột trái (sĩ số SV đăng ký) và cột phải (chỉ tiêu lớp), kèm tỷ lệ đăng ký (%) phía trên. Khi cột đỏ cao hơn cột xám nghĩa là lớp vượt chỉ tiêu.</p>`;
    }
    /* Section 3C: Full-width Stacked Horizontal Bar Chart with numeric axis & gridlines for Faculty Instructor Load. */
    function instructorBarChart(rows, selectedId, courseCode = 'Học phần') {
        if (!rows.length) return '<div class="empty">Không có phân công trong kỳ đã chọn.</div>';
        const width = Math.max(700, chartWidth()), left = 205, right = 138, top = 16, rowH = 38, height = rows.length * rowH + 46;
        const rawMax = Math.max(...rows.map(r => r.classes), 1);
        const step = rawMax > 10 ? 2 : 1, max = Math.ceil(rawMax / step) * step;
        const plotW = width - left - right, x = v => left + v / max * plotW, bottom = top + rows.length * rowH;
        const ticks = []; for (let v = 0; v <= max; v += step) ticks.push(v);
        const grid = ticks.map(v => `<line x1="${x(v)}" x2="${x(v)}" y1="${top}" y2="${bottom}" stroke="${C.grid}"/><text x="${x(v)}" y="${bottom + 16}" text-anchor="middle" fill="${C.axis}" font-size="11">${v} lớp</text>`).join('');
        const bars = rows.map((r, i) => {
            const yy = top + i * rowH + 9, bh = 20, other = r.classes - r.course_classes;
            const wCourse = r.course_classes / max * plotW, wOther = other / max * plotW;
            const isSel = r.instructor_id === selectedId, hl = isSel || r.teaches_course;
            const tip = `${r.instructor_name}\nTổng khối lượng: ${r.classes} lớp (${r.course_classes} lớp ${courseCode}, ${other} lớp học phần khác)\nTổng sĩ số: ${fmt(r.enrollments)} lượt SV · ${r.courses} học phần`;
            return `<g><title>${esc(tip)}</title><text x="${left - 12}" y="${yy + 14}" text-anchor="end" fill="${hl ? C.blue : C.text}" font-size="12" font-weight="${hl ? 700 : 500}">${esc(short(r.instructor_name, 30))}</text>${wCourse > 0 ? `<rect class="anim-bar" style="--i:${i}" x="${left}" y="${yy}" width="${wCourse}" height="${bh}" rx="3" fill="${C.blue}"/>` : ''}${wOther > 0 ? `<rect class="anim-bar" style="--i:${i + 1}" x="${left + wCourse + (wCourse > 0 ? 2 : 0)}" y="${yy}" width="${Math.max(0, wOther - (wCourse > 0 ? 2 : 0))}" height="${bh}" rx="3" fill="#cbd5e1"/>` : ''}<text class="anim-fade" style="--i:${i}" x="${left + wCourse + wOther + 10}" y="${yy + 14}" fill="${C.text}" font-size="11.5" font-weight="600">${r.classes} lớp <tspan fill="${C.muted}" font-weight="400">(${fmt(r.enrollments)} SV · ${r.courses} môn)</tspan></text></g>`;
        }).join('');
        const teachingCount = rows.filter(r => r.teaches_course).length;
        return legend([['bar', C.blue, 'Lớp học phần ' + esc(courseCode)], ['bar', '#cbd5e1', 'Học phần khác cùng đơn vị']]) +
            `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ cột ngang xếp chồng phân công giảng dạy trong đơn vị" xmlns="http://www.w3.org/2000/svg"><title>Phân công số lớp của giảng viên</title>${grid}<line x1="${left}" x2="${left}" y1="${top}" y2="${bottom}" stroke="#9aa2ad"/>${bars}</svg>` +
            `<p class="chart-hint">Cách đọc: Có <strong>${teachingCount}/${rows.length}</strong> giảng viên trong đơn vị phụ trách học phần ${esc(courseCode)} (tên tô xanh). Chiều dài thanh thể hiện tổng khối lượng lớp của từng giảng viên.</p>`;
    }
    /* Section 1A: Grouped Vertical Column Distribution Chart (A, B, C, D, F) + Smooth Distribution Trend Curve. */
    function gradeDistributionChart(peerRows, totalStudents, completionPct, courseCode = 'Học phần', unitShort = 'đơn vị') {
        if (!totalStudents) return '<div class="empty">Chưa có điểm học tập trong kỳ đã chọn.</div>';
        const width = 540, height = 318, left = 42, right = 16, top = 34, bottom = 242;
        const rawMax = Math.max(10, ...peerRows.flatMap(r => [r.course_share || 0, r.peer_share || 0])) * 1.24;
        const max = Math.min(100, Math.ceil(rawMax / 10) * 10);
        const step = max > 50 ? 20 : 10, ticks = []; for (let v = 0; v <= max; v += step) ticks.push(v);
        const plotW = width - left - right, plotH = bottom - top, band = plotW / peerRows.length;
        const bw = Math.min(26, (band - 18) / 2), gapBar = 4, groupW = bw * 2 + gapBar;
        const y = v => bottom - clamp(v || 0, 0, max) / max * plotH;
        const grid = ticks.map(v => `<line x1="${left}" x2="${width - right}" y1="${y(v)}" y2="${y(v)}" stroke="${C.grid}"/><text x="${left - 7}" y="${y(v) + 4}" text-anchor="end" fill="${C.axis}" font-size="10.5">${v}%</text>`).join('');
        const coursePts = [], peerPts = [], barVals = [];
        const groups = peerRows.map((r, i) => {
            const cx = left + band * i + band / 2, gx = cx - groupW / 2;
            const cShare = r.course_share || 0, pShare = r.peer_share || 0, cColor = GRADE[r.grade][0];
            coursePts.push([gx + bw / 2, y(cShare)]);
            peerPts.push([gx + bw + gapBar + bw / 2, y(pShare)]);
            barVals.push(`<text class="halo anim-fade" style="--i:${i}" x="${gx + bw / 2}" y="${y(cShare) - 10}" text-anchor="middle" fill="${cColor}" font-size="11" font-weight="700" pointer-events="none">${fmt(cShare, 0)}%</text><text class="halo anim-fade" style="--i:${i}" x="${gx + bw + gapBar + bw / 2}" y="${y(pShare) - 8}" text-anchor="middle" fill="${C.muted}" font-size="10" pointer-events="none">${fmt(pShare, 0)}%</text>`);
            const tip = `Điểm ${r.grade} (${GRADE[r.grade][2]}): ${courseCode} ${fmt(cShare, 1)}% (${r.course_count} SV) · TB ${unitShort} ${fmt(pShare, 1)}%`;
            return `<g><title>${esc(tip)}</title><path class="anim-col" style="--i:${i}" d="${roundTop(gx, y(cShare), bw, bottom - y(cShare), 3)}" fill="${cColor}" fill-opacity=".86"/><path class="anim-col" style="--i:${i + 1}" d="${roundTop(gx + bw + gapBar, y(pShare), bw, bottom - y(pShare), 3)}" fill="#dce2ea" stroke="#94a3b8" stroke-width="1"/><text x="${cx}" y="${bottom + 18}" text-anchor="middle" fill="${C.text}" font-size="12" font-weight="700">Điểm ${r.grade}</text><text x="${cx}" y="${bottom + 34}" text-anchor="middle" fill="${C.muted}" font-size="10">${GRADE[r.grade][2]}</text></g>`;
        }).join('');
        const trendOverlay = `<path d="${smoothPath(peerPts, bottom)}" fill="none" stroke="#64748b" stroke-width="1.6" stroke-dasharray="4 3" pointer-events="none"/>` +
            `<path class="anim-line" pathLength="100" d="${smoothPath(coursePts, bottom)}" fill="none" stroke="#1e3a8a" stroke-width="2.4" stroke-linecap="round" pointer-events="none"/>` +
            coursePts.map(([px, py], i) => `<circle class="anim-dot" style="--i:${i}" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.6" fill="#1e3a8a" stroke="#fff" stroke-width="1.5" pointer-events="none"/>`).join('');
        return legend([['bar', GRADE.A[0], esc(courseCode) + ' (A–B xanh, C xám, D–F cam/đỏ)'], ['bar', '#dce2ea', 'TB ' + esc(unitShort)], ['line', '#1e3a8a', 'Đường xu hướng phổ điểm']]) +
            `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ cột phân phối điểm chữ A đến F kèm đường xu hướng so với đơn vị" xmlns="http://www.w3.org/2000/svg"><title>Phân phối điểm chữ A–F và đường xu hướng</title>${grid}${groups}${trendOverlay}${barVals.join('')}<line x1="${left}" x2="${width - right}" y1="${bottom}" y2="${bottom}" stroke="#9aa2ad"/></svg>` +
            `<p class="chart-hint">Cách đọc: Đường cong đậm nối đỉnh cột A → F cho thấy hình dáng phổ điểm của ${esc(courseCode)} (${fmt(totalStudents)} SV hoàn thành) lệch về nhóm khá–giỏi hay dồn về D–F so với đường nét đứt ${esc(unitShort)}.</p>`;
    }
    /* Section 2A: Matrix Heatmap of Courses x 5 Student Evaluation Criteria (TC1-TC5 + Overall) on 1-5 Likert scale. */
    function questionHeatmapChart(surveyRows, periodIds, selectedCourseId, selectedFacultyId, selectedCode, scopeKey, unitShort) {
        const pSet = new Set(periodIds);
        const filtered = surveyRows.filter(r => pSet.has(r.semester_id) && (scopeKey === 'all' || r.faculty_id === selectedFacultyId));
        if (!filtered.length) return '<div class="empty">Chưa có dữ liệu khảo sát theo tiêu chí trong kỳ đã chọn.</div>';
        const qCols = ['Q01', 'Q02', 'Q03', 'Q04', 'Q05', 'OVERALL'];
        const qOnly = ['Q01', 'Q02', 'Q03', 'Q04', 'Q05'];
        const byCourse = new Map();
        for (const r of filtered) {
            if (!byCourse.has(r.course_id)) {
                byCourse.set(r.course_id, {
                    course_id: r.course_id, course_code: r.course_code, course_name: r.course_name,
                    faculty_id: r.faculty_id, faculty_name: r.faculty_name, q: {}
                });
            }
            const item = byCourse.get(r.course_id);
            const cell = item.q[r.question_id] || (item.q[r.question_id] = {sum: 0, cnt: 0, resp: 0});
            cell.sum += Number(r.section_rating_sum) || 0;
            cell.cnt += Number(r.section_valid_rating_count) || 0;
            cell.resp += Number(r.section_valid_response_count) || 0;
        }
        const rows = [...byCourse.values()].map(c => {
            const scores = {};
            for (const q of qCols) {
                const cell = c.q[q];
                scores[q] = cell && cell.cnt > 0 ? cell.sum / cell.cnt : null;
            }
            return {...c, scores};
        }).sort((a, b) => (b.scores.OVERALL ?? -1) - (a.scores.OVERALL ?? -1) || a.course_code.localeCompare(b.course_code));
        const colAvgs = {};
        for (const q of qCols) {
            const vals = rows.map(r => r.scores[q]).filter(v => v !== null);
            colAvgs[q] = vals.length ? vals.reduce((t, v) => t + v, 0) / vals.length : null;
        }
        const minCritVal = Math.min(...qOnly.map(k => colAvgs[k] ?? 9));
        const criteriaCards = `<div class="criteria-grid" aria-label="Giải thích 5 tiêu chí sinh viên đánh giá học phần">` +
            qOnly.map(q => {
                const meta = SURVEY_CRITERIA[q], avg = colAvgs[q], isLow = avg !== null && avg === minCritVal;
                return `<div class="crit-card${isLow ? ' is-lowest' : ''}"><div class="crit-top"><span class="crit-code">${esc(meta.code)}</span><span class="crit-avg">TB: <b>${fmt(avg, 2)}</b>/5${isLow ? ' · Thấp nhất' : ''}</span></div><div class="crit-title">${esc(meta.title)}</div><p class="crit-desc">${esc(meta.desc)}</p></div>`;
            }).join('') +
            `</div>` +
            `<p class="likert-note"><b>Thang đo khảo sát sinh viên (Likert 1–5):</b> 1 = Hoàn toàn không đồng ý · 2 = Không đồng ý · 3 = Phân vân / Trung lập · 4 = Đồng ý · 5 = Hoàn toàn đồng ý.</p>`;
        const heatStyle = v => {
            if (v === null) return {bg: '#f1f5f9', fg: '#64748b'};
            if (v < 3.50) return {bg: '#c62828', fg: '#ffffff'};
            if (v < 3.85) return {bg: '#f5b971', fg: '#1e242c'};
            if (v < 4.15) return {bg: '#e2ecf5', fg: '#1e242c'};
            if (v < 4.45) return {bg: '#7eb6d9', fg: '#0f2438'};
            return {bg: '#1f6aa5', fg: '#ffffff'};
        };
        const many = rows.length > 9;
        const width = Math.max(760, chartWidth());
        const left = 268, right = 18, top = 46, rowH = many ? 32 : 38, gap = 4, sepGap = 14;
        const nQ = qCols.length, plotW = width - left - right - sepGap;
        const cellW = Math.floor((plotW - (nQ - 1) * gap) / nQ);
        const colX = j => left + j * (cellW + gap) + (j === nQ - 1 ? sepGap : 0);
        const summaryTop = top + rows.length * rowH + 12;
        const height = summaryTop + rowH + 10;
        const headers = qCols.map((q, j) => {
            const cx = colX(j) + cellW / 2, isAll = q === 'OVERALL', meta = SURVEY_CRITERIA[q];
            return `<text x="${cx}" y="17" text-anchor="middle" fill="${isAll ? C.blue : C.text}" font-size="11.5" font-weight="700">${esc(meta.code)}</text>` +
                `<text x="${cx}" y="33" text-anchor="middle" fill="${C.muted}" font-size="10">${esc(meta.short)}</text>`;
        }).join('');
        const bodyRows = rows.map((r, i) => {
            const ry = top + i * rowH, isSel = r.course_id === selectedCourseId;
            const rowBg = isSel ? `<rect x="2" y="${ry + 1}" width="${width - 4}" height="${rowH - 2}" rx="6" fill="#eef6fd" stroke="${C.blue}" stroke-width="1.3"/>` : '';
            const labelSvg = `<text x="12" y="${ry + rowH / 2 + 4}" fill="${isSel ? C.blue : C.text}" font-size="11.5" font-weight="700">${esc(r.course_code)}</text>` +
                `<text x="70" y="${ry + rowH / 2 + 4}" fill="${isSel ? C.text : C.muted}" font-size="11.5" font-weight="${isSel ? 600 : 400}">${esc(short(r.course_name, 26))}</text>`;
            const cells = qCols.map((q, j) => {
                const v = r.scores[q], st = heatStyle(v), isAll = q === 'OVERALL', meta = SURVEY_CRITERIA[q];
                const x = colX(j), y = ry + 3, ch = rowH - 6;
                const diff = v !== null && colAvgs[q] !== null ? v - colAvgs[q] : null;
                const qTitle = isAll ? meta.title : `${meta.code} · ${meta.title}\n(${meta.desc})`;
                const tip = `${r.course_code} · ${r.course_name} (${shortSchool(r.faculty_id, r.faculty_name)})\n${qTitle}\nĐiểm đạt: ${fmt(v, 2)} / 5 (so TB cột ${signed(diff, 2)})\nNhấn vào hàng để xem chi tiết học phần`;
                return `<g><title>${esc(tip)}</title><rect class="anim-cell" style="--i:${i + j}" x="${x}" y="${y}" width="${cellW}" height="${ch}" rx="4" fill="${st.bg}"${isSel && isAll ? ` stroke="#0f172a" stroke-width="1.4"` : ''}/><text class="anim-fade" style="--i:${i}" x="${x + cellW / 2}" y="${y + ch / 2 + 4}" text-anchor="middle" fill="${st.fg}" font-size="${many ? 11 : 12}" font-weight="${isAll || isSel ? 700 : 600}">${fmt(v, 2)}</text></g>`;
            }).join('');
            return `<g class="heat-row" data-pick-course="${esc(r.course_id)}" data-pick-faculty="${esc(r.faculty_id)}">${rowBg}${labelSvg}${cells}</g>`;
        }).join('');
        const divider = `<line x1="6" x2="${width - 6}" y1="${summaryTop - 6}" y2="${summaryTop - 6}" stroke="#cbd5e1" stroke-dasharray="4 3"/>`;
        const summaryLabel = scopeKey === 'all' ? 'TB toàn ĐH (20 môn)' : `TB ${unitShort} (${rows.length} môn)`;
        const summaryRow = `<text x="12" y="${summaryTop + rowH / 2 + 4}" fill="${C.text}" font-size="11.5" font-weight="700">${esc(summaryLabel)}</text>` +
            qCols.map((q, j) => {
                const v = colAvgs[q], x = colX(j), y = summaryTop + 3, ch = rowH - 6, meta = SURVEY_CRITERIA[q];
                const lowestQ = q !== 'OVERALL' && v !== null && v === minCritVal;
                return `<g><title>${esc(summaryLabel)} · ${esc(meta.code + ' ' + meta.title)}: ${fmt(v, 2)} / 5</title><rect x="${x}" y="${y}" width="${cellW}" height="${ch}" rx="4" fill="${lowestQ ? '#fef3c7' : '#f1f5f9'}" stroke="${lowestQ ? '#d97706' : '#cbd5e1'}" stroke-width="1"/><text x="${x + cellW / 2}" y="${y + ch / 2 + 4}" text-anchor="middle" fill="${lowestQ ? '#b45309' : C.text}" font-size="11.5" font-weight="700">${fmt(v, 2)}</text></g>`;
            }).join('');
        return criteriaCards + legend([
            ['bar', '#c62828', '< 3,50 (Cần cải thiện)'],
            ['bar', '#f5b971', '3,50–3,84 (TB thấp)'],
            ['bar', '#e2ecf5', '3,85–4,14 (Ổn định)'],
            ['bar', '#7eb6d9', '4,15–4,44 (Khá tốt)'],
            ['bar', '#1f6aa5', '≥ 4,45 (Xuất sắc)']
        ]) +
            `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ nhiệt điểm đánh giá các học phần theo 5 tiêu chí TC1 đến TC5" xmlns="http://www.w3.org/2000/svg"><title>Biểu đồ nhiệt Học phần × 5 tiêu chí đánh giá TC1–TC5</title>${headers}${bodyRows}${divider}${summaryRow}</svg>` +
            `<p class="chart-hint">Cách đọc: Quét theo <b>hàng ngang</b> để thấy học phần nổi bật (xanh đậm) hay yếu đều (đỏ); quét theo <b>cột dọc</b> và hàng <b>TB cuối bảng</b> (ô viền cam là tiêu chí thấp nhất) để tìm điểm nghẽn chung của hệ thống. Nhấn vào hàng bất kỳ để chuyển học phần.</p>`;
    }
    /* Section 3C & 3D: Dedicated 6-semester Area + Line Trend Chart (Fail rate or Course withdrawal rate vs unit benchmark). */
    function singleRateTrendChart(trend, {kind, color, areaFill, highlight = [], targetLabel = 'Học phần', unitShort = 'đơn vị'} = {}) {
        if (!trend.some(r => r.classes > 0)) return '<div class="empty">Chưa có dữ liệu xu hướng qua 6 học kỳ.</div>';
        const isFail = kind === 'fail';
        const rows = trend.map(r => ({
            ...r,
            val: isFail ? (r.pass_rate !== null ? 100 - r.pass_rate : null) : r.withdraw_rate,
            peer: isFail ? (r.faculty_pass_rate !== null ? 100 - r.faculty_pass_rate : null) : r.faculty_withdraw_rate,
            cnt: isFail ? Math.max(0, (r.completed_count || 0) - (r.passed_count || 0)) : (r.withdrawn_count || 0),
            den: isFail ? (r.completed_count || 0) : ((r.withdrawn_count || 0) + (r.completed_count || 0))
        }));
        const vals = rows.flatMap(r => [r.val, r.peer]).filter(v => v !== null);
        const rawMax = Math.max(...vals, isFail ? 12 : 2.5);
        const max = isFail
            ? (rawMax <= 16 ? 20 : Math.ceil((rawMax + 3) / 5) * 5)
            : (rawMax <= 3.2 ? 4 : rawMax <= 5.0 ? 6 : Math.ceil((rawMax + 1.5) / 2) * 2);
        const ticks = isFail ? [0, max * 0.25, max * 0.5, max * 0.75, max] : [0, max * 0.25, max * 0.5, max * 0.75, max];
        const width = 540, height = 286, left = 46, right = 20, top = 34, bottom = 228, n = rows.length;
        const band = (width - left - right) / n, cx = i => left + band * i + band / 2;
        const y = v => bottom - clamp(v, 0, max) / max * (bottom - top);
        const hlBand = highlight.length ? (() => {
            const x0 = left + highlight[0] * band + 3, x1 = left + (highlight[highlight.length - 1] + 1) * band - 3;
            return `<rect x="${x0}" y="${top - 16}" width="${Math.max(0, x1 - x0)}" height="${bottom - top + 18}" rx="6" fill="#f1f7fd"/><text x="${(x0 + x1) / 2}" y="${top - 4}" text-anchor="middle" fill="#4b79a8" font-size="9.5" font-weight="600">Kỳ đối chiếu</text>`;
        })() : '';
        const grid = ticks.map(v => `<line x1="${left}" x2="${width - right}" y1="${y(v)}" y2="${y(v)}" stroke="${C.grid}"/><text x="${left - 7}" y="${y(v) + 4}" text-anchor="end" fill="${C.axis}" font-size="10">${fmt(v, v % 1 ? 1 : 0)}%</text>`).join('');
        const lineOf = key => {let d = '', pen = false; rows.forEach((r, i) => {if (r[key] === null) {pen = false; return;} d += (pen ? 'L' : 'M') + cx(i).toFixed(1) + ',' + y(r[key]).toFixed(1) + ' '; pen = true;}); return d;};
        const validIdx = rows.map((r, i) => r.val !== null ? i : -1).filter(i => i >= 0);
        const areaPath = validIdx.length >= 2 ? `${lineOf('val')} L${cx(validIdx[validIdx.length - 1]).toFixed(1)},${bottom} L${cx(validIdx[0]).toFixed(1)},${bottom} Z` : '';
        const dots = rows.map((r, i) => r.val === null ? '' : `<g><title>${esc(r.semester_label)} · ${esc(targetLabel)}: ${isFail ? 'Trượt môn (điểm F)' : 'Hủy / rút học phần'} ${fmt(r.val, 1)}% (${r.cnt} SV) · TB ${esc(unitShort)}: ${fmt(r.peer, 1)}%</title><circle class="anim-dot" style="--i:${i}" cx="${cx(i).toFixed(1)}" cy="${y(r.val).toFixed(1)}" r="4.5" fill="${color}" stroke="#fff" stroke-width="1.6"/><text class="halo anim-fade" style="--i:${i}" x="${cx(i).toFixed(1)}" y="${(y(r.val) - 9).toFixed(1)}" text-anchor="middle" fill="${color}" font-size="10.5" font-weight="700">${fmt(r.val, 1)}%</text></g>`).join('');
        const xl = rows.map((r, i) => `<text x="${cx(i).toFixed(1)}" y="${bottom + 18}" text-anchor="middle" fill="${C.text}" font-size="10.5" font-weight="600">${esc(shortSem(r.semester_label))}</text><text x="${cx(i).toFixed(1)}" y="${bottom + 34}" text-anchor="middle" fill="${C.muted}" font-size="10">${r.cnt} SV</text>`).join('');
        const metricLabel = isFail ? 'Tỷ lệ trượt môn (điểm F)' : 'Tỷ lệ hủy học phần';
        const hint = isFail
            ? `Cách đọc: Tỷ lệ sinh viên nhận điểm F trên tổng SV hoàn thành qua 6 kỳ (càng thấp càng tốt). Đường đỏ nằm trên đường nét đứt cho thấy tỷ lệ trượt cao hơn TB ${esc(unitShort)}.`
            : `Cách đọc: Tỷ lệ sinh viên hủy/rút học phần giữa kỳ qua 6 kỳ (càng thấp càng tốt). So sánh trực tiếp với mặt bằng ${esc(unitShort)} (đường nét đứt).`;
        return legend([['line', color, metricLabel + ' · ' + esc(targetLabel)], ['dash', C.dept, 'TB ' + esc(unitShort)]]) +
            `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ xu hướng ${esc(metricLabel)} qua 6 học kỳ" xmlns="http://www.w3.org/2000/svg"><title>Xu hướng ${esc(metricLabel)} qua 6 kỳ</title>${hlBand}${grid}${areaPath ? `<path d="${areaPath}" fill="${areaFill}"/>` : ''}<path d="${lineOf('peer')}" fill="none" stroke="${C.dept}" stroke-width="1.8" stroke-dasharray="4 3"/><path class="anim-line" pathLength="100" d="${lineOf('val')}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>${dots}<line x1="${left}" x2="${width - right}" y1="${bottom}" y2="${bottom}" stroke="#9aa2ad"/>${xl}</svg>` +
            `<p class="chart-hint">${hint}</p>`;
    }
    /* Section 4: Rich 20-Course Summary Data Table with inline Data Bars and 6-semester Sparklines. */
    function tableSparkline(values, isSelected = false) {
        const pts = (values || []).map((v, i) => [i, v]).filter(p => p[1] !== null && p[1] !== undefined);
        if (pts.length < 2) return '—';
        const w = 80, h = 24, pad = 3;
        const lo = Math.min(...pts.map(p => p[1]), 3.2), hi = Math.max(...pts.map(p => p[1]), 4.8), span = hi - lo || 1;
        const x = i => pad + i / ((values.length || 6) - 1) * (w - pad * 2);
        const y = v => h - pad - (v - lo) / span * (h - pad * 2);
        const first = pts[0], last = pts[pts.length - 1];
        const lineColor = last[1] < 3.5 ? C.alert : isSelected ? C.blue : '#475569';
        const tip = `Xu hướng SV đánh giá 6 kỳ: ${pts.map(p => fmt(p[1], 2)).join(' → ')}`;
        return `<svg class="table-spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(tip)}" xmlns="http://www.w3.org/2000/svg"><title>${esc(tip)}</title><polyline points="${pts.map(p => x(p[0]).toFixed(1) + ',' + y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="${lineColor}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(first[0]).toFixed(1)}" cy="${y(first[1]).toFixed(1)}" r="2" fill="#94a3b8"/><circle cx="${x(last[0]).toFixed(1)}" cy="${y(last[1]).toFixed(1)}" r="2.8" fill="${lineColor}" stroke="#fff" stroke-width="1"/></svg>`;
    }
    function dataBarCell(valText, pct, color, subText = '') {
        const w = clamp(Number(pct) || 0, 2, 100).toFixed(1);
        return `<div class="dbar-cell"><div class="dbar-top"><b>${valText}</b>${subText ? `<span>${subText}</span>` : ''}</div><div class="dbar-track"><span class="dbar-fill" style="width:${w}%;background:${color}"></span></div></div>`;
    }
    function courseSummaryRichTable(portfolioRows, selectedCourseId) {
        if (!portfolioRows.length) return '<div class="empty">Không có dữ liệu học phần.</div>';
        const maxFail = Math.max(20, ...portfolioRows.map(r => r.fail_rate || 0));
        const maxWd = Math.max(4, ...portfolioRows.map(r => r.withdraw_rate || 0));
        const rows = [...portfolioRows].sort((a, b) => a.faculty_id.localeCompare(b.faculty_id) || a.course_code.localeCompare(b.course_code));
        const body = rows.map(c => {
            const isSel = c.course_id === selectedCourseId;
            const rColor = c.flags.includes('below_peers') ? C.alert : isSel ? C.blue : '#3b82f6';
            const gColor = (c.avg_final_grade || 0) < 6.0 ? C.alert : (c.avg_final_grade || 0) >= 8.0 ? C.good : '#2a807a';
            const uColor = c.over_count > 0 ? C.alert : (c.utilization || 0) >= 90 ? '#d97706' : '#64748b';
            const fColor = (c.fail_rate || 0) > 15 ? C.alert : (c.fail_rate || 0) > 12 ? '#d97706' : '#94a3b8';
            const wColor = (c.withdraw_rate || 0) >= 3.0 ? '#c2410c' : '#94a3b8';
            const shortUnit = shortSchool(c.faculty_id, c.faculty_name).replace(/^Trường\s+/, '');
            return `<tr class="tr-pick${isSel ? ' is-selected' : ''}" data-pick-course="${esc(c.course_id)}" data-pick-faculty="${esc(c.faculty_id)}" title="Nhấn để mở phân tích sâu học phần ${esc(c.course_code)}">` +
                `<td><div class="course-cell"><div><b class="code">${esc(c.course_code)}</b>${isSel ? ' <span class="unit-pill active">Đang chọn</span>' : ''}</div><div class="cname">${esc(c.course_name)}</div></div></td>` +
                `<td><span class="unit-pill">${esc(shortUnit)}</span></td>` +
                `<td class="number">${dataBarCell(fmt(c.rating, 2), (c.rating || 0) / 5 * 100, rColor, '/ 5')}</td>` +
                `<td class="number">${dataBarCell(fmt(c.avg_final_grade, 2), (c.avg_final_grade || 0) / 10 * 100, gColor, '/ 10')}</td>` +
                `<td class="number">${dataBarCell(fmt(c.utilization, 1) + '%', Math.min(100, c.utilization || 0), uColor, `${fmt(c.enrollments)}/${fmt(c.capacity)}`)}</td>` +
                `<td class="number">${dataBarCell(fmt(c.fail_rate, 1) + '%', (c.fail_rate || 0) / maxFail * 100, fColor)}</td>` +
                `<td class="number">${dataBarCell(fmt(c.withdraw_rate, 1) + '%', (c.withdraw_rate || 0) / maxWd * 100, wColor)}</td>` +
                `<td class="spark-col">${tableSparkline(c.rating_series, isSel)}</td>` +
                `</tr>`;
        }).join('');
        return `<div class="table-scroll rich-table-wrap"><table class="data-table rich-table"><thead><tr><th>Học phần</th><th>Đơn vị</th><th class="number">SV đánh giá</th><th class="number">Điểm thi TB</th><th class="number">Tỷ lệ ĐK lớp</th><th class="number">Trượt (F)</th><th class="number">Hủy môn</th><th class="spark-col">Xu hướng ĐG 6 kỳ</th></tr></thead><tbody>${body}</tbody></table></div>` +
            `<p class="chart-hint" style="margin-top:10px">Cách đọc: Thanh màu (Data Bar) dưới mỗi con số giúp đối chiếu nhanh độ lớn giữa các môn; cột cuối là đường Sparkline điểm SV đánh giá qua 6 học kỳ. <b>Nhấn vào bất kỳ dòng nào để chuyển sang Bước 02 phân tích sâu học phần đó.</b></p>`;
    }
    /* ---------- Step 01: Macro Portfolio Overview across 20 HUST Courses ---------- */
    function portfolio() {
        const s = D.demo.sections, pf = state.portfolio, weight = 'response';
        const pairs = (rows, id, label) => [...new Map(rows.map(r => [r[id], typeof label === 'function' ? label(r) : r[label]])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'vi'));
        const faculties = pairs(s, 'faculty_id', 'faculty_name');
        if (pf.faculty_id !== 'all' && !faculties.some(([id]) => id === pf.faculty_id)) pf.faculty_id = 'all';
        const allSemesters = [...new Map(s.map(r => [r.semester_id, r])).values()].sort((a, b) => a.semester_order - b.semester_order);
        if (pf.period !== 'recent' && !allSemesters.some(r => r.semester_id === pf.period)) pf.period = 'recent';
        const periodRows = pf.period === 'recent' ? allSemesters.slice(-2) : allSemesters.filter(r => r.semester_id === pf.period);
        const periodIds = periodRows.map(r => r.semester_id), periodLabel = periodRows.map(r => r.semester_label).join(' + ');
        const allPortfolio = A.coursePortfolio(s, D.demo.survey, periodIds, weight);
        const scopedPortfolio = pf.faculty_id === 'all' ? allPortfolio : allPortfolio.filter(c => c.faculty_id === pf.faculty_id);
        const scopedSections = s.filter(r => periodIds.includes(r.semester_id) && (pf.faculty_id === 'all' || r.faculty_id === pf.faculty_id));
        const sumAll = A.summarize(scopedSections);
        const scopeTitle = pf.faculty_id === 'all' ? 'Toàn ĐH Bách khoa' : shortSchool(pf.faculty_id, faculties.find(([id]) => id === pf.faculty_id)?.[1]);
        const selCourse = allPortfolio.find(c => c.course_id === state.course.course_id) || scopedPortfolio[0] || allPortfolio[0];
        currentExport = scopedPortfolio.map(({max_section, rating_series, flags, ...r}) => ({data_classification: 'SYNTHETIC_DEMO_NOT_HUST', period: periodLabel, ...r}));
        currentExportName = 'hust_course_portfolio_' + (pf.faculty_id === 'all' ? 'all20' : pf.faculty_id);
        /* Macro KPIs across the selected scope (distinct from single-course KPIs on Step 02). */
        const byRatingAsc = [...scopedPortfolio].sort((a, b) => (a.rating ?? 9) - (b.rating ?? 9));
        const bestC = byRatingAsc[byRatingAsc.length - 1], worstC = byRatingAsc[0];
        const lowRatingCnt = scopedPortfolio.filter(c => c.flags.includes('below_peers')).length;
        const overClassCnt = sumAll.overSections;
        const highFailCnt = scopedPortfolio.filter(c => (c.fail_rate || 0) > 15).length;
        const highWdCnt = scopedPortfolio.filter(c => (c.withdraw_rate || 0) >= 3.0).length;
        const worstFail = [...scopedPortfolio].sort((a, b) => (b.fail_rate || 0) - (a.fail_rate || 0))[0];
        const worstWd = [...scopedPortfolio].sort((a, b) => (b.withdraw_rate || 0) - (a.withdraw_rate || 0))[0];
        const failAvg = sumAll.passRate !== null ? 100 - sumAll.passRate : null;
        const failCntTotal = Math.max(0, sumAll.completed - sumAll.passed);
        /* Ranking chart: Horizontal Top 10 / All 20 when viewing whole university, or Vertical Column when filtered to 1 school. */
        const activeMetric = ['rating', 'enrollments', 'utilization', 'fail', 'withdraw'].includes(state.portfolioMetric) ? state.portfolioMetric : 'rating';
        const sortByMetric = (a, b) => activeMetric === 'rating'
            ? ((a.rating ?? 9) - (b.rating ?? 9))
            : (overviewMetricValue(b, activeMetric) - overviewMetricValue(a, activeMetric));
        const sortedScoped = scopedPortfolio.slice().sort(sortByMetric);
        const isUnitView = pf.faculty_id !== 'all';
        const rankLimit = !isUnitView && state.portfolioTab === 'top10' ? 'top10' : 'all';
        const visibleRank = isUnitView ? sortedScoped : (rankLimit === 'top10' ? sortedScoped.slice(0, 10) : sortedScoped);
        const rankBody = isUnitView
            ? overviewColumnChart(visibleRank, selCourse.course_id, selCourse.course_code, activeMetric, scopeTitle)
            : overviewRankingBarChart(visibleRank, sortedScoped, selCourse.course_id, selCourse.course_code, activeMetric, scopeTitle);
        const rankScopeCtrl = isUnitView ? '' : `<div class="ctrl-group"><span class="ctrl-label">Hiển thị</span><div class="segmented overview-tabs" role="tablist" aria-label="Số lượng xếp hạng"><button type="button" data-portfolio-tab="top10" class="${rankLimit === 'top10' ? 'active' : ''}" aria-pressed="${rankLimit === 'top10'}">Top 10 cần chú ý</button><button type="button" data-portfolio-tab="all" class="${rankLimit === 'all' ? 'active' : ''}" aria-pressed="${rankLimit === 'all'}">Tất cả ${scopedPortfolio.length} môn</button></div></div>`;
        const rankingCard = `<section class="card overview-card">` +
            `<div class="overview-head">` +
            `<div class="overview-title"><h2>${isUnitView ? 'So sánh các học phần · ' + esc(scopeTitle) : 'Xếp hạng học phần toàn ĐH (Cột ngang)'}</h2><span class="period-pill">${esc(periodLabel)}</span></div>` +
            `<div class="overview-controls">` +
            `<div class="ctrl-group"><span class="ctrl-label">Tiêu chí</span><div class="segmented overview-tabs" role="tablist" aria-label="Tiêu chí xếp hạng">` +
            `<button type="button" data-portfolio-metric="rating" class="${activeMetric === 'rating' ? 'active' : ''}" aria-pressed="${activeMetric === 'rating'}">SV đánh giá môn</button>` +
            `<button type="button" data-portfolio-metric="utilization" class="${activeMetric === 'utilization' ? 'active' : ''}" aria-pressed="${activeMetric === 'utilization'}">Tỷ lệ đăng ký lớp</button>` +
            `<button type="button" data-portfolio-metric="fail" class="${activeMetric === 'fail' ? 'active' : ''}" aria-pressed="${activeMetric === 'fail'}">Tỷ lệ trượt (F)</button>` +
            `<button type="button" data-portfolio-metric="withdraw" class="${activeMetric === 'withdraw' ? 'active' : ''}" aria-pressed="${activeMetric === 'withdraw'}">Tỷ lệ hủy môn</button>` +
            `<button type="button" data-portfolio-metric="enrollments" class="${activeMetric === 'enrollments' ? 'active' : ''}" aria-pressed="${activeMetric === 'enrollments'}">Lượt đăng ký</button>` +
            `</div></div>${rankScopeCtrl}</div></div>` +
            `<div class="card-body" style="padding-top:12px">${rankBody}</div></section>`;
        return hero('01 · TOÀN CẢNH & SÀNG LỌC HỌC PHẦN', `Toàn cảnh ${scopedPortfolio.length} học phần · ${esc(scopeTitle)}<br><span class="hero-sub">Quét nhanh xếp hạng, ma trận 5 tiêu chí khảo sát và bảng tổng hợp — nhấn vào học phần bất kỳ để mổ xẻ sâu ở Bước 02</span>`, 'Tầng tổng quan giúp lãnh đạo đào tạo phát hiện ngay học phần nào bị đánh giá thấp, quá tải lớp, trượt nhiều hay hủy cao trước khi đi sâu chẩn đoán nguyên nhân.', 'Dữ liệu mô phỏng · seed 42', periodLabel) +
            `<div class="filters filters-portfolio"><div class="filter"><label for="pf-faculty">PHẠM VI ĐƠN VỊ</label><select id="pf-faculty"><option value="all"${pf.faculty_id === 'all' ? ' selected' : ''}>Toàn ĐH Bách khoa (${allPortfolio.length} học phần)</option>${faculties.map(([id, name]) => `<option value="${esc(id)}"${pf.faculty_id === id ? ' selected' : ''}>${esc(name)} (${allPortfolio.filter(c => c.faculty_id === id).length})</option>`).join('')}</select></div>` +
            `<div class="filter"><label for="pf-period">HỌC KỲ ĐỐI CHIẾU</label><select id="pf-period"><option value="recent"${pf.period === 'recent' ? ' selected' : ''}>2 kỳ gần nhất</option>${allSemesters.slice().reverse().map(r => `<option value="${esc(r.semester_id)}"${pf.period === r.semester_id ? ' selected' : ''}>${esc(r.semester_label)}</option>`).join('')}</select></div>` +
            `<button class="button button-light" id="reset-portfolio">Đặt lại</button><a class="button" href="#course">Mổ xẻ ${esc(selCourse.course_code)} →</a></div>` +
            `<div class="kpi-grid">` +
            statTile('SV đánh giá TB toàn phạm vi', fmt(sumAll.rating, 2), '/ 5', lowRatingCnt ? pill(`${lowRatingCnt} môn thấp hơn đơn vị`) : pill('Tất cả đạt chuẩn', 'green'), `Cao nhất: <b>${esc(bestC?.course_code)} (${fmt(bestC?.rating, 2)})</b> · Thấp nhất: <b>${esc(worstC?.course_code)} (${fmt(worstC?.rating, 2)})</b>`) +
            statTile('Tỷ lệ đăng ký lớp chung', fmt(sumAll.capacity, 1), '%', overClassCnt ? pill(`${overClassCnt} lớp vượt chỉ tiêu`) : pill('Không có lớp quá tải', 'green'), `<b>${fmt(sumAll.enrollments)} / ${fmt(sumAll.totalCapacity)}</b> chỉ tiêu · <b>${sumAll.classes} lớp</b> mở`) +
            statTile('Tỷ lệ trượt môn chung (F)', fmt(failAvg, 1), '%', highFailCnt ? pill(`${highFailCnt} môn trượt > 15%`) : pill('Trong ngưỡng kiểm soát', 'green'), `Tổng <b>${fmt(failCntTotal)} SV</b> trượt · Cao nhất: <b>${esc(worstFail?.course_code)} (${fmt(worstFail?.fail_rate, 1)}%)</b>`, donutRing(failAvg, {size: 56, stroke: 6, color: highFailCnt ? C.alert : C.good, centerText: fmt(failAvg, 0) + '%', label: 'Tỷ lệ trượt môn chung'})) +
            statTile('Tỷ lệ hủy học phần chung', fmt(sumAll.withdrawRate, 1), '%', highWdCnt ? pill(`${highWdCnt} môn hủy ≥ 3,0%`, 'amber') : pill('Mức hủy thấp', 'green'), `Tổng <b>${fmt(sumAll.withdrawn)} lượt</b> hủy · Cao nhất: <b>${esc(worstWd?.course_code)} (${fmt(worstWd?.withdraw_rate, 1)}%)</b>`, donutRing(Math.min(100, (sumAll.withdrawRate || 0) * 10), {size: 56, stroke: 6, color: highWdCnt ? '#d97706' : C.blue, centerText: fmt(sumAll.withdrawRate, 1) + '%', label: 'Tỷ lệ hủy học phần chung'})) +
            `</div>` +
            `<div class="section-title"><div><h2>1 · Xếp hạng &amp; phát hiện nhanh học phần cần ưu tiên</h2><p>Chuyển giữa 5 tiêu chí để chỉ đích danh học phần nào đánh giá thấp, quá tải chỉ tiêu, trượt cao hay hủy nhiều. Nhấn vào hàng/cột để chuyển sang Bước 02.</p></div></div>` +
            rankingCard +
            `<div class="section-title"><div><h2>2 · Ma trận khảo sát sinh viên theo 5 tiêu chí đánh giá (TC1–TC5)</h2><p>Giải thích rõ 5 tiêu chí lấy ý kiến người học trên thang 1–5 và quét đồng thời ${scopedPortfolio.length} học phần để tìm học phần yếu toàn diện cùng tiêu chí cần cải thiện chung.</p></div></div>` +
            card(`Biểu đồ nhiệt (Heatmap) · ${scopedPortfolio.length} học phần × 5 tiêu chí sinh viên đánh giá (TC1–TC5)`, `${esc(scopeTitle)} · ${esc(periodLabel)}`, questionHeatmapChart(D.demo.survey, periodIds, selCourse.course_id, pf.faculty_id === 'all' ? selCourse.faculty_id : pf.faculty_id, selCourse.course_code, pf.faculty_id === 'all' ? 'all' : 'faculty', scopeTitle)) +
            `<div class="section-title"><div><h2>3 · Bảng tra cứu tổng hợp (${scopedPortfolio.length} học phần · Data Bar &amp; Sparkline)</h2><p>Đối chiếu số liệu chính xác giữa tất cả học phần kèm thanh màu độ lớn và xu hướng đánh giá 6 học kỳ. Nhấn vào dòng bất kỳ để mở Bước 02.</p></div></div>` +
            card('Bảng tổng hợp chỉ số học phần', `${esc(scopeTitle)} · ${esc(periodLabel)}`, courseSummaryRichTable(scopedPortfolio, selCourse.course_id)) +
            `<nav class="page-bridge" aria-label="Điều hướng mạch phân tích"><span></span><a class="bridge-link bridge-next" href="#course"><span>Bước tiếp theo · Chẩn đoán sâu 1 môn</span><b>02 · Chi tiết học phần (${esc(selCourse.course_code)}) →</b></a></nav>`;
    }
    function decisionPanel(signal, periodLabel, ctx = {}) {
        if (!signal) return '';
        const R = signal.rules, u = signal.utilization, yoy = signal.yoy_pct;
        const unitShort = ctx.unitShort || 'đơn vị';
        const overSections = ctx.overSections || 0;
        const passRate = ctx.passRate, avgGrade = ctx.avgFinalGrade, withdrawRate = ctx.withdrawRate, dfShare = ctx.dfCourse;
        const gap = signal.rating !== null && signal.peer_rating !== null ? signal.rating - signal.peer_rating : null;
        let sizeTitle = 'Giữ quy mô hiện tại', sizeTone = 'gray', sizeTag = 'Ổn định';
        let sizeReason = `Tỷ lệ đăng ký lớp đạt <b>${fmt(u, 1)}%</b> (mức cân đối 60–90%)${yoy !== null ? ` và lượt đăng ký <b>${yoy >= 0 ? 'tăng ' : 'giảm '}${fmt(Math.abs(yoy), 1)}%</b> so với năm trước` : ''}.`;
        if (signal.code === 'expand') {
            sizeTitle = 'Cân nhắc mở thêm lớp'; sizeTone = 'green'; sizeTag = 'Tăng quy mô';
            sizeReason = `Tỷ lệ đăng ký lớp đã đạt <b>${fmt(u, 1)}%</b> (≥ ${R.fullUtilization}%, có ${signal.full_sections}/${signal.sections} lớp gần đủ/vượt chỉ tiêu) trong khi nhu cầu không giảm${yoy !== null ? ` (<b>${yoy >= 0 ? '+' : '−'}${fmt(Math.abs(yoy), 1)}%</b>)` : ''}.`;
        } else if (signal.code === 'shrink') {
            sizeTitle = 'Cân nhắc gộp hoặc giảm lớp'; sizeTone = 'amber'; sizeTag = 'Giảm quy mô';
            const why = [];
            if (yoy !== null && yoy <= R.declinePct) why.push(`lượt đăng ký giảm mạnh <b>${fmt(Math.abs(yoy), 1)}%</b> so với năm trước`);
            if (u !== null && u < R.lowUtilization) why.push(`tỷ lệ đăng ký lớp chỉ đạt <b>${fmt(u, 1)}%</b> (&lt; ${R.lowUtilization}%)`);
            sizeReason = `Nhu cầu giảm rõ rệt: ${why.join(' và ')}.`;
        } else if (overSections > 0) {
            sizeTitle = 'Giữ quy mô hiện tại · điều phối lại sĩ số'; sizeTone = 'amber'; sizeTag = `${overSections} lớp vượt chỉ tiêu`;
            sizeReason = `Tỷ lệ đăng ký chung ở mức <b>${fmt(u, 1)}%</b>, nhưng có <b>${overSections}/${signal.sections} lớp vượt 100% chỉ tiêu</b> cần cân đối lại sĩ số giữa các lớp.`;
        }
        let qualTitle = 'Chất lượng giảng dạy & học tập ổn định', qualTone = 'green', qualTag = 'Đạt chuẩn';
        let qualReason = `Điểm đánh giá đạt <b>${fmt(signal.rating, 2)}/5</b> (TB ${esc(unitShort)}: ${fmt(signal.peer_rating, 2)})${passRate !== null && passRate !== undefined ? `, tỷ lệ qua môn đạt <b>${fmt(passRate, 1)}%</b> (điểm TK TB ${fmt(avgGrade, 2)}/10)` : ''}.`;
        if (signal.flags.includes('below_peers')) {
            qualTitle = 'Ưu tiên xem lại chất lượng giảng dạy'; qualTone = 'red'; qualTag = 'Cần cải thiện';
            qualReason = `Điểm đánh giá chỉ đạt <b>${fmt(signal.rating, 2)}/5</b>, thấp hơn TB ${esc(unitShort)} <b>${fmt(Math.abs(gap), 2)} điểm</b> (${fmt(signal.peer_rating, 2)})${withdrawRate !== null && withdrawRate >= 3.0 ? `; tỷ lệ rút môn cao hơn mặt bằng ở mức <b>${fmt(withdrawRate, 1)}%</b>` : passRate !== null ? `; tỷ lệ qua môn đạt <b>${fmt(passRate, 1)}%</b>` : ''}.`;
        } else if (passRate !== null && passRate !== undefined && passRate < 85) {
            qualTitle = 'Theo dõi độ khó & hỗ trợ sinh viên'; qualTone = 'amber'; qualTag = 'Qua môn thấp';
            qualReason = `Điểm giảng dạy ổn định (<b>${fmt(signal.rating, 2)}/5</b>), nhưng tỷ lệ qua môn chỉ đạt <b>${fmt(passRate, 1)}%</b> (điểm TK TB <b>${fmt(avgGrade, 2)}/10</b>${dfShare ? `, nhóm D &amp; F chiếm ${fmt(dfShare, 1)}%` : ''}).`;
        } else if (withdrawRate !== null && withdrawRate !== undefined && withdrawRate >= 3.5) {
            qualTitle = 'Giảng dạy tốt · lưu ý tỷ lệ rút môn'; qualTone = 'amber'; qualTag = 'Rút môn cao';
            qualReason = `Điểm đánh giá đạt <b>${fmt(signal.rating, 2)}/5</b> và qua môn <b>${fmt(passRate, 1)}%</b>, nhưng tỷ lệ rút học phần ở mức <b>${fmt(withdrawRate, 1)}%</b>.`;
        }
        const critNote = ctx.bestCrit && ctx.worstCrit
            ? ` Trong 5 tiêu chí khảo sát SV: điểm cao nhất là <b>${esc(ctx.bestCrit.code)} · ${esc(ctx.bestCrit.short)} (${fmt(ctx.bestCrit.val, 2)}/5)</b>, điểm thấp nhất là <b>${esc(ctx.worstCrit.code)} · ${esc(ctx.worstCrit.short)} (${fmt(ctx.worstCrit.val, 2)}/5)</b>.`
            : '';
        const badgeTone = t => t === 'green' ? 'green' : t === 'amber' ? 'amber' : t === 'red' ? '' : 'gray';
        return `<section class="card decision-v2">` +
            `<div class="decision-head"><span class="eyebrow" style="margin:0">ĐÁNH GIÁ TỔNG HỢP &amp; ĐỀ XUẤT HÀNH ĐỘNG</span><span class="period-pill">${esc(periodLabel)}</span></div>` +
            `<div class="decision-cols">` +
                `<div class="decision-box">` +
                    `<div class="decision-top"><span class="decision-kicker">1 · Quy mô &amp; chỉ tiêu mở lớp</span><span class="badge ${badgeTone(sizeTone)}">${esc(sizeTag)}</span></div>` +
                    `<div class="decision-verdict tone-${sizeTone}">${esc(sizeTitle)}</div>` +
                    `<p class="decision-why">${sizeReason}</p>` +
                `</div>` +
                `<div class="decision-box">` +
                    `<div class="decision-top"><span class="decision-kicker">2 · Chất lượng giảng dạy &amp; kết quả học tập</span><span class="badge ${badgeTone(qualTone)}">${esc(qualTag)}</span></div>` +
                    `<div class="decision-verdict tone-${qualTone}">${esc(qualTitle)}</div>` +
                    `<p class="decision-why">${qualReason}${critNote}</p>` +
                `</div>` +
            `</div>` +
            `<details class="decision-criteria"><summary>Xem tiêu chí đánh giá tự động</summary><p><b>Quy mô lớp:</b> mở thêm khi tỷ lệ đăng ký lớp ≥ ${R.fullUtilization}% và nhu cầu không giảm; giảm/gộp lớp khi đăng ký giảm ≥ ${Math.abs(R.declinePct)}% so năm trước hoặc tỷ lệ đăng ký &lt; ${R.lowUtilization}%; điều phối sĩ số khi có lớp vượt 100% chỉ tiêu. <b>Chất lượng &amp; học tập:</b> cảnh báo giảng dạy khi thấp hơn TB đơn vị ≥ ${fmt(Math.abs(R.ratingGap), 1)} điểm; lưu ý hỗ trợ học tập khi tỷ lệ qua môn &lt; 85% hoặc rút môn ≥ 3,5%.</p></details>` +
        `</section>`;
    }
    const CHAPTER2_CHANGES = [
        ['Fig. 2.1 · Số SV mỗi lớp (cột + đường TB)', 'Chỉ cho biết lớp đông hay vắng, không cho biết lớp đã đầy phòng chưa; khi một kỳ có nhiều lớp, các cột chen chúc khó đọc.', 'Danh sách thanh đo (meter) từng lớp: sĩ số / sức chứa, vạch 90% và 100%, màu kèm chữ "Gần đầy", "Vượt sức chứa". Kỳ có 1 hay 6 lớp đều đọc như nhau.'],
        ['Fig. 2.2–2.3 · Đăng ký và số lớp theo năm (2 biểu đồ cột)', 'Gộp theo năm làm mất sụt giảm giữa các kỳ; tách hai biểu đồ nên không thấy số SV của từng lớp; không có % tăng/giảm và mốc so sánh.', 'Một biểu đồ cột theo học kỳ, mỗi cột chia đoạn theo từng lớp (thấy cả tổng SV, số lớp và sĩ số mỗi lớp), nhãn ▲▼ %, đường TB một môn của khoa.'],
        ['Fig. 2.4 · Điểm tổng thể từng lớp (cột từ 0, đích 5,0)', 'Cột bắt đầu từ 0 trên thang 1–5 làm chênh lệch gần như không thấy; không có benchmark; trung bình gộp để lớp đông che lớp vắng.', 'Chấm từng lớp (to theo số phiếu) quanh đường trung bình môn, kèm đường khoa và toàn trường; chấm rỗng khi phản hồi < 50%; cảnh báo khi các lớp chênh ≥ 0,5 điểm.'],
        ['Fig. 2.5 · Dot plot từng câu', 'Benchmark khoa/trường gồm cả chính môn đang xét; hai sắc xám chỉ được giải thích trong lời văn; không có số phiếu.', 'Benchmark loại trừ môn đang xét, legend trên biểu đồ, cột chênh lệch tô màu theo ngưỡng ±0,3, cột số phiếu, nhãn câu hỏi xuống dòng.'],
        ['Cách lấy trung bình (cả sách lẫn bản cũ)', 'Trung bình gộp theo phiếu: kỳ hoặc lớp đông phiếu chi phối điểm, môn nhiều lớp chi phối benchmark.', 'Bộ lọc "Cách tính điểm": theo phiếu hoặc mỗi lớp như nhau (áp cho KPI, biểu đồ và benchmark); cờ cảnh báo khi hai cách chênh ≥ 0,1.'],
        ['Màu xanh đánh dấu kỳ gần nhất', 'Ý nghĩa màu nằm trong tiêu đề, người xem dễ bỏ sót.', 'Mọi biểu đồ có legend riêng; màu cảnh báo luôn đi kèm ký hiệu hoặc chữ.'],
        ['Course load giảng viên (trang 40)', 'Sách nêu nhu cầu theo dõi course load nhưng không có biểu đồ so sánh giữa các giảng viên trong khoa.', 'Biểu đồ cột ngang xếp chồng theo từng giảng viên; đoạn xanh biểu thị lớp thuộc học phần được chọn, kèm số SV và số học phần.'],
        ['(Bổ sung) Kết quả học tập và quyết định mở lớp', 'Chapter 2 không có phân phối điểm hay phần tổng hợp cho câu hỏi mở thêm/giảm lớp.', 'Thanh 100% A–F theo từng kỳ so với khoa; thẻ gợi ý với quy tắc công khai.']
    ];
    function courseSelect(key, label, options, allLabel = null) {
        return `<div class="filter"><label for="course-${key}">${label}</label><select data-course-filter="${key}" id="course-${key}">${allLabel ? `<option value="all">${allLabel}</option>` : ''}${options.map(([id, text]) => `<option value="${esc(id)}"${String(state.course[key]) === String(id) ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></div>`;
    }
    function course() {
        const s = D.demo.sections, f = state.course, weight = f.weight === 'section' ? 'section' : 'response';
        const pairs = (rows, id, label) => [...new Map(rows.map(r => [r[id], typeof label === 'function' ? label(r) : r[label]])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'vi'));
        const faculties = pairs(s, 'faculty_id', 'faculty_name');
        if (!faculties.some(([id]) => id === f.faculty_id)) f.faculty_id = faculties[0][0];
        const facultyRows = s.filter(r => r.faculty_id === f.faculty_id);
        const courses = pairs(facultyRows, 'course_id', r => r.course_code + ' · ' + r.course_name);
        if (!courses.some(([id]) => id === f.course_id)) f.course_id = courses[0][0];
        const courseRows = facultyRows.filter(r => r.course_id === f.course_id), info = courseRows[0];
        const instructors = pairs(courseRows, 'instructor_id', 'instructor_name');
        if (f.instructor_id !== 'all' && !instructors.some(([id]) => id === f.instructor_id)) f.instructor_id = 'all';
        const allCourseSemesters = [...new Map(courseRows.map(r => [r.semester_id, r])).values()].sort((a, b) => a.semester_order - b.semester_order);
        const scoped = courseRows;
        const semesters = [...new Map(scoped.map(r => [r.semester_id, r])).values()].sort((a, b) => a.semester_order - b.semester_order);
        if (f.period !== 'recent' && !semesters.some(r => r.semester_id === f.period)) f.period = semesters[semesters.length - 1].semester_id;
        const periodRows = f.period === 'recent' ? semesters.slice(-2) : semesters.filter(r => r.semester_id === f.period);
        const periodIds = periodRows.map(r => r.semester_id), periodLabel = periodRows.map(r => r.semester_label).join(' + ');
        const globalPeriodRows = f.period === 'recent' ? allCourseSemesters.slice(-2) : allCourseSemesters.filter(r => r.semester_id === f.period);
        const globalPeriodIds = globalPeriodRows.length ? globalPeriodRows.map(r => r.semester_id) : periodIds;
        const globalPeriodLabel = globalPeriodRows.length ? globalPeriodRows.map(r => r.semester_label).join(' + ') : periodLabel;
        const comparison = scoped.filter(r => periodIds.includes(r.semester_id));
        const trend = A.courseTrend(s, D.demo.survey, {course_id: f.course_id, instructor_id: 'all'}, {weight});
        const highlight = trend.map((r, i) => periodIds.includes(r.semester_id) ? i : -1).filter(i => i >= 0);
        const questions = A.surveyComparison(D.demo.survey, comparison, {excludeCourseIds: [f.course_id], weight});
        const overall = questions.find(q => q.question_id === 'OVERALL') || {};
        const signal = A.expansionSignal(trend, comparison, overall.faculty ?? null, weight);
        const kpiSignal = signal;
        const grades = A.gradeComparison(D.demo.grades, comparison.map(r => r.section_id), f.faculty_id, periodIds, f.course_id);
        const summary = A.summarize(comparison), gap = overall.target !== undefined ? overall.target - overall.faculty : null;
        const periodTrend = trend.filter(r => periodIds.includes(r.semester_id));
        currentExport = trend.map(({sections, ...r}) => ({data_classification: 'SYNTHETIC_DEMO_NOT_HUST', course_code: info.course_code, ...r}));
        currentExportName = 'course_metrics_' + info.course_code;
        const sectionTable = trend.flatMap(r => r.sections.map((sec, idx) => ({sem: r.semester_label, class_no: 'Lớp ' + (idx + 1), ...sec})));
        const unitShort = shortSchool(f.faculty_id, info.faculty_name);
        const boxes = A.facultyRatingBoxes(s, f.faculty_id, f.course_id);
        const outcomeTrend = A.courseOutcomeTrend(s, {course_id: f.course_id, instructor_id: 'all'});
        const totalCompleted = grades.reduce((t, r) => t + r.course_count, 0);
        const targetScopeLabel = info.course_code;
        const taughtTrend = trend.filter(r => r.classes > 0);
        const firstTaught = taughtTrend[0], lastTaught = taughtTrend[taughtTrend.length - 1];
        const spanPct = firstTaught && lastTaught && firstTaught !== lastTaught && firstTaught.enrollments > 0 ? (lastTaught.enrollments - firstTaught.enrollments) / firstTaught.enrollments * 100 : null;
        const spanLine = spanPct !== null ? `6 kỳ: ${fmt(firstTaught.enrollments)} → ${fmt(lastTaught.enrollments)} lượt/kỳ (${spanPct >= 0 ? '▲ ' : '▼ '}${fmt(Math.abs(spanPct), 0)}%)` : `${summary.classes} lớp trong kỳ đối chiếu`;
        const dfCourse = (grades.find(r => r.grade === 'D')?.course_share || 0) + (grades.find(r => r.grade === 'F')?.course_share || 0);
        const dfPeer = (grades.find(r => r.grade === 'D')?.peer_share || 0) + (grades.find(r => r.grade === 'F')?.peer_share || 0);
        const ratingGapText = gap === null ? '' : gap <= A.SIGNAL_RULES.ratingGap ? `Thấp hơn ${unitShort} ${fmt(Math.abs(gap), 2)} điểm` : gap >= -A.SIGNAL_RULES.ratingGap ? `Cao hơn ${unitShort} ${fmt(gap, 2)} điểm` : `Ngang mức ${unitShort} (${signed(gap, 2)})`;
        const ratingBadge = gap === null ? '' : gap <= A.SIGNAL_RULES.ratingGap ? pill(`Thấp hơn đơn vị (${signed(gap, 2)})`) : gap >= -A.SIGNAL_RULES.ratingGap ? pill(`Cao hơn đơn vị (${signed(gap, 2)})`, 'green') : pill(`Đạt mức đơn vị (${signed(gap, 2)})`, 'green');
        const yoyVal = kpiSignal ? kpiSignal.yoy_pct : null;
        const capBadge = summary.overSections > 0 ? pill(`${summary.overSections}/${summary.classes} lớp vượt chỉ tiêu`) : summary.capacity >= A.SIGNAL_RULES.fullUtilization ? pill(`Gần đủ chỉ tiêu (≥ ${A.SIGNAL_RULES.fullUtilization}%)`, 'amber') : summary.capacity < A.SIGNAL_RULES.lowUtilization ? pill(`Còn trống nhiều (< ${A.SIGNAL_RULES.lowUtilization}%)`, 'amber') : yoyVal !== null && yoyVal <= A.SIGNAL_RULES.declinePct ? pill(`▼ ${fmt(Math.abs(yoyVal), 1)}% so ${kpiSignal.prior_year}`) : pill('Cân đối chỉ tiêu', 'green');
        const passVal = summary.passRate;
        const failVal = passVal === null ? null : 100 - passVal;
        const failCount = Math.max(0, summary.completed - summary.passed);
        const failColor = failVal === null ? C.muted : failVal > 15 ? C.alert : failVal > 12 ? '#d97706' : C.good;
        const failBadge = failVal === null ? '' : failVal > 15 ? pill(`Trượt cao · TK ${fmt(summary.avgFinalGrade, 2)}/10`) : pill(`Điểm TK TB: ${fmt(summary.avgFinalGrade, 2)} / 10`, failVal <= 12 ? 'green' : 'amber');
        const wdVal = summary.withdrawRate;
        const wdColor = wdVal === null ? C.muted : wdVal >= 3.5 ? C.alert : wdVal >= 2.5 ? '#d97706' : C.blue;
        const wdBadge = wdVal === null ? '' : wdVal >= 3.5 ? pill('Tỷ lệ hủy cao (≥ 3,5%)') : wdVal >= 2.5 ? pill('Cần theo dõi (2,5–3,5%)', 'amber') : pill('Mức hủy thấp (< 2,5%)', 'green');
        const qItems = questions
            .filter(q => q.question_id !== 'OVERALL' && q.target !== null && q.target !== undefined && SURVEY_CRITERIA[q.question_id])
            .map(q => ({...SURVEY_CRITERIA[q.question_id], val: q.target}))
            .sort((a, b) => b.val - a.val);
        const bestCrit = qItems[0] || null, worstCrit = qItems[qItems.length - 1] || null;
        return hero('02 · CHẨN ĐOÁN SÂU TỪNG HỌC PHẦN', esc(info.course_code) + ' · ' + esc(info.course_name) + '<br><span class="hero-sub">' + esc(info.faculty_name) + ' · Bóc tách phổ điểm, từng lớp lẻ, nguyên nhân Pareto &amp; xu hướng 6 học kỳ</span>', 'Đi sâu vào cấu trúc bên trong của riêng học phần đang chọn — những thông tin chi tiết cấp lớp và nguyên nhân gốc rễ mà bảng tổng quan Bước 01 không thể hiển thị.', 'Dữ liệu mô phỏng · seed 42', '2022–2025 · 6 học kỳ') +
            `<div class="filters filters-course-deep"><a class="button button-light" href="#portfolio">← 01 · Toàn cảnh 20 môn</a>${courseSelect('faculty_id', 'ĐƠN VỊ (TRƯỜNG)', faculties)}${courseSelect('course_id', 'HỌC PHẦN', courses)}${courseSelect('period', 'HỌC KỲ', [['recent', '2 kỳ gần nhất'], ...semesters.slice().reverse().map(r => [r.semester_id, r.semester_label])])}<button class="button button-light" id="reset-course">Đặt lại</button></div>` +
            `<div class="kpi-grid">` +
            statTile('SV đánh giá (thang 5)', fmt(overall.target, 1), '/ 5', ratingBadge, `TB ${esc(unitShort)}: <b>${fmt(overall.faculty, 2)}</b> · Toàn ĐH: <b>${fmt(overall.institution, 2)}</b>`, sparkline(trend.map(r => r.rating), highlight, 2), gap !== null && gap <= A.SIGNAL_RULES.ratingGap ? 'red' : '') +
            statTile('Tỷ lệ đăng ký lớp', fmt(summary.capacity, 1), '%', capBadge, `<b>${fmt(summary.enrollments)} / ${fmt(summary.totalCapacity)}</b> chỉ tiêu (${summary.classes} lớp) · ${spanLine}`, sparkline(trend.map(r => r.classes ? r.utilization : null), highlight, 0), summary.overSections > 0 || (yoyVal !== null && yoyVal <= A.SIGNAL_RULES.declinePct) ? 'red' : '') +
            statTile('Tỷ lệ trượt môn (điểm F)', fmt(failVal, 1), '%', failBadge, `<b>${fmt(failCount)} / ${fmt(summary.completed)} SV</b> trượt · Qua môn: <b>${fmt(passVal, 1)}%</b>`, donutRing(failVal, {size: 56, stroke: 6, color: failColor, centerText: fmt(failVal, 0) + '%', label: 'Tỷ lệ trượt môn điểm F'}), failVal !== null && failVal > 15 ? 'red' : '') +
            statTile('Tỷ lệ hủy học phần', fmt(wdVal, 1), '%', wdBadge, `<b>${fmt(summary.withdrawn)} lượt</b> hủy / <b>${fmt(summary.enrollments + summary.withdrawn)}</b> lượt đăng ký`, donutRing(Math.min(100, (wdVal || 0) * 10), {size: 56, stroke: 6, color: wdColor, centerText: fmt(wdVal, 1) + '%', label: 'Tỷ lệ hủy học phần'}), wdVal !== null && wdVal >= 3.5 ? 'red' : '') +
            `</div>` +
            `<div class="section-title"><div><h2>1 · Cấu trúc điểm số &amp; sĩ số từng lớp lẻ (${esc(periodLabel)})</h2><p>Bóc tách hình dáng phổ điểm chữ A–F và kiểm tra cụ thể từng lớp học phần xem có lớp nào bị quá tải cục bộ hay không.</p></div></div>` +
            `<div class="grid equal">` +
            card('Phân phối điểm chữ A–F & đường xu hướng', `${esc(info.course_code)}: điểm F ${fmt(failVal, 1)}% · nhóm D & F ${fmt(dfCourse, 1)}% (TB ${esc(unitShort)}: ${fmt(dfPeer, 1)}%)`, gradeDistributionChart(grades, totalCompleted, summary.completion, info.course_code, unitShort)) +
            card('Tỷ lệ đăng ký từng lớp so với chỉ tiêu', `${esc(periodLabel)} · tổng đăng ký ${fmt(summary.enrollments)}/${fmt(summary.totalCapacity)} chỉ tiêu (${fmt(summary.capacity, 1)}%)`, capacityPairedBarChart(periodTrend)) +
            `</div>` +
            `<div class="section-title"><div><h2>2 · Chẩn đoán nguyên nhân trượt môn &amp; hủy học phần (Pareto 80/20)</h2><p>Xác định nhóm nguyên nhân gốc rễ chiếm ~80% số trường hợp trượt điểm F hoặc hủy học phần của ${esc(info.course_code)} để ưu tiên xử lý trước.</p></div></div>` +
            card('Biểu đồ Pareto · Nguyên nhân sinh viên trượt & hủy học phần', `${esc(info.course_code)} · ${fmt(failCount + summary.withdrawn)} trường hợp (${fmt(failCount)} trượt điểm F, ${fmt(summary.withdrawn)} hủy học phần · dữ liệu mô phỏng)`, difficultyParetoChart(f.course_id, f.faculty_id, info.course_code, failCount + summary.withdrawn)) +
            `<div class="section-title"><div><h2>3 · Diễn biến lịch sử qua 6 học kỳ (2022–2025)</h2><p>Theo dõi xu hướng dài hạn của 4 chỉ số cốt lõi để biết tình trạng hiện tại là nhất thời hay kéo dài nhiều năm.</p></div></div>` +
            `<div class="grid equal">` +
            card('Xu hướng điểm đánh giá & Boxplot phân bố đơn vị', `Vị trí ${esc(info.course_code)} trong phân bố các học phần khác thuộc ${esc(unitShort)} qua 6 kỳ`, ratingBoxplotLineChart(trend, boxes, weight, highlight, targetScopeLabel, unitShort)) +
            card('Xu hướng lượt đăng ký & số lớp mở qua 6 kỳ', `So sánh ${esc(info.course_code)} với trung bình 1 học phần thuộc ${esc(unitShort)}`, enrollmentChart(trend)) +
            `</div>` +
            `<div class="grid equal">` +
            card('Xu hướng tỷ lệ trượt môn (điểm F) qua 6 kỳ', `${esc(info.course_code)}: kỳ đối chiếu ${fmt(failVal, 1)}% trượt (qua môn ${fmt(passVal, 1)}%)`, singleRateTrendChart(outcomeTrend, {kind: 'fail', color: C.alert, areaFill: 'rgba(179,38,30,0.08)', highlight, targetLabel: targetScopeLabel, unitShort})) +
            card('Xu hướng tỷ lệ hủy học phần qua 6 kỳ', `${esc(info.course_code)}: kỳ đối chiếu ${fmt(wdVal, 1)}% hủy học phần`, singleRateTrendChart(outcomeTrend, {kind: 'withdraw', color: '#c2410c', areaFill: 'rgba(194,65,12,0.09)', highlight, targetLabel: targetScopeLabel, unitShort})) +
            `</div>` +
            `<div class="section-title"><div><h2>4 · Đánh giá tổng hợp &amp; đề xuất hành động</h2><p>Kết luận đối chiếu tự động từ quy mô lớp, phổ điểm A–F, 5 tiêu chí khảo sát sinh viên (TC1–TC5) và xu hướng 6 học kỳ của ${esc(info.course_code)}.</p></div></div>` +
            decisionPanel(signal, periodLabel, {unitShort, overSections: summary.overSections, passRate: summary.passRate, avgFinalGrade: summary.avgFinalGrade, withdrawRate: summary.withdrawRate, dfCourse, bestCrit, worstCrit}) +
            tableDetails(trend, [{label: 'Học kỳ', render: r => esc(r.semester_label)}, {label: 'Lớp', number: true, render: r => r.classes}, {label: 'Lượt đăng ký', number: true, render: r => fmt(r.enrollments)}, {label: '% so kỳ trước', number: true, render: r => r.pct_change_vs_previous === null ? '—' : signed(r.pct_change_vs_previous, 1)}, {label: 'Tỷ lệ ĐK lớp', number: true, render: r => fmt(r.utilization, 1) + '%'}, {label: 'Điểm ĐG (/5)', number: true, render: r => fmt(r.rating_pooled, 2)}, {label: 'TB đơn vị', number: true, render: r => fmt(r.faculty_peer_rating, 2)}, {label: 'TB toàn ĐH', number: true, render: r => fmt(r.institution_peer_rating, 2)}], 'Xem bảng số liệu chi tiết theo học kỳ').replace('<details>', '<details class="compact-table">') +
            tableDetails(sectionTable, [{label: 'Học kỳ', render: r => esc(r.sem)}, {label: 'Mã lớp', render: r => esc(r.section_id)}, {label: 'Ký hiệu', render: r => esc(r.class_no)}, {label: 'SV / chỉ tiêu', number: true, render: r => fmt(r.enrollments) + ' / ' + fmt(r.capacity)}, {label: 'Tỷ lệ ĐK lớp', number: true, render: r => fmt(r.utilization, 1) + '%'}, {label: 'Điểm lớp (/5)', number: true, render: r => fmt(r.rating, 2)}], 'Xem bảng chi tiết từng lớp học phần').replace('<details>', '<details class="compact-table">') +
            `<details class="compact-table changes-details"><summary>Đối chiếu thiết kế với bản gốc Chapter 2 (The Big Book of Dashboards)</summary><div class="changes-table">${table(CHAPTER2_CHANGES.map(([a, b, c]) => ({a, b, c})), [{key: 'a', label: 'Trong sách'}, {key: 'b', label: 'Hạn chế khi đọc'}, {key: 'c', label: 'Cải tiến trên dashboard'}])}</div></details>` +
            pageBridge('portfolio', 'sources');
    }
    const coverage = [
        ['Quy mô, học phần & số lớp', 'Có số tổng hợp', '41.581 sinh viên bậc đại học năm 2024–2025; 124 học phần và 809 lớp blended năm 2025. Chưa có danh sách lớp.'],
        ['Chất lượng & ngưỡng', 'Có 9 chỉ tiêu', 'So sánh được với ngưỡng báo cáo. Chưa có benchmark trung bình khoa theo từng câu khảo sát.'],
        ['Đánh giá môn–giảng viên', 'Chưa có', 'Cần mã lớp, mã môn, giảng viên, học kỳ và điểm từng câu hoặc tổng điểm/số phiếu.'],
        ['Tỷ lệ phản hồi từng lớp', 'Chưa có', 'Cần số người đủ điều kiện và số phiếu hợp lệ cùng phạm vi. 34% SCLS thuộc một khảo sát khác.'],
        ['Điểm & hoàn thành môn', 'Chưa có', 'Tốt nghiệp chương trình không thay thế hoàn thành môn hoặc phân phối điểm A–F.'],
        ['Tỷ lệ đăng ký lớp', 'Chưa có', 'Cần chỉ tiêu mở lớp theo từng lớp học phần, ghép đúng mã lớp và học kỳ.']
    ];
    function sourceStatus(status) {
        if (status.includes('collected')) return status.includes('not_collected') ? 'Mới xác minh nguồn' : 'Đã thu thập bảng';
        if (status.includes('gated') || status.includes('internal')) return 'Cần tài khoản / quyền';
        if (status.includes('502') || status.includes('403') || status.includes('failed') || status.includes('too_large')) return 'Chưa đọc được đầy đủ';
        return 'Mới xác minh nguồn';
    }
    function sources() {
        const query = state.sourceSearch.toLocaleLowerCase('vi');
        const rows = D.sources.filter(r => [r.title, r.institution, r.source_id].join(' ').toLocaleLowerCase('vi').includes(query));
        currentExport = rows; currentExportName = 'public_source_catalog';
        return hero('TÀI LIỆU · NGUỒN & ĐỘ PHỦ DỮ LIỆU', 'Truy xuất nguồn & bộ bàn giao<br><span class="hero-sub">Độ phủ dữ liệu thực HUST, danh mục nguồn và tài liệu tải về</span>', 'Kiểm tra rõ phần dữ liệu công khai đã thu thập, phần dữ liệu cấp học phần cần xin bổ sung và tải bộ slide, báo cáo, Excel, SQLite.', 'Hồ sơ nguồn', D.meta.public_source_count + ' nguồn được ghi nhận') +
        `<div class="coverage-grid">${coverage.map(([title, status, description]) => `<article class="coverage-item">${pill(status, status === 'Chưa có' ? 'amber' : 'green')}<h3 style="margin-top:12px">${title}</h3><p>${description}</p></article>`).join('')}</div>` +
        `<div class="section-title"><div><h2>Danh mục nguồn</h2><p>Trạng thái thu thập và giới hạn phạm vi của từng nguồn công bố.</p></div><span class="source-count">${rows.length} / ${D.sources.length} nguồn</span></div><div class="filters filters-inline"><div class="filter"><label for="source-search">TÌM THEO NGUỒN, TIÊU ĐỀ HOẶC MÃ NGUỒN</label><input id="source-search" value="${esc(state.sourceSearch)}" placeholder="Ví dụ: HUST, báo cáo 2023, blended learning…" type="search"></div></div>` +
        card('Danh sách nguồn đối chiếu', 'Nhấn vào tiêu đề để mở liên kết công bố gốc', '<div class="compact-table">' + table(rows, [{label: 'Nguồn', render: r => `<a href="${urlSafe(r.source_url)}" target="_blank" rel="noopener">${esc(r.title)} ↗</a><div class="muted">${esc(r.institution)}</div>`}, {label: 'Trạng thái', render: r => `<span class="chip ${sourceStatus(r.status) === 'Đã thu thập bảng' ? 'ok' : 'missing'}">${sourceStatus(r.status)}</span>`}, {key: 'notes', label: 'Phạm vi / giới hạn'}]) + '</div>') +
        `<div class="section-title"><h2>Tải bộ bàn giao đồ án</h2></div><div class="download-list"><a class="button" href="downloads/Slide_Course_Metrics_Dashboard_IT5425.pptx" download>↓ Slide báo cáo (.pptx)</a><a class="button" href="downloads/Bao_cao_Course_Metrics_Dashboard_IT5425.docx" download>↓ Báo cáo đồ án (.docx)</a><a class="button button-light" href="downloads/hust_public_data.xlsx" download>↓ Dữ liệu thực · Excel</a><a class="button button-light" href="downloads/hust_public_data.sqlite" download>↓ SQLite</a><a class="button button-light" href="downloads/hust_data_request_templates.zip" download>↓ Mẫu xin dữ liệu HUST</a></div>` +
        pageBridge('course', '');
    }
    let chartObserver = null;
    function observeCharts() {
        if (chartObserver) {chartObserver.disconnect(); chartObserver = null;}
        if (typeof IntersectionObserver !== 'function' || typeof requestAnimationFrame !== 'function') return;
        const nodes = [...document.querySelectorAll('#main .card, #main .kpi')];
        if (!nodes.length) return;
        nodes.forEach(el => {el.classList.add('anim-ready'); el.classList.remove('in-view');});
        chartObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in-view');
                    chartObserver.unobserve(entry.target);
                }
            });
        }, {threshold: 0.08, rootMargin: '0px 0px -20px 0px'});
        requestAnimationFrame(() => {
            nodes.forEach(el => {
                const rect = el.getBoundingClientRect();
                if (rect.top < window.innerHeight - 10 && rect.bottom > 0) el.classList.add('in-view');
                else chartObserver.observe(el);
            });
        });
    }
    function render() {
        const focusId = document.activeElement?.id;
        document.getElementById('navigation').innerHTML = routes.map(([id, icon, label], i) => `${i === 2 ? '<div class="nav-divider"></div><p class="nav-label">TÀI LIỆU &amp; NGUỒN</p>' : ''}<a href="#${id}" class="${state.view === id ? 'active' : ''}"${state.view === id ? ' aria-current="page"' : ''}><span class="${/^\d+$/.test(icon) ? 'nav-step' : 'nav-icon'}" aria-hidden="true">${icon}</span>${label}</a>`).join('');
        document.getElementById('breadcrumb').textContent = routes.find(r => r[0] === state.view)?.[2] || 'Toàn cảnh học phần';
        document.getElementById('updated-at').textContent = '12.2026';
        main.innerHTML = ({portfolio, course, overview, standards, graduates, reference, sources}[state.view] || portfolio)();
        const tipNode = document.getElementById('chart-tooltip');
        if (tipNode && tipNode.classList) {tipNode.classList.remove('visible'); tipNode.setAttribute('aria-hidden', 'true');}
        bindControls();
        observeCharts();
        if (focusId) document.getElementById(focusId)?.focus({preventScroll: true});
        document.body.dataset.view = state.view;
        window.HUST_APP = {state, exportRows: currentExport, render, data: D};
    }
    function bindControls() {
        document.querySelectorAll('[data-source]').forEach(el => el.addEventListener('click', () => showSources(el.dataset.source)));
        const bind = (id, callback) => document.getElementById(id)?.addEventListener('change', callback);
        bind('standard-group', event => {state.standardGroup = event.target.value; render();});
        bind('graduate-group', event => {state.graduateGroup = event.target.value; render();});
        bind('reference-unit', event => {state.referenceUnit = event.target.value; render();});
        bind('reference-domain', event => {state.referenceDomain = event.target.value; render();});
        document.querySelectorAll('[data-reference]').forEach(el => el.addEventListener('click', () => {state.reference = el.dataset.reference; render();}));
        document.querySelectorAll('[data-course-filter]').forEach(el => el.addEventListener('change', () => {
            state.course[el.dataset.courseFilter] = el.value;
            if (el.dataset.courseFilter === 'faculty_id') {state.course.course_id = ''; state.course.instructor_id = 'all';}
            if (el.dataset.courseFilter === 'course_id') state.course.instructor_id = 'all';
            render();
        }));
        bind('pf-faculty', event => {state.portfolio.faculty_id = event.target.value; render();});
        bind('pf-period', event => {state.portfolio.period = event.target.value; state.course.period = event.target.value; render();});
        document.getElementById('reset-portfolio')?.addEventListener('click', () => {state.portfolio = {...PORTFOLIO_DEFAULT}; state.portfolioTab = 'top10'; state.portfolioMetric = 'rating'; render();});
        document.querySelectorAll('[data-portfolio-tab]').forEach(el => el.addEventListener('click', () => {
            state.portfolioTab = el.dataset.portfolioTab;
            render();
        }));
        document.querySelectorAll('[data-portfolio-metric]').forEach(el => el.addEventListener('click', () => {
            state.portfolioMetric = el.dataset.portfolioMetric;
            render();
        }));
        document.querySelectorAll('[data-pick-course]').forEach(el => el.addEventListener('click', () => {
            state.course = {...state.course, faculty_id: el.dataset.pickFaculty, course_id: el.dataset.pickCourse, instructor_id: 'all', period: state.view === 'portfolio' ? state.portfolio.period : state.course.period};
            if (state.view !== 'course') {
                state.view = 'course';
                if (typeof location !== 'undefined') location.hash = 'course';
                if (typeof window.scrollTo === 'function') window.scrollTo({top: 0, behavior: 'smooth'});
                return;
            }
            render();
        }));
        document.getElementById('reset-course')?.addEventListener('click', () => {state.course = {...COURSE_DEFAULT}; render();});
        document.getElementById('source-search')?.addEventListener('input', event => {const position = event.target.selectionStart; state.sourceSearch = event.target.value; render(); const input = document.getElementById('source-search'); input.focus(); input.setSelectionRange(position, position);});
    }
    /* Instant floating tooltip for all SVG charts & titled controls (browser only). */
    const tipEl = document.getElementById('chart-tooltip');
    if (tipEl && typeof main.addEventListener === 'function' && typeof Element !== 'undefined') {
        const findTip = target => {
            let cur = target;
            while (cur && cur !== main) {
                if (cur.dataset && cur.dataset.tip) return cur.dataset.tip;
                const titleChild = cur.querySelector && cur.matches && cur.matches('g,circle,rect,line,span') ? Array.from(cur.children || []).find(c => c.tagName && c.tagName.toLowerCase() === 'title') : null;
                if (titleChild && titleChild.textContent) {
                    const text = titleChild.textContent.trim();
                    cur.dataset.tip = text;
                    titleChild.remove();
                    return text;
                }
                if (cur.getAttribute && cur.getAttribute('title') && !cur.matches('a,button')) {
                    const text = cur.getAttribute('title').trim();
                    cur.dataset.tip = text;
                    cur.removeAttribute('title');
                    return text;
                }
                cur = cur.parentElement;
            }
            return '';
        };
        const moveTip = ev => {
            const pad = 14, w = tipEl.offsetWidth || 240, h = tipEl.offsetHeight || 48;
            const left = Math.min(window.innerWidth - w - pad, ev.clientX + pad);
            const top = ev.clientY - h - pad > 8 ? ev.clientY - h - pad : ev.clientY + pad;
            tipEl.style.left = Math.max(8, left) + 'px';
            tipEl.style.top = Math.max(8, top) + 'px';
        };
        main.addEventListener('pointermove', ev => {
            const text = findTip(ev.target);
            if (text) {
                if (tipEl.textContent !== text) tipEl.textContent = text;
                tipEl.classList.add('visible');
                tipEl.setAttribute('aria-hidden', 'false');
                moveTip(ev);
            } else {
                tipEl.classList.remove('visible');
                tipEl.setAttribute('aria-hidden', 'true');
            }
        });
        main.addEventListener('pointerleave', () => {tipEl.classList.remove('visible'); tipEl.setAttribute('aria-hidden', 'true');});
        window.addEventListener('scroll', () => {tipEl.classList.remove('visible'); tipEl.setAttribute('aria-hidden', 'true');}, {passive: true});
    }
    function showSources(id) {
        let ids = ['hust_annual_report_2023_standard5', 'HUST_2025_SUPERVISION', 'HUST_2025_STAFF_CONFERENCE'];
        let introduction = 'Dữ liệu HUST ở mức tổng hợp. Ngưỡng chuẩn công bố khác với trung bình khoa hoặc trường.';
        if (!id && state.view === 'reference') {
            ids = [state.reference === 'haui' ? 'haui_satisfaction_2023' : 'uit_teaching_2017_2018_s1'];
            introduction = 'Nguồn tham chiếu độc lập của ' + (state.reference === 'haui' ? 'HaUI' : 'UIT') + ', không phải dữ liệu HUST.';
        } else if (!id && state.view === 'graduates') {
            ids = ['hust_graduate_survey_2017', 'hust_political_studies_2023_2024', 'hust_scls_dialogue_2024'];
        } else if (!id && (state.view === 'course' || state.view === 'portfolio')) {
            ids = [];
            introduction = 'SYNTHETIC DEMO · danh mục học phần HUST trên bộ dữ liệu mô phỏng tái lập (seed 42), phục vụ kiểm chứng mô hình phân tích.';
        }
        const rows = id ? D.sources.filter(r => r.source_id === id) : D.sources.filter(r => ids.includes(r.source_id));
        document.getElementById('source-content').innerHTML = `<p>${esc(introduction)}</p><ul>${rows.map(r => `<li><a href="${urlSafe(r.source_url)}" target="_blank" rel="noopener">${esc(r.title)} ↗</a><br>${esc(r.notes || 'Xem phạm vi và kỳ báo cáo ngay trên biểu đồ.')}</li>`).join('')}</ul><p>Với nguồn công khai: chưa tải PDF gốc hoặc đối chiếu hình ảnh. Với dữ liệu mô phỏng: các kết quả chỉ kiểm chứng phương pháp.</p><a href="#sources" id="all-sources-link">Xem toàn bộ nguồn và phần còn thiếu →</a>`;
        document.getElementById('all-sources-link')?.addEventListener('click', () => document.getElementById('source-dialog').close());
        document.getElementById('source-dialog').showModal();
    }
    function downloadRows(rows, name) {
        if (!rows.length) {toast('Không có dữ liệu để xuất trong phạm vi này.'); return;}
        const classification = (state.view === 'course' || state.view === 'portfolio') ? 'SYNTHETIC_DEMO_NOT_HUST' : 'PUBLIC_REAL_SOURCE_RECORDS';
        const output = rows.map(r => ({data_classification: classification, ...r}));
        const columns = [...new Set(output.flatMap(Object.keys))];
        const cell = v => '"' + String(v ?? '').replaceAll('"', '""') + '"';
        const content = '\ufeff' + [columns.map(cell).join(','), ...output.map(r => columns.map(c => cell(r[c])).join(','))].join('\r\n');
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], {type: 'text/csv;charset=utf-8'})); a.download = name + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('Đã xuất ' + rows.length + ' dòng CSV theo bộ lọc hiện tại.');
    }
    function toast(message) {const el = document.getElementById('toast'); el.textContent = message; el.classList.add('visible'); setTimeout(() => el.classList.remove('visible'), 3000);}
    function readRoute() {
        const hash = location.hash.slice(1), [rawRoute, query = ''] = hash.split('?');
        const route = rawRoute === 'demo' ? 'course' : rawRoute;
        state.view = routes.some(r => r[0] === route) ? route : 'portfolio';
        const params = new URLSearchParams(query);
        if (state.view === 'reference' && ['haui', 'uit'].includes(params.get('source'))) state.reference = params.get('source');
        render();
    }
    document.getElementById('export-view').addEventListener('click', () => downloadRows(currentExport, currentExportName));
    document.getElementById('source-button').addEventListener('click', () => showSources());
    document.getElementById('close-dialog').addEventListener('click', () => document.getElementById('source-dialog').close());
    document.getElementById('source-dialog').addEventListener('click', event => {if (event.target === event.currentTarget) event.currentTarget.close();});
    document.getElementById('print-button').addEventListener('click', () => window.print());
    let resizeTimer = 0, lastWidth = main.clientWidth;
    window.addEventListener('resize', () => {clearTimeout(resizeTimer); resizeTimer = setTimeout(() => {if ((state.view === 'course' || state.view === 'portfolio') && Math.abs(main.clientWidth - lastWidth) > 30) {lastWidth = main.clientWidth; const y = window.scrollY; render(); window.scrollTo(0, y);}}, 150);});
    window.addEventListener('hashchange', readRoute);
    readRoute();
})();
