import React from 'react';
import {
  ArrowRight,
  Briefcase,
  Bus,
  Calculator,
  CheckCircle2,
  Clock,
  Crown,
  Eye,
  Loader2,
  Megaphone,
  Play,
  RotateCcw,
  ShieldAlert,
  UserCog,
  Users,
} from 'lucide-react';
import { AgentInfo, AgentStatus, UserRole } from '../../types/erp';

interface LiveOffice2DProps {
  agents: AgentInfo[];
  currentRole: UserRole;
  onQuickAssignAgent: (agentCode: string) => void;
  onInspectAgentOutput: (agentCode: string) => void;
  onResetOffice: () => void;
}

const DEPT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  SALES: Briefcase,
  MARKETING: Megaphone,
  OPS: Bus,
  HR: Users,
  FINANCE: Calculator,
};

const SAMPLE_PROMPT_HINT: Record<string, string> = {
  SALES: 'Thiết kế tour & tính báo giá',
  MARKETING: 'Viết bài Ads & kịch bản khuyến mãi',
  OPS: 'Điều xe Universe, HDV & giữ phòng',
  HR: 'Chấm công, rà soát nội quy & KPI',
  FINANCE: 'Hạch toán Thu - Chi & đối soát quỹ',
};

function getStatusMeta(status: AgentStatus) {
  switch (status) {
    case 'PROCESSING':
      return {
        label: 'Đang xử lý',
        badgeClass: 'bg-blue-100 text-blue-800 ring-1 ring-blue-300',
        barClass: 'bg-gradient-to-r from-blue-500 to-indigo-600',
        cardRing: 'ring-2 ring-blue-400 shadow-lg shadow-blue-500/10',
        Icon: Loader2,
        spin: true,
      };
    case 'PENDING_APPROVAL':
      return {
        label: 'Chờ duyệt SLA',
        badgeClass: 'bg-amber-100 text-amber-800 ring-1 ring-amber-300',
        barClass: 'bg-gradient-to-r from-amber-500 to-orange-500',
        cardRing: 'ring-2 ring-amber-400 shadow-lg shadow-amber-500/10',
        Icon: ShieldAlert,
        spin: false,
      };
    case 'COMPLETED':
      return {
        label: 'Hoàn thành',
        badgeClass: 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300',
        barClass: 'bg-gradient-to-r from-emerald-500 to-teal-600',
        cardRing: 'ring-1 ring-emerald-300 bg-emerald-50/20',
        Icon: CheckCircle2,
        spin: false,
      };
    default:
      return {
        label: 'Sẵn sàng',
        badgeClass: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
        barClass: 'bg-slate-300',
        cardRing: 'border-slate-200',
        Icon: Clock,
        spin: false,
      };
  }
}

