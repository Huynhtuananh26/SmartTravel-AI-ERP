import React, { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  PlusCircle,
  Send,
  Sparkles,
} from 'lucide-react';
import { erpApi, formatDateTimeVN, formatVND } from '../../services/api';
import { TaskRecord, UserRole } from '../../types/erp';

interface TaskOutputBoardProps {
  initialFilter?: string;
  refreshTick: number;
  role: UserRole;
  onTaskDispatched: () => void;
}

const DEPT_FILTERS = [
  { code: 'ALL', label: 'Tất cả 5 Phòng ban' },
  { code: 'SALES', label: 'Kinh doanh & Tour' },
  { code: 'MARKETING', label: 'Marketing & Truyền thông' },
  { code: 'OPS', label: 'Điều hành & Xe/HDV' },
  { code: 'HR', label: 'Hành chính - Nhân sự' },
  { code: 'FINANCE', label: 'Tài chính - Kế toán' },
];

/**
 * Bộ hiển thị Markdown gọn nhẹ sang giao diện HTML trực quan (Hỗ trợ Bảng, Tiêu đề, Trích dẫn, Danh sách & In đậm).
 */
export function RichMarkdownView({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  const formatInline = (text: string): React.ReactNode[] => {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-bold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={idx}
            className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-blue-700"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) {
      i++;
      continue;
    }

    if (line === '---') {
      blocks.push(<hr key={`hr-${i}`} className="my-4 border-slate-200" />);
      i++;
      continue;
    }

    // Bảng Markdown
    if (line.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const parseRow = (r: string) =>
        r
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());

      const headers = parseRow(tableLines[0]);
      const dataRows = tableLines
        .slice(1)
        .filter((r) => !/^[\s|:-]+$/.test(r))
        .map(parseRow);

      blocks.push(
        <div key={`tbl-${i}`} className="my-3 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-800">
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="border-b border-slate-200 px-3 py-2.5 font-bold">
                    {formatInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {dataRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-50/80">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 text-slate-700">
                      {formatInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Tiêu đề
    if (line.startsWith('#### ')) {
      blocks.push(
        <h5 key={`h4-${i}`} className="mt-3 mb-1 text-xs font-bold text-blue-800">
          {formatInline(line.slice(5))}
        </h5>
      );
      i++;
      continue;
    }
    if (line.startsWith('### ')) {
      blocks.push(
        <h4 key={`h3-${i}`} className="mt-4 mb-2 text-sm font-bold text-slate-900">
          {formatInline(line.slice(4))}
        </h4>
      );
      i++;
      continue;
    }

    // Trích dẫn Blockquote
    if (line.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <blockquote
          key={`qt-${i}`}
          className="my-3 rounded-r-xl border-l-4 border-blue-600 bg-blue-50/60 p-3 text-xs leading-relaxed text-slate-800"
        >
          {quoteLines.map((ql, qIdx) => (
            <div key={qIdx} className={ql ? 'mb-1 last:mb-0' : 'h-2'}>
              {formatInline(ql)}
            </div>
          ))}
        </blockquote>
      );
      continue;
    }

    // Danh sách
    if (line.startsWith('- ') || line.startsWith('* ') || /^\d+\.\s/.test(line)) {
      const listItems: string[] = [];
      while (
        i < lines.length &&
        (lines[i].trim().startsWith('- ') ||
          lines[i].trim().startsWith('* ') ||
          /^\d+\.\s/.test(lines[i].trim()))
      ) {
        listItems.push(lines[i].trim().replace(/^([-*]|\d+\.)\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-2 ml-4 list-disc space-y-1 text-xs text-slate-700">
          {listItems.map((li, lIdx) => (
            <li key={lIdx} className="leading-relaxed">
              {formatInline(li)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    blocks.push(
      <p key={`p-${i}`} className="my-1.5 text-xs leading-relaxed text-slate-700">
        {formatInline(line)}
      </p>
    );
    i++;
  }

  return <div>{blocks}</div>;
}

export const TaskOutputBoard: React.FC<TaskOutputBoardProps> = ({
  initialFilter = 'ALL',
  refreshTick,
  role,
  onTaskDispatched,
}) => {
  const [filterCode, setFilterCode] = useState(initialFilter);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [selectedTask, setSelectedTask] = useState<TaskRecord | null>(null);
  const [newDept, setNewDept] = useState('SALES');
  const [newTitle, setNewTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setFilterCode(initialFilter);
  }, [initialFilter]);

  const loadTasks = useCallback(async () => {
    try {
      const list = await erpApi.getTasks(filterCode);
      setTasks(list);
      setSelectedTask((prev) => {
        if (!list.length) return null;
        if (!prev) return list[0];
        return list.find((t) => t.id === prev.id) || list[0];
      });
    } catch {
      // ignore
    }
  }, [filterCode]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks, refreshTick]);

  const handleAssignCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || submitting) return;
    setSubmitting(true);
    try {
      await erpApi.assignSingleTask(newDept, newTitle.trim(), 'MANUAL', role);
      setNewTitle('');
      onTaskDispatched();
      await loadTasks();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Thanh giao việc tùy chỉnh theo phòng ban */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <form onSubmit={handleAssignCustom} className="flex flex-col gap-2.5 md:flex-row md:items-center">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <PlusCircle className="h-4 w-4 text-blue-600" />
            <span>Giao việc chuyên trách:</span>
          </div>
          <select
            value={newDept}
            onChange={(e) => setNewDept(e.target.value)}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
          >
            <option value="SALES">Phòng Kinh doanh &amp; Thiết kế Tour</option>
            <option value="MARKETING">Phòng Marketing &amp; Truyền thông</option>
            <option value="OPS">Phòng Điều hành &amp; Tài nguyên</option>
            <option value="HR">Phòng Hành chính - Nhân sự</option>
            <option value="FINANCE">Phòng Tài chính - Kế toán</option>
          </select>
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Nhập đầu việc chi tiết (VD: Thiết kế tour Sapa Fansipan 3 ngày 2 đêm cho 20 khách VIP)..."
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting || !newTitle.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Thực thi AI</span>
          </button>
        </form>

        {/* Bộ lọc theo phòng ban */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          {DEPT_FILTERS.map((f) => (
            <button
              key={f.code}
              type="button"
              onClick={() => setFilterCode(f.code)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filterCode === f.code
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bảng Master - Detail xem hồ sơ sản phẩm đầu ra của 5 AI Agents */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Danh sách đầu việc bên trái */}
        <div className="space-y-2.5 lg:col-span-5">
          {tasks.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              Chưa có công việc nào trong bộ lọc này.
            </div>
          ) : (
            tasks.map((task) => {
              const isSelected = selectedTask?.id === task.id;
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => setSelectedTask(task)}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-md px-2 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: task.avatar_color }}
                    >
                      {task.department_name}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        task.status === 'COMPLETED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {task.status === 'COMPLETED' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3 animate-spin" />
                      )}
                      {task.status === 'COMPLETED' ? 'Hoàn thành' : 'Đang xử lý'}
                    </span>
                  </div>
                  <div className="mt-2 text-xs font-bold text-slate-900">{task.title}</div>
                  {task.result_summary && (
                    <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">
                      {task.result_summary}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                    <span>Giao bởi: {task.assigned_by}</span>
                    <span>{formatDateTimeVN(task.created_at)}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Nội dung hồ sơ nghiệp vụ chi tiết bên phải */}
        <div className="lg:col-span-7">
          {selectedTask ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-lg px-2.5 py-1 text-xs font-bold text-white"
                      style={{ backgroundColor: selectedTask.avatar_color }}
                    >
                      {selectedTask.department_name} • {selectedTask.agent_name}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                      <Bot className="h-3.5 w-3.5 text-blue-600" />
                      {selectedTask.ai_mode_used === 'GEMINI_LIVE'
                        ? 'Gemini AI Live'
                        : 'Smart Simulation Engine'}
                    </span>
                    {selectedTask.financial_impact > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                        <DollarSign className="h-3.5 w-3.5" />
                        Thu tạm ứng ghi sổ: +{formatVND(selectedTask.financial_impact)}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2.5 text-base font-bold text-slate-900">
                    {selectedTask.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Người giao: <strong>{selectedTask.assigned_by}</strong> • Nguồn lệnh:{' '}
                    <code>{selectedTask.command_source}</code>
                  </p>
                </div>
              </div>

              {/* Nội dung sản phẩm đầu ra */}
              <div className="mt-4">
                {selectedTask.result_detail ? (
                  <RichMarkdownView content={selectedTask.result_detail} />
                ) : (
                  <div className="flex items-center gap-2 py-12 text-xs font-medium text-blue-600">
                    <Sparkles className="h-4 w-4 animate-spin" />
                    <span>Nhân viên AI đang xử lý nghiệp vụ theo chu trình 4 bước...</span>
                  </div>
                )}
              </div>

              {/* Vết kiểm toán 4 bước */}
              {selectedTask.logs && selectedTask.logs.length > 0 && (
                <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <FileText className="h-3.5 w-3.5 text-blue-600" />
                    <span>Nhật ký Kiểm soát Chu trình 4 Bước (Audit Trail)</span>
                  </div>
                  <div className="space-y-1.5">
                    {selectedTask.logs.map((lg) => (
                      <div
                        key={lg.id}
                        className="flex flex-wrap items-baseline justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="mr-2 font-bold text-blue-800">[{lg.stage_name}]</span>
                          <span className="text-slate-700">{lg.message}</span>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {formatDateTimeVN(lg.timestamp)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
              Chọn một nhiệm vụ bên trái để xem toàn văn sản phẩm nghiệp vụ của AI Agent.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
