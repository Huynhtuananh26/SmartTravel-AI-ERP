import json
import subprocess
import urllib.request
from PIL import Image, ImageStat
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
from config_meta import DELIVERABLES_DIR, TMP_DIR, get_ffmpeg_and_ffprobe


def verify_all_deliverables():
    ffmpeg_bin, ffprobe_bin = get_ffmpeg_and_ffprobe()
    assert ffmpeg_bin and ffprobe_bin, "Thiếu ffmpeg hoặc ffprobe!"

    mp4_path = DELIVERABLES_DIR / "SmartTravel_AI_ERP_Demo_Nhom9.mp4"
    pptx_path = DELIVERABLES_DIR / "SmartTravel_AI_ERP_ThuyetTrinh_Nhom9.pptx"
    png_path = DELIVERABLES_DIR / "Anh_Bao_Cao_Nhom9.png"

    # 1. Kiểm tra Video MP4 bằng ffprobe
    assert mp4_path.exists(), f"Không tìm thấy {mp4_path}"
    probe_cmd = [
        ffprobe_bin,
        "-v",
        "error",
        "-show_entries",
        "format=duration,size:stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,sample_rate",
        "-of",
        "json",
        str(mp4_path),
    ]
    probe_res = subprocess.run(probe_cmd, check=True, capture_output=True, text=True, encoding="utf-8")
    info = json.loads(probe_res.stdout)

    streams = info.get("streams", [])
    v_stream = next((s for s in streams if s.get("codec_type") == "video"), None)
    a_stream = next((s for s in streams if s.get("codec_type") == "audio"), None)
    duration = float(info["format"]["duration"])
    size_mb = int(info["format"]["size"]) / (1024 * 1024)

    assert v_stream is not None, "Thiếu Video stream!"
    assert a_stream is not None, "Thiếu Audio stream!"
    assert v_stream["codec_name"] == "h264", f"Sai video codec: {v_stream['codec_name']}"
    assert int(v_stream["width"]) == 1920 and int(v_stream["height"]) == 1080, "Sai độ phân giải Full HD!"
    assert v_stream.get("pix_fmt") == "yuv420p", f"Sai pix_fmt: {v_stream.get('pix_fmt')}"
    assert a_stream["codec_name"] == "aac", f"Sai audio codec: {a_stream['codec_name']}"
    assert duration > 120.0, f"Thời lượng video quá ngắn: {duration}s"

    print(
        f"[PASS 1 - MP4 FFPROBE] {mp4_path.name}: {size_mb:.2f} MB | {duration:.1f}s | "
        f"Video: {v_stream['codec_name']} {v_stream['width']}x{v_stream['height']} ({v_stream['pix_fmt']}) | "
        f"Audio: {a_stream['codec_name']}"
    )

    # 2. Trích xuất 3 khung hình từ MP4 & kiểm tra độ sáng không đen hình WebGL
    sample_timestamps = [
        ("verify_frame_day3d.png", 26.0),
        ("verify_frame_night5d.png", min(duration - 35, 82.0)),
        ("verify_frame_payroll_fin.png", min(duration - 18, 128.0)),
    ]
    for fname, ts in sample_timestamps:
        fpath = TMP_DIR / fname
        subprocess.run(
            [ffmpeg_bin, "-y", "-ss", str(ts), "-i", str(mp4_path), "-frames:v", "1", str(fpath)],
            check=True,
            capture_output=True,
        )
        im = Image.open(fpath).convert("RGB")
        st = ImageStat.Stat(im)
        mean_l = sum(st.mean) / 3.0
        std_l = sum(st.stddev) / 3.0
        assert mean_l > 16.0 and std_l > 18.0, f"Khung hình {fname} có dấu hiệu tối/đen bất thường!"
        print(f"[PASS 2 - FRAME CHECK] {fname} (@{ts:.1f}s): Độ sáng={mean_l:.1f}, Tương phản={std_l:.1f}")

    # Kiểm tra Ảnh Báo Cáo Full HD
    assert png_path.exists(), f"Không tìm thấy {png_path}"
    poster_im = Image.open(png_path)
    assert poster_im.size == (1920, 1080), f"Kích thước Ảnh Báo Cáo sai: {poster_im.size}"
    print(f"[PASS 3 - POSTER PNG] {png_path.name}: {poster_im.size[0]}x{poster_im.size[1]} ({png_path.stat().st_size / 1024:.0f} KB)")

    # 3. Kiểm tra Slide PowerPoint 12 trang & Speaker Notes
    assert pptx_path.exists(), f"Không tìm thấy {pptx_path}"
    prs = Presentation(str(pptx_path))
    assert len(prs.slides) == 12, f"Số lượng slide phải là 12, hiện có: {len(prs.slides)}"

    pic_count = 0
    for idx, sl in enumerate(prs.slides, start=1):
        notes_txt = sl.notes_slide.notes_text_frame.text.strip()
        assert len(notes_txt) > 120, f"Slide {idx} thiếu Speaker Notes chi tiết!"
        assert "[NGƯỜI TRÌNH BÀY:" in notes_txt, f"Slide {idx} thiếu phân vai người trình bày!"
        for shp in sl.shapes:
            if shp.shape_type == MSO_SHAPE_TYPE.PICTURE:
                assert len(shp.image.blob) > 5000, f"Ảnh nhúng tại Slide {idx} bị lỗi!"
                pic_count += 1

    slide12_notes = prs.slides[11].notes_slide.notes_text_frame.text
    assert "CÂU 5:" in slide12_notes, "Slide 12 thiếu đủ 5 câu hỏi phản biện trong Speaker Notes!"
    print(f"[PASS 4 - PPTX CHECK] {pptx_path.name}: Đủ 12/12 Slide, {pic_count} ảnh nhúng hợp lệ, 12/12 Speaker Notes + 5 Q&A!")

    # 4. Reset lại dữ liệu mẫu sạch sẽ trên hệ thống đang chạy
    req = urllib.request.Request(
        "http://localhost:8100/api/v1/demo/reset",
        data=b"{}",
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        rs_data = json.loads(resp.read().decode("utf-8"))
    print("[PASS 5 - DEMO RESET] Đã khôi phục trạng thái hệ thống sạch đẹp:", rs_data.get("message"))


if __name__ == "__main__":
    verify_all_deliverables()