export const LiveOffice2D: React.FC<LiveOffice2DProps> = ({
  agents,
  currentRole,
  onQuickAssignAgent,
  onInspectAgentOutput,
  onResetOffice,
}) => {
  const executives = agents.filter((a) => a.role_type === 'EXECUTIVE');
  const aiAgents = agents.filter((a) => a.role_type === 'AI_AGENT');
  const activeCount = aiAgents.filter(
    (a) => a.status === 'PROCESSING' || a.status === 'PENDING_APPROVAL'
  ).length;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Tiêu đề Mặt bằng Văn phòng AI 2D */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <h2 className="text-base font-bold text-slate-900">
              Mặt bằng Văn phòng AI Trực quan 2D — Trụ sở SmartTravel
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Mô phỏng vận hành thời gian thực: Ban Giám đốc điều hành &amp; 5 Phòng ban AI liên thông dữ liệu ERP
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 text-[11px] font-medium text-slate-500 sm:flex">
            <span className="rounded-md bg-slate-100 px-2 py-0.5">Sẵn sàng</span>
            <ArrowRight className="h-3 w-3" />
            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-blue-700">Đang xử lý</span>
            <ArrowRight className="h-3 w-3" />
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-amber-700">Chờ duyệt</span>
            <ArrowRight className="h-3 w-3" />
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700">Hoàn thành</span>
          </div>
          <button
            type="button"
            onClick={onResetOffice}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
            title="Đặt lại trạng thái hiển thị của 5 bàn làm việc AI về Sẵn sàng"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Đặt lại bàn AI</span>
          </button>
        </div>
      </div>

      {/* Sơ đồ kiến trúc không gian 2D */}
      <div
        className="rounded-2xl border border-slate-200 p-4"
        style={{
          backgroundImage:
            'radial-gradient(#cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #f8fafc, #f1f5f9)',
          backgroundSize: '20px 20px, 100% 100%',
        }}
      >
        {/* TẦNG ĐIỀU HÀNH BAN GIÁM ĐỐC */}
        <div className="mb-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="rounded-md bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Khu Điều Hành Ban Giám Đốc (Executive Suite)
            </span>
            <span className="text-[11px] font-semibold text-slate-600">
              {activeCount > 0
                ? `⚡ Đang đồng bộ dữ liệu trực tiếp với ${activeCount} phòng ban AI`
                : 'Hệ thống Bus tích hợp ERP sẵn sàng 100%'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {executives.map((exec) => {
              const isCurrentActor = exec.code === currentRole;
              const isCEO = exec.code === 'CEO';
              return (
                <div
                  key={exec.id}
                  className={`relative overflow-hidden rounded-xl border bg-white p-3.5 transition ${
                    isCurrentActor
                      ? isCEO
                        ? 'border-red-400 ring-2 ring-red-500/20 shadow-md'
                        : 'border-indigo-400 ring-2 ring-indigo-500/20 shadow-md'
                      : 'border-slate-200 opacity-90'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                        style={{ backgroundColor: exec.avatar_color }}
                      >
                        {isCEO ? <Crown className="h-5 w-5" /> : <UserCog className="h-5 w-5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">{exec.full_name}</span>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                            style={{ backgroundColor: exec.avatar_color }}
                          >
                            {exec.title_label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">{exec.current_task_title}</p>
                      </div>
                    </div>
                    {isCurrentActor && (
                      <span className="shrink-0 rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
                        ● Đang điều hành
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* TRỤC BUS TÍCH HỢP ERP (ERP DATA BUS CONNECTOR) */}
        <div className="my-3 flex items-center justify-center gap-2">
          <div
            className={`h-0.5 flex-1 rounded-full transition-all ${
              activeCount > 0
                ? 'bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500'
                : 'bg-slate-300'
            }`}
          />
          <div
            className={`rounded-full border px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              activeCount > 0
                ? 'border-blue-300 bg-blue-600 text-white shadow-sm'
                : 'border-slate-300 bg-white text-slate-600'
            }`}
          >
            Trục Tích Hợp Dữ Liệu Nội Bộ AI-ERP Bus
          </div>
          <div
            className={`h-0.5 flex-1 rounded-full transition-all ${
              activeCount > 0
                ? 'bg-gradient-to-r from-emerald-500 via-indigo-500 to-blue-500'
                : 'bg-slate-300'
            }`}
          />
        </div>

        {/* SÀN LÀM VIỆC 5 PHÒNG BAN AI CỐT LÕI */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="rounded-md bg-blue-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Khu Tác Nghiệp 5 Phòng Ban AI Chuyên Trách (Core ERP Departments)
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {aiAgents.map((agent) => {
              const DeptIcon = DEPT_ICONS[agent.code] || Briefcase;
              const meta = getStatusMeta(agent.status);
              const StatusIcon = meta.Icon;
              const isBusy =
                agent.status === 'PROCESSING' || agent.status === 'PENDING_APPROVAL';

              return (
                <div
                  key={agent.id}
                  className={`group relative flex flex-col justify-between rounded-xl border bg-white p-4 transition-all duration-300 ${meta.cardRing}`}
                >
                  {/* Dải màu định danh phòng ban */}
                  <div
                    className="absolute inset-x-0 top-0 h-1.5 rounded-t-xl"
                    style={{ backgroundColor: agent.avatar_color }}
                  />

                  <div>
                    {/* Header phòng ban & Trạng thái */}
                    <div className="mt-1 flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="relative">
                          {isBusy && (
                            <span
                              className="animate-pulse-ring absolute inset-0 rounded-xl"
                              style={{ backgroundColor: agent.avatar_color }}
                            />
                          )}
                          <div
                            className="relative flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
                            style={{ backgroundColor: agent.avatar_color }}
                          >
                            <DeptIcon className="h-5 w-5" />
                          </div>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {agent.department_name}
                          </div>
                          <div className="text-[11px] font-medium text-slate-500">
                            {agent.full_name}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                      >
                        <StatusIcon className={`h-3 w-3 ${meta.spin ? 'animate-spin' : ''}`} />
                        <span>{meta.label}</span>
                      </span>
                    </div>

                    {/* Màn hình máy tính bàn làm việc của AI */}
                    <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        <span>Tác vụ tại bàn làm việc</span>
                        <span className="font-bold text-slate-700">{agent.progress}%</span>
                      </div>
                      <p className="mt-1 line-clamp-2 min-h-[32px] text-xs font-medium text-slate-700">
                        {agent.current_task_title || SAMPLE_PROMPT_HINT[agent.code]}
                      </p>

                      {/* Thanh tiến độ thời gian thực */}
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${meta.barClass}`}
                          style={{ width: `${Math.max(agent.status === 'READY' ? 4 : 10, agent.progress)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Nút thao tác nhanh trên từng phòng ban */}
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onQuickAssignAgent(agent.code)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-slate-800 disabled:opacity-40"
                    >
                      <Play className="h-3 w-3" />
                      <span>Giao việc mẫu</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectAgentOutput(agent.code)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <Eye className="h-3 w-3" />
                      <span>Xem kết quả</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
