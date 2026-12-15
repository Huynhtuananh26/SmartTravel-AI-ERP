import json
import subprocess
import textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
from config_meta import (
    AUDIO_DIR,
    DELIVERABLES_DIR,
    PROJECT_META,
    SHOTS_DIR,
    TMP_DIR,
    get_ffmpeg_and_ffprobe,
    get_font_paths,
)


def load_fonts():
    reg_path, bold_path = get_font_paths()
    return {
        "h1": ImageFont.truetype(bold_path, 62),
        "h2": ImageFont.truetype(bold_path, 38),
        "poster_title": ImageFont.truetype(bold_path, 31),
        "h3": ImageFont.truetype(bold_path, 28),
        "body_b": ImageFont.truetype(bold_path, 24),
        "body": ImageFont.truetype(reg_path, 23),
        "small_b": ImageFont.truetype(bold_path, 19),
        "small": ImageFont.truetype(reg_path, 18),
        "sub": ImageFont.truetype(bold_path, 25),
    }


def make_darkened_bg(shot_path: Path, alpha_overlay=215) -> Image.Image:
    if shot_path.exists():
        bg = Image.open(shot_path).convert("RGB").resize((1920, 1080), Image.Resampling.LANCZOS)
        bg = bg.filter(ImageFilter.GaussianBlur(radius=6))
        bg = ImageEnhance.Brightness(bg).enhance(0.32)
    else:
        bg = Image.new("RGB", (1920, 1080), (15, 23, 42))

    overlay = Image.new("RGBA", (1920, 1080), (11, 20, 39, alpha_overlay))
    out = Image.alpha_composite(bg.convert("RGBA"), overlay)
    return out


def render_intro_card(out_png: Path, fonts: dict) -> None:
    img = make_darkened_bg(SHOTS_DIR / "shot_01_city_day.png", alpha_overlay=185)
    draw = ImageDraw.Draw(img)

    # Dải điểm nhấn Cam Đại học Đại Nam & Cyan AI trên cùng
    draw.rectangle([0, 0, 1920, 12], fill=(249, 115, 22, 255))
    draw.rounded_rectangle([120, 88, 1800, 935], radius=32, fill=(15, 23, 42, 218), outline=(56, 189, 248, 130), width=3)

    # Huy hiệu Trường & Lớp
    draw.rounded_rectangle([180, 135, 1055, 188], radius=14, fill=(249, 115, 22, 255))
    draw.text(
        (204, 147),
        f"{PROJECT_META['university']}  •  LỚP {PROJECT_META['class_name']}",
        font=fonts["small_b"],
        fill=(255, 255, 255, 255),
    )

    draw.text(
        (180, 218),
        f"BÀI TẬP LỚN HỌC PHẦN: {PROJECT_META['course'].upper()}",
        font=fonts["body_b"],
        fill=(56, 189, 248, 255),
    )

    # Tên hệ thống nổi bật
    draw.text((180, 275), "SMARTTRAVEL AI-ERP", font=fonts["h1"], fill=(255, 255, 255, 255))
    draw.text(
        (180, 358),
        "Hệ thống Quản trị & Vận hành Công ty Lữ hành Thông minh (5D Enterprise Digital Twin)",
        font=fonts["h3"],
        fill=(253, 224, 71, 255),
    )

    draw.line([180, 425, 1740, 425], fill=(71, 85, 105, 200), width=2)

    # Thẻ Thành viên Nhóm 9
    draw.text(
        (180, 455),
        f"ĐƠN VỊ THỰC HIỆN: {PROJECT_META['team_name'].upper()}   |   GVHD: {PROJECT_META['instructors']}",
        font=fonts["body_b"],
        fill=(226, 232, 240, 255),
    )

    # Card CEO Phạm Minh Dương
    draw.rounded_rectangle([180, 520, 930, 690], radius=20, fill=(30, 41, 59, 240), outline=(239, 68, 68, 220), width=2)
    draw.rounded_rectangle([206, 544, 415, 580], radius=8, fill=(220, 38, 38, 255))
    draw.text((220, 551), "GIÁM ĐỐC (CEO)", font=fonts["small_b"], fill=(255, 255, 255, 255))
    draw.text((206, 596), PROJECT_META["ceo_name"], font=fonts["h2"], fill=(255, 255, 255, 255))
    draw.text(
        (206, 646),
        f"Mã sinh viên: {PROJECT_META['ceo_id']}  •  Phê duyệt Bảng lương & Nội quy DN",
        font=fonts["small"],
        fill=(203, 213, 225, 255),
    )

    # Card COO Huỳnh Tuấn Anh
    draw.rounded_rectangle([990, 520, 1740, 690], radius=20, fill=(30, 41, 59, 240), outline=(99, 102, 241, 220), width=2)
    draw.rounded_rectangle([1016, 544, 1270, 580], radius=8, fill=(79, 70, 229, 255))
    draw.text((1030, 551), "PHÓ GIÁM ĐỐC (COO)", font=fonts["small_b"], fill=(255, 255, 255, 255))
    draw.text((1016, 596), PROJECT_META["coo_name"], font=fonts["h2"], fill=(255, 255, 255, 255))
    draw.text(
        (1016, 646),
        f"Mã sinh viên: {PROJECT_META['coo_id']}  •  Điều phối 5 Phòng AI, Voice & Discord",
        font=fonts["small"],
        fill=(203, 213, 225, 255),
    )

    # 5 Trụ cột công nghệ bên dưới
    pillars = [
        "1. Đô thị & Trụ sở 5D 60FPS",
        "2. Voice AI Tiếng Việt",
        "3. Bảng lương Duyệt 3 Cấp",
        "4. Hybrid Gemini AI",
        "5. Discord Webhook & Docker",
    ]
    px = 180
    for pil in pillars:
        w = 298
        draw.rounded_rectangle([px, 745, px + w, 808], radius=12, fill=(15, 118, 110, 170), outline=(45, 212, 191, 180), width=1)
        draw.text((px + 16, 765), pil, font=fonts["small_b"], fill=(240, 253, 250, 255))
        px += w + 15

    img.convert("RGB").save(out_png, quality=95)


