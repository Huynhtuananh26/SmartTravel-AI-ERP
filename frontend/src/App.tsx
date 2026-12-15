import React, { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Building,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Landmark,
  Layers,
  Settings,
  Share2,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import { CommandBar } from './components/layout/CommandBar';
import { HeaderBar } from './components/layout/HeaderBar';
import { LiveOffice2D } from './components/office/LiveOffice2D';
import { LiveOffice3D } from './components/office/LiveOffice3D';
import { OfficeUnitPopup } from './components/office/OfficeUnitPopup';
import { WorkflowTimeline } from './components/office/WorkflowTimeline';
import { TaskOutputBoard } from './components/tasks/TaskOutputBoard';
import { CulturePolicies } from './components/hr/CulturePolicies';
import { AttendanceKPI } from './components/hr/AttendanceKPI';
import { PayrollWorkflow } from './components/payroll/PayrollWorkflow';
import { FinanceDashboard } from './components/finance/FinanceDashboard';
import { SystemSettings } from './components/settings/SystemSettings';
import { useRealtimeERP } from './hooks/useRealtimeERP';
import { useScreenRecorder } from './hooks/useScreenRecorder';
import { erpApi } from './services/api';
import { sound5D } from './services/sound5D';
import { AttendanceRecord, CompanyPolicyItem, TabKey, UserRole } from './types/erp';

const SAMPLE_DEPT_COMMANDS: Record<string, string> = {
  SALES: 'Thiết kế lịch trình & báo giá Tour Phú Quốc Đảo Ngọc 4 ngày 3 đêm cho đoàn 28 khách 4 sao',
  MARKETING: 'Viết bài quảng cáo Facebook Ads & lên kịch bản chiến dịch khuyến mãi Mùa Lễ Hội',
  OPS: 'Điều phối xe Hyundai Universe 45 chỗ, phân công HDV và kiểm tra quỹ phòng Resort 4 sao',
  HR: 'Tổng hợp chấm công 26 ngày chuẩn, kiểm tra tuân thủ Nội quy lao động và đánh giá KPI',
  FINANCE: 'Đối soát dòng tiền Thu - Chi tour, tính lợi nhuận ròng và kiểm tra thanh khoản Quỹ tiền mặt',
};

const AUTOPILOT_STEPS_LABELS = [
  { step: 1, label: '1. Giao việc 5 Phòng AI' },
  { step: 2, label: '2. Hoàn tất & Ghi thu Tour' },
  { step: 3, label: '3. Duyệt lương 3 cấp (HR→COO→CEO)' },
  { step: 4, label: '4. Trừ Quỹ & Báo cáo Discord' },
];

export function App() {
  const [role, setRole] = useState<UserRole>('COO');
  const [activeTab, setActiveTab] = useState<TabKey>('office');
  const [officeMode, setOfficeMode] = useState<'3D' | '2D'>('3D');
  const [inspectedUnitCode, setInspectedUnitCode] = useState<string | null>(null);
  const [taskDeptFilter, setTaskDeptFilter] = useState<string>('ALL');
  const [commandBusy, setCommandBusy] = useState(false);
  const [actionBanner, setActionBanner] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => sound5D.isEnabled());

  const [policies, setPolicies] = useState<CompanyPolicyItem[]>([]);
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);

  const handleAutoSwitchTab = useCallback((targetTab: TabKey) => {
    setActiveTab(targetTab);
  }, []);

  const {
    overview,
    sseConnected,
    autopilot,
    discordToast,
    dismissDiscordToast,
    showManualDiscordToast,
    dismissAutopilotBanner,
    refreshTick,
    payrollCelebrationSignal,
    triggerRefresh,
  } = useRealtimeERP(handleAutoSwitchTab);

  const {
    isRecording,
    recordingSeconds,
    includeMic,
    setIncludeMic,
    startRecording,
    stopRecording,
    recorderMessage,
    clearRecorderMessage,
  } = useScreenRecorder();

  const loadHrData = useCallback(async () => {
    try {
      const [polData, attData] = await Promise.all([
        erpApi.getPolicies(),
        erpApi.getAttendanceKPI(),
      ]);
      setPolicies(polData);
      setAttendances(attData);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadHrData();
  }, [loadHrData, refreshTick]);

  const handleToggleSound = useCallback(() => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sound5D.setEnabled(next);
  }, [soundEnabled]);

  // Tự động ẩn thông báo thao tác ngắn sau 5 giây
  useEffect(() => {
    if (!actionBanner) return;
    const t = window.setTimeout(() => setActionBanner(null), 5000);
    return () => window.clearTimeout(t);
  }, [actionBanner]);

  const handleExecuteCommand = async (
    commandText: string,
    source: 'VOICE' | 'QUICK_ACTION' | 'MANUAL'
  ) => {
    sound5D.playCommandBeep();
    setCommandBusy(true);
    try {
      const res = await erpApi.sendVoiceCommand(commandText, source, role);
      setActionBanner(res.message);
      sound5D.speakVietnamese(res.message);
      if (res.recommended_tab) {
        setActiveTab(res.recommended_tab as TabKey);
      }
      triggerRefresh();
    } catch (err: any) {
      setActionBanner(`Thông báo: ${err.message}`);
    } finally {
      setCommandBusy(false);
    }
  };

  const handleQuickAssignAgent = async (agentCode: string) => {
    sound5D.playCommandBeep();
    const sampleTitle = SAMPLE_DEPT_COMMANDS[agentCode] || 'Thực hiện nhiệm vụ chuyên môn phòng ban';
    setCommandBusy(true);
    try {
      const res = await erpApi.assignSingleTask(agentCode, sampleTitle, 'QUICK_ACTION', role);
      setActionBanner(res.message);
      triggerRefresh();
    } finally {
      setCommandBusy(false);
    }
  };

  const handleInspectAgentOutput = (agentCode: string) => {
    setTaskDeptFilter(agentCode);
    setActiveTab('tasks');
  };

  const handleResetOffice = async () => {
    await erpApi.resetAgentsStatus();
    triggerRefresh();
    setActionBanner('Đã đưa 5 bàn làm việc AI về trạng thái Sẵn sàng.');
  };

  const handleStartAutopilot = async () => {
    sound5D.playCommandBeep();
    try {
      setActiveTab('office');
      const res = await erpApi.startAutopilotDemo();
      setActionBanner(res.message);
      sound5D.speakVietnamese(
        'Bắt đầu kịch bản trình diễn tự động năm chiều SmartTravel AI E R P.'
      );
      triggerRefresh();
    } catch (err: any) {
      setActionBanner(err.message);
    }
  };

  const handleCustomAssignAgent = async (agentCode: string, customTitle: string) => {
    setCommandBusy(true);
    try {
      const res = await erpApi.assignSingleTask(agentCode, customTitle, 'MANUAL', role);
      setActionBanner(res.message);
      triggerRefresh();
    } finally {
      setCommandBusy(false);
    }
  };

  const navTabs: {
    key: TabKey;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[] = [
    {
      key: 'office',
      label: '1. Bản sao số 5D',
      Icon: Building,
      badge: overview?.task_counts?.processing ? `${overview.task_counts.processing} đang chạy` : '5D Live',
    },
    {
      key: 'tasks',
      label: '2. Sản phẩm 5 Phòng ban',
      Icon: ClipboardList,
      badge: overview?.task_counts?.completed ? `${overview.task_counts.completed}` : undefined,
    },
    {
      key: 'hr',
      label: '3. Nhân sự, Nội quy & Văn hóa',
      Icon: Users,
    },
    {
      key: 'payroll',
      label: '4. Bảng lương & Phiếu lương',
      Icon: Calculator,
      badge:
        overview?.latest_payroll?.approval_status === 'CEO_APPROVED_PAID'
          ? 'Đã chi'
          : overview?.latest_payroll?.approval_status === 'COO_VERIFIED'
          ? 'Chờ CEO'
          : 'Dự thảo',
    },
    {
      key: 'finance',
      label: '5. Tài chính - Kế toán',
      Icon: Landmark,
    },
    {
      key: 'settings',
      label: '6. Cấu hình AI & Discord',
      Icon: Settings,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Thanh Header Quản trị */}
      <HeaderBar
        overview={overview}
        role={role}
        onChangeRole={setRole}
        sseConnected={sseConnected}
        autopilotRunning={autopilot.running}
        onStartAutopilot={handleStartAutopilot}
        isRecording={isRecording}
        recordingSeconds={recordingSeconds}
        includeMic={includeMic}
        onToggleIncludeMic={setIncludeMic}
        onStartRecording={startRecording}
        onStopRecording={stopRecording}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
      />

      {/* Ràng buộc kỹ thuật #5: Banner Tiến trình 4 Bước nổi trên màn hình khi chạy Kịch bản Auto-Pilot */}
      {autopilot.step > 0 && (
        <div className="border-b border-indigo-300 bg-gradient-to-r from-indigo-950 via-violet-900 to-blue-950 text-white shadow-md">
          <div className="mx-auto max-w-[1440px] px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Sparkles
                  className={`h-5 w-5 text-amber-300 ${autopilot.running ? 'animate-spin' : ''}`}
                />
                <div>
                  <div className="text-xs font-extrabold tracking-wide text-amber-300">
                    {autopilot.title}
                  </div>
                  {autopilot.detail && (
                    <div className="text-[11px] text-indigo-100">{autopilot.detail}</div>
                  )}
                </div>
              </div>

              {!autopilot.running && (
                <button
                  type="button"
                  onClick={dismissAutopilotBanner}
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20"
                >
                  Đóng banner
                </button>
              )}
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {AUTOPILOT_STEPS_LABELS.map((item) => {
                const isDone =
                  autopilot.step > item.step || (!autopilot.running && autopilot.step === 4);
                const isCurrent = autopilot.running && autopilot.step === item.step;
                return (
                  <div
                    key={item.step}
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                      isCurrent
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : isDone
                        ? 'bg-emerald-500/30 text-emerald-200 ring-1 ring-emerald-400/40'
                        : 'bg-white/10 text-indigo-200'
                    }`}
                  >
                    {isDone && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />}
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Thanh Ra lệnh Giọng nói Tiếng Việt & Lệnh nhanh 1 chạm */}
      <CommandBar onExecuteCommand={handleExecuteCommand} busy={commandBusy} />

      {/* Thanh Điều hướng 6 Phân hệ ERP */}
      <nav className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] items-center gap-1.5 overflow-x-auto px-4 py-2">
          {navTabs.map((tab) => {
            const Icon = tab.Icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  if (tab.key === 'tasks') setTaskDeptFilter('ALL');
                  setActiveTab(tab.key);
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Khung Nội dung Chính */}
      <main className="mx-auto max-w-[1440px] px-4 py-5">
        {actionBanner && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-900 shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-blue-600" />
              <span>{actionBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionBanner(null)}
              className="text-blue-700 hover:text-blue-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {recorderMessage && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900 shadow-sm">
            <div className="flex items-center gap-2">
              <Video className="h-4 w-4 text-emerald-600" />
              <span>{recorderMessage}</span>
            </div>
            <button
              type="button"
              onClick={clearRecorderMessage}
              className="text-emerald-700 hover:text-emerald-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {activeTab === 'office' && (
          <div className="space-y-3">
            {/* Thanh tiêu đề & Nút chuyển nhanh Chế độ 3D <-> Chế độ 2D */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
                <span className="text-xs font-extrabold text-slate-900">
                  SmartTravel Metropolis &amp; HQ ({officeMode === '3D' ? 'Bản sao số Doanh nghiệp 5D Tương tác' : 'Sơ đồ Mặt bằng 2D Dự phòng'})
                </span>
              </div>

              <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setOfficeMode('3D')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition ${
                    officeMode === '3D'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Box className="h-3.5 w-3.5" />
                  <span>Thế giới 5D / 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOfficeMode('2D')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition ${
                    officeMode === '2D'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Chế độ 2D</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-8">
                {officeMode === '3D' ? (
                  <LiveOffice3D
                    overview={overview}
                    agents={overview?.agents || []}
                    attendances={attendances}
                    currentRole={role}
                    onChangeRole={setRole}
                    onQuickAssignAgent={handleQuickAssignAgent}
                    onCustomAssignAgent={handleCustomAssignAgent}
                    onExecuteCommand={handleExecuteCommand}
                    onOpenFullTasksTab={handleInspectAgentOutput}
                    onNavigatePayroll={() => setActiveTab('payroll')}
                    onResetOffice={handleResetOffice}
                    autopilotRunning={autopilot.running}
                    onStartAutopilot={handleStartAutopilot}
                    isRecording={isRecording}
                    recordingSeconds={recordingSeconds}
                    onStartRecording={startRecording}
                    onStopRecording={stopRecording}
                    soundEnabled={soundEnabled}
                    onToggleSound={handleToggleSound}
                    payrollCelebrationSignal={payrollCelebrationSignal}
                  />
                ) : (
                  <LiveOffice2D
                    agents={overview?.agents || []}
                    currentRole={role}
                    onQuickAssignAgent={handleQuickAssignAgent}
                    onInspectAgentOutput={(code) => setInspectedUnitCode(code)}
                    onResetOffice={handleResetOffice}
                  />
                )}
              </div>
              <div className="lg:col-span-4">
                <WorkflowTimeline logs={overview?.recent_logs || []} />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'tasks' && (
          <TaskOutputBoard
            initialFilter={taskDeptFilter}
            refreshTick={refreshTick}
            role={role}
            onTaskDispatched={triggerRefresh}
          />
        )}

        {activeTab === 'hr' && (
          <div className="space-y-5">
            <CulturePolicies
              policies={policies}
              role={role}
              onSwitchToCEO={() => setRole('CEO')}
              onUpdated={() => {
                loadHrData();
                triggerRefresh();
              }}
            />
            <AttendanceKPI
              records={attendances}
              role={role}
              onUpdated={() => {
                loadHrData();
                triggerRefresh();
              }}
            />
          </div>
        )}

        {activeTab === 'payroll' && (
          <PayrollWorkflow
            role={role}
            cashBalance={overview?.finance?.cash_balance ?? 625_000_000}
            refreshTick={refreshTick}
            onSwitchRole={setRole}
            onChanged={triggerRefresh}
          />
        )}

        {activeTab === 'finance' && (
          <FinanceDashboard
            role={role}
            refreshTick={refreshTick}
            onUpdated={triggerRefresh}
          />
        )}

        {activeTab === 'settings' && (
          <SystemSettings
            overview={overview}
            onSettingsSaved={triggerRefresh}
            onDiscordToast={showManualDiscordToast}
          />
        )}
      </main>

      {/* Popup chi tiết khi Click trực tiếp vào nhân vật / bàn làm việc 3D */}
      <OfficeUnitPopup
        agent={
          inspectedUnitCode
            ? (overview?.agents || []).find((a) => a.code === inspectedUnitCode) || null
            : null
        }
        currentRole={role}
        onClose={() => setInspectedUnitCode(null)}
        onQuickAssign={handleQuickAssignAgent}
        onCustomAssign={handleCustomAssignAgent}
        onOpenFullTasksTab={handleInspectAgentOutput}
        onSwitchRole={setRole}
        onNavigatePayroll={() => setActiveTab('payroll')}
      />

      {/* Ràng buộc kỹ thuật #5: Hộp thông báo nổi (Floating Toast) xác nhận Discord Webhook */}
      {discordToast && (
        <div className="fixed right-4 bottom-4 z-50 w-full max-w-md overflow-hidden rounded-2xl border border-slate-700 bg-[#1e1f22] text-white shadow-2xl">
          <div
            className="h-1.5 w-full"
            style={{ backgroundColor: discordToast.color_hex || '#4F46E5' }}
          />
          <div className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Share2 className="h-4 w-4 text-indigo-400" />
                <span className="text-xs font-extrabold uppercase tracking-wide text-indigo-300">
                  Thông báo Tích hợp Discord Webhook
                </span>
              </div>
              <button
                type="button"
                onClick={dismissDiscordToast}
                className="rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  discordToast.sent
                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                    : discordToast.simulated
                    ? 'bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/40'
                    : 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40'
                }`}
              >
                {discordToast.status_text}
              </span>
              <span className="text-[10px] text-slate-400">{discordToast.timestamp}</span>
            </div>

            <div className="mt-2 text-xs font-bold text-white">{discordToast.title}</div>
            <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-slate-300">
              {discordToast.summary}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
