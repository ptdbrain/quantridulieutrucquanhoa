# Kịch bản Thuyết trình Chi tiết Dashboard *BK Teaching Insights* (IT5425)

* **Chuẩn bị trước khi trình bày:** Mở sẵn trình duyệt tại `http://localhost:8765` (mặc định vào thẳng trang **`01 · Toàn cảnh học phần`**, phạm vi `Toàn ĐH Bách khoa (20 học phần)`, kỳ đối chiếu `2 kỳ gần nhất`).
* **Cách sử dụng kịch bản:** Toàn bộ phần chữ nằm trong khung trích dẫn (`> ...`) là **lời văn nói trực tiếp**, được viết liền mạch từ đầu đến cuối, không rút gọn bất kỳ biểu đồ nào. Với **từng biểu đồ**, lời nói đều đi đủ 4 ý: **(1) Đây là loại biểu đồ gì & biểu diễn dữ liệu gì → (2) Nhìn vào biểu đồ thấy được thông tin, con số cụ thể nào → (3) Tại sao nhóm chọn loại biểu đồ này → (4) Tại sao nó phù hợp hơn các loại biểu đồ khác**. Các dòng chữ nghiêng trong ngoặc vuông `*[Thao tác: ...]*` là hướng dẫn bấm chuột và cuộn màn hình khớp với lời nói.

---

## PHẦN MỞ ĐẦU · BÀI TOÁN, DỮ LIỆU & TƯ DUY THIẾT KẾ 2 BƯỚC

*[Thao tác: Đứng ở đầu trang `01 · Toàn cảnh học phần`, chỉ nhẹ vào thanh điều hướng bên trái gồm 2 bước `01 Toàn cảnh học phần` và `02 Chi tiết học phần`]*

> Kính thưa thầy cô và các bạn, hôm nay nhóm em xin trình bày hệ thống dashboard **BK Teaching Insights** trong khuôn khổ học phần `IT5425 · Quản trị và Trực quan hóa dữ liệu`.
>
> Bài toán nhóm đặt ra là xây dựng một công cụ hỗ trợ Ban giám hiệu, Phòng Đào tạo và các Trường chuyên môn thuộc **Đại học Bách khoa Hà Nội** giám sát đồng thời hai khía cạnh sống còn của hoạt động giảng dạy: **chất lượng học phần** và **hiệu quả vận hành mở lớp**. Dashboard được chuẩn hóa theo đúng cơ cấu **3 Trường trực thuộc** (*Trường Công nghệ Thông tin và Truyền thông*, *Trường Kinh tế*, *Trường Điện - Điện tử*) với **20 mã học phần thực tế tại Bách khoa**, vận hành trên tập dữ liệu mô phỏng có kiểm soát (`seed 42`) xuyên suốt **6 học kỳ từ 2022 đến 2025** với `10.674` lượt sinh viên đăng ký. Toàn bộ điểm khảo sát ý kiến sinh viên sử dụng **thang đo 1–5**, và đặc biệt hệ thống **ẩn danh hoàn toàn tên giảng viên** (chỉ định danh theo mã học phần và ký hiệu lớp) nhằm giữ góc nhìn khách quan, tập trung cải tiến chất lượng học phần thay vì phán xét cá nhân.
>
> Điểm cốt lõi đầu tiên trong kiến trúc của nhóm là tuân thủ chặt chẽ nguyên lý thiết kế trực quan kinh điển của Ben Shneiderman — **"Tổng quan trước, lọc và thu phóng, sau đó mới đi vào chi tiết theo yêu cầu" (*Overview first, zoom and filter, then details-on-demand*)**. Thay vì dồn tất cả biểu đồ của toàn trường và của một môn vào chung một trang dài gây trùng lặp, nhóm tách mạch phân tích thành **2 bước khoan sâu độc lập hoàn toàn** ở thanh điều hướng bên trái:
>
> * **Bước `01 · Toàn cảnh học phần`** đóng vai trò **màng lọc chiều rộng** trên cả 20 học phần, giúp người quản lý chỉ mất vài chục giây để trả lời câu hỏi: *"Trong toàn bộ các học phần đang mở, học phần nào đang có bất thường và khâu nào là điểm nghẽn chung của hệ thống?"*
> * Khi đã phát hiện học phần cần quan tâm, người dùng chỉ cần **nhấp chuột trực tiếp vào học phần đó**, hệ thống sẽ tự động chuyển sang **Bước `02 · Chi tiết học phần`**. Toàn bộ biểu đồ so sánh 20 môn được cất đi để nhường chỗ cho các biểu đồ **mổ xẻ chiều sâu nội tại của riêng học phần đó** — từ phổ điểm chữ, sĩ số từng lớp lẻ, nguyên nhân gốc rễ khiến sinh viên trượt hoặc hủy môn, diễn biến lịch sử 6 học kỳ, cho tới phần đánh giá tổng hợp và đề xuất hành động chốt lại ở cuối trang.

---

## BƯỚC 01 · TOÀN CẢNH HỌC PHẦN (SÀNG LỌC NGANG 20 HỌC PHẦN)

### 1. Cụm 4 Thẻ KPI Tổng quan & Biểu đồ Vòng tròn khuyết tâm (Donut Ring)

*[Thao tác: Chỉ vào hàng 4 thẻ KPI ngay đầu trang `01 · Toàn cảnh học phần`]*

> Bắt đầu tại **Bước `01 · Toàn cảnh học phần`** trong giai đoạn đối chiếu **2 học kỳ gần nhất (`2024-2025 HK1 + HK2`)**, ngay trên cùng là **cụm 4 thẻ chỉ số hiệu suất cốt lõi (KPI Cards)** kết hợp với **biểu đồ vòng tròn khuyết tâm (Donut Ring)** ở hai chỉ số tỷ lệ rủi ro. Cụm này dùng để biểu diễn bức tranh sức khỏe tổng thể của toàn bộ `20` học phần và `90` lớp học phần đang mở trên toàn đại học.
>
> **Nhìn vào 4 thẻ này, người quản lý nắm ngay được 4 con số nền tảng kèm số lượng điểm nóng:**
> * **Thẻ thứ nhất (`SV đánh giá TB toàn phạm vi`):** Điểm khảo sát sinh viên trung bình toàn trường đạt **`4,01 / 5`**, nhưng nhãn đỏ cảnh báo ngay có **`5 môn thấp hơn mặt bằng đơn vị`**, với khoảng phân hóa rõ rệt từ môn cao nhất là `IT3150` (`4,68/5`) xuống môn thấp nhất là `EM3130` (`2,80/5`).
> * **Thẻ thứ hai (`Tỷ lệ đăng ký lớp chung`):** Tổng sĩ số đạt **`78,7%`** chỉ tiêu (`3.582 / 4.552` chỗ trên `90` lớp mở) — con số tổng nhìn rất cân đối, nhưng thẻ vẫn bật cảnh báo đỏ chỉ rõ có **`2 lớp vượt chỉ tiêu`** đang bị con số trung bình che khuất.
> * **Thẻ thứ ba (`Tỷ lệ trượt môn chung - điểm F`)** và **Thẻ thứ tư (`Tỷ lệ hủy học phần chung`)**: Mỗi thẻ đi kèm một **biểu đồ vòng tròn Donut Ring**, cho thấy tỷ lệ trượt chung của toàn trường là **`11,5%`** (`403` sinh viên nhận điểm F, có `1` môn vượt ngưỡng cảnh báo `15%` là `EE2021` ở mức `19,2%`), còn tỷ lệ hủy học phần giữa kỳ ở mức thấp là **`1,9%`** (`71` lượt hủy, có `1` môn chạm ngưỡng `≥ 3,0%` là `EM3130` với `3,3%`).
>
> **Tại sao nhóm lựa chọn thẻ số kết hợp biểu đồ vòng tròn Donut Ring ở đây?** Bởi vì ở tầng mở đầu, người đọc cần tiếp nhận con số tổng hợp trong chưa đầy 3 giây, và hai chỉ số trượt môn hay hủy môn đều mang bản chất **tỷ lệ phần trăm của một phần trên tổng thể `100%` chỉ gồm 2 trạng thái đối lập** (trượt so với qua môn; hủy so với giữ môn). Thiết kế này **phù hợp hơn biểu đồ tròn đặc nhiều lát cắt (Pie Chart)** vì Pie Chart không có khoảng trống ở tâm để đặt con số `%` và rất rối mắt khi chia nhiều phần, đồng thời **gọn gàng hơn biểu đồ cột nhỏ** vì vòng tròn khép kín giúp mắt cảm nhận ngay độ lớn của phần cung màu so với toàn bộ chu vi `100%`.

