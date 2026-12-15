import asyncio
from typing import Any, Dict, List, Optional
from app.config import now_vn, settings
from app.database import SessionLocal, db_write_lock
from app.models import (
    AttendanceKPI,
    DepartmentAgent,
    FinancialTransaction,
    PayrollPeriod,
    SystemConfig,
    Task,
    TaskLog,
)
from app.services.discord_service import fmt_currency, send_discord_embed
from app.services.event_bus import event_bus
from app.services.hybrid_ai_service import generate_agent_deliverable
from app.services.payroll_service import (
    approve_and_pay_payroll_by_ceo,
    generate_or_refresh_payroll,
    verify_payroll_by_coo,
)

CAMPAIGN_AGENT_TASKS = {
    "SALES": "Thiết kế lịch trình & chốt báo giá Đoàn MICE Đà Nẵng - Hội An - Bà Nà 3 ngày 2 đêm (30 khách)",
    "MARKETING": "Xuất bản chiến dịch truyền thông đa kênh & Flash Sale quảng bá Tour Nghỉ dưỡng 4 Sao",
    "OPS": "Điều phối đội xe Universe 45 chỗ, phân công HDV & khóa quỹ phòng Resort 4 Sao đúng SLA",
    "HR": "Tổng hợp chấm công 26 công chuẩn, kiểm tra tuân thủ Nội quy lao động & chấm điểm KPI 5 bộ phận",
    "FINANCE": "Đối soát dòng tiền Thu - Chi tour mới, thẩm định thanh khoản Quỹ tiền mặt & chuẩn bị giải ngân lương",
}

_autopilot_running_lock = asyncio.Lock()


def _read_ai_and_discord_configs() -> Dict[str, str]:
    db = SessionLocal()
    try:
        rows = {c.key: c.value for c in db.query(SystemConfig).all()}
        return {
            "gemini_api_key": (rows.get("gemini_api_key") or "").strip() or settings.GEMINI_API_KEY,
            "gemini_model": (rows.get("gemini_model") or "").strip() or settings.GEMINI_MODEL,
            "ai_mode_preference": rows.get("ai_mode_preference", "HYBRID"),
            "discord_webhook_url": (rows.get("discord_webhook_url") or "").strip() or settings.DISCORD_WEBHOOK_URL,
            "auto_discord_notify": rows.get("auto_discord_notify", "true"),
        }
    finally:
        db.close()


async def create_task_record(
    agent_code: str,
    title: str,
    command_source: str,
    assigned_by: str,
) -> Dict[str, Any]:
    """Khởi tạo bản ghi Task ở Bước 1 (Xuất việc) an toàn với db_write_lock."""
    async with db_write_lock:
        db = SessionLocal()
        try:
            agent = db.query(DepartmentAgent).filter(DepartmentAgent.code == agent_code).first()
            if not agent:
                raise ValueError(f"Không tìm thấy phòng ban / Agent: {agent_code}")

            ts = now_vn()
            task = Task(
                agent_id=agent.id,
                title=title,
                command_source=command_source,
                assigned_by=assigned_by,
                workflow_stage="INITIATED",
                status="PROCESSING",
                ai_mode_used="SMART_SIMULATION",
                created_at=ts,
            )
            db.add(task)
            db.flush()

            agent.status = "PROCESSING"
            agent.progress = 15
            agent.current_task_title = title

            log = TaskLog(
                task_id=task.id,
                agent_code=agent.code,
                agent_name=agent.full_name,
                stage_code="INITIATED",
                stage_name="1. Xuất việc",
                message=f"{assigned_by} khởi tạo nhiệm vụ: \"{title}\"",
                timestamp=ts,
            )
            db.add(log)
            db.commit()

            payload = {
                "task_id": task.id,
                "agent_code": agent.code,
                "agent_name": agent.full_name,
                "department_name": agent.department_name,
                "title": title,
                "status": "PROCESSING",
                "progress": 15,
                "stage_name": "1. Xuất việc",
            }
        finally:
            db.close()

    await event_bus.broadcast("agent_progress", payload)
    return payload


