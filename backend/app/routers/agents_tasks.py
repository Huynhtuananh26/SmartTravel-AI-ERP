import asyncio
from typing import Optional
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session
from app.database import SessionLocal, db_write_lock, get_db
from app.models import DepartmentAgent, Task, TaskLog
from app.schemas import AssignAllRequest, AssignTaskRequest, VoiceCommandRequest
from app.services.event_bus import event_bus
from app.services.orchestrator_service import (
    build_and_send_executive_discord_report,
    create_task_record,
    execute_all_five_agents,
    execute_task_lifecycle,
)
from app.services.payroll_service import generate_or_refresh_payroll
from app.services.voice_parser import parse_vietnamese_command

router = APIRouter(tags=["AI Agents, Voice Command & Tasks"])


def _actor_label(role_header: Optional[str]) -> str:
    if (role_header or "").upper() == "CEO":
        return "Giám đốc (CEO) Phạm Minh Dương"
    return "Phó GĐ (COO) Huỳnh Tuấn Anh"


@router.get("/agents")
def list_agents(db: Session = Depends(get_db)):
    agents = db.query(DepartmentAgent).order_by(DepartmentAgent.sort_order).all()
    return [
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


@router.post("/agents/reset-status")
async def reset_agents_to_ready():
    async with db_write_lock:
        db = SessionLocal()
        try:
            for ag in db.query(DepartmentAgent).filter(DepartmentAgent.role_type == "AI_AGENT").all():
                ag.status = "READY"
                ag.progress = 0
                ag.current_task_title = f"Sẵn sàng nhận nhiệm vụ ({ag.department_name})"
            db.commit()
        finally:
            db.close()

    await event_bus.broadcast("agents_reset", {"status": "READY"})
    return {"ok": True, "message": "Đã đưa 5 Nhân viên AI về trạng thái Sẵn sàng."}


@router.get("/tasks")
def list_tasks(agent_code: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Task).join(DepartmentAgent, Task.agent_id == DepartmentAgent.id)
    if agent_code and agent_code != "ALL":
        query = query.filter(DepartmentAgent.code == agent_code)

    tasks = query.order_by(Task.id.desc()).limit(40).all()
    result = []
    for t in tasks:
        ag = t.agent
        logs = (
            db.query(TaskLog)
            .filter(TaskLog.task_id == t.id)
            .order_by(TaskLog.id.asc())
            .all()
        )
        result.append(
            {
                "id": t.id,
                "agent_id": t.agent_id,
                "agent_code": ag.code if ag else "",
                "agent_name": ag.full_name if ag else "",
                "department_name": ag.department_name if ag else "",
                "avatar_color": ag.avatar_color if ag else "#2563EB",
                "title": t.title,
                "command_source": t.command_source,
                "assigned_by": t.assigned_by,
                "workflow_stage": t.workflow_stage,
                "status": t.status,
                "ai_mode_used": t.ai_mode_used,
                "result_summary": t.result_summary,
                "result_detail": t.result_detail,
                "financial_impact": t.financial_impact,
                "created_at": t.created_at.isoformat() if t.created_at else None,
                "completed_at": t.completed_at.isoformat() if t.completed_at else None,
                "logs": [
                    {
                        "id": lg.id,
                        "stage_code": lg.stage_code,
                        "stage_name": lg.stage_name,
                        "message": lg.message,
                        "timestamp": lg.timestamp.isoformat() if lg.timestamp else None,
                    }
                    for lg in logs
                ],
            }
        )
    return result


@router.post("/tasks/assign")
async def assign_single_task(
    req: AssignTaskRequest,
    x_user_role: Optional[str] = Header(default="COO"),
):
    code = req.agent_code.upper().strip()
    if code not in ("SALES", "MARKETING", "OPS", "HR", "FINANCE"):
        raise HTTPException(status_code=400, detail="Mã phòng ban AI không hợp lệ.")

    actor = _actor_label(x_user_role)
    created = await create_task_record(
        agent_code=code,
        title=req.title.strip(),
        command_source=req.source,
        assigned_by=actor,
    )
    asyncio.create_task(execute_task_lifecycle(task_id=created["task_id"]))
    return {
        "ok": True,
        "message": f"Đã giao nhiệm vụ cho {created['department_name']}.",
        "task": created,
        "recommended_tab": "office",
    }


@router.post("/tasks/assign-all")
async def assign_all_tasks(
    req: AssignAllRequest,
    x_user_role: Optional[str] = Header(default="COO"),
):
    actor = _actor_label(x_user_role)
    asyncio.create_task(
        execute_all_five_agents(
            campaign_name=req.campaign_name.strip(),
            command_source=req.source,
            assigned_by=actor,
            send_summary_discord=True,
        )
    )
    return {
        "ok": True,
        "message": "Đã kích hoạt đồng loạt cả 5 Nhân viên AI thuộc 5 phòng ban!",
        "recommended_tab": "office",
    }


@router.post("/tasks/voice-command")
async def handle_voice_command(
    req: VoiceCommandRequest,
    x_user_role: Optional[str] = Header(default="COO"),
):
    parsed = parse_vietnamese_command(req.transcript)
    actor = _actor_label(x_user_role)
    intent = parsed["intent"]

    if intent == "ASSIGN_ALL":
        asyncio.create_task(
            execute_all_five_agents(
                campaign_name=parsed["title"],
                command_source=req.source,
                assigned_by=actor,
                send_summary_discord=True,
            )
        )
        return {
            "ok": True,
            "intent": intent,
            "explanation": parsed["explanation"],
            "message": "Đã nhận lệnh: Toàn bộ 5 Phòng ban AI bắt đầu làm việc đồng loạt!",
            "recommended_tab": "office",
        }

    if intent == "GENERATE_PAYROLL":
        # Giao HR/Finance cập nhật & tạo bảng lương tháng trình duyệt 3 cấp
        created_hr = await create_task_record(
            agent_code="HR",
            title="Chốt bảng chấm công 26 công & điểm thưởng/phạt KPI trình lập bảng lương",
            command_source=req.source,
            assigned_by=actor,
        )
        asyncio.create_task(execute_task_lifecycle(task_id=created_hr["task_id"], suppress_individual_discord=True))
        payroll = await generate_or_refresh_payroll(force_new_if_paid=False)
        return {
            "ok": True,
            "intent": intent,
            "explanation": parsed["explanation"],
            "message": f"Đã lập/cập nhật {payroll['title']}! Mời COO kiểm tra và trình CEO phê duyệt chi trả.",
            "payroll_id": payroll["id"],
            "recommended_tab": "payroll",
        }

    if intent == "SEND_DISCORD_REPORT":
        report_res = await build_and_send_executive_discord_report()
        return {
            "ok": True,
            "intent": intent,
            "explanation": parsed["explanation"],
            "message": report_res["status_text"],
            "discord_result": report_res,
            "recommended_tab": "office",
        }

    # Mặc định: Giao việc chuyên sâu cho 1 phòng ban AI tương ứng
    created = await create_task_record(
        agent_code=parsed["agent_code"],
        title=parsed["title"],
        command_source=req.source,
        assigned_by=actor,
    )
    asyncio.create_task(execute_task_lifecycle(task_id=created["task_id"]))
    return {
        "ok": True,
        "intent": intent,
        "agent_code": parsed["agent_code"],
        "explanation": parsed["explanation"],
        "message": f"{parsed['explanation']} ({created['agent_name']})",
        "task": created,
        "recommended_tab": "office",
    }
