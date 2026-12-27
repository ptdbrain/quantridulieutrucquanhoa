(function () {
    'use strict';
    const D = window.HUST_DATA, A = window.HUSTAnalytics;
    const main = document.getElementById('main');
    /* Course Metrics answers the assignment (Chapter 2); the HUST public-data pages are kept as an appendix. */
    const routes = [
        ['course', '▦', 'Course Metrics'],
        ['overview', '◫', 'Tổng quan HUST'], ['standards', '◎', 'Chất lượng & chuẩn'],
        ['graduates', '▤', 'Khảo sát tốt nghiệp'], ['reference', '◈', 'Tham chiếu Việt Nam'],
        ['sources', '⊞', 'Nguồn & độ phủ']
    ];
    const COURSE_DEFAULT = {faculty_id: 'FAC02', course_id: 'CRS013', instructor_id: 'all', period: 'recent', weight: 'response'};
    const state = {view: 'course', standardGroup: 'all', graduateGroup: 'job_alignment', reference: 'haui', referenceUnit: 'CNTT', referenceDomain: 'all', sourceSearch: '', portfolioOpen: true, course: {...COURSE_DEFAULT}};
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
    function barChart(rows, {unit = '', title = '', color = '#a71930', labelWidth = 195, width = 640, heightPerRow = 36} = {}) {
        if (!rows.length) return '<div class="empty">Không có dữ liệu trong phạm vi đã chọn.</div>';
        const rawMax = Math.max(...rows.map(r => r.value), 1), axis = niceAxis(rawMax, unit), max = axis.max, left = labelWidth, right = 82;
        const chartWidth = width - left - right, height = rows.length * heightPerRow + 40;
        const grid = axis.ticks.map(v => {const x = left + chartWidth * v / max; return `<line x1="${x}" y1="5" x2="${x}" y2="${height - 26}" stroke="#eceef0"/><text x="${x}" y="${height - 8}" text-anchor="middle" fill="#7d8590" font-size="10.5">${fmt(v, max < 10 ? 1 : 0)}</text>`;}).join('');
        const bars = rows.map((r, i) => {const y = 13 + i * heightPerRow; return `<g><title>${esc(r.label)}: ${r.relation === 'gt' ? 'hơn ' : ''}${fmt(r.value, r.digits || 0)} ${esc(unit)}</title><text x="0" y="${y + 14}" fill="#48505c" font-size="11.5">${esc(short(r.label, Math.floor(labelWidth / 6.5)))}</text><rect x="${left}" y="${y}" width="${chartWidth * r.value / max}" height="20" rx="2" fill="${r.color || color}"/><text x="${left + chartWidth * r.value / max + 9}" y="${y + 14}" fill="#343c47" font-size="11.5" font-weight="600">${r.relation === 'gt' ? '&gt; ' : ''}${fmt(r.value, r.digits || 0)}${esc(unit)}</text></g>`;}).join('');
        return `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title || 'Biểu đồ thanh')}" xmlns="http://www.w3.org/2000/svg"><title>${esc(title || 'Biểu đồ thanh')}</title>${grid}${bars}</svg>`;
    }
    function bullets(rows, title = 'Đối chiếu số công bố với ngưỡng chuẩn') {
        if (!rows.length) return '<div class="empty">Không có chỉ tiêu trong nhóm đã chọn.</div>';
        const width = 900, left = 340, plot = 395, topOffset = 22, height = rows.length * 56 + 46;
        const scaleHead = [0, 25, 50, 75, 100].map(v => {const sx = left + v / 100 * plot; return `<text x="${sx}" y="13" text-anchor="middle" fill="#8a929c" font-size="10">${v}%</text><line x1="${sx}" x2="${sx}" y1="17" y2="21" stroke="#d5d9df"/>`;}).join('');
        return `<div class="legend"><span><i></i>Giá trị công bố</span><span><i class="tick"></i>Ngưỡng chuẩn trong báo cáo</span></div><svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg"><title>${esc(title)}</title>${scaleHead}${rows.map((r, i) => {
            const negative = Number(r.threshold_value) < 0 || r.value < 0, min = negative ? -40 : 0, max = negative ? 20 : 100;
            const x = v => left + (v - min) / (max - min) * plot, y = topOffset + 14 + i * 56;
            const pass = A.compareThreshold(r.value, r.threshold_value, r.comparison_operator);
            const negAxis = negative ? `<line x1="${x(0)}" x2="${x(0)}" y1="${y - 5}" y2="${y + 15}" stroke="#64748b" stroke-width="1.5" stroke-dasharray="2 2"/><text x="${left}" y="${y + 26}" fill="#8a929c" font-size="9.5">−40%</text><text x="${x(0)}" y="${y + 26}" text-anchor="middle" fill="#525b68" font-size="9.5" font-weight="600">0%</text><text x="${left + plot}" y="${y + 26}" text-anchor="end" fill="#8a929c" font-size="9.5">+20%</text>` : '';
            return `<g><title>${esc(r.label_vi)}: ${fmt(r.value, 1)}%; ngưỡng ${esc(r.comparison_operator)} ${fmt(r.threshold_value, 1)}%</title><text x="0" y="${y + 7}" fill="#3b434f" font-size="11.5">${esc(short(r.label_vi, 53))}</text><text x="0" y="${y + 24}" fill="#7d8590" font-size="10.5">Chuẩn ${esc(r.comparison_operator)} ${fmt(r.threshold_value, 1)}%</text><rect x="${left}" y="${y}" width="${plot}" height="10" rx="4" fill="#eef0f2"/><rect x="${Math.min(x(0), x(r.value))}" y="${y}" width="${Math.abs(x(r.value) - x(0))}" height="10" rx="2" fill="#c5cbd3"/>${negAxis}<line x1="${x(r.threshold_value)}" x2="${x(r.threshold_value)}" y1="${y - 6}" y2="${y + 17}" stroke="#2c333c" stroke-width="2"/><circle cx="${x(r.value)}" cy="${y + 5}" r="6" fill="#a71930"/><text x="${left + plot + 17}" y="${y + 10}" fill="#a71930" font-size="14" font-weight="600">${fmt(r.value, 1)}%</text><text x="${left + plot + 17}" y="${y + 26}" fill="${pass ? '#317461' : '#a16a22'}" font-size="10.5">${pass ? 'Đạt ngưỡng công bố' : 'Dưới yêu cầu ngưỡng'}</text></g>`;
        }).join('')}<text x="${left}" y="${height - 4}" fill="#7d8590" font-size="10">Thang chung 0–100%; riêng chỉ tiêu thay đổi quy mô dùng miền −40% đến +20% (có vạch mốc 0%).</text></svg>`;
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
        currentExport = D.hust.metrics; currentExportName = 'hust_verified_public_metrics';
        const standardRows = ['5.4.1', '5.4.2', '5.3.1', '5.3.2'].map(id => metric('HUST_STANDARD_' + id)).filter(Boolean);
        const headcount = metric('undergraduate_training_headcount'), bl = metric('blended_learning_participation_count');
        const maxGroup = D.hust.metrics.filter(r => r.threshold_value !== null).map(r => ({...r, favorableMargin: r.comparison_operator === '<=' ? r.threshold_value - r.value : r.value - r.threshold_value})).sort((a, b) => a.favorableMargin - b.favorableMargin);
        return hero('BÁCH KHOA HÀ NỘI / PUBLIC DATA', 'Chất lượng đào tạo,<br>nhìn từ dữ liệu.', 'Một góc nhìn về quy mô, trải nghiệm người học và kết quả đào tạo HUST. Các chỉ số tổng hợp được giữ đúng đơn vị tính, kỳ báo cáo và nguồn công bố.', 'Dữ liệu thực HUST', 'Báo cáo 2023 · Hoạt động 2025') +
        `<div class="kpi-grid">${kpi('Quy mô đào tạo bậc đại học', value('undergraduate_training_headcount'), 'sinh viên', 'Năm học 2024–2025', headcount.source_id)}${kpi('Người học hài lòng giảng viên', value('HUST_STANDARD_5.4.1', 1), '%', 'Báo cáo 2023 · ngưỡng ≥70%', 'hust_annual_report_2023_standard5')}${kpi('Blended learning · 2025', value('blended_learning_class_count'), 'lớp', 'Phạm vi các học phần blended learning', bl.source_id)}${kpi('Lượt người học blended', value('blended_learning_participation_count'), 'lượt', 'Năm 2025 · số công bố là cận dưới', bl.source_id)}</div>` +
        `<div class="grid">${card('Chất lượng đào tạo & ngưỡng chuẩn', 'Báo cáo thường niên 2023 · đối chiếu theo chuẩn được báo cáo sử dụng', bullets(standardRows), 'hust_annual_report_2023_standard5', 'Báo cáo thường niên 2023 · trang in 44–45')}${card('Từ số liệu đến câu hỏi quản trị', 'Ba điểm đọc trước khi ra quyết định', `<ol class="insight-list"><li><div class="insight-title"><span class="insight-number">01</span>Có quy mô, chưa có phân bổ theo lớp</div><p>${value('undergraduate_training_headcount')} sinh viên bậc đại học là quy mô năm 2024–2025. Muốn đánh giá áp lực từng học phần cần danh sách lớp và sức chứa.</p></li><li><div class="insight-title"><span class="insight-number">02</span>Cả 9 chỉ tiêu đạt ngưỡng công bố</div><p>${esc(maxGroup[0]?.label_vi || '')} có khoảng cách thuận lợi ${fmt(maxGroup[0]?.favorableMargin, 1)} điểm phần trăm tới ngưỡng. Đây là khoảng cách với chuẩn, không phải so sánh với khoa.</p></li><li><div class="insight-title"><span class="insight-number">03</span>Giữ đúng phạm vi người học</div><p>Hơn 59.000 là lượt tham gia blended learning, không phải số sinh viên duy nhất. ${value('new_regular_undergraduate_admissions')} là nhập học mới năm 2025.</p></li></ol>`, '', '')}</div>` +
        `<div class="grid equal">${card('Blended learning toàn HUST', 'Các số đếm khác đơn vị tính · hoạt động năm 2025', `<div class="mini-stat"><span>Học phần blended learning</span><b>${value('blended_learning_course_count')} <small class="muted">học phần</small></b></div><div class="mini-stat"><span>Lớp blended learning</span><b>${value('blended_learning_class_count')} <small class="muted">lớp</small></b></div><div class="mini-stat"><span>Lượt người học</span><b>${value('blended_learning_participation_count')} <small class="muted">lượt</small></b></div><div class="mini-stat"><span>Khóa E-learning trên MOOCs quốc gia</span><b>${value('mooc_course_count')} <small class="muted">khóa</small></b></div><p class="muted" style="font-size:10px;margin-top:13px">Không cộng khóa MOOCs với học phần blended khi chưa rõ phần giao nhau.</p>`, 'HUST_2025_STAFF_CONFERENCE', 'Tổng kết năm 2025 · công bố 01/2026')}${card('Năng lực đội ngũ & kiểm định', 'Giữ mốc nhân lực và kiểm định riêng với báo cáo chất lượng 2023', `<div class="mini-stat"><span>Đội ngũ giảng viên · bài công bố 29/04/2025</span><b>${value('instructor_headcount')}</b></div><div class="mini-stat"><span>Giảng viên có bằng tiến sĩ</span><b>${value('doctorate_instructor_headcount')} <small class="muted">(${value('reported_doctorate_instructor_share_pct')}%)</small></b></div><div class="mini-stat"><span>CTĐT kiểm định quốc tế · cuối 2024</span><b>${value('internationally_accredited_programmes')}</b></div><div class="note" style="margin-top:15px">Số công bố cho biết quy mô nguồn lực. Dữ liệu hiện chưa phân bổ giảng viên theo từng lớp học phần.</div>`, 'HUST_2025_SUPERVISION', 'Bài công bố 29/04/2025')}</div>` +
        `<div class="note"><strong>Cách đọc:</strong> Mỗi ô có kỳ dữ liệu riêng. Trang này không áp dụng một bộ lọc năm chung cho các chỉ số khác kỳ. Tỷ lệ tốt nghiệp là kết quả chương trình, không phải tỷ lệ hoàn thành môn học. <a href="#sources">Xem độ phủ và dữ liệu cần bổ sung →</a></div>`;
    }
    function standards() {
        const all = D.hust.metrics.filter(r => r.threshold_value !== null);
        const rows = all.filter(r => state.standardGroup === 'all' || r.metric_id.startsWith('HUST_STANDARD_' + state.standardGroup));
        currentExport = rows; currentExportName = 'hust_2023_published_thresholds';
        return hero('HUST / CHẤT LƯỢNG ĐÀO TẠO', 'Các chỉ số đang ở đâu<br>so với ngưỡng chuẩn?', 'Số công bố trong báo cáo thường niên 2023, đối chiếu theo ngưỡng chuẩn mà báo cáo sử dụng. Mỗi chỉ tiêu giữ chiều yêu cầu: càng cao hoặc càng thấp.', 'Dữ liệu thực HUST', 'Báo cáo thường niên 2023') +
        `<div class="filters"><div class="filter"><label for="standard-group">NHÓM CHỈ TIÊU</label><select id="standard-group">${[['all', 'Tất cả 9 chỉ tiêu'], ['5.1', 'Tuyển sinh & quy mô'], ['5.2', 'Duy trì người học'], ['5.3', 'Tốt nghiệp'], ['5.4', 'Hài lòng'], ['5.5', 'Việc làm']].map(([v, l]) => `<option value="${v}"${state.standardGroup === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div><span class="badge green">${rows.filter(r => A.compareThreshold(r.value, r.threshold_value, r.comparison_operator)).length}/${rows.length} đạt ngưỡng công bố</span></div>` +
        card('Giá trị thực tế và ngưỡng đối chiếu', 'Chấm đỏ: số công bố · vạch đen: ngưỡng · đơn vị: %', bullets(rows), 'hust_annual_report_2023_standard5', 'Báo cáo 2023 · trang in 44–45') +
        `<div class="section-title"><h2>Định nghĩa đi cùng con số</h2><span class="source-count">${rows.length} chỉ tiêu · không có điểm cấp môn</span></div>` +
        card('Bảng chỉ tiêu', 'Có thể xuất CSV bằng nút ở góc trên', table(rows, [{key: 'label_vi', label: 'Chỉ tiêu'}, {label: 'Công bố', number: true, render: r => fmt(r.value, 1) + '%'}, {label: 'Ngưỡng', number: true, render: r => esc(r.comparison_operator) + ' ' + fmt(r.threshold_value, 1) + '%'}, {label: 'Khoảng cách thuận lợi', number: true, render: r => fmt(r.comparison_operator === '<=' ? r.threshold_value - r.value : r.value - r.threshold_value, 1) + ' đpt'}, {key: 'note', label: 'Phạm vi / giới hạn'}])) +
        `<div class="note section-break"><strong>Không đọc ngưỡng như benchmark trung bình.</strong> Mức 70% trong bảng là yêu cầu đối chiếu, không phải điểm trung bình khoa hoặc trường. Báo cáo mang năm 2023 và đối chiếu chuẩn cơ sở giáo dục đại học ban hành năm 2024; không gán các tỷ lệ vào một học kỳ tự chọn.</div>`;
    }
    const graduateLabels = {job_alignment: 'Mức phù hợp giữa việc làm và ngành học', job_search_status: 'Tình trạng tìm việc', monthly_income: 'Thu nhập hàng tháng', employer_type: 'Loại đơn vị làm việc', job_role: 'Vị trí công việc', gender: 'Cơ cấu giới tính mẫu'};
    function graduates() {
        const rows = D.hust.graduates.filter(r => r.group_id === state.graduateGroup);
        currentExport = rows; currentExportName = 'hust_2017_' + state.graduateGroup;
        const total = rows[0]?.group_total_count;
        const bl = D.hust.legacy.filter(r => r.metric === 'blended_learning_students').map(r => ({label: String(r.period), value: r.value}));
        return hero('HUST / KHẢO SÁT & TRẢI NGHIỆM', 'Đọc kết quả khảo sát<br>trong đúng phạm vi mẫu.', 'Phụ lục khảo sát sinh viên tốt nghiệp 2017 cung cấp số đếm theo nhóm câu hỏi. Đây là một mẫu lịch sử; không đại diện mặc định cho toàn bộ HUST hiện tại.', 'Khảo sát thực', 'Báo cáo tốt nghiệp 2017') +
        `<div class="filters"><div class="filter"><label for="graduate-group">NỘI DUNG KHẢO SÁT</label><select id="graduate-group">${Object.entries(graduateLabels).map(([id, label]) => `<option value="${id}"${id === state.graduateGroup ? ' selected' : ''}>${label}</option>`).join('')}</select></div><span class="badge gray">N = ${fmt(total)} · riêng nhóm câu hỏi</span></div>` +
        `<div class="grid">${card(graduateLabels[state.graduateGroup], 'Thanh biểu diễn số đếm công bố; xem tỷ lệ ở bảng dưới', barChart(rows.map(r => ({label: r.category_label_vi, value: r.reported_count})), {unit: '', title: graduateLabels[state.graduateGroup], labelWidth: 230}) + tableDetails(rows, [{key: 'category_label_vi', label: 'Nhóm'}, {key: 'reported_count', label: 'Số đếm', number: true}, {label: 'Tỷ lệ nguồn', number: true, render: r => fmt(r.reported_share_pct) + '%'}, {label: 'Tự tính từ số đếm', number: true, render: r => fmt(r.calculated_share_pct, 2) + '%'}]), 'hust_graduate_survey_2017', 'Phụ lục khảo sát 2017 · trang 1–2')}${card('Mẫu số thay đổi theo câu hỏi', 'Không cộng các nhóm khảo sát thành số người mới', `<div class="mini-stat"><span>Tình trạng tìm việc</span><b>309</b></div><div class="mini-stat"><span>Mức phù hợp công việc</span><b>220</b></div><div class="mini-stat"><span>Đơn vị làm việc</span><b>224</b></div><div class="mini-stat"><span>Thu nhập</span><b>212</b></div><div class="note" style="margin-top:16px">Tổng trên được tính từ số đếm từng nhóm. Báo cáo không giải thích đầy đủ chênh lệch mẫu số; không suy ra tỷ lệ phản hồi hay tỷ lệ việc làm toàn HUST.</div>`)}</div>` +
        `<div class="grid equal">${card('B-learning trong phạm vi lý luận chính trị', 'Hai mốc được công bố · không có số liệu các năm giữa', barChart(bl, {labelWidth: 100, title: 'Số người học B-learning năm 2020 và 2024'}) + '<div class="note">204 → 2.651 người học: tăng khoảng 13 lần giữa hai mốc. Không đồng nhất với hơn 59.000 lượt blended toàn HUST năm 2025.</div>', 'hust_political_studies_2023_2024')}${card('Khảo sát phục vụ đối thoại SCLS', 'Trường Hóa và Khoa học Sự sống · 10–20/03/2024', `<div class="kpi-value">1.953<small>người tham gia</small></div><div class="mini-stat"><span>Tỷ lệ công bố so với sinh viên SCLS</span><b>34%</b></div><div class="note" style="margin-top:16px">Tỷ lệ 34% đã làm tròn. Không suy ngược thành tổng sinh viên chính xác. Chưa có điểm từng câu hay danh sách lớp học phần trong nguồn đã thu thập.</div>`, 'hust_scls_dialogue_2024')}</div>`;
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
    /* Stat-tile sparkline: the whole series in gray, the semesters in the comparison window in blue. */
    function sparkline(values, highlight, digits = 0) {
        const pts = values.map((v, i) => [i, v]).filter(p => p[1] !== null && p[1] !== undefined);
        if (pts.length < 2) return '';
        const w = 128, h = 36, pad = 5, lo = Math.min(...pts.map(p => p[1])), hi = Math.max(...pts.map(p => p[1])), span = hi - lo || 1;
        const x = i => pad + i / (values.length - 1) * (w - pad * 2), y = v => h - pad - (v - lo) / span * (h - pad * 2);
        return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Xu hướng 6 học kỳ: ${pts.map(p => fmt(p[1], digits)).join(', ')}"><polyline points="${pts.map(p => x(p[0]) + ',' + y(p[1])).join(' ')}" fill="none" stroke="${C.college}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${pts.map(p => highlight.includes(p[0]) ? `<circle cx="${x(p[0])}" cy="${y(p[1])}" r="4" fill="${C.blue}" stroke="#fff" stroke-width="2"/>` : '').join('')}</svg>`;
    }
    function statTile(label, value, unit, note, spark = '') {
        return `<article class="kpi"><div class="kpi-label">${esc(label)}</div><div class="kpi-row"><div class="kpi-value">${esc(value)}<small>${esc(unit)}</small></div>${spark}</div><div class="kpi-note">${note}</div></article>`;
    }
    /* Fig. 2.2 + 2.3 in one chart: one column per semester, split into one segment per section, so the number of classes
       and the students in each are both visible whatever the section count; % change and the department reference. */
    function enrollmentChart(trend) {
        const width = chartWidth(), height = 318, left = 48, right = 132, top = 56, bottom = 240, n = trend.length;
        const band = (width - left - right) / n, colW = Math.min(30, band * .5);
        const max = Math.max(1, ...trend.map(r => Math.max(r.enrollments, r.faculty_avg_enrollment_per_course || 0))) * 1.2;
        const scale = v => v / max * (bottom - top), cx = i => left + band * i + band / 2;
        const step = max > 200 ? 50 : max > 100 ? 25 : max > 40 ? 10 : 5;
        const ticks = []; for (let v = 0; v <= max; v += step) ticks.push(v);
        const grid = ticks.map(v => `<line x1="${left}" x2="${width - right}" y1="${bottom - scale(v)}" y2="${bottom - scale(v)}" stroke="${C.grid}"/><text x="${left - 8}" y="${bottom - scale(v) + 4}" text-anchor="end" fill="${C.axis}" font-size="11">${fmt(v)}</text>`).join('');
        const cols = trend.map((r, i) => {
            const color = r.is_recent_rating_period ? C.blue : C.blueOld, x = cx(i) - colW / 2;
            let cursor = bottom;
            const segs = r.sections.map((sec, k) => {
                const h = scale(sec.enrollments), last = k === r.sections.length - 1, y = cursor - h, gap = k ? 2 : 0;
                cursor = y;
                const shape = last ? `<path d="${roundTop(x, y, colW, Math.max(0, h - gap))}" fill="${color}"/>` : `<rect x="${x}" y="${y}" width="${colW}" height="${Math.max(0, h - gap)}" fill="${color}"/>`;
                return `<g><title>${esc(r.semester_label)} · ${esc(sec.section_id)} · ${esc(sec.instructor_name)}: ${fmt(sec.enrollments)} SV / ${fmt(sec.capacity)} chỗ</title>${shape}</g>`;
            }).join('');
            const xl = `<text x="${cx(i)}" y="${bottom + 19}" text-anchor="middle" fill="${C.text}" font-size="12">${esc(shortSem(r.semester_label))}</text><text x="${cx(i)}" y="${bottom + 36}" text-anchor="middle" fill="${C.muted}" font-size="11">${r.classes ? r.classes + ' lớp' : 'không mở lớp'}</text>`;
            return segs + xl;
        }).join('');
        const dept = trend.map((r, i) => [cx(i), bottom - scale(r.faculty_avg_enrollment_per_course || 0)]);
        const deptLine = `<polyline points="${dept.map(p => p.join(',')).join(' ')}" fill="none" stroke="${C.dept}" stroke-width="1.5" stroke-linejoin="round"/>${dept.map(([px, py]) => `<circle cx="${px}" cy="${py}" r="3" fill="${C.dept}" stroke="#fff" stroke-width="1.5"/>`).join('')}<text x="${dept[n - 1][0] + colW / 2 + 8}" y="${dept[n - 1][1] + 4}" fill="${C.text}" font-size="11.5">TB 1 môn của khoa</text>`;
        const labels = trend.map((r, i) => {
            if (!r.classes) return '';
            const pct = r.pct_change_vs_previous, yTop = bottom - scale(r.enrollments), yDept = dept[i][1];
            const pctColor = pct === null ? C.muted : pct <= A.SIGNAL_RULES.declinePct ? C.alert : pct < 0 ? C.text : C.good;
            if (pct === null) {
                let yNum = yTop - 9;
                if (Math.abs(yDept - (yNum - 4.5)) < 13) yNum = yDept - 10;
                return `<text class="halo" x="${cx(i)}" y="${yNum}" text-anchor="middle" fill="${C.text}" font-size="13" font-weight="650">${fmt(r.enrollments)}</text>`;
            }
            let yPct = yTop - 7, yNum = yPct - 15;
            if (yDept >= yNum - 15 && yDept <= yPct + 8) {yPct = yDept - 10; yNum = yPct - 15;}
            return `<text class="halo" x="${cx(i)}" y="${yNum}" text-anchor="middle" fill="${C.text}" font-size="13" font-weight="650">${fmt(r.enrollments)}</text><text class="halo" x="${cx(i)}" y="${yPct}" text-anchor="middle" fill="${pctColor}" font-size="11.5" font-weight="600">${(pct >= 0 ? '▲ ' : '▼ ') + fmt(Math.abs(pct), 0)}%</text>`;
        }).join('');
        return legend([['bar', C.blue, '2 kỳ khảo sát gần nhất'], ['bar', C.blueOld, 'Các kỳ trước'], ['line', C.dept, 'Lượt đăng ký TB của một môn trong khoa']]) +
            `<p class="chart-hint">Mỗi đoạn trong cột là một lớp học phần; rê chuột lên đoạn để xem lớp, giảng viên và sĩ số. ▲▼ là % so với kỳ trước, màu đỏ khi giảm từ 15%.</p>` +
            `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Lượt đăng ký theo học kỳ, chia theo lớp học phần" xmlns="http://www.w3.org/2000/svg"><title>Lượt đăng ký theo học kỳ, chia theo lớp học phần</title>${grid}${cols}${deptLine}${labels}<line x1="${left}" x2="${width - right}" y1="${bottom}" y2="${bottom}" stroke="#9aa2ad"/></svg>`;
    }
    /* Fig. 2.4 rebuilt: every section is a dot (area grows with responses) around the course average, with department and
       college lines. Variable section counts per semester simply mean more or fewer dots; nothing is hidden in an average. */
    function ratingChart(trend, weight) {
        if (!trend.some(r => r.rating !== null)) return '<div class="empty">Chưa có điểm đánh giá.</div>';
        const width = chartWidth(), height = 318, left = 44, right = 150, top = 30, bottom = 230, n = trend.length;
        const all = trend.flatMap(r => [r.rating, r.faculty_peer_rating, r.institution_peer_rating, ...r.sections.map(s => s.rating)]);
        const min = axisFloor(all), max = 5;
        const band = (width - left - right) / n, cx = i => left + band * i + band / 2, y = v => bottom - (v - min) / (max - min) * (bottom - top);
        const ticks = []; for (let v = min; v <= max + 1e-9; v += .5) ticks.push(v);
        const grid = ticks.map(v => `<line x1="${left}" x2="${width - right}" y1="${y(v)}" y2="${y(v)}" stroke="${C.grid}"/><text x="${left - 8}" y="${y(v) + 4}" text-anchor="end" fill="${C.axis}" font-size="11">${fmt(v, 1)}</text>`).join('');
        const path = key => {let d = '', pen = false; trend.forEach((r, i) => {if (r[key] === null || r[key] === undefined) {pen = false; return;} d += (pen ? 'L' : 'M') + cx(i) + ',' + y(r[key]) + ' '; pen = true;}); return d;};
        const maxResp = Math.max(1, ...trend.flatMap(r => r.sections.map(s => s.responses || 0)));
        const dots = trend.map((r, i) => {
            const k = r.sections.length, spacing = Math.min(18, band * .6 / Math.max(1, k - 1));
            return r.sections.map((s, j) => {
                if (s.rating === null) return '';
                const lowSec = s.response_rate !== null && s.response_rate < A.SIGNAL_RULES.minResponseRate;
                return `<circle cx="${cx(i) + (j - (k - 1) / 2) * spacing}" cy="${y(s.rating)}" r="${clamp(3 + 8 * Math.sqrt((s.responses || 0) / maxResp), 4, 11)}" fill="${C.blueOld}" fill-opacity="${lowSec ? '.45' : '.85'}" stroke="${lowSec ? C.warn : '#fff'}" stroke-width="2"${lowSec ? ' stroke-dasharray="2.5 1.5"' : ''}><title>${esc(r.semester_label)} · ${esc(s.section_id)} · ${esc(s.instructor_name)}: ${fmt(s.rating, 2)} điểm · ${fmt(s.responses)} phiếu / ${fmt(s.eligible)} SV (${fmt(s.response_rate, 0)}%${lowSec ? ' · dưới chuẩn 50%' : ''})</title></circle>`;
            }).join('');
        }).join('');
        const avg = trend.map((r, i) => r.rating === null ? '' : `<g><title>${esc(r.semester_label)}: môn ${fmt(r.rating, 2)} (${WEIGHT_TEXT[weight]}) · khoa ${fmt(r.faculty_peer_rating, 2)} · toàn trường ${fmt(r.institution_peer_rating, 2)} · ${r.classes} lớp · phản hồi ${fmt(r.response_rate, 1)}%</title><circle cx="${cx(i)}" cy="${y(r.rating)}" r="6.5" fill="${r.response_rate !== null && r.response_rate < A.SIGNAL_RULES.minResponseRate ? '#fff' : C.blue}" stroke="${C.blue}" stroke-width="2.5"/><text class="halo" x="${cx(i)}" y="${Math.min(y(r.rating), ...r.sections.filter(s => s.rating !== null).map(s => y(s.rating) - clamp(3 + 8 * Math.sqrt((s.responses || 0) / maxResp), 4, 11))) - 9}" text-anchor="middle" fill="${C.text}" font-size="12.5" font-weight="700">${fmt(r.rating, 1)}</text></g>`).join('');
        const xl = trend.map((r, i) => `<text x="${cx(i)}" y="${bottom + 19}" text-anchor="middle" fill="${C.text}" font-size="12">${esc(shortSem(r.semester_label))}</text><text x="${cx(i)}" y="${bottom + 36}" text-anchor="middle" fill="${r.response_rate !== null && r.response_rate < A.SIGNAL_RULES.minResponseRate ? C.warn : C.muted}" font-size="11">${r.classes ? 'phản hồi ' + fmt(r.response_rate, 0) + '%' : ''}</text><text x="${cx(i)}" y="${bottom + 52}" text-anchor="middle" fill="${C.muted}" font-size="11">${r.classes ? r.classes + ' lớp' : 'không mở lớp'}</text>`).join('');
        const lastPoint = key => {for (let i = n - 1; i >= 0; i--) if (trend[i][key] !== null && trend[i][key] !== undefined) return y(trend[i][key]); return null;};
        const tags = [['rating', 'Môn đang xem'], ['faculty_peer_rating', 'Khoa (môn khác)'], ['institution_peer_rating', 'Toàn trường']].map(([k, t]) => ({t, y: lastPoint(k), k})).filter(t => t.y !== null).sort((a, b) => a.y - b.y);
        tags.forEach((t, i) => {t.ly = i && t.y - tags[i - 1].ly < 15 ? tags[i - 1].ly + 15 : t.y;});
        const endX = cx(n - 1) + 24;
        const tagSvg = tags.map(t => `<line x1="${endX}" x2="${endX + 10}" y1="${t.y}" y2="${t.ly}" stroke="${C.college}"/><text x="${endX + 14}" y="${t.ly + 4}" fill="${C.text}" font-size="11.5" font-weight="${t.k === 'rating' ? 700 : 400}">${t.t}</text>`).join('');
        const spread = trend.filter(r => r.sections.filter(s => s.rating !== null).length > 1).map(r => {const v = r.sections.map(s => s.rating).filter(x => x !== null); return {r, gap: Math.max(...v) - Math.min(...v)};}).filter(o => o.gap >= .5);
        return legend([['dot', C.blueOld, 'Từng lớp · chấm càng to càng nhiều phiếu'], ['dot', C.blue, 'Trung bình môn (' + WEIGHT_TEXT[weight] + ')'], ['hollow', C.blue, 'Phản hồi < 50%: đọc thận trọng'], ['line', C.dept, 'Khoa: các môn khác'], ['line', C.college, 'Toàn trường: các môn khác']]) +
            `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Điểm đánh giá từng lớp và trung bình môn theo học kỳ, so với khoa và toàn trường" xmlns="http://www.w3.org/2000/svg"><title>Điểm đánh giá theo học kỳ</title>${grid}<path d="${path('institution_peer_rating')}" fill="none" stroke="${C.college}" stroke-width="3" stroke-linejoin="round"/><path d="${path('faculty_peer_rating')}" fill="none" stroke="${C.dept}" stroke-width="2" stroke-linejoin="round"/>${dots}<path d="${path('rating')}" fill="none" stroke="${C.blue}" stroke-width="2" stroke-linejoin="round"/>${avg}${xl}${tagSvg}</svg>` +
            `<p class="chart-hint">Thang 1–5; trục bắt đầu từ ${fmt(min, 1)} vì điểm được đọc theo vị trí. ${spread.length ? '<b>Các lớp chênh nhau nhiều:</b> ' + spread.map(o => esc(shortSem(o.r.semester_label)) + ' (' + fmt(o.gap, 1) + ' điểm)').join(', ') + '. Rê chuột lên từng chấm để xem lớp và giảng viên.' : 'Các lớp trong cùng kỳ không chênh nhau quá 0,5 điểm.'}</p>`;
    }
    /* Fig. 2.5: one row per question; dot = course, dark dot = department (other courses), bar = college (other courses). */
    function questionDotPlot(rows) {
        if (!rows.length) return '<div class="empty">Chưa có điểm đánh giá trong kỳ đã chọn.</div>';
        const width = chartWidth(), labelW = Math.round(Math.min(380, Math.max(240, width * .36))), plotL = labelW + 16;
        const colN = width - 28, colGap = colN - 74, colVal = colGap - 70, plotR = colVal - 44, top = 34;
        const charsPerLine = Math.floor(labelW / 6.6);
        const items = rows.map(r => {const isAll = r.question_id === 'OVERALL'; const lines = wrapWords(isAll ? 'Tổng thể (cả 5 câu)' : r.question_id + ' · ' + r.question_text, charsPerLine); return {r, isAll, lines, h: Math.max(44, lines.length * 16 + 16)};});
        let cursor = top;
        items.forEach(it => {it.y = cursor + it.h / 2; cursor += it.h;});
        const height = cursor + 30, min = axisFloor(rows.flatMap(r => [r.target, r.faculty, r.institution])), max = 5;
        const x = v => plotL + (v - min) / (max - min) * (plotR - plotL);
        const ticks = []; for (let v = min; v <= max + 1e-9; v += .5) ticks.push(v);
        const head = `<text x="${colVal}" y="16" text-anchor="middle" fill="${C.text}" font-size="11.5" font-weight="600">Điểm môn</text><text x="${colGap}" y="16" text-anchor="middle" fill="${C.text}" font-size="11.5" font-weight="600">So với khoa</text><text x="${colN}" y="16" text-anchor="middle" fill="${C.text}" font-size="11.5" font-weight="600">Số phiếu</text>` +
            ticks.map(v => `<line x1="${x(v)}" x2="${x(v)}" y1="${top - 6}" y2="${height - 26}" stroke="${C.grid}"/><text x="${x(v)}" y="${height - 9}" text-anchor="middle" fill="${C.axis}" font-size="11">${fmt(v, 1)}</text>`).join('');
        const body = items.map(({r, isAll, lines, h, y: yy}) => {
            const gap = r.target - r.faculty, gapColor = gap <= A.SIGNAL_RULES.ratingGap ? C.alert : gap >= -A.SIGNAL_RULES.ratingGap ? C.good : C.text;
            const label = `<text x="0" y="${yy - (lines.length - 1) * 8 + 4}" fill="${C.text}" font-size="12" font-weight="${isAll ? 700 : 400}">${lines.map((l, i) => `<tspan x="0" dy="${i ? 16 : 0}">${esc(l)}</tspan>`).join('')}</text>`;
            return `${isAll ? `<line x1="0" x2="${width}" y1="${yy - h / 2}" y2="${yy - h / 2}" stroke="#d7dbe0"/>` : ''}<g><title>${esc(isAll ? 'Tổng thể' : r.question_id + ' · ' + r.question_text)}: môn ${fmt(r.target, 2)} · khoa (môn khác) ${fmt(r.faculty, 2)} · toàn trường ${fmt(r.institution, 2)} · ${fmt(r.response_count)} phiếu</title>${label}<line x1="${x(Math.min(r.target, r.faculty))}" x2="${x(Math.max(r.target, r.faculty))}" y1="${yy}" y2="${yy}" stroke="#d3d7dc" stroke-width="4" stroke-linecap="round"/><line x1="${x(r.institution)}" x2="${x(r.institution)}" y1="${yy - 9}" y2="${yy + 9}" stroke="${C.college}" stroke-width="4"/><circle cx="${x(r.faculty)}" cy="${yy}" r="6" fill="${C.dept}" stroke="#fff" stroke-width="2"/><circle cx="${x(r.target)}" cy="${yy}" r="7" fill="${C.blue}" stroke="#fff" stroke-width="2"/><text x="${colVal}" y="${yy + 4}" text-anchor="middle" fill="${C.text}" font-size="13" font-weight="700">${fmt(r.target, 1)}</text><text x="${colGap}" y="${yy + 4}" text-anchor="middle" fill="${gapColor}" font-size="12" font-weight="600">${signed(gap, 2)}</text><text x="${colN}" y="${yy + 4}" text-anchor="middle" fill="${C.muted}" font-size="12">${fmt(r.response_count)}</text></g>`;
        }).join('');
        return legend([['dot', C.blue, 'Môn đang xem'], ['dot', C.dept, 'Khoa: các môn khác'], ['tick', C.college, 'Toàn trường: các môn khác']]) +
            `<p class="chart-hint">Cột "So với khoa" tô đỏ khi thấp hơn từ 0,3 điểm, xanh lá khi cao hơn từ 0,3 điểm.</p>` +
            `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Điểm từng câu hỏi so với khoa và toàn trường" xmlns="http://www.w3.org/2000/svg"><title>Điểm từng câu hỏi so với khoa và toàn trường</title>${head}${body}</svg>`;
    }
    /* Fig. 2.1 as a meter list: each section is one ratio against its own limit (room capacity). Rows grow with the
       number of sections, so a semester with 1 or 6 classes reads the same way. */
    function capacityMeters(trendRows) {
        const rows = trendRows.filter(r => r.classes);
        if (!rows.length) return '<div class="empty">Không có lớp trong kỳ đã chọn.</div>';
        const maxU = Math.max(...rows.flatMap(r => r.sections.map(s => s.utilization || 0)));
        const scaleMax = Math.max(110, Math.ceil(maxU / 10) * 10), pos = v => clamp(v / scaleMax * 100, 0, 100);
        const meter = (s, recent) => {
            const u = s.utilization || 0, status = u > 100 ? ['over', C.alert, '▲ Vượt sức chứa'] : u >= A.SIGNAL_RULES.fullUtilization ? ['full', C.warn, '● Gần đầy'] : ['ok', recent ? C.blue : C.blueOld, ''];
            return `<div class="meter-row" title="${esc(s.section_id)} · ${esc(s.instructor_name)}: ${fmt(s.enrollments)} / ${fmt(s.capacity)} chỗ (${fmt(u, 1)}%)"><div class="meter-name"><b>${esc(s.section_id)}</b><span>${esc(s.instructor_name)}</span></div><div class="meter-track" role="img" aria-label="Lấp đầy ${fmt(u, 0)}%"><span class="meter-fill" style="width:${pos(u)}%;background:${status[1]}"></span><i class="meter-mark" style="left:${pos(A.SIGNAL_RULES.fullUtilization)}%"></i><i class="meter-mark full" style="left:${pos(100)}%"></i></div><div class="meter-fig"><b>${fmt(u, 0)}%</b><span>${fmt(s.enrollments)} / ${fmt(s.capacity)} chỗ</span>${status[2] ? `<em style="color:${status[1]}">${status[2]}</em>` : ''}</div></div>`;
        };
        return legend([['bar', C.blue, 'Sĩ số / sức chứa (< 90%)'], ['bar', C.warn, '● Gần đầy 90–100%'], ['bar', C.alert, '▲ Vượt sức chứa > 100%'], ['tick', C.dept, 'Vạch 90% và 100%']]) +
            `<div class="meter-scale"><span></span><div><span style="left:0">0%</span><span style="left:${pos(50)}%">50%</span><span style="left:${pos(A.SIGNAL_RULES.fullUtilization)}%">90%</span><span style="left:${pos(100)}%">100%</span></div><span></span></div>` +
            rows.map(r => `<div class="meter-group"><h4>${esc(r.semester_label)}<span>${r.classes} lớp · ${fmt(r.enrollments)} / ${fmt(r.capacity)} chỗ · lấp đầy ${fmt(r.utilization, 0)}%</span></h4>${r.sections.map(s => meter(s, r.is_recent_rating_period)).join('')}</div>`).join('');
    }
    /* Course load (p. 40): one row per instructor, one block per class taught; blue blocks are classes of the selected course. */
    function instructorBlocks(rows, selectedId) {
        if (!rows.length) return '<div class="empty">Không có phân công trong kỳ đã chọn.</div>';
        const max = Math.max(...rows.map(r => r.classes));
        return legend([['bar', C.blue, 'Lớp của môn đang xem'], ['bar', C.other, 'Lớp của môn khác']]) +
            `<div class="load-list">${rows.map(r => `<div class="load-row${r.instructor_id === selectedId ? ' selected' : ''}" title="${esc(r.instructor_name)}: ${r.classes} lớp (${r.course_classes} lớp môn này), ${fmt(r.enrollments)} lượt SV, ${r.courses} môn"><div class="load-name">${esc(r.instructor_name)}</div><div class="load-blocks" style="grid-template-columns:repeat(${max},minmax(0,1fr))">${Array.from({length: r.classes}, (_, i) => `<span style="background:${i < r.course_classes ? C.blue : C.other}"></span>`).join('')}</div><div class="load-fig"><b>${r.classes} lớp</b><span>${fmt(r.enrollments)} SV · ${r.courses} môn</span></div></div>`).join('')}</div>`;
    }
    /* Grade shares: 100% stacked bars (one per semester of the course, one for department peers) so whole distributions
       compare on one axis. Shares, not counts: a 70-student course and a 1,000-student department are not comparable in counts. */
    function gradeBars(series, peerRows) {
        if (!series.some(sr => sr.total)) return '<div class="empty">Chưa có điểm học tập trong kỳ đã chọn.</div>';
        const bar = (label, sub, shares, counts) => `<div class="grade-row"><div class="grade-label"><b>${esc(label)}</b><span>${esc(sub)}</span></div><div class="grade-bar">${['A', 'B', 'C', 'D', 'F'].map((g, i) => shares[i] > 0 ? `<span style="flex:${shares[i]} 1 0;background:${GRADE[g][0]};color:${GRADE[g][1]}" title="Điểm ${g}: ${fmt(shares[i], 1)}%${counts ? ' (' + counts[i] + ' SV)' : ''}">${shares[i] >= 8 ? g + ' ' + fmt(shares[i], 0) + '%' : ''}</span>` : '').join('')}</div></div>`;
        return `<div class="legend">${['A', 'B', 'C', 'D', 'F'].map(g => `<span><i class="lg-bar" style="--c:${GRADE[g][0]}"></i>${g} (${GRADE[g][2]})</span>`).join('')}</div>` +
            series.filter(sr => sr.total).map((sr, i, list) => bar(shortSem(sr.label), sr.total + ' SV hoàn thành', sr.rows.map(r => r.course_share || 0), sr.rows.map(r => r.course_count))).join('') +
            bar('Các môn khác trong khoa', 'cùng ' + (series.length > 1 ? series.length + ' kỳ' : 'kỳ'), peerRows.map(r => r.peer_share || 0), null) +
            '<p class="chart-hint">Nhãn % chỉ in trong đoạn đủ rộng; rê chuột lên từng đoạn để xem đủ tỷ lệ và số SV.</p>';
    }
    const SIGNAL_TEXT = {expand: ['Cân nhắc mở thêm lớp', 'green', 'Các lớp đã gần đầy và nhu cầu không giảm so với năm học trước.'],
        shrink: ['Cân nhắc gộp hoặc giảm lớp', 'amber', 'Nhu cầu giảm mạnh so với năm học trước hoặc phòng còn trống nhiều.'],
        hold: ['Giữ quy mô hiện tại', 'gray', 'Chưa có tín hiệu đủ mạnh về thiếu chỗ hay sụt giảm nhu cầu.']};
    function meterInline(value, threshold, color) {
        return `<span class="mini-meter"><span style="width:${clamp(value || 0, 0, 100)}%;background:${color}"></span><i style="left:${threshold}%"></i></span>`;
    }
    function decisionPanel(signal, periodLabel, weightGap) {
        if (!signal) return '';
        const [label, tone, reason] = SIGNAL_TEXT[signal.code], R = signal.rules;
        const flags = (signal.flags.includes('below_peers') ? pill('▼ Điểm thấp hơn các môn khác trong khoa ≥ 0,3 · ưu tiên xem lại chất lượng', 'red') : '') +
            (signal.flags.includes('very_low_response') ? pill('▲ Phản hồi rất thấp (< 40%) · nguy cơ cao thiên lệch mẫu', 'red') : signal.flags.includes('low_response') ? pill('● Tỷ lệ phản hồi < 50% · điểm chưa đủ tin cậy', 'amber') : '') +
            (weightGap !== null && Math.abs(weightGap) >= .1 ? pill('● Điểm đổi ' + signed(weightGap, 2) + ' khi tính "mỗi lớp như nhau" · các lớp chênh nhau nhiều', 'amber') : '');
        const gap = signal.rating !== null && signal.peer_rating !== null ? signal.rating - signal.peer_rating : null;
        const u = signal.utilization, uColor = u >= R.fullUtilization ? C.warn : u < R.lowUtilization ? C.warn : C.blue;
        return `<section class="card decision"><div class="decision-main"><p class="eyebrow">GỢI Ý CHO TRƯỞNG KHOA · ${esc(periodLabel)}</p><div class="decision-label tone-${tone}">${esc(label)}</div><p class="muted">${esc(reason)}</p><div class="decision-flags">${flags}</div></div><div class="decision-facts">` +
            `<div class="mini-stat"><span>Nhu cầu · năm học ${esc(signal.last_year)}${signal.prior_year ? ' so với ' + esc(signal.prior_year) : ''}</span><b class="${signal.yoy_pct !== null && signal.yoy_pct <= R.declinePct ? 'neg' : ''}">${signal.yoy_pct === null ? '—' : (signal.yoy_pct >= 0 ? '▲ ' : '▼ ') + fmt(Math.abs(signal.yoy_pct), 1) + '%'}</b></div>` +
            `<div class="mini-stat"><span>Lấp đầy phòng · ${signal.full_sections}/${signal.sections} lớp ≥ ${R.fullUtilization}%</span><b>${meterInline(u, R.fullUtilization, uColor)}${fmt(u, 1)}%</b></div>` +
            `<div class="mini-stat"><span>Điểm môn so với các môn khác trong khoa</span><b class="${gap !== null && gap <= R.ratingGap ? 'neg' : ''}">${fmt(signal.rating, 2)} <small class="muted">vs ${fmt(signal.peer_rating, 2)} (${signed(gap, 2)})</small></b></div>` +
            `<div class="mini-stat"><span>Tỷ lệ phản hồi khảo sát</span><b class="${signal.response_rate !== null && signal.response_rate < R.minResponseRate ? 'neg' : ''}">${meterInline(signal.response_rate, R.minResponseRate, signal.response_rate < R.minResponseRate ? C.warn : C.blue)}${fmt(signal.response_rate, 1)}%</b></div>` +
            `<details><summary>Quy tắc gợi ý</summary><p class="rule-text">Mở thêm: lấp đầy ≥ ${R.fullUtilization}% và nhu cầu năm học không giảm. Gộp/giảm: nhu cầu giảm ≥ ${Math.abs(R.declinePct)}% so với năm học trước hoặc lấp đầy &lt; ${R.lowUtilization}%. Còn lại: giữ quy mô. Cờ chất lượng khi điểm thấp hơn các môn khác trong khoa ≥ ${fmt(Math.abs(R.ratingGap), 1)}; cờ tin cậy khi phản hồi &lt; ${R.minResponseRate}% (chuẩn Chapter 2) và cảnh báo đỏ khi &lt; ${R.warnResponseRate}%; cờ trọng số khi hai cách tính điểm chênh ≥ 0,1. Dữ liệu không có danh sách chờ, nên nhu cầu thật có thể cao hơn sĩ số; đây là gợi ý mô tả, không thay quyết định.</p></details></div></section>`;
    }
    const CHAPTER2_CHANGES = [
        ['Fig. 2.1 · Số SV mỗi lớp (cột + đường TB)', 'Chỉ cho biết lớp đông hay vắng, không cho biết lớp đã đầy phòng chưa; khi một kỳ có nhiều lớp, các cột chen chúc khó đọc.', 'Danh sách thanh đo (meter) từng lớp: sĩ số / sức chứa, vạch 90% và 100%, màu kèm chữ "Gần đầy", "Vượt sức chứa". Kỳ có 1 hay 6 lớp đều đọc như nhau.'],
        ['Fig. 2.2–2.3 · Đăng ký và số lớp theo năm (2 biểu đồ cột)', 'Gộp theo năm làm mất sụt giảm giữa các kỳ; tách hai biểu đồ nên không thấy số SV của từng lớp; không có % tăng/giảm và mốc so sánh.', 'Một biểu đồ cột theo học kỳ, mỗi cột chia đoạn theo từng lớp (thấy cả tổng SV, số lớp và sĩ số mỗi lớp), nhãn ▲▼ %, đường TB một môn của khoa.'],
        ['Fig. 2.4 · Điểm tổng thể từng lớp (cột từ 0, đích 5,0)', 'Cột bắt đầu từ 0 trên thang 1–5 làm chênh lệch gần như không thấy; không có benchmark; trung bình gộp để lớp đông che lớp vắng.', 'Chấm từng lớp (to theo số phiếu) quanh đường trung bình môn, kèm đường khoa và toàn trường; chấm rỗng khi phản hồi < 50%; cảnh báo khi các lớp chênh ≥ 0,5 điểm.'],
        ['Fig. 2.5 · Dot plot từng câu', 'Benchmark khoa/trường gồm cả chính môn đang xét; hai sắc xám chỉ được giải thích trong lời văn; không có số phiếu.', 'Benchmark loại trừ môn đang xét, legend trên biểu đồ, cột chênh lệch tô màu theo ngưỡng ±0,3, cột số phiếu, nhãn câu hỏi xuống dòng.'],
        ['Cách lấy trung bình (cả sách lẫn bản cũ)', 'Trung bình gộp theo phiếu: kỳ hoặc lớp đông phiếu chi phối điểm, môn nhiều lớp chi phối benchmark.', 'Bộ lọc "Cách tính điểm": theo phiếu hoặc mỗi lớp như nhau (áp cho KPI, biểu đồ và benchmark); cờ cảnh báo khi hai cách chênh ≥ 0,1.'],
        ['Màu xanh đánh dấu kỳ gần nhất', 'Ý nghĩa màu nằm trong tiêu đề, người xem dễ bỏ sót.', 'Mọi biểu đồ có legend riêng; màu cảnh báo luôn đi kèm ký hiệu hoặc chữ.'],
        ['Course load giảng viên (trang 40)', 'Sách nêu nhu cầu theo dõi course load nhưng không có biểu đồ so sánh giữa các giảng viên trong khoa.', 'Mỗi giảng viên một hàng, mỗi lớp một ô; ô xanh là lớp của môn đang xem, kèm số SV và số môn.'],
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
        const scoped = courseRows.filter(r => f.instructor_id === 'all' || r.instructor_id === f.instructor_id);
        const semesters = [...new Map(scoped.map(r => [r.semester_id, r])).values()].sort((a, b) => a.semester_order - b.semester_order);
        if (f.period !== 'recent' && !semesters.some(r => r.semester_id === f.period)) f.period = semesters[semesters.length - 1].semester_id;
        const periodRows = f.period === 'recent' ? semesters.slice(-2) : semesters.filter(r => r.semester_id === f.period);
        const periodIds = periodRows.map(r => r.semester_id), periodLabel = periodRows.map(r => r.semester_label).join(' + ');
        const globalPeriodRows = f.period === 'recent' ? allCourseSemesters.slice(-2) : allCourseSemesters.filter(r => r.semester_id === f.period);
        const globalPeriodIds = globalPeriodRows.length ? globalPeriodRows.map(r => r.semester_id) : periodIds;
        const globalPeriodLabel = globalPeriodRows.length ? globalPeriodRows.map(r => r.semester_label).join(' + ') : periodLabel;
        const comparison = scoped.filter(r => periodIds.includes(r.semester_id));
        const trend = A.courseTrend(s, D.demo.survey, {course_id: f.course_id, instructor_id: f.instructor_id}, {weight});
        const highlight = trend.map((r, i) => periodIds.includes(r.semester_id) ? i : -1).filter(i => i >= 0);
        const questions = A.surveyComparison(D.demo.survey, comparison, {excludeCourseIds: [f.course_id], weight});
        const overall = questions.find(q => q.question_id === 'OVERALL') || {};
        /* Sensitivity to section size: how much the score moves between the two averaging rules. */
        const pooledScore = A.courseRating(comparison, 'response'), sectionScore = A.courseRating(comparison, 'section');
        const weightGap = pooledScore !== null && sectionScore !== null ? sectionScore - pooledScore : null;
        /* Opening or merging sections is a course-level decision, so the signal always pools every instructor of the course. */
        const courseTrendAll = f.instructor_id === 'all' ? trend : A.courseTrend(s, D.demo.survey, {course_id: f.course_id, instructor_id: 'all'}, {weight});
        const courseComparison = courseRows.filter(r => periodIds.includes(r.semester_id));
        const courseOverall = f.instructor_id === 'all' ? overall : (A.surveyComparison(D.demo.survey, courseComparison, {excludeCourseIds: [f.course_id], weight}).find(q => q.question_id === 'OVERALL') || {});
        const signal = A.expansionSignal(courseTrendAll, courseComparison, courseOverall.faculty ?? null, weight);
        const kpiSignal = f.instructor_id === 'all' ? signal : A.expansionSignal(trend, comparison, overall.faculty ?? null, weight);
        const load = A.instructorLoad(s, f.faculty_id, periodIds, f.course_id);
        const grades = A.gradeComparison(D.demo.grades, comparison.map(r => r.section_id), f.faculty_id, periodIds, f.course_id);
        const gradeSeries = periodRows.map(sem => {const rows = A.gradeComparison(D.demo.grades, comparison.filter(r => r.semester_id === sem.semester_id).map(r => r.section_id), f.faculty_id, [sem.semester_id], f.course_id); return {label: sem.semester_label, rows, total: rows.reduce((t, r) => t + r.course_count, 0)};});
        const summary = A.summarize(comparison), gap = overall.target !== undefined ? overall.target - overall.faculty : null;
        const who = f.instructor_id === 'all' ? 'tất cả giảng viên' : instructors.find(([id]) => id === f.instructor_id)[1];
        const periodTrend = trend.filter(r => periodIds.includes(r.semester_id));
        currentExport = trend.map(({sections, ...r}) => ({data_classification: 'SYNTHETIC_DEMO_NOT_HUST', course_code: info.course_code, instructor_scope: who, rating_weight: weight, ...r}));
        currentExportName = 'course_metrics_' + info.course_code;
        const sectionTable = trend.flatMap(r => r.sections.map(sec => ({sem: r.semester_label, ...sec})));
        const DEMO_PRESETS = [
            {id: 'ec305', label: 'EC305 · Dưới chuẩn khoa', faculty_id: 'FAC02', course_id: 'CRS013', instructor_id: 'all', period: 'recent'},
            {id: 'cs204', label: 'CS204 · Sụt giảm sâu (-79%)', faculty_id: 'FAC01', course_id: 'CRS004', instructor_id: 'all', period: 'recent'},
            {id: 'cs101', label: 'CS101 · Quá tải >100%', faculty_id: 'FAC01', course_id: 'CRS001', instructor_id: 'all', period: '2024-2025-S2'},
            {id: 'en102', label: 'EN102 · Phản hồi thấp (<40%)', faculty_id: 'FAC03', course_id: 'CRS016', instructor_id: 'all', period: '2024-2025-S1'},
            {id: 'en203', label: 'EN203 · Phân hóa điểm D/F', faculty_id: 'FAC03', course_id: 'CRS018', instructor_id: 'all', period: 'recent'}
        ];
        const presetBar = `<div class="preset-bar" aria-label="Tình huống demo nhanh"><span class="preset-label">Tình huống nhanh:</span>${DEMO_PRESETS.map(p => {
            const active = f.course_id === p.course_id && f.period === p.period && f.instructor_id === 'all';
            return `<button type="button" class="preset-btn${active ? ' active' : ''}" data-preset="${p.id}" data-pfac="${p.faculty_id}" data-pcrs="${p.course_id}" data-pper="${p.period}">${esc(p.label)}</button>`;
        }).join('')}</div>`;
        const portfolio = A.coursePortfolio(s, D.demo.survey, globalPeriodIds, weight);
        const portfolioChart = (() => {
            const w = Math.max(520, chartWidth() - 44), h = 248, m = {l: 52, r: 28, t: 24, b: 38};
            const pw = w - m.l - m.r, ph = h - m.t - m.b;
            const xs = portfolio.map(c => c.yoy_pct).filter(v => v !== null && v !== undefined);
            const ys = portfolio.map(c => c.rating).filter(v => v !== null && v !== undefined);
            const xMin = Math.min(-55, Math.floor((Math.min(...xs, -15) - 5) / 10) * 10);
            const xMax = Math.max(25, Math.ceil((Math.max(...xs, 15) + 5) / 10) * 10);
            const yMin = Math.min(2.6, Math.floor((Math.min(...ys, 3) - 0.15) * 5) / 5);
            const yMax = Math.max(4.7, Math.min(5, Math.ceil((Math.max(...ys, 4.5) + 0.1) * 5) / 5));
            const sx = v => m.l + (Math.max(xMin, Math.min(xMax, v ?? 0)) - xMin) / (xMax - xMin) * pw;
            const sy = v => m.t + (yMax - Math.max(yMin, Math.min(yMax, v ?? 3.5))) / (yMax - yMin) * ph;
            const xGrid = [-50, -30, -15, 0, 15].filter(v => v >= xMin && v <= xMax).map(v => `<line x1="${sx(v).toFixed(1)}" x2="${sx(v).toFixed(1)}" y1="${m.t}" y2="${h - m.b}" stroke="${v === -15 ? '#e8b4ae' : '#eceef1'}" stroke-dasharray="${v === 0 ? '' : '3 3'}"/><text x="${sx(v).toFixed(1)}" y="${h - 16}" text-anchor="middle" fill="${v === -15 ? '#b3261e' : '#69717e'}" font-size="11">${v > 0 ? '+' + v : v}%</text>`).join('');
            const yGrid = [3.0, 3.5, 4.0, 4.5].filter(v => v >= yMin && v <= yMax).map(v => `<line x1="${m.l}" x2="${w - m.r}" y1="${sy(v).toFixed(1)}" y2="${sy(v).toFixed(1)}" stroke="#eceef1"/><text x="${m.l - 8}" y="${sy(v) + 4}" text-anchor="end" fill="#69717e" font-size="11">${v.toFixed(1)}</text>`).join('');
            const pts = portfolio.map(c => {
                const cx = sx(c.yoy_pct), cy = sy(c.rating), selected = c.course_id === f.course_id, isLow = c.flags.includes('low_response');
                const hasAlert = c.flags.includes('below_peers') || c.flags.includes('over_capacity') || isLow || c.signal_code === 'shrink';
                const r = selected ? 8.5 : hasAlert ? 6.8 : 5.2;
                const fill = selected ? (isLow ? '#ffffff' : '#0070c0') : (c.flags.includes('below_peers') || c.signal_code === 'shrink') ? '#b3261e' : c.flags.includes('over_capacity') ? '#d97706' : isLow ? '#ffffff' : '#64748b';
                const stroke = selected ? (isLow ? '#0070c0' : '#111827') : isLow ? '#b3261e' : '#ffffff';
                const tip = `${c.course_code} · ${c.course_name} (${c.faculty_name}) — Điểm TB: ${fmt(c.rating, 2)}/5 (so khoa ${signed(c.rating_gap, 2)}) · Biến động YoY: ${c.yoy_pct === null ? '—' : (c.yoy_pct >= 0 ? '+' : '−') + fmt(Math.abs(c.yoy_pct), 1) + '%'} · Lấp đầy: ${fmt(c.utilization, 1)}% · Phản hồi: ${fmt(c.response_rate, 1)}% · Nhấn để xem chi tiết`;
                return {c, cx, cy, r, selected, isLow, hasAlert, fill, stroke, tip, z: selected ? 2 : hasAlert ? 1 : 0};
            }).sort((a, b) => a.z - b.z);
            const placed = [], leaders = [], labelItems = [];
            for (const p of [...pts].filter(p => p.selected || p.hasAlert).sort((a, b) => b.z - a.z)) {
                const lw = p.c.course_code.length * 7.3;
                const cands = [
                    [p.r + 5, 4, 'start'], [-(p.r + 5), 4, 'end'],
                    [0, -(p.r + 6), 'middle'], [0, p.r + 14, 'middle'],
                    [p.r + 6, -(p.r + 6), 'start'], [-(p.r + 6), -(p.r + 6), 'end'],
                    [p.r + 6, p.r + 13, 'start'], [-(p.r + 6), p.r + 13, 'end'],
                    [0, -(p.r + 19), 'middle'], [0, p.r + 26, 'middle'],
                    [p.r + 16, -(p.r + 16), 'start'], [-(p.r + 16), -(p.r + 16), 'end'],
                    [p.r + 16, p.r + 23, 'start'], [-(p.r + 16), p.r + 23, 'end'],
                    [-(p.r + 24), 4, 'end'], [p.r + 24, 4, 'start']
                ];
                let best = null;
                for (const [dx, dy, anc] of cands) {
                    const lx = p.cx + dx, ly = p.cy + dy;
                    const x0 = anc === 'end' ? lx - lw : anc === 'middle' ? lx - lw / 2 : lx, x1 = x0 + lw, y0 = ly - 10.5, y1 = ly + 3.5;
                    let score = Math.hypot(dx, dy - 4) * 0.1;
                    if (x0 < m.l + 2 || x1 > w - m.r - 2 || y0 < 5 || y1 > h - m.b - 2) score += 10000;
                    for (const q of pts) if (q.cx + q.r > x0 && q.cx - q.r < x1 && q.cy + q.r > y0 && q.cy - q.r < y1) score += 1000;
                    for (const b of placed) if (x0 - 2 < b.x1 && x1 + 2 > b.x0 && y0 - 2 < b.y1 && y1 + 2 > b.y0) score += 1000;
                    if (!best || score < best.score) best = {lx, ly, anc, x0, x1, y0, y1, dx, dy, score};
                }
                placed.push(best);
                if (Math.hypot(best.dx, best.dy - 4) > p.r + 10) {
                    const tx = clamp(p.cx, best.x0, best.x1), ty = clamp(p.cy, best.y0, best.y1);
                    const ang = Math.atan2(ty - p.cy, tx - p.cx);
                    leaders.push(`<line x1="${(p.cx + Math.cos(ang) * (p.r + 1.5)).toFixed(1)}" y1="${(p.cy + Math.sin(ang) * (p.r + 1.5)).toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="#94a3b8" stroke-width="1"/>`);
                }
                labelItems.push(`<text class="halo portfolio-dot" data-label-course="${esc(p.c.course_code)}" x="${best.lx.toFixed(1)}" y="${best.ly.toFixed(1)}" text-anchor="${best.anc}" data-pick-course="${esc(p.c.course_id)}" data-pick-faculty="${esc(p.c.faculty_id)}" fill="${p.selected ? '#0070c0' : '#334155'}" font-size="11" font-weight="${p.selected ? 700 : 600}">${esc(p.c.course_code)}</text>`);
            }
            const circles = pts.map(p => `<g class="portfolio-dot" data-pick-course="${esc(p.c.course_id)}" data-pick-faculty="${esc(p.c.faculty_id)}"><title>${esc(p.tip)}</title><circle cx="${p.cx.toFixed(1)}" cy="${p.cy.toFixed(1)}" r="${p.r}" fill="${p.fill}" stroke="${p.stroke}" stroke-width="${p.selected ? (p.isLow ? 3 : 2.4) : 1.6}"/></g>`).join('');
            return `<div class="legend"><span><i class="lg-dot" style="--c:#0070c0"></i>Môn đang xem</span><span><i class="lg-dot" style="--c:#b3261e"></i>Dưới chuẩn / Giảm cầu ≥15%</span><span><i class="lg-dot" style="--c:#d97706"></i>Quá tải >100%</span><span><i class="lg-hollow" style="--c:#b3261e"></i>Phản hồi <50%</span><span><i class="lg-dot" style="--c:#64748b"></i>Ổn định</span></div>` +
                `<svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Tổng quan 20 học phần theo điểm đánh giá và biến động đăng ký" xmlns="http://www.w3.org/2000/svg">${xGrid}${yGrid}<text x="${m.l + pw / 2}" y="${h - 3}" text-anchor="middle" fill="#69717e" font-size="10.5">Biến động lượt đăng ký năm học gần nhất (YoY %)</text><text x="14" y="${m.t + ph / 2}" text-anchor="middle" fill="#69717e" font-size="10.5" transform="rotate(-90 14 ${m.t + ph / 2})">Điểm TB (1–5)</text>${leaders.join('')}${circles}${labelItems.join('')}</svg>` +
                `<p class="chart-hint">Mẹo (Overview first → Details on demand): Rê chuột vào chấm để xem tóm tắt, <strong>nhấn trực tiếp vào bất kỳ học phần nào</strong> để chuyển toàn bộ dashboard sang môn đó.</p>`;
        })();
        const portfolioBox = `<details class="card portfolio-card" ${state.portfolioOpen ? 'open' : ''} id="portfolio-details"><summary><span>Tổng quan toàn trường · Quét nhanh 20 học phần (${esc(globalPeriodLabel)})</span><span class="muted">${portfolio.filter(c => c.flags.length || c.signal_code !== 'hold').length} môn có cờ cần chú ý · Nhấn mở/thu gọn ▾</span></summary><div class="portfolio-body">${portfolioChart}</div></details>`;
        const taughtTrend = trend.filter(r => r.classes > 0);
        const firstTaught = taughtTrend[0], lastTaught = taughtTrend[taughtTrend.length - 1];
        const spanPct = firstTaught && lastTaught && firstTaught !== lastTaught && firstTaught.enrollments > 0 ? (lastTaught.enrollments - firstTaught.enrollments) / firstTaught.enrollments * 100 : null;
        const spanNote = spanPct !== null ? ` · ${taughtTrend.length} kỳ: ${fmt(firstTaught.enrollments)} → ${fmt(lastTaught.enrollments)} (${spanPct >= 0 ? '▲ ' : '▼ '}${fmt(Math.abs(spanPct), 0)}%)` : '';
        return hero('COURSE METRICS · BIG BOOK OF DASHBOARDS, CHAPTER 2', esc(info.course_code) + ' · ' + esc(info.course_name) + '<br><span class="hero-sub">được đánh giá ra sao so với khoa và toàn trường?</span>', 'Dành cho trưởng khoa: so sánh điểm đánh giá của môn (và của từng giảng viên) với các môn khác trong khoa và toàn trường, xem khối lượng giảng dạy, số sinh viên và xu hướng tăng/giảm để quyết định mở thêm hay giảm lớp.', 'SYNTHETIC DEMO', '2022–2025 · 6 học kỳ') +
            '<div class="synthetic-banner"><strong>DỮ LIỆU MÔ PHỎNG (seed 42), KHÔNG PHẢI DỮ LIỆU THẬT CỦA HUST.</strong> Dashboard chứng minh phương pháp; chỉ cần thay bảng nguồn bằng dữ liệu thật cùng cấu trúc.</div>' +
            presetBar +
            `<div class="filters">${courseSelect('faculty_id', 'KHOA', faculties)}${courseSelect('course_id', 'MÔN HỌC', courses)}${courseSelect('instructor_id', 'GIẢNG VIÊN', instructors, 'Tất cả giảng viên dạy môn này')}${courseSelect('period', 'KỲ SO SÁNH', [['recent', '2 kỳ khảo sát gần nhất'], ...semesters.slice().reverse().map(r => [r.semester_id, r.semester_label])])}${courseSelect('weight', 'CÁCH TÍNH ĐIỂM', [['response', 'Theo phiếu (mỗi SV như nhau)'], ['section', 'Mỗi lớp như nhau']])}<button class="button button-light" id="reset-course">Đặt lại</button></div>` +
            portfolioBox +
            `<div class="kpi-grid">` +
            statTile('Điểm đánh giá tổng thể', fmt(overall.target, 1), '/ 5', `<b class="${gap !== null && gap <= A.SIGNAL_RULES.ratingGap ? 'neg' : ''}">${signed(gap, 2)}</b> so với các môn khác trong khoa (${fmt(overall.faculty, 2)}) · toàn trường ${fmt(overall.institution, 2)} · ${WEIGHT_TEXT[weight]}`, sparkline(trend.map(r => r.rating), highlight, 2)) +
            statTile('Lượt sinh viên đăng ký', fmt(summary.enrollments), 'lượt', (kpiSignal && kpiSignal.yoy_pct !== null ? `Năm học ${esc(kpiSignal.last_year)}: <b class="${kpiSignal.yoy_pct <= A.SIGNAL_RULES.declinePct ? 'neg' : ''}">${kpiSignal.yoy_pct >= 0 ? '▲ ' : '▼ '}${fmt(Math.abs(kpiSignal.yoy_pct), 1)}%</b> so với ${esc(kpiSignal.prior_year)}` : 'Chưa đủ hai năm học để so sánh') + spanNote, sparkline(trend.map(r => r.classes ? r.enrollments : null), highlight)) +
            statTile('Lớp học phần', fmt(summary.classes), 'lớp', `Lấp đầy ${fmt(summary.capacity, 1)}% · ${kpiSignal ? kpiSignal.full_sections : 0} lớp ≥ ${A.SIGNAL_RULES.fullUtilization}% sức chứa`, sparkline(trend.map(r => r.classes || null), highlight)) +
            statTile('Tỷ lệ phản hồi khảo sát', fmt(summary.responseRate, 1), '%', `${fmt(summary.responses)} / ${fmt(summary.eligible)} SV · ${summary.responseRate >= A.SIGNAL_RULES.minResponseRate ? 'đạt ngưỡng 50% của Chapter 2' : summary.responseRate < A.SIGNAL_RULES.warnResponseRate ? '<b class="neg">cảnh báo thấp (&lt; 40%)</b> · dưới ngưỡng 50%' : '<b class="neg">dưới</b> ngưỡng 50% của Chapter 2'}`, sparkline(trend.map(r => r.response_rate), highlight, 1)) +
            `</div>` +
            decisionPanel(signal, periodLabel + (f.instructor_id === 'all' ? '' : ' · tính cho cả môn, mọi giảng viên'), weightGap) +
            `<div class="section-title"><div><h2>1 · Điểm đánh giá so với khoa và toàn trường</h2><p>Benchmark luôn tính trên các môn khác cùng kỳ, không gồm chính môn đang xem · cách tính: ${WEIGHT_TEXT[weight]}.</p></div></div>` +
            card('Điểm từng câu hỏi · ' + periodLabel, 'Fig. 2.5 cải tiến · ' + esc(who) + ' · thang 1–5', questionDotPlot(questions)) +
            `<div class="section-break"></div>` + card('Điểm từng lớp và trung bình môn qua các học kỳ', 'Fig. 2.4 cải tiến · giữ lọc giảng viên, bỏ lọc kỳ để thấy cả chuỗi', ratingChart(trend, weight)) +
            `<div class="section-title"><div><h2>2 · Số sinh viên, số lớp và tăng trưởng</h2><p>Biểu đồ đăng ký hiển thị cả 6 học kỳ; danh sách lấp đầy theo kỳ so sánh.</p></div></div>` +
            card('Lượt đăng ký theo học kỳ, chia theo lớp', 'Fig. 2.2–2.3 cải tiến · tăng/giảm so với kỳ trước và so với một môn trung bình của khoa', enrollmentChart(trend)) +
            `<div class="section-break"></div>` + card('Lấp đầy phòng từng lớp · ' + periodLabel, 'Fig. 2.1 cải tiến · mỗi lớp một thanh đo sĩ số so với sức chứa', capacityMeters(periodTrend)) +
            `<div class="section-title"><div><h2>3 · Khối lượng giảng dạy và kết quả học tập</h2><p>Cùng kỳ so sánh: ${esc(periodLabel)}.</p></div></div>` +
            card('Khối lượng giảng dạy trong ' + info.faculty_name + ' · ' + periodLabel, 'Course load (trang 40) · ' + (periodRows.length > 1 ? 'cộng ' + periodRows.length + ' kỳ, ' : '') + 'mỗi ô là một lớp học phần', instructorBlocks(load, f.instructor_id)) +
            `<div class="section-break"></div>` + card('Phân phối điểm chữ A–F · ' + periodLabel, 'Tỷ lệ % trên các đăng ký đã hoàn thành, mỗi kỳ một thanh · so với các môn khác trong khoa', gradeBars(gradeSeries, grades) + `<p class="muted small-note">Tổng ${fmt(grades.reduce((t, r) => t + r.course_count, 0))} SV đã hoàn thành trong ${esc(periodLabel)}. Tỷ lệ hoàn thành môn: ${fmt(summary.completion, 1)}% (hoàn thành gồm cả điểm F).</p>`) +
            tableDetails(trend, [{label: 'Học kỳ', render: r => esc(r.semester_label)}, {label: 'Lớp', number: true, render: r => r.classes}, {label: 'Lượt đăng ký', number: true, render: r => fmt(r.enrollments)}, {label: '% so kỳ trước', number: true, render: r => r.pct_change_vs_previous === null ? '—' : signed(r.pct_change_vs_previous, 1)}, {label: 'Lấp đầy', number: true, render: r => fmt(r.utilization, 1) + '%'}, {label: 'Phản hồi', number: true, render: r => fmt(r.response_rate, 1) + '%'}, {label: 'Điểm (theo phiếu)', number: true, render: r => fmt(r.rating_pooled, 2)}, {label: 'Điểm (mỗi lớp)', number: true, render: r => fmt(r.rating_per_section, 2)}, {label: 'Khoa (môn khác)', number: true, render: r => fmt(r.faculty_peer_rating, 2)}, {label: 'Toàn trường', number: true, render: r => fmt(r.institution_peer_rating, 2)}], 'Bảng số liệu theo học kỳ').replace('<details>', '<details class="compact-table">') +
            tableDetails(sectionTable, [{label: 'Học kỳ', render: r => esc(r.sem)}, {label: 'Lớp', render: r => esc(r.section_id)}, {label: 'Giảng viên', render: r => esc(r.instructor_name)}, {label: 'SV / chỗ', number: true, render: r => fmt(r.enrollments) + ' / ' + fmt(r.capacity)}, {label: 'Lấp đầy', number: true, render: r => fmt(r.utilization, 1) + '%'}, {label: 'Phiếu', number: true, render: r => fmt(r.responses) + ' / ' + fmt(r.eligible)}, {label: 'Điểm lớp', number: true, render: r => fmt(r.rating, 2)}], 'Bảng từng lớp học phần').replace('<details>', '<details class="compact-table">') +
            `<div class="section-title"><div><h2>Thay đổi so với Chapter 2</h2><p>Giữ cấu trúc và bảng màu của sách (xanh = môn/kỳ gần nhất, xám đậm = khoa, xám nhạt = toàn trường); đổi dạng biểu đồ ở những chỗ chưa phục vụ đúng câu hỏi.</p></div></div>` +
            card('Biểu đồ gốc → hạn chế → cải tiến', 'Đối chiếu theo mô tả Chapter 2 (trang 38–46) trong docs/handoff_to_bi.md', '<div class="compact-table changes-table">' + table(CHAPTER2_CHANGES.map(([a, b, c]) => ({a, b, c})), [{key: 'a', label: 'Trong sách'}, {key: 'b', label: 'Hạn chế khi dùng cho câu hỏi của trưởng khoa'}, {key: 'c', label: 'Cải tiến trên dashboard'}]) + '</div>');
    }
    const coverage = [
        ['Quy mô, học phần & số lớp', 'Có số tổng hợp', '41.581 sinh viên bậc đại học năm 2024–2025; 124 học phần và 809 lớp blended năm 2025. Chưa có danh sách lớp.'],
        ['Chất lượng & ngưỡng', 'Có 9 chỉ tiêu', 'So sánh được với ngưỡng báo cáo. Chưa có benchmark trung bình khoa theo từng câu khảo sát.'],
        ['Đánh giá môn–giảng viên', 'Chưa có', 'Cần mã lớp, mã môn, giảng viên, học kỳ và điểm từng câu hoặc tổng điểm/số phiếu.'],
        ['Tỷ lệ phản hồi từng lớp', 'Chưa có', 'Cần số người đủ điều kiện và số phiếu hợp lệ cùng phạm vi. 34% SCLS thuộc một khảo sát khác.'],
        ['Điểm & hoàn thành môn', 'Chưa có', 'Tốt nghiệp chương trình không thay thế hoàn thành môn hoặc phân phối điểm A–F.'],
        ['Lấp đầy phòng', 'Chưa có', 'Cần sức chứa phòng hoặc chỉ tiêu lớp, nêu rõ loại sức chứa; ghép đúng mã lớp và kỳ.']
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
        return hero('NGUỒN / PHẠM VI / BÀN GIAO', 'Mỗi con số<br>có một đường trở về nguồn.', 'Theo dõi phần dữ liệu đã có, phần cần bổ sung và điều kiện truy cập của từng nguồn. Dữ liệu tổng hợp, dữ liệu các trường khác và dữ liệu mô phỏng giữ các phạm vi độc lập.', 'Hồ sơ nguồn', D.meta.public_source_count + ' nguồn được ghi nhận') +
        `<div class="coverage-grid">${coverage.map(([title, status, description]) => `<article class="coverage-item">${pill(status, status === 'Chưa có' ? 'amber' : 'green')}<h3 style="margin-top:12px">${title}</h3><p>${description}</p></article>`).join('')}</div>` +
        `<div class="section-title"><div><h2>Danh mục nguồn</h2><p>Danh mục không đồng nghĩa tất cả file đã tải; trạng thái thể hiện ngay trong bảng.</p></div><span class="source-count">${rows.length} / ${D.sources.length} nguồn</span></div><div class="filters"><div class="filter"><label for="source-search">TÌM THEO TRƯỜNG, TIÊU ĐỀ HOẶC MÃ NGUỒN</label><input id="source-search" value="${esc(state.sourceSearch)}" placeholder="Ví dụ: HUST, HaUI, blended learning…" type="search"></div></div>` +
        card('Nguồn được sử dụng và đầu mối tìm thêm', 'Tình trạng trong đợt thu thập · xem giới hạn trước khi dùng', table(rows, [{label: 'Nguồn', render: r => `<a href="${urlSafe(r.source_url)}" target="_blank" rel="noopener">${esc(r.title)} ↗</a><div class="muted">${esc(r.institution)}</div>`}, {label: 'Trạng thái', render: r => `<span class="chip ${sourceStatus(r.status) === 'Đã thu thập bảng' ? 'ok' : 'missing'}">${sourceStatus(r.status)}</span>`}, {key: 'notes', label: 'Phạm vi / giới hạn'}])) +
        `<div class="section-title"><h2>Tải bộ bàn giao</h2></div><div class="download-list"><a class="button" href="downloads/Slide_Course_Metrics_Dashboard_IT5425.pptx" download>↓ Slide báo cáo (.pptx)</a><a class="button" href="downloads/Bao_cao_Course_Metrics_Dashboard_IT5425.docx" download>↓ Báo cáo đồ án (.docx)</a><a class="button button-light" href="downloads/hust_public_data.xlsx" download>↓ Dữ liệu thực · Excel</a><a class="button button-light" href="downloads/hust_public_data.sqlite" download>↓ SQLite</a><a class="button button-light" href="downloads/hust_data_request_templates.zip" download>↓ Mẫu xin dữ liệu HUST</a></div><div class="note section-break">Các bảng HUST bổ sung được kiểm tra từ văn bản báo cáo chính thức và bài công bố. Chưa tải byte PDF gốc; chưa hoàn thành đối chiếu hình ảnh PDF. Các kiểm tra số học và truy vết nguồn không thay thế bước đó.</div>`;
    }
    function render() {
        const focusId = document.activeElement?.id;
        document.getElementById('navigation').innerHTML = routes.map(([id, icon, label], i) => `${i === 1 ? '<div class="nav-divider"></div><p class="nav-label">PHỤ LỤC · DỮ LIỆU CÔNG KHAI</p>' : ''}<a href="#${id}" class="${state.view === id ? 'active' : ''}"${state.view === id ? ' aria-current="page"' : ''}><span class="nav-icon" aria-hidden="true">${icon}</span>${label}</a>`).join('');
        document.getElementById('breadcrumb').textContent = routes.find(r => r[0] === state.view)?.[2] || 'Course Metrics';
        document.getElementById('updated-at').textContent = '12.2026';
        main.innerHTML = ({course, overview, standards, graduates, reference, sources}[state.view] || course)();
        bindControls();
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
        document.querySelectorAll('[data-preset]').forEach(el => el.addEventListener('click', () => {
            state.course = {...state.course, faculty_id: el.dataset.pfac, course_id: el.dataset.pcrs, instructor_id: 'all', period: el.dataset.pper};
            render();
            toast('Đã chuyển sang tình huống: ' + el.textContent);
        }));
        document.querySelectorAll('[data-pick-course]').forEach(el => el.addEventListener('click', () => {
            state.course = {...state.course, faculty_id: el.dataset.pickFaculty, course_id: el.dataset.pickCourse, instructor_id: 'all'};
            render();
        }));
        document.getElementById('portfolio-details')?.addEventListener('toggle', event => {state.portfolioOpen = !!event.target.open;});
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
    }
    function showSources(id) {
        let ids = ['hust_annual_report_2023_standard5', 'HUST_2025_SUPERVISION', 'HUST_2025_STAFF_CONFERENCE'];
        let introduction = 'Dữ liệu HUST ở mức tổng hợp. Ngưỡng chuẩn công bố khác với trung bình khoa hoặc trường.';
        if (!id && state.view === 'reference') {
            ids = [state.reference === 'haui' ? 'haui_satisfaction_2023' : 'uit_teaching_2017_2018_s1'];
            introduction = 'Nguồn tham chiếu độc lập của ' + (state.reference === 'haui' ? 'HaUI' : 'UIT') + ', không phải dữ liệu HUST.';
        } else if (!id && state.view === 'graduates') {
            ids = ['hust_graduate_survey_2017', 'hust_political_studies_2023_2024', 'hust_scls_dialogue_2024'];
        } else if (!id && state.view === 'course') {
            ids = [];
            introduction = 'SYNTHETIC DEMO · trường mô phỏng, seed 42. Các bảng demo do mã trong repository sinh ra, không phải số liệu HUST và không có nguồn khảo sát thực tế.';
        }
        const rows = id ? D.sources.filter(r => r.source_id === id) : D.sources.filter(r => ids.includes(r.source_id));
        document.getElementById('source-content').innerHTML = `<p>${esc(introduction)}</p><ul>${rows.map(r => `<li><a href="${urlSafe(r.source_url)}" target="_blank" rel="noopener">${esc(r.title)} ↗</a><br>${esc(r.notes || 'Xem phạm vi và kỳ báo cáo ngay trên biểu đồ.')}</li>`).join('')}</ul><p>Với nguồn công khai: chưa tải PDF gốc hoặc đối chiếu hình ảnh. Với dữ liệu mô phỏng: các kết quả chỉ kiểm chứng phương pháp.</p><a href="#sources" id="all-sources-link">Xem toàn bộ nguồn và phần còn thiếu →</a>`;
        document.getElementById('all-sources-link')?.addEventListener('click', () => document.getElementById('source-dialog').close());
        document.getElementById('source-dialog').showModal();
    }
    function downloadRows(rows, name) {
        if (!rows.length) {toast('Không có dữ liệu để xuất trong phạm vi này.'); return;}
        const classification = state.view === 'course' ?'SYNTHETIC_DEMO_NOT_HUST' : 'PUBLIC_REAL_SOURCE_RECORDS';
        const output = rows.map(r => ({data_classification: classification, ...r}));
        const columns = [...new Set(output.flatMap(Object.keys))];
        const cell = v => '"' + String(v ?? '').replaceAll('"', '""') + '"';
        const content = '\ufeff' + [columns.map(cell).join(','), ...output.map(r => columns.map(c => cell(r[c])).join(','))].join('\r\n');
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], {type: 'text/csv;charset=utf-8'})); a.download = name + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('Đã xuất ' + rows.length + ' dòng CSV theo phạm vi đang xem.');
    }
    function toast(message) {const el = document.getElementById('toast'); el.textContent = message; el.classList.add('visible'); setTimeout(() => el.classList.remove('visible'), 3000);}
    function readRoute() {
        const hash = location.hash.slice(1), [rawRoute, query = ''] = hash.split('?');
        const route = rawRoute === 'demo' ? 'course' : rawRoute; /* old links to the synthetic demo keep working */
        state.view = routes.some(r => r[0] === route) ? route : 'course';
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
    window.addEventListener('resize', () => {clearTimeout(resizeTimer); resizeTimer = setTimeout(() => {if (state.view === 'course' && Math.abs(main.clientWidth - lastWidth) > 30) {lastWidth = main.clientWidth; const y = window.scrollY; render(); window.scrollTo(0, y);}}, 150);});
    window.addEventListener('hashchange', readRoute);
    readRoute();
})();
