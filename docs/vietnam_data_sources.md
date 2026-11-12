# Nguồn dữ liệu đại học Việt Nam cho dashboard giảng dạy

Ngày kiểm tra: **11/11/2026**. Đã ghi nhận **23 nguồn**, trong đó có dữ liệu
tổng hợp đã thu thập từ Bách khoa Hà Nội, Công nghiệp Hà Nội, UIT, Khoa học
Tự nhiên ĐHQG TP.HCM và Luật Hà Nội. Không đồng nhất số nguồn với số bộ
dữ liệu tải hoàn chỉnh. Chi tiết truy cập, giới hạn và URL ở
[`data/real/vietnam/source_catalog.csv`](../data/real/vietnam/source_catalog.csv).

## Những nguồn nên ưu tiên

| Nguồn | Dữ liệu có hoặc được công bố | Tình trạng trong repository |
|---|---|---|
| [Bách khoa Hà Nội: khảo sát tốt nghiệp 2017](https://hust.edu.vn/uploads/sys/quality-assurance/2019/05/cea-04-03-03-tong-hop-khao-sat-sv-tot-nghiep-2017.382459.20493.pdf) | Các phân phối việc làm và thu nhập; biểu đồ đánh giá đào tạo | Đã trích 38 dòng số đếm/tỷ lệ; không ước lượng số lượng từ chiều dài cột |
| [Bách khoa Hà Nội: học phần lý luận chính trị](https://hust.edu.vn/vi/news/cong-tac-dang-va-doan-the/ban-tuyen-giao-va-dan-van-trung-uong-khao-sat-ket-qua-trien-khai-ket-luan-so-94-kl-tw-tai-dai-hoc-bach-khoa-ha-noi-655408.html) | Hài lòng 3,4/4 năm học 2023–2024, hai mốc người học B-learning | Đã lưu 3 chỉ tiêu, thiếu số phiếu và điểm theo môn |
| [Bách khoa Hà Nội: khảo sát SCLS 2024](https://scls.hust.edu.vn/vi/news/diem-tin/sinh-hoat-cong-dan-doi-thoai-giua-nha-truong-va-sinh-vien-truong-hoa-va-khoa-hoc-su-song-nam-hoc-2023-2024-168.html) | 1.953 người tham gia, chiếm 34% sinh viên SCLS | Đã lưu 2 chỉ tiêu; không phải đánh giá toàn HUST |
| [HaUI: báo cáo khảo sát 2023](https://www.haui.edu.vn/media/29/uffile-upload-no-title29818.pdf) | Mẫu khảo sát 25.054; điểm, chỉ số và tỷ lệ hài lòng cấp trường; chỉ số đơn vị 2021–2023 | Đã lưu 44 dòng cấp trường, 1.408 dòng đơn vị–năm, 407 dòng so sánh BI |
| [UIT: giảng dạy HKI 2017–2018](https://dbcl.uit.edu.vn/sites/default/files/uploads/files/202202/bc_khao_sat_mon_hoc_hki_2017-2018_toan_truong.pdf) | Theo đơn vị, loại môn; số lớp, lượt đăng ký, phiếu và tỷ lệ phản hồi | Đã lưu 13 dòng tổng hợp; có mẫu số để tính response rate |
| [Đại học Giáo dục, ĐHQGHN: blended learning](https://data.mendeley.com/datasets/289trw52t9/2) | 472 phản hồi; 62 tiêu chí thang 1–5 | Đã xác minh metadata và CC BY 4.0; chưa lấy file dữ liệu |
| [Đại học Mở TP.HCM: môn–giảng viên HKI 2023–2024](https://www.oude.edu.vn/www/uploads/files/Ket_qua_khao_sat/y_kien_phan_hoi_cua_nguoi_hoc_ve_hd_giang_vien/2024/233_bao_cao_khao_sat_phan_hoi_thong_tin_ve_mon_hoc_va_giang_vien_cua_hk1_2023_2024.pdf) | Bảng chỉ mục có môn, giảng viên, địa điểm, số SV đăng ký/đánh giá, C1–C26, TB | Chưa lấy toàn bộ: PDF khoảng 22,3 MB vượt giới hạn công cụ |
| [Đại học Mở Hà Nội: báo cáo giảng dạy nhiều kỳ](https://biotech.hou.edu.vn/ho-tro-sinh-vien/bao-cao-ket-qua-khao-sat-ve-hoat-dong-giang-day-cua-giang-vien/) | Kho báo cáo 2021–2026 của Viện CNSH và CNTP | Đã xác minh danh mục; PDF thử đọc bị quá dung lượng/lỗi cache |
| [HCMUS: hỗ trợ và cơ sở vật chất 2023](https://ktdbcl.hcmus.edu.vn/attachments/article/840/16-Phong%20QTTB.pdf) | Điểm và tỷ lệ hài lòng, phân biệt cán bộ và sinh viên | Đã lưu 9 dòng; chưa xác định mẫu số/thang tối đa |
| [Đại học Luật Hà Nội: thư viện 2025](https://thuvien.hlu.edu.vn/KIPOSDATA0/KIPOSSysWebFiles/files/DamBaoChatLuong/TongHopKetQuaKhaoSat2025.pdf) | Số đếm theo bốn mức hài lòng, tài liệu in và tài liệu số | Đã lưu 20 dòng của 5 nội dung |

Mẫu 472 của Đại học Giáo dục gồm **432 sinh viên và 40 giảng viên**, theo
[bài báo dữ liệu](https://pmc.ncbi.nlm.nih.gov/articles/PMC13285222/).
Hai vai trò phải được tách khi phân tích. Cần kiểm tra file có mã môn/lớp,
giảng viên và học kỳ hay chỉ có mã câu hỏi trước khi chọn thay thế bộ demo.

## Những nguồn khác đã xác minh

| Nguồn | Phạm vi / khả năng sử dụng | Giới hạn |
|---|---|---|
| [Báo cáo thường niên HUST 2020–2023](https://hust.edu.vn/vi/about/bao-cao-thuong-nien.html) | Thống kê hoạt động theo năm | Chưa lấy bảng; PDF 2023 khoảng 61,6 MB quá lớn cho công cụ |
| [Báo cáo HUST 2024](https://hust.edu.vn/vi/ba-cong-khai/bao-cao-thuong-nien-nam-2024.html) | Đầu mối số liệu mới | Chưa trích tài liệu nhúng; không dùng số ở footer làm số liệu năm báo cáo |
| [Ba công khai HUST](https://www.hust.edu.vn/vi/ba-cong-khai/thong-tin-cong-khai-313404.html) | Chất lượng, cơ sở vật chất, giảng viên, tài chính | Chưa đọc từng biểu; không có bằng chứng đây là dữ liệu khảo sát từng phiếu |
| [HaUI: khảo sát 2025](https://www.haui.edu.vn/media/29/uffile-upload-no-title29833.pdf) | 2.969 người học ở 9 khoa, 3 trường trực thuộc | Bộ câu hỏi/phạm vi khác 2023; có số mô tả không khớp biểu đồ, cần đối chiếu bản gốc |
| [HCMUTE: báo cáo giảng dạy theo kỳ](https://qao.hcmute.edu.vn/TopicId/0b026216-a7ce-41ba-ac3b-7480305176b5/khao-sat-sv-danh-gia-hdgd-cua-gv) | Nhiều học kỳ đến 2025–2026 theo chỉ mục | Trang trực tiếp lỗi 502; chưa lấy file |
| [ĐH Công nghiệp Dệt May Hà Nội](https://hict.edu.vn/dam-bao-chat-luong/ket-qua-khao-sat-sinh-vien-ve-giang-day-cua-giang-vien-trong-hoc-ky-2-nam-hoc-2023-2024-tai-truong.htm) | Chỉ mục công bố 14.978 lượt phản hồi HKII 2023–2024 | Trang trực tiếp trả 403; chưa trích biểu đồ |
| [UIT-VSFC, trang tác giả](https://github.com/kietnv/uit-vsfc) | Hơn 16.000 câu phản hồi, nhãn cảm xúc và chủ đề | Chưa lấy dữ liệu/kiểm tra điều kiện bản gốc; câu phản hồi không phải phiếu Likert |
| [NEU-ESC](https://huggingface.co/datasets/hung20gg/NEU-ESC) | Bình luận diễn đàn giáo dục, sentiment/topic | Có cổng yêu cầu đăng nhập và đồng ý chia sẻ liên hệ; chưa tải |
| [Khảo sát hài lòng ở đại học tư thục Việt Nam](https://data.mendeley.com/datasets/hmp8vbyw5m/1) | CC BY 4.0; hài lòng và kết quả học tập | Mới xác minh trang nguồn, chưa kiểm tra file |
| [Khảo sát đảm bảo chất lượng tại Việt Nam](https://data.mendeley.com/datasets/k4cbg4fz6t/2) | 1.323 phản hồi được công bố; CC BY 4.0 | Cấp cơ sở giáo dục, không phải từng môn; chưa tải file |
| [Technology gap và learning satisfaction](https://data.mendeley.com/datasets/hd2z967zjh/1) | 3.629 phản hồi năm 2026; thang 1–5, CC BY 4.0 | Chưa kiểm tra file; không coi academic performance tự báo cáo là điểm học vụ |
| [Gamification và hiệu quả học tập](https://data.mendeley.com/datasets/6n8brzcg7t/3) | 255 phản hồi tại Hà Nội/TP.HCM; CC BY 4.0 | Đơn vị lưu trữ UEH không đồng nghĩa mẫu chỉ gồm sinh viên UEH |
| [USTH: khảo sát các bên liên quan 2024–2025](https://usth.edu.vn/bao-cao-ket-qua-khao-sat-cac-ben-lien-quan-nam-hoc-2024-2025-23544/) | Có danh mục khảo sát học phần và hoạt động giảng dạy | Trang nêu rõ lưu hành nội bộ, cần email USTH; không phải nguồn mở |

Tên của nhóm tác giả không chứng minh trường nơi lấy mẫu: áp dụng với
UIT-VSFC, NEU-ESC và các khảo sát nhiều trường. Mỗi nghiên cứu có quy trình,
thang đo và đối tượng riêng; không nối thành một bảng người học chung.

## Chọn nguồn cho bài tập hiện tại

**Có thể dựng ngay:** HaUI cho so sánh tiêu chí giữa đơn vị và trường, xu
hướng qua năm; UIT cho enrollment theo lượt môn học, số lớp và response
rate theo loại môn/đơn vị. Hai nguồn tạo hai góc nhìn độc lập, không có khóa
nối với nhau và không tạo thành dashboard một trường hoàn chỉnh.

**Đáng lấy tiếp:** phụ lục Đại học Mở TP.HCM gần nhất với mức chi tiết
môn–giảng viên; bộ Đại học Giáo dục là ứng viên tốt cho khảo sát từng phản hồi.
Cả hai còn phải kiểm tra định nghĩa cột và phạm vi trước khi nhập pipeline.

**Nếu bắt buộc chọn Bách khoa Hà Nội:** dùng các bảng HUST đã trích cho câu
chuyện đúng phạm vi. Trong các nguồn đã kiểm tra, chưa xác định được một bộ
phiếu môn–giảng viên HUST công khai đủ để tái hiện toàn bộ dashboard.
Để làm đầy đủ, cần bản xuất đã ẩn danh từ đầu mối đào tạo/đảm bảo chất lượng
của trường, kèm danh sách đăng ký, kỳ học, bộ câu hỏi và mẫu số khảo sát.
Không cần dữ liệu định danh sinh viên và không gửi yêu cầu liên hệ tự động.

Các bản thu thập là số liệu công bố trên website/báo cáo, không phải PDF gốc
đã tải xuống. Báo cáo công khai không mặc nhiên mang giấy phép CC BY;
giấy phép nêu trong danh mục chỉ áp dụng cho đúng nguồn được xác minh.
