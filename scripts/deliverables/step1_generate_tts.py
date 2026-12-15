import asyncio
import json
import subprocess
from pathlib import Path
from config_meta import AUDIO_DIR, get_ffmpeg_and_ffprobe

SCENES_SCRIPT = [
    {
        "id": "scene_01_intro",
        "voice": "vi-VN-HoaiMyNeural",
        "segments": [
            "Xin kính chào Thầy Lê Trung Hiếu và Thầy Nguyễn Thế Huy Hoàng.",
            "Nhóm 9 lớp Công nghệ thông tin 18-03, Trường Đại học Đại Nam, gồm Giám đốc Phạm Minh Dương và Phó Giám đốc Huỳnh Tuấn Anh,",
            "xin trân trọng giới thiệu sản phẩm: Hệ thống SmartTravel AI-ERP — Bản sao số Doanh nghiệp Lữ hành Thông minh 5 chiều.",
        ],
    },
    {
        "id": "scene_02_city_5d",
        "voice": "vi-VN-HoaiMyNeural",
        "segments": [
            "Khác với các giao diện quản trị truyền thống khô khan, SmartTravel AI-ERP kiến tạo một thành phố du lịch ven biển 5 chiều sống động ở tốc độ 60 khung hình trên giây.",
            "Trước cổng chào trụ sở là đại lộ với xe buýt du lịch 45 chỗ đón đoàn, vịnh bến du thuyền, máy bay thương mại trên bầu trời và du khách dạo quanh sảnh.",
        ],
    },
    {
        "id": "scene_03_agents_working",
        "voice": "vi-VN-HoaiMyNeural",
        "segments": [
            "Khi bật chế độ mở mái kính tại Trụ sở SmartTravel, toàn bộ 6 phân khu nội thất hiện ra chi tiết từ phòng VIP Ban Giám đốc đến 5 phòng ban AI chuyên trách.",
            "Ngay khi Phó Giám đốc Huỳnh Tuấn Anh phát lệnh Tất cả làm việc, các tia năng lượng bay trực tiếp từ phòng điều hành tới 5 phòng ban theo chu trình 4 bước: Xuất việc, Giao việc, Kiểm soát và Báo cáo.",
            "Khi click vào Phòng Kinh doanh, camera bay mượt sát vào phòng, mở ngay lịch trình chi tiết và bảng chiết tính báo giá Tour Đà Nẵng 3 ngày 2 đêm.",
        ],
    },
    {
        "id": "scene_04_night_neon",
        "voice": "vi-VN-HoaiMyNeural",
        "segments": [
            "Chuyển sang chiều không gian thứ tư Đêm Neon, hơn 500 ô cửa sổ cao ốc, hệ thống đèn đường đại lộ và đèn pha xe buýt đồng loạt thắp sáng rực rỡ.",
            "Kết hợp lớp dữ liệu 5 chiều, 5 cột biểu đồ Hologram KPI phát sáng vươn cao ngay trên nóc từng phòng ban, phản ánh trực tiếp hiệu suất thực tế từ cơ sở dữ liệu.",
        ],
    },
    {
        "id": "scene_05_hr_payroll",
        "voice": "vi-VN-HoaiMyNeural",
        "segments": [
            "Bám sát học phần Hội nhập và Quản trị Phần mềm Doanh nghiệp, hệ thống số hóa trọn vẹn Văn hóa doanh nghiệp, Nội quy lao động và bảng chấm công 26 ngày chuẩn.",
            "Tại phân hệ Bảng lương thực lĩnh, quy trình kiểm soát phân quyền 3 cấp vận hành chặt chẽ: Nhân sự lập bảng, Phó Giám đốc Huỳnh Tuấn Anh kiểm tra trình duyệt,",
            "và chuyển quyền sang Giám đốc Phạm Minh Dương ký Phê duyệt chi trả, đồng thời phát hành ngay Phiếu lương điện tử chuẩn doanh nghiệp.",
        ],
    },
    {
        "id": "scene_06_fireworks_finance_discord",
        "voice": "vi-VN-HoaiMyNeural",
        "segments": [
            "Ngay khoảnh khắc giải ngân bảng lương, hiệu ứng 5 chiều kích hoạt mưa đồng xu vàng bay từ phòng Giám đốc tới 5 phòng ban cùng pháo hoa rực sáng trên nóc trụ sở.",
            "Số liệu lập tức khấu trừ vào Quỹ tiền mặt, tự động sinh phiếu chi trên Sổ cái Kế toán và cập nhật biểu đồ Thu — Chi — Lợi nhuận ròng theo thời gian thực.",
            "Đồng thời, hệ thống tự động đẩy thẻ báo cáo Rich Embed phân màu về kênh Discord điều hành với xác nhận kết nối thành công.",
        ],
    },
    {
        "id": "scene_07_outro",
        "voice": "vi-VN-HoaiMyNeural",
        "segments": [
            "Với kiến trúc Hybrid AI không gián đoạn, cơ sở dữ liệu SQLite chống khóa ghi bền vững và đóng gói Docker một chạm, SmartTravel AI-ERP đã sẵn sàng vận hành thực tiễn.",
            "Nhóm 9 xin chân thành cảm ơn hai Thầy đã lắng nghe và theo dõi!",
        ],
    },
]