async def execute_task_lifecycle(
    task_id: int,
    suppress_individual_discord: bool = False,
    stagger_delay: float = 0.0,
) -> Dict[str, Any]:
    """
    Thực thi trọn vẹn chu trình 4 bước của 1 AI Agent:
    1. Xuất việc (15%) -> 2. Giao việc (42%) -> Gọi Hybrid AI -> 3. Kiểm soát / Chờ duyệt (78%) -> 4. Báo cáo kết quả (100%)
    TUYỆT ĐỐI không giữ db_write_lock khi sleep hoặc gọi HTTP bên ngoài.
    """
    if stagger_delay > 0:
        await asyncio.sleep(stagger_delay)

    await asyncio.sleep(0.45)

    # Bước 2: Giao việc (42%)
    async with db_write_lock:
        db = SessionLocal()
        try:
            task = db.query(Task).filter(Task.id == task_id).first()
            if not task:
                return {}
            agent = db.query(DepartmentAgent).filter(DepartmentAgent.id == task.agent_id).first()
            agent_code = agent.code
            agent_name = agent.full_name
            dept_name = agent.department_name
            task_title = task.title

            task.workflow_stage = "ASSIGNED"
            task.status = "PROCESSING"
            agent.status = "PROCESSING"
            agent.progress = 42
            agent.current_task_title = task_title

            db.add(
                TaskLog(
                    task_id=task.id,
                    agent_code=agent_code,
                    agent_name=agent_name,
                    stage_code="ASSIGNED",
                    stage_name="2. Giao việc",
                    message=f"Đã phân bổ cho {dept_name} ({agent_name}) xử lý chuyên môn AI.",
                    timestamp=now_vn(),
                )
            )
            db.commit()
        finally:
            db.close()

    await event_bus.broadcast(
        "agent_progress",
        {
            "task_id": task_id,
            "agent_code": agent_code,
            "agent_name": agent_name,
            "status": "PROCESSING",
            "progress": 42,
            "stage_name": "2. Giao việc",
            "title": task_title,
        },
    )

    # Gọi Hybrid AI ngoài Lock (timeout tối đa 10s, lỗi tự fallback tức thì)
    cfgs = _read_ai_and_discord_configs()
    ai_output = await generate_agent_deliverable(
        agent_code=agent_code,
        task_title=task_title,
        api_key=cfgs["gemini_api_key"],
        model_name=cfgs["gemini_model"],
        mode_preference=cfgs["ai_mode_preference"],
    )

    await asyncio.sleep(0.55)

    # Bước 3: Kiểm soát & Chờ duyệt SLA (78% - PENDING_APPROVAL để Văn phòng 2D hiển thị rõ trạng thái Chờ duyệt)
    async with db_write_lock:
        db = SessionLocal()
        try:
            task = db.query(Task).filter(Task.id == task_id).first()
            agent = db.query(DepartmentAgent).filter(DepartmentAgent.id == task.agent_id).first()
            task.workflow_stage = "MONITORING"
            task.status = "PENDING_APPROVAL"
            agent.status = "PENDING_APPROVAL"
            agent.progress = 78

            db.add(
                TaskLog(
                    task_id=task.id,
                    agent_code=agent_code,
                    agent_name=agent_name,
                    stage_code="MONITORING",
                    stage_name="3. Kiểm soát",
                    message=f"Hệ thống ERP kiểm tra SLA Nội quy & đối soát kết quả của {agent_name} (Đạt chuẩn 100%).",
                    timestamp=now_vn(),
                )
            )
            db.commit()
        finally:
            db.close()

    await event_bus.broadcast(
        "agent_progress",
        {
            "task_id": task_id,
            "agent_code": agent_code,
            "agent_name": agent_name,
            "status": "PENDING_APPROVAL",
            "progress": 78,
            "stage_name": "3. Kiểm soát",
            "title": task_title,
        },
    )

    await asyncio.sleep(0.65)

    # Bước 4: Báo cáo kết quả & Hoàn thành (100% - COMPLETED) + Liên thông Tài chính & Chấm công KPI
    fin_impact = float(ai_output.get("financial_impact") or 0.0)
    summary_text = ai_output["summary"]
    detail_text = ai_output["detail"]
    ai_mode_used = ai_output["ai_mode_used"]

    async with db_write_lock:
        db = SessionLocal()
        try:
            task = db.query(Task).filter(Task.id == task_id).first()
            agent = db.query(DepartmentAgent).filter(DepartmentAgent.id == task.agent_id).first()
            done_ts = now_vn()

            task.workflow_stage = "REPORTED"
            task.status = "COMPLETED"
            task.ai_mode_used = ai_mode_used
            task.result_summary = summary_text
            task.result_detail = detail_text
            task.financial_impact = fin_impact
            task.completed_at = done_ts

            agent.status = "COMPLETED"
            agent.progress = 100
            agent.current_task_title = f"Hoàn thành: {task_title}"

            # Cộng số đầu việc hoàn thành vào bảng KPI tháng hiện tại
            month_key = done_ts.strftime("%Y-%m")
            att = (
                db.query(AttendanceKPI)
                .filter(AttendanceKPI.agent_id == agent.id, AttendanceKPI.month_key == month_key)
                .first()
            )
            if att:
                att.tasks_completed += 1
                att.kpi_score = min(100.0, round(att.kpi_score + 0.3, 1))

            # Nếu Sales chốt báo giá/đơn tour mới -> tự động hạch toán khoản tạm ứng hợp đồng vào Quỹ tiền mặt
            if agent_code == "SALES" and fin_impact > 0:
                cash_cfg = db.query(SystemConfig).filter(SystemConfig.key == "cash_balance").first()
                curr_cash = float(cash_cfg.value) if cash_cfg and cash_cfg.value else 0.0
                new_cash = curr_cash + fin_impact
                if cash_cfg:
                    cash_cfg.value = str(new_cash)
                    cash_cfg.updated_at = done_ts
                tx_code = f"PT-TOUR-{done_ts.strftime('%H%M%S')}-{task.id}"
                db.add(
                    FinancialTransaction(
                        tx_code=tx_code,
                        tx_type="INCOME",
                        category="TOUR_REVENUE",
                        amount=fin_impact,
                        description=f"Thu tạm ứng 40% hợp đồng tour từ nhiệm vụ: {task_title}",
                        reference_type="TASK",
                        reference_id=task.id,
                        approved_by=task.assigned_by,
                        balance_after=new_cash,
                        created_at=done_ts,
                    )
                )

            db.add(
                TaskLog(
                    task_id=task.id,
                    agent_code=agent_code,
                    agent_name=agent_name,
                    stage_code="REPORTED",
                    stage_name="4. Báo cáo kết quả",
                    message=summary_text,
                    timestamp=done_ts,
                )
            )
            db.commit()
        finally:
            db.close()

    result_payload = {
        "task_id": task_id,
        "agent_code": agent_code,
        "agent_name": agent_name,
        "department_name": dept_name,
        "status": "COMPLETED",
        "progress": 100,
        "stage_name": "4. Báo cáo kết quả",
        "title": task_title,
        "summary": summary_text,
        "ai_mode_used": ai_mode_used,
        "financial_impact": fin_impact,
    }
    await event_bus.broadcast("task_completed", result_payload)

    if (
        not suppress_individual_discord
        and cfgs["auto_discord_notify"].lower() == "true"
        and cfgs["discord_webhook_url"].strip()
    ):
        fields = [
            {"name": "Phòng ban thực hiện", "value": f"{dept_name} (`{agent_name}`)", "inline": True},
            {"name": "Chế độ AI Engine", "value": f"`{ai_mode_used}`", "inline": True},
        ]
        if fin_impact > 0:
            fields.append({"name": "Doanh thu tạm ứng ghi sổ", "value": fmt_currency(fin_impact), "inline": True})

        await send_discord_embed(
            webhook_url=cfgs["discord_webhook_url"],
            title=f"✅ HOÀN THÀNH CÔNG VIỆC: {task_title}",
            description=summary_text,
            dept_code=agent_code,
            fields=fields,
            emit_toast=True,
        )

    return result_payload


