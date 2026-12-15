from typing import Any, Dict
from fastapi import HTTPException
from sqlalchemy.orm import Session
from app.config import now_vn, settings
from app.database import SessionLocal, db_write_lock
from app.models import (
    AttendanceKPI,
    DepartmentAgent,
    FinancialTransaction,
    PayrollItem,
    PayrollPeriod,
    SystemConfig,
)
from app.services.discord_service import fmt_currency, send_discord_embed
from app.services.event_bus import event_bus


def _serialize_payroll_period(db: Session, period: PayrollPeriod) -> Dict[str, Any]:
    items_out = []
    items = (
        db.query(PayrollItem)
        .join(DepartmentAgent, PayrollItem.agent_id == DepartmentAgent.id)
        .filter(PayrollItem.payroll_period_id == period.id)
        .order_by(DepartmentAgent.sort_order)
        .all()
    )
    for it in items:
        ag = it.agent
        items_out.append(
            {
                "id": it.id,
                "agent_id": it.agent_id,
                "agent_code": ag.code,
                "full_name": ag.full_name,
                "department_name": ag.department_name,
                "title_label": ag.title_label,
                "role_type": ag.role_type,
                "avatar_color": ag.avatar_color,
                "work_days": it.work_days,
                "base_salary": it.base_salary,
                "allowance": it.allowance,
                "kpi_bonus": it.kpi_bonus,
                "penalty_amount": it.penalty_amount,
                "tax_insurance": it.tax_insurance,
                "net_salary": it.net_salary,
                "payslip_code": it.payslip_code,
            }
        )

    return {
        "id": period.id,
        "month_key": period.month_key,
        "title": period.title,
        "approval_status": period.approval_status,
        "total_gross": period.total_gross,
        "total_deductions": period.total_deductions,
        "total_net_payout": period.total_net_payout,
        "created_by": period.created_by,
        "created_at": period.created_at.isoformat() if period.created_at else None,
        "verified_by_coo": period.verified_by_coo,
        "verified_at": period.verified_at.isoformat() if period.verified_at else None,
        "approved_by_ceo": period.approved_by_ceo,
        "paid_at": period.paid_at.isoformat() if period.paid_at else None,
        "items": items_out,
    }


async def generate_or_refresh_payroll(month_key: str = "", force_new_if_paid: bool = False) -> Dict[str, Any]:
    """Bước 1: HR Agent tổng hợp chấm công + KPI và lập dự thảo Bảng lương (HR_DRAFT)."""
    target_month = (month_key or now_vn().strftime("%Y-%m")).strip()

    async with db_write_lock:
        db = SessionLocal()
        try:
            existing = (
                db.query(PayrollPeriod)
                .filter(PayrollPeriod.month_key == target_month)
                .order_by(PayrollPeriod.id.desc())
                .first()
            )

            if existing and existing.approval_status != "CEO_APPROVED_PAID":
                period = existing
                db.query(PayrollItem).filter(PayrollItem.payroll_period_id == period.id).delete()
                period.approval_status = "HR_DRAFT"
                period.verified_by_coo = None
                period.verified_at = None
                period.approved_by_ceo = None
                period.paid_at = None
                period.created_at = now_vn()
            elif existing and existing.approval_status == "CEO_APPROVED_PAID" and not force_new_if_paid:
                return _serialize_payroll_period(db, existing)
            else:
                batch_count = db.query(PayrollPeriod).filter(PayrollPeriod.month_key == target_month).count()
                suffix = f" (Đợt bổ sung #{batch_count + 1})" if batch_count > 0 else ""
                period = PayrollPeriod(
                    month_key=target_month,
                    title=f"Bảng lương & Thưởng KPI Toàn Công ty Kỳ {target_month}{suffix}",
                    approval_status="HR_DRAFT",
                    created_by="AI Vũ Thanh Hà (HR Agent)",
                    created_at=now_vn(),
                )
                db.add(period)
                db.flush()

            attendances = {
                a.agent_id: a
                for a in db.query(AttendanceKPI).filter(AttendanceKPI.month_key == target_month).all()
            }

            total_gross = 0.0
            total_deductions = 0.0
            total_net = 0.0

            for ag in db.query(DepartmentAgent).order_by(DepartmentAgent.sort_order).all():
                att = attendances.get(ag.id)
                wdays = att.work_days if att else 26
                prorated_base = round(ag.base_salary * (wdays / 26.0))
                allowance = ag.allowance
                bonus = att.kpi_bonus if att else 0.0
                penalty = att.penalty_amount if att else 0.0
                tax_ins = round(prorated_base * 0.08)

                gross = prorated_base + allowance + bonus
                deductions = penalty + tax_ins
                net = gross - deductions

                total_gross += gross
                total_deductions += deductions
                total_net += net

                db.add(
                    PayrollItem(
                        payroll_period_id=period.id,
                        agent_id=ag.id,
                        work_days=wdays,
                        base_salary=prorated_base,
                        allowance=allowance,
                        kpi_bonus=bonus,
                        penalty_amount=penalty,
                        tax_insurance=tax_ins,
                        net_salary=net,
                        payslip_code=f"PS-{target_month.replace('-', '')}-{period.id}-{ag.code}",
                    )
                )

            period.total_gross = total_gross
            period.total_deductions = total_deductions
            period.total_net_payout = total_net

            db.commit()
            db.refresh(period)
            serialized = _serialize_payroll_period(db, period)
        finally:
            db.close()

    await event_bus.broadcast("payroll_updated", serialized)
    return serialized