def get_raw_mp3_duration(path: Path, ffmpeg_bin: str) -> float:
    try:
        from mutagen.mp3 import MP3

        audio = MP3(str(path))
        if audio.info and audio.info.length > 0:
            return float(audio.info.length)
    except Exception:
        pass

    proc = subprocess.run(
        [ffmpeg_bin, "-i", str(path)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="ignore",
    )
    import re

    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", proc.stderr)
    if m:
        return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
    return 5.0


TEMPO_FACTOR = 1.13  # Tăng tốc nhẹ 13% giúp giọng đọc năng động, tự nhiên và khớp chuẩn 2p50s


async def synthesize_segment(text: str, voice: str, out_mp3: Path) -> None:
    clean_text = text.replace("—", ",").replace("•", ",")
    from gtts import gTTS

    tts = gTTS(text=clean_text, lang="vi", slow=False)
    tts.save(str(out_mp3))


async def build_all_voiceovers():
    ffmpeg_bin, _ = get_ffmpeg_and_ffprobe()
    assert ffmpeg_bin, "Không tìm thấy ffmpeg binary!"

    manifest = {"scenes": [], "total_duration_sec": 0.0}
    total_sec = 0.0

    for scene in SCENES_SCRIPT:
        sid = scene["id"]
        voice = scene["voice"]
        seg_files = []
        subtitles = []
        cursor = 0.25  # Khoảng nghỉ ngắn đầu cảnh 0.25s

        for idx, seg_text in enumerate(scene["segments"]):
            seg_mp3 = AUDIO_DIR / f"{sid}_part{idx}.mp3"
            await synthesize_segment(seg_text, voice, seg_mp3)
            raw_dur = get_raw_mp3_duration(seg_mp3, ffmpeg_bin)
            dur = raw_dur / TEMPO_FACTOR
            seg_files.append((seg_mp3, dur))
            subtitles.append(
                {
                    "start": round(cursor, 2),
                    "end": round(cursor + dur, 2),
                    "text": seg_text,
                }
            )
            cursor += dur + 0.22  # Nghỉ tự nhiên 0.22s giữa các câu

        scene_duration = round(cursor + 0.45, 2)
        scene_wav = AUDIO_DIR / f"{sid}.wav"

        # Ghép các câu của phân cảnh thành 1 file WAV 44.1kHz stereo chuẩn xác theo đúng mốc thời gian cursor
        inputs = []
        filter_parts = []
        delay_cursor_ms = 250
        for idx, (mp3_path, dur) in enumerate(seg_files):
            inputs.extend(["-i", str(mp3_path)])
            filter_parts.append(
                f"[{idx}:a]atempo={TEMPO_FACTOR},aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,"
                f"adelay={delay_cursor_ms}|{delay_cursor_ms}[a{idx}]"
            )
            delay_cursor_ms += int(round((dur + 0.22) * 1000))

        mix_inputs = "".join(f"[a{i}]" for i in range(len(seg_files)))
        # Tạo nền im lặng đủ độ dài scene_duration để không bị hụt đuôi âm thanh
        inputs.extend(["-f", "lavfi", "-t", str(scene_duration), "-i", "anullsrc=r=44100:cl=stereo"])
        null_idx = len(seg_files)
        filter_complex = (
            ";".join(filter_parts)
            + f";{mix_inputs}[{null_idx}:a]amix=inputs={len(seg_files) + 1}:duration=longest:dropout_transition=0,volume={len(seg_files) + 0.6}[aout]"
        )

        cmd = [
            ffmpeg_bin,
            "-y",
            *inputs,
            "-filter_complex",
            filter_complex,
            "-map",
            "[aout]",
            "-t",
            str(scene_duration),
            "-ar",
            "44100",
            "-ac",
            "2",
            str(scene_wav),
        ]
        subprocess.run(cmd, check=True, capture_output=True)

        print(f"[TTS OK] {sid}: {scene_duration:.2f}s ({len(subtitles)} phụ đề)")
        manifest["scenes"].append(
            {
                "id": sid,
                "audio_wav": str(scene_wav),
                "duration": scene_duration,
                "subtitles": subtitles,
            }
        )
        total_sec += scene_duration

    manifest["total_duration_sec"] = round(total_sec, 2)
    manifest_path = AUDIO_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[MANIFEST SAVED] Tổng thời lượng dự kiến: {total_sec:.2f} giây ({total_sec/60:.2f} phút)")


if __name__ == "__main__":
    asyncio.run(build_all_voiceovers())
