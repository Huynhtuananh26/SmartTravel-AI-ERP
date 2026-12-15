import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  FileSpreadsheet,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { erpApi, formatDateTimeVN, formatVND } from '../../services/api';
import { PayrollPeriodRecord, PayslipDetail, UserRole } from '../../types/erp';
import { PayslipModal } from './PayslipModal';

interface PayrollWorkflowProps {
  role: UserRole;
  cashBalance: number;
  refreshTick: number;
  onSwitchRole: (role: UserRole) => void;
  onChanged: () => void;
}

export const PayrollWorkflow: React.FC<PayrollWorkflowProps> = ({
  role,
  cashBalance,
  refreshTick,
  onSwitchRole,
  onChanged,
}) => {
  const [periods, setPeriods] = useState<PayrollPeriodRecord[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [activePayslip, setActivePayslip] = useState<{
    payrollId: number;
    itemId: number;
    detail: PayslipDetail;
  } | null>(null);

  const loadPayrolls = useCallback(async () => {
    try {
      const list = await erpApi.getPayrolls();
      setPeriods(list);
      setSelectedPeriodId((prev) => {
        if (!list.length) return null;
        if (prev && list.some((p) => p.id === prev)) return prev;
        return list[0].id;
      });
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadPayrolls();
  }, [loadPayrolls, refreshTick]);

  const currentPeriod = periods.find((p) => p.id === selectedPeriodId) || periods[0] || null;

  const handleGenerate = async (forceNew: boolean) => {
    setBusy(true);
    setFeedback(null);
    try {
      const created = await erpApi.generatePayroll(forceNew);
      setSelectedPeriodId(created.id);
      await loadPayrolls();
      onChanged();
      setFeedback({
        type: 'ok',
        text: `Bước 1 hoàn tất: HR Agent đã lập/cập nhật "${created.title}". Mời Phó GĐ (COO) Huỳnh Tuấn Anh kiểm tra!`,
      });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleCooVerify = async () => {
    if (!currentPeriod || busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      await erpApi.cooVerifyPayroll(currentPeriod.id, role);
      await loadPayrolls();
      onChanged();
      setFeedback({
        type: 'ok',
        text: 'Bước 2 hoàn tất: Phó GĐ (COO) Huỳnh Tuấn Anh đã xác nhận bảng lương và trình Giám đốc (CEO) Phạm Minh Dương phê duyệt!',
      });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleCeoApprovePay = async () => {
    if (!currentPeriod || busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await erpApi.ceoApprovePayroll(currentPeriod.id, role);
      await loadPayrolls();
      onChanged();
      setFeedback({
        type: 'ok',
        text: `Bước 3 hoàn tất: Giám đốc (CEO) Phạm Minh Dương đã Phê duyệt & Chi trả ${formatVND(
          res.total_net_payout
        )}! Quỹ tiền mặt & Biểu đồ Tài chính đã tự động cập nhật.`,
      });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleOpenPayslip = async (payrollId: number, itemId: number) => {
    try {
      const detail = await erpApi.getPayslip(payrollId, itemId);
      setActivePayslip({ payrollId, itemId, detail });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    }
  };

  const status = currentPeriod?.approval_status || 'HR_DRAFT';
  const step1Done = Boolean(currentPeriod);
  const step2Done = status === 'COO_VERIFIED' || status === 'CEO_APPROVED_PAID';
  const step3Done = status === 'CEO_APPROVED_PAID';

  return (
    <div className="space-y-5">
      {/* Thanh quy trình duyệt lương phân cấp 3 bước */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Quy trình Phê duyệt &amp; Giải ngân Bảng lương Phân cấp (3 Bước Quản trị)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Công thức tự động:{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-blue-700">
                Lương cơ bản + Phụ cấp + Thưởng KPI - Phạt nội quy - Thuế/BH (8%) = Thực lĩnh
              </code>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {periods.length > 1 && (
              <select
                value={currentPeriod?.id || ''}
                onChange={(e) => setSelectedPeriodId(Number(e.target.value))}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
              >
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.id} • {p.title} ({p.approval_status})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={() => handleGenerate(status === 'CEO_APPROVED_PAID')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-40"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
              <span>
                {status === 'CEO_APPROVED_PAID'
                  ? 'Lập Đợt Bảng lương Mới'
                  : 'HR Tính / Cập nhật Bảng lương'}
              </span>
            </button>
          </div>
        </div>

        {/* Sơ đồ 3 Bước trực quan */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {/* Bước 1: HR */}
          <div
            className={`rounded-xl border p-4 ${
              step1Done ? 'border-emerald-300 bg-emerald-50/50' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                BƯỚC 1 • HR AGENT
              </span>
              {step1Done && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
            </div>
            <div className="mt-2 text-xs font-bold text-slate-900">
              HR Lập Bảng lương &amp; Đối soát KPI
            </div>
            <p className="mt-1 text-[11px] text-slate-600">
              Phụ trách: <strong>{currentPeriod?.created_by || 'AI Vũ Thanh Hà'}</strong>
            </p>
            <div className="mt-2 text-[10px] text-slate-400">
              Thời gian: {formatDateTimeVN(currentPeriod?.created_at)}
            </div>
          </div>

          {/* Bước 2: COO Huỳnh Tuấn Anh */}
          <div
            className={`rounded-xl border p-4 ${
              step2Done
                ? 'border-emerald-300 bg-emerald-50/50'
                : status === 'HR_DRAFT'
                ? 'border-indigo-400 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                BƯỚC 2 • PHÓ GIÁM ĐỐC (COO)
              </span>
              {step2Done && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
            </div>
            <div className="mt-2 text-xs font-bold text-slate-900">
              COO Huỳnh Tuấn Anh Kiểm tra &amp; Trình duyệt
            </div>
            {step2Done ? (
              <>
                <p className="mt-1 text-[11px] text-emerald-700 font-semibold">
                  ✓ Đã xác nhận bởi {currentPeriod?.verified_by_coo}
                </p>
                <div className="mt-1 text-[10px] text-slate-400">
                  Lúc: {formatDateTimeVN(currentPeriod?.verified_at)}
                </div>
              </>
            ) : (
              <div className="mt-3">
                <button
                  type="button"
                  disabled={busy || !currentPeriod}
                  onClick={handleCooVerify}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-40"
                >
                  <UserCheck className="h-4 w-4" />
                  <span>COO Kiểm tra &amp; Trình Giám đốc</span>
                </button>
              </div>
            )}
          </div>

          {/* Bước 3: CEO Phạm Minh Dương */}
          <div
            className={`rounded-xl border p-4 ${
              step3Done
                ? 'border-emerald-400 bg-emerald-50/70'
                : status === 'COO_VERIFIED'
                ? 'border-red-400 bg-red-50/40 ring-2 ring-red-500/20'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                BƯỚC 3 • GIÁM ĐỐC (CEO)
              </span>
              {step3Done && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
            </div>
            <div className="mt-2 text-xs font-bold text-slate-900">
              CEO Phạm Minh Dương Phê duyệt &amp; Chi trả
            </div>

            {step3Done ? (
              <>
                <p className="mt-1 text-[11px] font-bold text-emerald-700">
                  ✓ Đã giải ngân từ Quỹ tiền mặt công ty
                </p>
                <div className="mt-1 text-[10px] text-slate-500">
                  Người duyệt: {currentPeriod?.approved_by_ceo} ({formatDateTimeVN(currentPeriod?.paid_at)})
                </div>
              </>
            ) : status === 'COO_VERIFIED' ? (
              <div className="mt-2.5 space-y-2">
                {role !== 'CEO' ? (
                  <button
                    type="button"
                    onClick={() => onSwitchRole('CEO')}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-300 bg-white px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    <span>Chuyển sang CEO Phạm Minh Dương để Duyệt</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleCeoApprovePay}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-red-700 disabled:opacity-40"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Phê duyệt &amp; Chi trả Ngay</span>
                  </button>
                )}
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-slate-400">
                Đang chờ Phó Giám đốc (COO) Huỳnh Tuấn Anh kiểm tra ở Bước 2...
              </p>
            )}
          </div>
        </div>

        {/* Đối chiếu Quỹ tiền mặt trước & sau chi trả */}
        {currentPeriod && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-amber-600" />
              <span>
                Quỹ tiền mặt hiện có: <strong className="text-slate-900">{formatVND(cashBalance)}</strong>
              </span>
            </div>
            <div>
              Tổng thực lĩnh kỳ này:{' '}
              <strong className="text-blue-700">{formatVND(currentPeriod.total_net_payout)}</strong>
            </div>
            <div>
              {status === 'CEO_APPROVED_PAID' ? (
                <span className="font-bold text-emerald-700">
                  ✓ Đã tự động khấu trừ vào Quỹ tiền mặt &amp; ghi nhận Sổ cái Tài chính
                </span>
              ) : (
                <span>
                  Dự kiến Quỹ sau khi CEO chi trả:{' '}
                  <strong className="text-emerald-700">
                    {formatVND(cashBalance - currentPeriod.total_net_payout)}
                  </strong>
                </span>
              )}
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`mt-3 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
              feedback.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {/* Bảng tính lương chi tiết từng cá nhân */}
      {currentPeriod && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">{currentPeriod.title}</h3>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                status === 'CEO_APPROVED_PAID'
                  ? 'bg-emerald-100 text-emerald-800'
                  : status === 'COO_VERIFIED'
                  ? 'bg-indigo-100 text-indigo-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {status === 'CEO_APPROVED_PAID'
                ? 'ĐÃ CHI TRẢ LƯƠNG'
                : status === 'COO_VERIFIED'
                ? 'COO ĐÃ DUYỆT - CHỜ CEO CHI TRẢ'
                : 'DỰ THẢO HR'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                  <th className="px-3 py-3 font-bold">Nhân sự &amp; Phòng ban</th>
                  <th className="px-2 py-3 text-center font-bold">Công</th>
                  <th className="px-3 py-3 text-right font-bold">Lương cơ bản</th>
                  <th className="px-3 py-3 text-right font-bold">Phụ cấp</th>
                  <th className="px-3 py-3 text-right font-bold text-emerald-700">+ Thưởng KPI</th>
                  <th className="px-3 py-3 text-right font-bold text-rose-600">- Phạt NQ</th>
                  <th className="px-3 py-3 text-right font-bold text-rose-600">- Thuế/BH</th>
                  <th className="px-3 py-3 text-right font-bold text-blue-900">Thực lĩnh</th>
                  <th className="px-3 py-3 text-center font-bold">Phiếu lương</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentPeriod.items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="px-3 py-3">
                      <div className="font-bold text-slate-900">{item.full_name}</div>
                      <div className="text-[11px] text-slate-500">{item.department_name}</div>
                    </td>
                    <td className="px-2 py-3 text-center font-semibold">{item.work_days}/26</td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {formatVND(item.base_salary)}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {formatVND(item.allowance)}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-emerald-700 tabular-nums">
                      +{formatVND(item.kpi_bonus)}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-rose-600 tabular-nums">
                      {item.penalty_amount > 0 ? `-${formatVND(item.penalty_amount)}` : '0 ₫'}
                    </td>
                    <td className="px-3 py-3 text-right text-rose-600 tabular-nums">
                      -{formatVND(item.tax_insurance)}
                    </td>
                    <td className="px-3 py-3 text-right font-extrabold text-blue-900 tabular-nums">
                      {formatVND(item.net_salary)}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleOpenPayslip(currentPeriod.id, item.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        <span>Phiếu lương</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-300 bg-slate-100 font-extrabold text-slate-900">
                  <td colSpan={4} className="px-3 py-3 text-right">
                    TỔNG CỘNG QUỸ LƯƠNG TOÀN CÔNG TY:
                  </td>
                  <td className="px-3 py-3 text-right text-emerald-800 tabular-nums">
                    Gross: {formatVND(currentPeriod.total_gross)}
                  </td>
                  <td colSpan={2} className="px-3 py-3 text-right text-rose-700 tabular-nums">
                    Trừ: -{formatVND(currentPeriod.total_deductions)}
                  </td>
                  <td className="px-3 py-3 text-right text-sm text-blue-950 tabular-nums">
                    {formatVND(currentPeriod.total_net_payout)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {activePayslip && (
        <PayslipModal
          payrollId={activePayslip.payrollId}
          itemId={activePayslip.itemId}
          payslip={activePayslip.detail}
          onClose={() => setActivePayslip(null)}
        />
      )}
    </div>
  );
};
