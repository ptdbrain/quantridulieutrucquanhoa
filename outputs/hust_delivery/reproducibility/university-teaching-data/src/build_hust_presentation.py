"""Create editable PowerPoint, PDF, web slides, and three-member speaking notes."""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path
from xml.etree import ElementTree as ET

from PIL import Image, ImageDraw, ImageFont
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.util import Inches, Pt


ROOT = Path(__file__).resolve().parents[1]
DELIVERY = ROOT / "outputs/hust_delivery"
SITE = ROOT / "hust-dashboard"
RED, INK, MUTED, PAPER, LINE = "A71930", "20242B", "69717E", "F6F6F4", "E6E8EB"
WIDTH, HEIGHT, PPI = 1600, 900, 120


def slides_content(data: dict) -> list[dict]:
    """Keep all analytical claims scoped to the actual source and period."""
    metric = {row["metric_id"]: row for row in data["hust"]["metrics"]}
    weakest = min((r for r in data["haui"]["comparison"] if r["unit_id"] == "CNTT"), key=lambda r: r["diff_vs_institution_pp"])
    return [
        dict(kicker="HUST TEACHING INSIGHTS", title="Chất lượng đào tạo,\nnhìn từ dữ liệu.", subtitle="Đồ án quản trị dữ liệu & trực quan hóa · Ưu tiên Bách khoa Hà Nội", layout="cover", charts=["overview_0"],
             points=["Dữ liệu HUST công khai, có nguồn và phạm vi.", "Dashboard tương tác + hồ sơ kiểm tra + bộ thuyết trình.", "Tham chiếu các trường và mô phỏng được ghi nhãn riêng."], sources=["hust_annual_report_2023_standard5"],
             notes="Thành viên 1 mở đầu: Nhóm xây dựng một dashboard để người quản lý đọc quy mô, trải nghiệm và kết quả đào tạo từ dữ liệu công khai, ưu tiên Bách khoa Hà Nội. Điểm quan trọng của bài là giữ đúng ý nghĩa con số: quy mô sinh viên khác lượt đăng ký, ngưỡng chuẩn khác điểm trung bình khoa, và dữ liệu mô phỏng khác dữ liệu HUST. Phần trình bày gồm bài toán, dữ liệu, demo và các hành động đề xuất."),
        dict(kicker="01 / BÀI TOÁN", title="Ba vai trò, ba nhóm câu hỏi.", subtitle="Chọn câu hỏi quản trị trước khi chọn loại biểu đồ.", layout="cards", charts=[],
             points=["Trưởng khoa: quy mô và nguồn lực có phù hợp với chất lượng đào tạo?", "Đảm bảo chất lượng: chỉ tiêu nào đạt ngưỡng, phạm vi khảo sát và mẫu số là gì?", "Giảng viên: người học đánh giá từng tiêu chí ra sao? Phần này cần thêm dữ liệu cấp lớp."], sources=[],
             notes="Thành viên 1: Người dùng chính là trưởng khoa và cán bộ đảm bảo chất lượng; giảng viên là người dùng khi có thêm dữ liệu học phần. Hiện dữ liệu công khai trả lời được các câu hỏi tổng hợp về quy mô, kết quả và ngưỡng đối chiếu. Nó chưa trả lời được giảng viên hay học phần nào gây ra thay đổi. Vì vậy dashboard chia các góc nhìn theo mức chi tiết, đồng thời hiển thị phần dữ liệu còn thiếu để người xem không suy luận quá phạm vi."),
        dict(kicker="02 / DỮ LIỆU", title="Một nguồn, một phạm vi, một ý nghĩa.", subtitle="HUST là nội dung chính; các nguồn còn lại minh họa cách phân tích độc lập.", layout="flow", charts=[],
             points=["HUST: 22 chỉ tiêu mới + 5 chỉ tiêu đã có + 38 dòng phân phối khảo sát 2017.", "HaUI: 37 tiêu chí × 11 đơn vị cho so sánh cùng năm 2023.", "UIT: 26.689 / 31.250 lượt khảo sát theo môn; có mẫu số.", "Mô phỏng seed 42: đủ bộ lọc môn–giảng viên và biểu đồ theo đề bài."], sources=["hust_annual_report_2023_standard5", "haui_satisfaction_2023", "uit_teaching_2017_2018_s1"],
             notes="Thành viên 1: Nguồn HUST mới bổ sung có 22 chỉ tiêu, trong đó 9 chỉ tiêu đi cùng ngưỡng chuẩn. Cùng với 5 chỉ tiêu và 38 dòng phân phối đã thu thập, đây là phần ưu tiên cho sản phẩm. HaUI và UIT được trình bày như hai nguồn tham chiếu độc lập. Nhóm không nối người học của các trường lại với nhau. Dữ liệu mô phỏng có seed 42 được dùng riêng để kiểm chứng các tính năng chưa có dữ liệu công khai HUST, không được đưa thành phát hiện thực tế của HUST."),
        dict(kicker="03 / QUY TRÌNH", title="Từ số công bố đến một sản phẩm kiểm tra được.", subtitle="Giữ nguyên nguồn; chuẩn hóa tên cột; tính toán theo mức chi tiết phù hợp.", layout="flow", charts=[],
             points=["Thu thập: URL chính thức, kỳ báo cáo, đơn vị tính, phạm vi và quan hệ > hoặc =.", "Chuẩn hóa: CSV tách theo nguồn; không tạo phiếu sinh viên giả từ số tổng hợp.", "Kiểm tra: tổng số, tử/mẫu, chiều ngưỡng, khóa duy nhất và truy vết.", "Bàn giao: dashboard, Excel, SQLite, slide, kịch bản và báo cáo kiểm tra."], sources=[],
             notes="Thành viên 1: Quy trình bắt đầu bằng việc lưu nguồn và phạm vi, sau đó mới chuẩn hóa dữ liệu. Các số như hơn 59.000 được giữ là cận dưới, không biến thành số chính xác. Khi có số đếm, tỷ lệ được tính lại từ tổng tử số và tổng mẫu số; không lấy trung bình đơn giản các tỷ lệ. Kết quả được xuất thành CSV, Excel và SQLite. Các bảng tổng hợp đi theo luồng xử lý riêng, vì không thể ép chúng thành mười bảng dữ liệu cá nhân của pipeline mô phỏng. Chuyển lời cho thành viên 2 demo cách trực quan hóa."),
        dict(kicker="04 / HUST · QUY MÔ", title="Quy mô lớn cần được đọc đúng đơn vị tính.", subtitle="Các kỳ khác nhau được ghi ngay trên từng chỉ số.", layout="metrics", charts=[],
             metrics=[("41.581", "Sinh viên bậc đại học", "Năm học 2024–2025"), ("124", "Học phần blended learning", "Hoạt động năm 2025"), ("809", "Lớp blended learning", "Không phải tổng lớp toàn HUST"), (">59.000", "Lượt người học blended", "Cận dưới; không phải người duy nhất")],
             points=["10.491 là sinh viên nhập học mới năm 2025, không phải tổng quy mô.", "Không cộng hoặc so sánh trực tiếp các số đếm khác đơn vị tính."], sources=["HUST_2025_SUPERVISION", "HUST_2025_STAFF_CONFERENCE"],
             notes="Thành viên 2: Mở trang Tổng quan HUST. Bốn ô chỉ số giúp người xem thấy quy mô, nhưng mỗi ô có kỳ và đơn vị riêng. Con số 41.581 là quy mô bậc đại học năm học 2024–2025. Ba số 124 học phần, 809 lớp và hơn 59.000 lượt người học thuộc blended learning năm 2025. Đây là các phạm vi khác nhau nên không đặt trên một trục so sánh như cùng đại lượng. Nút nguồn cho phép kiểm tra từng công bố; nút xuất dữ liệu tạo CSV của góc nhìn hiện tại."),
        dict(kicker="05 / HUST · CHẤT LƯỢNG", title="9 chỉ tiêu đạt các ngưỡng được báo cáo sử dụng.", subtitle="Bốn chỉ tiêu nổi bật bên dưới; đủ 9 trên dashboard. Chấm đỏ: số công bố, vạch đen: chuẩn.", layout="chart", charts=["overview_0"],
             points=["Hài lòng giảng viên: 85,2% so với yêu cầu ≥70%.", "Tốt nghiệp đúng hạn: 73,4% so với yêu cầu ≥40%.", "Thôi học: 4,3% so với yêu cầu ≤10%; chiều đánh giá ngược."], sources=["hust_annual_report_2023_standard5"],
             notes="Thành viên 2: Chuyển sang Chất lượng và chuẩn, sau đó thử bộ lọc nhóm chỉ tiêu. Biểu đồ bullet cho thấy số công bố bằng chấm đỏ và ngưỡng bằng vạch đen. Với hài lòng hoặc tốt nghiệp, yêu cầu là lớn hơn hoặc bằng ngưỡng. Với thôi học, yêu cầu là nhỏ hơn hoặc bằng ngưỡng. Cả chín chỉ tiêu trong bảng đều đáp ứng ngưỡng được công bố. Điều đó không có nghĩa mọi học phần đều tốt hay mọi khoa đều đạt; dữ liệu đang ở cấp đại học. Đây cũng không phải so sánh với trung bình khoa."),
        dict(kicker="06 / HUST · KHẢO SÁT LỊCH SỬ", title="Mẫu số là một phần của thông điệp.", subtitle="Khảo sát tốt nghiệp 2017 · không đại diện mặc định cho HUST hiện tại.", layout="twocharts", charts=["graduates_0", "graduates_income_0"],
             points=["Phù hợp công việc: N=220; đúng chuyên ngành 104, đúng ngành rộng 70.", "Thu nhập: N=212; nhóm 6–8 triệu có 72 phản hồi.", "Không ghép hai nhóm thành 432 người; có thể là cùng người ở các câu hỏi khác nhau."], sources=["hust_graduate_survey_2017"],
             notes="Thành viên 2: Chuyển sang Khảo sát tốt nghiệp và đổi nội dung giữa phù hợp công việc và thu nhập. Hai biểu đồ này có mẫu số khác nhau: 220 và 212, được tính từ số đếm trong từng nhóm. Vì không có mã người trả lời, không thể suy ra có bao nhiêu người chung giữa hai câu hỏi. Bảng bên dưới giữ cả tỷ lệ nguồn đã làm tròn và tỷ lệ tính lại. Đây là dữ liệu lịch sử năm 2017; không được diễn giải như tình hình thu nhập hay việc làm hiện tại của toàn bộ HUST."),
        dict(kicker="07 / THAM CHIẾU · HAUI", title="Từ điểm tổng hợp đến tiêu chí cần tìm hiểu thêm.", subtitle="Ví dụ độc lập: Khoa CNTT, HaUI năm 2023 · không phải HUST.", layout="chart", charts=["reference_haui_0"],
             points=[f"{weakest['indicator_id']} · {weakest['indicator_label_vi']}: {weakest['reported_satisfaction_index_pct']:.2f}% so với {weakest['institution_benchmark_index_pct']:.2f}% cấp trường.", f"Chênh lệch {weakest['diff_vs_institution_pp']:.2f} điểm phần trăm; chưa đủ bằng chứng về khác biệt có ý nghĩa thống kê.", "Đây là chỉ số quy đổi, không phải tỷ lệ chọn mức 4+5."], sources=["haui_satisfaction_2023"],
             notes="Thành viên 2: Mở Tham chiếu Việt Nam, chọn HaUI và Khoa CNTT. Biểu đồ dot plot nối chỉ số đơn vị với chỉ số cấp trường trong cùng năm và tiêu chí. Ví dụ phương pháp giảng dạy có chỉ số 85,04 phần trăm so với 85,73 phần trăm, chênh âm 0,69 điểm phần trăm. Khoảng cách nhỏ này chỉ gợi ý câu hỏi cần tìm hiểu thêm; không chứng minh khác biệt thống kê hay nguyên nhân. Nguồn không cung cấp mẫu số từng đơn vị, nên nhóm dùng benchmark đã công bố thay vì tự tái tạo trọng số. Chuyển lời cho thành viên 3 diễn giải các góc nhìn còn lại."),
        dict(kicker="08 / THAM CHIẾU · UIT", title="Enrollment và số lớp trả lời hai câu hỏi khác nhau.", subtitle="UIT · HKI 2017–2018 · hai biểu đồ có trục và đơn vị riêng.", layout="twocharts", charts=["reference_uit_0", "reference_uit_1"],
             points=["Tỷ lệ theo lượt môn: 26.689 / 31.250 = 85,40%.", "Sinh viên tham gia: 3.645 / 4.266; đây là mẫu số người học khác.", "Đơn vị BMTL: 4.002 / 5.016 = 79,78%; chưa thể kết luận nguyên nhân thấp hơn."], sources=["uit_teaching_2017_2018_s1"],
             notes="Thành viên 3: Chọn tab UIT. Thanh đăng ký thể hiện lượt theo môn, còn thanh số lớp thể hiện số lớp học phần trong từng loại môn. Có tử số và mẫu số nên tính được tỷ lệ phản hồi theo lượt môn là 26.689 chia 31.250, xấp xỉ 85,40 phần trăm. Không thay mẫu số bằng 4.266 sinh viên: một sinh viên có thể học nhiều môn. Đơn vị BMTL có tỷ lệ 79,78 phần trăm, là mô tả chênh lệch chứ chưa phải bằng chứng nguyên nhân. Hai bảng theo đơn vị và loại môn là hai cách nhóm cùng tập dữ liệu, không cộng chúng lại."),
        dict(kicker="09 / DEMO PHƯƠNG PHÁP", title="Kiểm chứng toàn bộ biểu đồ với dữ liệu mô phỏng.", subtitle="SYNTHETIC DEMO · seed 42 · không phải dữ liệu Bách khoa Hà Nội.", layout="twocharts", charts=["demo_2", "demo_4"], synthetic=True,
             points=["Lọc năm, học kỳ, khoa, môn và giảng viên; giữ cùng phạm vi giữa các biểu đồ.", "Đánh giá dùng tổng điểm / số điểm; response rate dùng tổng phiếu / số đủ điều kiện.", "Có phân phối điểm A–F, hoàn thành và lấp đầy trên 100% để kiểm chứng quy tắc."], sources=[],
             notes="Thành viên 3: Mở Mô phỏng phương pháp và đọc nhãn màu vàng trước khi demo. Đây là trường mô phỏng, không phải HUST. Bộ lọc có thể đi từ khoa tới môn và giảng viên. Nhóm dùng tổng điểm và số điểm hợp lệ để tính trung bình, đồng thời tính response rate từ tổng phiếu và tổng số đủ điều kiện. Phân phối điểm chỉ gồm các đăng ký đã hoàn thành, kể cả điểm F. Lấp đầy vượt 100 phần trăm được giữ nguyên. Phần này chứng minh dashboard xử lý đúng các tình huống theo đề bài; không tạo ra phát hiện thực tế về HUST."),
        dict(kicker="10 / HÀNH ĐỘNG", title="Bốn bước để mở rộng thành phân tích cấp học phần.", subtitle="Lộ trình đề xuất; phụ thuộc quyền và dữ liệu được nhà trường cung cấp.", layout="flow", charts=[],
             points=["Tuần 1 · Chốt một đơn vị, các kỳ đã kết thúc và quyền sử dụng dữ liệu đã thay mã.", "Tuần 2 · Nhận danh mục lớp, đăng ký, điểm và khảo sát; kiểm tra mẫu số và khóa nối.", "Tuần 3 · Bổ sung sức chứa, phiên bản câu hỏi; tích hợp và đối chiếu Python/SQL.", "Tuần 4 · Kiểm tra dashboard với người dùng, diễn giải cùng đơn vị và bàn giao."], sources=[],
             notes="Thành viên 3: Đề xuất tiếp theo là lấy một phạm vi nhỏ nhưng có dữ liệu nối được, chẳng hạn một đơn vị và các học kỳ đã kết thúc. Không nhất thiết phải xin toàn trường ngay từ đầu. Tuần đầu chốt mục đích và cách thay mã; tuần hai đối chiếu danh mục, đăng ký, điểm và khảo sát. Sau đó mới bổ sung sức chứa, phiên bản câu hỏi và tích hợp các phép tính. Bước cuối là kiểm tra với người dùng và đơn vị cung cấp dữ liệu. Đây là kế hoạch đề xuất, chưa phải hoạt động đã được trường phê duyệt hay hoàn thành."),
        dict(kicker="11 / BÀN GIAO & Q&A", title="Một sản phẩm dùng được,\nvà giới hạn có thể giải thích.", subtitle="Dashboard · dữ liệu · kiểm tra · slide · kịch bản cho cả nhóm.", layout="cards", charts=[],
             points=["Đã có: dashboard HUST, dữ liệu công khai, so ngưỡng, tham chiếu và demo đầy đủ.", "Chưa có: dữ liệu HUST môn–lớp–giảng viên–học kỳ, điểm học tập và sức chứa phòng.", "Đã kiểm tra số học, nguồn và kết xuất; trình duyệt và hình ảnh PDF gốc còn giới hạn môi trường."], sources=[],
             notes="Thành viên 3 kết thúc: Sản phẩm đã có dashboard tương tác ưu tiên dữ liệu HUST, các bảng Excel và SQLite, hồ sơ kiểm tra và tài liệu để cả ba thành viên trình bày. Giới hạn còn lại là dữ liệu học phần HUST chi tiết và việc đối chiếu trực quan PDF gốc. Chrome không khởi động trong môi trường thực hiện nên nhóm không tuyên bố đã kiểm thử bố cục và thao tác trên trình duyệt thật. Các biểu đồ trong slide là SVG xuất trực tiếp từ mã dashboard, không phải ảnh chụp giả. Mời thầy cô và các bạn đặt câu hỏi về phạm vi, mẫu số và hướng mở rộng."),
    ]