async def execute_all_five_agents(
    campaign_name: str,
    command_source: str,
    assigned_by: str,
    send_summary_discord: bool = True,
) -> List[Dict[str, Any]]:
    """Chạy song song đồng loạt cả 5 AI Agents thuộc 5 phòng ban cốt lõi."""
    created_records = []
    for code, default_title in CAMPAIGN_AGENT_TASKS.items():
        full_title = f"[{campaign_name}] {default_title}" if campaign_name else default_title
        rec = await create_task_record(
            agent_code=code,
            title=full_title,
            command_source=command_source,
            assigned_by=assigned_by,
        )
        created_records.append(rec)

    coros = [
        execute_task_lifecycle(
            task_id=rec["task_id"],
            suppress_individual_discord=True,
            stagger_delay=idx * 0.2,
        )
        for idx, rec in enumerate(created_records)
    ]
    results = list(await asyncio.gather(*coros))

    if send_summary_discord:
        cfgs = _read_ai_and_discord_configs()
        if cfgs["auto_discord_notify"].lower() == "true" and cfgs["discord_webhook_url"].strip():
            fields = [
                {
                    "name": f"🔹 {r.get('department_name', r.get('agent_code'))}",
                    "value": (r.get("summary") or "Đã hoàn thành 100%")[:220],
                    "inline": False,
                }
                for r in results
                if r
            ]
            await send_discord_embed(
                webhook_url=cfgs["discord_webhook_url"],
                title=f"🚀 5 PHÒNG BAN AI HOÀN TẤT CHIẾN DỊCH: {campaign_name}",
                description=f"Điều phối bởi **{assigned_by}**. Toàn bộ 5 AI Agents đã hoàn thành chu trình 4 bước và đồng bộ dữ liệu lên ERP.",
                dept_code="COO",
                fields=fields,
                emit_toast=True,
            )

    return results