async def verify_payroll_by_coo(payroll_id: int) -> Dict[str, Any]:
    """Bước 2: Phó Giám đốc (COO) Huỳnh Tuấn Anh kiểm tra bảng lương & xác nhận trình Giám đốc."""
    async with db_write_lock:
        db = SessionLocal()
        try:
            period = db.query(PayrollPeriod).filter(PayrollPeriod.id == payroll_id).first()
            if not period:
                raise HTTPException(status_code=404, detail="Không tìm thấy bảng lương yêu cầu.")

            if period.approval_status == "CEO_APPROVED_PAID":
                raise HTTPException(status_code=400, detail="Bảng lương này đã được Giám đốc phê duyệt và chi trả.")
            if period.approval_status == "COO_VERIFIED":
                return _serialize_payroll_period(db, period)

            period.approval_status = "COO_VERIFIED"
            period.verified_by_coo = "Phó Giám đốc (COO) Huỳnh Tuấn Anh"
            period.verified_at = now_vn()
            db.commit()
            db.refresh(period)
            serialized = _serialize_payroll_period(db, period)
        finally:
            db.close()

    await event_bus.broadcast("payroll_updated", serialized)
    return serialized


async def approve_and_pay_payroll_by_ceo(
    payroll_id: int,
    actor_role: str = "CEO",
    bypass_role_check: bool = False,
) -> Dict[str, Any]:
    """
    Bước 3 (Ràng buộc kỹ thuật #4):
    - Chỉ Giám đốc (CEO) Phạm Minh Dương được phép phê duyệt & chi trả (trừ khi chạy từ autopilot).
    - Bắt buộc trạng thái hiện tại đúng bằng COO_VERIFIED (chống chi trả trùng lặp nếu bấm đúp).
    - Kiểm tra số dư Quỹ tiền mặt đủ chi trả trước khi khấu trừ và sinh phiếu chi sổ cái.
    """
    if not bypass_role_check and actor_role.upper() != "CEO":
        raise HTTPException(
            status_code=403,
            detail="Chỉ Giám đốc (CEO) Phạm Minh Dương mới có thẩm quyền Phê duyệt & Chi trả bảng lương.",
        )

    webhook_url = ""
    auto_notify = True

    async with db_write_lock:
        db = SessionLocal()
        try:
            period = db.query(PayrollPeriod).filter(PayrollPeriod.id == payroll_id).first()
            if not period:
                raise HTTPException(status_code=404, detail="Không tìm thấy bảng lương yêu cầu.")

            if period.approval_status == "CEO_APPROVED_PAID":
                raise HTTPException(
                    status_code=400,
                    detail="Bảng lương này đã được phê duyệt và giải ngân trước đó (chống chi trả trùng lặp).",
                )
            if period.approval_status != "COO_VERIFIED":
                raise HTTPException(
                    status_code=400,
                    detail="Bảng lương bắt buộc phải được Phó Giám đốc (COO) Huỳnh Tuấn Anh kiểm tra xác nhận (COO_VERIFIED) trước khi trình Giám đốc chi trả.",
                )

            cash_cfg = db.query(SystemConfig).filter(SystemConfig.key == "cash_balance").first()
            current_cash = float(cash_cfg.value) if cash_cfg and cash_cfg.value else 0.0

            if current_cash < period.total_net_payout:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Số dư Quỹ tiền mặt ({fmt_currency(current_cash)}) không đủ để chi trả "
                        f"tổng thực lĩnh bảng lương ({fmt_currency(period.total_net_payout)})."
                    ),
                )

            new_cash = current_cash - period.total_net_payout
            if cash_cfg:
                cash_cfg.value = str(new_cash)
                cash_cfg.updated_at = now_vn()
            else:
                db.add(SystemConfig(key="cash_balance", value=str(new_cash), updated_at=now_vn()))

            paid_time = now_vn()
            period.approval_status = "CEO_APPROVED_PAID"
            period.approved_by_ceo = "Giám đốc (CEO) Phạm Minh Dương"
            period.paid_at = paid_time

            tx_code = f"PC-PAY-{period.month_key.replace('-', '')}-{period.id:02d}"
            tx = FinancialTransaction(
                tx_code=tx_code,
                tx_type="EXPENSE",
                category="PAYROLL_EXPENSE",
                amount=period.total_net_payout,
                description=f"Chi trả thực lĩnh {period.title} (Phê duyệt bởi CEO Phạm Minh Dương)",
                reference_type="PAYROLL",
                reference_id=period.id,
                approved_by="Giám đốc (CEO) Phạm Minh Dương",
                balance_after=new_cash,
                created_at=paid_time,
            )
            db.add(tx)

            wh_cfg = db.query(SystemConfig).filter(SystemConfig.key == "discord_webhook_url").first()
            auto_cfg = db.query(SystemConfig).filter(SystemConfig.key == "auto_discord_notify").first()
            webhook_url = ((wh_cfg.value if wh_cfg else "") or "").strip() or settings.DISCORD_WEBHOOK_URL
            auto_notify = (auto_cfg.value.lower() == "true") if auto_cfg else True

            db.commit()
            db.refresh(period)
            serialized = _serialize_payroll_period(db, period)
            serialized["cash_balance_before"] = current_cash
            serialized["cash_balance_after"] = new_cash
            serialized["transaction_code"] = tx_code
        finally:
            db.close()

    await event_bus.broadcast("payroll_paid", serialized)

    if auto_notify and webhook_url.strip():
        await send_discord_embed(
            webhook_url=webhook_url,
            title=f"💰 ĐÃ PHÊ DUYỆT & GIẢI NGÂN BẢNG LƯƠNG: {serialized['month_key']}",
            description=(
                f"**Giám đốc (CEO) Phạm Minh Dương** đã ký duyệt chi trả **{serialized['title']}** "
                f"sau khi **Phó GĐ (COO) Huỳnh Tuấn Anh** thẩm định."
            ),
            dept_code="PAYROLL",
            fields=[
                {"name": "Tổng Thực lĩnh Chi trả", "value": fmt_currency(serialized["total_net_payout"]), "inline": True},
                {"name": "Quỹ tiền mặt trước chi", "value": fmt_currency(serialized["cash_balance_before"]), "inline": True},
                {"name": "Quỹ tiền mặt còn lại", "value": fmt_currency(serialized["cash_balance_after"]), "inline": True},
                {"name": "Mã Phiếu chi Sổ cái", "value": f"`{serialized['transaction_code']}`", "inline": True},
            ],
            emit_toast=True,
        )

    return serialized


