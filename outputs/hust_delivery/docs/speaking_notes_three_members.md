# Kịch bản thuyết trình cho ba thành viên

12 slide × khoảng 55 giây = 11 phút; dành thêm 2–3 phút Q&A.

| Thành viên | Slide | Trọng tâm |
|---|---|---|
| 1 | 1–4 | Bài toán, nguồn và quy trình dữ liệu |
| 2 | 5–8 | Demo dashboard, ngưỡng và cách đọc biểu đồ |
| 3 | 9–12 | Diễn giải, mô phỏng, hành động và Q&A |

Có thể đổi tên thành viên; giữ người chịu trách nhiệm đối với nguồn và phép tính.

## Slide 1 · Thành viên 1

Chất lượng đào tạo, nhìn từ dữ liệu.

Thành viên 1 mở đầu: Nhóm xây dựng một dashboard để người quản lý đọc quy mô, trải nghiệm và kết quả đào tạo từ dữ liệu công khai, ưu tiên Bách khoa Hà Nội. Điểm quan trọng của bài là giữ đúng ý nghĩa con số: quy mô sinh viên khác lượt đăng ký, ngưỡng chuẩn khác điểm trung bình khoa, và dữ liệu mô phỏng khác dữ liệu HUST. Phần trình bày gồm bài toán, dữ liệu, demo và các hành động đề xuất.

## Slide 2 · Thành viên 1

Ba vai trò, ba nhóm câu hỏi.

Thành viên 1: Người dùng chính là trưởng khoa và cán bộ đảm bảo chất lượng; giảng viên là người dùng khi có thêm dữ liệu học phần. Hiện dữ liệu công khai trả lời được các câu hỏi tổng hợp về quy mô, kết quả và ngưỡng đối chiếu. Nó chưa trả lời được giảng viên hay học phần nào gây ra thay đổi. Vì vậy dashboard chia các góc nhìn theo mức chi tiết, đồng thời hiển thị phần dữ liệu còn thiếu để người xem không suy luận quá phạm vi.

## Slide 3 · Thành viên 1

Một nguồn, một phạm vi, một ý nghĩa.

Thành viên 1: Nguồn HUST mới bổ sung có 22 chỉ tiêu, trong đó 9 chỉ tiêu đi cùng ngưỡng chuẩn. Cùng với 5 chỉ tiêu và 38 dòng phân phối đã thu thập, đây là phần ưu tiên cho sản phẩm. HaUI và UIT được trình bày như hai nguồn tham chiếu độc lập. Nhóm không nối người học của các trường lại với nhau. Dữ liệu mô phỏng có seed 42 được dùng riêng để kiểm chứng các tính năng chưa có dữ liệu công khai HUST, không được đưa thành phát hiện thực tế của HUST.

## Slide 4 · Thành viên 1

Từ số công bố đến một sản phẩm kiểm tra được.

Thành viên 1: Quy trình bắt đầu bằng việc lưu nguồn và phạm vi, sau đó mới chuẩn hóa dữ liệu. Các số như hơn 59.000 được giữ là cận dưới, không biến thành số chính xác. Khi có số đếm, tỷ lệ được tính lại từ tổng tử số và tổng mẫu số; không lấy trung bình đơn giản các tỷ lệ. Kết quả được xuất thành CSV, Excel và SQLite. Các bảng tổng hợp đi theo luồng xử lý riêng, vì không thể ép chúng thành mười bảng dữ liệu cá nhân của pipeline mô phỏng. Chuyển lời cho thành viên 2 demo cách trực quan hóa.

## Slide 5 · Thành viên 2

Quy mô lớn cần được đọc đúng đơn vị tính.

Thành viên 2: Mở trang Tổng quan HUST. Bốn ô chỉ số giúp người xem thấy quy mô, nhưng mỗi ô có kỳ và đơn vị riêng. Con số 41.581 là quy mô bậc đại học năm học 2024–2025. Ba số 124 học phần, 809 lớp và hơn 59.000 lượt người học thuộc blended learning năm 2025. Đây là các phạm vi khác nhau nên không đặt trên một trục so sánh như cùng đại lượng. Nút nguồn cho phép kiểm tra từng công bố; nút xuất dữ liệu tạo CSV của góc nhìn hiện tại.

## Slide 6 · Thành viên 2

9 chỉ tiêu đạt các ngưỡng được báo cáo sử dụng.

Thành viên 2: Chuyển sang Chất lượng và chuẩn, sau đó thử bộ lọc nhóm chỉ tiêu. Biểu đồ bullet cho thấy số công bố bằng chấm đỏ và ngưỡng bằng vạch đen. Với hài lòng hoặc tốt nghiệp, yêu cầu là lớn hơn hoặc bằng ngưỡng. Với thôi học, yêu cầu là nhỏ hơn hoặc bằng ngưỡng. Cả chín chỉ tiêu trong bảng đều đáp ứng ngưỡng được công bố. Điều đó không có nghĩa mọi học phần đều tốt hay mọi khoa đều đạt; dữ liệu đang ở cấp đại học. Đây cũng không phải so sánh với trung bình khoa.

## Slide 7 · Thành viên 2

Mẫu số là một phần của thông điệp.

Thành viên 2: Chuyển sang Khảo sát tốt nghiệp và đổi nội dung giữa phù hợp công việc và thu nhập. Hai biểu đồ này có mẫu số khác nhau: 220 và 212, được tính từ số đếm trong từng nhóm. Vì không có mã người trả lời, không thể suy ra có bao nhiêu người chung giữa hai câu hỏi. Bảng bên dưới giữ cả tỷ lệ nguồn đã làm tròn và tỷ lệ tính lại. Đây là dữ liệu lịch sử năm 2017; không được diễn giải như tình hình thu nhập hay việc làm hiện tại của toàn bộ HUST.

