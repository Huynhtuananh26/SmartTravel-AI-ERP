import os
import shutil
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[2]
SCRIPT_DIR = Path(__file__).resolve().parent
DELIVERABLES_DIR = ROOT_DIR / "deliverables"
SHOTS_DIR = SCRIPT_DIR / "shots"
AUDIO_DIR = SCRIPT_DIR / "audio"
TMP_DIR = SCRIPT_DIR / "tmp"

for d in (DELIVERABLES_DIR, SHOTS_DIR, AUDIO_DIR, TMP_DIR):
    d.mkdir(parents=True, exist_ok=True)

PROJECT_META = {
    "university": "TRƯỜNG ĐẠI HỌC ĐẠI NAM (DNU) — KHOA CÔNG NGHỆ THÔNG TIN",
    "class_name": "CNTT 18-03",
    "course": "Hội nhập và Quản trị Phần mềm Doanh nghiệp",
    "instructors": "Thầy Lê Trung Hiếu • Thầy Nguyễn Thế Huy Hoàng",
    "team_name": "Nhóm 9",
    "ceo_name": "Phạm Minh Dương",
    "ceo_id": "1871020182",
    "ceo_role": "Giám đốc (CEO)",
    "coo_name": "Huỳnh Tuấn Anh",
    "coo_id": "1871020057",
    "coo_role": "Phó Giám đốc (COO)",
    "title_vi": "Hệ thống AI-ERP Quản trị & Vận hành Công ty Lữ hành Thông minh",
    "subtitle_vi": "SmartTravel AI-ERP — 5D Enterprise Digital Twin",
}


def get_font_paths():
    """Trả về đường dẫn font TrueType trên Windows hỗ trợ đầy đủ tiếng Việt UTF-8."""
    win_fonts = Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts"
    regular_candidates = [
        win_fonts / "segoeui.ttf",
        win_fonts / "arial.ttf",
        win_fonts / "tahoma.ttf",
    ]
    bold_candidates = [
        win_fonts / "segoeuib.ttf",
        win_fonts / "arialbd.ttf",
        win_fonts / "tahomabd.ttf",
    ]
    reg = next((str(p) for p in regular_candidates if p.exists()), "")
    bold = next((str(p) for p in bold_candidates if p.exists()), reg)
    return reg, bold


def get_ffmpeg_and_ffprobe():
    """Tự động tìm hoặc kích hoạt ffmpeg & ffprobe từ static_ffmpeg / imageio_ffmpeg / PATH."""
    try:
        import static_ffmpeg

        static_ffmpeg.add_paths()
    except Exception:
        pass

    ffmpeg_bin = shutil.which("ffmpeg")
    ffprobe_bin = shutil.which("ffprobe")

    if not ffmpeg_bin:
        try:
            import imageio_ffmpeg

            ffmpeg_bin = imageio_ffmpeg.get_ffmpeg_exe()
        except Exception:
            pass

    return ffmpeg_bin, ffprobe_bin
