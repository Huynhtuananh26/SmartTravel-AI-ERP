import {
  AttendanceRecord,
  CompanyPolicyItem,
  DashboardOverview,
  DiscordToastData,
  FinanceSummary,
  FinanceTransaction,
  PayrollPeriodRecord,
  PayslipDetail,
  SystemSettingsData,
  TaskRecord,
  UserRole,
} from '../types/erp';

const rawBase = import.meta.env.VITE_API_BASE_URL;
export const API_BASE_URL = (rawBase !== undefined ? rawBase : 'http://localhost:8100').replace(/\/$/, '');
export const API_V1 = `${API_BASE_URL}/api/v1`;

export function formatVND(amount: number | undefined | null): string {
  const safe = Number(amount || 0);
  return new Intl.NumberFormat('vi-VN').format(Math.round(safe)) + ' ₫';
}

export function formatDateTimeVN(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

async function requestJSON<T>(
  path: string,
  options: RequestInit = {},
  role: UserRole = 'COO'
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-User-Role': role,
    ...((options.headers as Record<string, string>) || {}),
  };

  const resp = await fetch(`${API_V1}${path}`, {
    ...options,
    headers,
  });

  if (!resp.ok) {
    let errDetail = `Lỗi HTTP ${resp.status}`;
    try {
      const body = await resp.json();
      if (body?.detail) errDetail = body.detail;
    } catch {
      // ignore json parse failure
    }
    throw new Error(errDetail);
  }
  return resp.json() as Promise<T>;
}

export const erpApi = {
  getOverview: () => requestJSON<DashboardOverview>('/dashboard/overview'),

  getTasks: (agentCode = 'ALL') =>
    requestJSON<TaskRecord[]>(`/tasks?agent_code=${encodeURIComponent(agentCode)}`),

  sendVoiceCommand: (transcript: string, source: string, role: UserRole) =>
    requestJSON<{
      ok: boolean;
      intent: string;
      explanation: string;
      message: string;
      recommended_tab?: string;
    }>(
      '/tasks/voice-command',
      {
        method: 'POST',
        body: JSON.stringify({ transcript, source }),
      },
      role
    ),

  assignSingleTask: (agent_code: string, title: string, source: string, role: UserRole) =>
    requestJSON<{ ok: boolean; message: string }>(
      '/tasks/assign',
      {
        method: 'POST',
        body: JSON.stringify({ agent_code, title, source }),
      },
      role
    ),

  assignAllTasks: (campaign_name: string, source: string, role: UserRole) =>
    requestJSON<{ ok: boolean; message: string }>(
      '/tasks/assign-all',
      {
        method: 'POST',
        body: JSON.stringify({ campaign_name, source }),
      },
      role
    ),

  resetAgentsStatus: () =>
    requestJSON<{ ok: boolean; message: string }>('/agents/reset-status', { method: 'POST' }),

  getPolicies: () => requestJSON<CompanyPolicyItem[]>('/hr/policies'),

  updatePolicy: (
    id: number,
    payload: { title: string; content: string; amount_impact: number },
    role: UserRole
  ) =>
    requestJSON<CompanyPolicyItem>(
      `/hr/policies/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      role
    ),

  createPolicy: (
    payload: {
      section_type: string;
      code: string;
      title: string;
      content: string;
      amount_impact: number;
    },
    role: UserRole
  ) =>
    requestJSON<CompanyPolicyItem>(
      '/hr/policies',
      { method: 'POST', body: JSON.stringify(payload) },
      role
    ),

  getAttendanceKPI: () => requestJSON<AttendanceRecord[]>('/hr/attendance-kpi'),

  adjustAttendanceKPI: (
    payload: {
      agent_id: number;
      adjust_type: 'BONUS' | 'PENALTY';
      amount: number;
      reason: string;
    },
    role: UserRole
  ) =>
    requestJSON<{ ok: boolean; message: string }>(
      '/hr/attendance-kpi/adjust',
      { method: 'POST', body: JSON.stringify(payload) },
      role
    ),

  getPayrolls: () => requestJSON<PayrollPeriodRecord[]>('/payroll'),

  generatePayroll: (force_recalculate = false) =>
    requestJSON<PayrollPeriodRecord>('/payroll/generate', {
      method: 'POST',
      body: JSON.stringify({ force_recalculate }),
    }),

  cooVerifyPayroll: (payrollId: number, role: UserRole) =>
    requestJSON<PayrollPeriodRecord>(
      `/payroll/${payrollId}/coo-verify`,
      { method: 'POST' },
      role
    ),

  ceoApprovePayroll: (payrollId: number, role: UserRole) =>
    requestJSON<PayrollPeriodRecord>(
      `/payroll/${payrollId}/ceo-approve`,
      { method: 'POST' },
      role
    ),

  getPayslip: (payrollId: number, itemId: number) =>
    requestJSON<PayslipDetail>(`/payroll/${payrollId}/payslip/${itemId}`),

  getPayslipDownloadUrl: (payrollId: number, itemId: number) =>
    `${API_V1}/payroll/${payrollId}/payslip/${itemId}?download=1`,

  getFinanceSummary: () => requestJSON<FinanceSummary>('/finance/summary'),

  getTransactions: () => requestJSON<FinanceTransaction[]>('/finance/transactions'),

  createTransaction: (
    payload: { tx_type: 'INCOME' | 'EXPENSE'; category: string; amount: number; description: string },
    role: UserRole
  ) =>
    requestJSON<{ id: number; tx_code: string; balance_after: number }>(
      '/finance/transactions',
      { method: 'POST', body: JSON.stringify(payload) },
      role
    ),

  getSettings: () => requestJSON<SystemSettingsData>('/settings'),

  updateSettings: (payload: Partial<SystemSettingsData> & { gemini_api_key?: string }) =>
    requestJSON<SystemSettingsData>('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  testDiscordWebhook: (webhook_url?: string) =>
    requestJSON<DiscordToastData>('/integrations/discord/test', {
      method: 'POST',
      body: JSON.stringify({ webhook_url }),
    }),

  sendDiscordReport: () =>
    requestJSON<DiscordToastData>('/integrations/discord/report', {
      method: 'POST',
      body: JSON.stringify({ report_type: 'EXECUTIVE_SUMMARY' }),
    }),

  startAutopilotDemo: () =>
    requestJSON<{ ok: boolean; already_running: boolean; message: string }>('/demo/autopilot', {
      method: 'POST',
    }),

  resetDemoData: () =>
    requestJSON<{ seeded: boolean; message: string }>('/demo/reset', {
      method: 'POST',
    }),
};
