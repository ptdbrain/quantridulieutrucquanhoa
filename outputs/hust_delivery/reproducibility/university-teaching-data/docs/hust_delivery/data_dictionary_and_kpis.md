# Từ điển dữ liệu và KPI · bộ bàn giao HUST

## Bảng dữ liệu thực

| Bảng | Grain | Khóa / lưu ý |
|---|---|---|
| `hust_verified_metrics` | Một chỉ tiêu công bố với kỳ/phạm vi riêng | `metric_id`; 22 dòng, không cộng các chỉ tiêu |
| `hust_legacy_metrics` | Một chỉ tiêu trong bài công bố đã thu thập | `source_id + metric + period`; 5 dòng |
| `hust_graduate_distribution` | Một nhóm câu hỏi × phương án | `source_id + group_id + category_order`; 38 dòng |
| `haui_institution_metrics` | Một chỉ tiêu cấp trường năm 2023 | `indicator_id`; 44 dòng gồm câu hỏi/lĩnh vực/tổng thể |
| `haui_unit_year_metrics` | Đơn vị × năm × chỉ tiêu | 1.408 dòng; không có năm 2021 cho trung tâm Ô tô–ĐTLX |
| `haui_unit_comparison` | Đơn vị × câu hỏi năm 2023 | 407 dòng được tính từ hai bảng HaUI; không phải quan sát mới |
| `uit_participation_by_unit` | Một đơn vị × HKI 2017–2018 | 9 dòng; lượt môn là mẫu số |
| `uit_participation_by_type` | Một loại môn × HKI 2017–2018 | 3 dòng; cùng tổng với bảng đơn vị, không nối chéo |
| `uit_student_participation` | Một thống kê người học | 1 dòng, 3.645 / 4.266 người |
| `source_catalog` | Một hồ sơ nguồn | `source_id`; nguồn đã có dữ liệu và nguồn mới tìm thấy đều được ghi trạng thái |

## Cột HUST chuẩn hóa

- `value`: số công bố; `value_relation=eq` là số bằng, `gt` là cận dưới nghiêm.
- `unit`: `percent`, `students`, `people`, `courses`, `classes`,
  `programmes`, `learner_participations`; không trộn các đơn vị khi cộng.
- `period`: kỳ theo nguồn; dạng snapshot có nghĩa thời điểm bài công bố, không
  tự gán là cuối năm hoặc một học kỳ.
- `scope_vi`: đối tượng/phạm vi của số công bố.
- `threshold_value`, `comparison_operator`: ngưỡng và chiều đối chiếu; để trống
  nếu nguồn không có ngưỡng. `threshold_type=published_standard_threshold`
  khác benchmark trung bình khoa/trường.
- `scale_max`: mức tối đa đã biết; thiếu thì để trống, không tự đổi 1–4 thành 1–5.
- `source_url`, `source_page`, `evidence_method`, `source_id`, `note`: hồ sơ truy
  vết. Dòng HTML thuộc lần đọc nguồn, không phải số trang PDF.

Khoảng cách thuận lợi tới ngưỡng: với `>=`, lấy `value-threshold`; với `<=`,
lấy `threshold-value`. Đơn vị là điểm phần trăm nếu hai giá trị đều là %.
Không dùng khoảng cách giữa các chỉ tiêu khác nhau để tự xếp rủi ro.

## Công thức ở các góc nhìn khác

HaUI: `diff_vs_institution_pp = unit_index - institution_index`, ghép cùng
năm 2023 và cùng `indicator_id`. Benchmark lấy từ số công bố; không tái tính
trọng số khi chưa có số phiếu mỗi nhóm.

UIT: `SUM(survey_count)/SUM(timetable_count)*100`, chọn một cách phân nhóm.
Sinh viên tham gia sử dụng `participating_student_count/target_student_count`.

Phân phối khảo sát HUST: `reported_count/group_total_count*100`; giữ tỷ lệ
nguồn ở cột riêng vì có làm tròn và khác biệt giữa bảng/biểu đồ. Mẫu số là tổng
theo từng câu, không phải dân số toàn trường.

Mô phỏng: trung bình `SUM(rating_sum)/SUM(valid_rating_count)`; phản hồi
`SUM(valid_response_count)/SUM(survey_eligible_count)*100`; hoàn thành
`SUM(completed_count)/SUM(completion_eligible_count)*100`; lấp đầy
`SUM(valid_enrollment_count)/SUM(room_capacity)*100`. Giữ giá trị trên 100%.
Không xuất các bảng này vào Excel dữ liệu thực HUST.
