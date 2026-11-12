# Dữ liệu khảo sát thực đã thu thập

**Bổ sung dữ liệu Việt Nam:** đã xác minh 23 nguồn và trích 1.537 dòng số liệu
tổng hợp từ 5 trường, kèm 407 dòng so sánh BI. Xem
[`vietnam/README.md`](vietnam/README.md) để dùng các bảng Bách khoa Hà Nội,
Công nghiệp Hà Nội, UIT, Khoa học Tự nhiên ĐHQG TP.HCM và Luật Hà Nội.
Danh mục ghi rõ nguồn đã thu thập, mới tìm thấy hoặc cần tài khoản.

Bộ dữ liệu chính: **Turkiye Student Evaluation**, khảo sát từ Đại học Gazi,
Ankara, Thổ Nhĩ Kỳ, được công bố trên UCI năm 2013. Đây là dữ liệu nghiên cứu
công khai đã mã hóa giảng viên và môn học, không chứa tên hoặc mã sinh viên.
Năm công bố không được dùng làm năm học hay thời điểm trả lời khảo sát.

## Kết quả thu thập

| Nội dung kiểm tra từ file | Kết quả |
|---|---:|
| Phiếu / dòng khảo sát | 5.820 |
| Cột dữ liệu gốc | 33 |
| Mã giảng viên / mã môn | 3 / 13 |
| Cặp giảng viên–môn quan sát được | 14 |
| Câu hỏi Q1–Q28 | 28 |
| Điểm trả lời, thang nguyên 1–5 | 162.960 |
| Ô thiếu / điểm ngoài thang | 0 / 0 |
| Dòng có toàn bộ giá trị giống một dòng trước | 1.843, giữ nguyên |

Một dòng là một lượt đánh giá; không xác định được số sinh viên duy nhất.
Không loại các mẫu trả lời giống nhau khi thiếu khóa người trả lời.

## File để sử dụng

- [File nguồn](turkiye_student_evaluation/raw/turkiye-student-evaluation_generic.csv): đủ 5.820 dòng, giữ thứ tự và tên cột nguồn.
- [Phiếu khảo sát](turkiye_student_evaluation/processed/survey_responses.csv): bảng rộng, tên cột chuẩn hóa.
- [Điểm theo câu hỏi](turkiye_student_evaluation/processed/survey_ratings.csv): bảng dài, mỗi dòng một phiếu–câu hỏi.
- [Danh mục câu hỏi](turkiye_student_evaluation/processed/survey_questions.csv): 28 nhãn tiếng Việt diễn giải từ nội dung nguồn, không phải bản dịch chính thức.
- [So sánh từng câu](turkiye_student_evaluation/bi_ready/bi_course_question_comparison.csv): 392 dòng, dùng cho dot plot theo giảng viên–môn–câu hỏi.
- [Tổng quan môn học](turkiye_student_evaluation/bi_ready/bi_course_overview.csv): 14 dòng, số phiếu và trung bình các câu trả lời.
- [Hồ sơ nguồn](turkiye_student_evaluation/provenance.json), [kiểm tra chất lượng](turkiye_student_evaluation/quality_report.json), [danh sách nguồn khảo sát](source_catalog.json).

## Nguồn và cách thu thập

Nguồn gốc: [UCI, DOI 10.24432/C5S02S](https://archive.ics.uci.edu/dataset/262/turkiye+student+evaluation).
Ghi công: Ernest Fokoue và Necla Gunduz (2013), *Turkiye Student Evaluation*,
UCI Machine Learning Repository, giấy phép **CC BY 4.0**.

File được thu thập từ [bản sao công khai](https://raw.githubusercontent.com/abishekarun/Student-Evaluation-dataset/master/turkiye-student-evaluation_generic.csv)
qua công cụ duyệt web do môi trường shell không kết nối DNS. Toàn bộ dòng
0–5820 được ghép lại theo chỉ số, kiểm tra nhất quán ở các đoạn chồng lặp và
chuẩn hóa xuống dòng LF. Đây không phải bản ZIP tải trực tiếp từ UCI;
chưa đối chiếu byte hoặc checksum với file chính thức. Checksum của bản lưu
được ghi trong hồ sơ nguồn và báo cáo chất lượng.

## Cách chuẩn bị lại và nhập BI

Từ thư mục `university-teaching-data/`, chạy:

```bash
python -m src.prepare_real_data
python -m unittest tests.test_real_data -v
```

Hai lệnh chỉ cần thư viện chuẩn Python. Lệnh đầu ghi lại các bảng trong bộ
thật này. Trong Power BI/Tableau, nhập hai file `bi_ready/`; dùng `response_count`
cho **số phiếu**, `avg_rating` cho điểm câu hỏi và `sample_benchmark` cho đường
tham chiếu. Các trung bình phải tính lại bằng `SUM(rating_sum)/SUM(rating_count)`;
ở bảng từng câu, `response_count` là số điểm hợp lệ cho câu đó. Không cộng
`response_count` qua 28 câu để đếm số phiếu. Benchmark lặp trên các dòng,
nên không cộng hoặc lấy trung bình qua nhiều câu để diễn giải một câu riêng.

## Phạm vi KPI

Tính được điểm đánh giá, phân phối điểm khảo sát, số phiếu theo môn/giảng viên
và chênh lệch với trung bình **mẫu đã công bố**. Trung bình tất cả 28 câu là
thống kê mô tả, không được trình bày như thang đo tổng hợp đã kiểm định.

Nguồn không có danh sách đăng ký, học kỳ, điểm học tập, khoa hay sức chứa.
Không tính tỷ lệ phản hồi, enrollment, số lớp học phần, tỷ lệ hoàn thành,
phân phối điểm học tập, xu hướng thời gian hoặc benchmark khoa/toàn trường.
Không ghép các trường từ bộ giả lập để gọi là dữ liệu thật.

Bộ này dùng luồng chuẩn bị riêng vì pipeline chính yêu cầu đủ mười bảng;
không đưa file này vào `data/raw/` rồi chạy `--mode existing` nguyên trạng.

## Nguồn Việt Nam đã tìm thấy

- [Sự hài lòng và kết quả học tập tại đại học tư thục](https://data.mendeley.com/datasets/hmp8vbyw5m/1): Mendeley Data, CC BY 4.0; đã xác minh trang nguồn, chưa tải/kiểm tra file.
- [Nhận thức và trải nghiệm đảm bảo chất lượng](https://data.mendeley.com/datasets/k4cbg4fz6t/2): 1.323 phiếu theo công bố, CC BY 4.0; đã xác minh trang nguồn, chưa tải/kiểm tra file. Khảo sát chất lượng cấp cơ sở, không thay thế đánh giá một môn cụ thể.

Các nguồn khác trường/nghiên cứu không có khóa nối chung; chỉ phân tích độc lập.
