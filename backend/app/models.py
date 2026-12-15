from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from app.config import now_vn
from app.database import Base


class DepartmentAgent(Base):
    __tablename__ = "departments_agents"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    code = Column(String(30), unique=True, nullable=False, index=True)
    full_name = Column(String(100), nullable=False)
    department_name = Column(String(120), nullable=False)
    title_label = Column(String(120), nullable=False)
    role_type = Column(String(20), nullable=False)  # EXECUTIVE | AI_AGENT
    avatar_color = Column(String(20), nullable=False, default="#2563EB")
    status = Column(String(30), nullable=False, default="READY")  # READY | PROCESSING | PENDING_APPROVAL | COMPLETED
    progress = Column(Integer, nullable=False, default=0)
    current_task_title = Column(String(255), nullable=True)
    base_salary = Column(Float, nullable=False, default=15_000_000.0)
    allowance = Column(Float, nullable=False, default=2_500_000.0)
    sort_order = Column(Integer, nullable=False, default=1)

    tasks = relationship("Task", back_populates="agent", cascade="all, delete-orphan")
    attendances = relationship("AttendanceKPI", back_populates="agent", cascade="all, delete-orphan")
    payroll_items = relationship("PayrollItem", back_populates="agent", cascade="all, delete-orphan")


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    agent_id = Column(Integer, ForeignKey("departments_agents.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    command_source = Column(String(30), nullable=False, default="MANUAL")  # VOICE | QUICK_ACTION | MANUAL | AUTO_DEMO
    assigned_by = Column(String(100), nullable=False, default="Phó GĐ (COO) Huỳnh Tuấn Anh")
    workflow_stage = Column(String(30), nullable=False, default="INITIATED")  # INITIATED | ASSIGNED | MONITORING | REPORTED
    status = Column(String(30), nullable=False, default="READY")  # READY | PROCESSING | PENDING_APPROVAL | COMPLETED
    ai_mode_used = Column(String(30), nullable=False, default="SMART_SIMULATION")  # GEMINI_LIVE | SMART_SIMULATION
    result_summary = Column(Text, nullable=True)
    result_detail = Column(Text, nullable=True)
    financial_impact = Column(Float, nullable=False, default=0.0)
    created_at = Column(DateTime, nullable=False, default=now_vn)
    completed_at = Column(DateTime, nullable=True)

    agent = relationship("DepartmentAgent", back_populates="tasks")
    logs = relationship("TaskLog", back_populates="task", cascade="all, delete-orphan")


class TaskLog(Base):
    __tablename__ = "task_logs"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    task_id = Column(Integer, ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False)
    agent_code = Column(String(30), nullable=False)
    agent_name = Column(String(100), nullable=False)
    stage_code = Column(String(30), nullable=False)  # INITIATED | ASSIGNED | MONITORING | REPORTED
    stage_name = Column(String(60), nullable=False)  # Xuất việc | Giao việc | Kiểm soát | Báo cáo kết quả
    message = Column(Text, nullable=False)
    timestamp = Column(DateTime, nullable=False, default=now_vn)

    task = relationship("Task", back_populates="logs")


class AttendanceKPI(Base):
    __tablename__ = "attendance_kpi"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    agent_id = Column(Integer, ForeignKey("departments_agents.id", ondelete="CASCADE"), nullable=False)
    month_key = Column(String(7), nullable=False, index=True)  # YYYY-MM
    work_days = Column(Integer, nullable=False, default=26)
    standard_days = Column(Integer, nullable=False, default=26)
    tasks_completed = Column(Integer, nullable=False, default=12)
    kpi_score = Column(Float, nullable=False, default=95.0)
    kpi_bonus = Column(Float, nullable=False, default=2_000_000.0)
    rule_violations_count = Column(Integer, nullable=False, default=0)
    penalty_amount = Column(Float, nullable=False, default=0.0)
    violation_notes = Column(Text, nullable=True)

    agent = relationship("DepartmentAgent", back_populates="attendances")


class PayrollPeriod(Base):
    __tablename__ = "payroll_periods"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    month_key = Column(String(7), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    approval_status = Column(String(30), nullable=False, default="HR_DRAFT")  # HR_DRAFT | COO_VERIFIED | CEO_APPROVED_PAID
    total_gross = Column(Float, nullable=False, default=0.0)
    total_deductions = Column(Float, nullable=False, default=0.0)
    total_net_payout = Column(Float, nullable=False, default=0.0)
    created_by = Column(String(100), nullable=False, default="AI Vũ Thanh Hà (HR Agent)")
    created_at = Column(DateTime, nullable=False, default=now_vn)
    verified_by_coo = Column(String(100), nullable=True)
    verified_at = Column(DateTime, nullable=True)
    approved_by_ceo = Column(String(100), nullable=True)
    paid_at = Column(DateTime, nullable=True)

    items = relationship("PayrollItem", back_populates="payroll_period", cascade="all, delete-orphan")


class PayrollItem(Base):
    __tablename__ = "payroll_items"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    payroll_period_id = Column(Integer, ForeignKey("payroll_periods.id", ondelete="CASCADE"), nullable=False)
    agent_id = Column(Integer, ForeignKey("departments_agents.id", ondelete="CASCADE"), nullable=False)
    work_days = Column(Integer, nullable=False, default=26)
    base_salary = Column(Float, nullable=False, default=0.0)
    allowance = Column(Float, nullable=False, default=0.0)
    kpi_bonus = Column(Float, nullable=False, default=0.0)
    penalty_amount = Column(Float, nullable=False, default=0.0)
    tax_insurance = Column(Float, nullable=False, default=0.0)
    net_salary = Column(Float, nullable=False, default=0.0)
    payslip_code = Column(String(50), nullable=False)

    payroll_period = relationship("PayrollPeriod", back_populates="items")
    agent = relationship("DepartmentAgent", back_populates="payroll_items")


class FinancialTransaction(Base):
    __tablename__ = "financial_transactions"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    tx_code = Column(String(45), unique=True, nullable=False, index=True)
    tx_type = Column(String(15), nullable=False)  # INCOME | EXPENSE | OPENING
    category = Column(String(50), nullable=False)  # TOUR_REVENUE | PAYROLL_EXPENSE | MARKETING_COST | OPERATIONS_COST | OPENING_FUND
    amount = Column(Float, nullable=False)
    description = Column(Text, nullable=False)
    reference_type = Column(String(30), nullable=False, default="MANUAL")
    reference_id = Column(Integer, nullable=True)
    approved_by = Column(String(100), nullable=False)
    balance_after = Column(Float, nullable=False)
    created_at = Column(DateTime, nullable=False, default=now_vn)


class CompanyPolicy(Base):
    __tablename__ = "company_policies"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    section_type = Column(String(30), nullable=False, index=True)  # VISION | MISSION | CORE_VALUE | LABOR_RULE | REWARD_PENALTY_RULE
    code = Column(String(30), nullable=False)
    title = Column(String(200), nullable=False)
    content = Column(Text, nullable=False)
    amount_impact = Column(Float, nullable=False, default=0.0)
    issued_by = Column(String(100), nullable=False, default="Giám đốc (CEO) Phạm Minh Dương")
    updated_at = Column(DateTime, nullable=False, default=now_vn)


class SystemConfig(Base):
    __tablename__ = "system_configs"

    key = Column(String(80), primary_key=True)
    value = Column(Text, nullable=False, default="")
    updated_at = Column(DateTime, nullable=False, default=now_vn)
