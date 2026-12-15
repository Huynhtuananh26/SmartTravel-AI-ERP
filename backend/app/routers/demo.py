import asyncio
from fastapi import APIRouter
from app.database import SessionLocal, db_write_lock
from app.seed import seed_initial_data
from app.services.event_bus import event_bus
from app.services.orchestrator_service import run_autopilot_demo_flow

router = APIRouter(prefix="/demo", tags=["Auto-Pilot Demo & Sample Data Reset"])


@router.post("/autopilot")
async def trigger_autopilot_demo():
    """
    Ràng buộc kỹ thuật #4 & #5:
    Khởi chạy Kịch bản Demo Tự động toàn trình (Giao việc 5 phòng ban -> Duyệt lương COO & CEO -> Trừ Quỹ -> Báo cáo Discord)
    không bị chặn bởi header X-User-Role.
    """
    if event_bus.autopilot_state.get("running"):
        return {
            "ok": True,
            "already_running": True,
            "message": "Kịch bản Demo Tự động đang chạy trên hệ thống.",
        }

    asyncio.create_task(run_autopilot_demo_flow())
    return {
        "ok": True,
        "already_running": False,
        "message": "Đã kích hoạt Kịch bản Demo Tự động SmartTravel AI-ERP!",
    }


@router.post("/reset")
async def reset_demo_data():
    async with db_write_lock:
        db = SessionLocal()
        try:
            res = seed_initial_data(db, force_reset=True)
        finally:
            db.close()

    await event_bus.broadcast(
        "autopilot_progress",
        {
            "running": False,
            "step": 0,
            "total_steps": 4,
            "title": "",
            "detail": "",
            "target_tab": "office",
        },
    )
    await event_bus.broadcast("demo_reset", res)
    return res
