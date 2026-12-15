/**
 * Tầng Âm thanh Công nghệ & Giọng nói Trợ lý AI Tiếng Việt (5D Multi-Sensory Engine - 100% Offline)
 * Sử dụng thuần Web Audio API & Web Speech Synthesis (vi-VN), không cần tải bất kỳ file mp3/wav ngoại vi nào.
 */
class Sound5DEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private voiceEnabled = true;

  constructor() {
    try {
      const saved = window.localStorage.getItem('smarttravel_sound5d');
      if (saved !== null) {
        this.enabled = saved === 'true';
        this.voiceEnabled = saved === 'true';
      }
    } catch {
      // ignore storage errors
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(val: boolean): void {
    this.enabled = val;
    this.voiceEnabled = val;
    try {
      window.localStorage.setItem('smarttravel_sound5d', String(val));
    } catch {
      // ignore
    }
    if (!val && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    } else if (val) {
      this.playCommandBeep();
    }
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // ignore audio errors
    }
  }

  /** Âm thanh công nghệ nhẹ khi bấm lệnh / chọn phòng ban 3D */
  public playCommandBeep(): void {
    this.playTone(587.33, 0, 0.11, 'sine', 0.06); // D5
    this.playTone(880.0, 0.06, 0.16, 'triangle', 0.065); // A5
  }

  /** Âm thanh hoàn thành nhiệm vụ AI trong trẻo */
  public playTaskCompleteChime(): void {
    this.playTone(523.25, 0, 0.14, 'sine', 0.06); // C5
    this.playTone(659.25, 0.08, 0.16, 'sine', 0.065); // E5
    this.playTone(783.99, 0.16, 0.22, 'triangle', 0.07); // G5
    this.playTone(1046.5, 0.25, 0.32, 'sine', 0.075); // C6
  }

  /** Âm thanh đồng bộ báo cáo lên trạm Discord Hub */
  public playDiscordPing(): void {
    this.playTone(740.0, 0, 0.12, 'sine', 0.055);
    this.playTone(987.77, 0.09, 0.22, 'sine', 0.065);
  }

  /** Hiệu ứng âm thanh Chuông vàng & Pháo hoa khi CEO Phạm Minh Dương chi trả bảng lương */
  public playPayrollCelebration(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, idx) => {
      this.playTone(f, idx * 0.07, 0.35, 'triangle', 0.08);
    });
    // Tiếng đồng xu lấp lánh
    for (let i = 0; i < 6; i++) {
      this.playTone(1760 + i * 140, 0.42 + i * 0.06, 0.14, 'sine', 0.045);
    }
  }

  /** Trợ lý Giọng nói AI đọc thông báo quản trị ngắn gọn bằng Tiếng Việt */
  public speakVietnamese(text: string): void {
    if (!this.enabled || !this.voiceEnabled || typeof window === 'undefined') return;
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'vi-VN';
      utter.rate = 1.06;
      utter.pitch = 1.02;
      utter.volume = 0.88;

      const voices = window.speechSynthesis.getVoices();
      const viVoice = voices.find(
        (v) => v.lang.toLowerCase().includes('vi') || v.name.toLowerCase().includes('viet')
      );
      if (viVoice) {
        utter.voice = viVoice;
      }
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore TTS errors
    }
  }
}

export const sound5D = new Sound5DEngine();
