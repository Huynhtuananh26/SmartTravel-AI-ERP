import { useCallback, useEffect, useRef, useState } from 'react';
import { API_V1, erpApi } from '../services/api';
import { sound5D } from '../services/sound5D';
import { AutopilotState, DashboardOverview, DiscordToastData, TabKey } from '../types/erp';

/**
 * Ràng buộc kỹ thuật #2 & #5:
 * - Duy trì kết nối Server-Sent Events (SSE) tới `/api/v1/events/stream`.
 * - Tự động kết nối lại SSE khi đứt kết nối VÀ kích hoạt fallback polling định kỳ mỗi 2 giây khi SSE gián đoạn
 *   hoặc khi có tác vụ đang xử lý, đảm bảo Văn phòng AI 2D luôn mượt 100%.
 * - Nhận sự kiện `autopilot_progress` để tự động chuyển Tab và sự kiện `discord_toast` để bật hộp thông báo nổi.
 */
export function useRealtimeERP(onAutoSwitchTab: (tab: TabKey) => void) {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [autopilot, setAutopilot] = useState<AutopilotState>({
    running: false,
    step: 0,
    total_steps: 4,
    title: '',
    detail: '',
    target_tab: 'office',
  });
  const [discordToast, setDiscordToast] = useState<DiscordToastData | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [payrollCelebrationSignal, setPayrollCelebrationSignal] = useState(0);

  const lastSwitchedStepRef = useRef<string>('');
  const lastToastStampRef = useRef<string>('');
  const lastPaidPayrollIdRef = useRef<number | null>(null);
  const switchTabRef = useRef(onAutoSwitchTab);
  switchTabRef.current = onAutoSwitchTab;

  const fetchOverview = useCallback(async () => {
    try {
      const data = await erpApi.getOverview();
      setOverview(data);
      setLoading(false);

      if (data.latest_payroll?.approval_status === 'CEO_APPROVED_PAID') {
        if (
          lastPaidPayrollIdRef.current !== null &&
          lastPaidPayrollIdRef.current !== data.latest_payroll.id
        ) {
          setPayrollCelebrationSignal((s) => s + 1);
        }
        lastPaidPayrollIdRef.current = data.latest_payroll.id;
      } else if (lastPaidPayrollIdRef.current === null) {
        lastPaidPayrollIdRef.current = -1;
      }

      if (data.autopilot) {
        setAutopilot(data.autopilot);
        const stepKey = `${data.autopilot.running}-${data.autopilot.step}-${data.autopilot.target_tab}`;
        if (data.autopilot.running && data.autopilot.step > 0 && stepKey !== lastSwitchedStepRef.current) {
          lastSwitchedStepRef.current = stepKey;
          switchTabRef.current(data.autopilot.target_tab);
        }
      }

      if (data.last_discord_toast && data.last_discord_toast.timestamp !== lastToastStampRef.current) {
        if (lastToastStampRef.current !== '') {
          setDiscordToast(data.last_discord_toast);
        }
        lastToastStampRef.current = data.last_discord_toast.timestamp;
      } else if (data.last_discord_toast && lastToastStampRef.current === '') {
        lastToastStampRef.current = data.last_discord_toast.timestamp;
      }
    } catch {
      setLoading(false);
    }
  }, []);

  const triggerRefresh = useCallback(() => {
    fetchOverview();
    setRefreshTick((t) => t + 1);
  }, [fetchOverview]);

  // Kết nối SSE kèm cơ chế tự động kết nối lại
  useEffect(() => {
    fetchOverview();

    let es: EventSource | null = null;
    let reconnectTimer: number | null = null;
    let unmounted = false;

    const connectSSE = () => {
      if (unmounted) return;
      try {
        es = new EventSource(`${API_V1}/events/stream`);

        es.onopen = () => {
          if (!unmounted) setSseConnected(true);
        };

        es.onmessage = (event) => {
          if (unmounted) return;
          setSseConnected(true);
          try {
            const payload = JSON.parse(event.data);
            const evType: string = payload.type;
            const evData = payload.data;

            if (evType === 'autopilot_progress' && evData) {
              setAutopilot(evData);
              const stepKey = `${evData.running}-${evData.step}-${evData.target_tab}`;
              if (evData.running && evData.target_tab && stepKey !== lastSwitchedStepRef.current) {
                lastSwitchedStepRef.current = stepKey;
                switchTabRef.current(evData.target_tab as TabKey);
              }
              if (!evData.running && evData.step === 0) {
                lastSwitchedStepRef.current = '';
              }
            }

            if (evType === 'task_completed') {
              sound5D.playTaskCompleteChime();
            }

            if (evType === 'payroll_paid' && evData) {
              lastPaidPayrollIdRef.current = evData.id ?? lastPaidPayrollIdRef.current;
              setPayrollCelebrationSignal((s) => s + 1);
              sound5D.speakVietnamese(
                'Giám đốc Phạm Minh Dương đã phê duyệt và giải ngân bảng lương toàn công ty.'
              );
            }

            if (evType === 'discord_toast' && evData) {
              lastToastStampRef.current = evData.timestamp || String(Date.now());
              setDiscordToast(evData as DiscordToastData);
              sound5D.playDiscordPing();
            }

            if (evType !== 'connected') {
              fetchOverview();
              setRefreshTick((t) => t + 1);
            }
          } catch {
            // ignore malformed event
          }
        };

        es.onerror = () => {
          setSseConnected(false);
          if (es) {
            es.close();
            es = null;
          }
          if (!unmounted) {
            reconnectTimer = window.setTimeout(connectSSE, 3000);
          }
        };
      } catch {
        setSseConnected(false);
        if (!unmounted) {
          reconnectTimer = window.setTimeout(connectSSE, 3000);
        }
      }
    };

    connectSSE();

    return () => {
      unmounted = true;
      if (es) es.close();
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
    };
  }, [fetchOverview]);

  // Fallback Polling định kỳ mỗi 2 giây khi SSE bị ngắt hoặc khi có Agent / Auto-Pilot đang chạy
  const hasActiveWork =
    !sseConnected ||
    autopilot.running ||
    Boolean(overview?.agents?.some((a) => a.status === 'PROCESSING' || a.status === 'PENDING_APPROVAL'));

  useEffect(() => {
    if (!hasActiveWork) return;
    const interval = window.setInterval(() => {
      fetchOverview();
      setRefreshTick((t) => t + 1);
    }, 2000);
    return () => window.clearInterval(interval);
  }, [hasActiveWork, fetchOverview]);

  return {
    overview,
    loading,
    sseConnected,
    autopilot,
    discordToast,
    dismissDiscordToast: () => setDiscordToast(null),
    showManualDiscordToast: (toast: DiscordToastData) => setDiscordToast(toast),
    dismissAutopilotBanner: () =>
      setAutopilot((prev) => ({ ...prev, step: 0, title: '', detail: '' })),
    refreshTick,
    payrollCelebrationSignal,
    triggerPayrollCelebration: () => setPayrollCelebrationSignal((s) => s + 1),
    triggerRefresh,
  };
}