def render_payslip_html(period: PayrollPeriod, item: PayrollItem, agent: DepartmentAgent) -> str:
    """Xuất mẫu Phiếu lương HTML chuẩn tiếng Việt độc lập (xem/tải file hoặc in PDF trực tiếp)."""
    status_badge = (
        "ĐÃ PHÊ DUYỆT & CHI TRẢ" if period.approval_status == "CEO_APPROVED_PAID" else "BẢN DỰ THẢO / CHỜ GIẢI NGÂN"
    )
    paid_date = period.paid_at.strftime("%d/%m/%Y %H:%M") if period.paid_at else "Chưa giải ngân"
    gross = item.base_salary + item.allowance + item.kpi_bonus
    deduct = item.penalty_amount + item.tax_insurance

    return f"""<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Phiếu Lương {item.payslip_code} - {agent.full_name}</title>
  <style>
    body {{ font-family: 'Segoe UI', Roboto, Arial, sans-serif; background: #f1f5f9; color: #0f172a; padding: 32px; }}
    .card {{ max-width: 780px; margin: 0 auto; background: #ffffff; border-radius: 16px; padding: 36px; box-shadow: 0 10px 30px rgba(15,23,42,0.08); border: 1px solid #e2e8f0; }}
    .header {{ display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1e40af; padding-bottom: 18px; margin-bottom: 24px; }}
    .company {{ font-size: 20px; font-weight: 800; color: #1e3a8a; }}
    .sub {{ font-size: 13px; color: #475569; margin-top: 4px; }}
    .badge {{ background: #dcfce7; color: #166534; font-weight: 700; font-size: 12px; padding: 6px 12px; border-radius: 999px; border: 1px solid #86efac; }}
    .info-grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 12px; background: #f8fafc; padding: 16px; border-radius: 12px; margin-bottom: 24px; font-size: 14px; }}
    table {{ width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 14px; }}
    th, td {{ padding: 12px 14px; border-bottom: 1px solid #e2e8f0; text-align: left; }}
    th {{ background: #eff6ff; color: #1e3a8a; font-weight: 700; }}
    .amt {{ text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; }}
    .net-row td {{ background: #1e3a8a; color: #ffffff; font-size: 16px; font-weight: 800; }}
    .signatures {{ display: grid; grid-template-columns: 1fr 1fr 1fr; text-align: center; margin-top: 32px; font-size: 13px; }}
    .sig-name {{ margin-top: 48px; font-weight: 700; color: #0f172a; }}
    @media print {{ body {{ background: #fff; padding: 0; }} .card {{ box-shadow: none; border: none; }} .no-print {{ display: none; }} }}
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div>
        <div class="company">CÔNG TY CỔ PHẦN LỮ HÀNH THÔNG MINH SMARTTRAVEL</div>
        <div class="sub">Hệ thống Quản trị Doanh nghiệp Tích hợp SmartTravel AI-ERP</div>
        <div class="sub">Mã phiếu lương: <strong>{item.payslip_code}</strong> | Kỳ lương: <strong>{period.month_key}</strong></div>
      </div>
      <div class="badge">{status_badge}</div>
    </div>

    <div class="info-grid">
      <div><strong>Họ và tên nhân sự:</strong> {agent.full_name}</div>
      <div><strong>Mã định danh:</strong> {agent.code}</div>
      <div><strong>Phòng ban:</strong> {agent.department_name}</div>
      <div><strong>Chức danh:</strong> {agent.title_label}</div>
      <div><strong>Ngày công thực tế:</strong> {item.work_days} / 26 công chuẩn</div>
      <div><strong>Thời gian giải ngân:</strong> {paid_date}</div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Khoản mục Thu nhập & Khấu trừ</th>
          <th>Diễn giải Công thức ERP</th>
          <th class="amt">Số tiền (VNĐ)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>1. Lương cơ bản theo ngày công</td>
          <td>Tính trên {item.work_days}/26 ngày công tiêu chuẩn</td>
          <td class="amt">+ {fmt_currency(item.base_salary)}</td>
        </tr>
        <tr>
          <td>2. Phụ cấp chức vụ & vận hành</td>
          <td>Phụ cấp cố định theo định biên phòng ban</td>
          <td class="amt">+ {fmt_currency(item.allowance)}</td>
        </tr>
        <tr>
          <td>3. Thưởng hiệu suất KPI tháng</td>
          <td>Đối chiếu khung thưởng Nội quy TP-01 / TP-02</td>
          <td class="amt">+ {fmt_currency(item.kpi_bonus)}</td>
        </tr>
        <tr>
          <td><strong>Tổng Thu nhập Gộp (Gross)</strong></td>
          <td><strong>(1) + (2) + (3)</strong></td>
          <td class="amt"><strong>{fmt_currency(gross)}</strong></td>
        </tr>
        <tr>
          <td>4. Phạt vi phạm Nội quy / SLA</td>
          <td>Đối chiếu biên bản tuân thủ Nội quy lao động</td>
          <td class="amt" style="color:#dc2626;">- {fmt_currency(item.penalty_amount)}</td>
        </tr>
        <tr>
          <td>5. Thuế TNCN & Bảo hiểm khấu trừ</td>
          <td>Khấu trừ định mức 8% lương cơ bản</td>
          <td class="amt" style="color:#dc2626;">- {fmt_currency(item.tax_insurance)}</td>
        </tr>
        <tr>
          <td><strong>Tổng Khoản trừ</strong></td>
          <td><strong>(4) + (5)</strong></td>
          <td class="amt" style="color:#dc2626;"><strong>- {fmt_currency(deduct)}</strong></td>
        </tr>
        <tr class="net-row">
          <td colspan="2">THỰC LĨNH NHẬN VỀ (NET SALARY) = GROSS - KHẤU TRỪ</td>
          <td class="amt">{fmt_currency(item.net_salary)}</td>
        </tr>
      </tbody>
    </table>

    <div class="signatures">
      <div>
        <div><strong>Lập biểu (Phòng Nhân sự)</strong></div>
        <div class="sig-name">{period.created_by}</div>
      </div>
      <div>
        <div><strong>Kiểm tra (Phó Giám đốc - COO)</strong></div>
        <div class="sig-name">{period.verified_by_coo or 'Huỳnh Tuấn Anh'}</div>
      </div>
      <div>
        <div><strong>Phê duyệt & Chi trả (Giám đốc - CEO)</strong></div>
        <div class="sig-name">{period.approved_by_ceo or 'Phạm Minh Dương'}</div>
      </div>
    </div>
  </div>
</body>
</html>"""