class SlideCanvas:
    """Draw matching editable PowerPoint shapes and a raster preview from one layout."""

    def __init__(self, slide, font_path: str):
        self.slide = slide
        self.image = Image.new("RGB", (WIDTH, HEIGHT), "#" + PAPER)
        self.draw = ImageDraw.Draw(self.image)
        self.font_path = font_path
        self.overflows = []

    def rect(self, box: tuple, fill: str, radius: int = 0, stroke: str | None = None):
        x, y, w, h = box
        self.draw.rounded_rectangle((x, y, x + w, y + h), radius=radius, fill="#" + fill, outline="#" + stroke if stroke else None)
        shape = self.slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE,
                                            Inches(x / PPI), Inches(y / PPI), Inches(w / PPI), Inches(h / PPI))
        shape.fill.solid(); shape.fill.fore_color.rgb = RGBColor.from_string(fill)
        shape.line.color.rgb = RGBColor.from_string(stroke or fill)
        if radius:
            shape.adjustments[0] = .12

    def font(self, size: int, bold: bool = False):
        font = ImageFont.truetype(self.font_path, size)
        if bold:
            try:
                axes = font.get_variation_axes()
                font.set_variation_by_axes([700 if axis["name"] == b"Weight" else axis["default"] for axis in axes])
            except (OSError, ValueError):
                pass
        return font

    def text(self, text: str, box: tuple, size: int = 26, color: str = INK, bold: bool = False):
        x, y, width, height = box
        text = str(text).replace("≥", ">=").replace("≤", "<=")
        def wrap(font):
            lines = []
            for paragraph in text.split("\n"):
                line = ""
                for word in paragraph.split(" "):
                    proposal = (line + " " + word).strip()
                    if self.draw.textlength(proposal, font=font) > width and line:
                        lines.append(line); line = word
                    else:
                        line = proposal
                lines.append(line)
            return lines
        font = self.font(size, bold); lines = wrap(font)
        while len(lines) * size * 1.4 > height and size > 16:
            size -= 1; font = self.font(size, bold); lines = wrap(font)
        if len(lines) * size * 1.4 > height:
            self.overflows.append(text[:70])
        for index, line in enumerate(lines):
            self.draw.text((x, y + index * size * 1.4), line, font=font, fill="#" + color)
        shape = self.slide.shapes.add_textbox(Inches(x / PPI), Inches(y / PPI), Inches(width / PPI), Inches(height / PPI))
        frame = shape.text_frame; frame.clear(); frame.word_wrap = False
        frame.margin_left = frame.margin_right = frame.margin_top = frame.margin_bottom = 0
        for index, line in enumerate(lines):
            paragraph = frame.paragraphs[0] if index == 0 else frame.add_paragraph()
            paragraph.text = line; paragraph.font.name = "Noto Sans"; paragraph.font.size = Pt(size * 72 / PPI)
            paragraph.font.bold = bold; paragraph.font.color.rgb = RGBColor.from_string(color)
            paragraph.space_after = Pt(0); paragraph.space_before = Pt(0); paragraph.line_spacing = 1.4

    def picture(self, path: Path, box: tuple):
        x, y, width, height = box
        image = Image.open(path).convert("RGB")
        scale = min(width / image.width, height / image.height)
        w, h = max(1, int(image.width * scale)), max(1, int(image.height * scale))
        left, top = int(x + (width - w) / 2), int(y + (height - h) / 2)
        self.image.paste(image.resize((w, h), Image.Resampling.LANCZOS), (left, top))
        self.slide.shapes.add_picture(str(path), Inches(left / PPI), Inches(top / PPI), width=Inches(w / PPI), height=Inches(h / PPI))


