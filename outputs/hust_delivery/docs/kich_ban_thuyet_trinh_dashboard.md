# Bài thuyết trình Dashboard *BK Teaching Insights* (IT5425)
*Mở sẵn trình duyệt tại `http://localhost:8765` (mặc định trang `01 · Phân tích học phần` — `IT3011 · Cấu trúc dữ liệu và thuật toán`). Thời lượng nói khoảng 7–8 phút.*

---

## 1. Mở đầu
*(Đứng ở đầu trang `01 · Phân tích học phần`)*

> Thưa thầy cô và các bạn, nhóm em xây dựng dashboard **BK Teaching Insights** để theo dõi chất lượng đào tạo và vận hành học phần tại Đại học Bách khoa Hà Nội.
>
> Dashboard gồm **2 bước chính** bên thanh trái: **Bước 01** phân tích chi tiết ở cấp học phần (dùng đúng danh mục 3 Trường trực thuộc và 20 mã học phần Bách khoa trên dữ liệu mô phỏng `seed 42`, thang điểm đánh giá tối đa 4 chuẩn HUST, đồng thời **ẩn toàn bộ tên giảng viên** để tập trung khách quan vào chất lượng học phần); **Bước 02** nâng lên bức tranh toàn đại học bằng **dữ liệu công khai thật của HUST**; cuối cùng là **Nguồn & dữ liệu** để truy xuất nguồn gốc.
>
> Riêng trang `01` được chia thành **3 phần tách bạch tuyệt đối, không chồng chéo**: mở đầu là **tổng quan & 4 chỉ số cốt lõi**, **Phần 1** xem ảnh chụp **hiện trạng điểm số và tỷ lệ đăng ký**, **Phần 2** đi sâu **đánh giá theo 5 tiêu chí**, và **Phần 3** gom trọn **toàn bộ xu hướng qua 6 học kỳ**.

---

## 2. Đầu trang 01 · So sánh học phần, 4 thẻ KPI & Đề xuất
*(Chỉ 3 bộ lọc gọn → biểu đồ cột `So sánh học phần` → bấm `Tỷ lệ đăng ký lớp`, rê chuột `IT1110` → bấm `Lượt SV đăng ký`, chỉ `IT3030` → quay về `Điểm đánh giá` → cuộn xuống 4 KPI & khung Đề xuất)*

> Mở dashboard lên là học phần **`IT3011 · Cấu trúc dữ liệu và thuật toán`** của Trường CNTT&TT.
>
> Đầu tiên là biểu đồ cột đứng **So sánh học phần** kèm đường chuẩn nét đứt `TB đơn vị: 3,45`. Nhóm chọn biểu đồ cột thay vì bảng số hay biểu đồ tròn vì mắt người so sánh chiều cao cột nhanh và chính xác nhất; nhìn 2 giây là thấy `IT3011` đạt `3,42/4` rất ổn định, còn `IT3150 · Project I` dẫn đầu `3,57/4`.
>
> Bấm sang **`Tỷ lệ đăng ký lớp`**, ta thấy ngay một chi tiết rất hữu ích: `IT1110 · Tin học đại cương` trung bình chỉ `87%` nhưng cột vẫn báo đỏ — rê chuột vào thấy bên trong có **1 lớp vượt chỉ tiêu `SEC0224` (`35/33 = 106,1%`)**, giúp số trung bình không che khuất quá tải cục bộ. Bấm sang **`Lượt SV đăng ký`**, `IT3030 · Kiến trúc máy tính` báo đỏ vì giảm sâu `51,9%` so năm trước.
>
> Ngay dưới là **4 thẻ KPI** tập trung đúng 4 chỉ số quan trọng nhất của `IT3011`: **Điểm đánh giá `3,4/4`**, **Tỷ lệ đăng ký lớp `79,2%`** (`4` lớp · `194/245` chỉ tiêu), **Tỷ lệ trượt môn điểm F `11,4%`** (điểm tổng kết TB `7,31/10`) và **Tỷ lệ hủy học phần `2,0%`** (`4/198` lượt). Hai thẻ đầu dùng đường **Sparkline** xem nhịp biến động 6 kỳ, còn tỷ lệ trượt và tỷ lệ hủy dùng vòng **Donut** để nhìn ngay tỷ trọng rủi ro. Từ đó khung **Đề xuất quản lý & hành động** tách riêng 2 cột **Quy mô lớp** và **Chất lượng & học tập** để chốt hành động ngay.

---

## 3. Phần 1 · Hiện trạng điểm số & mức độ đăng ký lớp (Kỳ hiện tại)
*(Cuộn tới Phần 1: trái là `Phân phối điểm chữ A–F & đường xu hướng`, phải là `Tỷ lệ đăng ký từng lớp so với chỉ tiêu`)*

