# Dữ liệu thực từ các đại học Việt Nam

Đợt thu thập ngày **11/11/2026** xác minh **23 nguồn Việt Nam** và lưu được
**1.537 dòng số liệu tổng hợp từ 5 trường**, kèm **407 dòng so sánh BI** được
tính từ các bảng đã thu thập. Đây là số dòng thống kê, không phải số sinh viên
hay số phiếu cá nhân. Các nguồn thuộc những nghiên cứu độc lập.

## File đã thu thập

| Trường | File | Dòng | Nội dung |
|---|---|---:|---|
| Bách khoa Hà Nội | [Phân phối khảo sát tốt nghiệp 2017](hust/processed/hust_2017_graduate_distributions.csv) | 38 | Số lượng và tỷ lệ theo việc làm, thu nhập, giới tính |
| Bách khoa Hà Nội | [Chỉ tiêu công bố 2020–2024](hust/processed/hust_2020_2024_public_metrics.csv) | 5 | Điểm hài lòng LLCT, người học B-learning, khảo sát SCLS |
| Công nghiệp Hà Nội | [Chỉ tiêu cấp trường 2023](haui/processed/haui_2023_institution_metrics.csv) | 44 | 37 tiêu chí, 6 lĩnh vực, 1 chỉ tiêu chung |
| Công nghiệp Hà Nội | [Chỉ tiêu theo đơn vị và năm](haui/processed/haui_2021_2023_unit_metrics.csv) | 1.408 | 11 đơn vị; 2021–2023, riêng một trung tâm chỉ có 2022–2023 |
| Công nghệ Thông tin, ĐHQG TP.HCM | [Phản hồi theo đơn vị](uit/processed/uit_2017_2018_s1_participation_by_unit.csv) | 9 | Mẫu số theo TKB và số phiếu khảo sát HKI 2017–2018 |
| Công nghệ Thông tin, ĐHQG TP.HCM | [Phản hồi theo loại môn](uit/processed/uit_2017_2018_s1_participation_by_type.csv) | 3 | Số môn, lớp, giảng viên và lượt khảo sát theo loại môn |
| Công nghệ Thông tin, ĐHQG TP.HCM | [Người học tham gia khảo sát](uit/processed/uit_2017_2018_s1_student_participation.csv) | 1 | 3.645 / 4.266 sinh viên, khác mức chi tiết với phiếu theo môn |
| Khoa học Tự nhiên, ĐHQG TP.HCM | [Hài lòng dịch vụ hỗ trợ 2023](hcmus/processed/hcmus_2023_support_satisfaction.csv) | 9 | Điểm/tỷ lệ theo nhóm người trả lời |
| Luật Hà Nội | [Phân phối hài lòng thư viện 2025](hlu/processed/hlu_2025_library_distributions.csv) | 20 | Năm nội dung × bốn mức hài lòng, có số đếm |

Bảng BI riêng: [So sánh 37 tiêu chí giữa 11 đơn vị và trường HaUI năm 2023](haui/bi_ready/bi_haui_2023_unit_comparison.csv)
gồm 407 dòng. Không cộng bảng này vào 1.537 dòng thu thập để tính số quan sát mới.

## Dùng ngay cho dashboard

**Dot plot / bullet chart:** nhập bảng BI HaUI, lọc `indicator_id` và
`unit_id`, dùng `reported_satisfaction_index_pct` so với
`institution_benchmark_index_pct`; `diff_vs_institution_pp` là chênh lệch
điểm phần trăm. Đây là chỉ số đánh giá dịch vụ giáo dục theo đơn vị,
không phải điểm giảng viên hay môn cụ thể.

**Xu hướng:** dùng bảng HaUI theo đơn vị–năm–tiêu chí. Không cộng các chỉ số
phần trăm. Các đơn vị sáp nhập có lịch sử được báo cáo tính lại: Trường
Ngoại ngữ - Du lịch và Trường Cơ khí - Ô tô không có cấu trúc giữ nguyên qua
tất cả các năm. Chưa có số phiếu từng đơn vị để tính lại trung bình có trọng số.

**Response rate:** dùng một trong hai bảng UIT theo đơn vị hoặc loại môn:
`SUM(survey_count) / SUM(timetable_count) * 100`. Cả hai bảng biểu diễn cùng
tập tổng hợp 26.689 / 31.250 lượt; không nối chéo hoặc cộng hai bảng.
Bảng người học 3.645 / 4.266 dùng mẫu số sinh viên, phải trình bày riêng.

## Quy tắc đọc dữ liệu

- HaUI giữ ba số khác nhau: điểm trung bình 1–5, chỉ số hài lòng quy đổi %, và tỷ lệ chọn mức 4+5. Ví dụ chỉ tiêu chung năm 2023 lần lượt là **4,19; 83,83%; 80,62%**. Không gọi hai tỷ lệ này bằng cùng một tên.
- Điểm hài lòng HUST **3,4/4** chỉ thuộc phạm vi học phần lý luận chính trị năm học 2023–2024, thiếu số phiếu. Không gọi là điểm toàn trường hoặc chuyển thẳng sang thang 1–5.
- Tỷ lệ 34% của khảo sát SCLS là số công bố đã làm tròn; không suy ngược thành tổng sinh viên chính xác.
- HUST 2017 có tổng số đếm khác nhau ở từng nhóm câu hỏi. Giữ tỷ lệ nguồn và tỷ lệ tự tính ở hai cột riêng; không ép tỷ lệ nguồn cộng đúng 100%.
- HCMUS không nêu rõ thang tối đa hoặc mẫu số trong tài liệu trích; các trường này để trống. HLU có mẫu số riêng theo nội dung, không phải tổng số sinh viên trường.
- `source_id` là khóa vào danh mục nguồn; `source_pdf_page` tính từ 1 và bao gồm bìa. `source_browser_line` chỉ có giá trị truy vết trong lần trích xuất này.

## Truy xuất nguồn và kiểm tra

Mỗi dòng có URL nguồn. [Danh mục JSON](source_catalog.json) và
[danh mục CSV](source_catalog.csv) ghi rõ tình trạng của cả 23 nguồn, kể cả
nguồn mới tìm thấy hoặc cần tài khoản. [Hồ sơ thu thập](provenance.json)
ghi giới hạn kỹ thuật; [báo cáo kiểm tra](collection_validation.json) ghi
checksum và số dòng mỗi file.

Từ thư mục `university-teaching-data/`:

```bash
python -m src.validate_vietnam_data
```

Lệnh chỉ dùng thư viện chuẩn Python, kiểm tra 15 điều kiện và cập nhật báo cáo.
Số liệu được trích từ văn bản PDF/trang chính thức; **chưa lưu PDF gốc** vì
shell lỗi DNS. Chức năng chụp PDF cũng không hoạt động, nên chưa đối chiếu
bằng hình ảnh. Bảng số HaUI có [bản ghi các hàng số đã đọc](haui/source_numeric_tables.json)
để kiểm tra cách ánh xạ 44 chỉ tiêu và cột đơn vị–năm.

Xem thêm [đánh giá nguồn và hướng lựa chọn](../../../docs/vietnam_data_sources.md).
Bộ dữ liệu này không đáp ứng nguyên trạng mười bảng của pipeline chính.