def prepare_slide_charts(slides: list[dict]) -> None:
    """Enlarge exported SVG labels for slides while preserving data and geometry."""
    directory = DELIVERY / "charts/presentation"
    directory.mkdir(exist_ok=True)
    ET.register_namespace("", "http://www.w3.org/2000/svg")
    for name in {chart for slide in slides for chart in slide["charts"]}:
        svg = ET.parse(DELIVERY / "charts" / (name + ".svg"))
        tree = svg.getroot()
        rectangles = [float(e.get("x", "0")) for e in tree.iter() if e.tag.endswith("rect") and float(e.get("x", "0")) > 0]
        label_area = min(rectangles) if rectangles else (300 if name.startswith("demo") else 270)
        for text in (e for e in tree.iter() if e.tag.endswith("text")):
            text.set("font-family", "Noto Sans,Arial,sans-serif")
            original_size = float(text.get("font-size", "11"))
            text.set("font-size", str(min(20, original_size * 1.5)))
            if text.text == "Đạt ngưỡng công bố":
                text.text = "Đạt ngưỡng"
            if name == "overview_0" and (text.text or "").startswith("Thang 0–100"):
                text.text = "Đơn vị: %. Ngưỡng đối chiếu trong báo cáo."
            if text.get("x") == "0" and original_size >= 11:
                limit = max(8, int(label_area / (original_size * 1.5 * .58)))
                if len(text.text or "") > limit:
                    text.text = text.text[:limit - 1] + "…"
        target = directory / (name + ".svg")
        svg.write(target, encoding="utf-8", xml_declaration=True)
        subprocess.run(["convert", "-background", "white", "-density", "180", str(target), str(target.with_suffix(".png"))], check=True, capture_output=True)