---

### 2. Mục 1 · Biểu đồ Cột ngang Xếp hạng Học phần (Horizontal Bar Chart)

*[Thao tác: Cuộn xuống `1 · Xếp hạng & phát hiện nhanh học phần cần ưu tiên`. Giữ mặc định ở tiêu chí `SV đánh giá môn`, sau đó lần lượt bấm chuyển qua các nút `Tỷ lệ đăng ký lớp` → `Tỷ lệ trượt (F)` → `Tỷ lệ hủy môn` theo đúng lời nói; có thể bấm thử nút `Tất cả 20 môn` rồi quay về `Top 10 cần chú ý`]*

> Các thẻ KPI vừa báo cho chúng ta biết *"có 5 môn đánh giá thấp, có lớp quá tải, có môn trượt cao"*, vậy cụ thể đó là những môn nào? Để trả lời câu hỏi định danh đó, ở **Mục 1**, nhóm sử dụng **Biểu đồ cột ngang xếp hạng (`Horizontal Bar Chart`)** kết hợp **đường chuẩn tham chiếu nét đứt** và **mã màu cảnh báo ngữ nghĩa** (đỏ là vượt ngưỡng rủi ro, cam là cần theo dõi, xám là ổn định, và xanh dương viền nét đứt là học phần đang chọn để đối chiếu). Người xem có thể chuyển đổi linh hoạt giữa 5 tiêu chí xếp hạng và chọn xem **Top 10 môn cần chú ý nhất** hoặc mở rộng ra toàn bộ **20 môn**.
>
> **Nhìn vào biểu đồ khi chuyển qua từng tiêu chí, ta phát hiện rất rõ các học phần cần ưu tiên:**
> * Ở tiêu chí đầu tiên **`SV đánh giá môn`** (được sắp xếp từ thấp nhất lên trên để ưu tiên môn yếu): đứng đầu danh sách báo động đỏ là **`#1 EM3130 · Kinh tế lượng`** chỉ đạt **`2,80 / 5`** (thấp hơn trung bình Trường Kinh tế tới `1,22` điểm), tiếp theo là **`#2 IT3030 · Kiến trúc máy tính`** (`3,31 / 5`) và **`#3 EE3280 · Lý thuyết điều khiển tự động I`** (`3,40 / 5`) — tất cả đều hụt xa so với đường nét đứt trung bình toàn đại học (`3,99 / 5`).
> * Khi bấm sang tiêu chí **`Tỷ lệ đăng ký lớp`**: học phần đứng số 1 là **`IT1110 · Tin học đại cương`** đạt trung bình **`87,4%`**. Điểm tinh tế của biểu đồ nằm ở chỗ: dù `87,4%` chưa vượt qua vạch đỏ `Mức 100%`, thanh của `IT1110` vẫn được **tô màu đỏ kèm chú thích trực tiếp `(1 lớp >100%)`** (do bên trong có lớp `SEC0224` lên tới `35/33` sinh viên, tức `106,1%`). Nhờ vậy, nhà quản lý không bao giờ bị tỷ lệ trung bình của cả môn che mất tình trạng quá tải cục bộ ở từng lớp lẻ.
> * Khi bấm sang **`Tỷ lệ trượt (F)`**: biểu đồ chỉ đích danh ngay cột đỏ **`#1 EE2021 · Lý thuyết mạch điện I`** với tỷ lệ trượt vọt lên **`19,2%`**, vượt ngưỡng cảnh báo `15%` và bỏ xa mức trung bình trường (`11,4%`), trong khi nhóm các môn còn lại như `EM3100` (`12,4%`) hay `ET2012` (`12,2%`) chỉ ở vùng theo dõi.
> * Và khi bấm sang **`Tỷ lệ hủy môn`**: **`#1 EM3130 · Kinh tế lượng`** tiếp tục đứng đầu ở mức **`3,3%`**, là môn duy nhất vượt mốc `3,0%`. *(Ngoài ra, nếu người dùng lọc riêng một đơn vị ở thanh lọc phía trên — ví dụ chỉ xem 7 môn của Trường CNTT&TT — biểu đồ sẽ tự động chuyển sang dạng **cột đứng** vì số lượng môn ít, bố cục ngang rộng rãi rất cân đối).*
>
> **Tại sao nhóm lựa chọn Biểu đồ cột ngang cho bảng xếp hạng toàn trường?** Trong lý thuyết trực quan hóa dữ liệu của Cleveland & McGill, **độ dài thanh xuất phát từ cùng một đường gốc `0`** là kênh thị giác giúp mắt người so sánh thứ hạng và độ chênh lệch chính xác nhất. Đặc biệt, tên các học phần tiếng Việt của Bách khoa rất dài (như *Nhập môn học máy và khai phá dữ liệu* hay *Lý thuyết điều khiển tự động I*). Biểu đồ cột ngang **phù hợp hơn hẳn biểu đồ cột đứng (`Vertical Column Chart`) khi hiển thị 10–20 môn**, vì cột đứng sẽ buộc phải cắt cụt tên môn thành dấu ba chấm hoặc xoay chữ nghiêng 45 độ rất khó đọc và dễ đè lên nhau. Nó cũng **vượt trội hoàn toàn so với biểu đồ tròn (`Pie Chart`) hay biểu đồ ô vuông (`Treemap`)**, vì mắt người không thể phân biệt chính xác sự chênh lệch vài phần trăm giữa 20 góc quạt hoặc diện tích hình chữ nhật, và biểu đồ tròn hoàn toàn không thể vẽ thêm vạch chuẩn trung bình hay ngưỡng `100%` chỉ tiêu.

---

### 3. Mục 2 · Bộ 5 Tiêu chí Sinh viên Đánh giá Học phần (`TC1–TC5`) & Biểu đồ Nhiệt Ma trận (Matrix Heatmap)

*[Thao tác: Cuộn xuống `2 · Ma trận khảo sát sinh viên theo 5 tiêu chí đánh giá (TC1–TC5)`, chỉ vào dải 5 thẻ tiêu chí `TC1–TC5` và thanh chú thích thang Likert 1–5 ngay đầu khung, sau đó rê chuột qua ma trận Heatmap bên dưới và ô viền cam `3,53` dưới đáy cột `TC3`]*