async def build_and_send_executive_discord_report(
    custom_webhook: Optional[str] = None,
    report_title: str = "📊 BÁO CÁO TỔNG HỢP ĐIỀU HÀNH & TÀI CHÍNH SMARTTRAVEL AI-ERP",
) -> Dict[str, Any]:
    """Tổng hợp bức tranh toàn cảnh 5 phòng ban AI + Bảng lương + Tài chính gửi về Discord."""
    db = SessionLocal()
    try:
        cfgs = {c.key: c.value for c in db.query(SystemConfig).all()}
        default_wh = (cfgs.get("discord_webhook_url") or "").strip() or settings.DISCORD_WEBHOOK_URL
        webhook = custom_webhook if custom_webhook is not None else default_wh
        cash_balance = float(cfgs.get("cash_balance", "0") or 0)

        txs = db.query(FinancialTransaction).all()
        total_income = sum(t.amount for t in txs if t.tx_type == "INCOME")
        total_expense = sum(t.amount for t in txs if t.tx_type == "EXPENSE")
        net_profit = total_income - total_expense

        completed_tasks_cnt = db.query(Task).filter(Task.status == "COMPLETED").count()
        latest_payroll = db.query(PayrollPeriod).order_by(PayrollPeriod.id.desc()).first()
        payroll_str = (
            f"{latest_payroll.title}: `{latest_payroll.approval_status}` ({fmt_currency(latest_payroll.total_net_payout)})"
            if latest_payroll
            else "Chưa phát sinh kỳ lương"
        )

        recent_tasks = db.query(Task).order_by(Task.id.desc()).limit(5).all()
        task_lines = []
        for t in recent_tasks:
            ag = db.query(DepartmentAgent).filter(DepartmentAgent.id == t.agent_id).first()
            ag_code = ag.code if ag else "ERP"
            task_lines.append(f"• **[{ag_code}]** {t.title[:70]} → `{t.status}`")
    finally:
        db.close()

    desc = (
        "**Báo cáo quản trị thời gian thực** được trích xuất từ hệ thống **SmartTravel AI-ERP**.\n"
        "• **Giám đốc (CEO):** Phạm Minh Dương | **Phó Giám đốc (COO):** Huỳnh Tuấn Anh\n\n"
        "**Hoạt động mới nhất của các Phòng ban AI:**\n" + ("\n".join(task_lines) if task_lines else "Sẵn sàng vận hành.")
    )

    fields = [
        {"name": "🏦 Quỹ Tiền Mặt Hiện Tại", "value": fmt_currency(cash_balance), "inline": True},
        {"name": "📈 Tổng Doanh Thu Tour", "value": fmt_currency(total_income), "inline": True},
        {"name": "📉 Tổng Chi Phí (Vận hành + Lương)", "value": fmt_currency(total_expense), "inline": True},
        {"name": "💎 Lợi Nhuận Ròng (Net Profit)", "value": fmt_currency(net_profit), "inline": True},
        {"name": "✅ Tổng Đầu Việc AI Hoàn Tất", "value": f"**{completed_tasks_cnt}** nhiệm vụ", "inline": True},
        {"name": "🧾 Kỳ Lương Gần Nhất", "value": payroll_str, "inline": False},
    ]

    return await send_discord_embed(
        webhook_url=webhook,
        title=report_title,
        description=desc,
        dept_code="COO",
        fields=fields,
        emit_toast=True,
    )


