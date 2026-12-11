import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Code2,
  Copy,
  ExternalLink,
  FileText,
  Filter,
  Flame,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  MessageCircle,
  Mic,
  MicOff,
  Minimize2,
  Paperclip,
  Play,
  Presentation,
  QrCode,
  RotateCcw,
  Search,
  Send,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AssistantAction,
  AssistantAttachment,
  AssistantMessage,
} from '../../types/assistantTypes';
import { StorageFile, StorageFolder } from '../../types/storageTypes';
import {
  ActiveDictationSession,
  isSpeechRecognitionSupported,
  startDictationSession,
} from '../../services/speechDictationService';
import {
  buildFolderPathMap,
  loadVisibleStorageData,
  normalizeSearchText,
} from '../../services/storageSearchService';
import {
  MAX_ATTACHMENTS_PER_TURN,
  getStorageFileAiReadability,
  loadR2StorageFileAsAttachment,
  prepareLocalFileForHeimi,
} from '../../utils/assistantFileUtils';
import { formatFileSize } from '../../utils/fileUtils';
import { HeimiMarkdown } from './HeimiMarkdown';

interface HeimiChatPanelProps {
  messages: AssistantMessage[];
  isThinking: boolean;
  loadingActionLabel?: string | null;
  teacherId?: string;
  isExpandedWidth: boolean;
  onToggleExpandedWidth: () => void;
  hasCustomPosition: boolean;
  onResetPosition: () => void;
  onSendMessage: (text: string, attachments?: AssistantAttachment[]) => void;
  onExecuteAction: (action: AssistantAction) => void;
  onClearChat: () => void;
  onOpenGeminiSettings: () => void;
  onClose: () => void;
}

const STARTER_PROMPTS = [
  {
    label: 'App-Tipp für schnelle Umfrage',
    prompt: 'Welche App im Portal eignet sich am besten für eine schnelle Live-Umfrage in der Klasse?',
  },
  {
    label: 'Material in Dateiablage suchen',
    prompt: 'Schau bitte in meiner Dateiablage nach vorhandenen Unterrichtsmaterialien und schlag mir Aktionen dazu vor.',
  },
  {
    label: 'Kahoot zu Bruchrechnung starten',
    prompt: 'Bereite mir ein HBS Kahoot!-Quiz zum Thema Bruchrechnung für Klasse 6 vor.',
  },
  {
    label: 'Interaktive HTML-Übung bauen',
    prompt: 'Erstelle mir eine kleine interaktive HTML-Selbstcheck-Übung für die HTML-Werkstatt (Thema: Das Alte Ägypten, Kl. 5/6).',
  },
];

function getActionIcon(action: AssistantAction) {
  switch (action.type) {
    case 'prefill_kahoot':
      return <Flame className="w-3.5 h-3.5 text-purple-600 shrink-0" />;
    case 'send_to_board':
      return <Presentation className="w-3.5 h-3.5 text-emerald-600 shrink-0" />;
    case 'prefill_html_werkstatt':
      return <Code2 className="w-3.5 h-3.5 text-hbs-teal-deep shrink-0" />;
    case 'attach_storage_file':
      return <FolderOpen className="w-3.5 h-3.5 text-hbs-amber-dark shrink-0" />;
    case 'open_qr':
      return <QrCode className="w-3.5 h-3.5 text-hbs-amber-dark shrink-0" />;
    case 'filter_portal':
      return <Filter className="w-3.5 h-3.5 text-hbs-blue shrink-0" />;
    case 'open_modal':
      return <BookOpen className="w-3.5 h-3.5 text-hbs-teal-deep shrink-0" />;
    case 'open_external':
      return <ExternalLink className="w-3.5 h-3.5 text-hbs-blue shrink-0" />;
    case 'open_view':
    case 'open_app':
    default:
      return <Play className="w-3.5 h-3.5 text-hbs-blue shrink-0" />;
  }
}

