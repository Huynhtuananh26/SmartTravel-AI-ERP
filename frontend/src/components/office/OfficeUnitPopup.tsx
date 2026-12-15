import React, { useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { erpApi, formatDateTimeVN, formatVND } from '../../services/api';
import { AgentInfo, TaskRecord, UserRole } from '../../types/erp';
import { RichMarkdownView } from '../tasks/TaskOutputBoard';

interface OfficeUnitPopupProps {
  agent: AgentInfo | null;
  currentRole: UserRole;
  onClose: () => void;
  onQuickAssign: (agentCode: string) => Promise<void>;
  onCustomAssign: (agentCode: string, title: string) => Promise<void>;
  onOpenFullTasksTab: (agentCode: string) => void;
  onSwitchRole: (role: UserRole) => void;
  onNavigatePayroll: () => void;
}

export const OfficeUnitPopup: React.FC<OfficeUnitPopupProps> = ({
  agent,
  currentRole,
  onClose,
  onQuickAssign,
  onCustomAssign,
  onOpenFullTasksTab,
  onSwitchRole,
  onNavigatePayroll,
}) => {
  const [latestTask, setLatestTask] = useState<TaskRecord | null>(null);
  const [loadingTask, setLoadingTask] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!agent || agent.role_type === 'EXECUTIVE') {
      setLatestTask(null);
      return;
    }
    let active = true;
    setLoadingTask(true);
    erpApi
      .getTasks(agent.code)
      .then((list) => {
        if (active) {
          setLatestTask(list.length > 0 ? list[0] : null);
          setLoadingTask(false);
        }
      })
      .catch(() => {
        if (active) setLoadingTask(false);
      });
    return () => {
      active = false;
    };
  }, [agent]);

  if (!agent) return null;

  const isExec = agent.role_type === 'EXECUTIVE';
  const isBusy = agent.status === 'PROCESSING' || agent.status === 'PENDING_APPROVAL';

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onCustomAssign(agent.code, customTitle.trim());
      setCustomTitle('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Dải màu nhận diện trên cùng */}
        <div className="h-2 w-full" style={{ backgroundColor: agent.avatar_color }} />

        <div className="p-6">
          {/* Header thông tin nhân vật 3D vừa click */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-md"
                style={{ backgroundColor: agent.avatar_color }}
              >
                {isExec ? <Crown className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold text-slate-900">{agent.full_name}</h3>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                    style={{ backgroundColor: agent.avatar_color }}
                  >
                    {agent.department_name}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">{agent.title_label}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {isExec ? (
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                <p className="font-bold text-slate-900">Trách nhiệm Quản trị &amp; Phê duyệt trên ERP:</p>
                <p className="mt-1">{agent.current_task_title}</p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                    <span className="text-slate-500">Lương định biên:</span>{' '}
                    <strong className="text-slate-900">{formatVND(agent.base_salary)}</strong>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                    <span className="text-slate-500">Phụ cấp lãnh đạo:</span>{' '}
                    <strong className="text-slate-900">{formatVND(agent.allowance)}</strong>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                {currentRole !== (agent.code as UserRole) && (
                  <button
                    type="button"
                    onClick={() => {
                      onSwitchRole(agent.code as UserRole);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    <span>Chuyển sang điều hành với vai trò {agent.full_name}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onNavigatePayroll();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
                >
                  <span>Đi tới Bảng lương Duyệt 3 Cấp</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {/* Trạng thái & Thanh tiến độ trực tiếp */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">
                    Tác vụ hiện tại: {agent.current_task_title || 'Sẵn sàng nhận lệnh'}
                  </span>
                  <span className="font-extrabold text-blue-700">{agent.progress}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(6, agent.progress)}%`,
                      backgroundColor:
                        agent.status === 'COMPLETED' ? '#10b981' : agent.avatar_color,
                    }}
                  />
                </div>
              </div>

              {/* Form giao nhiệm vụ trực tiếp ngay từ Bàn làm việc 3D */}
              <form
                onSubmit={handleCustomSubmit}
                className="flex flex-col gap-2 rounded-xl border border-blue-100 bg-blue-50/50 p-3 sm:flex-row"
              >
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder={`Giao nhanh đầu việc mới cho ${agent.department_name}...`}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="submit"
                    disabled={submitting || isBusy || !customTitle.trim()}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-40"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Giao việc</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={async () => {
                      await onQuickAssign(agent.code);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Chạy mẫu</span>
                  </button>
                </div>
              </form>

              {/* Kết quả công việc mới nhất của Phòng ban này */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    {latestTask?.status === 'COMPLETED' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Clock className="h-4 w-4 text-amber-500" />
                    )}
                    <span>Kết quả Nghiệp vụ Mới nhất của Phòng ban</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenFullTasksTab(agent.code);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline"
                  >
                    <span>Mở toàn trang Sản phẩm</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                </div>

                {loadingTask ? (
                  <div className="flex items-center gap-2 py-8 text-xs text-slate-500">
                    <Sparkles className="h-4 w-4 animate-spin text-blue-600" />
                    <span>Đang tải hồ sơ công việc...</span>
                  </div>
                ) : latestTask ? (
                  <div>
                    <div className="text-xs font-bold text-slate-900">{latestTask.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      Giao bởi: {latestTask.assigned_by} • {formatDateTimeVN(latestTask.created_at)}
                    </div>
                    {latestTask.result_detail ? (
                      <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                        <RichMarkdownView content={latestTask.result_detail} />
                      </div>
                    ) : (
                      <p className="mt-3 text-xs text-blue-600">
                        Nhân viên AI đang xử lý đầu việc này theo thời gian thực...
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="py-6 text-center text-xs text-slate-400">
                    Phòng ban chưa có kết quả lưu. Hãy bấm nút &quot;Chạy mẫu&quot; hoặc gõ lệnh ở trên!
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
