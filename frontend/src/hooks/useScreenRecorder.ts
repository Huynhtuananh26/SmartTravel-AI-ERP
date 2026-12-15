import { useCallback, useRef, useState } from 'react';

/**
 * Ràng buộc kỹ thuật #5:
 * Quay & Xuất Video Demo trực tiếp bằng MediaRecorder API, tích hợp tùy chọn bật/tắt
 * "Ghi âm giọng thuyết minh (Micro)" trộn luồng qua Web Audio API (tự bỏ qua an toàn nếu máy không có micro).
 */
export function useScreenRecorder(onSaved?: (filename: string) => void) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [includeMic, setIncludeMic] = useState(true);
  const [recorderMessage, setRecorderMessage] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamsToStopRef = useRef<MediaStream[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const cleanupResources = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamsToStopRef.current.forEach((st) => {
      st.getTracks().forEach((tr) => tr.stop());
    });
    streamsToStopRef.current = [];
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setIsRecording(false);
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      cleanupResources();
    }
  }, [cleanupResources]);

  const startRecording = useCallback(async () => {
    setRecorderMessage(null);
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: true,
        // @ts-expect-error Thuộc tính hỗ trợ trên Chromium để ưu tiên chọn nhanh tab SmartTravel
        preferCurrentTab: true,
      });
      streamsToStopRef.current.push(displayStream);

      let micStream: MediaStream | null = null;
      if (includeMic && navigator.mediaDevices?.getUserMedia) {
        try {
          micStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
          streamsToStopRef.current.push(micStream);
        } catch {
          // Tự động bỏ qua an toàn nếu máy không có micro hoặc người dùng từ chối micro
          micStream = null;
        }
      }

      // Trộn âm thanh hệ thống/tab + giọng thuyết minh Micro (nếu có) qua Web Audio API
      let finalAudioTracks: MediaStreamTrack[] = [];
      const hasDisplayAudio = displayStream.getAudioTracks().length > 0;
      const hasMicAudio = Boolean(micStream && micStream.getAudioTracks().length > 0);

      if (hasDisplayAudio && hasMicAudio && micStream) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx: AudioContext = new AudioCtx();
        audioCtxRef.current = ctx;
        const dest = ctx.createMediaStreamDestination();

        const sysSource = ctx.createMediaStreamSource(new MediaStream(displayStream.getAudioTracks()));
        sysSource.connect(dest);

        const micSource = ctx.createMediaStreamSource(new MediaStream(micStream.getAudioTracks()));
        micSource.connect(dest);

        finalAudioTracks = dest.stream.getAudioTracks();
      } else if (hasMicAudio && micStream) {
        finalAudioTracks = micStream.getAudioTracks();
      } else if (hasDisplayAudio) {
        finalAudioTracks = displayStream.getAudioTracks();
      }

      const combinedStream = new MediaStream([
        ...displayStream.getVideoTracks(),
        ...finalAudioTracks,
      ]);

      const mimeCandidates = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ];
      const chosenMime =
        mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

      chunksRef.current = [];
      const recorder = chosenMime
        ? new MediaRecorder(combinedStream, { mimeType: chosenMime })
        : new MediaRecorder(combinedStream);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: chosenMime || 'video/webm' });
        if (blob.size > 0) {
          const now = new Date();
          const pad = (n: number) => String(n).padStart(2, '0');
          const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(
            now.getHours()
          )}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
          const filename = `SmartTravel_AI_ERP_Demo_${stamp}.webm`;

          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.setTimeout(() => URL.revokeObjectURL(url), 5000);

          setRecorderMessage(`Đã xuất và tải xuống file video: ${filename}`);
          if (onSaved) onSaved(filename);
        }
        cleanupResources();
      };

      // Nếu người dùng bấm nút "Stop sharing" mặc định của trình duyệt
      const videoTrack = displayStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.onended = () => {
          stopRecording();
        };
      }

      mediaRecorderRef.current = recorder;
      recorder.start(500);
      setRecordingSeconds(0);
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      cleanupResources();
      if (err?.name !== 'NotAllowedError') {
        setRecorderMessage('Không thể khởi tạo quay màn hình. Vui lòng thử lại trên Chrome hoặc Edge.');
      }
    }
  }, [cleanupResources, includeMic, onSaved, stopRecording]);

  return {
    isRecording,
    recordingSeconds,
    includeMic,
    setIncludeMic,
    startRecording,
    stopRecording,
    recorderMessage,
    clearRecorderMessage: () => setRecorderMessage(null),
  };
}
