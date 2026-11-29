# Thành viên 2 · Thiết kế và sử dụng dashboard

## Sản phẩm

Dashboard web tĩnh tại `hust-dashboard/dist/index.html`, mở trực tiếp bằng trình
duyệt và không cần cài thư viện hoặc kết nối CDN. **Course Metrics** (Chapter 2,
*The Big Book of Dashboards*) là trang mặc định vì nó trả lời đúng đề bài; các trang
dữ liệu công khai HUST/HaUI/UIT nằm trong nhóm "Phụ lục". Bộ trình chiếu nằm tại
`presentation.html`. Các file dùng đường dẫn tương đối để chuyển nguyên thư mục sang máy khác.

Sau khi sửa `hust-dashboard/site/`, chạy `node hust-dashboard/scripts/sync-site.mjs`
để chép sang `hust-dashboard/dist/` và `outputs/hust_delivery/dashboard/` (dùng lại
`data.js` đã build; khi bảng nguồn thay đổi thì chạy `python -m src.build_hust_delivery`).

## Cấu trúc trực quan

| Trang | Câu hỏi | Biểu đồ / thao tác | Phạm vi |
|---|---|---|---|
| **Course Metrics** | Môn (và giảng viên) được đánh giá ra sao so với khoa và toàn trường? Khối lượng giảng dạy, số SV, tăng/giảm? Nên mở thêm hay giảm lớp? | 4 stat tile có sparkline, thẻ gợi ý quyết định, dot plot từng câu, chấm từng lớp theo kỳ, cột đăng ký chia theo lớp, thanh đo lấp đầy, ô course load, thanh 100% A–F, bảng theo kỳ và theo lớp, bảng đối chiếu Chapter 2 | Trường mô phỏng seed 42, không phải HUST |
| Tổng quan HUST | Quy mô, hoạt động và chất lượng được công bố thế nào? | KPI cards, bullet chart, liên kết nguồn | Mỗi ô có kỳ riêng; không có bộ lọc năm chung gây trộn kỳ |
| Chất lượng & chuẩn | Chỉ tiêu nào đạt ngưỡng công bố? | Bullet chart 9 chỉ tiêu, lọc nhóm, bảng và CSV | HUST báo cáo 2023; ngưỡng chuẩn không phải trung bình khoa |
| Khảo sát tốt nghiệp | Phân phối việc làm và thu nhập của mẫu lịch sử? | Bar chart, chọn nội dung; số đếm và hai cách ghi tỷ lệ | HUST 2017; mẫu số riêng của từng nhóm |
| Tham chiếu Việt Nam / HaUI | Đơn vị so với trường ở cùng tiêu chí? | Dot plot, chọn đơn vị/lĩnh vực, chuỗi năm | HaUI 2021–2023; so sánh chỉ số cùng năm 2023 |
| Tham chiếu Việt Nam / UIT | Đăng ký, số lớp và tỷ lệ phản hồi? | Hai bar charts theo đơn vị tính; bảng tử/mẫu | UIT HKI 2017–2018; không nối với HUST |
| Nguồn & độ phủ | Mỗi số có thể truy xuất đến đâu? | Tìm nguồn, bảng tình trạng, ma trận dữ liệu, nút tải | Có phân biệt đã thu thập, mới tìm thấy và cần quyền |

## Design system

- Nền `#F6F6F4`, bề mặt `#FFFFFF`, chữ chính `#20242B`, chữ phụ `#69717E`.
- Đỏ `#A71930` nhận diện nhóm dữ liệu đang xem. Xám thể hiện tham chiếu và
  vạch đen thể hiện chuẩn. Xanh lá chỉ kết quả đối chiếu ngưỡng, không đánh giá
  chất lượng giảng viên theo suy đoán. Vàng dành cho phạm vi mô phỏng/thiếu dữ liệu.
- Dùng font hệ thống hỗ trợ tiếng Việt, không tải font ngoài. Tiêu đề 27–37 px,
  nội dung 11–14 px; nhãn biểu đồ có bảng số liệu để đọc đầy đủ.