def render_outro_card(out_png: Path, fonts: dict) -> None:
    img = make_darkened_bg(SHOTS_DIR / "shot_04_night_neon_5d.png", alpha_overlay=190)
    draw = ImageDraw.Draw(img)

    draw.rectangle([0, 0, 1920, 12], fill=(6, 182, 212, 255))
    draw.rounded_rectangle([120, 88, 1800, 930], radius=32, fill=(15, 23, 42, 225), outline=(249, 115, 22, 180), width=3)

    draw.text(
        (180, 138),
        "TỔNG KẾT 5 GIÁ TRỊ CỐT LÕI — SMARTTRAVEL AI-ERP (NHÓM 9 • CNTT 18-03)",
        font=fonts["h3"],
        fill=(249, 115, 22, 255),
    )
    draw.text(
        (180, 188),
        "Nền tảng Bản sao số Doanh nghiệp 5D Hội nhập Toàn diện",
        font=fonts["h2"],
        fill=(255, 255, 255, 255),
    )

    highlights = [
        ("Bản sao số Doanh nghiệp 5D (60 FPS Offline)", "Mô phỏng sống động Đô thị ven biển, Trụ sở kính 6 phân khu, chu kỳ 4D Ngày/Đêm & cột Hologram 5D KPI bằng Three.js thuần."),
        ("Điều hành Giọng nói Tiếng Việt & 5 AI Agents", " Chu trình quản trị 4 bước (Xuất việc -> Giao việc -> Kiểm soát -> Báo cáo) kết hợp Hybrid Gemini AI & Smart Fallback 100% không treo."),
        ("Quản trị Nhân sự, Nội quy & Duyệt Lương 3 Cấp", "Phân quyền chặt chẽ HR lập bảng -> COO Huỳnh Tuấn Anh thẩm định -> CEO Phạm Minh Dương phê duyệt giải ngân & xuất Payslip."),
        ("Liên thông Sổ cái Tài chính & Báo cáo Discord", "Tự động khấu trừ Quỹ tiền mặt, cập nhật biểu đồ Thu - Chi - Lợi nhuận ròng và đẩy thẻ Rich Embed về Discord (HTTP 204)."),
        ("Đóng gói Chuẩn Doanh nghiệp với Docker Desktop", "Cô lập an toàn cổng 5100 / 8100, SQLite WAL + asyncio.Lock chống khóa ghi, lưu trữ Volume bền vững & khởi chạy 1 chạm start.bat."),
    ]

    y = 268
    for idx, (title, desc) in enumerate(highlights, start=1):
        draw.rounded_rectangle([180, y, 1740, y + 98], radius=16, fill=(30, 41, 59, 235), outline=(56, 189, 248, 100), width=1)
        draw.rounded_rectangle([198, y + 20, 252, y + 74], radius=12, fill=(249, 115, 22, 255))
        draw.text((217, y + 31), f"{idx}", font=fonts["h3"], fill=(255, 255, 255, 255))
        draw.text((274, y + 16), title, font=fonts["body_b"], fill=(253, 224, 71, 255))
        draw.text((274, y + 52), desc, font=fonts["small"], fill=(226, 232, 240, 255))
        y += 110

    draw.text(
        (430, 845),
        f"XIN CHÂN THÀNH CẢM ƠN {PROJECT_META['instructors'].upper()}!",
        font=fonts["body_b"],
        fill=(56, 189, 248, 255),
    )

    img.convert("RGB").save(out_png, quality=95)


