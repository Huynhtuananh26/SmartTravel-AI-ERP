from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt
from config_meta import DELIVERABLES_DIR, PROJECT_META, SHOTS_DIR, TMP_DIR

FONT_MAIN = "Segoe UI"

# Bảng màu chuẩn thương hiệu Đại học Đại Nam kết hợp Công nghệ Enterprise AI
C_DARK_BG = RGBColor(15, 23, 42)      # #0F172A
C_DARK_CARD = RGBColor(30, 41, 59)    # #1E293B
C_LIGHT_BG = RGBColor(248, 250, 252)  # #F8FAFC
C_WHITE = RGBColor(255, 255, 255)
C_DNU_ORANGE = RGBColor(249, 115, 22) # #F97316
C_ROYAL_BLUE = RGBColor(30, 58, 138)  # #1E3A8A
C_BLUE_BRIGHT = RGBColor(37, 99, 235) # #2563EB
C_CYAN_AI = RGBColor(6, 182, 212)     # #06B6D4
C_EMERALD = RGBColor(5, 150, 105)     # #059669
C_AMBER = RGBColor(245, 158, 11)      # #F59E0B
C_RED_CEO = RGBColor(220, 38, 38)     # #DC2626
C_TEXT_DARK = RGBColor(15, 23, 42)
C_TEXT_MUTED = RGBColor(71, 85, 105)
C_TEXT_LIGHT = RGBColor(241, 245, 249)
C_TEXT_SUB = RGBColor(148, 163, 184)
C_BORDER_LIGHT = RGBColor(203, 213, 225)
C_BORDER_DARK = RGBColor(51, 65, 85)


def prepare_framed_shot(shot_name: str, target_w=1280, target_h=720) -> Path:
    """Bo góc và tạo viền sắc nét cho ảnh chụp màn hình thật trước khi nhúng vào Slide."""
    src_path = SHOTS_DIR / shot_name
    out_path = TMP_DIR / f"framed_{shot_name}"
    if not src_path.exists():
        img = Image.new("RGB", (target_w, target_h), (15, 23, 42))
        img.save(out_path)
        return out_path

    im = Image.open(src_path).convert("RGBA")
    sw, sh = im.size
    scale = max(target_w / sw, target_h / sh)
    nw, nh = int(sw * scale), int(sh * scale)
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - target_w) // 2
    top = (nh - target_h) // 2
    im = im.crop((left, top, left + target_w, top + target_h))

    mask = Image.new("L", (target_w, target_h), 0)
    mdraw = ImageDraw.Draw(mask)
    mdraw.rounded_rectangle([0, 0, target_w - 1, target_h - 1], radius=26, fill=255)

    canvas = Image.new("RGBA", (target_w + 20, target_h + 20), (0, 0, 0, 0))
    shadow = Image.new("RGBA", (target_w, target_h), (15, 23, 42, 95))
    shadow_canvas = Image.new("RGBA", (target_w + 20, target_h + 20), (0, 0, 0, 0))
    shadow_canvas.paste(shadow, (13, 14), mask)
    shadow_canvas = shadow_canvas.filter(ImageFilter.GaussianBlur(radius=6))

    canvas = Image.alpha_composite(canvas, shadow_canvas)
    canvas.paste(im, (8, 8), mask)

    border_draw = ImageDraw.Draw(canvas)
    border_draw.rounded_rectangle(
        [8, 8, 8 + target_w - 1, 8 + target_h - 1],
        radius=26,
        outline=(56, 189, 248, 210),
        width=4,
    )
    canvas.save(out_path)
    return out_path


def prepare_cover_bg(shot_name: str) -> Path:
    src_path = SHOTS_DIR / shot_name
    out_path = TMP_DIR / "cover_bg_dark.png"
    if src_path.exists():
        im = Image.open(src_path).convert("RGB").resize((1920, 1080), Image.Resampling.LANCZOS)
        im = im.filter(ImageFilter.GaussianBlur(radius=5))
        im = ImageEnhance.Brightness(im).enhance(0.28)
    else:
        im = Image.new("RGB", (1920, 1080), (15, 23, 42))
    overlay = Image.new("RGBA", (1920, 1080), (11, 20, 40, 195))
    merged = Image.alpha_composite(im.convert("RGBA"), overlay).convert("RGB")
    merged.save(out_path, quality=94)
    return out_path


def set_slide_bg(slide, color: RGBColor):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rect(slide, x, y, w, h, fill_rgb, border_rgb=None, radius=False, border_pt=1.25):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(shape_type, Inches(x), Inches(y), Inches(w), Inches(h))
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill_rgb
    if border_rgb:
        shp.line.color.rgb = border_rgb
        shp.line.width = Pt(border_pt)
    else:
        shp.line.fill.background()
    if radius and len(shp.adjustments) > 0:
        shp.adjustments[0] = 0.08
    return shp


def add_text(
    slide,
    x,
    y,
    w,
    h,
    text,
    size=16,
    bold=False,
    color=C_TEXT_DARK,
    align=PP_ALIGN.LEFT,
    valign=MSO_ANCHOR.TOP,
):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = valign
    tf.margin_left = Inches(0.05)
    tf.margin_right = Inches(0.05)
    tf.margin_top = Inches(0.03)
    tf.margin_bottom = Inches(0.03)

    lines = text.split("\n")
    for idx, line in enumerate(lines):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.alignment = align
        p.space_after = Pt(4)
        run = p.add_run()
        run.text = line
        run.font.name = FONT_MAIN
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = color
    return tb


def add_bullets(slide, x, y, w, h, items: list[tuple[str, str]], dark_mode=False, size=14):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.06)
    tf.margin_right = Inches(0.06)

    title_col = C_AMBER if dark_mode else C_ROYAL_BLUE
    body_col = C_TEXT_LIGHT if dark_mode else C_TEXT_DARK

    for idx, (lead, desc) in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.space_after = Pt(8)
        r1 = p.add_run()
        r1.text = f"▸ {lead}: "
        r1.font.name = FONT_MAIN
        r1.font.size = Pt(size)
        r1.font.bold = True
        r1.font.color.rgb = title_col

        r2 = p.add_run()
        r2.text = desc
        r2.font.name = FONT_MAIN
        r2.font.size = Pt(size)
        r2.font.bold = False
        r2.font.color.rgb = body_col
    return tb


def add_slide_chrome(slide, slide_num: int, badge_text: str, title: str, speaker_tag: str, dark=False):
    set_slide_bg(slide, C_DARK_BG if dark else C_LIGHT_BG)
    # Thanh nhấn trên cùng
    add_rect(slide, 0, 0, 13.333, 0.08, C_DNU_ORANGE if not dark else C_CYAN_AI)

    # Huy hiệu chương / bài học
    add_rect(slide, 0.55, 0.28, 3.35, 0.34, C_DNU_ORANGE if not dark else C_ROYAL_BLUE, radius=True)
    add_text(
        slide,
        0.62,
        0.30,
        3.2,
        0.3,
        badge_text,
        size=11,
        bold=True,
        color=C_WHITE,
        valign=MSO_ANCHOR.MIDDLE,
    )

    # Thẻ Người thuyết trình góc trên phải
    add_rect(
        slide,
        9.65,
        0.28,
        3.15,
        0.34,
        C_DARK_CARD if dark else RGBColor(226, 232, 240),
        border_rgb=C_CYAN_AI if dark else C_BORDER_LIGHT,
        radius=True,
    )
    add_text(
        slide,
        9.7,
        0.30,
        3.05,
        0.3,
        f"🎤 {speaker_tag}",
        size=10.5,
        bold=True,
        color=C_CYAN_AI if dark else C_ROYAL_BLUE,
        align=PP_ALIGN.CENTER,
        valign=MSO_ANCHOR.MIDDLE,
    )

    # Tiêu đề chính của Slide
    add_text(
        slide,
        0.55,
        0.70,
        12.2,
        0.58,
        title,
        size=24,
        bold=True,
        color=C_WHITE if dark else C_ROYAL_BLUE,
    )

    # Footer gọn dưới chân Slide
    footer_col = C_TEXT_SUB if dark else C_TEXT_MUTED
    add_text(
        slide,
        0.55,
        7.08,
        9.5,
        0.3,
        f"Đại học Đại Nam • Lớp {PROJECT_META['class_name']} • Nhóm 9: SmartTravel AI-ERP (5D Digital Twin)",
        size=10,
        bold=False,
        color=footer_col,
    )
    add_text(
        slide,
        11.3,
        7.08,
        1.48,
        0.3,
        f"Trang {slide_num} / 12",
        size=10.5,
        bold=True,
        color=C_DNU_ORANGE,
        align=PP_ALIGN.RIGHT,
    )