- Card có đường viền mảnh, khoảng cách 16–24 px. Không dùng 3D, hai trục chung
  cho đơn vị khác nhau hoặc cắt trục phần trăm để phóng đại chênh lệch.
- Thanh điều hướng cố định trên desktop; chuyển thành hàng cuộn trên điện thoại.
  Nút và bộ lọc có focus, label; hộp nguồn dùng `dialog`, biểu đồ có mô tả và bảng.

## Cách đọc các biểu đồ

**HUST bullet:** chấm đỏ là giá trị, vạch đen là ngưỡng. Chỉ tiêu thôi học dùng
chiều ≤, hài lòng và tốt nghiệp dùng ≥. Riêng thay đổi quy mô có giá trị âm,
dùng miền −40 đến 20%, được ghi chú ngay dưới đồ thị. Khoảng cách thuận lợi
được tính theo chiều ngưỡng, không được xếp thành mức rủi ro tự động.

**HaUI dot plot:** đỏ là đơn vị, xám là chỉ số trường ở cùng câu và cùng năm.
Đường nối cho thấy chênh lệch điểm phần trăm. Chỉ số quy đổi khác tỷ lệ chọn mức
4+5; chênh lệch nhỏ chưa chứng minh ý nghĩa thống kê.

**UIT bars:** đăng ký và số lớp nằm ở hai biểu đồ riêng. Tổng phản hồi tính
`SUM(survey_count) / SUM(timetable_count) × 100`; không trung bình các tỷ lệ.
3.645/4.266 là mẫu số người học, tách khỏi 26.689/31.250 lượt theo môn.

**Course Metrics (Chapter 2):** bộ lọc Khoa → Môn → Giảng viên (tùy chọn) → Kỳ so
sánh (mặc định 2 kỳ khảo sát gần nhất, như sách) → Cách tính điểm. Bảng màu theo dạng
"nhấn mạnh" của sách (trang 44): xanh `#0070C0` cho môn đang xem và 2 kỳ gần nhất, xanh
nhạt cho kỳ trước, xám đậm `#595959` cho khoa, xám `#A6A6A6` cho toàn trường. Cam/đỏ chỉ
dùng cho cờ vận hành và luôn đi kèm ký hiệu hoặc chữ (● Gần đầy, ▲ Vượt sức chứa, ▼ giảm).
Mọi biểu đồ có legend riêng. Biểu đồ SVG được vẽ đúng bằng độ rộng card (vẽ lại khi đổi
cỡ cửa sổ), nên chữ giữ cỡ 11–13 px cùng thang với legend và bảng; các danh sách thanh đo
dùng HTML nên tự xếp dọc trên điện thoại.

**Dạng biểu đồ theo điều cần truyền tải:**

