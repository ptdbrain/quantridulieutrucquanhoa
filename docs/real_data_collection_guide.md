# Hướng dẫn thu thập dữ liệu thật cho dashboard đánh giá giảng dạy

Đã có một bộ khảo sát công khai được thu thập riêng tại
[`data/real/`](../data/real/README.md): 5.820 phiếu đánh giá từ Đại học Gazi.
Bộ này phù hợp phân tích khảo sát nhưng thiếu dữ liệu đăng ký, điểm học tập,
kỳ học và sức chứa để chạy đủ KPI của pipeline chính. Xem
[`real_data_dictionary.md`](real_data_dictionary.md) và hồ sơ nguồn trước khi dùng.
Hướng dẫn dưới đây áp dụng khi xin bổ sung dữ liệu từ nhà trường.

Đợt tìm kiếm Việt Nam bổ sung: xem [`vietnam_data_sources.md`](vietnam_data_sources.md)
và [`data/real/vietnam/`](../data/real/vietnam/README.md). Đã trích bảng tổng hợp
từ 5 trường; chưa có một bộ dữ liệu trường Việt Nam đủ cả mười bảng của
pipeline. Các báo cáo tổng hợp không được biến thành phiếu sinh viên giả.

## 1. Chốt phạm vi trước khi xin dữ liệu

Ghi rõ khoa, các môn học, lớp học phần, học kỳ và mục đích sử dụng dữ liệu. Có thể thử với một khoa và vài lớp trước, sau đó mở rộng khi đã nối được dữ liệu đăng ký với khảo sát.

- Muốn phân tích xu hướng: xin nhiều học kỳ liên tiếp; so sánh cùng kỳ giữa các năm cần có dữ liệu các năm tương ứng.
- Muốn so sánh môn với khoa: thu thập các môn thuộc phạm vi khoa đã chọn, ghi rõ mức độ bao phủ.
- Chỉ ghi benchmark toàn trường khi dữ liệu có phạm vi đủ đại diện cho trường; số liệu một khoa chưa phải benchmark toàn trường.
- Không cần đạt số dòng hoặc tái hiện các tình huống của bộ dữ liệu giả lập.

Sản phẩm bước này: một bản mô tả phạm vi, ví dụ “Các lớp học phần thuộc Khoa X trong hai học kỳ đã kết thúc, dùng để phân tích đăng ký, điểm và đánh giá môn học”.

## 2. Xin dữ liệu sẵn có từ nhà trường

Liên hệ giảng viên hướng dẫn hoặc đầu mối của khoa để xác định người có thể cung cấp các bản xuất dữ liệu phù hợp với mục đích bài tập. Ưu tiên bản xuất CSV/Excel có từng bản ghi; ảnh chụp dashboard và số trung bình tổng hợp không thay thế được dữ liệu chi tiết cho pipeline hiện tại.

| Đầu mối dự kiến | Dữ liệu cần đề nghị | Mức chi tiết |
|---|---|---|
| Phòng đào tạo / cán bộ quản lý đào tạo | Khoa, môn, học kỳ, lớp học phần, danh sách sinh viên đăng ký và trạng thái rút môn | Mỗi sinh viên trong mỗi lớp có một bản ghi đăng ký |
| Khoa / bộ môn | Giảng viên, khoa trực thuộc và phân công giảng dạy | Xác định giảng viên phụ trách từng lớp trong từng kỳ |
| Đầu mối quản lý điểm | Điểm tổng kết, trạng thái hoàn thành và quy tắc điểm đạt | Khớp mã sinh viên và mã lớp với danh sách đăng ký |
| Đầu mối quản lý phòng học | Sức chứa phòng được bố trí cho từng lớp | Ghi rõ sức chứa phòng hay chỉ tiêu tuyển vào lớp; hai khái niệm này có thể khác nhau |
| Phòng khảo thí / đảm bảo chất lượng | Nội dung câu hỏi, thang đo, phiên bản và kết quả từng phiếu khảo sát | Mỗi câu trả lời có mã phiếu, mã lớp và điểm đánh giá |

Xin toàn bộ danh sách đăng ký trong phạm vi đã chốt, kể cả người không trả lời khảo sát, đã rút môn hoặc chưa hoàn thành. Chốt thời điểm lấy số liệu và thời điểm xác định người đủ điều kiện khảo sát để giải thích đúng mẫu số tỷ lệ phản hồi.

