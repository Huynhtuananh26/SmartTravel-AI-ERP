import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
}

export function useVoiceCommand(onFinalTranscript: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const callbackRef = useRef(onFinalTranscript);
  callbackRef.current = onFinalTranscript;

  useEffect(() => {
    const Win = window as any;
    const SpeechRec = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSupported(false);
      return;
    }

    const rec: SpeechRecognitionInstance = new SpeechRec();
    rec.lang = 'vi-VN';
    rec.continuous = false;
    rec.interimResults = true;

    rec.onresult = (event: any) => {
      let interim = '';
      let finalStr = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalStr += transcript;
        } else {
          interim += transcript;
        }
      }
      if (interim) setInterimText(interim);
      if (finalStr.trim()) {
        setInterimText(finalStr.trim());
        callbackRef.current(finalStr.trim());
      }
    };

    rec.onerror = (event: any) => {
      setIsListening(false);
      if (event.error === 'not-allowed') {
        setVoiceError('Trình duyệt chưa được cấp quyền Micro. Bạn có thể dùng thanh Lệnh nhanh 1 chạm bên cạnh!');
      } else if (event.error === 'no-speech') {
        setVoiceError('Chưa nghe rõ câu lệnh tiếng Việt. Mời bạn bấm Micro nói lại hoặc dùng nút Lệnh nhanh.');
      } else {
        setVoiceError(`Thông báo Micro (${event.error}). Hãy dùng nút Lệnh nhanh 1 chạm dự phòng.`);
      }
    };

    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;
  }, []);

  const toggleListening = useCallback(() => {
    setVoiceError(null);
    if (!supported || !recognitionRef.current) {
      setVoiceError('Trình duyệt hiện tại không hỗ trợ Web Speech API (khuyên dùng Chrome/Edge) hoặc dùng nút Lệnh nhanh.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        setInterimText('');
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    }
  }, [isListening, supported]);

  return {
    isListening,
    interimText,
    voiceError,
    supported,
    toggleListening,
    clearVoiceError: () => setVoiceError(null),
  };
}
