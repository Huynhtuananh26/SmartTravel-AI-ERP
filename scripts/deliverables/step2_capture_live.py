import json
import shutil
import time
import urllib.request
from pathlib import Path
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright
from config_meta import AUDIO_DIR, SHOTS_DIR, TMP_DIR

FRONTEND_URL = "http://localhost:5100"
BACKEND_URL = "http://localhost:8100"


def api_post(path: str, payload: dict = None) -> dict:
    data = json.dumps(payload or {}).encode("utf-8")
    req = urllib.request.Request(
        f"{BACKEND_URL}{path}",
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def verify_webgl_not_black(img_path: Path) -> tuple[bool, float, float]:
    """Kiểm tra vùng Canvas 3D có hiển thị sáng đẹp, KHÔNG bị đen hình WebGL."""
    im = Image.open(img_path).convert("RGB")
    # Vùng trung tâm khung 3D (x: 80..1150, y: 260..760)
    crop = im.crop((80, 260, 1150, 760))
    stat = ImageStat.Stat(crop)
    mean_lum = sum(stat.mean) / 3.0
    std_lum = sum(stat.stddev) / 3.0
    is_valid = mean_lum > 22.0 and std_lum > 14.0
    return is_valid, mean_lum, std_lum


def launch_verified_browser(pw):
    """
    Thử khởi chạy Chrome với WebGL GPU tăng tốc phần cứng (ANGLE D3D11 / SwiftShader)
    và tự động kiểm chứng ảnh chụp thử không bị màn hình đen trước khi quay thật.
    """
    configs = [
        {
            "label": "Chrome Headless + ANGLE D3D11 GPU",
            "channel": "chrome",
            "headless": True,
            "args": [
                "--window-size=1920,1080",
                "--enable-webgl",
                "--enable-webgl2",
                "--use-gl=angle",
                "--use-angle=d3d11",
                "--ignore-gpu-blocklist",
                "--enable-gpu-rasterization",
                "--hide-scrollbars",
            ],
        },
        {
            "label": "Chrome SwiftShader WebGL Fallback",
            "channel": "chrome",
            "headless": True,
            "args": [
                "--window-size=1920,1080",
                "--enable-webgl",
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader",
                "--ignore-gpu-blocklist",
                "--hide-scrollbars",
            ],
        },
        {
            "label": "Edge Headed GPU Mode",
            "channel": "msedge",
            "headless": False,
            "args": [
                "--window-size=1920,1080",
                "--enable-webgl",
                "--ignore-gpu-blocklist",
                "--hide-scrollbars",
            ],
        },
    ]

    for cfg in configs:
        print(f"[PREFLIGHT] Đang kiểm tra WebGL với cấu hình: {cfg['label']}...")
        try:
            browser = pw.chromium.launch(
                channel=cfg["channel"],
                headless=cfg["headless"],
                args=cfg["args"],
            )
            ctx = browser.new_context(
                viewport={"width": 1920, "height": 1080},
                device_scale_factor=1,
            )
            page = ctx.new_page()
            page.add_init_script("window.localStorage.setItem('smarttravel_sound5d', 'false');")
            page.goto(FRONTEND_URL, wait_until="networkidle", timeout=30000)
            page.wait_for_timeout(2800)

            test_shot = TMP_DIR / "preflight_webgl_check.png"
            page.screenshot(path=str(test_shot))
            ctx.close()

            ok, mean_l, std_l = verify_webgl_not_black(test_shot)
            print(f"   -> Độ sáng trung bình Canvas: {mean_l:.1f}, Độ tương phản: {std_l:.1f} => {'ĐẠT' if ok else 'ĐEN HÌNH'}")
            if ok:
                return browser, cfg
            browser.close()
        except Exception as exc:
            print(f"   -> Cấu hình {cfg['label']} gặp lỗi: {exc}")

    raise RuntimeError("Không thể khởi tạo WebGL không đen hình trên trình duyệt!")


def wait_until_elapsed(page, start_ts: float, target_sec: float):
    while True:
        rem = target_sec - (time.monotonic() - start_ts)
        if rem <= 0:
            break
        step_ms = min(200, max(20, int(rem * 1000)))
        page.wait_for_timeout(step_ms)


def run_capture_pipeline():
    manifest_path = AUDIO_DIR / "manifest.json"
    assert manifest_path.exists(), "Chưa có audio/manifest.json! Hãy chạy step1_generate_tts.py trước."
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    dur_map = {s["id"]: float(s["duration"]) for s in manifest["scenes"]}

    # Reset dữ liệu mẫu sạch đẹp trước khi bắt đầu quay
    reset_res = api_post("/api/v1/demo/reset")
    print("[RESET DEMO OK]", reset_res.get("message"), "Quỹ:", reset_res.get("cash_balance"))

    raw_vid_dir = TMP_DIR / "raw_video"
    if raw_vid_dir.exists():
        shutil.rmtree(raw_vid_dir)
    raw_vid_dir.mkdir(parents=True, exist_ok=True)

    scene_timings = {}

    with sync_playwright() as pw:
        browser, chosen_cfg = launch_verified_browser(pw)
        print(f"[RECORDING] Bắt đầu quay Full HD 1920x1080 bằng: {chosen_cfg['label']}")

        context = browser.new_context(
            viewport={"width": 1920, "height": 1080},
            device_scale_factor=1,
            record_video_dir=str(raw_vid_dir),
            record_video_size={"width": 1920, "height": 1080},
        )
        video_t0 = time.monotonic()
        page = context.new_page()
        page.add_init_script("window.localStorage.setItem('smarttravel_sound5d', 'false');")

        page.goto(FRONTEND_URL, wait_until="networkidle", timeout=30000)
        page.wait_for_timeout(2000)

        # ======================================================================
        # CẢNH 2: Toàn cảnh Thành phố Du lịch 5D Ban ngày + Cinema Mode + Tour Điện ảnh
        # ======================================================================
        s2_start = time.monotonic()
        s2_offset = s2_start - video_t0
        s2_dur = dur_map["scene_02_city_5d"]
        print(f"[SCENE 2] Toàn cảnh Thành phố 5D ({s2_dur:.1f}s)...")

        page.locator('button:has-text("Cinema")').first.click()
        page.wait_for_timeout(700)
        page.locator('button:has-text("Toàn cảnh Đô thị")').first.click()
        page.wait_for_timeout(3200)
        page.screenshot(path=str(SHOTS_DIR / "shot_01_city_day.png"))
        print("   -> Đã chụp shot_01_city_day.png")

        page.locator('button:has-text("Tour Điện ảnh")').first.click()
        wait_until_elapsed(page, s2_start, max(4.0, s2_dur - 4.0))
        page.locator('button:has-text("Vịnh Du thuyền")').first.click()
        wait_until_elapsed(page, s2_start, s2_dur)
        scene_timings["scene_02_city_5d"] = {"start": round(s2_offset, 2), "duration": s2_dur}

        # ======================================================================
        # CẢNH 3: Trụ sở HQ Mở mái, Giao việc đồng loạt 5 AI Agents & Zoom Phòng Kinh doanh
        # ======================================================================
        s3_start = time.monotonic()
        s3_offset = s3_start - video_t0
        s3_dur = dur_map["scene_03_agents_working"]
        print(f"[SCENE 3] Giao việc đồng loạt 5 AI Agents & Zoom Phòng Sales ({s3_dur:.1f}s)...")

        # Thoát Cinema để hiện đầy đủ thanh CommandBar + Nhật ký 4 bước bên phải + 5 thẻ phòng ban
        if page.locator('button:has-text("Thu nhỏ")').count() > 0:
            page.locator('button:has-text("Thu nhỏ")').first.click()
            page.wait_for_timeout(500)

        page.locator('button:has-text("Trụ sở HQ")').first.click()
        page.wait_for_timeout(1200)

        # Phát lệnh "Tất cả làm việc" từ Phó GĐ Huỳnh Tuấn Anh
        page.locator('button:has-text("Tất cả làm việc")').first.click()
        page.wait_for_timeout(1400)
        page.screenshot(path=str(SHOTS_DIR / "shot_02_agents_working.png"))
        print("   -> Đã chụp shot_02_agents_working.png")

        # Chờ các AI Agents hoàn thành 100% và bắn tia về Tháp Discord Hub
        page.wait_for_timeout(4200)

        # Giao thêm lệnh chuyên biệt Tour Đà Nẵng 3N2Đ và click bay Camera sát vào Phòng Kinh doanh
        page.locator('button:has-text("Tour Đà Nẵng 3N2Đ")').first.click()
        page.wait_for_timeout(3200)
        page.locator('button:has-text("Kinh doanh & Thiết kế Tour")').first.click()
        page.wait_for_timeout(2400)
        page.screenshot(path=str(SHOTS_DIR / "shot_03_sales_detail.png"))
        print("   -> Đã chụp shot_03_sales_detail.png")

        wait_until_elapsed(page, s3_start, max(12.0, s3_dur - 1.2))
        # Đóng panel chi tiết bên phải để chuẩn bị cho Cảnh 4
        close_panel_btn = page.locator("div.max-w-sm button").first
        if close_panel_btn.count() > 0:
            try:
                close_panel_btn.click(timeout=1000)
            except Exception:
                pass
        wait_until_elapsed(page, s3_start, s3_dur)
        scene_timings["scene_03_agents_working"] = {"start": round(s3_offset, 2), "duration": s3_dur}

        # ======================================================================
        # CẢNH 4: Chuyển cảnh 4D Đêm Neon + Mưa sao băng + Lớp dữ liệu 5D KPI Hologram
        # ======================================================================
        s4_start = time.monotonic()
        s4_offset = s4_start - video_t0
        s4_dur = dur_map["scene_04_night_neon"]
        print(f"[SCENE 4] Chuyển cảnh 4D Đêm Neon & 5D KPI Hologram ({s4_dur:.1f}s)...")

        page.locator('button:has-text("Cinema")').first.click()
        page.wait_for_timeout(500)
        page.locator('button:has-text("Trụ sở HQ")').first.click()
        page.wait_for_timeout(400)
        page.locator('button:has-text("Đêm Neon")').first.click()
        page.wait_for_timeout(1200)
        # Bật hiệu ứng Mưa sao băng dữ liệu 4D
        page.locator('button[title*="Mưa sao băng"]').first.click()
        page.locator('button:has-text("Tự xoay")').first.click()
        page.wait_for_timeout(2800)
        page.screenshot(path=str(SHOTS_DIR / "shot_04_night_neon_5d.png"))
        print("   -> Đã chụp shot_04_night_neon_5d.png")

        wait_until_elapsed(page, s4_start, max(6.0, s4_dur - 4.0))
        page.locator('button:has-text("5 Phòng AI")').first.click()
        wait_until_elapsed(page, s4_start, max(8.0, s4_dur - 0.8))
        # Tắt tự xoay & thu nhỏ Cinema để sang Cảnh 5
        page.locator('button:has-text("Tự xoay")').first.click()
        if page.locator('button:has-text("Thu nhỏ")').count() > 0:
            page.locator('button:has-text("Thu nhỏ")').first.click()
        wait_until_elapsed(page, s4_start, s4_dur)
        scene_timings["scene_04_night_neon"] = {"start": round(s4_offset, 2), "duration": s4_dur}

        # ======================================================================
        # CẢNH 5: Văn hóa DN, Nội quy Lao động & Quy trình Duyệt Lương 3 Cấp + Phiếu Lương
        # ======================================================================
        s5_start = time.monotonic()
        s5_offset = s5_start - video_t0
        s5_dur = dur_map["scene_05_hr_payroll"]
        print(f"[SCENE 5] Văn hóa DN, Nội quy & Duyệt lương 3 cấp ({s5_dur:.1f}s)...")

        page.locator('button:has-text("3. Nhân sự, Nội quy & Văn hóa")').first.click()
        page.wait_for_timeout(2200)
        page.screenshot(path=str(SHOTS_DIR / "shot_05_hr_culture.png"))
        print("   -> Đã chụp shot_05_hr_culture.png")

        page.evaluate("window.scrollTo({ top: 520, behavior: 'smooth' })")
        page.wait_for_timeout(2600)
        page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
        page.wait_for_timeout(900)

        # Sang Tab 4: Bảng lương & Phiếu lương
        page.locator('button:has-text("4. Bảng lương & Phiếu lương")').first.click()
        page.wait_for_timeout(1500)

        # Bước 1: HR Tính / Cập nhật Bảng lương
        hr_btn = page.locator('button:has-text("HR Tính / Cập nhật Bảng lương")')
        if hr_btn.count() > 0:
            hr_btn.first.click()
            page.wait_for_timeout(1800)

        # Bước 2: COO Huỳnh Tuấn Anh Kiểm tra & Trình Giám đốc
        coo_btn = page.locator('button:has-text("COO Kiểm tra & Trình Giám đốc")')
        if coo_btn.count() > 0:
            coo_btn.first.click()
            page.wait_for_timeout(2200)

        # Chuyển Role Switcher trên Header sang CEO Phạm Minh Dương
        page.locator('button:has-text("CEO: Phạm Minh Dương")').first.click()
        page.wait_for_timeout(1200)

        # Bước 3: CEO Phạm Minh Dương bấm Phê duyệt & Chi trả Ngay
        ceo_pay_btn = page.locator('button:has-text("Phê duyệt & Chi trả Ngay")')
        if ceo_pay_btn.count() > 0:
            ceo_pay_btn.first.click()
            page.wait_for_timeout(2400)

        # Mở xem Phiếu lương chi tiết
        payslip_btn = page.locator('button:has-text("Phiếu lương")')
        if payslip_btn.count() > 0:
            payslip_btn.nth(2).click()  # Mở phiếu lương Sales Agent
            page.wait_for_timeout(2200)
            page.screenshot(path=str(SHOTS_DIR / "shot_06_payroll_payslip.png"))
            print("   -> Đã chụp shot_06_payroll_payslip.png")

        wait_until_elapsed(page, s5_start, max(15.0, s5_dur - 1.0))
        # Đóng modal Phiếu lương
        page.keyboard.press("Escape")
        close_modal = page.locator("div.fixed.inset-0 button").last
        if close_modal.count() > 0:
            try:
                close_modal.click(timeout=1000)
            except Exception:
                pass
        wait_until_elapsed(page, s5_start, s5_dur)
        scene_timings["scene_05_hr_payroll"] = {"start": round(s5_offset, 2), "duration": s5_dur}

        # ======================================================================
        # CẢNH 6: Hiệu ứng 5D Pháo hoa Trả lương, Biểu đồ Tài chính & Báo cáo Discord HTTP 204
        # ======================================================================
        s6_start = time.monotonic()
        s6_offset = s6_start - video_t0
        s6_dur = dur_map["scene_06_fireworks_finance_discord"]
        print(f"[SCENE 6] Pháo hoa Lương 5D, Tài chính & Discord ({s6_dur:.1f}s)...")

        page.locator('button:has-text("1. Bản sao số 5D")').first.click()
        page.wait_for_timeout(900)
        page.locator('button:has-text("Cinema")').first.click()
        page.wait_for_timeout(600)
        page.locator('button:has-text("Trụ sở HQ")').first.click()
        page.wait_for_timeout(600)
        page.locator('button:has-text("Lương 5D")').first.click()
        page.wait_for_timeout(1600)
        page.screenshot(path=str(SHOTS_DIR / "shot_07_payroll_fireworks.png"))
        print("   -> Đã chụp shot_07_payroll_fireworks.png")
        page.wait_for_timeout(3200)

        if page.locator('button:has-text("Thu nhỏ")').count() > 0:
            page.locator('button:has-text("Thu nhỏ")').first.click()
            page.wait_for_timeout(500)

        # Sang Tab 5: Tài chính - Kế toán xem Biểu đồ Thu - Chi - Lợi nhuận ròng & Sổ cái
        page.locator('button:has-text("5. Tài chính - Kế toán")').first.click()
        page.wait_for_timeout(2400)
        page.screenshot(path=str(SHOTS_DIR / "shot_08_finance_dashboard.png"))
        print("   -> Đã chụp shot_08_finance_dashboard.png")
        page.wait_for_timeout(2400)

        # Sang Tab 6: Cấu hình AI & Discord và bấm Gửi báo cáo Discord để hiện Toast HTTP 204
        page.locator('button:has-text("6. Cấu hình AI & Discord")').first.click()
        page.wait_for_timeout(1200)
        page.locator('button:has-text("Gửi báo cáo Discord")').first.click()
        page.wait_for_timeout(2600)
        page.screenshot(path=str(SHOTS_DIR / "shot_09_discord_settings.png"))
        print("   -> Đã chụp shot_09_discord_settings.png")

        wait_until_elapsed(page, s6_start, s6_dur)
        scene_timings["scene_06_fireworks_finance_discord"] = {
            "start": round(s6_offset, 2),
            "duration": s6_dur,
        }

        video_obj = page.video
        context.close()
        raw_webm_path = Path(video_obj.path())
        browser.close()

    target_webm = TMP_DIR / "live_session_1080p.webm"
    shutil.copy2(raw_webm_path, target_webm)
    timings_file = TMP_DIR / "scene_timings.json"
    timings_file.write_text(
        json.dumps(
            {"raw_video": str(target_webm), "scenes": scene_timings},
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    print(f"[CAPTURE COMPLETE] Đã lưu video gốc {target_webm} và 9 ảnh chụp Full HD!")


if __name__ == "__main__":
    run_capture_pipeline()
