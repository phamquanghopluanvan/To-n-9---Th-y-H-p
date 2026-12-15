import React, { useState, useRef, useEffect, useCallback } from 'react';
import { MathView } from './MathView';
import { AiMessageContent, MathZoomLevel } from './AiMessageContent';
import { useAuth } from '../contexts/AuthContext';
import { normalizeClientAiErrorMessage } from '../utils/aiError';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import {
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Image as ImageIcon,
  Globe,
  Send,
  Loader2,
  Trash2,
  Download,
  Upload,
  Sparkles,
  ExternalLink,
  Volume2,
  Wand2,
  X,
  RefreshCw,
  Copy,
  Check,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface GroundingSource {
  title: string;
  uri: string;
}

interface ChatMessageItem {
  id: string;
  role: 'user' | 'model';
  text: string;
  model: string;
  sources?: GroundingSource[];
}

type TutorSubTab = 'chat' | 'voice' | 'image';

const QUICK_CHAT_PROMPTS: Array<{ label: string; prompt: string; enableSearch?: boolean }> = [
  {
    label: 'Giải hệ phương trình bậc nhất 2 ẩn',
    prompt: 'Giải thích nhanh các bước giải hệ phương trình bậc nhất hai ẩn bằng phương pháp thế và cộng đại số.',
  },
  {
    label: 'Hệ thức Viète $x^2 - 5x + 6 = 0$',
    prompt: 'Trình bày định lí Viète và áp dụng tính $x_1 + x_2$, $x_1 x_2$, $x_1^2 + x_2^2$ cho phương trình $x^2 - 5x + 6 = 0$.',
  },
  {
    label: 'Tỉ số lượng giác $\\sin, \\cos, \\tan$',
    prompt: 'Tóm tắt tỉ số lượng giác của góc nhọn và các hệ thức giữa cạnh và góc trong tam giác vuông.',
  },
  {
    label: 'Cấu trúc đề thi Toán 9 mới nhất',
    prompt: 'Tra cứu cấu trúc đề thi môn Toán lớp 9 và đề thi vào lớp 10 mới nhất theo chương trình GDPT 2018.',
    enableSearch: true,
  },
];

const QUICK_IMAGE_PROMPTS = [
  'Minh họa trực quan ứng dụng Parabol y = ax^2 làm cổng vòm cầu bắc qua sông trong ánh nắng chiều, phong cách sách giáo khoa khoa học rõ nét, không chữ.',
  'Minh họa thực tế bài toán đo chiều cao tháp cổ bằng giác kế và tỉ số lượng giác góc nhọn từ mặt đất, phong cách vẽ kỹ thuật màu sáng sạch, không chữ.',
  'Minh họa đường tròn, tiếp tuyến và góc nội tiếp trên bảng hình học sáng rõ, phong cách toán học hiện đại rõ ràng, không chữ.',
  'Minh họa hình trụ, hình nón và hình cầu trong thực tế đời sống (lon nước, nón lá, quả địa cầu), nền sáng học thuật sắc nét, không chữ.',
];

// Manual 16-bit PCM encoding for Gemini Live 16kHz input
function float32ToPcm16Base64(float32Array: Float32Array): string {
  const int16 = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Manual 16-bit PCM decoding for Gemini Live 24kHz output
function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

export interface ExternalAiPrompt {
  id: number;
  text: string;
  autoSend?: boolean;
}

interface AiTutorViewProps {
  isFloating?: boolean;
  externalPrompt?: ExternalAiPrompt | null;
  onConsumeExternalPrompt?: () => void;
}

export const AiTutorView: React.FC<AiTutorViewProps> = ({
  isFloating = false,
  externalPrompt = null,
  onConsumeExternalPrompt,
}) => {
  const { user, signInWithGoogle } = useAuth();
  const [subTab, setSubTab] = useState<TutorSubTab>('chat');
  const lastHandledPromptIdRef = useRef<number | null>(null);

  // --- TAB 1: CHAT & GOOGLE SEARCH STATE ---
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    {
      id: 'welcome',
      role: 'model',
      model: 'gemini-4-hydrogen',
      text: 'Xin chào! Tôi là **Trợ lý AI Toán 9**. Bạn có thể hỏi lời giải từng bước, công thức, mẹo làm bài hoặc bật **Tra cứu Google Search** để tìm thông tin học thuật và đề thi cập nhật nhất.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatModel, setChatModel] = useState<'gemini-4-hydrogen' | 'gemini-3.1-flash-lite'>('gemini-4-hydrogen');
  const [useSearch, setUseSearch] = useState(false);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [mathZoom, setMathZoom] = useState<MathZoomLevel>(() => {
    if (typeof window === 'undefined') return 'md';
    const saved = window.localStorage.getItem('toan9_ai_math_zoom_v1');
    if (saved === 'sm' || saved === 'md' || saved === 'lg' || saved === 'xl') return saved;
    return 'md';
  });
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const chatTextareaRef = useRef<HTMLTextAreaElement>(null);

  const ZOOM_LEVELS: MathZoomLevel[] = ['sm', 'md', 'lg', 'xl'];
  const ZOOM_LABELS: Record<MathZoomLevel, string> = {
    sm: '90%',
    md: '100%',
    lg: '115%',
    xl: '130%',
  };

  const stepMathZoom = (delta: -1 | 1) => {
    setMathZoom((prev) => {
      const idx = ZOOM_LEVELS.indexOf(prev);
      const next = ZOOM_LEVELS[Math.min(ZOOM_LEVELS.length - 1, Math.max(0, idx + delta))];
      try {
        window.localStorage.setItem('toan9_ai_math_zoom_v1', next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleCopyMessage = (msg: ChatMessageItem) => {
    navigator.clipboard?.writeText(msg.text).catch(() => {});
    setCopiedMsgId(msg.id);
    window.setTimeout(() => {
      setCopiedMsgId((cur) => (cur === msg.id ? null : cur));
    }, 1600);
  };

  // Auto-adjust textarea height cleanly up to 120px
  useEffect(() => {
    const el = chatTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(120, Math.max(42, el.scrollHeight))}px`;
  }, [chatInput]);

  // --- TAB 2: GEMINI LIVE VOICE STATE ---
  const [voiceState, setVoiceState] = useState<'idle' | 'connecting' | 'live'>('idle');
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceTranscripts, setVoiceTranscripts] = useState<
    Array<{ id: string; role: 'user' | 'model'; text: string }>
  >([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const isMicMutedRef = useRef<boolean>(false);

  // --- TAB 3: IMAGE GENERATION & EDITING STATE ---
  const [imagePrompt, setImagePrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'4:3' | '1:1' | '16:9' | '3:4'>('4:3');
  const [sourceImageDataUrl, setSourceImageDataUrl] = useState<string | null>(null);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [generatedCaption, setGeneratedCaption] = useState<string>('');
  const [isGeneratingImg, setIsGeneratingImg] = useState(false);
  const [imgError, setImgError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync mute ref for onaudioprocess closure safety
  useEffect(() => {
    isMicMutedRef.current = isMicMuted;
  }, [isMicMuted]);

  // Auto-scroll chat thread
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isSendingChat]);

  // Load saved chat history from Firestore when signed in
  useEffect(() => {
    if (!user) return;
    let active = true;
    const loadHistory = async () => {
      const path = `users/${user.uid}/chatMessages`;
      try {
        const q = query(
          collection(db, 'users', user.uid, 'chatMessages'),
          where('ownerId', '==', user.uid),
          orderBy('createdAt', 'asc'),
          limit(40)
        );
        const snap = await getDocs(q);
        if (!active || snap.empty) return;
        const loaded: ChatMessageItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            role: data.role === 'user' ? 'user' : 'model',
            text: String(data.text || ''),
            model: String(data.model || 'gemini-4-hydrogen'),
            sources: Array.isArray(data.sources) ? data.sources : undefined,
          };
        });
        setMessages(loaded);
      } catch (err) {
        console.error('Could not load cloud chat history:', err);
      }
    };
    loadHistory();
    return () => {
      active = false;
    };
  }, [user]);

  const persistMessage = useCallback(
    async (msg: ChatMessageItem) => {
      if (!user) return;
      const safeId = msg.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
      const path = `users/${user.uid}/chatMessages/${safeId}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'chatMessages', safeId), {
          ownerId: user.uid,
          role: msg.role,
          text: msg.text.slice(0, 12000),
          model: msg.model.slice(0, 80),
          ...(msg.sources && msg.sources.length > 0
            ? { sources: msg.sources.slice(0, 10) }
            : {}),
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user]
  );

  const handleSendChat = async (overrideText?: string) => {
    const textToSend = (overrideText ?? chatInput).trim();
    if (!textToSend || isSendingChat) return;

    setChatError(null);
    if (!overrideText) setChatInput('');

    const userMsg: ChatMessageItem = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: textToSend,
      model: useSearch ? 'gemini-4-hydrogen' : chatModel,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setIsSendingChat(true);

    persistMessage(userMsg).catch((e) => console.error('Persist user msg failed:', e));

    try {
      const apiHistory = messages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, text: m.text }));

      const resp = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: apiHistory,
          message: textToSend,
          model: chatModel,
          useSearch,
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as {
        text?: string;
        model?: string;
        sources?: Array<{ title: string; uri: string }>;
        error?: string;
      };
      if (!resp.ok) {
        throw new Error(normalizeClientAiErrorMessage(data.error, resp.status));
      }

      const modelMsg: ChatMessageItem = {
        id: `m_${Date.now()}`,
        role: 'model',
        text: data.text || 'Xin lỗi, tôi chưa tạo được câu trả lời phù hợp.',
        model: data.model || chatModel,
        sources: Array.isArray(data.sources) ? data.sources : [],
      };

      setMessages((prev) => [...prev, modelMsg]);
      persistMessage(modelMsg).catch((e) => console.error('Persist model msg failed:', e));
    } catch (err) {
      setChatError(normalizeClientAiErrorMessage(err));
    } finally {
      setIsSendingChat(false);
    }
  };

  // Auto-handle contextual exercise questions triggered from Lesson/SGK views
  useEffect(() => {
    if (!externalPrompt || !externalPrompt.text.trim()) return;
    if (lastHandledPromptIdRef.current === externalPrompt.id) return;
    lastHandledPromptIdRef.current = externalPrompt.id;
    setSubTab('chat');
    if (externalPrompt.autoSend === false) {
      setChatInput(externalPrompt.text);
    } else {
      handleSendChat(externalPrompt.text);
    }
    onConsumeExternalPrompt?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPrompt]);

  const handleClearChat = async () => {
    const previous = messages;
    setMessages([
      {
        id: 'welcome',
        role: 'model',
        model: 'gemini-4-hydrogen',
        text: 'Đã bắt đầu cuộc trò chuyện mới. Hãy đặt câu hỏi Toán 9 của bạn!',
      },
    ]);
    if (user) {
      for (const m of previous) {
        if (m.id === 'welcome') continue;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'chatMessages', m.id));
        } catch {
          // ignore individual delete failures
        }
      }
    }
  };

  // --- LIVE VOICE HANDLERS ---
  const stopVoiceSession = useCallback(() => {
    try {
      wsRef.current?.close();
    } catch {
      // ignore
    }
    wsRef.current = null;

    try {
      processorRef.current?.disconnect();
    } catch {
      // ignore
    }
    processorRef.current = null;

    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;

    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore
      }
    });
    activeSourcesRef.current = [];

    inputAudioCtxRef.current?.close().catch(() => {});
    inputAudioCtxRef.current = null;

    outputAudioCtxRef.current?.close().catch(() => {});
    outputAudioCtxRef.current = null;

    nextStartTimeRef.current = 0;
    setMicLevel(0);
    setVoiceState('idle');
  }, []);

  useEffect(() => {
    return () => {
      stopVoiceSession();
    };
  }, [stopVoiceSession]);

  const playScheduledPcm24k = (base64Pcm: string) => {
    const ctx = outputAudioCtxRef.current;
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const float32 = base64Pcm16ToFloat32(base64Pcm);
    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.02, nextStartTimeRef.current);
    src.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.push(src);
    src.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== src);
    };
  };

  const startVoiceSession = async () => {
    if (voiceState !== 'idle') return;
    setVoiceError(null);
    setVoiceState('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputAudioCtxRef.current = inputCtx;
      outputAudioCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${wsProtocol}//${window.location.host}/api/gemini/live`);
      wsRef.current = ws;

      ws.onopen = () => {
        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (event) => {
          if (ws.readyState !== WebSocket.OPEN) return;
          const samples = event.inputBuffer.getChannelData(0);
          if (isMicMutedRef.current) {
            setMicLevel(0);
            return;
          }
          // Compute simple RMS for subtle audio meter
          let sum = 0;
          for (let i = 0; i < samples.length; i += 8) {
            sum += samples[i] * samples[i];
          }
          const rms = Math.sqrt(sum / (samples.length / 8));
          setMicLevel(Math.min(100, Math.round(rms * 420)));

          const base64Audio = float32ToPcm16Base64(samples);
          ws.send(JSON.stringify({ audio: base64Audio }));
        };

        source.connect(processor);
        processor.connect(inputCtx.destination);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string);
          if (msg.status === 'connected') {
            setVoiceState('live');
          }
          if (msg.error) {
            setVoiceError(normalizeClientAiErrorMessage(msg.error));
            stopVoiceSession();
          }
          if (msg.audio) {
            playScheduledPcm24k(msg.audio);
          }
          if (msg.interrupted) {
            activeSourcesRef.current.forEach((s) => {
              try {
                s.stop();
              } catch {
                // ignore
              }
            });
            activeSourcesRef.current = [];
            if (outputAudioCtxRef.current) {
              nextStartTimeRef.current = outputAudioCtxRef.current.currentTime;
            }
          }
          if (msg.inputTranscript) {
            setVoiceTranscripts((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.role === 'user') {
                return [...prev.slice(0, -1), { ...last, text: last.text + msg.inputTranscript }];
              }
              return [...prev, { id: `vu_${Date.now()}`, role: 'user', text: msg.inputTranscript }];
            });
          }
          if (msg.outputTranscript) {
            setVoiceTranscripts((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.role === 'model') {
                return [...prev.slice(0, -1), { ...last, text: last.text + msg.outputTranscript }];
              }
              return [...prev, { id: `vm_${Date.now()}`, role: 'model', text: msg.outputTranscript }];
            });
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onerror = () => {
        setVoiceError('Không thể kết nối WebSocket thoại Gemini Live.');
        stopVoiceSession();
      };

      ws.onclose = () => {
        stopVoiceSession();
      };
    } catch (err) {
      setVoiceError(
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Trình duyệt chưa được cấp quyền sử dụng micro. Hãy cho phép micro rồi thử lại.'
          : 'Không thể khởi động phiên trò chuyện giọng nói.'
      );
      stopVoiceSession();
    }
  };

  // --- IMAGE STUDIO HANDLERS ---
  const handleUploadReferenceImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setImgError('Ảnh tải lên cần nhỏ hơn 6MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSourceImageDataUrl(reader.result);
        setImgError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateOrEditImage = async () => {
    if (!imagePrompt.trim() || isGeneratingImg) return;
    setImgError(null);
    setIsGeneratingImg(true);

    try {
      let imageBase64: string | undefined;
      let mimeType: string | undefined;

      if (sourceImageDataUrl) {
        const match = sourceImageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          mimeType = match[1];
          imageBase64 = match[2];
        }
      }

      const resp = await fetch('/api/gemini/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: imagePrompt.trim(),
          imageBase64,
          mimeType,
          aspectRatio,
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as {
        imageUrl?: string;
        caption?: string;
        error?: string;
      };
      if (!resp.ok) {
        throw new Error(normalizeClientAiErrorMessage(data.error, resp.status));
      }

      if (!data.imageUrl) {
        throw new Error('Hệ thống AI chưa trả về được hình ảnh. Vui lòng thử lại nhé!');
      }

      setGeneratedImageUrl(data.imageUrl);
      setGeneratedCaption(data.caption || '');
    } catch (err) {
      setImgError(normalizeClientAiErrorMessage(err));
    } finally {
      setIsGeneratingImg(false);
    }
  };

  const handleDownloadGeneratedImage = () => {
    if (!generatedImageUrl) return;
    const link = document.createElement('a');
    link.href = generatedImageUrl;
    link.download = `minh-hoa-toan-10-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className={
        isFloating
          ? 'h-full flex flex-col overflow-hidden bg-white'
          : 'space-y-6 max-w-5xl mx-auto'
      }
    >
      {/* Header & Mode Switcher */}
      {isFloating ? (
        <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-200/70">
            {[
              { id: 'chat' as const, label: 'Chat AI', icon: MessageSquare },
              { id: 'voice' as const, label: 'Giọng nói', icon: Mic },
              { id: 'image' as const, label: 'Vẽ hình', icon: ImageIcon },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = subTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubTab(tab.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-blue-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {!user && (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold transition cursor-pointer shrink-0 whitespace-nowrap"
              title="Đăng nhập Google để lưu lịch sử trò chuyện"
            >
              Lưu lịch sử
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Trợ Lý AI Môn Toán 9
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Hỏi đáp bài tập từng bước, tra cứu Google Search, đàm thoại giọng nói trực tiếp và tạo hình minh họa toán học.
              </p>
            </div>

            {!user && (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer shrink-0"
              >
                Đăng nhập Google để lưu lịch sử
              </button>
            )}
          </div>

          {/* 3 Sub-Tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
            {[
              {
                id: 'chat' as const,
                label: 'Gia sư Chat & Tìm kiếm Web',
                sub: 'Gemini 4 Hydrogen + Google Search',
                icon: MessageSquare,
              },
              {
                id: 'voice' as const,
                label: 'Hội thoại Giọng nói Trực tiếp',
                sub: 'Gemini 3.8 Live Audio',
                icon: Mic,
              },
              {
                id: 'image' as const,
                label: 'Tạo & Sửa Hình Minh Họa',
                sub: 'Gemini Image Studio',
                icon: ImageIcon,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = subTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubTab(tab.id)}
                  className={`flex items-center gap-3 p-3 rounded-2xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-blue-50 border-blue-300 text-blue-950 shadow-2xs'
                      : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      active ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-500'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold truncate">{tab.label}</div>
                    <div className="text-[11px] text-slate-500 truncate">{tab.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= TAB 1: MULTI-TURN CHAT + SEARCH GROUNDING ================= */}
      {subTab === 'chat' && (
        <div
          className={
            isFloating
              ? 'flex-1 min-h-0 flex flex-col bg-slate-50/70 overflow-hidden'
              : 'bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col h-[640px]'
          }
        >
          {/* Toolbar */}
          <div className="px-3 sm:px-4 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <select
                value={useSearch ? 'gemini-4-hydrogen' : chatModel}
                disabled={useSearch}
                onChange={(e) =>
                  setChatModel(e.target.value as 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite')
                }
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-70 max-w-[205px] truncate"
              >
                <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (Giải Toán)</option>
                <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite (Nhanh)</option>
              </select>

              <button
                type="button"
                onClick={() => setUseSearch((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                  useSearch
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span>{useSearch ? 'Đang bật Web' : 'Google Search'}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Formula / Text Zoom Control */}
              <div
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50/80 p-0.5"
                title="Điều chỉnh cỡ chữ và độ rõ công thức LaTeX"
              >
                <button
                  type="button"
                  onClick={() => stepMathZoom(-1)}
                  disabled={mathZoom === 'sm'}
                  className="inline-flex items-center justify-center w-6 h-6 rounded-md text-slate-600 hover:text-slate-900 hover:bg-white disabled:opacity-35 transition cursor-pointer"
                  aria-label="Thu nhỏ cỡ công thức"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-1.5 text-[11px] font-semibold font-mono tabular-nums text-slate-700 select-none">
                  {ZOOM_LABELS[mathZoom]}
                </span>
                <button
                  type="button"
                  onClick={() => stepMathZoom(1)}
                  disabled={mathZoom === 'xl'}
                  className="inline-flex items-center justify-center w-6 h-6 rounded-md text-slate-600 hover:text-slate-900 hover:bg-white disabled:opacity-35 transition cursor-pointer"
                  aria-label="Phóng to cỡ công thức"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleClearChat}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer whitespace-nowrap shrink-0"
                title="Bắt đầu cuộc trò chuyện mới"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Mới</span>
              </button>
            </div>
          </div>

          {/* Scrollable Messages */}
          <div
            ref={chatScrollRef}
            className={`flex-1 overflow-y-auto space-y-4 ${
              isFloating ? 'p-3.5 sm:p-4 bg-slate-50/80' : 'p-4 sm:p-5 bg-slate-50/40'
            }`}
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`rounded-2xl px-4 py-3.5 space-y-2.5 ${
                      isUser
                        ? 'max-w-[88%] sm:max-w-[82%] bg-blue-600 text-white rounded-br-sm shadow-xs'
                        : `${
                            isFloating ? 'max-w-[96%]' : 'max-w-[90%] sm:max-w-[84%]'
                          } bg-white border border-slate-200/95 text-slate-800 rounded-bl-sm shadow-2xs`
                    }`}
                  >
                    {/* Assistant header bar with quiet metadata & copy action */}
                    {!isUser && (
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                        <span className="text-[11px] font-semibold text-slate-500">
                          Gia sư Toán 9
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg)}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium text-slate-400 hover:text-blue-700 hover:bg-blue-50/70 transition cursor-pointer"
                          title="Sao chép toàn bộ câu trả lời"
                        >
                          {copiedMsgId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-700">Đã chép</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Sao chép</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    <AiMessageContent
                      text={msg.text}
                      variant={isUser ? 'user' : 'assistant'}
                      zoom={mathZoom}
                    />

                    {/* Grounded Web Search Sources */}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="pt-2.5 border-t border-slate-200/80 space-y-1.5">
                        <div className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                          <Globe className="w-3.5 h-3.5" />
                          <span>Nguồn tham khảo từ Google Search</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.sources.map((src, idx) => (
                            <a
                              key={idx}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-semibold text-blue-700 hover:border-blue-400 hover:underline max-w-[260px]"
                            >
                              <span className="truncate">{src.title}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isSendingChat && (
              <div className="flex justify-start">
                <div className="px-4 py-3 rounded-2xl bg-white border border-slate-200 text-xs text-slate-600 flex items-center gap-2 shadow-2xs">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
                  <span>
                    {useSearch
                      ? 'Đang tra cứu Google Search và tổng hợp...'
                      : 'Gia sư AI đang trình bày lời giải từng bước...'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Quick prompts & Resizable Multi-Line Composer */}
          <div className="p-3 sm:p-3.5 border-t border-slate-200 bg-white space-y-2.5 shrink-0">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {QUICK_CHAT_PROMPTS.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    if (item.enableSearch) setUseSearch(true);
                    handleSendChat(item.prompt);
                  }}
                  disabled={isSendingChat}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-[11px] font-medium text-slate-700 hover:text-blue-700 whitespace-nowrap shrink-0 transition cursor-pointer"
                >
                  <MathView text={item.label} />
                </button>
              ))}
            </div>

            {chatError && (
              <div className="text-xs text-rose-600 font-semibold px-1">{chatError}</div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendChat();
              }}
              className="flex items-end gap-2"
            >
              <textarea
                ref={chatTextareaRef}
                rows={1}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendChat();
                  }
                }}
                placeholder="Nhập bài toán hoặc dán đề bài (Enter gửi, Shift+Enter xuống dòng)..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 focus:bg-white border border-slate-300 text-xs sm:text-sm leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={isSendingChat || !chatInput.trim()}
                className="h-[42px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Gửi</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= TAB 2: GEMINI LIVE REAL-TIME VOICE ================= */}
      {subTab === 'voice' && (
        <div
          className={
            isFloating
              ? 'flex-1 min-h-0 overflow-y-auto p-4 space-y-5 bg-white'
              : 'bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6'
          }
        >
          <div className="max-w-xl mx-auto text-center space-y-4">
            <div className="w-20 h-20 rounded-3xl mx-auto flex items-center justify-center border-2 transition-all bg-slate-900 text-white border-blue-500 shadow-lg">
              {voiceState === 'connecting' ? (
                <Loader2 className="w-9 h-9 animate-spin text-blue-300" />
              ) : voiceState === 'live' ? (
                <Volume2 className="w-9 h-9 text-emerald-400" />
              ) : (
                <Mic className="w-9 h-9 text-blue-300" />
              )}
            </div>

            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                Hội Thoại Giọng Nói Với Gia Sư Toán 9
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Đọc đề bài hoặc hỏi trực tiếp bằng giọng nói tiếng Việt — Gia sư Gemini Live phản hồi tức thì bằng giọng nói tự nhiên.
              </p>
            </div>

            {/* Audio Level Bar */}
            {voiceState === 'live' && (
              <div className="max-w-xs mx-auto space-y-1.5">
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-75"
                    style={{ width: `${Math.max(4, micLevel)}%` }}
                  />
                </div>
                <div className="text-[11px] font-semibold text-emerald-700">
                  {isMicMuted ? 'Micro đang tạm tắt' : 'Đang lắng nghe — Hãy nói câu hỏi Toán 9 của bạn...'}
                </div>
              </div>
            )}

            {voiceError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {voiceError}
              </div>
            )}

            {/* Controls */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {voiceState === 'idle' ? (
                <button
                  type="button"
                  onClick={startVoiceSession}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition cursor-pointer"
                >
                  <Mic className="w-4 h-4" />
                  <span>Bắt đầu trò chuyện giọng nói</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setIsMicMuted((m) => !m)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs border transition cursor-pointer ${
                      isMicMuted
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {isMicMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    <span>{isMicMuted ? 'Bật lại Micro' : 'Tắt tiếng Micro'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={stopVoiceSession}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm transition cursor-pointer"
                  >
                    <PhoneOff className="w-4 h-4" />
                    <span>Kết thúc cuộc gọi</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Live Transcript Box */}
          <div className="border-t border-slate-100 pt-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Phụ đề hội thoại trực tiếp
              </h3>
              {voiceTranscripts.length > 0 && (
                <button
                  type="button"
                  onClick={() => setVoiceTranscripts([])}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Xóa phụ đề
                </button>
              )}
            </div>

            {voiceTranscripts.length === 0 ? (
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                Nhấn "Bắt đầu trò chuyện giọng nói", sau đó thử hỏi: "Thầy ơi, nhắc giúp em định lí Viète và công thức tính diện tích hình quạt tròn."
              </div>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto p-3 rounded-2xl bg-slate-50 border border-slate-200">
                {voiceTranscripts.map((t) => (
                  <div
                    key={t.id}
                    className={`p-3 rounded-xl text-xs leading-relaxed ${
                      t.role === 'user'
                        ? 'bg-blue-50 border border-blue-200 text-blue-950'
                        : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    <span className="font-bold block mb-0.5">
                      {t.role === 'user' ? 'Bạn:' : 'Gia sư Gemini Live:'}
                    </span>
                    <span>{t.text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 3: IMAGE GENERATION & EDITING STUDIO ================= */}
      {subTab === 'image' && (
        <div
          className={
            isFloating
              ? 'flex-1 min-h-0 overflow-y-auto p-3.5 space-y-4 bg-slate-50'
              : 'grid grid-cols-1 lg:grid-cols-12 gap-5'
          }
        >
          {/* Left Controls */}
          <div
            className={
              isFloating
                ? 'bg-white rounded-2xl border border-slate-200 p-4 space-y-3.5'
                : 'lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-xs p-5 space-y-4'
            }
          >
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-blue-600" />
                <span>Tạo & Chỉnh sửa Hình Minh Họa</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Mô tả bối cảnh toán học thực tế để tạo ảnh mới, hoặc tải ảnh lên để chỉnh sửa trực tiếp bằng câu lệnh.
              </p>
            </div>

            {/* Optional Upload Image for Editing */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">
                  Ảnh gốc để chỉnh sửa (tùy chọn)
                </label>
                {sourceImageDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setSourceImageDataUrl(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="text-[11px] font-semibold text-rose-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <X className="w-3 h-3" /> Bỏ ảnh gốc
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadReferenceImage}
                className="hidden"
              />

              {sourceImageDataUrl ? (
                <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                  <img
                    src={sourceImageDataUrl}
                    alt="Ảnh gốc"
                    className="w-full h-36 object-contain"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-4 px-3 rounded-xl border-2 border-dashed border-slate-200 hover:border-blue-400 bg-slate-50 hover:bg-blue-50/40 text-xs font-semibold text-slate-600 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-blue-600" />
                  <span>Tải ảnh lên để chỉnh sửa (PNG/JPG)</span>
                </button>
              )}
            </div>

            {/* Prompt textarea */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                {sourceImageDataUrl ? 'Yêu cầu chỉnh sửa ảnh' : 'Mô tả hình minh họa cần tạo'}
              </label>
              <textarea
                rows={4}
                value={imagePrompt}
                onChange={(e) => setImagePrompt(e.target.value)}
                placeholder="Ví dụ: Vẽ hình minh họa cây cầu vòm dạng Parabol bắc qua dòng sông với ánh sáng ban ngày rõ nét..."
                className="w-full p-3 rounded-xl bg-slate-50 border border-slate-300 text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Aspect Ratio */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">Tỉ lệ khung hình</label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['4:3', '1:1', '16:9', '3:4'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setAspectRatio(r)}
                    className={`py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      aspectRatio === r
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Preset Prompts */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-500 block">Gợi ý mẫu Toán 9:</span>
              <div className="space-y-1.5">
                {QUICK_IMAGE_PROMPTS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setImagePrompt(p)}
                    className="w-full text-left px-3 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-[11px] text-slate-700 transition cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {imgError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {imgError}
              </div>
            )}

            <button
              type="button"
              onClick={handleGenerateOrEditImage}
              disabled={isGeneratingImg || !imagePrompt.trim()}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
            >
              {isGeneratingImg ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang vẽ hình minh họa...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{sourceImageDataUrl ? 'Chỉnh sửa hình ảnh' : 'Tạo hình minh họa'}</span>
                </>
              )}
            </button>
          </div>

          {/* Right Preview Stage */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-xs p-5 flex flex-col justify-between gap-4 min-h-[420px]">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Kết quả hình minh họa
              </span>
              {generatedImageUrl && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSourceImageDataUrl(generatedImageUrl);
                      setImagePrompt('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Dùng ảnh này để sửa tiếp</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadGeneratedImage}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải ảnh</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 flex items-center justify-center bg-slate-50 rounded-2xl border border-slate-200/80 p-4 overflow-hidden">
              {isGeneratingImg ? (
                <div className="text-center space-y-2 text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
                  <p className="text-xs font-semibold">Đang kết xuất hình ảnh sắc nét...</p>
                </div>
              ) : generatedImageUrl ? (
                <img
                  src={generatedImageUrl}
                  alt="Hình minh họa toán học AI"
                  className="max-h-[460px] w-auto rounded-xl shadow-sm object-contain"
                />
              ) : (
                <div className="text-center space-y-2 text-slate-400 max-w-xs">
                  <ImageIcon className="w-10 h-10 mx-auto text-slate-300" />
                  <p className="text-xs">
                    Chọn một gợi ý Toán 9 hoặc nhập mô tả ở khung bên trái để tạo hình minh họa bài giảng, bài tập thực tế.
                  </p>
                </div>
              )}
            </div>

            {generatedCaption && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                <MathView text={generatedCaption} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