def render_subtitle_overlay(text: str, out_png: Path, font_sub) -> None:
    """Tạo lớp phủ RGBA 1920x1080 hiển thị phụ đề tiếng Việt sắc nét ở cạnh dưới (hỗ trợ tối đa 3 dòng không cắt chữ)."""
    canvas = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)

    wrapped = textwrap.wrap(text, width=86)
    lines = wrapped[:3]

    box_h = 58 if len(lines) == 1 else (94 if len(lines) == 2 else 128)
    box_y1 = 1056 - box_h
    box_y2 = 1056
    box_x1 = 175
    box_x2 = 1745

    draw.rounded_rectangle(
        [box_x1, box_y1, box_x2, box_y2],
        radius=16,
        fill=(10, 16, 30, 222),
        outline=(56, 189, 248, 145),
        width=2,
    )
    draw.rounded_rectangle([box_x1 + 10, box_y1 + 12, box_x1 + 18, box_y2 - 12], radius=4, fill=(249, 115, 22, 255))

    for idx, ln in enumerate(lines):
        bbox = draw.textbbox((0, 0), ln, font=font_sub)
        tw = bbox[2] - bbox[0]
        tx = (1920 - tw) // 2 + 6
        ty = box_y1 + (13 if len(lines) == 1 else 11 + idx * 35)
        draw.text((tx + 2, ty + 2), ln, font=font_sub, fill=(0, 0, 0, 220))
        draw.text((tx, ty), ln, font=font_sub, fill=(255, 255, 255, 255))

    canvas.save(out_png)