> Bước vào **Phần 1**, ta chỉ quan sát **ảnh chụp kỳ hiện tại** về phổ điểm và tình hình đăng ký lớp.
>
> Bên trái là **biểu đồ cột nhóm phổ điểm `A–F` kết hợp đường cong xu hướng**. Nhóm chọn biểu đồ cột thay vì biểu đồ tròn để giữ đúng thứ tự liên tục từ giỏi đến trượt (`A → F`) và so sánh trực tiếp với cột xám của Trường CNTT&TT. Đặc biệt, nhóm vẽ thêm **đường cong đậm nối đỉnh cột `A–F`** (so với đường nét đứt của đơn vị) để nhìn một cái là thấy ngay **hình dáng phân phối điểm** đang dồn đẹp ở nhóm khá–giỏi (`B` chiếm `45%`, `A` chiếm `17%`) chứ không bị lệch đuôi sang `D & F` (`17,1%`, ngang bằng đơn vị `17,3%`).
>
> Bên phải là **biểu đồ cột đôi** đặt **sĩ số đăng ký** ngay cạnh **chỉ tiêu từng lớp** kèm thẻ `%` ở trên. Cách vẽ này tốt hơn cột đơn hay thanh `%` thuần vì cho thấy cả quy mô lớp thật lẫn mức gần đầy hay vượt chỉ tiêu. Với `IT3011`, `3/4` lớp ở mức cân đối `70–80%`, riêng lớp `SEC0228` kỳ HK2 chạm `54/60` (`90%`, thẻ cam gần đủ) cần lưu ý kỳ tới.

---

## 4. Phần 2 · Đánh giá theo 5 tiêu chí & Chẩn đoán nguyên nhân trượt / hủy môn
*(Cuộn tới Phần 2: trên là `Biểu đồ nhiệt Heatmap` → bấm thử `Toàn ĐH Bách khoa (20)` → dưới là `Biểu đồ Pareto 80/20`)*

> Sang **Phần 2**, nhóm không lặp lại biểu đồ cột điểm đánh giá nữa mà kết hợp 2 nội dung bổ trợ nhau hoàn toàn khác biệt: **đánh giá chất lượng 5 tiêu chí** và **phân tích nguyên nhân trượt / hủy học phần**.
>
> Biểu đồ trên là **Biểu đồ nhiệt (Heatmap)** đặt toàn bộ học phần theo hàng ngang và 5 tiêu chí `Q01–Q05` theo cột dọc trên thang `1–4` với 5 mức màu. Chỉ cần 1 biểu đồ duy nhất là đã thấy đầy đủ điểm 5 tiêu chí của `IT3011` (`Q02 · Truyền đạt` cao nhất `3,50`) đặt cạnh mặt bằng chung mà không bị trùng lặp. **Quét hàng ngang** trong Trường CNTT&TT thấy ngay `IT3150 · Project I` xanh đậm toàn diện (`3,51–3,62`); mở sang **`Toàn ĐH Bách khoa (20)`**, hàng đỏ rực của **`EM3130 · Kinh tế lượng`** (`2,23–2,61`) lập tức bật lên ở đáy bảng. **Quét cột dọc** xuống hàng trung bình cuối bảng, ô viền cam chỉ thẳng điểm nghẽn chung toàn trường là **`Q03 · Hứng thú`** (`3,34/4` ở CNTT&TT và `3,20/4` toàn ĐH).
>
> Ngay bên dưới là **Biểu đồ Pareto (quy tắc 80/20)** — loại biểu đồ kinh điển trong quản trị chất lượng gồm **cột tần suất sắp xếp giảm dần** kết hợp **đường tỷ lệ phần trăm tích lũy** và **mốc chuẩn `80%`**. Biểu đồ này đi sâu trả lời câu hỏi *"tại sao sinh viên trượt điểm F hoặc hủy học phần này?"*. Với `26` trường hợp trượt/hủy của `IT3011`, chỉ cần tập trung giải quyết **3 nguyên nhân màu xanh đầu tiên** (*khó vận dụng thuật toán vào bài thi*, *hổng lập trình nền tảng*, *chưa hoàn thành đủ bài thực hành*) là đã xử lý được khoảng **`80%`** vấn đề, giúp bộ môn biết chính xác nên ưu tiên cải tiến khâu nào trước.

---

## 5. Phần 3 · Toàn bộ xu hướng biến động qua 6 học kỳ (2022–2025)
*(Cuộn tới Phần 3: lưới 4 biểu đồ 2×2 khớp đúng 4 thẻ KPI trên đầu trang — chỉ chậm vào biểu đồ `Boxplot` đầu tiên)*

