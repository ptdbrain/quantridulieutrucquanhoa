# HUST Teaching Insights · Bộ bàn giao ba thành viên

## Mở ngay

- Dashboard: `dashboard/index.html` (mở bằng Chrome/Edge; không cần CDN).
- Trình chiếu web: `dashboard/presentation.html`.
- PowerPoint: `slides/hust_teaching_insights.pptx`; PDF: `slides/hust_teaching_insights.pdf`.
- Kịch bản: `docs/speaking_notes_three_members.md`; Q&A: `docs/qa_answers.md`.
- Dữ liệu thực: `data/*.csv`, `hust_public_data.xlsx`, `hust_public_data.sqlite`.

## Phần công việc đã bàn giao

| Thành viên | Sản phẩm |
|---|---|
| 1 · Dữ liệu | 22 chỉ tiêu HUST mới; 5 chỉ tiêu và 38 dòng khảo sát cũ; bảng tham chiếu, từ điển, SQLite/Excel, hồ sơ nguồn và kiểm tra |
| 2 · BI | 6 góc nhìn dashboard, bộ lọc, xuất CSV, nguồn, design system và demo đủ biểu đồ theo đề bài |
| 3 · BA & trình bày | Bài toán, phát hiện đúng phạm vi, 12 slide editable, PDF/web deck, script ba người, Q&A, lộ trình và thư xin dữ liệu nháp |

## Phạm vi

HUST là mặc định. HaUI và UIT là hai nghiên cứu tham chiếu độc lập. Góc nhìn mô phỏng seed 42 ghi nhãn riêng, không phải HUST. Ngưỡng chuẩn công bố không phải trung bình khoa; tốt nghiệp chương trình khác hoàn thành môn; số có dấu > là cận dưới. Dữ liệu HUST chi tiết môn–lớp–giảng viên–học kỳ, điểm học tập và sức chứa vẫn cần bổ sung.

## Kiểm tra

Xem `render_qa.json`, `artifact_validation.json`, `data_audit.json` và `slides/presentation_audit.json`. Chrome không khởi động do môi trường từ chối socket; `browser_qa.json` ghi lỗi, nên chưa tuyên bố đã kiểm thử bố cục hoặc click trong trình duyệt. Các biểu đồ slide là SVG xuất từ dashboard và chỉnh nhãn cho slide, không phải ảnh chụp trình duyệt. Chưa tải byte PDF gốc hoặc kiểm tra trực quan trang nguồn.

## Tái tạo trong repository

```bash
python -m src.build_hust_delivery
node hust-dashboard/scripts/render-check.mjs
python -m src.build_hust_presentation
python -m src.package_hust_delivery
```

Python 3.11+, python-pptx, Pillow, ImageMagick và Node 22. Các lệnh không chạy lại pipeline mô phỏng. Bản dữ liệu/đầu ra mô phỏng ban đầu được giữ riêng.