def create_deck(slides: list[dict], data: dict) -> dict:
    """Create 12 slides with editable text, application-exported charts, and notes."""
    output = DELIVERY / "slides"; output.mkdir(parents=True, exist_ok=True)
    presentation = Presentation()
    presentation.slide_width = Inches(WIDTH / PPI); presentation.slide_height = Inches(HEIGHT / PPI)
    presentation.core_properties.title = "HUST Teaching Insights"
    presentation.core_properties.subject = "Dữ liệu công khai HUST, dashboard và phương pháp trực quan hóa"
    presentation.core_properties.author = "Nhóm đồ án · Thành viên 1, 2, 3"
    font_path = subprocess.check_output(["fc-match", "-f", "%{file}", "Noto Sans"], text=True).strip()
    images, overflow = [], []
    sources = {row["source_id"]: row for row in data["sources"]}
    for index, content in enumerate(slides):
        slide = presentation.slides.add_slide(presentation.slide_layouts[6])
        canvas = SlideCanvas(slide, font_path)
        canvas.rect((0, 0, WIDTH, HEIGHT), PAPER)
        canvas.rect((0, 0, 15, HEIGHT), RED)
        canvas.text(content["kicker"], (65, 40, 1450, 33), 17, RED, True)
        canvas.text(content["title"], (65, 93, 1450, 143), 49 if "\n" in content["title"] else 44, INK, True)
        canvas.text(content["subtitle"], (65, 235, 1450, 62), 23, MUTED)
        if content.get("synthetic"):
            canvas.rect((65, 303, 1470, 37), "FFF0D4", 5)
            canvas.text("MÔ PHỎNG · KHÔNG PHẢI DỮ LIỆU HUST", (80, 309, 1400, 28), 17, "845510", True)
        top = 352 if content.get("synthetic") else 320
        layout = content["layout"]
        if layout == "cover":
            canvas.rect((65, top, 715, 405), "FFFFFF", 12)
            canvas.picture(DELIVERY / "charts/presentation" / (content["charts"][0] + ".png"), (87, top + 20, 670, 360))
            for i, point in enumerate(content["points"]):
                canvas.text(f"0{i + 1}", (830, top + i * 127, 60, 40), 25, RED, True)
                canvas.text(point, (900, top + i * 127, 570, 105), 26)
        elif layout == "metrics":
            for i, (number, label, period) in enumerate(content["metrics"]):
                x = 65 + (i % 2) * 750; y = top + (i // 2) * 172
                canvas.rect((x, y, 725, 150), "FFFFFF", 10)
                canvas.text(number, (x + 23, y + 10, 670, 68), 49, RED, True)
                canvas.text(label, (x + 25, y + 77, 670, 33), 23, INK, True)
                canvas.text(period, (x + 25, y + 112, 670, 29), 17, MUTED)
            canvas.text("\n".join(content["points"]), (70, top + 350, 1450, 100), 22, MUTED)
        elif layout == "chart":
            canvas.rect((65, top, 1045, 445), "FFFFFF", 10)
            canvas.picture(DELIVERY / "charts/presentation" / (content["charts"][0] + ".png"), (80, top + 15, 1015, 415))
            for i, point in enumerate(content["points"]):
                canvas.text(f"{i + 1:02}", (1150, top + i * 143, 65, 32), 19, RED, True)
                canvas.text(point, (1150, top + 35 + i * 143, 360, 105), 23)
        elif layout == "twocharts":
            for i, chart in enumerate(content["charts"]):
                x = 65 + i * 750
                canvas.rect((x, top, 725, 280), "FFFFFF", 10)
                canvas.picture(DELIVERY / "charts/presentation" / (chart + ".png"), (x + 15, top + 15, 695, 248))
            canvas.text("\n".join("• " + point for point in content["points"]), (72, top + 300, 1450, 140), 24)
        else:
            count = len(content["points"])
            for i, point in enumerate(content["points"]):
                y = top + i * (420 / count)
                canvas.rect((65, y, 1470, 420 / count - 15), "FFFFFF", 9)
                canvas.text(f"{i + 1:02}", (91, y + 15, 66, 51), 29, RED, True)
                canvas.text(point, (185, y + 15, 1300, 420 / count - 30), 27)
        canvas.rect((65, 810, 1470, 1), LINE)
        source_text = " | ".join(sources[s]["title"] for s in content["sources"] if s in sources)
        canvas.text(source_text or "Nhóm đồ án · Phương pháp và đề xuất", (65, 825, 1290, 42), 12, MUTED)
        canvas.text(f"{index + 1:02} / 12", (1430, 827, 120, 28), 17, RED, True)
        member = 1 if index < 4 else 2 if index < 8 else 3
        content["member"] = member; content["seconds"] = 55
        source_urls = "\n".join(sources[s]["source_url"] for s in content["sources"] if s in sources)
        slide.notes_slide.notes_text_frame.text = f"THÀNH VIÊN {member} · khoảng 55 giây\n\n{content['notes']}\n\nNGUỒN:\n{source_urls}\n\nVisual: biểu đồ SVG xuất trực tiếp từ mã dashboard; không tuyên bố là ảnh chụp trình duyệt."
        canvas.image.save(output / f"slide_{index + 1:02}.png")
        images.append(canvas.image); overflow.extend({"slide": index + 1, "text": item} for item in canvas.overflows)
    pptx_path = output / "hust_teaching_insights.pptx"; presentation.save(pptx_path)
    images[0].save(output / "hust_teaching_insights.pdf", "PDF", resolution=PPI, save_all=True, append_images=images[1:])
    contact = Image.new("RGB", (1200, 980), "#dedede")
    for i, image in enumerate(images):
        preview = image.copy(); preview.thumbnail((390, 220))
        contact.paste(preview, ((i % 3) * 400 + 5, (i // 3) * 245 + 5))
    contact.save(output / "contact_sheet.png")
    (output / "slides.json").write_text(json.dumps(slides, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    report = {"slide_count": len(slides), "layout_overflows": overflow, "editable_text_and_shapes": True,
              "speaker_notes": True, "visual_method": "Dashboard SVG exports with labels enlarged for slides, rendered to PNG; no browser screenshots claimed.",
              "pdf_method": "Matching 1600x900 slide render, 120 dpi", "source_links_in_speaker_notes": True}
    (output / "presentation_audit.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return report


def write_speaking_notes(slides: list[dict], data: dict) -> None:
    """Produce a runnable presentation script and source-aware analytical briefing."""
    docs = DELIVERY / "docs"; docs.mkdir(exist_ok=True)
    parts = ["# Kịch bản thuyết trình cho ba thành viên", "", "12 slide × khoảng 55 giây = 11 phút; dành thêm 2–3 phút Q&A.", "", "| Thành viên | Slide | Trọng tâm |", "|---|---|---|", "| 1 | 1–4 | Bài toán, nguồn và quy trình dữ liệu |", "| 2 | 5–8 | Demo dashboard, ngưỡng và cách đọc biểu đồ |", "| 3 | 9–12 | Diễn giải, mô phỏng, hành động và Q&A |", "", "Có thể đổi tên thành viên; giữ người chịu trách nhiệm đối với nguồn và phép tính.", ""]
    for index, slide in enumerate(slides, start=1):
        parts.extend([f"## Slide {index} · Thành viên {slide['member']}", "", slide["title"].replace("\n", " "), "", slide["notes"], ""])
    parts.extend(["## Thao tác demo gợi ý", "", "1. Mở Tổng quan HUST, chỉ rõ kỳ và đơn vị trên bốn ô chỉ số.", "2. Mở Chất lượng & chuẩn, chọn Duy trì người học; giải thích chiều ≤.", "3. Mở Khảo sát tốt nghiệp, chuyển sang Thu nhập; chỉ ra N=212 khác N=220.", "4. Mở Tham chiếu Việt Nam → HaUI → Khoa CNTT; xem Q26 và bảng dữ liệu.", "5. Chọn UIT, giải thích hai mẫu số theo lượt môn và theo người học.", "6. Mở Mô phỏng, đọc nhãn trước, đổi môn/giảng viên và xem benchmark, điểm, sức chứa.", "7. Mở Nguồn & độ phủ, tải Excel hoặc bộ mẫu xin dữ liệu; kết thúc bằng phần còn thiếu.", "", "Nếu demo trực tiếp gặp vấn đề, dùng PDF slide và biểu đồ xuất sẵn. Không nói đã kiểm thử trình duyệt khi báo cáo QA còn ghi môi trường không cho Chrome khởi động."])
    (docs / "speaking_notes_three_members.md").write_text("\n".join(parts) + "\n", encoding="utf-8")
    source_lookup = {row["source_id"]: row for row in data["sources"]}
    web_slides = []
    for slide in slides:
        web_slides.append({**slide, "charts": ["charts/" + chart + ".png" for chart in slide["charts"]],
                           "sources": [{"title": source_lookup[s]["title"], "url": source_lookup[s]["source_url"]} for s in slide["sources"] if s in source_lookup]})
    (SITE / "dist/slides.js").write_text("window.HUST_SLIDES=" + json.dumps(web_slides, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    web_charts = SITE / "dist/charts"; web_charts.mkdir(exist_ok=True)
    for slide in slides:
        for chart in slide["charts"]:
            shutil.copy2(DELIVERY / "charts/presentation" / (chart + ".png"), web_charts / (chart + ".png"))
    for name in ("hust_teaching_insights.pptx", "hust_teaching_insights.pdf"):
        shutil.copy2(DELIVERY / "slides" / name, SITE / "dist/downloads" / name)


def main() -> None:
    data = json.loads((DELIVERY / "dashboard_data.json").read_text())
    slides = slides_content(data)
    prepare_slide_charts(slides)
    report = create_deck(slides, data)
    write_speaking_notes(slides, data)
    if report["layout_overflows"]:
        raise ValueError(f"Slide text does not fit: {report['layout_overflows']}")
    print("Created 12 editable PowerPoint slides, PDF, web content and speaking notes for all three members.")


if __name__ == "__main__":
    main()