Không cần tên, email, số điện thoại hay địa chỉ của sinh viên. Đề nghị đầu mối dữ liệu thay mã sinh viên bằng mã giả ổn định, dùng giống nhau trong bảng sinh viên, đăng ký và khảo sát. Bảng đối chiếu về danh tính do đầu mối dữ liệu giữ riêng. Mã giả vẫn có thể liên kết bản ghi, nên không gọi cách thu thập này là hoàn toàn ẩn danh. Tên giảng viên cũng có thể thay bằng nhãn ổn định khi trình bày.

### Mẫu nội dung đề nghị cung cấp dữ liệu

> Em đang thực hiện bài tập xây dựng dashboard phân tích giảng dạy và đánh giá môn học. Nhóm mong được nhận dữ liệu trong phạm vi [khoa, học kỳ, môn/lớp] để phân tích số lượt đăng ký, kết quả học tập, tỷ lệ phản hồi và điểm đánh giá môn học.
>
> Nhóm cần danh mục môn–lớp–giảng viên–học kỳ, danh sách đăng ký và điểm từng lớp, sức chứa phòng, cùng kết quả khảo sát nếu có. Định dạng mong muốn là CSV hoặc Excel, kèm giải thích các cột và quy tắc tính điểm. Mã sinh viên có thể được thay bằng mã giả nhất quán giữa các bảng; nhóm không cần thông tin liên hệ của sinh viên.
>
> Nếu chỉ cung cấp được một phần, kính mong thầy/cô cho biết phần dữ liệu có thể chia sẻ và giới hạn sử dụng để nhóm điều chỉnh phạm vi bài tập.

## 3. Nếu chưa có khảo sát, tổ chức khảo sát bổ sung

Thống nhất với giảng viên/khoa về lớp được khảo sát, thời điểm khảo sát, cách chuyển lời mời đến sinh viên và nội dung câu hỏi. Giữ nguồn dữ liệu này riêng với khảo sát chính thức của trường nếu phương pháp hoặc thời điểm khác nhau.

### Thiết kế biểu mẫu

Có thể dùng Google Forms hoặc Microsoft Forms. Tạo một biểu mẫu cho từng lớp hoặc một biểu mẫu có danh sách lớp để chọn. Một lần gửi chỉ đánh giá một lớp học phần, tránh nhầm giữa các lớp cùng môn.

Biểu mẫu gồm:

- Giới thiệu mục đích, phạm vi sử dụng, người tiếp cận kết quả và cách liên kết mã giả.
- Mã lớp học phần; học kỳ và môn được xác định từ mã lớp.
- Mã người trả lời do đầu mối dữ liệu cấp, khớp với mã giả trong danh sách đăng ký nếu cần chạy pipeline hiện tại.
- Năm phát biểu dưới đây, cùng một thang đánh giá và chiều điểm.
- Thời điểm gửi do nền tảng ghi nhận; mã phiếu có thể được tạo khi chuẩn hóa bản xuất.

| Mã | Nội dung gợi ý theo bộ demo hiện tại |
|---|---|
| Q1 | Nội dung môn học được trình bày rõ ràng, có cấu trúc logic. |
| Q2 | Giảng viên truyền đạt kiến thức hiệu quả và dễ hiểu. |
| Q3 | Phương pháp giảng dạy khuyến khích sự tham gia và tạo hứng thú. |
| Q4 | Tài liệu học tập và học liệu hỗ trợ tốt cho việc học. |
| Q5 | Hoạt động kiểm tra, đánh giá phản ánh đúng kết quả học tập. |

Thang gợi ý: **1 = Hoàn toàn không đồng ý; 2 = Không đồng ý; 3 = Trung lập; 4 = Đồng ý; 5 = Hoàn toàn đồng ý**. Nếu trường đã có bộ câu hỏi, dùng nội dung và nhãn thang đo thực tế rồi điều chỉnh cấu hình. Bộ năm câu demo chưa phải một công cụ khảo sát đã được kiểm định.

Cho phép bỏ qua câu không đánh giá được; nếu thêm lựa chọn “Không áp dụng”, giữ thành giá trị thiếu khi chuẩn hóa, không biến thành điểm 0 hoặc điểm trung lập. Không tự điền câu trả lời thiếu.

### Phát hành và chốt dữ liệu

