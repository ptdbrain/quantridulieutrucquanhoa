# Bổ sung nguồn HUST cho dashboard và thuyết trình

Ngày xác minh: 11/11/2026. Chỉ thu thập số liệu tổng hợp từ nguồn HUST chính thức;
không lấy danh sách hoặc thông tin định danh sinh viên.

## File bàn giao

- `hust_verified_metrics_unified.csv`: **22 dòng**, schema chung cho dashboard.
- `hust_2023_published_standard_thresholds.csv`: **9 chỉ tiêu** và ngưỡng đối chiếu.
- `hust_2024_2025_operating_metrics.csv`: **13 số liệu hoạt động** kèm phạm vi và quan hệ `eq`/`gt`.
- `provenance.json`: cách truy cập, loại nguồn và giới hạn.

## Kết quả quan trọng

Từ [Báo cáo thường niên HUST 2023](https://www.hust.edu.vn/uploads/sys/about/bao-cao-thuong-nien-2023.pdf), bảng Tiêu chuẩn 5, trang in 44–45:

| Chỉ tiêu | Công bố | Ngưỡng nguồn |
|---|---:|---:|
| Nhập học trung bình 3 năm | 91,8% | ≥50% |
| Thay đổi quy mô đào tạo 3 năm | −7,1% | ≥−30% |
| Thôi học | 4,3% | ≤10% |
| Thôi học đầu năm | 1,9% | ≤15% |
| Tốt nghiệp | 86,4% | ≥60% |
| Tốt nghiệp đúng hạn | 73,4% | ≥40% |
| Người học hài lòng giảng viên | 85,2% | ≥70% |
| Người tốt nghiệp hài lòng tổng thể | 76,6% | ≥70% |
| Việc làm đúng chuyên môn | 85,4% | ≥70% |

Đây là **ngưỡng chuẩn công bố**, không phải trung bình khoa/trường hay điểm
Likert. Đặc biệt tỷ lệ tốt nghiệp chương trình không được đổi tên thành tỷ lệ
hoàn thành môn học. Báo cáo ghi năm 2023 và đối chiếu chuẩn cơ sở giáo dục
đại học ban hành năm 2024; không tự gán các tỷ lệ này vào học kỳ cụ thể.

[Bài HUST ngày 29/04/2025](https://hust.edu.vn/vi/news/tin-tuc-su-kien/pho-chu-nhiem-uy-ban-van-hoa-va-xa-hoi-cua-quoc-hoi-bach-khoa-ha-noi-da-linh-hoat-tien-phong-de-co-cach-lam-moi-655422.html)
công bố quy mô bậc đại học **41.581** năm học 2024–2025, tăng **7.282**
(**21,2%**) so với 2020–2021. File giữ số quy mô 2024–2025 và hai chỉ tiêu tăng
được công bố; không tự tạo số liệu năm trung gian. Bài còn có 1.149 giảng viên,
850 giảng viên có bằng tiến sĩ và 42 chương trình được kiểm định quốc tế tính
đến cuối 2024. Các snapshot nhân sự chỉ gắn thời điểm bài báo, không giả định
cùng mốc với bảng 2023.

[Bài tổng kết năm 2025, đăng tháng 01/2026](https://hust.edu.vn/vi/news/tin-tuc-su-kien/hoi-nghi-dai-bieu-can-bo-vien-chuc-2025-nen-tang-cho-chu-ky-phat-trien-moi-655782.html)
công bố **124 học phần blended learning, 809 lớp, hơn 59.000 lượt người học**,
và **10.491 sinh viên chính quy nhập học mới**. Có thể dùng cho bar charts;
không đổi “lượt người học” thành sinh viên duy nhất và không gọi 809 là tổng
số lớp toàn HUST. 13 khóa E-learning trên MOOCs là một phạm vi khác.

## Cách đọc và giới hạn xác minh

Lần mở PDF trực tiếp đầu tiên bị giới hạn dung lượng; mở kết quả đã lập chỉ
mục sau đó thành công, đọc được **1.562 dòng văn bản**, bảng chuẩn ở dòng
1230. Chưa tải được byte PDF gốc. Chụp trang PDF vẫn lỗi cache, nên chưa
đối chiếu hình ảnh. Các dòng HTML dùng vị trí nguồn của lần duyệt này.

Hai giá trị 85,2 và 76,6 trong bài tin 2025 được diễn đạt như hài lòng với các
nhóm dịch vụ; trong bảng chuẩn 2023 chúng được đặt tên hài lòng giảng viên
và hài lòng người tốt nghiệp. File chuẩn giữ tên theo bảng báo cáo; không nối
hai phiên bản này thành một chuỗi thời gian hoặc coi là cùng câu hỏi khảo sát.

`value_relation=gt` nghĩa là “hơn”: hai dòng 94% và 59.000 phải hiển thị dấu
`>` hoặc chữ “hơn”, không dùng làm số chính xác. Không suy ra mẫu số từ tỷ lệ
làm tròn. Các tài liệu chưa cung cấp bảng theo môn–lớp–giảng viên–học kỳ,
điểm học tập hoặc sức chứa phòng.
