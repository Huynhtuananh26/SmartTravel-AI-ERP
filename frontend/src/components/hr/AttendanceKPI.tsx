import React, { useState } from 'react';
import { AlertTriangle, Award, CalendarCheck2, PlusCircle, X } from 'lucide-react';
import { erpApi, formatVND } from '../../services/api';
import { AttendanceRecord, UserRole } from '../../types/erp';

interface AttendanceKPIProps {
  records: AttendanceRecord[];
  role: UserRole;
  onUpdated: () => void;
}

export const AttendanceKPI: React.FC<AttendanceKPIProps> = ({ records, role, onUpdated }) => {
  const [modalTarget, setModalTarget] = useState<AttendanceRecord | null>(null);
  const [adjustType, setAdjustType] = useState<'BONUS' | 'PENALTY'>('BONUS');
  const [amount, setAmount] = useState(1_000_000);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const openAdjust = (rec: AttendanceRecord, type: 'BONUS' | 'PENALTY') => {
    setModalTarget(rec);
    setAdjustType(type);
    setAmount(type === 'BONUS' ? 1_500_000 : 500_000);
    setReason(
      type === 'BONUS'
        ? 'Hoàn thành xuất sắc chiến dịch Tour MICE vượt tiến độ SLA'
        : 'Chậm đồng bộ chứng từ báo cáo tuần theo điều khoản NQ-02'
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalTarget || !reason.trim() || amount <= 0) return;
    setSubmitting(true);
    try {
      await erpApi.adjustAttendanceKPI(
        {
          agent_id: modalTarget.agent_id,
          adjust_type: adjustType,
          amount: Number(amount),
          reason: reason.trim(),
        },
        role
      );
      setModalTarget(null);
      onUpdated();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <CalendarCheck2 className="h-5 w-5 text-emerald-600" />
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Bảng Chấm công Chuyên cần, Tuân thủ Nội quy &amp; Đánh giá KPI Nhân sự
            </h3>
            <p className="text-xs text-slate-500">
              Dữ liệu chấm công 26 ngày chuẩn &amp; thưởng/phạt KPI tự động kết chuyển sang Bảng lương tháng
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
              <th className="px-3 py-3 font-bold">Nhân sự / Phòng ban</th>
              <th className="px-3 py-3 text-center font-bold">Ngày công</th>
              <th className="px-3 py-3 text-center font-bold">Việc hoàn tất</th>
              <th className="px-3 py-3 text-center font-bold">Điểm KPI</th>
              <th className="px-3 py-3 text-right font-bold text-emerald-700">Thưởng KPI</th>
              <th className="px-3 py-3 text-right font-bold text-rose-700">Phạt Nội quy</th>
              <th className="px-3 py-3 font-bold">Nhận xét Tuân thủ Nội quy</th>
              <th className="px-3 py-3 text-center font-bold">Ghi nhận Thưởng/Phạt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {records.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/70">
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="inline-block h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: r.avatar_color }}
                    />
                    <div>
                      <div className="font-bold text-slate-900">{r.full_name}</div>
                      <div className="text-[11px] text-slate-500">{r.department_name}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 text-center font-semibold tabular-nums">
                  {r.work_days}/{r.standard_days}
                </td>
                <td className="px-3 py-3 text-center font-bold text-blue-700 tabular-nums">
                  {r.tasks_completed}
                </td>
                <td className="px-3 py-3 text-center">
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-bold text-blue-800 ring-1 ring-blue-200">
                    {r.kpi_score} đ
                  </span>
                </td>
                <td className="px-3 py-3 text-right font-bold text-emerald-700 tabular-nums">
                  +{formatVND(r.kpi_bonus)}
                </td>
                <td className="px-3 py-3 text-right font-bold text-rose-600 tabular-nums">
                  {r.penalty_amount > 0 ? `-${formatVND(r.penalty_amount)}` : '0 ₫'}
                </td>
                <td className="max-w-xs px-3 py-3 text-[11px] leading-relaxed text-slate-600">
                  {r.violation_notes || 'Tuân thủ tốt 100% Nội quy lao động'}
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openAdjust(r, 'BONUS')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                    >
                      <PlusCircle className="h-3 w-3" />
                      <span>Thưởng</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openAdjust(r, 'PENALTY')}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
                    >
                      <AlertTriangle className="h-3 w-3" />
                      <span>Phạt</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Ghi nhận Thưởng KPI hoặc Phạt Nội quy */}
      {modalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                {adjustType === 'BONUS' ? (
                  <Award className="h-5 w-5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-rose-600" />
                )}
                <h4 className="text-sm font-bold text-slate-900">
                  {adjustType === 'BONUS' ? 'Ghi nhận Thưởng nóng KPI' : 'Lập Biên bản Phạt Nội quy'}{' '}
                  — {modalTarget.full_name}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setModalTarget(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Số tiền {adjustType === 'BONUS' ? 'Thưởng cộng lương' : 'Phạt khấu trừ lương'} (VNĐ)
                </label>
                <input
                  type="number"
                  step={100000}
                  min={100000}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Lý do &amp; Căn cứ Điều khoản Nội quy
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`rounded-xl px-4 py-2 text-xs font-bold text-white ${
                    adjustType === 'BONUS'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  Lưu &amp; Đồng bộ KPI
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