1. Kiểm tra biểu mẫu và bản xuất với vài bản ghi thử; tách các bản ghi thử khỏi dữ liệu phân tích.
2. Nhờ đầu mối lớp chuyển biểu mẫu đến toàn bộ người đủ điều kiện trong lớp, thay vì chỉ một nhóm sinh viên quen biết.
3. Ghi ngày mở, ngày đóng và cách nhắc khảo sát thống nhất giữa các lớp.
4. Lưu nguyên bản xuất, đối chiếu người trả lời với danh sách đăng ký và ghi cách xử lý phiếu trùng; không chọn phiếu dựa trên điểm cao/thấp.
5. Báo cáo số người được mời, số phiếu hợp lệ và số câu được trả lời. Tỷ lệ phản hồi thấp cần được thể hiện khi diễn giải kết quả, không bổ sung phiếu giả.

Nếu khảo sát hoàn toàn ẩn danh và không có mã nối với đăng ký, vẫn có thể phân tích điểm theo lớp. Tuy nhiên, pipeline hiện tại kiểm tra mã sinh viên và loại phiếu trùng theo sinh viên–lớp, nên phải điều chỉnh trước khi nhập loại dữ liệu này. Không tự tạo mã sinh viên để giả lập việc đối chiếu.

## 4. Nhận, lưu và chuẩn hóa dữ liệu

Giữ bản xuất gốc riêng, ví dụ ngoài thư mục mã nguồn tại `nguon_goc/2026-11-10/`, để có thể đối chiếu. Ghi lại đơn vị cung cấp, ngày xuất, khoảng thời gian dữ liệu, phạm vi lớp, đơn vị tính, quy tắc điểm và các phần còn thiếu. Chỉ đưa bản đã thay mã và chuẩn hóa vào thư mục chạy ETL; không đưa bản chứa danh tính vào Git.

Chuyển tên cột nguồn sang các cột đích dưới đây. Có thể tách nhiều bảng từ cùng một bản xuất; không cần xin nhà trường cung cấp đúng mười file ngay từ đầu.

| File đích | Cột cần có |
|---|---|
| `faculties.csv` | `faculty_id`, `faculty_name`, `institution_id` |
| `instructors.csv` | `instructor_id`, `instructor_name`, `faculty_id` |
| `courses.csv` | `course_id`, `course_code`, `course_name`, `credits`, `faculty_id` |
| `semesters.csv` | `semester_id`, `academic_year`, `semester_number`, `semester_label`, `start_date`, `end_date`, `semester_status` |
| `students.csv` | `student_id`, `cohort_year`, `major_faculty_id`, `student_status` |
| `sections.csv` | `section_id`, `course_id`, `instructor_id`, `semester_id`, `room_capacity`, `section_status` |
| `enrollments.csv` | `enrollment_id`, `student_id`, `section_id`, `enrollment_status`, `completion_status`, `final_grade`, `grade_category` |
| `survey_questions.csv` | `question_id`, `question_code`, `question_text`, `question_category`, `scale_min`, `scale_max`, `question_version` |
| `survey_responses.csv` | `response_id`, `student_id`, `section_id`, `submitted_at`, `response_status` |
| `survey_ratings.csv` | `response_id`, `question_id`, `rating` |

Nên thêm `equivalence_group_id` vào danh mục câu hỏi để theo dõi những phiên bản có thể so sánh. Nếu chưa có điểm chữ, vẫn tạo cột `grade_category` và để trống; chương trình tính lại theo cấu hình. Không coi thiếu điểm của bản ghi `Completed` là điểm 0: hiện bản ghi đó sẽ bị cách ly để kiểm tra.

Các file cũng có thể dùng đuôi `.xlsx`, mỗi file một bảng ở sheet đầu tiên. Chỉ giữ một định dạng cho mỗi bảng: bộ đọc ưu tiên CSV nếu đồng thời tồn tại CSV và Excel cùng tên. Tệp Excel gồm nhiều sheet cần được tách hoặc chuyển đổi trước.

Ví dụ cách chuyển một phiếu thực tế sang hai bảng — các mã và điểm sau chỉ minh họa cấu trúc:

```csv
response_id,student_id,section_id,submitted_at,response_status
RSP001,SV001,LOP001,2026-11-10 09:30:00,Valid
```

```csv
response_id,question_id,rating
RSP001,Q01,4
RSP001,Q02,5
```

## 5. Kiểm tra trước khi nhập