def build_showcase_poster(fonts: dict) -> Path:
    """Ghép ảnh báo cáo Full HD 1920x1080 kết hợp Ban ngày Toàn cảnh 5D + Đêm Neon 5D KPI & Pháo hoa."""
    poster = Image.new("RGB", (1920, 1080), (11, 19, 36))
    draw = ImageDraw.Draw(poster)

    # Header thương hiệu DNU & Nhóm 9
    draw.rectangle([0, 0, 1920, 138], fill=(15, 23, 42))
    draw.rectangle([0, 0, 1920, 8], fill=(249, 115, 22))
    draw.rounded_rectangle([42, 20, 582, 56], radius=8, fill=(249, 115, 22))
    draw.text((58, 26), "ĐẠI HỌC ĐẠI NAM (DNU)  •  LỚP CNTT 18-03  •  NHÓM 9", font=fonts["small_b"], fill=(255, 255, 255))
    draw.text(
        (42, 72),
        "SMARTTRAVEL AI-ERP — BẢN SAO SỐ DOANH NGHIỆP LỮ HÀNH 5D",
        font=fonts["poster_title"],
        fill=(255, 255, 255),
    )

    draw.rounded_rectangle([1235, 24, 1878, 118], radius=14, fill=(30, 41, 59), outline=(56, 189, 248), width=2)
    draw.text((1256, 36), f"CEO: {PROJECT_META['ceo_name']} ({PROJECT_META['ceo_id']})", font=fonts["small_b"], fill=(253, 224, 71))
    draw.text((1256, 72), f"COO: {PROJECT_META['coo_name']} ({PROJECT_META['coo_id']})", font=fonts["small_b"], fill=(125, 211, 252))

    def fit_crop(img_path: Path, target_w: int, target_h: int) -> Image.Image:
        src = Image.open(img_path).convert("RGB")
        sw, sh = src.size
        scale = max(target_w / sw, target_h / sh)
        nw, nh = int(sw * scale), int(sh * scale)
        resized = src.resize((nw, nh), Image.Resampling.LANCZOS)
        left = (nw - target_w) // 2
        top = (nh - target_h) // 2
        return resized.crop((left, top, left + target_w, top + target_h))

    panel_w, panel_h = 904, 760
    day_shot = SHOTS_DIR / "shot_01_city_day.png"
    night_shot = SHOTS_DIR / "shot_04_night_neon_5d.png"

    # Khung Trái: Ban ngày Toàn cảnh Đô thị & Trụ sở 5D
    left_img = fit_crop(day_shot, panel_w, panel_h)
    draw.rounded_rectangle([38, 158, 38 + panel_w + 8, 158 + panel_h + 8], radius=18, fill=(56, 189, 248))
    poster.paste(left_img, (42, 162))
    draw.rounded_rectangle([58, 178, 635, 222], radius=10, fill=(15, 23, 42))
    draw.text((74, 188), "[01] GÓC 1: ĐÔ THỊ DU LỊCH VEN BIỂN & TRỤ SỞ 5D (BAN NGÀY)", font=fonts["small_b"], fill=(253, 224, 71))

    # Khung Phải: Đêm Neon + 5D KPI Hologram & Báo cáo Discord
    right_img = fit_crop(night_shot, panel_w, panel_h)
    draw.rounded_rectangle([970, 158, 970 + panel_w + 8, 158 + panel_h + 8], radius=18, fill=(249, 115, 22))
    poster.paste(right_img, (974, 162))
    draw.rounded_rectangle([990, 178, 1655, 222], radius=10, fill=(15, 23, 42))
    draw.text((1006, 188), "[02] GÓC 2: ĐÊM NEON 4D • CỘT HOLOGRAM KPI 5D & DISCORD LIVE", font=fonts["small_b"], fill=(125, 211, 252))

    # Thanh Footer tóm tắt kiến trúc
    draw.rounded_rectangle([42, 952, 1878, 1052], radius=16, fill=(30, 41, 59), outline=(71, 85, 105), width=2)
    footer_text = (
        "KIẾN TRÚC HỘI NHẬP ERP:  5 Phòng ban AI Thời gian thực   •   Ra lệnh Giọng nói Tiếng Việt   •   "
        "Duyệt Lương Phân cấp 3 Bước   •   Báo cáo Discord Rich Embeds   •   Docker cổng 5100 / 8100"
    )
    draw.text((72, 988), footer_text, font=fonts["small_b"], fill=(241, 245, 249))

    out_poster = DELIVERABLES_DIR / "Anh_Bao_Cao_Nhom9.png"
    poster.save(out_poster, quality=96)
    print(f"[POSTER OK] Đã xuất Ảnh Báo Cáo Full HD: {out_poster}")
    return out_poster


