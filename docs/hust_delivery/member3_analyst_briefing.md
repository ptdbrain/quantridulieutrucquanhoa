# Thành viên 3 · Phân tích nghiệp vụ và diễn giải

## Bài toán và phạm vi

Người dùng chính: trưởng khoa và cán bộ đảm bảo chất lượng; giảng viên là
người dùng khi được bổ sung dữ liệu cấp học phần. Mục tiêu hiện tại là đọc số
liệu công khai HUST đúng phạm vi, đối chiếu ngưỡng và xác định dữ liệu cần xin
thêm. Không xếp hạng giảng viên từ thống kê tổng hợp toàn đại học.

## Các phát hiện có thể trình bày

| Phát hiện | Bằng chứng | Diễn giải được | Không suy ra |
|---|---|---|---|
| Quy mô bậc đại học 41.581 năm 2024–2025 | Bài HUST 29/04/2025; nguồn nêu tăng 7.282, 21,2% so 2020–2021 | Quy mô tăng giữa hai mốc theo công bố | Không có chuỗi năm trung gian, nguyên nhân hoặc áp lực từng phòng |
| 124 học phần, 809 lớp, hơn 59.000 lượt blended năm 2025 | Tổng kết HUST 2025, đăng 01/2026 | Hoạt động blended có quy mô được công bố | Không gọi là tổng học phần/lớp toàn HUST hoặc số sinh viên duy nhất |
| 9 chỉ tiêu đáp ứng ngưỡng đối chiếu | Bảng Tiêu chuẩn 5, báo cáo thường niên 2023, trang in 44–45 | Đối chiếu theo chuẩn được báo cáo sử dụng | Không kết luận mọi khoa/môn đều đạt hoặc xu hướng tốt lên |
| Hài lòng giảng viên 85,2%, tốt nghiệp đúng hạn 73,4% | Cùng bảng, ngưỡng ≥70% và ≥40% | Khoảng cách đến ngưỡng lần lượt 15,2 và 33,4 đpt | Không so như cùng một chỉ tiêu hay cùng quần thể |
| Hài lòng người tốt nghiệp tổng thể 76,6% | Ngưỡng ≥70% theo bảng 2023 | Có khoảng cách 6,6 đpt tới ngưỡng | Không gọi là điểm dịch vụ hiện tại; bài tin khác có cách đặt tên khác |
| Mẫu việc làm 2017 có N=220, thu nhập N=212 | Số đếm trong phụ lục tốt nghiệp | Phân phối theo nhóm phản hồi lịch sử | Không suy ra việc làm/thu nhập sinh viên HUST hiện tại |
| HaUI CNTT Q26 thấp hơn chỉ số trường 0,69 đpt | 85,04% so 85,73%, cùng tiêu chí năm 2023 | Một ví dụ về câu hỏi cần điều tra thêm | Không kết luận nguyên nhân hoặc khác biệt thống kê; không gán HUST |
| UIT phản hồi theo lượt môn 85,40% | 26.689 / 31.250, HKI 2017–2018 | Có mẫu số nên tính lại tỷ lệ được | Không thay bằng số sinh viên hoặc nhân bản sang HUST |

Các nguồn HUST mới và cảnh báo khác biệt tên chỉ tiêu nằm trong
`data/real/vietnam/hust/research_extension/RESEARCH_MEMO.md`. Giữ các số có
`value_relation=gt` dưới dạng “hơn” hoặc dấu `>`. Không coi 94 hoặc 59.000 là
số chính xác để suy ngược số người hoặc mẫu số.

## Hành động đề xuất

1. **Đảm bảo chất lượng + đầu mối đào tạo:** chốt một đơn vị và các kỳ đã kết
   thúc; xin danh mục môn–lớp–giảng viên, đăng ký và khảo sát đã thay mã.
2. **Data Engineering:** xác minh grain, thang đo, phiên bản câu hỏi, điều kiện
   được khảo sát, trạng thái rút môn và thời điểm chốt. Đối chiếu số tổng với nguồn.
3. **BI:** chỉ mở drilldown giảng viên khi có khóa nối và phạm vi tương ứng.
   Thiếu sức chứa thì chưa công bố KPI lấp đầy; thiếu điểm thì chưa có phân phối A–F.
4. **Business Analyst:** xác định chênh lệch là mô tả hay có đủ mẫu số để đánh
   giá bất định; tham vấn đơn vị trước khi gắn nguyên nhân hoặc đề xuất can thiệp.

Các bước là lộ trình đề xuất, không phải yêu cầu đã gửi hoặc được HUST chấp thuận.

## Phân biệt với bản mô phỏng

Các tình huống CS204 giảm enrollment, EC305 dưới benchmark, lớp quá sức chứa
và điểm A–F lệch là kịch bản mô phỏng có chủ đích. Có thể demo để giải thích
năng lực sản phẩm, nhưng phải đọc nhãn mô phỏng trước và không dùng như insight
về HUST. Tài liệu `docs/analyst_briefing.md` cũ vẫn thuộc bộ mô phỏng.

## Khung bài nói

12 slide, khoảng 11 phút: thành viên 1 trình bày slide 1–4, thành viên 2 trình
bày 5–8, thành viên 3 trình bày 9–12 và dẫn Q&A. Mỗi slide có ghi chú đầy đủ trong
PowerPoint và bản Markdown. Chuyển lời phải chỉ rõ khi đổi từ HUST sang trường
tham chiếu và sang mô phỏng. Kết thúc bằng kết quả đã làm, giới hạn và đường
mở rộng; không tuyên bố đã có dữ liệu cá nhân mà nhóm chưa nhận.
