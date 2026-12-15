from typing import Optional
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session
from app.config import now_vn
from app.database import SessionLocal, db_write_lock, get_db
from app.models import AttendanceKPI, CompanyPolicy, DepartmentAgent
from app.schemas import AttendanceAdjustRequest, PolicyCreateRequest, PolicyUpdateRequest
from app.services.event_bus import event_bus

router = APIRouter(prefix="/hr", tags=["HR, Company Culture & Labor Policies"])


@router.get("/policies")
def list_company_policies(db: Session = Depends(get_db)):
    policies = db.query(CompanyPolicy).order_by(CompanyPolicy.id.asc()).all()
    return [
        {
            "id": p.id,
            "section_type": p.section_type,
            "code": p.code,
            "title": p.title,
            "content": p.content,
            "amount_impact": p.amount_impact,
            "issued_by": p.issued_by,
            "updated_at": p.updated_at.isoformat() if p.updated_at else None,
        }
        for p in policies
    ]


@router.put("/policies/{policy_id}")
async def update_company_policy(
    policy_id: int,
    req: PolicyUpdateRequest,
    x_user_role: Optional[str] = Header(default="COO"),
):
    if (x_user_role or "").upper() != "CEO":
        raise HTTPException(
            status_code=403,
            detail="Chỉ Giám đốc (CEO) Phạm Minh Dương mới có thẩm quyền sửa đổi & ban hành Nội quy / Văn hóa doanh nghiệp.",
        )

    async with db_write_lock:
        db = SessionLocal()
        try:
            pol = db.query(CompanyPolicy).filter(CompanyPolicy.id == policy_id).first()
            if not pol:
                raise HTTPException(status_code=404, detail="Không tìm thấy điều khoản nội quy.")

            pol.title = req.title.strip()
            pol.content = req.content.strip()
            pol.amount_impact = req.amount_impact
            pol.issued_by = "Giám đốc (CEO) Phạm Minh Dương"
            pol.updated_at = now_vn()
            db.commit()
            db.refresh(pol)
            data = {
                "id": pol.id,
                "section_type": pol.section_type,
                "code": pol.code,
                "title": pol.title,
                "content": pol.content,
                "amount_impact": pol.amount_impact,
                "issued_by": pol.issued_by,
                "updated_at": pol.updated_at.isoformat(),
            }
        finally:
            db.close()

    await event_bus.broadcast("policy_updated", data)
    return data


@router.post("/policies")
async def create_company_policy(
    req: PolicyCreateRequest,
    x_user_role: Optional[str] = Header(default="COO"),
):
    if (x_user_role or "").upper() != "CEO":
        raise HTTPException(
            status_code=403,
            detail="Chỉ Giám đốc (CEO) Phạm Minh Dương mới có quyền ban hành Nội quy lao động mới.",
        )

    async with db_write_lock:
        db = SessionLocal()
        try:
            pol = CompanyPolicy(
                section_type=req.section_type.strip(),
                code=req.code.strip().upper(),
                title=req.title.strip(),
                content=req.content.strip(),
                amount_impact=req.amount_impact,
                issued_by="Giám đốc (CEO) Phạm Minh Dương",
                updated_at=now_vn(),
            )
            db.add(pol)
            db.commit()
            db.refresh(pol)
            data = {
                "id": pol.id,
                "section_type": pol.section_type,
                "code": pol.code,
                "title": pol.title,
                "content": pol.content,
                "amount_impact": pol.amount_impact,
                "issued_by": pol.issued_by,
                "updated_at": pol.updated_at.isoformat(),
            }
        finally:
            db.close()

    await event_bus.broadcast("policy_created", data)
    return data


@router.get("/attendance-kpi")
def list_attendance_and_kpi(month_key: Optional[str] = None, db: Session = Depends(get_db)):
    target_month = (month_key or now_vn().strftime("%Y-%m")).strip()
    rows = (
        db.query(AttendanceKPI)
        .join(DepartmentAgent, AttendanceKPI.agent_id == DepartmentAgent.id)
        .filter(AttendanceKPI.month_key == target_month)
        .order_by(DepartmentAgent.sort_order)
        .all()
    )
    return [
        {
            "id": r.id,
            "agent_id": r.agent_id,
            "agent_code": r.agent.code,
            "full_name": r.agent.full_name,
            "department_name": r.agent.department_name,
            "title_label": r.agent.title_label,
            "role_type": r.agent.role_type,
            "avatar_color": r.agent.avatar_color,
            "base_salary": r.agent.base_salary,
            "allowance": r.agent.allowance,
            "month_key": r.month_key,
            "work_days": r.work_days,
            "standard_days": r.standard_days,
            "tasks_completed": r.tasks_completed,
            "kpi_score": r.kpi_score,
            "kpi_bonus": r.kpi_bonus,
            "rule_violations_count": r.rule_violations_count,
            "penalty_amount": r.penalty_amount,
            "violation_notes": r.violation_notes,
        }
        for r in rows
    ]


@router.post("/attendance-kpi/adjust")
async def adjust_kpi_reward_or_penalty(
    req: AttendanceAdjustRequest,
    x_user_role: Optional[str] = Header(default="COO"),
):
    actor = "Giám đốc (CEO) Phạm Minh Dương" if (x_user_role or "").upper() == "CEO" else "Phó GĐ (COO) Huỳnh Tuấn Anh"
    month_key = now_vn().strftime("%Y-%m")

    async with db_write_lock:
        db = SessionLocal()
        try:
            att = (
                db.query(AttendanceKPI)
                .filter(AttendanceKPI.agent_id == req.agent_id, AttendanceKPI.month_key == month_key)
                .first()
            )
            if not att:
                raise HTTPException(status_code=404, detail="Không tìm thấy hồ sơ chấm công tháng này của nhân sự.")

            if req.adjust_type.upper() == "BONUS":
                att.kpi_bonus += req.amount
                att.kpi_score = min(120.0, round(att.kpi_score + max(1.0, req.kpi_delta or 2.0), 1))
                prefix = f"[Thưởng +{int(req.amount):,}đ bởi {actor}]".replace(",", ".")
            else:
                att.penalty_amount += req.amount
                att.rule_violations_count += 1
                att.kpi_score = max(50.0, round(att.kpi_score - abs(req.kpi_delta or 2.5), 1))
                prefix = f"[Phạt -{int(req.amount):,}đ bởi {actor}]".replace(",", ".")

            existing_note = (att.violation_notes or "").strip()
            att.violation_notes = f"{prefix} {req.reason.strip()}" + (f" | {existing_note}" if existing_note else "")
            db.commit()
        finally:
            db.close()

    await event_bus.broadcast("attendance_updated", {"agent_id": req.agent_id})
    return {
        "ok": True,
        "message": "Đã cập nhật thưởng/phạt KPI thành công. Hãy bấm 'Tính / Cập nhật Bảng lương' để đồng bộ sang bảng lương.",
    }