## Slide 8 · Thành viên 2

Từ điểm tổng hợp đến tiêu chí cần tìm hiểu thêm.

Thành viên 2: Mở Tham chiếu Việt Nam, chọn HaUI và Khoa CNTT. Biểu đồ dot plot nối chỉ số đơn vị với chỉ số cấp trường trong cùng năm và tiêu chí. Ví dụ phương pháp giảng dạy có chỉ số 85,04 phần trăm so với 85,73 phần trăm, chênh âm 0,69 điểm phần trăm. Khoảng cách nhỏ này chỉ gợi ý câu hỏi cần tìm hiểu thêm; không chứng minh khác biệt thống kê hay nguyên nhân. Nguồn không cung cấp mẫu số từng đơn vị, nên nhóm dùng benchmark đã công bố thay vì tự tái tạo trọng số. Chuyển lời cho thành viên 3 diễn giải các góc nhìn còn lại.

## Slide 9 · Thành viên 3

Enrollment và số lớp trả lời hai câu hỏi khác nhau.

Thành viên 3: Chọn tab UIT. Thanh đăng ký thể hiện lượt theo môn, còn thanh số lớp thể hiện số lớp học phần trong từng loại môn. Có tử số và mẫu số nên tính được tỷ lệ phản hồi theo lượt môn là 26.689 chia 31.250, xấp xỉ 85,40 phần trăm. Không thay mẫu số bằng 4.266 sinh viên: một sinh viên có thể học nhiều môn. Đơn vị BMTL có tỷ lệ 79,78 phần trăm, là mô tả chênh lệch chứ chưa phải bằng chứng nguyên nhân. Hai bảng theo đơn vị và loại môn là hai cách nhóm cùng tập dữ liệu, không cộng chúng lại.

## Slide 10 · Thành viên 3

Kiểm chứng toàn bộ biểu đồ với dữ liệu mô phỏng.

Thành viên 3: Mở Mô phỏng phương pháp và đọc nhãn màu vàng trước khi demo. Đây là trường mô phỏng, không phải HUST. Bộ lọc có thể đi từ khoa tới môn và giảng viên. Nhóm dùng tổng điểm và số điểm hợp lệ để tính trung bình, đồng thời tính response rate từ tổng phiếu và tổng số đủ điều kiện. Phân phối điểm chỉ gồm các đăng ký đã hoàn thành, kể cả điểm F. Lấp đầy vượt 100 phần trăm được giữ nguyên. Phần này chứng minh dashboard xử lý đúng các tình huống theo đề bài; không tạo ra phát hiện thực tế về HUST.

## Slide 11 · Thành viên 3

Bốn bước để mở rộng thành phân tích cấp học phần.

Thành viên 3: Đề xuất tiếp theo là lấy một phạm vi nhỏ nhưng có dữ liệu nối được, chẳng hạn một đơn vị và các học kỳ đã kết thúc. Không nhất thiết phải xin toàn trường ngay từ đầu. Tuần đầu chốt mục đích và cách thay mã; tuần hai đối chiếu danh mục, đăng ký, điểm và khảo sát. Sau đó mới bổ sung sức chứa, phiên bản câu hỏi và tích hợp các phép tính. Bước cuối là kiểm tra với người dùng và đơn vị cung cấp dữ liệu. Đây là kế hoạch đề xuất, chưa phải hoạt động đã được trường phê duyệt hay hoàn thành.

## Slide 12 · Thành viên 3

Một sản phẩm dùng được, và giới hạn có thể giải thích.

Thành viên 3 kết thúc: Sản phẩm đã có dashboard tương tác ưu tiên dữ liệu HUST, các bảng Excel và SQLite, hồ sơ kiểm tra và tài liệu để cả ba thành viên trình bày. Giới hạn còn lại là dữ liệu học phần HUST chi tiết và việc đối chiếu trực quan PDF gốc. Chrome không khởi động trong môi trường thực hiện nên nhóm không tuyên bố đã kiểm thử bố cục và thao tác trên trình duyệt thật. Các biểu đồ trong slide là SVG xuất trực tiếp từ mã dashboard, không phải ảnh chụp giả. Mời thầy cô và các bạn đặt câu hỏi về phạm vi, mẫu số và hướng mở rộng.

## Thao tác demo gợi ý

1. Mở Tổng quan HUST, chỉ rõ kỳ và đơn vị trên bốn ô chỉ số.
2. Mở Chất lượng & chuẩn, chọn Duy trì người học; giải thích chiều ≤.
3. Mở Khảo sát tốt nghiệp, chuyển sang Thu nhập; chỉ ra N=212 khác N=220.
4. Mở Tham chiếu Việt Nam → HaUI → Khoa CNTT; xem Q26 và bảng dữ liệu.
5. Chọn UIT, giải thích hai mẫu số theo lượt môn và theo người học.
6. Mở Mô phỏng, đọc nhãn trước, đổi môn/giảng viên và xem benchmark, điểm, sức chứa.
7. Mở Nguồn & độ phủ, tải Excel hoặc bộ mẫu xin dữ liệu; kết thúc bằng phần còn thiếu.

Nếu demo trực tiếp gặp vấn đề, dùng PDF slide và biểu đồ xuất sẵn. Không nói đã kiểm thử trình duyệt khi báo cáo QA còn ghi môi trường không cho Chrome khởi động.