> Biểu đồ xếp hạng ở Mục 1 mới cho chúng ta một con số điểm khảo sát trung bình của mỗi môn, nhưng chưa trả lời được câu hỏi cốt lõi: *"Con số điểm đánh giá của sinh viên được cấu thành từ những khía cạnh nào, và một môn bị điểm thấp là do nội dung, do cách dạy, do thiếu học liệu hay do đề thi?"*.
>
> Vì vậy ở **Mục 2**, ngay phía trên biểu đồ, nhóm trình bày tường minh **bộ 5 tiêu chí lấy ý kiến phản hồi của sinh viên về học phần (`TC1` đến `TC5`)** chấm trên **thang đo Likert 5 mức** (*`1` = Hoàn toàn không đồng ý, `2` = Không đồng ý, `3` = Phân vân / Trung lập, `4` = Đồng ý, `5` = Hoàn toàn đồng ý*), bao phủ trọn vẹn vòng đời dạy và học của một học phần tại Bách khoa:
> 1. **`TC1 · Đề cương & nội dung học phần` *(TB toàn trường: `4,21 / 5`)*:** Sinh viên đánh giá xem mục tiêu và chuẩn đầu ra có được phổ biến rõ từ đầu kỳ không, kiến thức có tính hệ thống, cập nhật và phân bổ khối lượng có vừa sức với số tín chỉ hay không.
> 2. **`TC2 · Phương pháp giảng dạy & truyền đạt` *(TB toàn trường: `4,14 / 5`)*:** Sinh viên đánh giá mức độ trình bày bài giảng mạch lạc, giải thích rõ bản chất vấn đề và khả năng gắn kết lý thuyết với ví dụ, bài toán thực tế.
> 3. **`TC3 · Tương tác & tạo hứng thú học tập` *(TB toàn trường: `3,53 / 5` — thẻ tô vàng cảnh báo thấp nhất)*:** Sinh viên đánh giá không khí lớp học có khuyến khích trao đổi, thảo luận hai chiều, giải đáp thắc mắc kịp thời và khơi gợi động lực tự học hay không.
> 4. **`TC4 · Giáo trình, slide & học liệu thực hành` *(TB toàn trường: `4,13 / 5`)*:** Sinh viên đánh giá hệ thống slide bài giảng, giáo trình tham khảo và tài liệu hướng dẫn bài tập, thí nghiệm có đầy đủ, dễ tra cứu hay không.
> 5. **`TC5 · Kiểm tra, chấm điểm & đánh giá` *(TB toàn trường: `3,77 / 5`)*:** Sinh viên đánh giá trọng số điểm quá trình – cuối kỳ có được công khai minh bạch không, đề thi có bám sát đề cương và phản ánh công bằng năng lực học tập hay không.
>
> Ngay bên dưới dải định nghĩa 5 tiêu chí là **Biểu đồ nhiệt dạng ma trận hai chiều (`Matrix Heatmap`)**, biểu diễn đồng thời **`20` học phần** theo hàng ngang nhân với **`5` cột tiêu chí `TC1–TC5`** cùng cột **`Tổng TB`** (trung bình cộng 5 tiêu chí) tách riêng bên phải và hàng **`TB toàn ĐH (20 môn)`** ở dưới đáy. Mỗi ô vừa ghi điểm số chính xác đến 2 chữ số thập phân, vừa được mã hóa bằng **5 dải sắc độ màu** phân tầng rõ rệt: từ đỏ đậm (`< 3,50` — cần cải thiện), cam (`3,50–3,84`), xanh nhạt (`3,85–4,14`), xanh trung (`4,15–4,44`) đến xanh đậm (`≥ 4,45` — xuất sắc).
>
> **Nhìn vào biểu đồ nhiệt theo 2 chiều ngang và dọc, ta rút ra ngay hai phát hiện rất giá trị mà biểu đồ đơn lẻ không thấy được:**
> * **Thứ nhất, khi quét theo hàng ngang (góc nhìn từng học phần):** Nhóm đầu bảng như `IT3150 · Project I` (`4,68/5`), `EM3211 · Nguyên lý Marketing` (`4,57/5`) hay `EE2000 · Tín hiệu và hệ thống` (`4,46/5`) phủ một dải xanh đậm đồng đều ở cả 5 tiêu chí `TC1–TC5`. Ngược lại, ở nhóm cuối bảng như `EM3130 · Kinh tế lượng`, `IT3030 · Kiến trúc máy tính` hay `EE3280`, sắc đỏ và cam kéo dài trên nhiều tiêu chí liên tiếp, chứng tỏ đây là những môn cần rà soát lại đồng bộ từ cách tổ chức lớp đến kiểm tra đánh giá chứ không phải lỗi ngẫu nhiên ở một khâu.
> * **Thứ hai, khi quét theo cột dọc xuống hàng trung bình đáy bảng (góc nhìn toàn hệ thống):** Trong khi 3 trụ cột nền tảng là `TC1 · Nội dung môn` (`4,21/5`), `TC2 · Phương pháp dạy` (`4,14/5`) và `TC4 · Học liệu & slide` (`4,13/5`) đều đạt mức tốt trên `4,1`, thì toàn bộ cột **`TC3 · Tạo hứng thú`** nhạt màu hẳn đi và ô tổng kết dưới đáy tự động đóng khung viền cam ở mức thấp nhất toàn trường là **`3,53 / 5`**, kế đến là **`TC5 · Kiểm tra & thi`** ở mức **`3,77 / 5`**. Điều này chỉ ra một kết luận chiến lược rất rõ ràng: đề cương và tài liệu của Bách khoa rất vững, điểm nghẽn chung toàn hệ thống nằm ở **khâu tương tác tạo hứng thú trên lớp (`TC3`)** và **công tác phản hồi kiểm tra quá trình (`TC5`)**.
>
> **Tại sao nhóm lựa chọn Biểu đồ nhiệt (Heatmap) đi kèm dải thẻ 5 tiêu chí cho phần này?** Bởi vì chúng ta cần trình bày cùng lúc `20 môn × 6 cột = 120 điểm dữ liệu` trên cùng thang đo `1–5`. Dải 5 thẻ phía trên giúp người xem hiểu rõ ngữ nghĩa từng tiêu chí ngay lập tức mà không phải rê chuột đoán chữ viết tắt, còn Heatmap bên dưới tận dụng cơ chế **xử lý thị giác tiền chú ý (*pre-attentive color perception*)**: não bộ nhận diện ngay mảng màu đỏ ở đáy và dải màu nhạt dọc cột `TC3` chỉ trong 2 giây trước cả khi đọc số. Loại biểu đồ này **phù hợp hơn hẳn biểu đồ cột chùm (`Grouped Bar Chart`)** (vì vẽ `20` môn nhân `5` tiêu chí sẽ tạo ra `100` thanh nhỏ san sát như răng lược, không thể nhìn ra quy luật toàn cột `TC3`), **tốt hơn hẳn biểu đồ mạng nhện (`Radar / Spider Chart`)** (vì chồng 20 đa giác lên nhau sẽ rối mù không đọc được, hơn nữa diện tích hình mạng nhện bị biến dạng tùy theo thứ tự sắp đặt các trục), và **trực quan hơn nhiều so với bảng số đen trắng thông thường** (vốn bắt người xem phải đọc và tự so nhẩm 120 con số).

---

### 4. Mục 3 · Bảng Dữ liệu Giàu trực quan kết hợp Thanh dữ liệu & Đường xu hướng nhỏ (Rich Data Table with Data Bars & Sparklines)

*[Thao tác: Cuộn xuống `3 · Bảng tra cứu tổng hợp (20 học phần · Data Bar & Sparkline)`, chỉ vào các thanh màu dưới từng con số và cột `Xu hướng ĐG 6 kỳ` bên phải, sau đó chuẩn bị nhấp vào dòng `IT3011`]*