> Sau khi nắm hiện trạng ở Phần 1 và tiêu chí ở Phần 2, toàn bộ **Phần 3** gom trọn **4 biểu đồ xu hướng theo thời gian qua 6 học kỳ**, khớp đúng 1–1 với 4 thẻ KPI ở đầu trang.
>
> Đầu tiên là **biểu đồ Boxplot kết hợp đường xu hướng điểm đánh giá** — đây là biểu đồ rất giàu thông tin. Với mỗi học kỳ, nhóm vẽ một **hộp Boxplot màu xám** đại diện cho phân bố điểm của tất cả các học phần khác trong Trường CNTT&TT: **phần thân hộp chữ nhật** chứa `50%` số lớp ở nhóm giữa (từ tứ phân vị `Q1` đến `Q3`), **vạch đậm ngang giữa hộp** là mức trung vị của đơn vị, còn **hai râu trên – dưới** kéo tới lớp cao nhất và thấp nhất. Phủ lên trên hộp xám là **các chấm tròn xanh nhạt** ứng với từng lớp riêng lẻ của `IT3011` và **đường liền màu xanh đậm** nối điểm trung bình môn qua 6 kỳ. Nhờ cách kết hợp này, ta không bị biểu đồ cột từ 0 làm mờ chênh lệch nhỏ, cũng không bị số trung bình che mất sự phân tán giữa các lớp: nhìn thấy ngay `IT3011` luôn bám vững trong vùng lõi của Trường CNTT&TT và **tăng đều suốt 6 kỳ từ `3,36` lên `3,46`**.
>
> Cạnh bên là **biểu đồ cột chồng kết hợp đường chuẩn** theo dõi **lượt đăng ký & số lớp mở qua 6 kỳ**. Chỉ trong 1 hình ta đọc được đủ 4 thông tin: số khúc là số lớp mở, số trong khúc là sĩ số từng lớp, số trên đỉnh là tổng lượt SV kèm `%` tăng/giảm, và đường nét đứt là TB một học phần cùng đơn vị — `IT3011` giữ nhịp rất đều quanh `91–99` lượt với 2 lớp mỗi kỳ.
>
> Hàng dưới tách riêng thành **2 biểu đồ đường có tô nền nhẹ** cho hai chỉ số rủi ro để giữ thang đo hoàn toàn trung thực, không dùng 2 trục tung ghép dễ gây hiểu nhầm: bên trái là **Tỷ lệ trượt môn điểm F** (`10,2%–12,5%`, hiện tại `11,4%` bám sát đường nét đứt đơn vị) và bên phải là **Tỷ lệ hủy học phần** (`1,0%–2,9%`, hiện tại `2,0%` trên trục `0%–4%`), cả hai đều ở mức ổn định, kiểm soát tốt.

---

## 6. Trang `02 · Tổng quan & chuẩn HUST` & Trang `Nguồn & dữ liệu`
*(Bấm `Bước tiếp theo · Tổng quan & chuẩn HUST →` → lọc thử nhóm `5.2` rồi trả về tất cả → xem Donut `74%` → bấm sang `Nguồn & dữ liệu`)*

> Chuyển sang **Bước 02**, ta xem bức tranh **toàn Đại học Bách khoa Hà Nội bằng dữ liệu công khai thật của HUST**: **`41.581` sinh viên** đại học năm 2024–2025 (tăng `21,2%`), **`85,2%`** hài lòng về giảng viên, và Blended learning năm 2025 đạt **`809` lớp** với **hơn `59.000` lượt học**.
>
> Ở Mục 1, nhóm dùng **Bullet Chart** đối chiếu **9 chỉ tiêu Tiêu chuẩn 5** (Báo cáo 2023) với vạch chuẩn quốc gia — gọn hơn hẳn đồng hồ Gauge và xử lý đúng cả chiều ngược lại ở nhóm `5.2` tỷ lệ thôi học (`4,3% ≤ 10%`, `1,9% ≤ 15%`). Cả **9/9 chỉ tiêu đều vượt chuẩn**. Xuống Mục 2 là vòng **Donut `74% Tiến sĩ`** (`850/1.149` GV), `42` chương trình kiểm định quốc tế và quy mô Blended/MOOCs tách riêng đúng từng đơn vị tính. Cuối cùng, trang **Nguồn & dữ liệu** tổng hợp rõ độ phủ dữ liệu, nguồn gốc công bố và bộ file bàn giao.
>
> Em xin kết thúc phần trình bày, cảm ơn thầy cô và các bạn đã lắng nghe ạ!
