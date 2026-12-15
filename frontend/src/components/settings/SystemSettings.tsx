import React, { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  KeyRound,
  RotateCcw,
  Save,
  Send,
  Share2,
  Sparkles,
} from 'lucide-react';
import { erpApi, formatVND } from '../../services/api';
import { DashboardOverview, DiscordToastData, SystemSettingsData } from '../../types/erp';

interface SystemSettingsProps {
  overview: DashboardOverview | null;
  onSettingsSaved: () => void;
  onDiscordToast: (toast: DiscordToastData) => void;
}

export const SystemSettings: React.FC<SystemSettingsProps> = ({
  overview,
  onSettingsSaved,
  onDiscordToast,
}) => {
  const [settings, setSettings] = useState<SystemSettingsData | null>(null);
  const [geminiKey, setGeminiKey] = useState('');
  const [geminiModel, setGeminiModel] = useState('gemini-2.5-flash');
  const [aiModePref, setAiModePref] = useState<'HYBRID' | 'SIMULATION_ONLY'>('HYBRID');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [autoDiscord, setAutoDiscord] = useState(true);

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    try {
      const data = await erpApi.getSettings();
      setSettings(data);
      setGeminiModel(data.gemini_model || 'gemini-2.5-flash');
      setAiModePref(data.ai_mode_preference || 'HYBRID');
      setWebhookUrl(data.discord_webhook_url || '');
      setAutoDiscord(data.auto_discord_notify);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      const payload: any = {
        gemini_model: geminiModel,
        ai_mode_preference: aiModePref,
        discord_webhook_url: webhookUrl,
        auto_discord_notify: autoDiscord,
      };
      if (geminiKey.trim()) {
        payload.gemini_api_key = geminiKey.trim();
      }
      const updated = await erpApi.updateSettings(payload);
      setSettings(updated);
      setGeminiKey('');
      setStatusMsg('Đã lưu cấu hình Hybrid AI & Discord Webhook bền vững vào SQLite Volume!');
      onSettingsSaved();
    } catch (err: any) {
      setStatusMsg(`Lỗi: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleClearGeminiKey = async () => {
    setBusy(true);
    try {
      const updated = await erpApi.updateSettings({ gemini_api_key: '' });
      setSettings(updated);
      setGeminiKey('');
      setStatusMsg('Đã xóa Gemini API Key và chuyển sang chế độ Smart Simulation Fallback 100%.');
      onSettingsSaved();
    } finally {
      setBusy(false);
    }
  };

  const handleTestDiscord = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await erpApi.testDiscordWebhook(webhookUrl);
      onDiscordToast(res);
      setStatusMsg(res.status_text);
    } catch (err: any) {
      setStatusMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSendFullReport = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      if (webhookUrl !== settings?.discord_webhook_url) {
        await erpApi.updateSettings({ discord_webhook_url: webhookUrl });
      }
      const res = await erpApi.sendDiscordReport();
      onDiscordToast(res);
      setStatusMsg(res.status_text);
    } catch (err: any) {
      setStatusMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResetDemo = async () => {
    if (
      !window.confirm(
        'Khôi phục dữ liệu mẫu ban đầu (Quỹ 625.000.000đ & Bảng lương dự thảo) để chuẩn bị lượt thuyết trình mới? (API Key và Discord Webhook của bạn vẫn được giữ nguyên)'
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      const res = await erpApi.resetDemoData();
      setStatusMsg(res.message);
      onSettingsSaved();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Cột trái: Form cấu hình Hybrid AI & Discord Webhook */}
      <form onSubmit={handleSave} className="space-y-5 lg:col-span-7">
        {/* Tích hợp Discord Webhook */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Share2 className="h-5 w-5 text-indigo-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Tích hợp Báo cáo Tự động về Discord (Rich Embeds)
              </h3>
              <p className="text-xs text-slate-500">
                Tự động đẩy báo cáo phân màu theo phòng ban và tổng kết chi trả bảng lương về kênh Discord
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <div className="relative">
              <label className="mb-1 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Discord Webhook URL</span>
                {settings?.has_discord_webhook && (
                  <span className="text-[11px] font-semibold text-emerald-700">
                    ● Đã kết nối Webhook sẵn sàng
                  </span>
                )}
              </label>
              <input
                type="password"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://discord.com/api/webhooks/..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={autoDiscord}
                onChange={(e) => setAutoDiscord(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              <span>
                Tự động gửi thẻ Discord Embed ngay khi Nhân viên AI hoàn thành việc hoặc khi CEO duyệt chi lương
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={handleTestDiscord}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Test Kết nối Discord</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleSendFullReport}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 disabled:opacity-40"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Gửi Báo cáo Tổng hợp ERP Ngay</span>
              </button>
            </div>
          </div>
        </div>

        {/* Chế độ AI Linh hoạt (Hybrid AI Mode) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Bot className="h-5 w-5 text-blue-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Động cơ Hybrid AI (Google Gemini + Smart Simulation Fallback)
              </h3>
              <p className="text-xs text-slate-500">
                Tự động bảo vệ timeout 10 giây — Luôn vận hành mượt 100% kể cả khi mất mạng lúc bảo vệ
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                className={`cursor-pointer rounded-xl border p-3 text-xs transition ${
                  aiModePref === 'HYBRID'
                    ? 'border-blue-500 bg-blue-50/60 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <input
                    type="radio"
                    name="aimode"
                    checked={aiModePref === 'HYBRID'}
                    onChange={() => setAiModePref('HYBRID')}
                  />
                  <span>Hybrid AI (Khuyên dùng)</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-600">
                  Ưu tiên gọi Gemini API thật khi có Key; tự chuyển sang Smart Fallback nếu chưa có Key hoặc rớt mạng.
                </p>
              </label>

              <label
                className={`cursor-pointer rounded-xl border p-3 text-xs transition ${
                  aiModePref === 'SIMULATION_ONLY'
                    ? 'border-blue-500 bg-blue-50/60 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <input
                    type="radio"
                    name="aimode"
                    checked={aiModePref === 'SIMULATION_ONLY'}
                    onChange={() => setAiModePref('SIMULATION_ONLY')}
                  />
                  <span>Smart Simulation Offline 100%</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-600">
                  Chạy 100% kho kịch bản lữ hành nội bộ tốc độ tức thì, không gọi ra Internet.
                </p>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 flex items-center justify-between text-xs font-bold text-slate-700">
                  <span className="flex items-center gap-1">
                    <KeyRound className="h-3.5 w-3.5 text-slate-500" />
                    Google Gemini API Key
                  </span>
                  {settings?.has_gemini_key && (
                    <span className="text-[11px] font-semibold text-emerald-700">
                      Đã lưu: {settings.gemini_key_masked}
                    </span>
                  )}
                </label>
                <input
                  type="password"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder={
                    settings?.has_gemini_key
                      ? 'Nhập Key mới nếu muốn thay đổi...'
                      : 'AIzaSy... (Để trống vẫn chạy mượt Smart Simulation)'
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-mono"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Gemini Model</label>
                <input
                  type="text"
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-40"
              >
                <Save className="h-4 w-4" />
                <span>Lưu Toàn bộ Cấu hình</span>
              </button>

              {settings?.has_gemini_key && (
                <button
                  type="button"
                  onClick={handleClearGeminiKey}
                  className="text-xs font-semibold text-rose-600 underline"
                >
                  Xóa Gemini Key đã lưu
                </button>
              )}
            </div>
          </div>
        </div>

        {statusMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />
            <span>{statusMsg}</span>
          </div>
        )}
      </form>

      {/* Cột phải: Bản xem trước Thẻ Discord Embed & Quản trị Kịch bản Thuyết trình */}
      <div className="space-y-5 lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-[#2b2d31] p-5 text-slate-100 shadow-md">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-bold text-indigo-300">
              Bản xem trước Thẻ Báo cáo Discord Rich Embed
            </span>
            <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold text-indigo-300">
              SmartTravel AI-ERP Bot
            </span>
          </div>

          <div className="rounded-lg border-l-4 border-indigo-500 bg-[#1e1f22] p-4 text-xs">
            <div className="font-bold text-white">
              📊 BÁO CÁO TỔNG HỢP ĐIỀU HÀNH &amp; TÀI CHÍNH SMARTTRAVEL AI-ERP
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
              Báo cáo quản trị thời gian thực từ hệ thống SmartTravel AI-ERP.
              <br />• <strong>CEO:</strong> Phạm Minh Dương | <strong>COO:</strong> Huỳnh Tuấn Anh
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5 text-[11px]">
              <div className="rounded bg-white/5 p-2">
                <div className="font-bold text-slate-400">🏦 Quỹ Tiền Mặt</div>
                <div className="mt-0.5 font-bold text-amber-400">
                  {formatVND(overview?.finance?.cash_balance ?? 625_000_000)}
                </div>
              </div>
              <div className="rounded bg-white/5 p-2">
                <div className="font-bold text-slate-400">💎 Lợi Nhuận Ròng</div>
                <div className="mt-0.5 font-bold text-emerald-400">
                  {formatVND(overview?.finance?.net_profit ?? 275_000_000)}
                </div>
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-400">
              SmartTravel AI-ERP • Phân màu tự động theo 5 phòng ban
            </div>
          </div>
        </div>

        {/* Khôi phục dữ liệu mẫu trước giờ lên bục thuyết trình */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h4 className="text-sm font-bold text-slate-900">
            Công cụ Chuẩn bị Trước Giờ Bảo vệ / Thuyết trình
          </h4>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Đưa Quỹ tiền mặt về mức khởi điểm chuẩn (<strong>625.000.000 ₫</strong>), làm mới trạng thái 5 AI Agents và khôi phục Bảng lương về bước dự thảo để sẵn sàng trình diễn lại từ đầu.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={handleResetDemo}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Khôi phục Dữ liệu Mẫu Gốc (Giữ nguyên API Key &amp; Webhook)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
