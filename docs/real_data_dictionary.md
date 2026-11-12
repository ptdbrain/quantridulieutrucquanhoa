# Từ điển dữ liệu công khai UCI 262

Áp dụng riêng cho `data/real/turkiye_student_evaluation/`.
Toàn bộ dữ liệu quan sát đến từ bản CSV đã lưu; nhãn tiếng Việt và khóa phiếu
được thêm khi chuẩn hóa. Định nghĩa gốc xem [UCI](https://archive.ics.uci.edu/dataset/262/turkiye+student+evaluation).

## Cột gốc và bảng phiếu chuẩn hóa

| Cột gốc | Cột chuẩn hóa | Ý nghĩa |
|---|---|---|
| `instr` | `instructor_id` | Mã giảng viên nguồn: 1, 2, 3; không có tên |
| `class` | `course_id` | Mã môn nguồn: 1–13; không phải mã lớp học phần |
| `nb.repeat` | `repeat_code` | Mã số lần học môn; giữ nguyên, quan sát 1, 2, 3; không tự trừ 1 hoặc suy ra lần học đầu |
| `attendance` | `attendance_code` | Mức chuyên cần dạng mã 0–4; không phải phần trăm, không tự gán các khoảng phần trăm |
| `difficulty` | `difficulty` | Mức khó cảm nhận 1–5; không phải điểm học tập hoặc điểm hài lòng |
| `Q1`–`Q28` | `q1`–`q28` | Điểm Likert nguyên 1–5; không tự gán nhãn chữ cho từng mức vì trang nguồn chỉ nêu miền giá trị |
| Không có | `dataset_id` | Nhãn nguồn cố định `uci_262` |
| Không có | `response_id` | Khóa kỹ thuật `UCI262_R000001`… theo thứ tự dòng; không phải mã người trả lời |
| Không có | `source_row_number` | Số dòng CSV tính cả header, từ 2; dùng truy vết |

Mức chi tiết `survey_responses.csv`: một dòng nguồn / lượt đánh giá.
Không có khóa sinh viên, ngày khảo sát, kỳ học, đơn vị khoa hoặc mã lớp.
Không suy ra những thông tin này từ vị trí dòng hoặc mã môn.

## Danh mục câu hỏi và bảng điểm dài

`survey_questions.csv` có `question_code`, `question_order`, `question_label_vi`,
`scale_min=1`, `scale_max=5` và `dataset_id`. Nhãn tiếng Việt là diễn giải để
hiển thị; giữ mã Q1–Q28 để đối chiếu nội dung gốc, không đổi thành năm câu demo.

`survey_ratings.csv` có `dataset_id`, `response_id`, `instructor_id`, `course_id`,
`question_code`, `rating`. Khóa là `(dataset_id, response_id, question_code)`.
Tổng số dòng bằng `5820 × 28 = 162960`. Đếm distinct `response_id` để đếm
phiếu; không xem số dòng điểm là số phiếu.

## Bảng BI

`bi_course_question_comparison.csv` có mức chi tiết giảng viên–môn–câu hỏi.

| Cột | Công thức / cách dùng |
|---|---|
| `response_count` | Số dòng nguồn trong cặp giảng viên–môn; mỗi phiếu có đủ 28 điểm |
| `rating_sum` | Tổng điểm của câu hỏi trong nhóm |
| `avg_rating` | `rating_sum / response_count` |
| `sample_rating_sum`, `sample_rating_count` | Tổng điểm và số điểm của cùng câu hỏi trên toàn bộ mẫu công bố |
| `sample_benchmark` | `sample_rating_sum / sample_rating_count`; bao gồm nhóm đang so sánh; không đại diện toàn trường |
| `diff_vs_sample` | `avg_rating - sample_benchmark` |
| `question_order` | Số 1–28, dùng sắp xếp câu hỏi |

`bi_course_overview.csv` có mức chi tiết giảng viên–môn. `response_count`
là số phiếu, `rating_count` là số điểm (`response_count × 28`), `rating_sum`
là tổng điểm, `avg_rating_all_items = rating_sum / rating_count`, và
`avg_difficulty` là trung bình mức khó cảm nhận. Khi gộp nhóm, tính từ tổng
tử số và mẫu số thay vì trung bình không trọng số của các trung bình nhóm.
Không tính trung bình mã `course_id`, `instructor_id` hoặc `repeat_code`.