> Khép lại Bước 01 là **Bảng tra cứu tổng hợp 20 học phần tích hợp trực quan nội dòng (`Rich Data Table`)**, kết hợp hai kỹ thuật biểu diễn vi mô ngay trong từng dòng bảng: **Thanh dữ liệu tỷ lệ (`Inline Data Bars`)** nằm dưới 5 cột chỉ số chính (*SV đánh giá `/5`*, *Điểm thi TB `/10`*, *Tỷ lệ đăng ký lớp `%`*, *Tỷ lệ trượt F `%`*, *Tỷ lệ hủy môn `%`*) và **Biểu đồ đường thu nhỏ (`Sparkline`)** ở cột cuối cùng biểu diễn xu hướng điểm đánh giá xuyên suốt 6 học kỳ.
>
> **Nhìn vào bảng tổng hợp này, người xem khai thác được mối tương quan chéo giữa các chỉ số khác đơn vị trên cùng một dòng:**
> * Ví dụ nhìn vào dòng **`EE2021 · Lý thuyết mạch điện I`**: thanh `SV đánh giá` vẫn đạt mức khá (`3,85 / 5`), nhưng thanh `Điểm thi TB` tụt ngắn và đổi sang màu đỏ (`5,44 / 10`), kéo theo thanh `Trượt (F)` vọt đỏ dài nhất bảng (`19,2%`). Đặt cạnh nhau như vậy giúp ta phân biệt ngay đây là môn **"khó về học thuật nhưng sinh viên vẫn ghi nhận chất lượng giảng dạy"**, hoàn toàn khác với **`EM3130 · Kinh tế lượng`** nơi cả thanh đánh giá (`2,80 / 5`) lẫn thanh hủy môn (`3,3%`) đều báo động cùng lúc.
> * Nhìn sang cột **`Xu hướng ĐG 6 kỳ` (Sparkline)** ngoài cùng bên phải: hai chấm tròn đánh dấu điểm đầu kỳ 1 và điểm cuối kỳ 6 giúp ta liếc nhanh là biết môn nào đang tiến bộ đi lên (như đường dốc lên của `IT3011`), môn nào đang đi ngang ở vùng thấp hoặc suy giảm (chấm cuối tô đỏ như `EM3130`, `IT3030`, `EE3280`).
>
> **Tại sao nhóm chọn Bảng tích hợp Data Bar & Sparkline ở cuối Bước 01?** Mỗi biểu đồ phía trên tối ưu cho một câu hỏi sàng lọc nhanh, nhưng trước khi xuất báo cáo hoặc chọn môn đi sâu, người quản lý luôn cần một nơi **đối chiếu con số chính xác tuyệt đối của cả 5 chỉ số có đơn vị đo khác hẳn nhau** (thang `5`, thang `10` và các dải `%` lớn nhỏ khác nhau). Cách trình bày này **hiệu quả hơn bảng số liệu Excel thuần túy** vì thanh Data Bar biến con số khô khan thành độ dài thị giác có màu cảnh báo, còn Sparkline nén cả lịch sử 3 năm vào một ô rộng `80px`. Đồng thời, nó **trung thực và dễ đọc hơn hẳn việc cố nhồi 5 chỉ số khác đơn vị vào một biểu đồ kết hợp đa trục (`Multi-axis Combo Chart`)**, vốn sẽ làm các đường cắt chéo hỗn loạn và bóp méo tỷ lệ.

*[Thao tác: Nhấp chuột trực tiếp vào dòng `IT3011 · Cấu trúc dữ liệu và thuật toán` trong bảng (hoặc trên Heatmap/Xếp hạng). Màn hình lập tức chuyển sang Bước `02 · Chi tiết học phần` và cuộn lên đầu trang]*

> Bây giờ, giả sử hội đồng chuyên môn muốn kiểm tra sâu một học phần cơ sở ngành xương sống của Trường CNTT&TT là **`IT3011 · Cấu trúc dữ liệu và thuật toán`**, em chỉ cần **nhấp chuột trực tiếp vào dòng `IT3011`** — hệ thống lập tức khoan sâu sang **Bước `02 · Chi tiết học phần`**.

---

## BƯỚC 02 · CHI TIẾT HỌC PHẦN (MỔ XẺ CẤU TRÚC NỘI TẠI, NGUYÊN NHÂN & XU HƯỚNG 6 KỲ)

### 5. Cụm 4 Thẻ KPI Riêng của Học phần `IT3011` (Sparkline 6 kỳ & Donut Ring)

*[Thao tác: Đứng ở đầu trang `02 · Chi tiết học phần`, chỉ vào 4 thẻ KPI của `IT3011`]*

> Bước sang **Bước `02`**, mọi bảng biểu so sánh 20 môn đã được thu gọn để không lặp lại bất kỳ thông tin nào của Bước 01. Mở đầu trang vẫn là **cụm 4 thẻ KPI đồng bộ đúng cấu trúc 4 chiều** với trang trước, nhưng lúc này là số liệu của riêng **`IT3011 · Cấu trúc dữ liệu và thuật toán`** trong 2 kỳ đối chiếu (`2024-2025 HK1 + HK2`), trong đó 2 thẻ đầu tích hợp **Sparkline 6 kỳ có đánh dấu chấm xanh hai kỳ đang lọc**, và 2 thẻ sau tích hợp **Donut Ring**:
> * **Điểm SV đánh giá:** đạt **`4,3 / 5`**, gắn nhãn xanh *Đạt mức đơn vị (`+0,20`)* so với trung bình Trường CNTT&TT (`4,11`) và toàn ĐH (`3,99`), kèm đường Sparkline đi lên đều đặn.
> * **Tỷ lệ đăng ký lớp:** đạt **`79,2%`** (`194 / 245` chỉ tiêu trên `4` lớp mở, quy mô giữ ổn định từ `99` xuống `96` lượt/kỳ qua 6 học kỳ).
> * **Tỷ lệ trượt môn (điểm F):** ở mức **`11,4%`** (`22 / 193` sinh viên hoàn thành nhận điểm F, tức `88,6%` qua môn với điểm tổng kết trung bình `7,31 / 10`).
> * **Tỷ lệ hủy học phần:** ở mức rất thấp **`2,0%`** (chỉ `4` lượt hủy trên tổng `198` lượt đăng ký ban đầu).
>
> Tuy nhiên, 4 con số trung bình này vẫn có thể che giấu những bất thường bên trong từng lớp hoặc hình dáng phân bố điểm. Vì vậy chúng ta đi tiếp xuống 3 tầng biểu đồ phân tích chuyên sâu bên dưới trước khi đưa ra kết luận cuối cùng.

---

### 6. Phần 1 (Bên trái) · Biểu đồ Cột nhóm Phân phối Điểm chữ `A–F` kết hợp Đường cong Xu hướng (Grouped Column Histogram + Smooth Distribution Curve)

*[Thao tác: Cuộn xuống `1 · Cấu trúc điểm số & sĩ số từng lớp lẻ`, chỉ vào biểu đồ bên trái `Phân phối điểm chữ A–F & đường xu hướng`]*

