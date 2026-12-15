import asyncio
from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.config import now_vn, settings
from app.database import get_db
from app.models import (
    DepartmentAgent,
    FinancialTransaction,
    PayrollPeriod,
    SystemConfig,
    Task,
    TaskLog,
)
from app.services.event_bus import event_bus

router = APIRouter(tags=["Dashboard & Real-time SSE"])


def _resolve_active_ai_mode(cfgs: dict) -> str:
    pref = cfgs.get("ai_mode_preference", "HYBRID")
    key = (cfgs.get("gemini_api_key") or "").strip()
    if pref != "SIMULATION_ONLY" and len(key) > 10:
        return "GEMINI_LIVE"
    return "SMART_SIMULATION"


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    cfgs = {c.key: c.value for c in db.query(SystemConfig).all()}
    agents_count = db.query(DepartmentAgent).count()
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "agents_loaded": agents_count,
        "active_ai_mode": _resolve_active_ai_mode(cfgs),
        "gemini_model": cfgs.get("gemini_model", settings.GEMINI_MODEL),
        "timestamp": now_vn().isoformat(),
    }


@router.get("/dashboard/overview")
def get_dashboard_overview(db: Session = Depends(get_db)):
    cfgs = {c.key: c.value for c in db.query(SystemConfig).all()}
    cash_balance = float(cfgs.get("cash_balance", "0") or 0)

    agents = db.query(DepartmentAgent).order_by(DepartmentAgent.sort_order).all()
    agents_data = [
        {
            "id": a.id,
            "code": a.code,
            "full_name": a.full_name,
            "department_name": a.department_name,
            "title_label": a.title_label,
            "role_type": a.role_type,
            "avatar_color": a.avatar_color,
            "status": a.status,
            "progress": a.progress,
            "current_task_title": a.current_task_title,
            "base_salary": a.base_salary,
            "allowance": a.allowance,
        }
        for a in agents
    ]

    txs = db.query(FinancialTransaction).all()
    total_income = sum(t.amount for t in txs if t.tx_type == "INCOME")
    total_expense = sum(t.amount for t in txs if t.tx_type == "EXPENSE")
    net_profit = total_income - total_expense

    logs = db.query(TaskLog).order_by(TaskLog.id.desc()).limit(35).all()
    logs_data = [
        {
            "id": lg.id,
            "task_id": lg.task_id,
            "agent_code": lg.agent_code,
            "agent_name": lg.agent_name,
            "stage_code": lg.stage_code,
            "stage_name": lg.stage_name,
            "message": lg.message,
            "timestamp": lg.timestamp.isoformat() if lg.timestamp else None,
        }
        for lg in logs
    ]

    latest_payroll = db.query(PayrollPeriod).order_by(PayrollPeriod.id.desc()).first()
    tasks_completed = db.query(Task).filter(Task.status == "COMPLETED").count()
    tasks_processing = db.query(Task).filter(Task.status.in_(["PROCESSING", "PENDING_APPROVAL"])).count()

    return {
        "company_name": cfgs.get("company_name", "Công ty Cổ phần Lữ hành Thông minh SmartTravel"),
        "active_ai_mode": _resolve_active_ai_mode(cfgs),
        "gemini_model": cfgs.get("gemini_model", settings.GEMINI_MODEL),
        "has_discord_webhook": bool((cfgs.get("discord_webhook_url") or "").strip()),
        "finance": {
            "cash_balance": cash_balance,
            "total_income": total_income,
            "total_expense": total_expense,
            "net_profit": net_profit,
        },
        "task_counts": {
            "completed": tasks_completed,
            "processing": tasks_processing,
        },
        "latest_payroll": (
            {
                "id": latest_payroll.id,
                "month_key": latest_payroll.month_key,
                "title": latest_payroll.title,
                "approval_status": latest_payroll.approval_status,
                "total_net_payout": latest_payroll.total_net_payout,
            }
            if latest_payroll
            else None
        ),
        "agents": agents_data,
        "recent_logs": logs_data,
        "autopilot": event_bus.autopilot_state,
        "last_discord_toast": event_bus.last_discord_toast,
    }


@router.get("/events/stream")
async def stream_realtime_events(request: Request):
    """
    Ràng buộc kỹ thuật #2:
    SSE Stream với đầy đủ headers Cache-Control: no-cache, Connection: keep-alive, X-Accel-Buffering: no.
    """
    queue = event_bus.subscribe()

    async def event_generator():
        try:
            init_payload = {
                "type": "connected",
                "timestamp": now_vn().isoformat(),
                "data": {
                    "message": "Đã kết nối luồng thời gian thực SmartTravel AI-ERP",
                    "autopilot": event_bus.autopilot_state,
                },
            }
            yield event_bus.format_sse(init_payload)

            while True:
                if await request.is_disconnected():
                    break
                try:
                    msg = await asyncio.wait_for(queue.get(), timeout=12.0)
                    yield event_bus.format_sse(msg)
                except asyncio.TimeoutError:
                    # Gửi gói keep-alive định kỳ để Nginx / trình duyệt không ngắt kết nối nhàn rỗi
                    yield ": keep-alive\n\n"
        finally:
            event_bus.unsubscribe(queue)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
