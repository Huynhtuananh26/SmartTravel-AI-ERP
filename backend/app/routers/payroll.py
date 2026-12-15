from typing import Optional
from fastapi import APIRouter, Depends, Header, HTTPException, Query
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import DepartmentAgent, PayrollItem, PayrollPeriod
from app.schemas import PayrollGenerateRequest
from app.services.payroll_service import (
    _serialize_payroll_period,
    approve_and_pay_payroll_by_ceo,
    generate_or_refresh_payroll,
    render_payslip_html,
    verify_payroll_by_coo,
)

router = APIRouter(prefix="/payroll", tags=["Payroll 3-Step Approval & Payslips"])


@router.get("")
def list_payroll_periods(db: Session = Depends(get_db)):
    periods = db.query(PayrollPeriod).order_by(PayrollPeriod.id.desc()).limit(10).all()
    return [_serialize_payroll_period(db, p) for p in periods]


@router.post("/generate")
async def generate_payroll_endpoint(req: PayrollGenerateRequest):
    return await generate_or_refresh_payroll(
        month_key=req.month_key or "",
        force_new_if_paid=req.force_recalculate,
    )


@router.post("/{payroll_id}/coo-verify")
async def coo_verify_endpoint(payroll_id: int):
    return await verify_payroll_by_coo(payroll_id)


@router.post("/{payroll_id}/ceo-approve")
async def ceo_approve_endpoint(
    payroll_id: int,
    x_user_role: Optional[str] = Header(default="COO"),
):
    return await approve_and_pay_payroll_by_ceo(
        payroll_id=payroll_id,
        actor_role=(x_user_role or "COO"),
        bypass_role_check=False,
    )


@router.get("/{payroll_id}/payslip/{item_id}")
def get_payslip_detail(
    payroll_id: int,
    item_id: int,
    download: int = Query(default=0),
    db: Session = Depends(get_db),
):
    period = db.query(PayrollPeriod).filter(PayrollPeriod.id == payroll_id).first()
    item = (
        db.query(PayrollItem)
        .filter(PayrollItem.id == item_id, PayrollItem.payroll_period_id == payroll_id)
        .first()
    )
    if not period or not item:
        raise HTTPException(status_code=404, detail="Không tìm thấy phiếu lương yêu cầu.")

    agent = db.query(DepartmentAgent).filter(DepartmentAgent.id == item.agent_id).first()
    html_doc = render_payslip_html(period, item, agent)

    if download == 1:
        filename = f"Phieu_Luong_{item.payslip_code}_{agent.code}.html"
        return HTMLResponse(
            content=html_doc,
            headers={
                "Content-Disposition": f'attachment; filename="{filename}"',
                "Content-Type": "text/html; charset=utf-8",
            },
        )

    return {
        "payslip_code": item.payslip_code,
        "month_key": period.month_key,
        "approval_status": period.approval_status,
        "paid_at": period.paid_at.isoformat() if period.paid_at else None,
        "full_name": agent.full_name,
        "department_name": agent.department_name,
        "title_label": agent.title_label,
        "work_days": item.work_days,
        "base_salary": item.base_salary,
        "allowance": item.allowance,
        "kpi_bonus": item.kpi_bonus,
        "penalty_amount": item.penalty_amount,
        "tax_insurance": item.tax_insurance,
        "net_salary": item.net_salary,
        "verified_by_coo": period.verified_by_coo or "Huỳnh Tuấn Anh",
        "approved_by_ceo": period.approved_by_ceo or "Phạm Minh Dương",
        "html": html_doc,
    }
