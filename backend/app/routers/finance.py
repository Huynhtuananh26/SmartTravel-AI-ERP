from collections import defaultdict
from typing import Optional
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session
from app.config import now_vn
from app.database import SessionLocal, db_write_lock, get_db
from app.models import FinancialTransaction, SystemConfig
from app.schemas import FinanceTxCreateRequest
from app.services.discord_service import fmt_currency
from app.services.event_bus import event_bus

router = APIRouter(prefix="/finance", tags=["Finance Ledger, Cash Fund & Net Profit"])

CATEGORY_LABELS = {
    "OPENING_FUND": "Quỹ vốn điều hành đầu kỳ",
    "TOUR_REVENUE": "Doanh thu Hợp đồng Tour & MICE",
    "OPERATIONS_COST": "Chi phí Xe, Khách sạn & Vé tham quan",
    "MARKETING_COST": "Chi phí Quảng cáo & Truyền thông",
    "PAYROLL_EXPENSE": "Chi trả Bảng lương & Thưởng KPI",
}


@router.get("/summary")
def get_finance_summary(db: Session = Depends(get_db)):
    cash_cfg = db.query(SystemConfig).filter(SystemConfig.key == "cash_balance").first()
    cash_balance = float(cash_cfg.value) if cash_cfg and cash_cfg.value else 0.0

    txs = db.query(FinancialTransaction).order_by(FinancialTransaction.created_at.asc(), FinancialTransaction.id.asc()).all()
    opening_fund = sum(t.amount for t in txs if t.tx_type == "OPENING")
    total_income = sum(t.amount for t in txs if t.tx_type == "INCOME")
    total_expense = sum(t.amount for t in txs if t.tx_type == "EXPENSE")
    net_profit = total_income - total_expense

    expense_by_cat = defaultdict(float)
    for t in txs:
        if t.tx_type == "EXPENSE":
            expense_by_cat[t.category] += t.amount

    expense_breakdown = [
        {
            "category": cat,
            "label": CATEGORY_LABELS.get(cat, cat),
            "amount": amt,
        }
        for cat, amt in expense_by_cat.items()
    ]

    # Chuỗi biến động số dư và Thu - Chi phục vụ vẽ biểu đồ Recharts trực quan
    timeline_series = []
    cum_income = 0.0
    cum_expense = 0.0
    for idx, t in enumerate(txs):
        if t.tx_type == "INCOME":
            cum_income += t.amount
        elif t.tx_type == "EXPENSE":
            cum_expense += t.amount
        timeline_series.append(
            {
                "step": f"GD #{idx + 1}",
                "tx_code": t.tx_code,
                "date_label": t.created_at.strftime("%d/%m %H:%M") if t.created_at else "",
                "cash_balance": t.balance_after,
                "cum_income": cum_income,
                "cum_expense": cum_expense,
                "net_profit": cum_income - cum_expense,
            }
        )

    overview_bars = [
        {"name": "Tổng Doanh Thu", "amount": total_income, "fill": "#10B981"},
        {"name": "Tổng Chi Phí", "amount": total_expense, "fill": "#EF4444"},
        {"name": "Lợi Nhuận Ròng", "amount": net_profit, "fill": "#3B82F6"},
        {"name": "Quỹ Tiền Mặt", "amount": cash_balance, "fill": "#F59E0B"},
    ]

    return {
        "cash_balance": cash_balance,
        "opening_fund": opening_fund,
        "total_income": total_income,
        "total_expense": total_expense,
        "net_profit": net_profit,
        "expense_breakdown": expense_breakdown,
        "timeline_series": timeline_series,
        "overview_bars": overview_bars,
    }


@router.get("/transactions")
def list_financial_transactions(db: Session = Depends(get_db)):
    txs = db.query(FinancialTransaction).order_by(FinancialTransaction.id.desc()).limit(50).all()
    return [
        {
            "id": t.id,
            "tx_code": t.tx_code,
            "tx_type": t.tx_type,
            "category": t.category,
            "category_label": CATEGORY_LABELS.get(t.category, t.category),
            "amount": t.amount,
            "description": t.description,
            "reference_type": t.reference_type,
            "reference_id": t.reference_id,
            "approved_by": t.approved_by,
            "balance_after": t.balance_after,
            "created_at": t.created_at.isoformat() if t.created_at else None,
        }
        for t in txs
    ]


@router.post("/transactions")
async def create_manual_transaction(
    req: FinanceTxCreateRequest,
    x_user_role: Optional[str] = Header(default="COO"),
):
    t_type = req.tx_type.upper().strip()
    if t_type not in ("INCOME", "EXPENSE"):
        raise HTTPException(status_code=400, detail="Loại giao dịch phải là INCOME hoặc EXPENSE.")

    actor = "Giám đốc (CEO) Phạm Minh Dương" if (x_user_role or "").upper() == "CEO" else "Phó GĐ (COO) Huỳnh Tuấn Anh"

    async with db_write_lock:
        db = SessionLocal()
        try:
            cash_cfg = db.query(SystemConfig).filter(SystemConfig.key == "cash_balance").first()
            curr_cash = float(cash_cfg.value) if cash_cfg and cash_cfg.value else 0.0

            if t_type == "EXPENSE" and curr_cash < req.amount:
                raise HTTPException(
                    status_code=400,
                    detail=f"Quỹ tiền mặt hiện tại ({fmt_currency(curr_cash)}) không đủ để chi {fmt_currency(req.amount)}.",
                )

            new_cash = curr_cash + req.amount if t_type == "INCOME" else curr_cash - req.amount
            ts = now_vn()
            if cash_cfg:
                cash_cfg.value = str(new_cash)
                cash_cfg.updated_at = ts

            prefix = "PT" if t_type == "INCOME" else "PC"
            tx_code = f"{prefix}-{ts.strftime('%m%d-%H%M%S')}"
            tx = FinancialTransaction(
                tx_code=tx_code,
                tx_type=t_type,
                category=req.category.strip() or ("TOUR_REVENUE" if t_type == "INCOME" else "OPERATIONS_COST"),
                amount=req.amount,
                description=req.description.strip(),
                reference_type="MANUAL",
                approved_by=actor,
                balance_after=new_cash,
                created_at=ts,
            )
            db.add(tx)
            db.commit()
            db.refresh(tx)
            payload = {
                "id": tx.id,
                "tx_code": tx.tx_code,
                "tx_type": tx.tx_type,
                "amount": tx.amount,
                "balance_after": new_cash,
            }
        finally:
            db.close()

    await event_bus.broadcast("finance_updated", payload)
    return payload