> Đầu tiên ở **Phần 1 bên trái** là **Biểu đồ cột nhóm phân phối tần suất điểm chữ từ `A` đến `F` kết hợp với đường cong trơn thể hiện xu hướng phổ điểm (`Grouped Column Chart + Smooth Distribution Curve`)**. Biểu đồ này biểu diễn tỷ lệ `%` sinh viên của `IT3011` ở từng bậc học lực chuẩn Bách khoa (`A: 8,5–10`, `B: 7,0–8,4`, `C: 5,5–6,9`, `D: 4,0–5,4`, `F: < 4 · trượt`), đặt từng cột màu của môn học đứng sát cạnh cột màu xám là trung bình các học phần khác trong Trường CNTT&TT, đồng thời phủ lên trên một **đường cong xanh đậm nối đỉnh phổ điểm** của môn đối chiếu với **đường cong nét đứt** của toàn Trường.
>
> **Nhìn vào biểu đồ này, ta đọc được ngay cấu trúc chất lượng học tập thật sự phía sau con số điểm trung bình `7,31/10`:**
> * Trên tổng số `193` sinh viên hoàn thành môn học, đường cong phổ điểm có dạng **một đỉnh chuẩn, dồn cao và khỏe ở vùng khá – giỏi**: bậc **`Điểm B`** chiếm tỷ trọng lớn nhất với **`44,6%`** (`86` sinh viên, vượt trung bình Trường CNTT&TT là `40,3%`), cộng với **`Điểm A`** đạt **`17,1%`** (`33` sinh viên) giúp hơn `61%` sinh viên đạt điểm khá giỏi trở lên.
> * Bậc trung bình **`Điểm C`** chiếm **`21,2%`** (`41` sinh viên); sau đó đường cong hạ thấp xuống ở nhóm cảnh báo học vụ **`Điểm D`** (**`5,7%`** — `11` sinh viên) và **`Điểm F`** (**`11,4%`** — `22` sinh viên). Tổng nhóm điểm yếu `D & F` là `17,1%`, bám rất sát mặt bằng chung của Trường CNTT&TT (`17,3%`).
> * Nhờ đường cong xu hướng nối đỉnh, ta khẳng định được đề thi và cách đánh giá của `IT3011` có độ phân loại chuẩn mực, **không hề bị hiện tượng "ảo giác điểm trung bình"** — tức là trường hợp điểm trung bình vẫn `7,0` nhưng phổ điểm bị lõm ở giữa, phân cực thành hai đầu một nửa điểm `A` và một nửa điểm `F`.
>
> **Tại sao nhóm lựa chọn Biểu đồ cột nhóm kết hợp Đường cong xu hướng phổ điểm?** Bởi vì thang điểm chữ `A → B → C → D → F` là **dữ liệu phân phối có thứ bậc cố định (*ordinal distribution*)**. Cột đứng giữ đúng trật tự từ giỏi đến trượt, đường cong trơn giúp mắt nắm bắt tức thì **hình dáng phân phối, vị trí đỉnh và độ dày của đuôi trượt `D–F`**, còn cột xám ghép sát bên cạnh cho phép so sánh từng bậc điểm với chuẩn đơn vị trên cùng đường gốc `0%`. Thiết kế này **phù hợp hơn hẳn biểu đồ tròn (`Pie Chart`)** (vì biểu đồ tròn làm đứt gãy trật tự tự nhiên `A → F`, không vẽ được đường cong hình chuông và không thể so sánh song song 5 bậc điểm giữa môn học với toàn Trường), đồng thời **chính xác hơn biểu đồ thanh chồng `100%` (`100% Stacked Bar`)** (vì trên thanh chồng `100%`, các bậc điểm nằm ở khúc giữa như `B, C, D` không có chung điểm xuất phát nên rất khó so độ chênh lệch với mặt bằng khoa).

---

### 7. Phần 1 (Bên phải) · Biểu đồ Cột đôi Đối chiếu Sĩ số Đăng ký với Chỉ tiêu Từng lớp lẻ (Paired Section Capacity Bar Chart)

*[Thao tác: Chỉ sang biểu đồ bên phải `Tỷ lệ đăng ký từng lớp so với chỉ tiêu`, rê chuột vào nhóm cột màu cam cuối cùng `SEC0228` (`54` vs `60`, nhãn `90%`)]*

> Đặt song song ở **Phần 1 bên phải** là **Biểu đồ cột đôi cấp lớp học phần (`Paired Bar Chart`)** dùng để biểu diễn trực tiếp **sĩ số sinh viên thực tế đăng ký** (cột bên trái, tự động đổi màu xanh khi `< 90%`, cam khi gần đủ chỉ tiêu `90–100%`, và đỏ khi vượt `> 100%` chỉ tiêu) đứng cạnh **chỉ tiêu mở lớp tối đa** (cột xám bên phải) cho **từng lớp học phần cụ thể** trong 2 kỳ gần nhất, kèm nhãn viên thuốc báo tỷ lệ `%` ngay trên đỉnh mỗi cặp cột. Toàn bộ giảng viên được ẩn danh dưới nhãn `Lớp 1`, `Lớp 2` và mã lớp `SEC...`.
>
> **Nhìn vào biểu đồ này, ta phát hiện ngay chi tiết vận hành mà con số KPI tổng `79,2%` ở đầu trang không thể tiết lộ:**
> * Trong kỳ `HK1 · 24–25`, hai lớp mở ra rất cân bằng: `SEC0181 (Lớp 1)` có `46 / 60` sinh viên (`76,7%`) và `SEC0182 (Lớp 2)` có `52 / 65` sinh viên (`80,0%`).
> * Nhưng sang kỳ `HK2 · 24–25`, dù tổng hai lớp vẫn là `96 / 120` chỗ (`80,0%`), sự phân bổ giữa hai lớp bắt đầu lệch nhau: trong khi `SEC0227 (Lớp 1)` chỉ có **`42 / 60`** sinh viên (`70,0%`, còn trống `18` chỗ), thì **`SEC0228 (Lớp 2)` đã vọt lên cột màu cam `54 / 60` sinh viên — chạm ngưỡng `90,0%` gần đủ chỉ tiêu** (chỉ còn trống đúng `6` chỗ, thường do sinh viên dồn vào ca học có khung giờ đẹp hơn). Nhờ thấy sớm điều này, giáo vụ có thể chủ động cân đối lại khung giờ hoặc giới hạn trần điều phối giữa hai lớp ở kỳ tiếp theo.
>
> **Tại sao nhóm lựa chọn Biểu đồ cột đôi đặt sĩ số cạnh chỉ tiêu cho từng lớp?** Bởi vì trong thực tế đào tạo đại học, mỗi lớp được xếp vào phòng học hoặc quy mô khác nhau (`33` chỗ, `60` chỗ, `65` chỗ). Đặt hai cột thực tế và chỉ tiêu đứng sát nhau giúp người xem đọc được **cả quy mô tuyệt đối lẫn mức độ chạm trần phòng học**. Cách biểu diễn này **khắc phục trực tiếp điểm yếu của biểu đồ gốc trong sách *The Big Book of Dashboards* (Chapter 2, Hình 2.1)** — nơi tác giả chỉ vẽ một cột sĩ số duy nhất kèm một đường trung bình ngang, khiến một lớp `35` sinh viên học trong phòng máy `33` chỗ bị nhìn nhầm là lớp vắng, trong khi thực tế lớp đó đã quá tải `106%`. Nó cũng **đầy đủ hơn biểu đồ chỉ vẽ mỗi con số `%` lấp đầy**, vì chỉ nhìn `%` sẽ không biết đó là lớp lý thuyết lớn `65` chỗ hay lớp thực hành nhỏ `30` chỗ.

---

### 8. Phần 2 · Biểu đồ Pareto `80/20` Chẩn đoán Nguyên nhân Trượt môn & Hủy học phần (Pareto Combo Chart)

*[Thao tác: Cuộn xuống `2 · Chẩn đoán nguyên nhân trượt môn & hủy học phần (Pareto 80/20)`, chỉ vào 3 cột màu xanh đầu tiên, đường cong màu cam cộng dồn và vạch đứt đỏ `Mốc Pareto 80%`]*