- Mỗi mã khoa, môn, lớp, sinh viên và phiếu là duy nhất trong bảng danh mục tương ứng. Một sinh viên có thể học nhiều lớp.
- Mỗi cặp sinh viên–lớp chỉ có một dòng đăng ký và một phiếu trong mô hình hiện tại; mỗi cặp phiếu–câu hỏi chỉ có một điểm.
- Các mã tham chiếu phải có trong danh mục; mỗi người trả lời phải thuộc lớp đã đăng ký và đủ điều kiện khảo sát.
- Giữ mã dưới dạng văn bản để không mất số 0 đầu. Cách chuẩn hóa mã hiện loại khoảng trắng, dấu gạch ngang và gạch dưới; kiểm tra để hai mã nguồn khác nhau không bị gộp thành một mã.
- Ngày nên dùng `YYYY-MM-DD`, thời điểm gửi dùng `YYYY-MM-DD HH:MM:SS`; ghi rõ múi giờ của bản xuất.
- Giữ dữ liệu gốc và ghi bảng chuyển đổi trạng thái. Giá trị hiện hỗ trợ: lớp `Active`/`Cancelled`; kỳ `Completed`/`Ongoing`; đăng ký `Enrolled`/`Withdrawn`; hoàn thành `Completed`/`Incomplete`/`Withdrawn`/`In_Progress`; phiếu `Valid`/`Invalid`.
- `Completed` thể hiện đã hoàn thành, không đồng nghĩa đã đậu. Điểm đạt phải theo quy định thực tế.
- Đối chiếu tổng số đăng ký, số rút môn, số phiếu và điểm với báo cáo nguồn trong cùng phạm vi. Ghi rõ những chênh lệch chưa giải thích được.

## 6. Giới hạn cần xử lý trước khi chạy dữ liệu thật

Hiện cấu hình dùng điểm học tập 0–10, điểm đạt 4, khảo sát nguyên 1–5, tín chỉ 1–6 và sức chứa 1–300. Bộ làm sạch hiện chỉ chấp nhận học kỳ số 1 hoặc 2; một lớp chỉ gắn một giảng viên. Trường có học kỳ hè, đồng giảng, thang điểm khác hoặc trạng thái khác cần điều chỉnh cấu hình/mã xử lý trước, thay vì ép dữ liệu thật vào giả định demo.

Nếu không có sức chứa phòng, bỏ phân tích lấp đầy trong phạm vi đã điều chỉnh; không thay bằng sĩ số thực tế. Nếu chỉ có số trung bình khảo sát hoặc không có khảo sát, cần đổi cách nhập và phạm vi KPI. Bộ đọc hiện yêu cầu đủ mười bảng không rỗng, nên chưa thể chạy nguyên trạng với các bảng còn thiếu.

Trước khi chạy, tách bộ thật khỏi bộ demo và cập nhật mô tả nguồn trong `provenance.json` cùng thông tin trường/cấu hình. Báo cáo chất lượng và workbook hiện còn nhãn synthetic viết cố định trong mã; `--mode existing` chưa tự sửa các nhãn này. Cần cập nhật phần xuất báo cáo trước khi bàn giao kết quả dữ liệu thật.

Sau khi chuẩn hóa và xử lý các khác biệt trên, đặt đủ mười bảng vào `data/raw/` của bản làm việc dành cho dữ liệu thật rồi chạy từ thư mục dự án:

```bash
python -m src.pipeline --mode existing
```

Lệnh này ghi lại các tầng dữ liệu và file xuất. Kiểm tra `data/rejected/`, báo cáo chất lượng và kết quả đối chiếu Python/SQL trước khi dùng dashboard. Không chạy chế độ `synthetic` trên thư mục đầu vào thật vì chế độ đó sinh lại dữ liệu giả lập.

## 7. Hồ sơ bàn giao sau thu thập

Bộ bàn giao gồm bản xuất gốc được lưu đúng nơi, bản đã thay mã, bảng chuyển đổi tên cột/trạng thái, mô tả phạm vi và nguồn, bộ câu hỏi/thang đo, số người đủ điều kiện và số phiếu hợp lệ, các hạn chế còn lại. Những số như điểm trung bình, benchmark, tỷ lệ phản hồi, tỷ lệ hoàn thành và tỷ lệ lấp đầy được tính từ dữ liệu này; không cần thu thập bằng cách nhập tay các KPI.
