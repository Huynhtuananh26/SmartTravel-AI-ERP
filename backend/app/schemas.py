from typing import List, Optional
from pydantic import BaseModel, Field


class VoiceCommandRequest(BaseModel):
    transcript: str = Field(..., min_length=1, description="Câu lệnh giọng nói hoặc lệnh nhanh tiếng Việt")
    source: str = Field(default="VOICE", description="VOICE | QUICK_ACTION | MANUAL")


class AssignTaskRequest(BaseModel):
    agent_code: str = Field(..., description="SALES | MARKETING | OPS | HR | FINANCE")
    title: str = Field(..., min_length=2)
    source: str = Field(default="MANUAL")


class AssignAllRequest(BaseModel):
    campaign_name: str = Field(
        default="Chiến dịch Cao điểm Du lịch Nghỉ dưỡng & MICE Toàn quốc",
        description="Tên chiến dịch giao đồng loạt cho 5 phòng ban AI",
    )
    source: str = Field(default="QUICK_ACTION")


class PolicyUpdateRequest(BaseModel):
    title: str = Field(..., min_length=2)
    content: str = Field(..., min_length=5)
    amount_impact: float = Field(default=0.0)


class PolicyCreateRequest(BaseModel):
    section_type: str = Field(default="LABOR_RULE")
    code: str = Field(..., min_length=2)
    title: str = Field(..., min_length=2)
    content: str = Field(..., min_length=5)
    amount_impact: float = Field(default=0.0)


class AttendanceAdjustRequest(BaseModel):
    agent_id: int
    adjust_type: str = Field(..., description="BONUS | PENALTY")
    amount: float = Field(..., gt=0)
    reason: str = Field(..., min_length=3)
    kpi_delta: float = Field(default=0.0)


class PayrollGenerateRequest(BaseModel):
    month_key: Optional[str] = None
    force_recalculate: bool = True


class FinanceTxCreateRequest(BaseModel):
    tx_type: str = Field(..., description="INCOME | EXPENSE")
    category: str = Field(default="TOUR_REVENUE")
    amount: float = Field(..., gt=0)
    description: str = Field(..., min_length=3)


class SettingsUpdateRequest(BaseModel):
    gemini_api_key: Optional[str] = None
    gemini_model: Optional[str] = None
    ai_mode_preference: Optional[str] = None  # HYBRID | SIMULATION_ONLY
    discord_webhook_url: Optional[str] = None
    auto_discord_notify: Optional[bool] = None


class DiscordTestRequest(BaseModel):
    webhook_url: Optional[str] = None


class DiscordReportRequest(BaseModel):
    report_type: str = Field(default="EXECUTIVE_SUMMARY", description="EXECUTIVE_SUMMARY | PAYROLL_FINANCE | TASKS")
