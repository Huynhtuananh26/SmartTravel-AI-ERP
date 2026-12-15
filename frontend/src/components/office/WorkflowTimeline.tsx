import React from 'react';
import { Activity, CheckCircle2, ClipboardCheck, FileOutput, Send } from 'lucide-react';
import { formatDateTimeVN } from '../../services/api';
import { TaskLogItem } from '../../types/erp';

interface WorkflowTimelineProps {
  logs: TaskLogItem[];
}

function getStageBadge(stageCode: string) {
  switch (stageCode) {
    case 'INITIATED':
      return {
        bg: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        Icon: FileOutput,
      };
    case 'ASSIGNED':
      return {
        bg: 'bg-blue-100 text-blue-800 border-blue-200',
        Icon: Send,
      };
    case 'MONITORING':
      return {
        bg: 'bg-amber-100 text-amber-800 border-amber-200',
        Icon: ClipboardCheck,
      };
    default:
      return {
        bg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        Icon: CheckCircle2,
      };
  }
}

export const WorkflowTimeline: React.FC<WorkflowTimelineProps> = ({ logs }) => {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 border-b border-slate-100 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Nhật ký Chu trình Quản trị (4 Bước)
            </h3>
          </div>
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
            Live Log
          </span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          Chuẩn hóa: <strong>1. Xuất việc → 2. Giao việc → 3. Kiểm soát → 4. Báo cáo kết quả</strong>
        </p>
      </div>

      <div className="max-h-[580px] flex-1 space-y-2.5 overflow-y-auto pr-1">
        {logs.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            Chưa có nhật ký công việc. Hãy bấm nút Lệnh nhanh hoặc nói vào Micro để giao việc!
          </div>
        ) : (
          logs.map((log) => {
            const meta = getStageBadge(log.stage_code);
            const Icon = meta.Icon;
            return (
              <div
                key={log.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition hover:bg-slate-50"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${meta.bg}`}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{log.stage_name}</span>
                  </span>
                  <span className="text-[10px] font-medium text-slate-400">
                    {formatDateTimeVN(log.timestamp)}
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-medium leading-relaxed text-slate-700">
                  <span className="mr-1.5 rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-800">
                    {log.agent_code}
                  </span>
                  {log.message}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
