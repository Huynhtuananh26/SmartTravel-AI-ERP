import React, { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownRight,
  ArrowUpRight,
  Landmark,
  PlusCircle,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { erpApi, formatDateTimeVN, formatVND } from '../../services/api';
import { FinanceSummary, FinanceTransaction, UserRole } from '../../types/erp';

interface FinanceDashboardProps {
  role: UserRole;
  refreshTick: number;
  onUpdated: () => void;
}

function compactMillions(val: number): string {
  const m = val / 1_000_000;
  return `${m.toFixed(0)}tr`;
}

export const FinanceDashboard: React.FC<FinanceDashboardProps> = ({
  role,
  refreshTick,
  onUpdated,
}) => {
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [txs, setTxs] = useState<FinanceTransaction[]>([]);

  const [txType, setTxType] = useState<'INCOME' | 'EXPENSE'>('INCOME');
  const [category, setCategory] = useState('TOUR_REVENUE');
  const [amount, setAmount] = useState(85_000_000);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const loadFinance = useCallback(async () => {
    try {
      const [sumData, txData] = await Promise.all([
        erpApi.getFinanceSummary(),
        erpApi.getTransactions(),
      ]);
      setSummary(sumData);
      setTxs(txData);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadFinance();
  }, [loadFinance, refreshTick]);

  const handleAddTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || amount <= 0 || submitting) return;
    setSubmitting(true);
    setErrMsg(null);
    try {
      await erpApi.createTransaction(
        {
          tx_type: txType,
          category,
          amount: Number(amount),
          description: description.trim(),
        },
        role
      );
      setDescription('');
      await loadFinance();
      onUpdated();
    } catch (err: any) {
      setErrMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const cashBalance = summary?.cash_balance ?? 0;
  const totalIncome = summary?.total_income ?? 0;
  const totalExpense = summary?.total_expense ?? 0;
  const netProfit = summary?.net_profit ?? 0;

  return (
    <div className="space-y-5">
      {/* 4 Thẻ KPI Tài chính cốt lõi */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-amber-700">
            <span>QUỸ TIỀN MẶT HIỆN TẠI</span>
            <Wallet className="h-5 w-5 text-amber-600" />
          </div>
          <div className="mt-2 text-xl font-extrabold tabular-nums text-slate-900">
            {formatVND(cashBalance)}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Vốn đầu kỳ ({formatVND(summary?.opening_fund)}) + Lợi nhuận ròng
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
            <span>TỔNG THU (DOANH THU TOUR)</span>
            <ArrowUpRight className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="mt-2 text-xl font-extrabold tabular-nums text-emerald-800">
            +{formatVND(totalIncome)}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Tự động cộng khi Sales chốt hợp đồng Tour mới
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50 to-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-rose-700">
            <span>TỔNG CHI (VẬN HÀNH &amp; LƯƠNG)</span>
            <ArrowDownRight className="h-5 w-5 text-rose-600" />
          </div>
          <div className="mt-2 text-xl font-extrabold tabular-nums text-rose-700">
            -{formatVND(totalExpense)}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Tự động cập nhật khi CEO duyệt chi trả Bảng lương
          </p>
        </div>

        <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 to-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-blue-700">
            <span>LỢI NHUẬN RÒNG (NET PROFIT)</span>
            <TrendingUp className="h-5 w-5 text-blue-600" />
          </div>
          <div
            className={`mt-2 text-xl font-extrabold tabular-nums ${
              netProfit >= 0 ? 'text-blue-800' : 'text-rose-700'
            }`}
          >
            {netProfit >= 0 ? '+' : ''}
            {formatVND(netProfit)}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Công thức: Tổng Doanh Thu - Tổng Chi Phí
          </p>
        </div>
      </div>

      {/* Khu vực Biểu đồ Tài chính Trực quan */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-6">
          <h3 className="text-sm font-bold text-slate-900">
            Biểu đồ Đối sánh Tổng Thu - Tổng Chi - Lợi nhuận ròng &amp; Quỹ Tiền mặt
          </h3>
          <p className="mb-4 text-xs text-slate-500">
            Cập nhật tức thì theo thời gian thực ngay sau mỗi giao dịch Tour hoặc Chi lương
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary?.overview_bars || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={compactMillions} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: any) => [formatVND(Number(value)), 'Giá trị']}
                  contentStyle={{ borderRadius: '12px', fontSize: '12px' }}
                />
                <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                  {(summary?.overview_bars || []).map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-6">
          <h3 className="text-sm font-bold text-slate-900">
            Biến động Quỹ Tiền mặt &amp; Lợi nhuận ròng lũy kế qua từng Chứng từ
          </h3>
          <p className="mb-4 text-xs text-slate-500">
            Theo dõi độ thanh khoản doanh nghiệp trước và sau khi giải ngân bảng lương
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary?.timeline_series || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="step" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={compactMillions} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: any, name: any) => [
                    formatVND(Number(value)),
                    name === 'cash_balance' ? 'Quỹ Tiền Mặt' : 'Lợi Nhuận Ròng',
                  ]}
                  contentStyle={{ borderRadius: '12px', fontSize: '12px' }}
                />
                <Area
                  type="monotone"
                  dataKey="cash_balance"
                  stroke="#f59e0b"
                  fill="#fef3c7"
                  strokeWidth={2.5}
                />
                <Area
                  type="monotone"
                  dataKey="net_profit"
                  stroke="#2563eb"
                  fill="#dbeafe"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Ghi nhận Phiếu Thu / Phiếu Chi nhanh & Sổ cái Giao dịch */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Landmark className="h-5 w-5 text-blue-600" />
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Sổ Cái Kế Toán (General Ledger) — Nhật ký Chứng từ Thu &amp; Chi
            </h3>
            <p className="text-xs text-slate-500">
              Ghi nhận tự động từ Phòng Kinh doanh, Bảng lương CEO phê duyệt và nghiệp vụ kế toán
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAddTx}
          className="mb-4 grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 md:grid-cols-12"
        >
          <select
            value={txType}
            onChange={(e) => {
              const val = e.target.value as 'INCOME' | 'EXPENSE';
              setTxType(val);
              setCategory(val === 'INCOME' ? 'TOUR_REVENUE' : 'OPERATIONS_COST');
            }}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold md:col-span-2"
          >
            <option value="INCOME">+ Lập Phiếu Thu</option>
            <option value="EXPENSE">- Lập Phiếu Chi</option>
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold md:col-span-3"
          >
            <option value="TOUR_REVENUE">Doanh thu Hợp đồng Tour</option>
            <option value="OPERATIONS_COST">Chi phí Xe, Resort &amp; Dịch vụ</option>
            <option value="MARKETING_COST">Chi phí Quảng cáo Marketing</option>
          </select>

          <input
            type="number"
            step={500000}
            min={100000}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold md:col-span-2"
            placeholder="Số tiền VNĐ"
            required
          />

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Diễn giải chứng từ (VD: Thu thanh toán Đoàn Tour Hạ Long 5 Sao 20 khách)..."
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs md:col-span-3"
            required
          />

          <button
            type="submit"
            disabled={submitting || !description.trim()}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 md:col-span-2"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Hạch toán Sổ quỹ</span>
          </button>
        </form>

        {errMsg && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {errMsg}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <th className="px-3 py-2.5 font-bold">Mã Chứng từ</th>
                <th className="px-3 py-2.5 font-bold">Phân loại</th>
                <th className="px-3 py-2.5 font-bold">Diễn giải Nghiệp vụ</th>
                <th className="px-3 py-2.5 font-bold">Người duyệt</th>
                <th className="px-3 py-2.5 text-right font-bold">Số tiền</th>
                <th className="px-3 py-2.5 text-right font-bold">Số dư Quỹ sau GD</th>
                <th className="px-3 py-2.5 font-bold">Thời gian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {txs.map((t) => {
                const isPlus = t.tx_type === 'INCOME' || t.tx_type === 'OPENING';
                return (
                  <tr key={t.id} className="hover:bg-slate-50/80">
                    <td className="px-3 py-2.5 font-mono font-bold text-slate-800">{t.tx_code}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          t.tx_type === 'INCOME'
                            ? 'bg-emerald-100 text-emerald-800'
                            : t.tx_type === 'EXPENSE'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {t.category_label}
                      </span>
                    </td>
                    <td className="max-w-md px-3 py-2.5 text-slate-700">{t.description}</td>
                    <td className="px-3 py-2.5 text-slate-600">{t.approved_by}</td>
                    <td
                      className={`px-3 py-2.5 text-right font-bold tabular-nums ${
                        isPlus ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {isPlus ? '+' : '-'}
                      {formatVND(t.amount)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-slate-900 tabular-nums">
                      {formatVND(t.balance_after)}
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-slate-400">
                      {formatDateTimeVN(t.created_at)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
