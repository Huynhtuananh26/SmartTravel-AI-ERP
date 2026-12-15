import React from 'react';
import { Download, FileCheck2, Printer, X } from 'lucide-react';
import { erpApi, formatVND } from '../../services/api';
import { PayslipDetail } from '../../types/erp';

interface PayslipModalProps {
  payrollId: number;
  itemId: number;
  payslip: PayslipDetail | null;
  onClose: () => void;
}

export const PayslipModal: React.FC<PayslipModalProps> = ({
  payrollId,
  itemId,
  payslip,
  onClose,
}) => {
  if (!payslip) return null;

  const gross = payslip.base_salary + payslip.allowance + payslip.kpi_bonus;
  const deduct = payslip.penalty_amount + payslip.tax_insurance;
  const downloadUrl = erpApi.getPayslipDownloadUrl(payrollId, itemId);

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=900,height=760');
    if (win) {
      win.document.open();
      win.document.write(payslip.html);
      win.document.close();
      win.focus();
      window.setTimeout(() => win.print(), 300);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        {/* Thanh hành động trên đầu Modal */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-blue-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Phiếu Lương Chi Tiết — {payslip.payslip_code}
              </h3>
              <p className="text-[11px] text-slate-500">
                Công ty Cổ phần Lữ hành Thông minh SmartTravel • Kỳ lương {payslip.month_key}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={downloadUrl}
              download
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Tải Phiếu Lương (.html)</span>
            </a>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>In / Xuất PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Nội dung Phiếu lương chuẩn doanh nghiệp */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <span className="text-slate-500">Họ và tên nhân sự:</span>{' '}
              <strong className="text-slate-900">{payslip.full_name}</strong>
            </div>
            <div>
              <span className="text-slate-500">Trạng thái phiếu:</span>{' '}
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  payslip.approval_status === 'CEO_APPROVED_PAID'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {payslip.approval_status === 'CEO_APPROVED_PAID'
                  ? 'ĐÃ PHÊ DUYỆT & CHI TRẢ'
                  : 'BẢN DỰ THẢO / CHỜ DUYỆT'}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Phòng ban:</span>{' '}
              <strong className="text-slate-800">{payslip.department_name}</strong>
            </div>
            <div>
              <span className="text-slate-500">Chức danh:</span>{' '}
              <strong className="text-slate-800">{payslip.title_label}</strong>
            </div>
            <div>
              <span className="text-slate-500">Ngày công thực tế:</span>{' '}
              <strong className="text-slate-800">{payslip.work_days} / 26 công chuẩn</strong>
            </div>
            <div>
              <span className="text-slate-500">Mã chứng từ:</span>{' '}
              <code>{payslip.payslip_code}</code>
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-blue-50 text-blue-950">
                <th className="px-4 py-2.5 font-bold">Khoản mục Lương &amp; Khấu trừ</th>
                <th className="px-4 py-2.5 text-right font-bold">Số tiền (VNĐ)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-4 py-2.5">1. Lương cơ bản ({payslip.work_days}/26 công)</td>
                <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                  + {formatVND(payslip.base_salary)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5">2. Phụ cấp chức vụ &amp; ăn trưa</td>
                <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                  + {formatVND(payslip.allowance)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5">3. Thưởng hiệu suất KPI tháng</td>
                <td className="px-4 py-2.5 text-right font-semibold text-emerald-700 tabular-nums">
                  + {formatVND(payslip.kpi_bonus)}
                </td>
              </tr>
              <tr className="bg-slate-50 font-bold">
                <td className="px-4 py-2.5">Tổng Thu nhập Gộp (Gross)</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatVND(gross)}</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5">4. Phạt vi phạm Nội quy / SLA</td>
                <td className="px-4 py-2.5 text-right font-semibold text-rose-600 tabular-nums">
                  - {formatVND(payslip.penalty_amount)}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5">5. Thuế TNCN &amp; Khấu trừ Bảo hiểm (8%)</td>
                <td className="px-4 py-2.5 text-right font-semibold text-rose-600 tabular-nums">
                  - {formatVND(payslip.tax_insurance)}
                </td>
              </tr>
              <tr className="bg-slate-50 font-bold text-rose-700">
                <td className="px-4 py-2.5">Tổng Khấu trừ</td>
                <td className="px-4 py-2.5 text-right tabular-nums">- {formatVND(deduct)}</td>
              </tr>
              <tr className="bg-blue-900 text-sm font-extrabold text-white">
                <td className="px-4 py-3">THỰC LĨNH NHẬN VỀ (NET SALARY)</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatVND(payslip.net_salary)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 text-center text-xs">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
            <div className="font-semibold text-slate-500">Lập bảng (HR)</div>
            <div className="mt-4 font-bold text-slate-900">AI Vũ Thanh Hà</div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
            <div className="font-semibold text-slate-500">Thẩm định (COO)</div>
            <div className="mt-4 font-bold text-indigo-700">{payslip.verified_by_coo}</div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
            <div className="font-semibold text-slate-500">Phê duyệt &amp; Chi trả (CEO)</div>
            <div className="mt-4 font-bold text-red-700">{payslip.approved_by_ceo}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
