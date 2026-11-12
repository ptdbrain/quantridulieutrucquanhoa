# Thành viên 2 · Thiết kế và sử dụng dashboard

## Sản phẩm

Dashboard web tĩnh tại `hust-dashboard/dist/index.html`, mở trực tiếp bằng trình
duyệt và không cần cài thư viện hoặc kết nối CDN. Dữ liệu công khai HUST là trang
mặc định. Bộ trình chiếu nằm tại `presentation.html`. Các file dùng đường dẫn
tương đối để chuyển nguyên thư mục sang máy khác.

## Cấu trúc trực quan

| Trang | Câu hỏi | Biểu đồ / thao tác | Phạm vi |
|---|---|---|---|
| Tổng quan HUST | Quy mô, hoạt động và chất lượng được công bố thế nào? | KPI cards, bullet chart, liên kết nguồn | Mỗi ô có kỳ riêng; không có bộ lọc năm chung gây trộn kỳ |
| Chất lượng & chuẩn | Chỉ tiêu nào đạt ngưỡng công bố? | Bullet chart 9 chỉ tiêu, lọc nhóm, bảng và CSV | HUST báo cáo 2023; ngưỡng chuẩn không phải trung bình khoa |
| Khảo sát tốt nghiệp | Phân phối việc làm và thu nhập của mẫu lịch sử? | Bar chart, chọn nội dung; số đếm và hai cách ghi tỷ lệ | HUST 2017; mẫu số riêng của từng nhóm |
| Tham chiếu Việt Nam / HaUI | Đơn vị so với trường ở cùng tiêu chí? | Dot plot, chọn đơn vị/lĩnh vực, chuỗi năm | HaUI 2021–2023; so sánh chỉ số cùng năm 2023 |
| Tham chiếu Việt Nam / UIT | Đăng ký, số lớp và tỷ lệ phản hồi? | Hai bar charts theo đơn vị tính; bảng tử/mẫu | UIT HKI 2017–2018; không nối với HUST |
| Mô phỏng phương pháp | Dashboard đầy đủ theo đề bài hoạt động ra sao? | Enrollment, class count, dot plot, trend, grade distribution, capacity | Trường mô phỏng seed 42, không phải HUST |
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

**Mô phỏng:** bộ lọc giao nhau giữa năm, kỳ, khoa, môn và giảng viên. Tổng điểm
và số điểm quyết định trung bình. Benchmark khoa và trường lấy từ các lớp cùng
những học kỳ đang chọn, không lọc theo riêng môn/giảng viên mục tiêu; có bao gồm
nhóm mục tiêu. Nếu chọn nhiều khoa, tham chiếu khoa là tập các khoa đó. Chuỗi
xu hướng giữ bộ lọc năm/khoa/môn/giảng viên nhưng bỏ lọc học kỳ, có chú thích.

Phân phối A–F chỉ tính đăng ký đã hoàn thành, kể cả F. Lấp đầy giữ nguyên các
giá trị trên 100%; không cắt ngưỡng. Không cộng sinh viên duy nhất qua môn.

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