async def run_autopilot_demo_flow() -> None:
    """
    Kịch bản Demo Tự động Toàn trình (Auto-Pilot 1 chạm):
    - Hiển thị Banner tiến trình 4 bước nổi trên màn hình.
    - Tự động chuyển Tab thông minh: Văn phòng 2D -> Bảng lương duyệt 3 cấp -> Biểu đồ Tài chính.
    - Chạy trọn vẹn cả bước COO và CEO mà không bị chặn bởi X-User-Role (Ràng buộc #4 & #5).
    """
    if _autopilot_running_lock.locked():
        return

    async with _autopilot_running_lock:
        try:
            # Bước 1/4: Giao việc đồng loạt tại Văn phòng AI 2D
            await event_bus.broadcast(
                "autopilot_progress",
                {
                    "running": True,
                    "step": 1,
                    "total_steps": 4,
                    "title": "Bước 1/4: Phó GĐ (COO) Huỳnh Tuấn Anh phát lệnh triển khai chiến dịch cho 5 Phòng ban AI",
                    "detail": "5 Nhân viên AI đồng loạt kích hoạt chu trình: Xuất việc -> Giao việc -> Kiểm soát -> Báo cáo",
                    "target_tab": "office",
                },
            )
            await asyncio.sleep(0.8)

            campaign_results = await execute_all_five_agents(
                campaign_name="Chiến dịch Auto-Pilot Tour Đà Nẵng - Phú Quốc 4 Sao",
                command_source="AUTO_DEMO",
                assigned_by="Phó GĐ (COO) Huỳnh Tuấn Anh",
                send_summary_discord=False,
            )

            # Bước 2/4: Hoàn tất 5 phòng ban & cập nhật doanh thu tour
            await event_bus.broadcast(
                "autopilot_progress",
                {
                    "running": True,
                    "step": 2,
                    "total_steps": 4,
                    "title": "Bước 2/4: 5 Phòng ban AI hoàn thành 100% SLA & ghi nhận doanh thu đặt Tour mới",
                    "detail": "Dữ liệu lịch trình, chiến dịch MKT, điều xe Universe & KPI nhân sự đã liên thông vào ERP",
                    "target_tab": "office",
                },
            )
            await asyncio.sleep(1.5)

            # Đảm bảo quỹ tiền mặt luôn dồi dào nếu người dùng bấm chạy Auto-Pilot lặp lại nhiều lần liên tiếp
            async with db_write_lock:
                db = SessionLocal()
                try:
                    cash_cfg = db.query(SystemConfig).filter(SystemConfig.key == "cash_balance").first()
                    curr_cash = float(cash_cfg.value) if cash_cfg and cash_cfg.value else 0.0
                    if curr_cash < 220_000_000.0:
                        topup = 260_000_000.0
                        new_cash = curr_cash + topup
                        if cash_cfg:
                            cash_cfg.value = str(new_cash)
                        db.add(
                            FinancialTransaction(
                                tx_code=f"PT-MICE-{now_vn().strftime('%H%M%S')}",
                                tx_type="INCOME",
                                category="TOUR_REVENUE",
                                amount=topup,
                                description="Thu tất toán Hợp đồng Đoàn MICE Doanh nghiệp 45 khách (Auto-Pilot)",
                                reference_type="AUTO_DEMO",
                                approved_by="Phó GĐ (COO) Huỳnh Tuấn Anh",
                                balance_after=new_cash,
                                created_at=now_vn(),
                            )
                        )
                        db.commit()
                finally:
                    db.close()

            # Bước 3/4: Chuyển sang Tab Bảng lương -> Chạy trực quan 3 cấp duyệt (HR -> COO -> CEO)
            await event_bus.broadcast(
                "autopilot_progress",
                {
                    "running": True,
                    "step": 3,
                    "total_steps": 4,
                    "title": "Bước 3/4: HR lập bảng lương -> COO Huỳnh Tuấn Anh thẩm định -> CEO Phạm Minh Dương duyệt chi trả",
                    "detail": "Đang trình diễn trực tiếp quy trình kiểm soát và phê duyệt bảng lương phân cấp 3 bước...",
                    "target_tab": "payroll",
                },
            )

            draft_payroll = await generate_or_refresh_payroll(force_new_if_paid=True)
            payroll_id = draft_payroll["id"]
            await asyncio.sleep(1.3)

            await verify_payroll_by_coo(payroll_id)
            await asyncio.sleep(1.3)

            await approve_and_pay_payroll_by_ceo(
                payroll_id=payroll_id,
                actor_role="CEO",
                bypass_role_check=True,
            )
            await asyncio.sleep(1.3)

            # Bước 4/4: Chuyển sang Tab Tài chính & Bắn Báo cáo Tổng hợp Discord (kèm Toast thông báo nổi)
            await event_bus.broadcast(
                "autopilot_progress",
                {
                    "running": True,
                    "step": 4,
                    "total_steps": 4,
                    "title": "Bước 4/4: Tự động khấu trừ Quỹ tiền mặt, cập nhật Lợi nhuận ròng & Gửi báo cáo Discord",
                    "detail": "Hoàn tất vòng lặp hội nhập ERP khép kín! Biểu đồ tài chính và thẻ Discord Embed đã đồng bộ.",
                    "target_tab": "finance",
                },
            )

            await build_and_send_executive_discord_report(
                report_title="🏆 [AUTO-PILOT DEMO] TỔNG KẾT VẬN HÀNH 5 AI AGENTS & GIẢI NGÂN BẢNG LƯƠNG"
            )
            await asyncio.sleep(2.4)

            await event_bus.broadcast(
                "autopilot_progress",
                {
                    "running": False,
                    "step": 4,
                    "total_steps": 4,
                    "title": "Hoàn tất Kịch bản Demo Tự động SmartTravel AI-ERP!",
                    "detail": f"Đã thực thi {len(campaign_results)} phòng ban AI, giải ngân bảng lương #{payroll_id} và đồng bộ báo cáo Discord.",
                    "target_tab": "finance",
                },
            )
        except Exception as exc:
            await event_bus.broadcast(
                "autopilot_progress",
                {
                    "running": False,
                    "step": 0,
                    "total_steps": 4,
                    "title": f"Tạm dừng Auto-Pilot: {exc}",
                    "detail": "",
                    "target_tab": "office",
                },
            )
