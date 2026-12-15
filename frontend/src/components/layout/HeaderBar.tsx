import React from 'react';
import {
  Building2,
  Cpu,
  Mic,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Square,
  UserCheck,
  Video,
  Volume2,
  VolumeX,
  Wallet,
  Wifi,
} from 'lucide-react';
import { formatVND } from '../../services/api';
import { DashboardOverview, UserRole } from '../../types/erp';

interface HeaderBarProps {
  overview: DashboardOverview | null;
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  sseConnected: boolean;
  autopilotRunning: boolean;
  onStartAutopilot: () => void;
  isRecording: boolean;
  recordingSeconds: number;
  includeMic: boolean;
  onToggleIncludeMic: (val: boolean) => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  overview,
  role,
  onChangeRole,
  sseConnected,
  autopilotRunning,
  onStartAutopilot,
  isRecording,
  recordingSeconds,
  includeMic,
  onToggleIncludeMic,
  onStartRecording,
  onStopRecording,
  soundEnabled,
  onToggleSound,
}) => {
  const cashBalance = overview?.finance?.cash_balance ?? 625_000_000;
  const aiMode = overview?.active_ai_mode ?? 'SMART_SIMULATION';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur shadow-sm">
      <div className="mx-auto max-w-[1440px] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Thương hiệu & Trạng thái hệ thống */}
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-md shadow-blue-600/20">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                  SmartTravel <span className="text-blue-600">AI-ERP</span>
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    aiMode === 'GEMINI_LIVE'
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
                  }`}
                >
                  <Cpu className="h-3.5 w-3.5" />
                  {aiMode === 'GEMINI_LIVE' ? 'Gemini AI Live' : 'Smart Simulation Ready'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    sseConnected
                      ? 'bg-green-50 text-green-700 ring-1 ring-green-200'
                      : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                  }`}
                  title={
                    sseConnected
                      ? 'Đang kết nối luồng thời gian thực SSE'
                      : 'Đang đồng bộ dự phòng Polling 2 giây'
                  }
                >
                  <Wifi className="h-3 w-3" />
                  {sseConnected ? 'Realtime SSE' : 'Sync 2s'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Bản sao số Doanh nghiệp 5D (5D Enterprise Digital Twin) • CNTT 18-03
              </p>
            </div>
          </div>

          {/* Quỹ tiền mặt & Chuyển đổi vai trò lãnh đạo 1 chạm */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-1.5">
              <Wallet className="h-4 w-4 text-amber-600" />
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                  Quỹ Tiền Mặt Công Ty
                </div>
                <div className="text-sm font-bold tabular-nums text-slate-900">
                  {formatVND(cashBalance)}
                </div>
              </div>
            </div>

            {/* Bộ chuyển đổi vai trò COO Huỳnh Tuấn Anh <-> CEO Phạm Minh Dương */}
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => onChangeRole('COO')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  role === 'COO'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>COO: Huỳnh Tuấn Anh</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeRole('CEO')}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  role === 'CEO'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>CEO: Phạm Minh Dương</span>
              </button>
            </div>
          </div>

          {/* Cụm nút Loa 5D, Kịch bản Demo Tự động & Quay Video Demo */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleSound}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                soundEnabled
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
              title="Bật/Tắt Âm thanh 5D & Giọng nói AI Tiếng Việt"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? 'Loa 5D' : 'Tắt tiếng'}</span>
            </button>

            <button
              type="button"
              onClick={onStartAutopilot}
              disabled={autopilotRunning}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-sm transition ${
                autopilotRunning
                  ? 'cursor-wait bg-purple-400'
                  : 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700'
              }`}
            >
              {autopilotRunning ? (
                <Sparkles className="h-4 w-4 animate-spin" />
              ) : (
                <PlayCircle className="h-4 w-4" />
              )}
              <span>
                {autopilotRunning ? 'Đang chạy Auto-Pilot...' : 'Chạy Kịch bản Demo Tự động'}
              </span>
            </button>

            {/* Tùy chọn bật/tắt Micro thuyết minh + Nút Quay & Xuất Video Demo */}
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
              {!isRecording && (
                <label
                  className="flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-white"
                  title="Trộn thêm giọng thuyết minh từ Micro khi quay màn hình (tự bỏ qua an toàn nếu không có Micro)"
                >
                  <input
                    type="checkbox"
                    checked={includeMic}
                    onChange={(e) => onToggleIncludeMic(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                  />
                  <Mic className="h-3 w-3 text-slate-500" />
                  <span>Ghi âm Micro</span>
                </label>
              )}

              {!isRecording ? (
                <button
                  type="button"
                  onClick={onStartRecording}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700"
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>Quay &amp; Xuất Video Demo</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStopRecording}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm ring-2 ring-red-300 transition hover:bg-red-700"
                >
                  <span className="h-2 w-2 animate-ping rounded-full bg-white" />
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Dừng &amp; Tải Video ({formatTimer(recordingSeconds)})</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
