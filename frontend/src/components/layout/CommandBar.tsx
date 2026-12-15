import React, { useState } from 'react';
import {
  Bus,
  Calculator,
  Megaphone,
  Mic,
  MicOff,
  Plane,
  Rocket,
  Send,
  Share2,
  Terminal,
} from 'lucide-react';
import { useVoiceCommand } from '../../hooks/useVoiceCommand';

interface CommandBarProps {
  onExecuteCommand: (commandText: string, source: 'VOICE' | 'QUICK_ACTION' | 'MANUAL') => Promise<void>;
  busy: boolean;
}

const QUICK_COMMANDS = [
  {
    label: 'Tất cả làm việc',
    command: 'Tất cả làm việc triển khai chiến dịch du lịch cao điểm',
    icon: Rocket,
    color: 'bg-indigo-600 text-white hover:bg-indigo-700',
  },
  {
    label: 'Tour Đà Nẵng 3N2Đ',
    command: 'Thiết kế tour Đà Nẵng 3 ngày 2 đêm cho đoàn 25 khách 4 sao',
    icon: Plane,
    color: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200 hover:bg-blue-100',
  },
  {
    label: 'Chiến dịch Marketing Hè',
    command: 'Lên chiến dịch quảng bá tour hè Phú Quốc & Đà Nẵng đa kênh',
    icon: Megaphone,
    color: 'bg-pink-50 text-pink-700 ring-1 ring-pink-200 hover:bg-pink-100',
  },
  {
    label: 'Điều phối Xe & HDV',
    command: 'Điều phối xe Universe 45 chỗ, hướng dẫn viên và kiểm tra quỹ phòng khách sạn',
    icon: Bus,
    color: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200 hover:bg-orange-100',
  },
  {
    label: 'Chốt lương tháng này',
    command: 'Chốt lương tháng này và trình bảng lương phân cấp',
    icon: Calculator,
    color: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100',
  },
  {
    label: 'Gửi báo cáo Discord',
    command: 'Gửi báo cáo về Discord tổng hợp tiến độ 5 phòng ban và tài chính',
    icon: Share2,
    color: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200 hover:bg-violet-100',
  },
];

export const CommandBar: React.FC<CommandBarProps> = ({ onExecuteCommand, busy }) => {
  const [textInput, setTextInput] = useState('');

  const { isListening, interimText, voiceError, toggleListening, clearVoiceError } =
    useVoiceCommand((finalTranscript) => {
      setTextInput(finalTranscript);
      onExecuteCommand(finalTranscript, 'VOICE');
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim() || busy) return;
    const cmd = textInput.trim();
    setTextInput('');
    await onExecuteCommand(cmd, 'MANUAL');
  };

  return (
    <section className="border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-blue-50/40">
      <div className="mx-auto max-w-[1440px] px-4 py-3">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          {/* Nút Micro Giọng nói Tiếng Việt + Ô nhập lệnh tự nhiên */}
          <form onSubmit={handleSubmit} className="flex flex-1 items-center gap-2">
            <button
              type="button"
              onClick={toggleListening}
              className={`relative flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold shadow-sm transition ${
                isListening
                  ? 'bg-red-600 text-white ring-4 ring-red-200'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
              title="Nhận diện giọng nói tiếng Việt trực tiếp (Web Speech API vi-VN)"
            >
              {isListening ? (
                <>
                  <Mic className="h-4 w-4 animate-bounce" />
                  <span>Đang nghe Tiếng Việt...</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4 text-emerald-400" />
                  <span>Ra lệnh Giọng nói</span>
                </>
              )}
            </button>

            <div className="relative flex-1">
              <Terminal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={isListening && interimText ? interimText : textInput}
                onChange={(e) => {
                  if (voiceError) clearVoiceError();
                  setTextInput(e.target.value);
                }}
                placeholder='Nói hoặc nhập lệnh (VD: "Thiết kế tour Phú Quốc 4 ngày 3 đêm 30 khách", "Tất cả làm việc", "Chốt lương tháng này"...)'
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-24 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <button
                type="submit"
                disabled={busy || !textInput.trim()}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-40"
              >
                <Send className="h-3 w-3" />
                <span>Giao việc</span>
              </button>
            </div>
          </form>

          {/* Thanh Nút lệnh nhanh 1 chạm dự phòng khi hội trường ồn */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold text-slate-500">Lệnh nhanh 1 chạm:</span>
            {QUICK_COMMANDS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  disabled={busy}
                  onClick={() => onExecuteCommand(item.command, 'QUICK_ACTION')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${item.color}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {voiceError && (
          <div className="mt-2 flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
            <div className="flex items-center gap-1.5">
              <MicOff className="h-3.5 w-3.5 text-amber-600" />
              <span>{voiceError}</span>
            </div>
            <button
              type="button"
              onClick={clearVoiceError}
              className="font-semibold text-amber-900 underline"
            >
              Đóng
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