> Sau khi đã biết ở Phần 1 là trong hai kỳ qua `IT3011` có `22` sinh viên trượt điểm F và `4` sinh viên hủy môn (tổng cộng `26` trường hợp), câu hỏi quản lý quan trọng tiếp theo là: *"Vì sao các em trượt hoặc bỏ giữa chừng, và bộ môn nên bắt tay sửa từ đâu để hiệu quả nhất?"*. Để trả lời câu hỏi đó, ở **Phần 2**, nhóm thiết kế **Biểu đồ kết hợp Pareto `80/20` (`Pareto Chart`)**.
>
> Biểu đồ này kết hợp **hai lớp hình học trên hai trục tung**: trục tung bên trái và **các cột đứng sắp xếp giảm dần từ trái sang phải** biểu diễn số lượng sinh viên gặp từng nhóm nguyên nhân; trục tung bên phải (`0%–100%`) và **đường gấp khúc màu cam** biểu diễn **tỷ lệ phần trăm tích lũy cộng dồn**, đi kèm **đường tham chiếu nét đứt màu đỏ tại `Mốc Pareto 80%`**. Những cột nằm từ đầu cho tới điểm đường tích lũy cắt qua mốc `80%` được tô **màu xanh đậm** (nhóm nguyên nhân cốt lõi), các cột còn lại được tô **màu xám nhạt** (nhóm nguyên nhân thứ yếu).
>
> **Nhìn vào biểu đồ Pareto của `IT3011`, quy luật 80/20 hiện ra cực kỳ sắc nét:**
> * Nguyên nhân lớn nhất là **Khó vận dụng thuật toán vào bài thi** với **`10` sinh viên** (chiếm `38,5%`); cộng thêm nguyên nhân thứ hai là **Hổng kiến thức lập trình nền tảng** với **`7` sinh viên** (`26,9%`) thì đường tích lũy màu cam đã vọt lên **`65,4%`**; và khi cộng tiếp nguyên nhân thứ ba là **Chưa hoàn thành đủ bài tập & thực hành** với **`4` sinh viên** (`15,4%`), đường tích lũy chạm mức **`80,8%`**, chính thức vượt qua vạch đỏ `Mốc Pareto 80%`.
> * Hai nhóm nguyên nhân phía sau màu xám (*Quá tải lịch học & trùng lịch thi* `3` SV và *Bỏ thi / nguyên nhân cá nhân* `2` SV) gộp lại chỉ chiếm chưa đầy `20%`. Điều này giúp bộ môn ra quyết định rất trọng tâm: chỉ cần tập trung giải quyết **3 cột màu xanh đầu tiên** — ví dụ bổ sung bài kiểm tra rà soát code C/C++ đầu kỳ và tăng bài tập thực hành chấm tự động trước kỳ thi — là đã giải quyết được hơn **`80%`** gốc rễ gây trượt và hủy học phần.
>
> **Tại sao nhóm lựa chọn Biểu đồ Pareto thay vì các biểu đồ khác?** Mục đích của phân tích nguyên nhân lỗi không chỉ là xem cái gì nhiều nhất, mà là **xác định điểm cắt ưu tiên phân bổ nguồn lực (*vital few vs. trivial many*)**. Biểu đồ Pareto **vượt trội hơn hẳn biểu đồ cột đơn thuần hoặc biểu đồ tròn (`Pie Chart`)**, bởi vì cột thường hay biểu đồ tròn chỉ cho biết tỷ trọng rời rạc của từng lý do riêng lẻ (`38%`, `27%`, `15%`...), buộc người xem phải tự cộng nhẩm trong đầu mới biết cần gom bao nhiêu nguyên nhân đầu tiên để xử lý được đại đa số (`80%`) vấn đề.

---

### 9. Phần 3 · Lưới `2×2` Diễn biến Lịch sử qua 6 Học kỳ (`2022–2025`)

*[Thao tác: Cuộn xuống `3 · Diễn biến lịch sử qua 6 học kỳ (2022–2025)` sao cho thấy rõ 2 biểu đồ hàng trên trước, sau đó đến 2 biểu đồ hàng dưới]*

> Ba phần trên đã mổ xẻ rất kỹ bức tranh hiện tại của `2` kỳ gần nhất. Nhưng một nhà quản lý giỏi luôn phải hỏi thêm: *"Kết quả hiện tại là xu hướng bền vững nhiều năm hay chỉ là biến động nhất thời của một kỳ?"*. Vì vậy ở **Phần 3**, nhóm bố trí **lưới `2×2` gồm 4 biểu đồ xu hướng qua 6 học kỳ liên tiếp (`HK1 · 22–23` đến `HK2 · 24–25`)**, khớp tương ứng 1–1 với đúng 4 thẻ KPI ở đầu trang. Trên cả 4 biểu đồ, vùng nền màu xanh nhạt phía bên phải đều đánh dấu rõ **`Kỳ đối chiếu`** (`HK1` và `HK2` năm `24–25`) để người xem liên kết mạch lạc giữa hiện tại và lịch sử. Em xin đi kỹ từng biểu đồ trong 4 biểu đồ này:

#### 9A. Biểu đồ 1 (Trái trên) · Biểu đồ Hộp & Râu kết hợp Đường xu hướng và Chấm từng lớp (`Boxplot + Line Trend + Section Dots`)

*[Thao tác: Chỉ kỹ vào biểu đồ `Xu hướng điểm đánh giá & Boxplot phân bố đơn vị` ở góc trái trên, rê chuột vào hộp xám và các chấm tròn xanh của kỳ `HK2 · 24–25`]*

> Đầu tiên, giàu hàm lượng thống kê nhất trên toàn bộ dashboard là **Biểu đồ Hộp và Râu (`Boxplot`) kết hợp với Đường xu hướng trung bình học phần và Chấm phân tán từng lớp lẻ qua 6 học kỳ**. Để người xem dễ theo dõi, biểu đồ này được cấu tạo từ **3 lớp thông tin chồng khít lên nhau trên cùng thang điểm `2,5 – 5,0`**:
> 1. **Lớp nền là chuỗi 6 chiếc Hộp màu xám (`Boxplot`)** ở 6 học kỳ, biểu diễn sự phân bố điểm khảo sát của *toàn bộ các lớp thuộc những học phần khác trong Trường CNTT&TT* (đã loại trừ chính `IT3011` ra khỏi mẫu chuẩn để đảm bảo tính độc lập thống kê):
>    * **Cạnh dưới và cạnh trên của thân hộp chữ nhật** chính là tứ phân vị thứ nhất (`Q1` — mốc `25%`) và tứ phân vị thứ ba (`Q3` — mốc `75%`). Nghĩa là chiếc hộp xám ôm trọn **`50%` số lớp tiêu biểu nằm ở khoảng giữa** của Trường CNTT&TT; hộp càng dẹt chứng tỏ mặt bằng các môn trong kỳ đó đồng đều, hộp càng kéo dài chứng tỏ chất lượng giữa các môn phân hóa rộng.
>    * **Vạch ngang đậm màu xám đen cắt ngang bên trong hộp** là **Trung vị (`Median` — mốc `50%`)** của đơn vị — thước đo chuẩn xác hơn số trung bình cộng vì không bị kéo lệch bởi một vài môn điểm quá thấp hay quá cao đột biến.
>    * **Hai đoạn râu thẳng đứng kèm vạch chặn ở hai đầu (`Whiskers`)** vươn tới điểm của lớp thấp nhất (`Min`) và lớp cao nhất (`Max`) trong Trường ở học kỳ đó.
> 2. **Lớp thứ hai là các chấm tròn màu xanh nhạt**: mỗi chấm biểu diễn điểm đánh giá thực tế của **từng lớp học phần lẻ** thuộc môn `IT3011` mở trong kỳ đó.
> 3. **Lớp trên cùng là đường gấp khúc màu xanh đậm kèm con số trên đỉnh**: nối điểm đánh giá trung bình gộp của `IT3011` xuyên suốt 6 học kỳ.
>
> **Nhìn vào biểu đồ Boxplot kết hợp này, ta đọc được câu chuyện cải tiến chất lượng rất thuyết phục suốt 3 năm của `IT3011`:**
> * Đường xanh đậm đi lên đều đặn qua từng kỳ một mà không hề đứt gãy: từ **`3,86`** (`HK1 · 22–23`) → **`3,94`** → **`4,08`** → **`4,13`** → **`4,24`** → đạt **`4,37 / 5`** ở `HK2 · 24–25`.
> * Đặc biệt, nhờ đặt trên nền hộp xám của Trường CNTT&TT, ta thấy rõ **sự dịch chuyển vị thế tương đối**: ở hai học kỳ đầu năm `2022–2023`, mức `3,86` và `3,94` của `IT3011` vẫn còn nằm **phía dưới vạch trung vị của hộp xám** (`3,92` và `4,04`), tức là ở nửa dưới của Trường. Từ `HK1 · 23–24` (`4,08`), môn học bứt lên trên vạch trung vị (`4,03`), leo dần lên nửa trên của hộp, và đến kỳ `HK2 · 24–25` (`4,37`), đường xanh đã **vượt hẳn lên phía trên nắp hộp `Q3` (`4,33`)** — khẳng định `IT3011` hiện đã lọt vào **nhóm 25% học phần được sinh viên đánh giá cao nhất Trường CNTT&TT**. Hơn nữa, các chấm tròn xanh nhạt của từng lớp bám rất sát đường trung bình, cho thấy các lớp mở song song có chất lượng giảng dạy rất đồng đều, không có lớp nào bị tụt lại phía dưới.
>
> **Tại sao nhóm lựa chọn Boxplot kết hợp Đường xu hướng ở đây?** Nếu chúng ta chỉ vẽ **biểu đồ đường thông thường gồm 2 đường** (một đường môn học, một đường trung bình Trường), người xem chỉ biết `IT3011` cao hơn trung bình khoảng `0,24` điểm, nhưng hoàn toàn mù mờ không biết `+0,24` điểm đó chỉ mới nhỉnh hơn mức giữa hay đã lọt vào Top `25%` dẫn đầu của Trường, cũng không thấy được biên độ dao động giữa các lớp lẻ. Ngược lại, nếu dùng **biểu đồ cột bắt đầu từ gốc `0` đến `5`** (như Hình 2.4 trong sách *The Big Book of Dashboards*), toàn bộ các cột đều cao xấp xỉ nhau quanh vạch `4` nên sự tiến bộ quý giá từ `3,86` lên `4,37` bị nén phẳng, mắt thường khó nhận ra. Boxplot kết hợp trục tung cắt hợp lý (`2,5–5,0`) nén trọn vẹn **5 tham số phân phối của cả đơn vị (`Min, Q1, Median, Q3, Max`) + độ lệch từng lớp lẻ + xu hướng 6 kỳ** vào chung một biểu đồ cực kỳ sáng rõ.