def set_notes(slide, speaker: str, duration: str, script_text: str, handoff: str):
    notes_tf = slide.notes_slide.notes_text_frame
    notes_tf.text = (
        f"[NGƯỜI TRÌNH BÀY: {speaker}]\n"
        f"[THỜI LƯỢNG DỰ KIẾN: {duration}]\n\n"
        f"[LỜI THUYẾT TRÌNH CHI TIẾT]:\n{script_text}\n\n"
        f"[THAO TÁC / CHUYỂN MIC]:\n{handoff}"
    )


def build_presentation():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    # ==========================================================================
    # SLIDE 1: TRANG BÌA (CẢ 2 CÙNG CHÀO — PHẠM MINH DƯƠNG MỞ LỜI)
    # ==========================================================================
    s1 = prs.slides.add_slide(blank_layout)
    cover_bg = prepare_cover_bg("shot_01_city_day.png")
    s1.shapes.add_picture(str(cover_bg), Inches(0), Inches(0), width=Inches(13.333), height=Inches(7.5))
    add_rect(s1, 0, 0, 13.333, 0.11, C_DNU_ORANGE)

    add_rect(s1, 0.75, 0.55, 6.3, 0.44, C_DNU_ORANGE, radius=True)
    add_text(
        s1,
        0.88,
        0.60,
        6.05,
        0.34,
        f"{PROJECT_META['university']}  •  {PROJECT_META['class_name']}",
        size=12,
        bold=True,
        color=C_WHITE,
    )

    add_text(
        s1,
        0.75,
        1.22,
        11.8,
        0.4,
        f"BÁO CÁO ĐỒ ÁN HỌC PHẦN: {PROJECT_META['course'].upper()}",
        size=15,
        bold=True,
        color=C_CYAN_AI,
    )
    add_text(
        s1,
        0.75,
        1.68,
        11.8,
        1.35,
        "SMARTTRAVEL AI-ERP\nHệ thống Quản trị & Vận hành Công ty Lữ hành Thông minh",
        size=32,
        bold=True,
        color=C_WHITE,
    )
    add_text(
        s1,
        0.75,
        3.08,
        11.5,
        0.45,
        "Nền tảng Bản sao số Doanh nghiệp 5D (5D Enterprise Digital Twin) • Voice AI • Duyệt Lương 3 Cấp • Discord Real-time",
        size=15.5,
        bold=True,
        color=C_AMBER,
    )

    # Thẻ GVHD & Nhóm 9
    add_rect(s1, 0.75, 3.85, 5.5, 2.75, C_DARK_CARD, border_rgb=C_CYAN_AI, radius=True)
    add_text(s1, 1.0, 4.05, 5.0, 0.35, "GIẢNG VIÊN HƯỚNG DẪN", size=12.5, bold=True, color=C_CYAN_AI)
    add_text(
        s1,
        1.0,
        4.45,
        5.0,
        0.85,
        "• Thầy Lê Trung Hiếu\n• Thầy Nguyễn Thế Huy Hoàng",
        size=16,
        bold=True,
        color=C_WHITE,
    )
    add_text(
        s1,
        1.0,
        5.55,
        5.0,
        0.8,
        "Đóng gói vận hành thực tế:\nDocker Desktop (Cổng 5100 / 8100)\n100% Tiếng Việt Offline & SQLite WAL",
        size=12.5,
        bold=False,
        color=C_TEXT_SUB,
    )

    add_rect(s1, 6.55, 3.85, 6.0, 2.75, C_DARK_CARD, border_rgb=C_DNU_ORANGE, radius=True)
    add_text(
        s1,
        6.8,
        4.05,
        5.5,
        0.35,
        f"NHÓM THỰC HIỆN: {PROJECT_META['team_name'].upper()} — LỚP {PROJECT_META['class_name']}",
        size=12.5,
        bold=True,
        color=C_DNU_ORANGE,
    )
    add_rect(s1, 6.8, 4.55, 5.5, 0.88, RGBColor(15, 23, 42), border_rgb=C_RED_CEO, radius=True)
    add_text(
        s1,
        6.98,
        4.65,
        5.2,
        0.7,
        f"👑 {PROJECT_META['ceo_name']}  (MSV: {PROJECT_META['ceo_id']})\nVai trò ERP: Giám đốc Điều hành (CEO)",
        size=13.5,
        bold=True,
        color=C_WHITE,
    )
    add_rect(s1, 6.8, 5.55, 5.5, 0.88, RGBColor(15, 23, 42), border_rgb=C_BLUE_BRIGHT, radius=True)
    add_text(
        s1,
        6.98,
        5.65,
        5.2,
        0.7,
        f"⚡ {PROJECT_META['coo_name']}  (MSV: {PROJECT_META['coo_id']})\nVai trò ERP: Phó Giám đốc Vận hành (COO)",
        size=13.5,
        bold=True,
        color=C_WHITE,
    )

    set_notes(
        s1,
        "Cả 2 thành viên cùng đứng lên chào — Phạm Minh Dương (CEO) mở lời",
        "45 giây",
        "Xin kính chào Thầy Lê Trung Hiếu, Thầy Nguyễn Thế Huy Hoàng và toàn thể các bạn trong lớp CNTT 18-03. "
        "Chúng em là Nhóm 9, gồm em là Phạm Minh Dương đảm nhận vai trò Giám đốc CEO và bạn Huỳnh Tuấn Anh đảm nhận vai trò Phó Giám đốc vận hành COO. "
        "Hôm nay, Nhóm 9 rất tự hào được trình bày đồ án môn Hội nhập và Quản trị Phần mềm Doanh nghiệp với đề tài: "
        "Hệ thống SmartTravel AI-ERP — Nền tảng Bản sao số Doanh nghiệp Lữ hành Thông minh 5 chiều.",
        "Bấm chuyển sang Slide 2 để trình bày bài toán thực tiễn của doanh nghiệp lữ hành.",
    )

    # ==========================================================================
    # SLIDE 2: BÀI TOÁN THỰC TIỄN & MỤC TIÊU DỰ ÁN (PHẠM MINH DƯƠNG)
    # ==========================================================================
    s2 = prs.slides.add_slide(blank_layout)
    add_slide_chrome(
        s2,
        2,
        "ĐẶT VẤN ĐỀ & TẦM NHÌN",
        "Từ 'Ốc đảo Dữ liệu' Lữ hành Truyền thống đến Giải pháp AI-ERP 5D",
        "Phạm Minh Dương (CEO)",
        dark=False,
    )

    # Cột trái: Nỗi đau truyền thống
    add_rect(s2, 0.55, 1.45, 5.95, 5.35, C_WHITE, border_rgb=C_RED_CEO, radius=True)
    add_rect(s2, 0.55, 1.45, 5.95, 0.52, C_RED_CEO, radius=True)
    add_text(
        s2,
        0.75,
        1.53,
        5.55,
        0.38,
        "⚠️ 4 NỖI ĐAU CỦA CÔNG TY DU LỊCH TRUYỀN THỐNG",
        size=14,
        bold=True,
        color=C_WHITE,
    )
    add_bullets(
        s2,
        0.75,
        2.15,
        5.55,
        4.4,
        [
            ("Phân mảnh dữ liệu (Data Silos)", "Sales chốt đoàn qua chat nhưng Điều hành không kịp khóa xe 45 chỗ & phòng Resort, Kế toán không nắm được dòng tiền tạm ứng."),
            ("Phản hồi khách hàng chậm", "Thiết kế lịch trình & chiết tính giá vốn tour thủ công mất hàng giờ, đánh mất cơ hội chốt đoàn MICE lớn."),
            ("Rủi ro chấm công & trả lương", "Tính lương trên Excel dễ sai sót thưởng/phạt KPI, thiếu quy trình duyệt phân cấp dẫn tới nguy cơ chi trùng lặp."),
            ("Mù mờ tiến độ điều hành", "Ban Giám đốc khó quan sát trực quan phòng ban nào đang quá tải hoặc chậm cam kết SLA."),
        ],
        dark_mode=False,
        size=13.5,
    )

    # Cột phải: Giải pháp SmartTravel AI-ERP 5D
    add_rect(s2, 6.83, 1.45, 5.95, 5.35, C_ROYAL_BLUE, border_rgb=C_CYAN_AI, radius=True)
    add_rect(s2, 6.83, 1.45, 5.95, 0.52, C_DNU_ORANGE, radius=True)
    add_text(
        s2,
        7.03,
        1.53,
        5.55,
        0.38,
        "🚀 LỜI GIẢI CỦA SMARTTRAVEL AI-ERP (NHÓM 9)",
        size=14,
        bold=True,
        color=C_WHITE,
    )
    add_bullets(
        s2,
        7.03,
        2.15,
        5.55,
        4.4,
        [
            ("Hội nhập Liên phòng ban Tức thì", "1 cơ sở dữ liệu trung tâm nối liền Kinh doanh -> Điều hành -> Marketing -> Nhân sự -> Tài chính Kế toán."),
            ("5 Nhân viên AI Chuyên trách", "Tự động lên lịch trình & báo giá tour, viết bài Ads, điều xe Universe và đối soát quỹ chỉ trong vài giây."),
            ("Bản sao số 5D Trực quan 60 FPS", "Mô phỏng toàn bộ trụ sở kính & đô thị ven biển sống động, nắm bắt tiến độ và KPI ngay trên không gian 5 chiều."),
            ("Kiểm soát Nội bộ & Báo cáo Discord", "Duyệt lương phân quyền 3 bước chặt chẽ và tự động đẩy Rich Embed báo cáo về kênh Discord của Ban Giám đốc."),
        ],
        dark_mode=True,
        size=13.5,
    )

    set_notes(
        s2,
        "Phạm Minh Dương (CEO)",
        "1 phút 00 giây",
        "Thưa hai Thầy, xuất phát từ thực tế vận hành của các doanh nghiệp lữ hành vừa và nhỏ tại Việt Nam hiện nay, chúng em nhận thấy 4 điểm nghẽn rất lớn. "
        "Thứ nhất là tình trạng ốc đảo dữ liệu: phòng Sales chốt đoàn khách nhưng phòng Điều hành chưa kịp giữ xe và quỹ phòng, còn Kế toán không cập nhật kịp dòng tiền. "
        "Thứ hai là việc thiết kế lịch trình, tính giá vốn tour hay tính bảng lương thưởng phạt trên Excel rời rạc vừa chậm trễ, vừa tiềm ẩn rủi ro sai lệch tài chính. "
        "Chính vì vậy, SmartTravel AI-ERP ra đời nhằm hợp nhất toàn bộ 5 phòng ban cốt lõi trên một trục dữ liệu ERP duy nhất, đồng thời trực quan hóa bằng công nghệ Bản sao số Doanh nghiệp 5 chiều.",
        "Chuyển sang Slide 3 để liên hệ trực tiếp với Bài 1 về Mô hình tổ chức doanh nghiệp và phân quyền RBAC.",
    )

    # ==========================================================================
    # SLIDE 3: MÔ HÌNH DOANH NGHIỆP & CƠ CẤU TỔ CHỨC (LIÊN HỆ BÀI 1 — PHẠM MINH DƯƠNG)
    # ==========================================================================
    s3 = prs.slides.add_slide(blank_layout)
    add_slide_chrome(
        s3,
        3,
        "LIÊN HỆ BÀI 1 • TỔ CHỨC DN",
        "Cơ cấu Tổ chức Doanh nghiệp & Ma trận Phân quyền Kiểm soát (RBAC)",
        "Phạm Minh Dương (CEO)",
        dark=False,
    )

    # Hàng trên: Ban Giám đốc (CEO & COO)
    add_rect(s3, 1.1, 1.42, 5.25, 1.55, C_WHITE, border_rgb=C_RED_CEO, radius=True, border_pt=2)
    add_rect(s3, 1.3, 1.56, 1.95, 0.32, C_RED_CEO, radius=True)
    add_text(s3, 1.35, 1.58, 1.85, 0.28, "GIÁM ĐỐC (CEO)", size=10.5, bold=True, color=C_WHITE, align=PP_ALIGN.CENTER)
    add_text(s3, 3.38, 1.54, 2.8, 0.36, "Phạm Minh Dương", size=15.5, bold=True, color=C_TEXT_DARK)
    add_text(
        s3,
        1.3,
        1.98,
        4.85,
        0.88,
        "• Quyền tối cao phê duyệt & giải ngân Bảng lương từ Quỹ tiền mặt.\n• Ban hành, sửa đổi Nội quy lao động & Văn hóa doanh nghiệp.",
        size=12,
        color=C_TEXT_MUTED,
    )

    add_rect(s3, 6.95, 1.42, 5.25, 1.55, C_WHITE, border_rgb=C_BLUE_BRIGHT, radius=True, border_pt=2)
    add_rect(s3, 7.15, 1.56, 2.35, 0.32, C_BLUE_BRIGHT, radius=True)
    add_text(s3, 7.2, 1.58, 2.25, 0.28, "PHÓ GIÁM ĐỐC (COO)", size=10.5, bold=True, color=C_WHITE, align=PP_ALIGN.CENTER)
    add_text(s3, 9.62, 1.54, 2.45, 0.36, "Huỳnh Tuấn Anh", size=15.5, bold=True, color=C_TEXT_DARK)
    add_text(
        s3,
        7.15,
        1.98,
        4.85,
        0.88,
        "• Ra lệnh bằng Giọng nói Tiếng Việt, giao việc 5 phòng ban AI.\n• Thẩm định bảng lương Bước 2 & đẩy báo cáo tổng hợp về Discord.",
        size=12,
        color=C_TEXT_MUTED,
    )

    # Thanh Trục Tích Hợp ERP ở giữa
    add_rect(s3, 0.55, 3.18, 12.23, 0.44, C_ROYAL_BLUE, radius=True)
    add_text(
        s3,
        0.7,
        3.23,
        11.9,
        0.34,
        "⚡ TRỤC TÍCH HỢP DỮ LIỆU NỘI BỘ AI-ERP BUS  (Header X-User-Role Phân Quyền Chặt Chẽ)",
        size=12,
        bold=True,
        color=C_AMBER,
        align=PP_ALIGN.CENTER,
    )

    # Hàng dưới: 5 Phòng ban AI cốt lõi
    depts = [
        ("1. KINH DOANH", "AI Nguyễn Hải Đăng", "Thiết kế lịch trình tour, chiết tính giá vốn & chốt hợp đồng MICE.", RGBColor(37, 99, 235)),
        ("2. MARKETING", "AI Trần Minh Thư", "Viết content Facebook Ads, kịch bản TikTok 45s & chiến dịch Flash Sale.", RGBColor(219, 39, 119)),
        ("3. ĐIỀU HÀNH", "AI Lê Hoàng Nam", "Điều phối xe Universe 45 chỗ, phân công HDV & khóa quỹ phòng 4-5★.", RGBColor(234, 88, 12)),
        ("4. NHÂN SỰ (HR)", "AI Vũ Thanh Hà", "Chấm công 26 ngày chuẩn, rà soát tuân thủ Nội quy & tính thưởng KPI.", RGBColor(5, 150, 105)),
        ("5. TÀI CHÍNH", "AI Đặng Quốc Bảo", "Quản lý Quỹ tiền mặt, sổ cái Thu-Chi, tính lương/thuế & xuất Payslip.", RGBColor(217, 119, 6)),
    ]
    dx = 0.55
    for d_title, d_agent, d_desc, d_col in depts:
        add_rect(s3, dx, 3.84, 2.32, 2.95, C_WHITE, border_rgb=d_col, radius=True, border_pt=1.75)
        add_rect(s3, dx, 3.84, 2.32, 0.42, d_col, radius=True)
        add_text(s3, dx + 0.08, 3.90, 2.16, 0.3, d_title, size=11, bold=True, color=C_WHITE, align=PP_ALIGN.CENTER)
        add_text(s3, dx + 0.12, 4.38, 2.08, 0.35, d_agent, size=12, bold=True, color=C_TEXT_DARK, align=PP_ALIGN.CENTER)
        add_text(s3, dx + 0.12, 4.82, 2.08, 1.8, d_desc, size=11.5, color=C_TEXT_MUTED)
        dx += 2.475

    set_notes(
        s3,
        "Phạm Minh Dương (CEO)",
        "1 phút 05 giây",
        "Vận dụng kiến thức Bài 1 về cơ cấu tổ chức và phân cấp quản trị doanh nghiệp, chúng em thiết lập mô hình Công ty Cổ phần Lữ hành Thông minh SmartTravel gồm 2 cấp lãnh đạo con người và 5 phòng ban AI chuyên môn hóa. "
        "Ở tầng chiến lược, Giám đốc CEO nắm quyền kiểm soát cuối cùng về ngân sách, ký ban hành nội quy và giải ngân quỹ tiền mặt. "
        "Ở tầng tác nghiệp, Phó Giám đốc COO trực tiếp chỉ huy 5 phòng ban AI gồm Kinh doanh, Marketing, Điều hành, Hành chính Nhân sự và Tài chính Kế toán. "
        "Đặc biệt trên hệ thống, mọi API nhạy cảm đều kiểm tra quyền qua Header X-User-Role — ví dụ Phó Giám đốc có thể thẩm định bảng lương nhưng nếu bấm nút Chi trả của Giám đốc thì Backend sẽ chặn mã lỗi 403 ngay lập tức.",
        "Chuyển sang Slide 4 để trình bày cách số hóa Văn hóa doanh nghiệp và Nội quy lao động vào phần mềm.",
    )

    # ==========================================================================
    # SLIDE 4: VĂN HÓA DN & NỘI QUY LAO ĐỘNG (LIÊN HỆ BÀI 2 & 3 — PHẠM MINH DƯƠNG)
    # ==========================================================================
    s4 = prs.slides.add_slide(blank_layout)
    add_slide_chrome(
        s4,
        4,
        "LIÊN HỆ BÀI 2 & 3 • VĂN HÓA & NỘI QUY",
        "Số hóa Văn hóa Doanh nghiệp & Nội quy Lao động thành Quy tắc Tính Lương",
        "Phạm Minh Dương (CEO)",
        dark=False,
    )

    add_rect(s4, 0.55, 1.42, 5.4, 5.4, C_WHITE, border_rgb=C_BORDER_LIGHT, radius=True)
    add_bullets(
        s4,
        0.72,
        1.58,
        5.05,
        5.1,
        [
            ("Tầm nhìn & Sứ mệnh số hóa", "Xây dựng doanh nghiệp Lữ hành AI-First minh bạch chi phí, lấy trải nghiệm an toàn của du khách làm trung tâm."),
            ("Nội quy gắn liền SLA (NQ-01..NQ-04)", "Chuyên cần chuẩn 26 ngày công/tháng; bắt buộc kiểm tra đăng kiểm xe & booking trước 48 giờ khởi hành."),
            ("Khung Thưởng KPI & Chế tài Phạt rõ ràng", "Thưởng vượt KPI xuất sắc (+3.500.000đ); khấu trừ tự động (-500.000đ/lần) nếu trễ hạn chứng từ SLA."),
            ("Đặc quyền Ban hành của CEO", "Chỉ khi chuyển sang vai trò Giám đốc Phạm Minh Dương mới mở khóa chức năng sửa đổi hoặc ký ban hành Nội quy mới."),
        ],
        dark_mode=False,
        size=13,
    )

    shot05 = prepare_framed_shot("shot_05_hr_culture.png")
    s4.shapes.add_picture(str(shot05), Inches(6.15), Inches(1.45), width=Inches(6.65))
    add_text(
        s4,
        6.2,
        5.35,
        6.55,
        1.3,
        "📸 Giao diện thực tế Phân hệ HR & Văn hóa Doanh nghiệp:\nHiển thị Hiến chương Văn hóa, Bộ Nội quy Lao động và Bảng chấm công KPI tự động liên kết thẳng sang công thức tính Bảng lương tháng.",
        size=12,
        bold=True,
        color=C_ROYAL_BLUE,
    )

    set_notes(
        s4,
        "Phạm Minh Dương (CEO)",
        "1 phút 00 giây",
        "Liên hệ tới Bài 2 và Bài 3 của môn học về Văn hóa doanh nghiệp và Nội quy lao động: ở nhiều công ty, nội quy chỉ nằm trên giấy dán tường chứ không gắn với hệ thống phần mềm. "
        "Tại SmartTravel AI-ERP, chúng em đưa toàn bộ Tầm nhìn, Sứ mệnh, 4 Giá trị cốt lõi và các điều khoản Nội quy NQ-01 đến NQ-04 vào thẳng cơ sở dữ liệu. "
        "Mỗi điều khoản thưởng nóng TP-01 hay phạt trễ cam kết SLA TP-03 đều có định mức tiền VNĐ cụ thể, tự động hạch toán vào bảng chấm công 26 ngày và kết chuyển thẳng sang bảng lương cuối tháng. "
        "Như vậy em đã trình bày xong phần nền tảng quản trị doanh nghiệp. Tiếp theo, xin mời Phó Giám đốc COO Huỳnh Tuấn Anh trình bày về Kiến trúc kỹ thuật và công nghệ Bản sao số 5 chiều!",
        "Trao mic tự nhiên cho bạn Huỳnh Tuấn Anh (COO) trình bày từ Slide 5 đến Slide 8.",
    )

    # ==========================================================================
    # SLIDE 5: KIẾN TRÚC HỆ THỐNG CNTT & DOCKER (LIÊN HỆ BÀI 4, 5, 7 — HUỲNH TUẤN ANH)
    # ==========================================================================
    s5 = prs.slides.add_slide(blank_layout)
    add_slide_chrome(
        s5,
        5,
        "LIÊN HỆ BÀI 4, 5, 7 • HẠ TẦNG CNTT",
        "Kiến trúc Kỹ thuật Đa Tầng, An toàn Concurrency & Đóng gói Docker 1 Chạm",
        "Huỳnh Tuấn Anh (COO)",
        dark=True,
    )

    layers = [
        ("FRONTEND (:5100)", "React 18 + TypeScript + Vite\nThree.js 5D (InstancedMesh 60FPS)\nFont Be Vietnam Pro 100% Offline\nNginx proxy_buffering off", C_CYAN_AI),
        ("BACKEND (:8100)", "Python 3.11 + FastAPI Async\nServer-Sent Events (SSE) + Polling 2s\nSwagger OpenAPI (/docs)\nKiểm soát phân quyền RBAC", C_BLUE_BRIGHT),
        ("DATABASE VOLUME", "SQLite 3 chế độ WAL Mode\ntimeout=30 + busy_timeout=5000\nasyncio.Lock() chống khóa ghi\nDocker Volume smarttravel_data", C_EMERALD),
        ("EXTERNAL CLOUD", "Hybrid AI: Gemini 2.5 Flash (10s)\n+ Smart Simulation Fallback 100%\nDiscord Webhook Rich Embeds\nBảo mật khóa bí mật qua .env", C_DNU_ORANGE),
    ]
    lx = 0.55
    for l_title, l_body, l_col in layers:
        add_rect(s5, lx, 1.48, 2.92, 3.35, C_DARK_CARD, border_rgb=l_col, radius=True, border_pt=2)
        add_rect(s5, lx, 1.48, 2.92, 0.46, l_col, radius=True)
        add_text(s5, lx + 0.1, 1.54, 2.72, 0.34, l_title, size=12.5, bold=True, color=C_WHITE, align=PP_ALIGN.CENTER)
        add_text(s5, lx + 0.14, 2.12, 2.64, 2.55, l_body, size=12.5, color=C_TEXT_LIGHT)
        lx += 3.1

    add_rect(s5, 0.55, 5.08, 12.23, 1.72, C_DARK_CARD, border_rgb=C_AMBER, radius=True)
    add_text(
        s5,
        0.78,
        5.22,
        11.8,
        1.45,
        "🛡️ 3 GIẢI PHÁP KỸ THUẬT CHỐNG SỰ CỐ KHI VẬN HÀNH THỰC TẾ:\n"
        "1. Cô lập cổng mạng Docker Desktop: Cố định cổng 5100 (Web) & 8100 (API), tránh tuyệt đối xung đột với Postgres/Redis/Node khác.\n"
        "2. Không bao giờ lỗi 'database is locked': Kết hợp SQLite WAL + asyncio.Lock() giúp 5 AI Agents ghi dữ liệu song song mượt tuyệt đối.\n"
        "3. Bảo mật GitHub chuẩn DevSecOps: Toàn bộ API Key & Discord Webhook nạp từ biến môi trường .env (được bảo vệ bởi .gitignore).",
        size=12.5,
        bold=False,
        color=C_TEXT_LIGHT,
    )

    set_notes(
        s5,
        "Huỳnh Tuấn Anh (COO)",
        "1 phút 10 giây",
        "Cảm ơn Giám đốc Minh Dương. Em xin kính chào hai Thầy, em là Huỳnh Tuấn Anh — phụ trách kiến trúc kỹ thuật và điều hành tác nghiệp COO. "
        "Liên hệ với Bài 4, Bài 5 và Bài 7 về hạ tầng CNTT và triển khai phần mềm doanh nghiệp, chúng em thiết kế hệ thống theo kiến trúc Micro-container gọn nhẹ trên Docker Desktop. "
        "Tầng Frontend chạy trên cổng 5100 sử dụng React 18, TypeScript và Three.js thuần, đóng gói sẵn font tiếng Việt Be Vietnam Pro hoạt động 100% offline. "
        "Tầng Backend chạy trên cổng 8100 với FastAPI bất đồng bộ, đẩy trạng thái thời gian thực qua luồng Server-Sent Events kết hợp cơ chế tự động fallback polling 2 giây. "
        "Đặc biệt ở tầng dữ liệu, chúng em bật chế độ SQLite WAL kết hợp khóa bất đồng bộ asyncio.Lock để 5 nhân viên AI chạy song song không bao giờ bị khóa ghi, và lưu trên Docker Volume bền vững qua mọi lần khởi động lại.",
        "Chuyển sang Slide 6 để giới thiệu điểm nhấn đột phá nhất về đồ họa: Bản sao số Doanh nghiệp 5 chiều.",
    )

    # ==========================================================================
    # SLIDE 6: BẢN SAO SỐ DOANH NGHIỆP 5D (HUỲNH TUẤN ANH)
    # ==========================================================================
    s6 = prs.slides.add_slide(blank_layout)
    add_slide_chrome(
        s6,
        6,
        "ĐỘT PHÁ CÔNG NGHỆ • 5D TWIN",
        "Bản sao số Doanh nghiệp 5D (Digital Twin): Sống động 60 FPS & 100% Offline",
        "Huỳnh Tuấn Anh (COO)",
        dark=True,
    )

    shot01 = prepare_framed_shot("shot_01_city_day.png")
    shot04 = prepare_framed_shot("shot_04_night_neon_5d.png")
    s6.shapes.add_picture(str(shot01), Inches(0.55), Inches(1.45), width=Inches(6.0))
    s6.shapes.add_picture(str(shot04), Inches(6.78), Inches(1.45), width=Inches(6.0))

    dims = [
        ("3D LIVING WORLD", "Đô thị ven biển, 64 tòa nhà InstancedMesh, xe buýt 45 chỗ, du thuyền, máy bay & Trụ sở kính 6 phân khu có đạo cụ nghề nghiệp riêng.", C_CYAN_AI),
        ("CHIỀU THỨ 4 (THỜI GIAN)", "Chu kỳ Bình minh -> Ban ngày -> Hoàng hôn -> Đêm Neon thắp sáng hơn 500 cửa sổ cao ốc, đèn đường & mưa sao băng dữ liệu.", C_DNU_ORANGE),
        ("CHIỀU THỨ 5 (DỮ LIỆU & ÂM THANH)", "Cột biểu đồ Hologram KPI mọc trực tiếp trên từng phòng theo số liệu DB thật, mưa đồng xu vàng & âm thanh/giọng đọc AI tiếng Việt.", C_EMERALD),
    ]
    bx = 0.55
    for d_head, d_txt, d_c in dims:
        add_rect(s6, bx, 5.02, 3.95, 1.82, C_DARK_CARD, border_rgb=d_c, radius=True)
        add_text(s6, bx + 0.14, 5.12, 3.68, 0.32, d_head, size=12, bold=True, color=d_c)
        add_text(s6, bx + 0.14, 5.46, 3.68, 1.28, d_txt, size=11.5, color=C_TEXT_LIGHT)
        bx += 4.14

    set_notes(
        s6,
        "Huỳnh Tuấn Anh (COO)",
        "1 phút 05 giây",
        "Điểm nhấn khác biệt lớn nhất của Nhóm 9 chính là nâng cấp giao diện ERP từ những bảng biểu 2D truyền thống lên không gian Bản sao số Doanh nghiệp 5 chiều — 5D Enterprise Digital Twin. "
        "Ở chiều 3D, chúng em dùng kỹ thuật Procedural Geometry và InstancedMesh để dựng cả một thành phố du lịch ven biển với xe buýt 45 chỗ đón khách trước cổng chào, vịnh du thuyền, máy bay trên trời và trụ sở kính 6 khu vực có đầy đủ bản đồ Việt Nam, studio chụp hình, đài radar điều xe và két sắt tài chính mà vẫn mượt 60 khung hình trên giây hoàn toàn offline. "
        "Chiều thứ 4 là thời gian thực với 4 chế độ Bình minh, Ban ngày, Hoàng hôn và Đêm Neon. "
        "Và chiều thứ 5 là sự hội tụ của dữ liệu Hologram KPI nổi trực tiếp trên nóc các phòng ban cùng âm thanh Web Audio và giọng nói trợ lý AI tiếng Việt.",
        "Chuyển sang Slide 7 để giải thích cơ chế Ra lệnh Giọng nói và chu trình điều hành 4 bước.",
    )

    # ==========================================================================
    # SLIDE 7: CHU TRÌNH 4 BƯỚC & VOICE COMMAND AI (HUỲNH TUẤN ANH)
    # ==========================================================================
    s7 = prs.slides.add_slide(blank_layout)
    add_slide_chrome(
        s7,
        7,
        "ĐIỀU HÀNH THỜI GIAN THỰC",
        "Giao việc Giọng nói Tiếng Việt & Chu trình Quản trị Chuẩn hóa 4 Bước",
        "Huỳnh Tuấn Anh (COO)",
        dark=False,
    )

    steps4 = [
        ("1. XUẤT VIỆC (15%)", "Nhận diện giọng nói Web Speech API (vi-VN) hoặc nút Lệnh nhanh 1 chạm; phân tích Intent tiếng Việt tự động.", C_ROYAL_BLUE),
        ("2. GIAO VIỆC (42%)", "Định tuyến thông minh tới đúng AI Agent chuyên trách (hoặc kích hoạt đồng loạt cả 5 phòng ban song song).", C_BLUE_BRIGHT),
        ("3. KIỂM SOÁT (78%)", "Đối chiếu kết quả với cam kết SLA Nội quy lao động; bật đèn tín hiệu Chờ duyệt minh bạch trên bàn 3D.", C_AMBER),
        ("4. BÁO CÁO (100%)", "Lưu vết kiểm toán Audit Trail, tự động hạch toán doanh thu tạm ứng và bắn thẻ báo cáo về Discord.", C_EMERALD),
    ]
    sy = 1.45
    for st_title, st_desc, st_col in steps4:
        add_rect(s7, 0.55, sy, 5.45, 1.24, C_WHITE, border_rgb=st_col, radius=True, border_pt=1.75)
        add_rect(s7, 0.55, sy, 0.16, 1.24, st_col)
        add_text(s7, 0.82, sy + 0.10, 5.05, 0.32, st_title, size=13, bold=True, color=st_col)
        add_text(s7, 0.82, sy + 0.44, 5.05, 0.72, st_desc, size=11.5, color=C_TEXT_DARK)
        sy += 1.36

    shot02 = prepare_framed_shot("shot_02_agents_working.png")
    s7.shapes.add_picture(str(shot02), Inches(6.22), Inches(1.48), width=Inches(6.55))
    add_rect(s7, 6.22, 5.38, 6.55, 1.38, C_ROYAL_BLUE, radius=True)
    add_text(
        s7,
        6.4,
        5.50,
        6.2,
        1.15,
        "🎙️ HỖ TRỢ CÂU LỆNH TỰ NHIÊN & DỰ PHÒNG HỘI TRƯỜNG ỒN:\n"
        "• Giọng nói: \"Tất cả làm việc\", \"Thiết kế tour Đà Nẵng 3 ngày 2 đêm\", \"Chốt lương tháng này\"...\n"
        "• Dự phòng 100%: Dải nút Quick Actions 1 chạm giúp thao tác tức thì ngay cả khi máy chiếu không có Micro.",
        size=11.5,
        bold=False,
        color=C_WHITE,
    )

    set_notes(
        s7,
        "Huỳnh Tuấn Anh (COO)",
        "1 phút 00 giây",
        "Để việc điều hành doanh nghiệp vừa hiện đại vừa chuẩn kỷ luật quản trị, mọi mệnh lệnh trên hệ thống đều đi qua chu trình khép kín 4 bước: Xuất việc, Giao việc, Kiểm soát và Báo cáo kết quả. "
        "Người điều hành có thể bấm Micro nói trực tiếp bằng tiếng Việt như 'Thiết kế tour Đà Nẵng 3 ngày 2 đêm' hoặc 'Tất cả làm việc'. "
        "Bộ phân tích ngữ nghĩa tiếng Việt ở Backend sẽ tự động bóc tách địa điểm, số ngày, quy mô đoàn khách và điều phối các tia dữ liệu năng lượng từ phòng COO tới đúng các phòng ban liên quan. "
        "Chúng em cũng thiết kế sẵn thanh Lệnh nhanh 1 chạm ngay bên cạnh để đảm bảo khi thuyết trình ở hội trường đông người vẫn thao tác mượt mà 100%.",
        "Chuyển sang Slide 8 để xem chi tiết sản phẩm nghiệp vụ đầu ra của 5 AI Agents và cơ chế Hybrid AI.",
    )

    # ==========================================================================
    # SLIDE 8: KẾT QUẢ THỰC THI 5 AI AGENTS & HYBRID AI (HUỲNH TUẤN ANH)
    # ==========================================================================
    s8 = prs.slides.add_slide(blank_layout)
    add_slide_chrome(
        s8,
        8,
        "SẢN PHẨM NGHIỆP VỤ & HYBRID AI",
        "Đầu ra Nghiệp vụ Sắc sảo & Kiến trúc Hybrid AI Không Bao Giờ Treo",
        "Huỳnh Tuấn Anh (COO)",
        dark=False,
    )

    shot03 = prepare_framed_shot("shot_03_sales_detail.png")
    s8.shapes.add_picture(str(shot03), Inches(0.55), Inches(1.48), width=Inches(6.45))

    add_rect(s8, 7.22, 1.48, 5.55, 2.75, C_WHITE, border_rgb=C_BLUE_BRIGHT, radius=True)
    add_text(s8, 7.42, 1.62, 5.15, 0.35, "📄 HỒ SƠ ĐẦU RA CHUẨN DOANH NGHIỆP LỮ HÀNH", size=13, bold=True, color=C_ROYAL_BLUE)
    add_bullets(
        s8,
        7.42,
        2.02,
        5.15,
        2.1,
        [
            ("Sales Agent", "Lịch trình Sáng/Trưa/Chiều/Tối + Bảng giá vốn COGS & biên lãi 22%."),
            ("Marketing Agent", "Bài Facebook Ads hoàn chỉnh, kịch bản TikTok 45s & cam kết CPA."),
            ("Operations Agent", "Biển số xe Universe, tên tài xế, mã thẻ HDV & mã giữ phòng 4★."),
        ],
        dark_mode=False,
        size=12,
    )

    add_rect(s8, 7.22, 4.42, 5.55, 2.38, C_DARK_BG, border_rgb=C_EMERALD, radius=True)
    add_text(s8, 7.42, 4.56, 5.15, 0.35, "⚡ CƠ CHẾ HYBRID AI CHỊU LỖI (FAULT-TOLERANT)", size=13, bold=True, color=C_EMERALD)
    add_text(
        s8,
        7.42,
        4.98,
        5.15,
        1.7,
        "• Chế độ 1 (Gemini Live): Gọi trực tiếp model gemini-2.5-flash với khóa cứng timeout = 10 giây.\n"
        "• Chế độ 2 (Smart Simulation Fallback): Tự động kích hoạt tức thì khi chưa nhập API Key, hết hạn mức quota hoặc rớt mạng Wi-Fi lúc bảo vệ -> Đảm bảo độ sẵn sàng 100%!",
        size=12,
        color=C_TEXT_LIGHT,
    )

    set_notes(
        s8,
        "Huỳnh Tuấn Anh (COO)",
        "1 phút 00 giây",
        "Trên màn hình là hình ảnh thực tế khi chúng em click trực tiếp vào Phòng Kinh doanh trong không gian 5D: camera lập tức bay mượt vào phòng có bản đồ du lịch Việt Nam phát sáng, đồng thời mở bảng hồ sơ bên cạnh mà không hề che khuất mô hình 3D. "
        "Sản phẩm AI sinh ra không phải vài dòng chung chung, mà là bảng chiết tính giá vốn lưu trú, vận chuyển, vé tham quan và biên lợi nhuận gộp rõ ràng bằng tiền đồng Việt Nam. "
        "Đặc biệt, dưới góc độ kiến trúc sư phần mềm doanh nghiệp, chúng em áp dụng mô hình Hybrid AI: ưu tiên gọi Gemini 2.5 Flash với ngưỡng cắt timeout 10 giây; nếu mất mạng hoặc chưa có Key, hệ thống tự động chuyển sang động cơ Smart Simulation nội bộ ngay lập tức, không bao giờ để nhân viên AI bị treo. "
        "Tiếp theo, em xin mời Giám đốc Phạm Minh Dương trở lại để trình bày luồng phê duyệt Bảng lương 3 cấp và liên thông Tài chính!",
        "Chuyển mic lại cho Giám đốc Phạm Minh Dương trình bày Slide 9 và Slide 10.",
    )

    # ==========================================================================
    # SLIDE 9: QUY TRÌNH DUYỆT LƯƠNG 3 CẤP & PHIẾU LƯƠNG (PHẠM MINH DƯƠNG)
    # ==========================================================================
    s9 = prs.slides.add_slide(blank_layout)
    add_slide_chrome(
        s9,
        9,
        "QUẢN TRỊ NHÂN SỰ & PAYROLL",
        "Quy trình Phê duyệt Bảng lương Phân cấp 3 Bước & Xuất Phiếu lương Thật",
        "Phạm Minh Dương (CEO)",
        dark=False,
    )

    # Công thức lương nổi bật
    add_rect(s9, 0.55, 1.40, 12.23, 0.58, C_ROYAL_BLUE, radius=True)
    add_text(
        s9,
        0.7,
        1.50,
        11.9,
        0.38,
        "CÔNG THỨC TỰ ĐỘNG:   Lương cơ bản (theo ngày công/26)  +  Phụ cấp  +  Thưởng KPI  −  Phạt nội quy  −  Thuế/BH (8%)  =  THỰC LĨNH",
        size=13,
        bold=True,
        color=C_AMBER,
        align=PP_ALIGN.CENTER,
    )

    # 3 Bước duyệt lương bên trái
    p_steps = [
        ("BƯỚC 1: HR AGENT LẬP BẢNG (HR_DRAFT)", "Tổng hợp ngày công, đối chiếu thưởng/phạt Nội quy và lập dự thảo bảng lương toàn công ty.", C_EMERALD),
        ("BƯỚC 2: COO HUỲNH TUẤN ANH THẨM ĐỊNH (COO_VERIFIED)", "Phó Giám đốc kiểm tra chéo số liệu KPI từng phòng ban và ký xác nhận trình Giám đốc.", C_BLUE_BRIGHT),
        ("BƯỚC 3: CEO PHẠM MINH DƯƠNG CHI TRẢ (CEO_APPROVED_PAID)", "Kiểm tra trạng thái COO_VERIFIED (chống bấm đúp trả lương 2 lần) & kiểm tra số dư Quỹ đủ thanh toán trước khi giải ngân.", C_RED_CEO),
    ]
    py = 2.18
    for p_head, p_body, p_c in p_steps:
        add_rect(s9, 0.55, py, 5.55, 1.42, C_WHITE, border_rgb=p_c, radius=True, border_pt=1.75)
        add_text(s9, 0.72, py + 0.12, 5.2, 0.34, p_head, size=11.5, bold=True, color=p_c)
        add_text(s9, 0.72, py + 0.50, 5.2, 0.82, p_body, size=11.5, color=C_TEXT_DARK)
        py += 1.56

    shot06 = prepare_framed_shot("shot_06_payroll_payslip.png")
    s9.shapes.add_picture(str(shot06), Inches(6.32), Inches(2.18), width=Inches(6.45))
    add_text(
        s9,
        6.35,
        6.08,
        6.4,
        0.75,
        "🧾 Phát hành Phiếu lương Điện tử (Payslip): Đầy đủ chữ ký điện tử của HR, COO Huỳnh Tuấn Anh & CEO Phạm Minh Dương; hỗ trợ tải file .HTML hoặc In/Xuất PDF ngay trên web.",
        size=11.5,
        bold=True,
        color=C_ROYAL_BLUE,
    )

    set_notes(
        s9,
        "Phạm Minh Dương (CEO)",
        "1 phút 05 giây",
        "Cảm ơn Phó Giám đốc Tuấn Anh. Thưa hai Thầy, ở phân hệ Nhân sự và Trả lương, chúng em không làm nút bấm giả lập mà xây dựng đúng nguyên tắc kiểm soát nội bộ 3 cấp của doanh nghiệp thật. "
        "Công thức tính thực lĩnh được chuẩn hóa từ lương cơ bản chia theo 26 ngày công, cộng phụ cấp và thưởng KPI, trừ đi các khoản phạt vi phạm nội quy và 8% thuế bảo hiểm. "
        "Ở Bước 1, HR Agent lập bảng dự thảo. Sang Bước 2, Phó Giám đốc Huỳnh Tuấn Anh phải kiểm tra và bấm xác nhận trình duyệt. "
        "Chỉ khi đạt trạng thái COO_VERIFIED và chuyển sang quyền Giám đốc Phạm Minh Dương ở Bước 3, hệ thống mới cho phép bấm Phê duyệt và Chi trả. "
        "Backend đồng thời khóa giao dịch bằng asyncio.Lock để chống tuyệt đối lỗi bấm đúp chi trả trùng lặp hai lần, và xuất ngay Phiếu lương chi tiết cho từng nhân sự.",
        "Chuyển sang Slide 10 để chứng minh tính tích hợp tức thì giữa Bảng lương, Sổ cái Tài chính và Báo cáo Discord.",
    )

    # ==========================================================================
    # SLIDE 10: TÍCH HỢP TÀI CHÍNH & DISCORD (LIÊN HỆ BÀI 8 — PHẠM MINH DƯƠNG)
    # ==========================================================================
    s10 = prs.slides.add_slide(blank_layout)
    add_slide_chrome(
        s10,
        10,
        "LIÊN HỆ BÀI 8 • TÍCH HỢP ERP",
        "Liên thông Tức thì: Duyệt Lương → Khấu trừ Quỹ → Biểu đồ Lợi nhuận & Discord",
        "Phạm Minh Dương (CEO)",
        dark=False,
    )

    shot08 = prepare_framed_shot("shot_08_finance_dashboard.png")
    shot09 = prepare_framed_shot("shot_09_discord_settings.png")
    s10.shapes.add_picture(str(shot08), Inches(0.55), Inches(1.45), width=Inches(6.0))
    s10.shapes.add_picture(str(shot09), Inches(6.78), Inches(1.45), width=Inches(6.0))

    add_rect(s10, 0.55, 5.05, 12.23, 1.82, C_WHITE, border_rgb=C_ROYAL_BLUE, radius=True, border_pt=1.75)
    add_text(
        s10,
        0.78,
        5.18,
        11.8,
        1.55,
        "🔄 CHUỖI PHẢN ỨNG DÂY CHUYỀN TỰ ĐỘNG NGAY KHI CEO BẤM 'PHÊ DUYỆT & CHI TRẢ' (CHỨNG MINH TÍNH HỘI NHẬP BÀI 8):\n"
        "① Quỹ Tiền Mặt Công Ty tự động khấu trừ đúng số tiền thực lĩnh (hiển thị nhảy số trực tiếp trên Header & Màn hình LED tường chính 3D).\n"
        "② Sổ cái Kế toán tự sinh chứng từ Phiếu Chi Lương (PC-PAY-...) & vẽ lại tức thì biểu đồ Tổng Thu − Tổng Chi = Lợi Nhuận Ròng.\n"
        "③ Bắn tự động thẻ Discord Rich Embed phân màu đỏ đô về máy chủ Discord (xác nhận HTTP 204 ngay trên Toast giao diện).",
        size=12,
        bold=False,
        color=C_TEXT_DARK,
    )

    set_notes(
        s10,
        "Phạm Minh Dương (CEO)",
        "1 phút 00 giây",
        "Slide số 10 này chính là minh chứng rõ nét nhất cho Bài 8 về Tính phân hệ và Tính tích hợp của phần mềm ERP. "
        "Trong một hệ thống ERP đích thực, hành động ở phân hệ này phải tự động kích hoạt bút toán ở phân hệ khác mà không cần nhập liệu lại. "
        "Cụ thể, ngay khoảnh khắc em bấm Phê duyệt chi trả lương ở Tab 4: lập tức Quỹ tiền mặt trên thanh Header và trên màn hình LED 3D trong trụ sở tự động trừ đi đúng tổng thực lĩnh; "
        "Sổ cái Kế toán ở Tab 5 tự động sinh phiếu chi mã PC-PAY, cập nhật lại biểu đồ Lợi nhuận ròng; và đồng thời một thẻ báo cáo Rich Embed được bắn thẳng về kênh Discord điều hành với mã phản hồi HTTP 204. "
        "Tiếp theo, mời bạn Tuấn Anh tổng kết kết quả kiểm thử và dẫn vào phần trình diễn trực tiếp!",
        "Chuyển mic cho Huỳnh Tuấn Anh trình bày Slide 11.",
    )

    # ==========================================================================
    # SLIDE 11: DEMO & KẾT QUẢ KIỂM THỬ THỰC TẾ (HUỲNH TUẤN ANH)
    # ==========================================================================
    s11 = prs.slides.add_slide(blank_layout)
    add_slide_chrome(
        s11,
        11,
        "KIỂM THỬ & TRÌNH DIỄN LIVE",
        "Kết quả Nghiệm thu Kỹ thuật & Kịch bản Auto-Pilot / Xuất Video Trực tiếp",
        "Huỳnh Tuấn Anh (COO)",
        dark=True,
    )

    shot07 = prepare_framed_shot("shot_07_payroll_fireworks.png")
    s11.shapes.add_picture(str(shot07), Inches(0.55), Inches(1.48), width=Inches(6.45))

    metrics = [
        ("DOCKER HEALTHY 100%", "2 container smarttravel_frontend (:5100) & smarttravel_backend (:8100) đạt Up (healthy), 0 xung đột cổng.", C_EMERALD),
        ("CONCURRENCY & VOLUME", "5 AI Agents chạy song song 0 lỗi khóa SQLite; dữ liệu Quỹ & Lương bảo toàn 100% sau lệnh docker compose restart.", C_CYAN_AI),
        ("DISCORD WEBHOOK LIVE", "Kết nối kênh Discord thật đạt mã chuẩn HTTP 204 No Content kèm hộp thông báo Toast nổi trực quan.", C_DNU_ORANGE),
        ("AUTO-PILOT & QUAY VIDEO", "Tích hợp nút 'Chạy Kịch bản Demo Tự động' 4 bước tự chuyển Tab & nút 'Quay Video kèm Micro' ngay trên trình duyệt.", C_AMBER),
    ]
    my = 1.48
    for m_title, m_desc, m_col in metrics:
        add_rect(s11, 7.22, my, 5.55, 1.24, C_DARK_CARD, border_rgb=m_col, radius=True)
        add_text(s11, 7.4, my + 0.10, 5.2, 0.3, f"✔ {m_title}", size=12, bold=True, color=m_col)
        add_text(s11, 7.4, my + 0.44, 5.2, 0.72, m_desc, size=11.5, color=C_TEXT_LIGHT)
        my += 1.36

    set_notes(
        s11,
        "Huỳnh Tuấn Anh (COO)",
        "55 giây",
        "Trước khi bước vào phần thao tác trực tiếp trên trình duyệt tại địa chỉ localhost cổng 5100, Nhóm 9 đã thực hiện kiểm thử tích hợp toàn diện. "
        "Cả hai container Frontend và Backend đều đạt trạng thái Healthy; thử nghiệm cho 5 AI chạy đồng thời không phát sinh bất kỳ lỗi khóa cơ sở dữ liệu nào; "
        "thử nghiệm khởi động lại Docker vẫn giữ nguyên vẹn 100% số dư quỹ tiền mặt và lịch sử phiếu lương. "
        "Ngoài ra, hệ thống còn trang bị nút Chạy Kịch bản Demo Tự động chỉ với 1 cú nhấp chuột — tự động dẫn dắt từ giao việc 5 phòng ban, tự chuyển sang tab duyệt lương 3 cấp, bắn mưa đồng xu vàng và pháo hoa 5D như hình minh họa bên trái, rồi cập nhật biểu đồ tài chính và báo cáo Discord.",
        "Có thể mở trực tiếp tab trình duyệt http://localhost:5100 (hoặc phát video demo) trong 1–2 phút, sau đó mở Slide 12 để kết bài.",
    )

    # ==========================================================================
    # SLIDE 12: TỔNG KẾT, ĐỊNH HƯỚNG & HỎI ĐÁP Q&A (CẢ 2 CÙNG KẾT BÀI + 5 CÂU PHẢN BIỆN)
    # ==========================================================================
    s12 = prs.slides.add_slide(blank_layout)
    add_slide_chrome(
        s12,
        12,
        "TỔNG KẾT & HỎI ĐÁP (Q&A)",
        "Định hướng Mở rộng Hệ sinh thái SmartTravel AI-ERP & Thảo luận",
        "Minh Dương & Tuấn Anh",
        dark=True,
    )

    roadmap = [
        ("GIAI ĐOẠN 1 (HIỆN TẠI)", "Hoàn thiện lõi ERP 5 phòng ban, Bản sao số 5D 60FPS, Duyệt lương 3 cấp, Hybrid Gemini AI, Discord & Docker 1 chạm.", C_EMERALD),
        ("GIAI ĐOẠN 2 (TÍCH HỢP B2C)", "Kết nối cổng thanh toán VietQR tự động gạch nợ phiếu thu tour & đồng bộ Zalo OA / Messenger chăm sóc khách đoàn.", C_CYAN_AI),
        ("GIAI ĐOẠN 3 (MULTI-BRANCH)", "Mở rộng kiến trúc đa chi nhánh (Hà Nội - Đà Nẵng - TP.HCM) trên PostgreSQL Cluster & phân tích dự báo mùa vụ bằng AI.", C_DNU_ORANGE),
    ]
    rx = 0.55
    for r_head, r_body, r_col in roadmap:
        add_rect(s12, rx, 1.50, 3.95, 2.55, C_DARK_CARD, border_rgb=r_col, radius=True, border_pt=2)
        add_rect(s12, rx, 1.50, 3.95, 0.44, r_col, radius=True)
        add_text(s12, rx + 0.12, 1.56, 3.7, 0.32, r_head, size=12, bold=True, color=C_WHITE, align=PP_ALIGN.CENTER)
        add_text(s12, rx + 0.16, 2.10, 3.62, 1.8, r_body, size=12.5, color=C_TEXT_LIGHT)
        rx += 4.14

    add_rect(s12, 0.55, 4.35, 12.23, 2.45, C_ROYAL_BLUE, border_rgb=C_AMBER, radius=True, border_pt=2)
    add_text(
        s12,
        0.8,
        4.55,
        11.7,
        0.55,
        "XIN CHÂN THÀNH CẢM ƠN QUÝ THẦY & CÁC BẠN ĐÃ LẮNG NGHE!",
        size=22,
        bold=True,
        color=C_AMBER,
        align=PP_ALIGN.CENTER,
    )
    add_text(
        s12,
        0.8,
        5.18,
        11.7,
        1.4,
        f"GVHD: {PROJECT_META['instructors']}\n"
        f"Nhóm 9 — Lớp {PROJECT_META['class_name']} — Trường Đại học Đại Nam\n"
        f"Phạm Minh Dương (CEO • {PROJECT_META['ceo_id']})   |   Huỳnh Tuấn Anh (COO • {PROJECT_META['coo_id']})\n"
        "Rất mong nhận được những ý kiến đóng góp và câu hỏi phản biện từ hai Thầy!",
        size=13.5,
        bold=True,
        color=C_WHITE,
        align=PP_ALIGN.CENTER,
    )

    qa_defense_notes = (
        "Nhóm 9 xin khép lại phần trình bày tổng quan và trình diễn hệ thống SmartTravel AI-ERP. "
        "Chúng em xin chân thành cảm ơn Thầy Lê Trung Hiếu và Thầy Nguyễn Thế Huy Hoàng đã tận tình giảng dạy và hướng dẫn trong suốt học phần. "
        "Nhóm rất mong nhận được nhận xét và câu hỏi phản biện từ hai Thầy ạ!\n\n"
        "====================================================================\n"
        "BỘ 5 CÂU HỎI PHẢN BIỆN TRỌNG TÂM & ĐÁP ÁN TRẢ LỜI SẮC BÉN CHO NHÓM 9:\n"
        "====================================================================\n"
        "CÂU 1: Tại sao nhóm chọn SQLite gắn Docker Volume thay vì PostgreSQL hay MySQL?\n"
        "-> ĐÁP ÁN (Tuấn Anh): Dạ thưa Thầy, với quy mô đóng gói bài tập lớn chạy trên Docker Desktop máy cá nhân, việc dùng thêm container Postgres rất dễ đụng cổng 5432 với các dự án khác và ngốn thêm hàng trăm MB RAM. "
        "Chúng em chọn SQLite ở chế độ WAL (Write-Ahead Logging) kết hợp busy_timeout=5000ms và khóa ghi bất đồng bộ asyncio.Lock() ở tầng FastAPI. Nhờ đó 5 AI Agents ghi đồng thời cực nhanh, không bao giờ bị lỗi database is locked, tốn 0 cổng mạng mà vẫn bảo toàn 100% dữ liệu qua Docker Named Volume smarttravel_data. Khi mở rộng đa chi nhánh, nhờ dùng SQLAlchemy ORM nên chỉ cần đổi chuỗi kết nối sang PostgreSQL là tương thích ngay ạ.\n\n"
        "CÂU 2: Nếu đang bảo vệ mà phòng học mất mạng Wi-Fi hoặc Gemini API Key hết quota thì hệ thống có bị treo không?\n"
        "-> ĐÁP ÁN (Tuấn Anh): Dạ hoàn toàn không bị ảnh hưởng ạ! Chúng em thiết kế kiến trúc Hybrid AI chịu lỗi (Fault-Tolerant): mọi request gọi Gemini 2.5 Flash đều đặt cứng timeout 10 giây; nếu thiếu Key, hết quota hoặc mất mạng, hệ thống lập tức chuyển mượt trong 0 mili-giây sang động cơ Smart Simulation Fallback nội bộ để sinh lịch trình, bảng chiết tính giá tour và báo cáo chuẩn tiếng Việt, đồng thời bộ font Be Vietnam Pro và đồ họa 3D Three.js đều đóng gói 100% offline trong container.\n\n"
        "CÂU 3: Làm sao hệ thống ngăn chặn rủi ro bấm đúp trả lương 2 lần hoặc nhân viên tự ý duyệt chi tiền?\n"
        "-> ĐÁP ÁN (Minh Dương): Dạ chúng em áp dụng 2 lớp bảo vệ kép ở Backend. Thứ nhất là phân quyền RBAC kiểm tra Header X-User-Role: chỉ vai trò CEO mới gọi được API phê duyệt giải ngân, nếu COO gọi sẽ bị chặn HTTP 403. Thứ hai là máy trạng thái (State Machine) đặt bên trong khóa giao dịch asyncio.Lock(): API chi trả bắt buộc kiểm tra bảng lương đang ở đúng trạng thái COO_VERIFIED và số dư Quỹ tiền mặt lớn hơn hoặc bằng tổng thực lĩnh. Ngay khi chi trả xong, trạng thái khóa sang CEO_APPROVED_PAID nên nếu bấm đúp lần hai sẽ bị từ chối HTTP 400 ngay lập tức.\n\n"
        "CÂU 4: Tính phân hệ và tính tích hợp của hệ thống ERP (Bài 8) được thể hiện cụ thể ở đâu trong đồ án?\n"
        "-> ĐÁP ÁN (Minh Dương): Dạ tính tích hợp liên phòng ban thể hiện ở chỗ không có dữ liệu nào đứng riêng lẻ: (1) Khi Sales Agent chốt phương án tour mới, khoản thu tạm ứng 40% hợp đồng tự động cộng thẳng vào Quỹ tiền mặt và ghi phiếu thu PT-TOUR vào Sổ cái Tài chính, đồng thời cộng điểm hoàn thành việc vào bảng KPI của phòng Nhân sự; (2) Khi HR chấm thưởng/phạt theo Nội quy, số liệu tự chảy sang Bảng lương; và (3) Khi CEO bấm chi trả lương, Quỹ tiền mặt tự động trừ, Sổ cái tự sinh phiếu chi PC-PAY, biểu đồ Lợi nhuận ròng vẽ lại tức thì và đẩy thông báo Rich Embed sang Discord.\n\n"
        "CÂU 5: Tại sao dựng cả thành phố 5D nhiều tòa nhà, cây cối, xe cộ mà trình duyệt vẫn mượt và quay video không bị đen màn hình?\n"
        "-> ĐÁP ÁN (Tuấn Anh): Dạ chúng em tối ưu đồ họa bằng 2 kỹ thuật cốt lõi của Three.js: Thứ nhất là dùng THREE.InstancedMesh để gộp 64 tòa cao ốc, hơn 500 cửa sổ phát sáng, 80 cây xanh và hệ thống đèn đường vào chỉ vài lệnh vẽ (draw calls) trên GPU nên giữ ổn định 60 FPS. Thứ hai là khởi tạo WebGLRenderer với cờ preserveDrawingBuffer: true và ResizeObserver nên bộ đệm khung hình luôn được giữ nguyên vẹn khi quay bằng MediaRecorder hay xuất video demo."
    )

    set_notes(
        s12,
        "Cả 2 thành viên (Phạm Minh Dương & Huỳnh Tuấn Anh)",
        "45 giây + Phiên Hỏi đáp Q&A",
        qa_defense_notes,
        "Cả hai cùng cúi chào cảm ơn hai Thầy và sẵn sàng lắng nghe câu hỏi phản biện.",
    )

    out_pptx = DELIVERABLES_DIR / "SmartTravel_AI_ERP_ThuyetTrinh_Nhom9.pptx"
    prs.save(str(out_pptx))
    print(f"[PPTX COMPLETE] Đã xuất 12 Slide thuyết trình chuẩn 16:9 tại: {out_pptx}")


if __name__ == "__main__":
    build_presentation()