| Câu hỏi | Dạng | Vì sao |
|---|---|---|
| Con số chính hiện tại và xu hướng | Stat tile: số lớn + chênh lệch + sparkline 6 kỳ (kỳ so sánh tô xanh) | Một con số không cần biểu đồ cột; sparkline cho biết đang lên hay xuống |
| Môn so với khoa/trường ở từng câu (Fig. 2.5) | Dot plot: chấm xanh = môn, chấm xám đậm = khoa, vạch xám = toàn trường; cột điểm, chênh lệch (đỏ ≤ −0,3, xanh lá ≥ +0,3), số phiếu | So sánh vị trí trên thang 1–5; nhãn câu hỏi tự xuống dòng |
| Điểm qua các kỳ và độ đồng đều giữa các lớp (thay Fig. 2.4) | Chấm từng lớp (to theo số phiếu) quanh đường trung bình môn, kèm đường khoa và toàn trường; chấm rỗng khi phản hồi < 50% | Kỳ có 1 hay 6 lớp đều hiện đủ; lớp đông không che lớp vắng; ghi chú tự động khi các lớp chênh ≥ 0,5 điểm |
| Số SV, số lớp, tăng/giảm (gộp Fig. 2.2–2.3) | Cột theo học kỳ, mỗi cột chia đoạn theo lớp (khe trắng 2 px), nhãn tổng và ▲▼ %, đường TB một môn của khoa | Một hình thấy cả tổng SV, số lớp và sĩ số từng lớp; cột bắt đầu từ 0 |
| Lớp đã đầy phòng chưa (thay Fig. 2.1) | Danh sách thanh đo (meter list): sĩ số / sức chứa, vạch 90% và 100%, giữ giá trị > 100% | Mỗi lớp là một tỷ lệ so với giới hạn của chính nó; số hàng tự theo số lớp |
| Course load (trang 40) | Mỗi giảng viên một hàng, mỗi lớp một ô; ô xanh = lớp của môn đang xem | Đếm được số lớp bằng mắt, thấy ai gánh môn này |
| Phân phối điểm A–F | Thanh 100% chia đoạn A→F (thang phân kỳ: xanh A–B, xám C, cam D–F), mỗi kỳ một thanh + một thanh cho các môn khác trong khoa | So sánh cả phân phối trên cùng một trục; dùng tỷ lệ % vì quy mô môn và khoa khác nhau |

- **Benchmark loại trừ môn đang xét:** "Khoa" và "Toàn trường" là các môn *khác* cùng kỳ.
- **Cách tính điểm:** "Theo phiếu" cộng mọi điểm rồi chia số điểm (mỗi SV như nhau, lớp
  đông nặng hơn); "Mỗi lớp như nhau" lấy trung bình điểm của từng lớp. Benchmark dùng cùng
  quy tắc. Thẻ gợi ý gắn cờ khi hai cách chênh ≥ 0,1 điểm. Dòng "Tổng thể" của dot plot là
  điểm của cả 5 câu theo quy tắc đang chọn.
- **Thẻ gợi ý cho trưởng khoa:** luôn tính cho cả môn (mọi giảng viên). Mở thêm khi lấp đầy
  ≥ 90% và lượt đăng ký năm học không giảm; gộp/giảm khi giảm ≥ 15% so với năm học trước
  hoặc lấp đầy < 60%; còn lại giữ quy mô. Không có danh sách chờ nên nhu cầu thật có thể
  cao hơn sĩ số; đây là gợi ý mô tả, không thay quyết định. Ngưỡng nằm trong
  `SIGNAL_RULES` (`analytics.js`).
- Bảng số liệu theo học kỳ có cả hai cách tính điểm; bảng từng lớp liệt kê mọi lớp học phần.
- `render-check.mjs` kiểm tra cả 20 môn: mọi lớp đều có mặt trong biểu đồ đăng ký, biểu đồ
  điểm và danh sách lấp đầy, dù số lớp mỗi kỳ khác nhau.

Lấp đầy giữ nguyên giá trị trên 100%; không cắt ngưỡng. Không cộng sinh viên duy nhất qua môn.

## Demo và xuất

Nút “Xuất dữ liệu” xuất CSV của trang/phạm vi đang xem, kèm nhãn nguồn thật
hoặc `SYNTHETIC_DEMO_NOT_HUST`. Nguồn có thể mở từ từng card hoặc hộp thông tin.
Trang Nguồn có Excel/SQLite dữ liệu thật, slide và mẫu xin dữ liệu. Nút in dùng
cơ chế trình duyệt; PDF slide được bàn giao riêng để dùng ngay.

## Kiểm tra và giới hạn

Đã có kiểm thử số học JavaScript và kiểm tra kết xuất tĩnh của tất cả trang,
bộ lọc dữ liệu và các bảng xuất. Chrome không khởi động vì môi trường từ chối
socket, nên **chưa xác minh bố cục responsive, focus và click trên trình duyệt
thật**. Cần mở trên Chrome/Edge desktop và điện thoại khi nghiệm thu. Không
gọi biểu đồ xuất SVG là ảnh chụp trình duyệt; bộ slide ghi đúng phương pháp đó.
