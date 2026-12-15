export type UserRole = 'COO' | 'CEO';

export type TabKey = 'office' | 'tasks' | 'hr' | 'payroll' | 'finance' | 'settings';

export type AgentStatus = 'READY' | 'PROCESSING' | 'PENDING_APPROVAL' | 'COMPLETED';

export interface AgentInfo {
  id: number;
  code: string;
  full_name: string;
  department_name: string;
  title_label: string;
  role_type: 'EXECUTIVE' | 'AI_AGENT';
  avatar_color: string;
  status: AgentStatus;
  progress: number;
  current_task_title: string | null;
  base_salary: number;
  allowance: number;
}

export interface TaskLogItem {
  id: number;
  task_id?: number;
  agent_code?: string;
  agent_name?: string;
  stage_code: string;
  stage_name: string;
  message: string;
  timestamp: string | null;
}

export interface TaskRecord {
  id: number;
  agent_id: number;
  agent_code: string;
  agent_name: string;
  department_name: string;
  avatar_color: string;
  title: string;
  command_source: string;
  assigned_by: string;
  workflow_stage: string;
  status: AgentStatus;
  ai_mode_used: 'GEMINI_LIVE' | 'SMART_SIMULATION';
  result_summary: string | null;
  result_detail: string | null;
  financial_impact: number;
  created_at: string | null;
  completed_at: string | null;
  logs: TaskLogItem[];
}

export interface AutopilotState {
  running: boolean;
  step: number;
  total_steps: number;
  title: string;
  detail: string;
  target_tab: TabKey;
  updated_at?: string;
}

export interface DiscordToastData {
  sent: boolean;
  simulated: boolean;
  http_status: number;
  status_text: string;
  title: string;
  summary: string;
  color_hex: string;
  timestamp: string;
}

export interface DashboardOverview {
  company_name: string;
  active_ai_mode: 'GEMINI_LIVE' | 'SMART_SIMULATION';
  gemini_model: string;
  has_discord_webhook: boolean;
  finance: {
    cash_balance: number;
    total_income: number;
    total_expense: number;
    net_profit: number;
  };
  task_counts: {
    completed: number;
    processing: number;
  };
  latest_payroll: {
    id: number;
    month_key: string;
    title: string;
    approval_status: 'HR_DRAFT' | 'COO_VERIFIED' | 'CEO_APPROVED_PAID';
    total_net_payout: number;
  } | null;
  agents: AgentInfo[];
  recent_logs: TaskLogItem[];
  autopilot: AutopilotState;
  last_discord_toast: DiscordToastData | null;
}

export interface CompanyPolicyItem {
  id: number;
  section_type: 'VISION' | 'MISSION' | 'CORE_VALUE' | 'LABOR_RULE' | 'REWARD_PENALTY_RULE';
  code: string;
  title: string;
  content: string;
  amount_impact: number;
  issued_by: string;
  updated_at: string | null;
}

export interface AttendanceRecord {
  id: number;
  agent_id: number;
  agent_code: string;
  full_name: string;
  department_name: string;
  title_label: string;
  role_type: 'EXECUTIVE' | 'AI_AGENT';
  avatar_color: string;
  base_salary: number;
  allowance: number;
  month_key: string;
  work_days: number;
  standard_days: number;
  tasks_completed: number;
  kpi_score: number;
  kpi_bonus: number;
  rule_violations_count: number;
  penalty_amount: number;
  violation_notes: string | null;
}

export interface PayrollItemRecord {
  id: number;
  agent_id: number;
  agent_code: string;
  full_name: string;
  department_name: string;
  title_label: string;
  role_type: string;
  avatar_color: string;
  work_days: number;
  base_salary: number;
  allowance: number;
  kpi_bonus: number;
  penalty_amount: number;
  tax_insurance: number;
  net_salary: number;
  payslip_code: string;
}

export interface PayrollPeriodRecord {
  id: number;
  month_key: string;
  title: string;
  approval_status: 'HR_DRAFT' | 'COO_VERIFIED' | 'CEO_APPROVED_PAID';
  total_gross: number;
  total_deductions: number;
  total_net_payout: number;
  created_by: string;
  created_at: string | null;
  verified_by_coo: string | null;
  verified_at: string | null;
  approved_by_ceo: string | null;
  paid_at: string | null;
  items: PayrollItemRecord[];
  cash_balance_before?: number;
  cash_balance_after?: number;
  transaction_code?: string;
}

export interface PayslipDetail {
  payslip_code: string;
  month_key: string;
  approval_status: string;
  paid_at: string | null;
  full_name: string;
  department_name: string;
  title_label: string;
  work_days: number;
  base_salary: number;
  allowance: number;
  kpi_bonus: number;
  penalty_amount: number;
  tax_insurance: number;
  net_salary: number;
  verified_by_coo: string;
  approved_by_ceo: string;
  html: string;
}

export interface FinanceSummary {
  cash_balance: number;
  opening_fund: number;
  total_income: number;
  total_expense: number;
  net_profit: number;
  expense_breakdown: { category: string; label: string; amount: number }[];
  timeline_series: {
    step: string;
    tx_code: string;
    date_label: string;
    cash_balance: number;
    cum_income: number;
    cum_expense: number;
    net_profit: number;
  }[];
  overview_bars: { name: string; amount: number; fill: string }[];
}

export interface FinanceTransaction {
  id: number;
  tx_code: string;
  tx_type: 'OPENING' | 'INCOME' | 'EXPENSE';
  category: string;
  category_label: string;
  amount: number;
  description: string;
  reference_type: string;
  reference_id: number | null;
  approved_by: string;
  balance_after: number;
  created_at: string | null;
}

export interface SystemSettingsData {
  company_name: string;
  has_gemini_key: boolean;
  gemini_key_masked: string;
  gemini_model: string;
  ai_mode_preference: 'HYBRID' | 'SIMULATION_ONLY';
  active_ai_mode: 'GEMINI_LIVE' | 'SMART_SIMULATION';
  has_discord_webhook: boolean;
  discord_webhook_url: string;
  auto_discord_notify: boolean;
}
