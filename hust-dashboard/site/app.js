(function () {
    'use strict';
    const D = window.HUST_DATA, A = window.HUSTAnalytics;
    const main = document.getElementById('main');
    const routes = [
        ['overview', '◫', 'Tổng quan HUST'], ['standards', '◎', 'Chất lượng & chuẩn'],
        ['graduates', '▤', 'Khảo sát tốt nghiệp'], ['reference', '◈', 'Tham chiếu Việt Nam'],
        ['demo', '⌁', 'Mô phỏng phương pháp'], ['sources', '⊞', 'Nguồn & độ phủ']
    ];
    const state = {view: 'overview', standardGroup: 'all', graduateGroup: 'job_alignment', reference: 'haui', referenceUnit: 'CNTT', referenceDomain: 'all', sourceSearch: '', demo: {academic_year: 'all', semester_id: '2024-2025-S2', faculty_id: 'FAC02', course_id: 'CRS013', instructor_id: 'all'}};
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
    function barChart(rows, {unit = '', title = '', color = '#a71930', labelWidth = 195, width = 640, heightPerRow = 36} = {}) {
        if (!rows.length) return '<div class="empty">Không có dữ liệu trong phạm vi đã chọn.</div>';
        const max = Math.max(...rows.map(r => r.value), 1), left = labelWidth, right = 80;
        const chartWidth = width - left - right, height = rows.length * heightPerRow + 38;
        const grid = Array.from({length: 5}, (_, i) => {const x = left + chartWidth * i / 4; return `<line x1="${x}" y1="5" x2="${x}" y2="${height - 26}" stroke="#eceef0"/><text x="${x}" y="${height - 8}" text-anchor="middle" fill="#8a929c" font-size="9">${fmt(max * i / 4, max < 10 ? 1 : 0)}</text>`;}).join('');
        const bars = rows.map((r, i) => {const y = 13 + i * heightPerRow; return `<g><title>${esc(r.label)}: ${r.relation === 'gt' ? 'hơn ' : ''}${fmt(r.value, r.digits || 0)} ${esc(unit)}</title><text x="0" y="${y + 13}" fill="#59616e" font-size="11">${esc(short(r.label, Math.floor(labelWidth / 6.7)))}</text><rect x="${left}" y="${y}" width="${chartWidth * r.value / max}" height="20" rx="2" fill="${r.color || color}"/><text x="${left + chartWidth * r.value / max + 9}" y="${y + 14}" fill="#343c47" font-size="11" font-weight="600">${r.relation === 'gt' ? '&gt; ' : ''}${fmt(r.value, r.digits || 0)}${esc(unit)}</text></g>`;}).join('');
        return `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title || 'Biểu đồ thanh')}" xmlns="http://www.w3.org/2000/svg"><title>${esc(title || 'Biểu đồ thanh')}</title>${grid}${bars}</svg>`;
    }
    function bullets(rows, title = 'Đối chiếu số công bố với ngưỡng chuẩn') {
        if (!rows.length) return '<div class="empty">Không có chỉ tiêu trong nhóm đã chọn.</div>';
        const width = 900, left = 335, plot = 400, height = rows.length * 55 + 35;
        return `<div class="legend"><span><i></i>Giá trị công bố</span><span><i class="tick"></i>Ngưỡng chuẩn trong báo cáo</span></div><svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg"><title>${esc(title)}</title>${rows.map((r, i) => {
            const negative = Number(r.threshold_value) < 0 || r.value < 0, min = negative ? -40 : 0, max = negative ? 20 : 100;
            const x = v => left + (v - min) / (max - min) * plot, y = 18 + i * 55;
            const pass = A.compareThreshold(r.value, r.threshold_value, r.comparison_operator);
            return `<g><title>${esc(r.label_vi)}: ${fmt(r.value, 1)}%; ngưỡng ${esc(r.comparison_operator)} ${fmt(r.threshold_value, 1)}%</title><text x="0" y="${y + 7}" fill="#424b58" font-size="11">${esc(short(r.label_vi, 49))}</text><text x="0" y="${y + 24}" fill="#9199a3" font-size="9">Chuẩn ${esc(r.comparison_operator)} ${fmt(r.threshold_value, 1)}%</text><rect x="${left}" y="${y}" width="${plot}" height="10" rx="4" fill="#eef0f2"/><rect x="${Math.min(x(0), x(r.value))}" y="${y}" width="${Math.abs(x(r.value) - x(0))}" height="10" rx="2" fill="#c5cbd3"/><line x1="${x(r.threshold_value)}" x2="${x(r.threshold_value)}" y1="${y - 6}" y2="${y + 17}" stroke="#2c333c" stroke-width="2"/><circle cx="${x(r.value)}" cy="${y + 5}" r="6" fill="#a71930"/><text x="${left + plot + 17}" y="${y + 10}" fill="#a71930" font-size="14" font-weight="600">${fmt(r.value, 1)}%</text><text x="${left + plot + 17}" y="${y + 27}" fill="${pass ? '#317461' : '#a16a22'}" font-size="9">${pass ? 'Đạt ngưỡng công bố' : 'Dưới yêu cầu ngưỡng'}</text></g>`;
        }).join('')}<text x="${left}" y="${height - 1}" fill="#9299a3" font-size="9">Thang 0–100%; riêng thay đổi quy mô dùng −40 đến 20%.</text></svg>`;
    }
    function dotPlot(rows, {max = 100, min = 65, labelWidth = 270, title = 'So sánh chỉ số'} = {}) {
        const width = 900, plot = 440, height = 35 + rows.length * 41;
        const x = v => labelWidth + (Math.max(min, Math.min(max, v)) - min) / (max - min) * plot;
        return `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg"><title>${esc(title)}</title>${[0, 1, 2, 3, 4].map(i => `<line x1="${labelWidth + plot * i / 4}" x2="${labelWidth + plot * i / 4}" y1="10" y2="${height - 25}" stroke="#eceef0"/><text x="${labelWidth + plot * i / 4}" y="${height - 7}" fill="#8a929c" font-size="10" text-anchor="middle">${fmt(min + (max - min) * i / 4, max <= 5 ? 1 : 0)}</text>`).join('')}${rows.map((r, i) => {
            const y = 20 + i * 41;
            return `<g><title>${esc(r.label)}: ${fmt(r.actual, 2)}; tham chiếu ${fmt(r.benchmark, 2)}${r.second === undefined ? '' : '; toàn trường ' + fmt(r.second, 2)}</title><text x="0" y="${y + 4}" fill="#58616f" font-size="11">${esc(short(r.label, Math.floor(labelWidth / 6.7)))}</text><line x1="${x(r.actual)}" y1="${y}" x2="${x(r.benchmark)}" y2="${y}" stroke="#c4cad3" stroke-width="2"/><circle cx="${x(r.benchmark)}" cy="${y}" r="5" fill="#9ca5b1"/>${r.second === undefined ? '' : `<line x1="${x(r.second)}" x2="${x(r.second)}" y1="${y - 7}" y2="${y + 7}" stroke="#222b35" stroke-width="2"/>`}<circle cx="${x(r.actual)}" cy="${y}" r="6" fill="#a71930"/><text x="${labelWidth + plot + 20}" y="${y + 4}" fill="#a71930" font-size="11" font-weight="600">${fmt(r.actual, 2)}</text><text x="${labelWidth + plot + 90}" y="${y + 4}" fill="#73808b" font-size="10">${r.actual - r.benchmark > 0 ? '+' : ''}${fmt(r.actual - r.benchmark, 2)}</text></g>`;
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
        `<div class="grid">${card('Đơn vị so với chỉ số cấp trường', '10 chênh lệch thấp nhất trong phạm vi lọc · chỉ số hài lòng quy đổi %', '<div class="legend"><span><i></i>Đơn vị</span><span><i class="square"></i>Chỉ số cấp trường</span><span>Chênh lệch: điểm phần trăm</span></div>' + dotPlot(lowest.map(r => ({label: r.indicator_id + ' · ' + r.indicator_label_vi, actual: r.reported_satisfaction_index_pct, benchmark: r.institution_benchmark_index_pct})), {min: 65, max: 100, title: 'So sánh HaUI năm 2023'}) + tableDetails(comparisons, [{key: 'indicator_id', label: 'Mã'}, {key: 'indicator_label_vi', label: 'Tiêu chí'}, {key: 'reported_satisfaction_index_pct', label: 'Đơn vị (%)', number: true}, {key: 'institution_benchmark_index_pct', label: 'Trường (%)', number: true}, {key: 'diff_vs_institution_pp', label: 'Chênh lệch (đpt)', number: true}]), 'haui_satisfaction_2023', 'HaUI · phụ lục 2–4')}${card('Chỉ số hài lòng chung qua các năm', esc(units.find(([id]) => id === state.referenceUnit)?.[1] || ''), lineChart(trends.map(r => ({label: String(r.survey_year), value: r.reported_satisfaction_index_pct})), 'Chỉ số hài lòng HaUI theo năm', '%') + '<div class="note">Giữ chuỗi lịch sử đã công bố. Một số đơn vị được sáp nhập và báo cáo tính lại số quá khứ. Không có số phiếu từng đơn vị để tái tính benchmark có trọng số.</div>', 'haui_satisfaction_2023')}</div>` +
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
    function demoSelect(key, label, options, allLabel) {
        return `<div class="filter"><label for="demo-${key}">${label}</label><select data-demo-filter="${key}" id="demo-${key}"><option value="all">${allLabel}</option>${options.map(([id, text]) => `<option value="${esc(id)}"${String(state.demo[key]) === String(id) ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></div>`;
    }
    function demo() {
        const s = D.demo.sections, f = state.demo;
        if (f.course_id !== 'all' && !s.some(r => r.course_id === f.course_id && (f.faculty_id === 'all' || r.faculty_id === f.faculty_id))) f.course_id = 'all';
        if (f.semester_id !== 'all' && !s.some(r => r.semester_id === f.semester_id && (f.academic_year === 'all' || r.academic_year === f.academic_year))) f.semester_id = 'all';
        const unique = (rows, id, label) => [...new Map(rows.map(r => [r[id], r[label]])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1])));
        const facultyScope = s.filter(r => f.faculty_id === 'all' || r.faculty_id === f.faculty_id);
        const courses = unique(facultyScope, 'course_id', 'course_code');
        const instructorScope = facultyScope.filter(r => f.course_id === 'all' || r.course_id === f.course_id);
        if (f.instructor_id !== 'all' && !instructorScope.some(r => r.instructor_id === f.instructor_id)) f.instructor_id = 'all';
        const selected = A.filterSections(s, f), summary = A.summarize(selected);
        const trendSource = A.filterSections(s, f, true);
        const semesters = unique(trendSource, 'semester_id', 'semester_label');
        const trend = semesters.map(([id, label]) => ({label: label.replace('202', '2').replace('202', '2'), value: A.sum(trendSource.filter(r => r.semester_id === id), 'valid_enrollment_count')}));
        const survey = A.surveyComparison(D.demo.survey, selected);
        const grades = A.gradeDistribution(D.demo.grades, selected);
        const enrollmentByCourse = unique(selected, 'course_id', 'course_code').map(([id, label]) => ({label, value: A.sum(selected.filter(r => r.course_id === id), 'valid_enrollment_count')})).sort((a, b) => b.value - a.value).slice(0, 10);
        const classesByCourse = unique(selected, 'course_id', 'course_code').map(([id, label]) => ({label, value: selected.filter(r => r.course_id === id).length})).sort((a, b) => b.value - a.value).slice(0, 10);
        const capacity = [...selected].sort((a, b) => b.capacity_utilization_pct - a.capacity_utilization_pct).slice(0, 10);
        currentExport = selected.map(r => ({data_classification: 'SYNTHETIC_DEMO_NOT_HUST', ...r})); currentExportName = 'synthetic_demo_sections';
        return hero('MÔ PHỎNG / KIỂM CHỨNG PHƯƠNG PHÁP', 'Toàn bộ cấu trúc<br>Course Metrics Dashboard.', 'Góc nhìn trình diễn đầy đủ biểu đồ và phép tính theo đề bài. Dữ liệu do chương trình sinh với seed 42, thuộc một trường mô phỏng; tên, lớp và kết quả không phải dữ liệu HUST.', 'SYNTHETIC DEMO', '2022–2025 · 6 học kỳ') +
        '<div class="synthetic-banner"><strong>DỮ LIỆU MÔ PHỎNG · KHÔNG PHẢI HUST.</strong> Các phát hiện dưới đây chỉ minh họa cách dashboard hoạt động.</div>' +
        `<div class="filters">${demoSelect('academic_year', 'NĂM HỌC', unique(s, 'academic_year', 'academic_year'), 'Tất cả năm')}${demoSelect('semester_id', 'HỌC KỲ', unique(s.filter(r => f.academic_year === 'all' || r.academic_year === f.academic_year), 'semester_id', 'semester_label'), 'Tất cả kỳ')}${demoSelect('faculty_id', 'KHOA', unique(s, 'faculty_id', 'faculty_name'), 'Tất cả khoa')}${demoSelect('course_id', 'MÔN HỌC', courses, 'Tất cả môn')}${demoSelect('instructor_id', 'GIẢNG VIÊN', unique(instructorScope, 'instructor_id', 'instructor_name'), 'Tất cả giảng viên')}<button class="button button-light" id="reset-demo">Đặt lại</button></div>` +
        `<div class="kpi-grid">${kpi('Lượt đăng ký hợp lệ', fmt(summary.enrollments), 'lượt', 'Các lớp khớp bộ lọc')}${kpi('Lớp học phần', fmt(summary.classes), 'lớp', 'Đếm mã lớp duy nhất')}${kpi('Điểm đánh giá trung bình', fmt(summary.rating, 2), '/5', 'Tổng điểm / số điểm hợp lệ')}${kpi('Tỷ lệ phản hồi', fmt(summary.responseRate, 2), '%', fmt(summary.responses) + ' / ' + fmt(summary.eligible))}</div>` +
        (selected.length ? `<div class="grid equal">${card('Enrollment theo môn', 'Top 10 môn trong phạm vi lọc · lượt đăng ký', barChart(enrollmentByCourse, {labelWidth: 110, title: 'Mô phỏng: enrollment theo môn'}))}${card('Số lớp học phần theo môn', 'Đếm các mã lớp đang hoạt động · không phải người học', barChart(classesByCourse, {labelWidth: 110, title: 'Mô phỏng: số lớp theo môn', color: '#8b96a6'}))}</div><div class="grid equal">${card('Đánh giá so với benchmark', 'Tính lại từ tổng điểm và số điểm; giữ benchmark trong cùng các học kỳ', '<div class="legend"><span><i></i>Nhóm đang chọn</span><span><i class="square"></i>Phạm vi khoa</span><span><i class="tick"></i>Toàn trường mô phỏng</span></div>' + dotPlot(survey.map(r => ({label: r.question_id === 'OVERALL' ? 'Tổng thể' : r.question_id + ' · ' + r.question_text, actual: r.target, benchmark: r.faculty, second: r.institution})), {min: 1, max: 5, labelWidth: 300, title: 'Mô phỏng: điểm và benchmark'}) + '<p class="muted" style="font-size:10px">Benchmark khoa gồm các khoa có lớp trong nhóm đang chọn, toàn bộ môn và giảng viên của các khoa đó. Benchmark có bao gồm nhóm mục tiêu.</p>')}${card('Xu hướng lượt đăng ký', 'Giữ năm, khoa, môn, giảng viên; bỏ lọc học kỳ để thấy chuỗi', lineChart(trend, 'Mô phỏng: xu hướng enrollment'))}</div><div class="grid equal">${card('Phân phối điểm học tập', 'Điểm chữ A–F · chỉ các đăng ký đã hoàn thành', barChart(grades, {labelWidth: 60, title: 'Mô phỏng: phân phối điểm học tập'}) + `<p class="muted" style="font-size:10px">Hoàn thành môn: ${fmt(summary.completion, 2)}%. Hoàn thành gồm cả điểm F; không đồng nghĩa đậu.</p>`)}${card('Lấp đầy phòng học', '10 lớp có tỷ lệ cao nhất trong phạm vi · không cắt giá trị trên 100%', barChart(capacity.map(r => ({label: r.section_id + ' · ' + r.course_code, value: Number(r.capacity_utilization_pct), digits: 1, color: r.capacity_utilization_pct > 100 ? '#a71930' : '#8c98a8'})), {unit: '%', labelWidth: 180, title: 'Mô phỏng: lấp đầy phòng học'}) + `<p class="muted" style="font-size:10px">Tổng lấp đầy: ${fmt(summary.capacity, 2)}% = tổng đăng ký / tổng sức chứa.</p>`)}</div>` : '<div class="card empty">Không có lớp khớp bộ lọc. Chọn lại môn, giảng viên hoặc học kỳ.</div>');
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
        `<div class="section-title"><h2>Tải bộ bàn giao</h2></div><div class="download-list"><a class="button" href="downloads/hust_public_data.xlsx" download>↓ Dữ liệu thực · Excel</a><a class="button button-light" href="downloads/hust_public_data.sqlite" download>↓ SQLite</a><a class="button button-light" href="downloads/hust_teaching_insights.pptx" download>↓ 12 slide · PowerPoint</a><a class="button button-light" href="downloads/hust_teaching_insights.pdf" download>↓ Slide PDF</a><a class="button button-light" href="downloads/hust_data_request_templates.zip" download>↓ Mẫu xin dữ liệu HUST</a><a class="button button-light" href="presentation.html">Mở trình chiếu →</a></div><div class="note section-break">Các bảng HUST bổ sung được kiểm tra từ văn bản báo cáo chính thức và bài công bố. Chưa tải byte PDF gốc; chưa hoàn thành đối chiếu hình ảnh PDF. Các kiểm tra số học và truy vết nguồn không thay thế bước đó.</div>`;
    }
    function render() {
        const focusId = document.activeElement?.id;
        document.getElementById('navigation').innerHTML = routes.map(([id, icon, label], i) => `${i === 4 ? '<div class="nav-divider"></div>' : ''}<a href="#${id}" class="${state.view === id ? 'active' : ''}"${state.view === id ? ' aria-current="page"' : ''}><span class="nav-icon" aria-hidden="true">${icon}</span>${label}</a>`).join('');
        document.getElementById('breadcrumb').textContent = routes.find(r => r[0] === state.view)?.[2] || 'Bách khoa Hà Nội';
        document.getElementById('updated-at').textContent = D.meta.updated;
        main.innerHTML = ({overview, standards, graduates, reference, demo, sources}[state.view] || overview)();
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
        document.querySelectorAll('[data-demo-filter]').forEach(el => el.addEventListener('change', () => {state.demo[el.dataset.demoFilter] = el.value; render();}));
        document.getElementById('reset-demo')?.addEventListener('click', () => {state.demo = {academic_year: 'all', semester_id: '2024-2025-S2', faculty_id: 'FAC02', course_id: 'all', instructor_id: 'all'}; render();});
        document.getElementById('source-search')?.addEventListener('input', event => {const position = event.target.selectionStart; state.sourceSearch = event.target.value; render(); const input = document.getElementById('source-search'); input.focus(); input.setSelectionRange(position, position);});
    }
    function showSources(id) {
        let ids = ['hust_annual_report_2023_standard5', 'HUST_2025_SUPERVISION', 'HUST_2025_STAFF_CONFERENCE'];
        let introduction = 'Dữ liệu HUST ở mức tổng hợp. Ngưỡng chuẩn công bố khác với trung bình khoa hoặc trường.';
        if (!id && state.view === 'reference') {
            ids = [state.reference === 'haui' ? 'haui_satisfaction_2023' : 'uit_teaching_2017_2018_s1'];
            introduction = 'Nguồn tham chiếu độc lập của ' + (state.reference === 'haui' ? 'HaUI' : 'UIT') + ', không phải dữ liệu HUST.';
        } else if (!id && state.view === 'graduates') {
            ids = ['hust_graduate_survey_2017', 'hust_political_studies_2023_2024', 'hust_scls_dialogue_2024'];
        } else if (!id && state.view === 'demo') {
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
        const classification = state.view === 'demo' ? 'SYNTHETIC_DEMO_NOT_HUST' : 'PUBLIC_REAL_SOURCE_RECORDS';
        const output = rows.map(r => ({data_classification: classification, ...r}));
        const columns = [...new Set(output.flatMap(Object.keys))];
        const cell = v => '"' + String(v ?? '').replaceAll('"', '""') + '"';
        const content = '\ufeff' + [columns.map(cell).join(','), ...output.map(r => columns.map(c => cell(r[c])).join(','))].join('\r\n');
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], {type: 'text/csv;charset=utf-8'})); a.download = name + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('Đã xuất ' + rows.length + ' dòng CSV theo phạm vi đang xem.');
    }
    function toast(message) {const el = document.getElementById('toast'); el.textContent = message; el.classList.add('visible'); setTimeout(() => el.classList.remove('visible'), 3000);}
    function readRoute() {
        const hash = location.hash.slice(1), [route, query = ''] = hash.split('?');
        state.view = routes.some(r => r[0] === route) ? route : 'overview';
        const params = new URLSearchParams(query);
        if (state.view === 'reference' && ['haui', 'uit'].includes(params.get('source'))) state.reference = params.get('source');
        render();
    }
    document.getElementById('export-view').addEventListener('click', () => downloadRows(currentExport, currentExportName));
    document.getElementById('source-button').addEventListener('click', () => showSources());
    document.getElementById('close-dialog').addEventListener('click', () => document.getElementById('source-dialog').close());
    document.getElementById('source-dialog').addEventListener('click', event => {if (event.target === event.currentTarget) event.currentTarget.close();});
    document.getElementById('print-button').addEventListener('click', () => window.print());
    window.addEventListener('hashchange', readRoute);
    readRoute();
})();