export const HeimiChatPanel: React.FC<HeimiChatPanelProps> = ({
  messages,
  isThinking,
  loadingActionLabel,
  teacherId,
  isExpandedWidth,
  onToggleExpandedWidth,
  hasCustomPosition,
  onResetPosition,
  onSendMessage,
  onExecuteAction,
  onClearChat,
  onOpenGeminiSettings,
  onClose,
}) => {
  const [input, setInput] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState<AssistantAttachment[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isPreparingFile, setIsPreparingFile] = useState(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [inputError, setInputError] = useState<string | null>(null);

  // R2 / Firestore Storage Picker state
  const [isStoragePickerOpen, setIsStoragePickerOpen] = useState(false);
  const [storageSearch, setStorageSearch] = useState('');
  const [isLoadingStorageList, setIsLoadingStorageList] = useState(false);
  const [loadingStorageFileId, setLoadingStorageFileId] = useState<string | null>(null);
  const [storageFiles, setStorageFiles] = useState<StorageFile[]>([]);
  const [storageFolders, setStorageFolders] = useState<StorageFolder[]>([]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dictationRef = useRef<ActiveDictationSession | null>(null);
  const preDictationTextRef = useRef<string>('');
  const dictationTokenRef = useRef<number>(0);

  const speechSupported = isSpeechRecognitionSupported();

  const abortActiveDictation = () => {
    dictationTokenRef.current += 1;
    if (dictationRef.current) {
      dictationRef.current.abort();
      dictationRef.current = null;
    }
    preDictationTextRef.current = '';
    setIsListening(false);
    setIsTranscribing(false);
  };

  // Auto-scroll to latest message or thinking indicator
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isThinking, loadingActionLabel]);

  // Focus textarea on panel open
  useEffect(() => {
    const timer = setTimeout(() => {
      textareaRef.current?.focus();
    }, 80);
    return () => clearTimeout(timer);
  }, []);

  // Abort active dictation on unmount
  useEffect(() => {
    return () => {
      dictationTokenRef.current += 1;
      if (dictationRef.current) {
        dictationRef.current.abort();
        dictationRef.current = null;
      }
    };
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [input]);

  // Load storage list when picker opens
  useEffect(() => {
    if (!isStoragePickerOpen) return;
    let cancelled = false;
    setIsLoadingStorageList(true);
    loadVisibleStorageData(teacherId)
      .then((res) => {
        if (cancelled) return;
        setStorageFiles(res.files);
        setStorageFolders(res.folders);
      })
      .catch(() => {
        if (!cancelled) {
          setInputError('Dateiablage konnte gerade nicht geladen werden.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingStorageList(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isStoragePickerOpen, teacherId]);

  const folderPathMap = useMemo(
    () => buildFolderPathMap(storageFolders),
    [storageFolders]
  );

  const filteredStorageFiles = useMemo(() => {
    const q = normalizeSearchText(storageSearch);
    const readable = storageFiles.filter((f) => getStorageFileAiReadability(f));
    const list = q
      ? readable.filter((f) => {
          const folder = f.folderId ? folderPathMap.get(f.folderId) || '' : '';
          const haystack = normalizeSearchText(
            `${f.name} ${folder} ${f.subject || ''} ${f.grade || ''} ${(f.tags || []).join(' ')}`
          );
          return haystack.includes(q);
        })
      : readable;

    return [...list].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 30);
  }, [storageFiles, storageSearch, folderPathMap]);

  const addLocalFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    setInputError(null);
    const remainingSlots = MAX_ATTACHMENTS_PER_TURN - pendingAttachments.length;
    if (remainingSlots <= 0) {
      setInputError(`Maximal ${MAX_ATTACHMENTS_PER_TURN} Anhänge pro Nachricht möglich.`);
      return;
    }

    setIsPreparingFile(true);
    try {
      const toProcess = fileArray.slice(0, remainingSlots);
      const prepared: AssistantAttachment[] = [];
      for (const f of toProcess) {
        const att = await prepareLocalFileForHeimi(f);
        prepared.push(att);
      }
      setPendingAttachments((prev) => [...prev, ...prepared].slice(0, MAX_ATTACHMENTS_PER_TURN));
      if (fileArray.length > remainingSlots) {
        setInputError(`Es wurden die ersten ${remainingSlots} Datei(en) angehängt (Limit: ${MAX_ATTACHMENTS_PER_TURN}).`);
      }
    } catch (err: any) {
      setInputError(err?.message || 'Datei konnte nicht vorbereitet werden.');
    } finally {
      setIsPreparingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAttachStorageFile = async (file: StorageFile) => {
    if (pendingAttachments.length >= MAX_ATTACHMENTS_PER_TURN) {
      setInputError(`Maximal ${MAX_ATTACHMENTS_PER_TURN} Anhänge pro Nachricht möglich.`);
      return;
    }
    if (pendingAttachments.some((a) => a.sourceStorageFileId === file.id)) {
      setIsStoragePickerOpen(false);
      return;
    }

    setInputError(null);
    setLoadingStorageFileId(file.id);
    try {
      const att = await loadR2StorageFileAsAttachment(file);
      setPendingAttachments((prev) => [...prev, att].slice(0, MAX_ATTACHMENTS_PER_TURN));
      setIsStoragePickerOpen(false);
      textareaRef.current?.focus();
    } catch (err: any) {
      setInputError(err?.message || 'Datei konnte nicht aus der Ablage geladen werden.');
    } finally {
      setLoadingStorageFileId(null);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    const hasAttachments = pendingAttachments.length > 0;
    if ((!trimmed && !hasAttachments) || isThinking || isPreparingFile) return;

    abortActiveDictation();
    const attachmentsToSend = [...pendingAttachments];
    const messageText =
      trimmed ||
      'Analysiere die angehängte Datei und schlage passende Aktionen (z. B. Kahoot, Tafelbild oder HTML-Übung) vor.';

    setInput('');
    setPendingAttachments([]);
    setInputError(null);
    setIsStoragePickerOpen(false);
    onSendMessage(messageText, attachmentsToSend);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = e.clipboardData?.files;
    if (files && files.length > 0) {
      e.preventDefault();
      addLocalFiles(files);
    }
  };

  const handleCopyMessage = async (msg: AssistantMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleToggleMic = async () => {
    setInputError(null);
    if (isListening && dictationRef.current) {
      const token = dictationTokenRef.current;
      const activeSession = dictationRef.current;
      dictationRef.current = null;
      setIsListening(false);
      setIsTranscribing(true);
      try {
        const finalTranscript = await activeSession.stop();
        if (token !== dictationTokenRef.current) return;
        if (finalTranscript) {
          const base = preDictationTextRef.current;
          setInput(base ? `${base} ${finalTranscript}` : finalTranscript);
        }
      } catch (err: any) {
        if (token === dictationTokenRef.current) {
          setInputError(err?.message || 'Spracheingabe konnte nicht abgeschlossen werden.');
        }
      } finally {
        if (token === dictationTokenRef.current) {
          preDictationTextRef.current = '';
          setIsTranscribing(false);
          textareaRef.current?.focus();
        }
      }
      return;
    }

    const token = ++dictationTokenRef.current;
    try {
      preDictationTextRef.current = input.trim();
      setIsListening(true);
      const session = await startDictationSession({
        language: 'de-DE',
        onInterimText: (interim) => {
          if (token !== dictationTokenRef.current) return;
          const base = preDictationTextRef.current;
          setInput(base ? `${base} ${interim}` : interim);
        },
        onFinalText: (finalText) => {
          if (token !== dictationTokenRef.current) return;
          const base = preDictationTextRef.current;
          setInput(base ? `${base} ${finalText}` : finalText);
        },
        onError: (msg) => {
          if (token === dictationTokenRef.current) {
            setInputError(msg);
          }
        },
      });
      if (token !== dictationTokenRef.current) {
        session.abort();
        return;
      }
      dictationRef.current = session;
    } catch {
      if (token === dictationTokenRef.current) {
        setIsListening(false);
        setInputError('Mikrofon konnte nicht gestartet werden.');
      }
    }
  };

  const canSend =
    (Boolean(input.trim()) || pendingAttachments.length > 0) &&
    !isThinking &&
    !isTranscribing &&
    !isPreparingFile;

  return (
    <div
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
          setIsDraggingFiles(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target || !e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDraggingFiles(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFiles(false);
        if (e.dataTransfer?.files?.length) {
          addLocalFiles(e.dataTransfer.files);
        }
      }}
      className="relative flex flex-col h-full w-full ios-glass rounded-3xl overflow-hidden border border-white/80 shadow-[0_24px_60px_-12px_rgba(9,29,46,0.34)]"
    >
      {/* Drag & Drop File Overlay */}
      {isDraggingFiles && (
        <div className="absolute inset-0 z-50 bg-hbs-blue/90 backdrop-blur-sm text-white flex flex-col items-center justify-center p-6 text-center pointer-events-none animate-fadeIn">
          <Upload className="w-12 h-12 mb-3 animate-bounce" />
          <p className="text-base font-black">Datei oder Foto hier ablegen</p>
          <p className="text-xs text-cyan-100 mt-1">
            Fotos von Buchseiten, PDFs (bis 2,8 MB) oder Textdateien
          </p>
        </div>
      )}

      {/* Header */}
      <header className="relative px-4 py-3 bg-gradient-to-r from-[#072B3B] via-[#0B5A7A] to-[#007B72] text-white flex items-center justify-between gap-2 shrink-0 border-b border-white/15">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center overflow-visible shadow-inner">
              <img
                src="/heimi-mascot.png"
                alt="Heimi"
                className={`w-11 h-11 object-contain drop-shadow-md ${
                  isThinking ? 'heimi-float-thinking' : 'heimi-float-idle'
                }`}
              />
            </div>
            {isThinking && (
              <>
                <span className="heimi-orbit-1 absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-hbs-amber text-white flex items-center justify-center shadow-xs">
                  <Sparkles className="w-2.5 h-2.5" />
                </span>
                <span className="heimi-orbit-2 absolute -bottom-1 -left-1.5 w-4 h-4 rounded-full bg-cyan-400 text-slate-950 flex items-center justify-center shadow-xs">
                  <MessageCircle className="w-2.5 h-2.5" />
                </span>
              </>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm sm:text-base font-black tracking-tight text-white truncate">
                Heimi
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-400/20 border border-cyan-300/35 text-[10px] font-bold text-cyan-100">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                KI-Assistent
              </span>
            </div>
            <p className="text-[11px] text-cyan-100/85 truncate">
              {loadingActionLabel
                ? loadingActionLabel
                : isThinking
                  ? 'Heimi liest & denkt mit…'
                  : 'Dein HBS-Lotse für Rat & Tat'}
            </p>
          </div>
        </div>

        {/* Header Controls */}
        <div className="flex items-center gap-1 shrink-0">
          {hasCustomPosition && (
            <button
              type="button"
              onClick={onResetPosition}
              title="Heimi wieder unten rechts parken"
              aria-label="Position zurücksetzen"
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 flex items-center justify-center transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleExpandedWidth}
            title={isExpandedWidth ? 'Kompaktere Breite' : 'Mehr Platz zum Lesen'}
            aria-label={isExpandedWidth ? 'Panel verkleinern' : 'Panel verbreitern'}
            className="hidden sm:flex w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 items-center justify-center transition-colors"
          >
            {isExpandedWidth ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                abortActiveDictation();
                setInput('');
                setPendingAttachments([]);
                setInputError(null);
                onClearChat();
              }}
              title="Neuen Chat starten (Verlauf leeren)"
              aria-label="Chat leeren"
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-rose-500/80 text-white/90 flex items-center justify-center transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            title="Heimi minimieren (Esc)"
            aria-label="Chat schließen"
            className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Scrollable Message Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-gradient-to-b from-slate-50/90 to-white/95">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center text-center pt-2 pb-1">
            <div className="relative flex flex-col items-center justify-center mb-3">
              <div className="relative z-10 w-24 h-28 flex items-center justify-center">
                <img
                  src="/heimi-mascot.png"
                  alt="Heimi begrüßt dich"
                  className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(11,123,167,0.28)] heimi-float-idle"
                />
              </div>
              <div className="heimi-ring-cyan w-16 h-3 rounded-full border-2 border-cyan-400/75 shadow-[0_0_12px_rgba(34,211,238,0.65)] -mt-2" />
              <div className="heimi-ring-amber w-10 h-2 rounded-full border-2 border-hbs-amber/80 shadow-[0_0_10px_rgba(243,146,0,0.55)] mt-0.5" />
            </div>

            <h3 className="text-base font-extrabold text-hbs-slate-dark">
              Hey! Ich bin Heimi.
            </h3>
            <p className="text-xs text-hbs-slate-muted mt-1 max-w-[330px] leading-relaxed">
              Lad ein Foto deiner Lehrbuchseite oder ein PDF hoch, durchsuche deine Dateiablage und starte mit 1 Klick ein <b>Kahoot</b>, die <b>Digitale Tafel</b> oder die <b>HTML-Werkstatt</b>.
            </p>

            {/* Starter Prompt Chips */}
            <div className="mt-4 w-full grid grid-cols-1 gap-2 text-left">
              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onSendMessage(item.prompt)}
                  className="group w-full px-3.5 py-2.5 rounded-2xl bg-white hover:bg-hbs-blue-soft/90 border border-slate-200/90 hover:border-hbs-blue/40 shadow-xs transition-all text-left flex items-center justify-between gap-2 active:scale-[0.99]"
                >
                  <span className="text-xs font-bold text-hbs-slate-dark group-hover:text-hbs-blue-dark">
                    {item.label}
                  </span>
                  <Sparkles className="w-3.5 h-3.5 text-hbs-teal shrink-0 opacity-75 group-hover:opacity-100" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-xl bg-hbs-blue-soft border border-hbs-blue/20 p-0.5 shrink-0 flex items-center justify-center shadow-xs">
                    <img
                      src="/heimi-mascot.png"
                      alt="Heimi"
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-xs ${
                    isUser
                      ? 'bg-gradient-to-br from-hbs-blue to-hbs-blue-deep text-white rounded-br-md'
                      : msg.isError
                        ? 'bg-rose-50 border border-rose-200 text-rose-900 rounded-bl-md'
                        : 'bg-white border border-slate-200/90 text-hbs-slate-dark rounded-bl-md'
                  }`}
                >
                  {/* Sent Attachment Chips */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {msg.attachments.map((att, aIdx) => (
                        <div
                          key={`${msg.id}-att-${aIdx}`}
                          className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-xl text-[11px] font-bold ${
                            isUser
                              ? 'bg-white/15 text-white border border-white/25'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {att.previewDataUrl ? (
                            <img
                              src={att.previewDataUrl}
                              alt={att.name}
                              className="w-5 h-5 rounded object-cover shrink-0"
                            />
                          ) : att.kind === 'image' ? (
                            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <FileText className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span className="truncate max-w-[160px]">{att.name}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {isUser ? (
                    <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
                      {msg.text}
                    </p>
                  ) : (
                    <>
                      <HeimiMarkdown text={msg.text} />

                      {/* Executable 1-Click Actions ("Tat") */}
                      {msg.actions && msg.actions.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap gap-1.5">
                          {msg.actions.map((action, idx) => (
                            <button
                              key={`${msg.id}-act-${idx}`}
                              type="button"
                              disabled={Boolean(loadingActionLabel) || isThinking}
                              onClick={() => onExecuteAction(action)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-hbs-blue-soft hover:bg-hbs-blue text-hbs-blue-dark hover:text-white border border-hbs-blue/25 text-xs font-bold transition-all active:scale-95 shadow-2xs disabled:opacity-50"
                            >
                              {getActionIcon(action)}
                              <span>{action.label}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {msg.needsApiKeyConfig && (
                        <div className="mt-2.5">
                          <button
                            type="button"
                            onClick={onOpenGeminiSettings}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-rose-300 text-rose-800 text-xs font-bold transition-colors"
                          >
                            <Settings className="w-3.5 h-3.5" />
                            <span>KI-Einstellungen öffnen</span>
                          </button>
                        </div>
                      )}

                      {msg.followUps && msg.followUps.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {msg.followUps.map((followUp, fIdx) => (
                            <button
                              key={`${msg.id}-fu-${fIdx}`}
                              type="button"
                              disabled={isThinking}
                              onClick={() => onSendMessage(followUp)}
                              className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-hbs-teal-light text-slate-700 hover:text-hbs-teal-deep border border-slate-200/80 text-[11px] font-semibold transition-colors disabled:opacity-50"
                            >
                              {followUp}
                            </button>
                          ))}
                        </div>
                      )}

                      {!msg.isError && (
                        <div className="mt-2 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg)}
                            className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-400 hover:text-hbs-blue transition-colors"
                            title="Antwort kopieren"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-500" />
                                <span className="text-emerald-600">Kopiert</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Kopieren</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}

        {(isThinking || loadingActionLabel) && (
          <div className="flex items-end gap-2 justify-start animate-fadeIn">
            <div className="w-8 h-8 rounded-xl bg-hbs-blue-soft border border-hbs-blue/20 p-0.5 shrink-0 flex items-center justify-center">
              <img
                src="/heimi-mascot.png"
                alt="Heimi arbeitet"
                className="w-full h-full object-contain heimi-float-thinking"
              />
            </div>
            <div className="px-4 py-3 rounded-2xl rounded-bl-md bg-white border border-slate-200/90 shadow-xs flex items-center gap-2">
              <span className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-hbs-blue animate-bounce [animation-delay:-0.25s]" />
                <span className="w-2 h-2 rounded-full bg-hbs-teal animate-bounce [animation-delay:-0.12s]" />
                <span className="w-2 h-2 rounded-full bg-hbs-amber animate-bounce" />
              </span>
              <span className="text-xs font-semibold text-hbs-slate-muted">
                {loadingActionLabel || 'Heimi sucht & denkt mit…'}
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Inline R2 Storage File Picker Popover */}
      {isStoragePickerOpen && (
        <div className="border-t border-slate-200 bg-white/98 px-3.5 py-2.5 max-h-60 flex flex-col gap-2 shrink-0 animate-fadeIn">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-hbs-slate-dark">
              <FolderOpen className="w-4 h-4 text-hbs-blue" />
              <span>Datei aus deiner Ablage wählen</span>
            </div>
            <button
              type="button"
              onClick={() => setIsStoragePickerOpen(false)}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              aria-label="Ablage-Auswahl schließen"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={storageSearch}
              onChange={(e) => setStorageSearch(e.target.value)}
              placeholder="Nach Thema, Datei oder Fach suchen (z. B. Ägypten)…"
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-hbs-slate-dark outline-none focus:border-hbs-blue"
            />
          </div>

          <div className="overflow-y-auto space-y-1 pr-0.5 max-h-36">
            {isLoadingStorageList ? (
              <div className="py-4 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-hbs-blue" />
                <span>Lade Dateiablage…</span>
              </div>
            ) : filteredStorageFiles.length === 0 ? (
              <p className="py-3 text-center text-xs text-slate-400">
                Keine passenden PDF-, Bild- oder Textdateien (≤ 3 MB) gefunden.
              </p>
            ) : (
              filteredStorageFiles.map((file) => {
                const folderName = file.folderId
                  ? folderPathMap.get(file.folderId) || (file.isShared ? 'Kollegiums-Austausch' : 'Mein Speicher')
                  : file.isShared
                    ? 'Kollegiums-Austausch'
                    : 'Mein Speicher';
                const isThisLoading = loadingStorageFileId === file.id;
                return (
                  <button
                    key={file.id}
                    type="button"
                    disabled={Boolean(loadingStorageFileId)}
                    onClick={() => handleAttachStorageFile(file)}
                    className="w-full px-2.5 py-1.5 rounded-xl hover:bg-hbs-blue-soft/80 border border-transparent hover:border-hbs-blue/25 flex items-center justify-between gap-2 text-left transition-colors disabled:opacity-60"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-hbs-slate-dark truncate">
                        {file.name}
                      </p>
                      <p className="text-[10.5px] text-slate-500 truncate">
                        {folderName} · {formatFileSize(file.fileSize)}
                      </p>
                    </div>
                    {isThisLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-hbs-blue shrink-0" />
                    ) : (
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-[10px] font-bold text-hbs-blue-dark shrink-0">
                        Anhängen
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Input Area */}
      <form
        onSubmit={handleSubmit}
        className="px-3.5 pt-2.5 pb-3 bg-white/95 border-t border-slate-200/80 shrink-0"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.pdf,.txt,.md,.csv"
          onChange={(e) => {
            if (e.target.files) addLocalFiles(e.target.files);
          }}
          className="hidden"
        />

        {inputError && (
          <p className="text-[11px] text-rose-600 font-semibold mb-1.5 px-1">
            {inputError}
          </p>
        )}

        {/* Pending Attachments Preview Strip */}
        {pendingAttachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {pendingAttachments.map((att) => (
              <div
                key={att.id}
                className="inline-flex items-center gap-1.5 pl-1.5 pr-1 py-1 rounded-xl bg-hbs-blue-soft border border-hbs-blue/25 text-xs text-hbs-slate-dark max-w-full"
              >
                {att.previewDataUrl ? (
                  <img
                    src={att.previewDataUrl}
                    alt={att.name}
                    className="w-6 h-6 rounded-lg object-cover shrink-0"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-lg bg-white text-hbs-blue flex items-center justify-center shrink-0">
                    <FileText className="w-3.5 h-3.5" />
                  </div>
                )}
                <div className="min-w-0 leading-tight">
                  <p className="text-[11px] font-bold truncate max-w-[140px]">{att.name}</p>
                  <p className="text-[9.5px] text-hbs-slate-muted">
                    {formatFileSize(att.sizeBytes)}
                    {att.sourceStorageFileId ? ' · Ablage' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPendingAttachments((prev) => prev.filter((a) => a.id !== att.id))
                  }
                  className="w-5 h-5 rounded-lg hover:bg-rose-100 text-slate-400 hover:text-rose-600 flex items-center justify-center shrink-0"
                  aria-label={`${att.name} entfernen`}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-end gap-1.5 bg-slate-50 border border-slate-200/90 focus-within:border-hbs-blue focus-within:bg-white rounded-2xl px-2.5 py-2 transition-all shadow-2xs">
          {/* Local File Upload */}
          <button
            type="button"
            disabled={isThinking || isPreparingFile || pendingAttachments.length >= MAX_ATTACHMENTS_PER_TURN}
            onClick={() => fileInputRef.current?.click()}
            title="Foto einer Lehrbuchseite, PDF (≤ 2,8 MB) oder Textdatei hochladen"
            aria-label="Datei oder Foto anhängen"
            className="w-8 h-8 rounded-xl bg-slate-200/75 hover:bg-hbs-blue-soft text-slate-600 hover:text-hbs-blue flex items-center justify-center shrink-0 transition-colors disabled:opacity-45"
          >
            {isPreparingFile ? (
              <Loader2 className="w-4 h-4 animate-spin text-hbs-blue" />
            ) : (
              <Paperclip className="w-4 h-4" />
            )}
          </button>

          {/* Cloudflare R2 / Firestore Storage Picker */}
          <button
            type="button"
            disabled={isThinking || pendingAttachments.length >= MAX_ATTACHMENTS_PER_TURN}
            onClick={() => setIsStoragePickerOpen((v) => !v)}
            title="Material aus deiner Dateiablage (Cloudflare R2) auswählen"
            aria-label="Aus Dateiablage wählen"
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors disabled:opacity-45 ${
              isStoragePickerOpen
                ? 'bg-hbs-blue text-white'
                : 'bg-slate-200/75 hover:bg-hbs-blue-soft text-slate-600 hover:text-hbs-blue'
            }`}
          >
            <FolderOpen className="w-4 h-4" />
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            disabled={isThinking || isTranscribing}
            placeholder={
              isListening
                ? 'Ich höre zu… sprich oder klicke Senden'
                : isTranscribing
                  ? 'Sprache wird verfeinert…'
                  : 'Frag Heimi oder häng Foto/PDF an…'
            }
            className="flex-1 bg-transparent resize-none outline-none text-[13.5px] text-hbs-slate-dark placeholder:text-slate-400 max-h-32 py-1 px-1 leading-snug"
          />

          {speechSupported && (
            <button
              type="button"
              onClick={handleToggleMic}
              disabled={isThinking || isTranscribing}
              title={isListening ? 'Aufnahme beenden' : 'Per Mikrofon diktieren'}
              aria-label={isListening ? 'Aufnahme beenden' : 'Spracheingabe starten'}
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all active:scale-95 ${
                isListening
                  ? 'bg-rose-500 text-white shadow-md ring-4 ring-rose-500/25 animate-pulse'
                  : 'bg-slate-200/75 hover:bg-hbs-blue-soft text-slate-600 hover:text-hbs-blue'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          )}

          <button
            type="submit"
            disabled={!canSend}
            title="Nachricht an Heimi senden"
            aria-label="Nachricht senden"
            className="w-8 h-8 rounded-xl bg-gradient-to-br from-hbs-blue to-hbs-teal hover:from-hbs-blue-deep hover:to-hbs-teal-deep disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 text-white flex items-center justify-center shrink-0 shadow-xs transition-all active:scale-95"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-1.5 text-[10px] text-center text-slate-400 font-medium">
          Nur für diese Sitzung · Keine Klassenlisten oder Schüler-Klarnamen hochladen
        </p>
      </form>
    </div>
  );
};