---

#### 9B. Biểu đồ 2 (Phải trên) · Biểu đồ Cột chồng Phân đoạn Lớp kết hợp Đường chuẩn Đơn vị (`Stacked Section Column Chart + Benchmark Line`)

*[Thao tác: Chỉ sang biểu đồ bên phải trên `Xu hướng lượt đăng ký & số lớp mở qua 6 kỳ`, rê chuột vào một đốt lớp trong cột]*

> Cạnh bên ở góc phải trên là **Biểu đồ cột chồng phân đoạn theo từng lớp học phần kết hợp đường chuẩn nét đứt (`Stacked Column Chart + Dashed Benchmark Line`)**, biểu diễn diễn biến quy mô sinh viên đăng ký và số lớp mở của `IT3011` qua 6 học kỳ. Trên biểu đồ này, chiều cao mỗi cột là **tổng lượt sinh viên đăng ký của cả học kỳ**, bên trong thân cột được **chia thành từng đốt chồng lên nhau tương ứng với từng lớp lẻ** mở trong kỳ đó; trên đỉnh cột ghi tổng số sinh viên kèm mũi tên **`▲/▼ %` tăng giảm so với kỳ liền trước**, dưới chân trục hoành ghi rõ số lớp mở (`3 lớp`, `2 lớp`...), còn **đường nét đứt màu xám** là quy mô đăng ký trung bình của 1 học phần trong Trường CNTT&TT.
>
> **Nhìn vào biểu đồ, ta nắm bắt đồng thời cả tổng cầu lẫn cơ cấu chia lớp qua 3 năm:**
> * Tổng lượt đăng ký của `IT3011` giữ nhịp rất ổn định trong khoảng **`86` đến `99` sinh viên mỗi kỳ** (`99 → 86 → 97 → 91 → 98 → 96`), có dao động nhẹ theo chu kỳ học kỳ 1 đông hơn học kỳ 2 nhưng luôn nằm ổn định quanh và nhỉnh hơn đường chuẩn trung bình môn của Trường CNTT&TT.
> * Nhìn vào số đốt bên trong cột: ở kỳ đầu tiên `HK1 · 22–23`, học phần chia làm **`3` đốt (`3 lớp`)** cho `99` sinh viên (trung bình chỉ `33` SV/lớp); từ `HK2 · 22–23` trở đi, bộ môn đã điều chỉnh chuẩn xác xuống còn **`2` đốt (`2 lớp/kỳ`)** với kích thước hai đốt rất cân nhau (~`42–54` SV/lớp), giúp tối ưu phòng học và giảng viên suốt 5 kỳ liên tiếp.
>
> **Tại sao nhóm chọn Biểu đồ cột chồng phân đoạn lớp thay vì biểu đồ khác?** Trong tài liệu gốc *Chapter 2 (Hình 2.2 và 2.3)*, tác giả phải vẽ **hai biểu đồ cột tách rời nhau** (một biểu đồ cho tổng sinh viên theo năm học và một biểu đồ riêng cho số lớp mở theo năm học). Thiết kế gộp thành **một biểu đồ cột chồng chia đốt theo từng học kỳ** của nhóm **hiệu quả hơn hẳn hai biểu đồ cột rời** vì chỉ trong một ánh nhìn, người quản lý đọc được đồng thời **3 tầng dữ liệu**: tổng quy mô cầu của môn học (đỉnh cột), số lượng lớp mở ra (số đốt), và sĩ số giữa các lớp có chia đều nhau hay bị lệch (độ cao từng đốt), đồng thời giữ nguyên chi tiết theo từng học kỳ chứ không gộp theo năm làm che mất nhịp dao động giữa HK1 và HK2.

---

#### 9C & 9D. Biểu đồ 3 & 4 (Hàng dưới) · Bộ đôi Biểu đồ Đường vùng Tách trục cho `Tỷ lệ trượt môn (điểm F)` và `Tỷ lệ hủy học phần` (`Small-Multiple Area-Line Trend Charts`)

*[Thao tác: Cuộn nhẹ xuống hàng dưới của Phần 3 để thấy trọn cả 2 biểu đồ `Xu hướng tỷ lệ trượt môn (điểm F) qua 6 kỳ` bên trái và `Xu hướng tỷ lệ hủy học phần qua 6 kỳ` bên phải]*

