from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.config import now_vn, settings
from app.database import SessionLocal, db_write_lock, get_db
from app.models import SystemConfig
from app.schemas import DiscordReportRequest, DiscordTestRequest, SettingsUpdateRequest
from app.services.discord_service import send_discord_embed
from app.services.event_bus import event_bus
from app.services.orchestrator_service import build_and_send_executive_discord_report

router = APIRouter(tags=["Settings, Hybrid AI & Discord Integration"])


def _mask_secret(val: str) -> str:
    s = (val or "").strip()
    if not s:
        return ""
    if len(s) <= 12:
        return "*" * len(s)
    return f"{s[:6]}...{s[-4:]}"


@router.get("/settings")
def get_system_settings(db: Session = Depends(get_db)):
    cfgs = {c.key: c.value for c in db.query(SystemConfig).all()}
    raw_key = (cfgs.get("gemini_api_key") or "").strip()
    raw_wh = (cfgs.get("discord_webhook_url") or "").strip()
    pref = cfgs.get("ai_mode_preference", "HYBRID")
    active_mode = "GEMINI_LIVE" if (pref != "SIMULATION_ONLY" and len(raw_key) > 10) else "SMART_SIMULATION"

    return {
        "company_name": cfgs.get("company_name", "Công ty Cổ phần Lữ hành Thông minh SmartTravel"),
        "has_gemini_key": len(raw_key) > 10,
        "gemini_key_masked": _mask_secret(raw_key),
        "gemini_model": cfgs.get("gemini_model", settings.GEMINI_MODEL),
        "ai_mode_preference": pref,
        "active_ai_mode": active_mode,
        "has_discord_webhook": len(raw_wh) > 15,
        "discord_webhook_url": raw_wh,
        "auto_discord_notify": (cfgs.get("auto_discord_notify", "true").lower() == "true"),
    }


@router.put("/settings")
async def update_system_settings(req: SettingsUpdateRequest):
    async with db_write_lock:
        db = SessionLocal()
        try:
            updates = {}
            if req.gemini_api_key is not None:
                # Cho phép xóa trắng hoặc cập nhật key mới (bỏ qua nếu gửi lại chuỗi mask)
                if "..." not in req.gemini_api_key:
                    updates["gemini_api_key"] = req.gemini_api_key.strip()
            if req.gemini_model is not None and req.gemini_model.strip():
                updates["gemini_model"] = req.gemini_model.strip()
            if req.ai_mode_preference is not None:
                updates["ai_mode_preference"] = req.ai_mode_preference.strip().upper()
            if req.discord_webhook_url is not None:
                updates["discord_webhook_url"] = req.discord_webhook_url.strip()
            if req.auto_discord_notify is not None:
                updates["auto_discord_notify"] = "true" if req.auto_discord_notify else "false"

            ts = now_vn()
            for k, v in updates.items():
                row = db.query(SystemConfig).filter(SystemConfig.key == k).first()
                if row:
                    row.value = v
                    row.updated_at = ts
                else:
                    db.add(SystemConfig(key=k, value=v, updated_at=ts))
            db.commit()
        finally:
            db.close()

    await event_bus.broadcast("settings_updated", {"updated": True})
    db_read = SessionLocal()
    try:
        return get_system_settings(db_read)
    finally:
        db_read.close()


@router.post("/integrations/discord/test")
async def test_discord_webhook(req: DiscordTestRequest, db: Session = Depends(get_db)):
    cfgs = {c.key: c.value for c in db.query(SystemConfig).all()}
    stored_url = (cfgs.get("discord_webhook_url") or settings.DISCORD_WEBHOOK_URL or "").strip()
    req_url = (req.webhook_url or "").strip()
    target_url = req_url if req_url else stored_url
    if not target_url:
        raise HTTPException(
            status_code=400,
            detail="Vui lòng dán Discord Webhook URL trước khi bấm Test kết nối.",
        )

    res = await send_discord_embed(
        webhook_url=target_url,
        title="🔔 KIỂM TRA KẾT NỐI DISCORD THÀNH CÔNG - SMARTTRAVEL AI-ERP",
        description=(
            "Xin chào Ban Giám đốc (**CEO Phạm Minh Dương** & **COO Huỳnh Tuấn Anh**)!\n"
            "Kênh Discord đã được kết nối trực tiếp với hệ thống **SmartTravel AI-ERP**. "
            "Mọi báo cáo hoàn thành công việc của 5 Nhân viên AI và thông báo giải ngân Bảng lương sẽ được đẩy tự động về kênh này."
        ),
        dept_code="COO",
        fields=[
            {"name": "Trạng thái Cổng Tích hợp", "value": "`ONLINE - Sẵn sàng 100%`", "inline": True},
            {"name": "Cơ chế Báo cáo", "value": "`Rich Embeds Phân Màu Phòng Ban`", "inline": True},
        ],
        emit_toast=True,
    )
    return res


@router.post("/integrations/discord/report")
async def send_discord_summary_report(req: DiscordReportRequest):
    return await build_and_send_executive_discord_report()