def encode_scene_segment(
    ffmpeg_bin: str,
    scene_meta: dict,
    video_input_args: list[str],
    out_seg_mp4: Path,
    font_sub,
) -> None:
    sid = scene_meta["id"]
    dur = float(scene_meta["duration"])
    wav_path = scene_meta["audio_wav"]
    subtitles = scene_meta["subtitles"]

    # Sinh ảnh phụ đề PNG trong suốt cho từng câu thoại trong cảnh
    overlay_inputs = []
    filter_chains = [
        f"[0:v]scale=1920:1080:force_original_aspect_ratio=decrease,"
        f"pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=30,format=rgba[v0]"
    ]

    prev_tag = "v0"
    for idx, sub in enumerate(subtitles):
        sub_png = TMP_DIR / f"sub_{sid}_{idx}.png"
        render_subtitle_overlay(sub["text"], sub_png, font_sub)
        overlay_inputs.extend(["-i", str(sub_png)])
        in_idx = idx + 2  # 0: video, 1: audio wav, 2..N: subtitle pngs
        next_tag = f"v{idx + 1}"
        st = sub["start"]
        ed = sub["end"]
        filter_chains.append(
            f"[{prev_tag}][{in_idx}:v]overlay=0:0:enable='between(t,{st},{ed})'[{next_tag}]"
        )
        prev_tag = next_tag

    fade_out_st = max(0.2, round(dur - 0.35, 2))
    filter_chains.append(
        f"[{prev_tag}]fade=t=in:st=0:d=0.3,fade=t=out:st={fade_out_st}:d=0.35,format=yuv420p[vout]"
    )

    cmd = [
        ffmpeg_bin,
        "-y",
        *video_input_args,
        "-i",
        str(wav_path),
        *overlay_inputs,
        "-filter_complex",
        ";".join(filter_chains),
        "-map",
        "[vout]",
        "-map",
        "1:a",
        "-t",
        str(dur),
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "20",
        "-pix_fmt",
        "yuv420p",
        "-r",
        "30",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-ar",
        "44100",
        "-ac",
        "2",
        str(out_seg_mp4),
    ]
    subprocess.run(cmd, check=True, capture_output=True)
    print(f"[SEGMENT ENCODED] {sid} -> {out_seg_mp4.name} ({dur:.2f}s)")


def compose_final_deliverables():
    ffmpeg_bin, _ = get_ffmpeg_and_ffprobe()
    assert ffmpeg_bin, "Không tìm thấy ffmpeg!"
    fonts = load_fonts()

    # 1. Xuất Ảnh ghép Báo cáo Full HD
    build_showcase_poster(fonts)

    # 2. Render Intro & Outro 1080p plates
    intro_png = TMP_DIR / "plate_intro_1080p.png"
    outro_png = TMP_DIR / "plate_outro_1080p.png"
    render_intro_card(intro_png, fonts)
    render_outro_card(outro_png, fonts)

    manifest = json.loads((AUDIO_DIR / "manifest.json").read_text(encoding="utf-8"))
    timings_info = json.loads((TMP_DIR / "scene_timings.json").read_text(encoding="utf-8"))
    raw_webm = timings_info["raw_video"]
    live_timings = timings_info["scenes"]

    segment_files = []
    for s_meta in manifest["scenes"]:
        sid = s_meta["id"]
        dur = float(s_meta["duration"])
        seg_mp4 = TMP_DIR / f"seg_{sid}.mp4"

        if sid == "scene_01_intro":
            vid_args = ["-loop", "1", "-t", str(dur), "-i", str(intro_png)]
        elif sid == "scene_07_outro":
            vid_args = ["-loop", "1", "-t", str(dur), "-i", str(outro_png)]
        else:
            st_offset = live_timings[sid]["start"]
            vid_args = ["-ss", str(st_offset), "-t", str(dur), "-i", str(raw_webm)]

        encode_scene_segment(ffmpeg_bin, s_meta, vid_args, seg_mp4, fonts["sub"])
        segment_files.append(seg_mp4)

    # 3. Ghép 7 phân cảnh thành file MP4 hoàn chỉnh chuẩn Google Drive (+faststart, H.264 yuv420p, AAC 192k)
    concat_inputs = []
    concat_pairs = []
    for idx, seg in enumerate(segment_files):
        concat_inputs.extend(["-i", str(seg)])
        concat_pairs.append(f"[{idx}:v][{idx}:a]")

    concat_filter = f"{''.join(concat_pairs)}concat=n={len(segment_files)}:v=1:a=1[outv][outa]"
    final_mp4 = DELIVERABLES_DIR / "SmartTravel_AI_ERP_Demo_Nhom9.mp4"

    final_cmd = [
        ffmpeg_bin,
        "-y",
        *concat_inputs,
        "-filter_complex",
        concat_filter,
        "-map",
        "[outv]",
        "-map",
        "[outa]",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "20",
        "-pix_fmt",
        "yuv420p",
        "-r",
        "30",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-movflags",
        "+faststart",
        str(final_mp4),
    ]
    subprocess.run(final_cmd, check=True, capture_output=True)
    size_mb = final_mp4.stat().st_size / (1024 * 1024)
    print(f"[VIDEO COMPLETE] {final_mp4} ({size_mb:.2f} MB)")


if __name__ == "__main__":
    compose_final_deliverables()