> Xuống hàng dưới của Phần 3 là **bộ đôi Biểu đồ đường xu hướng có tô vùng mờ bên dưới (`Area-Line Trend Charts`)**, đặt song song để theo dõi hai chỉ số rủi ro đầu ra của sinh viên qua 6 học kỳ: bên trái là **Tỷ lệ trượt môn nhận điểm F** (màu đỏ đậm, trục tung `0% – 20%`) và bên phải là **Tỷ lệ hủy / rút học phần giữa kỳ** (màu cam đậm, trục tung tinh chỉnh `0% – 4%`). Cả hai đều đi kèm **đường nét đứt màu xám** biểu diễn mức trung bình của các học phần khác cùng Trường CNTT&TT và ghi rõ số lượng sinh viên tuyệt đối (`10 SV`, `2 SV`...) ngay dưới nhãn từng học kỳ.
>
> **Nhìn vào hai biểu đồ đường này, ta kiểm chứng được tính ổn định của chuẩn đầu ra:**
> * Ở **biểu đồ bên trái (`Tỷ lệ trượt môn điểm F`)**: đường màu đỏ của `IT3011` duy trì rất ổn định quanh ngưỡng `10% – 12,5%` suốt 3 năm (`10,2% → 11,8% → 12,5% → 12,2% → 11,2% → 11,6%`, tương đương `10–12` sinh viên trượt mỗi kỳ) và bám sát ngay phía trên đường nét đứt trung bình Trường CNTT&TT (`10,2% – 11,6%`). Điều này cho thấy độ khó đề thi của học phần được kiểm soát nhất quán qua các năm, phản ánh đúng tính phân loại tự nhiên của môn cơ sở ngành thuật toán chứ không xảy ra cú sốc đề thi quá khó đột ngột ở kỳ nào.
> * Ở **biểu đồ bên phải (`Tỷ lệ hủy học phần`)**: đường màu cam cho thấy tỷ lệ sinh viên bỏ môn giữa kỳ đã giảm rõ rệt từ mức `2,9%` (`3` SV ở `HK1 · 22–23`) xuống đáy `1,0% – 1,1%` trong năm học `2023–2024`, và hiện neo ổn định ở mức rất thấp **`2,0%`** (`2` SV/kỳ) trong cả hai kỳ năm `2024–2025`, hoàn toàn tương đương với đường chuẩn Trường CNTT&TT (`1,7% – 2,1%`).
>
> **Tại sao nhóm lựa chọn Biểu đồ đường vùng (`Area-Line`) và bắt buộc tách thành 2 biểu đồ độc lập thay vì gộp chung?** Ở đây có hai quyết định thiết kế rất quan trọng:
> * **Thứ nhất, tại sao chọn biểu đồ đường vùng thay vì biểu đồ cột?** Khi cần theo dõi sự biến thiên liên tục của một tỷ lệ `%` qua 6 mốc thời gian và so sánh độ dốc hay điểm giao cắt với đường chuẩn đơn vị, **biểu đồ đường thể hiện hướng vận động mượt và rõ hơn hẳn 12 cột đứng đặt xen kẽ**; lớp màu nền nhạt bên dưới (`area fill`) giúp mắt cảm nhận trực quan "độ dày rủi ro" (vùng tô màu càng thấp sát trục hoành thì môn học càng an toàn).
> * **Thứ hai, tại sao tách thành 2 biểu đồ ngang hàng với 2 thang đo riêng (`0–20%` và `0–4%`) thay vì gộp vào 1 biểu đồ đường chung trục `0–100%` hoặc biểu đồ 2 trục tung trái–phải (`Dual-Axis Line Chart`)?**
>   * Nếu vẽ chung trên thang `0% – 100%` (hoặc vẽ tỷ lệ qua môn `~89%` chung với tỷ lệ hủy `~2%`), cả hai đường sẽ bị ép bẹp sát nóc và sát đáy biểu đồ thành những đường thẳng tắp, khiến một biến động tăng gấp đôi tỷ lệ hủy từ `1,0%` lên `2,0%` bị triệt tiêu hoàn toàn trên màn hình.
>   * Ngược lại, nếu nhồi cả hai đường trượt môn (`~11%`) và hủy môn (`~2%`) vào **chung một biểu đồ 2 trục tung (`Dual-Axis`)**, việc hai đường cắt chéo nhau do khác hệ quy chiếu sẽ gây ra **ảo giác tương quan giả** (người đọc nhìn thoáng qua dễ tưởng tỷ lệ hủy cao vượt tỷ lệ trượt). Việc tách thành hai khung đồng dạng đặt cạnh nhau (*Small Multiples*) vừa phóng đại đúng độ phân giải cần thiết cho từng chỉ số, vừa giữ được sự trung thực tuyệt đối của dữ liệu.

---

### 10. Phần 4 (Cuối trang) · Khung Đánh giá Tổng hợp & Đề xuất Hành động (Rule-Based Decision Panel)

*[Thao tác: Cuộn xuống cuối trang tới `4 · Đánh giá tổng hợp & đề xuất hành động`, mở nhẹ mục `Xem tiêu chí đánh giá tự động` bên dưới khung; nếu còn thời gian có thể đổi thử hộp chọn `HỌC PHẦN` ở thanh lọc lên môn `EM3130` hoặc `EE2021` trong vài giây để minh họa khung tự động đổi kết luận rồi trả về `IT3011`]*

> Cuối cùng, sau khi người xem đã kiểm tra trọn vẹn mọi tầng bằng chứng từ phổ điểm chữ, sĩ số từng lớp, nguyên nhân Pareto cho tới lịch sử 3 năm, **Phần 4 ở cuối trang** đóng vai trò **chốt lại kết luận đánh giá và chuyển hóa dữ liệu thành hành động quản trị cụ thể (`Data-to-Action`)**.
>
> Khung **Đánh giá tổng hợp & đề xuất hành động** được chia làm **2 cột quyết định độc lập**, vận hành hoàn toàn tự động dựa trên bộ quy tắc ngưỡng công khai có thể mở xem ngay bên dưới (*Xem tiêu chí đánh giá tự động*):
> * **Ở cột 1 (`Quy mô & chỉ tiêu mở lớp`):** Hệ thống đánh giá trạng thái **`Ổn định`** và đề xuất **`Giữ quy mô hiện tại`**, vì tổng tỷ lệ đăng ký lớp của `IT3011` đạt `79,2%` (nằm trong vùng cân đối `60–90%`) và nhu cầu tăng nhẹ `3,2%` so với năm học trước — kết hợp với phát hiện từ biểu đồ cột đôi ở Phần 1, bộ môn chỉ cần giữ nguyên `2` lớp/kỳ và điều tiết nhẹ thời khóa biểu giữa `Lớp 1` (`70%`) và `Lớp 2` (`90%`).
> * **Ở cột 2 (`Chất lượng giảng dạy & kết quả học tập`):** Hệ thống gắn nhãn xanh **`Đạt chuẩn`** với kết luận **`Chất lượng giảng dạy & học tập ổn định`**, nhờ điểm khảo sát đạt `4,30 / 5` (cao hơn mặt bằng Trường CNTT&TT là `4,11`) và tỷ lệ qua môn đạt `88,6%` (điểm tổng kết trung bình `7,31 / 10`). Khung đánh giá cũng chỉ rõ luôn trong 5 tiêu chí sinh viên chấm cho `IT3011`, điểm mạnh nhất là **`TC2 · Phương pháp dạy` (`4,53 / 5`)** và tiêu chí có dư địa cải thiện thêm là **`TC3 · Tạo hứng thú` (`3,96 / 5`)** — ăn khớp hoàn toàn với gợi ý tăng bài tập thực hành tương tác ở biểu đồ Pareto Phần 2.
>
> *(Nếu đổi sang học phần khác trên bộ lọc, khung đánh giá cuối trang này sẽ lập tức tự động suy luận lại theo dữ liệu thực của môn đó: chẳng hạn với `IT3030 · Kiến trúc máy tính` có nhu cầu giảm sâu sẽ đề xuất **Cân nhắc gộp hoặc giảm lớp**; với `EM3130 · Kinh tế lượng` sẽ cảnh báo đỏ **Ưu tiên xem lại chất lượng giảng dạy**; hay với `EE2021 · Lý thuyết mạch điện I` giảng dạy ổn nhưng trượt `19,2%` sẽ đề xuất **Theo dõi độ khó & hỗ trợ sinh viên**).*

---

## PHẦN KẾT THÚC · MINH BẠCH NGUỒN & HỒ SƠ BÀN GIAO

*[Thao tác: Chỉ nhẹ vào mục `Nguồn & dữ liệu` ở góc dưới thanh điều hướng bên trái (hoặc nhấp sang trong 5 giây để kết bài)]*

> Khép lại luồng phân tích 2 bước, toàn bộ hồ sơ kiểm chứng nguồn công bố của Đại học Bách khoa Hà Nội, ranh giới minh bạch giữa dữ liệu công khai cấp trường với tập dữ liệu mô phỏng cấp lớp học phần (`seed 42`), cùng các tệp bàn giao gồm báo cáo, slide, Excel và cơ sở dữ liệu SQLite đều được nhóm tích hợp đầy đủ tại trang **`Nguồn & dữ liệu`** bên thanh trái.
>
> Tổng kết lại, với kiến trúc **2 bước tách bạch từ sàng lọc vĩ mô 20 học phần đến chẩn đoán vi mô từng học phần** và việc lựa chọn có chủ đích từng loại biểu đồ cho đúng bản chất dữ liệu, dashboard **BK Teaching Insights** giúp nhà quản lý đào tạo đi trọn một chu trình khép kín: **Phát hiện đúng điểm nóng → Hiểu đúng nguyên nhân gốc rễ → Kiểm chứng đúng xu hướng dài hạn → Ra đúng quyết định hành động**.
>
> Phần trình bày của nhóm em đến đây là kết thúc. Em xin cảm ơn thầy cô và các bạn đã lắng nghe, nhóm rất mong nhận được ý kiến nhận xét và câu hỏi từ thầy cô ạ!
