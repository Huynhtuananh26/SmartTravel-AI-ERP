import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Compass,
  Edit3,
  HeartHandshake,
  Lock,
  Plus,
  Save,
  Scale,
  ShieldCheck,
  Target,
  X,
} from 'lucide-react';
import { erpApi, formatVND } from '../../services/api';
import { CompanyPolicyItem, UserRole } from '../../types/erp';

interface CulturePoliciesProps {
  policies: CompanyPolicyItem[];
  role: UserRole;
  onSwitchToCEO: () => void;
  onUpdated: () => void;
}

export const CulturePolicies: React.FC<CulturePoliciesProps> = ({
  policies,
  role,
  onSwitchToCEO,
  onUpdated,
}) => {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editImpact, setEditImpact] = useState(0);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newSection, setNewSection] = useState<'LABOR_RULE' | 'REWARD_PENALTY_RULE'>('LABOR_RULE');
  const [newCode, setNewCode] = useState('NQ-05');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newImpact, setNewImpact] = useState(0);
  const [saving, setSaving] = useState(false);

  const vision = policies.find((p) => p.section_type === 'VISION');
  const mission = policies.find((p) => p.section_type === 'MISSION');
  const coreValues = policies.filter((p) => p.section_type === 'CORE_VALUE');
  const laborRules = policies.filter((p) => p.section_type === 'LABOR_RULE');
  const rewardRules = policies.filter((p) => p.section_type === 'REWARD_PENALTY_RULE');

  const startEdit = (item: CompanyPolicyItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditContent(item.content);
    setEditImpact(item.amount_impact);
  };

  const handleSaveEdit = async (id: number) => {
    setSaving(true);
    try {
      await erpApi.updatePolicy(
        id,
        { title: editTitle, content: editContent, amount_impact: Number(editImpact) },
        role
      );
      setEditingId(null);
      onUpdated();
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    setSaving(true);
    try {
      await erpApi.createPolicy(
        {
          section_type: newSection,
          code: newCode,
          title: newTitle,
          content: newContent,
          amount_impact: Number(newImpact),
        },
        role
      );
      setShowAddModal(false);
      setNewTitle('');
      setNewContent('');
      onUpdated();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Khối Văn hóa Doanh nghiệp: Tầm nhìn - Sứ mệnh - Giá trị cốt lõi */}
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-blue-950 via-indigo-950 to-slate-900 p-6 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-4">
          <div className="flex items-center gap-2.5">
            <HeartHandshake className="h-6 w-6 text-amber-400" />
            <div>
              <h2 className="text-base font-bold">
                Văn hóa Doanh nghiệp SmartTravel — Tầm nhìn, Sứ mệnh &amp; Giá trị Cốt lõi
              </h2>
              <p className="text-xs text-blue-200">
                Ban hành và bảo trợ văn hóa bởi Giám đốc (CEO) Phạm Minh Dương
              </p>
            </div>
          </div>
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-300">
            Hiến chương Doanh nghiệp Số
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {vision && (
            <div className="rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                <Compass className="h-4 w-4" />
                <span>{vision.title}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-blue-50">{vision.content}</p>
            </div>
          )}
          {mission && (
            <div className="rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <Target className="h-4 w-4" />
                <span>{mission.title}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-blue-50">{mission.content}</p>
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {coreValues.map((cv) => (
            <div
              key={cv.id}
              className="rounded-xl border border-white/10 bg-white/5 p-3.5 transition hover:bg-white/10"
            >
              <div className="text-[11px] font-bold text-amber-300">
                [{cv.code}] {cv.title}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{cv.content}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Khối Nội quy Lao động & Quy định Thưởng / Phạt */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-blue-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Bộ Nội quy Lao động &amp; Quy chế Thưởng KPI / Phạt Vi phạm
              </h3>
              <p className="text-xs text-slate-500">
                Cơ sở pháp lý nội bộ để HR Agent chấm điểm KPI và tính Bảng lương thực lĩnh hàng tháng
              </p>
            </div>
          </div>

          {role === 'CEO' ? (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-red-700"
            >
              <Plus className="h-4 w-4" />
              <span>CEO Ban hành Nội quy mới</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSwitchToCEO}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Lock className="h-3.5 w-3.5 text-red-600" />
              <span>Chuyển sang CEO Phạm Minh Dương để sửa/ban hành nội quy</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Cột Nội quy lao động */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <BookOpen className="h-4 w-4 text-blue-600" />
              <span>Điều khoản Nội quy Lao động &amp; Kỷ luật SLA</span>
            </div>
            {laborRules.map((rule) => (
              <div key={rule.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                {editingId === rule.id ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                    />
                    <textarea
                      rows={3}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border px-2.5 py-1 text-xs font-semibold"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSaveEdit(rule.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1 text-xs font-bold text-white"
                      >
                        <Save className="h-3 w-3" />
                        <span>Lưu ban hành</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-bold text-slate-900">
                        <span className="mr-1.5 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800">
                          {rule.code}
                        </span>
                        {rule.title}
                      </div>
                      {role === 'CEO' && (
                        <button
                          type="button"
                          onClick={() => startEdit(rule)}
                          className="text-slate-400 hover:text-blue-600"
                          title="Chỉnh sửa điều khoản"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{rule.content}</p>
                    <div className="mt-2 text-[10px] text-slate-400">
                      Ký ban hành: {rule.issued_by}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Cột Khung Thưởng KPI & Phạt vi phạm */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <Award className="h-4 w-4 text-emerald-600" />
              <span>Khung Định mức Thưởng KPI &amp; Chế tài Khấu trừ</span>
            </div>
            {rewardRules.map((rule) => {
              const isReward = rule.amount_impact >= 0;
              return (
                <div
                  key={rule.id}
                  className={`rounded-xl border p-3.5 ${
                    isReward
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-rose-200 bg-rose-50/40'
                  }`}
                >
                  {editingId === rule.id ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                      />
                      <textarea
                        rows={2}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        value={editImpact}
                        onChange={(e) => setEditImpact(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        placeholder="Định mức tiền VNĐ (+ thưởng / - phạt)"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border bg-white px-2.5 py-1 text-xs font-semibold"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleSaveEdit(rule.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1 text-xs font-bold text-white"
                        >
                          <Save className="h-3 w-3" />
                          <span>Lưu</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-bold text-slate-900">
                          <span
                            className={`mr-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              isReward
                                ? 'bg-emerald-200 text-emerald-900'
                                : 'bg-rose-200 text-rose-900'
                            }`}
                          >
                            {rule.code}
                          </span>
                          {rule.title}
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              isReward
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {isReward ? '+' : ''}
                            {formatVND(rule.amount_impact)}
                          </span>
                          {role === 'CEO' && (
                            <button
                              type="button"
                              onClick={() => startEdit(rule)}
                              className="text-slate-400 hover:text-blue-600"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {rule.content}
                      </p>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modal CEO Ban hành Nội quy mới */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-red-600" />
                <h4 className="text-sm font-bold text-slate-900">
                  Giám đốc (CEO) Phạm Minh Dương — Ban hành Quy định Mới
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRule} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Nhóm quy định
                  </label>
                  <select
                    value={newSection}
                    onChange={(e) => setNewSection(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium"
                  >
                    <option value="LABOR_RULE">Nội quy Lao động</option>
                    <option value="REWARD_PENALTY_RULE">Quy chế Thưởng / Phạt</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Mã điều khoản
                  </label>
                  <input
                    type="text"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tiêu đề quy định
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="VD: Quy định Bảo mật Thông tin Đoàn khách VIP..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nội dung chi tiết
                </label>
                <textarea
                  rows={3}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Nhập nội dung quy định áp dụng toàn công ty..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  required
                />
              </div>

              {newSection === 'REWARD_PENALTY_RULE' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Mức tiền thưởng (+) hoặc phạt (-) bằng VNĐ
                  </label>
                  <input
                    type="number"
                    value={newImpact}
                    onChange={(e) => setNewImpact(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
                >
                  Ký Ban hành Ngay
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
