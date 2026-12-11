import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Filter,
  Flame,
  Maximize2,
  MessageCircle,
  Mic,
  MicOff,
  Minimize2,
  Play,
  QrCode,
  RotateCcw,
  Send,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AssistantAction, AssistantMessage } from '../../types/assistantTypes';
import {
  ActiveDictationSession,
  isSpeechRecognitionSupported,
  startDictationSession,
} from '../../services/speechDictationService';
import { HeimiMarkdown } from './HeimiMarkdown';

interface HeimiChatPanelProps {
  messages: AssistantMessage[];
  isThinking: boolean;
  isExpandedWidth: boolean;
  onToggleExpandedWidth: () => void;
  hasCustomPosition: boolean;
  onResetPosition: () => void;
  onSendMessage: (text: string) => void;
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
    label: 'Kahoot zu Bruchrechnung starten',
    prompt: 'Bereite mir ein HBS Kahoot!-Quiz zum Thema Bruchrechnung für Klasse 6 vor.',
  },
  {
    label: '5-Minuten-Stundeneinstieg',
    prompt: 'Gib mir eine kreative Idee für einen aktivierenden 5-Minuten-Stundeneinstieg in der Regelschule.',
  },
  {
    label: 'Smartboard-Modus erklärt',
    prompt: 'Wie funktioniert der Smartboard-Modus und wie entsperre ich ihn wieder?',
  },
];

function getActionIcon(action: AssistantAction) {
  switch (action.type) {
    case 'prefill_kahoot':
      return <Flame className="w-3.5 h-3.5 text-purple-600 shrink-0" />;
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
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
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
  }, [messages, isThinking]);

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

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isThinking) return;
    abortActiveDictation();
    setInput('');
    setMicError(null);
    onSendMessage(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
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
    setMicError(null);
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
          setMicError(err?.message || 'Spracheingabe konnte nicht abgeschlossen werden.');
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
            setMicError(msg);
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
        setMicError('Mikrofon konnte nicht gestartet werden.');
      }
    }
  };

  return (
    <div className="flex flex-col h-full w-full ios-glass rounded-3xl overflow-hidden border border-white/80 shadow-[0_24px_60px_-12px_rgba(9,29,46,0.34)]">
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
            {/* Concept-inspired mini status icons */}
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
              {isThinking
                ? 'Heimi überlegt kurz…'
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
                setMicError(null);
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
            {/* Mascot Welcome Showcase */}
            <div className="relative flex flex-col items-center justify-center mb-3">
              <div className="relative z-10 w-24 h-28 flex items-center justify-center">
                <img
                  src="/heimi-mascot.png"
                  alt="Heimi begrüßt dich"
                  className="w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(11,123,167,0.28)] heimi-float-idle"
                />
              </div>
              {/* Cyan & Amber hover rings inspired by concept */}
              <div className="heimi-ring-cyan w-16 h-3 rounded-full border-2 border-cyan-400/75 shadow-[0_0_12px_rgba(34,211,238,0.65)] -mt-2" />
              <div className="heimi-ring-amber w-10 h-2 rounded-full border-2 border-hbs-amber/80 shadow-[0_0_10px_rgba(243,146,0,0.55)] mt-0.5" />
            </div>

            <h3 className="text-base font-extrabold text-hbs-slate-dark">
              Hey! Ich bin Heimi.
            </h3>
            <p className="text-xs text-hbs-slate-muted mt-1 max-w-[320px] leading-relaxed">
              Frag mich nach passenden Schul-Apps, Handbuch-Tipps oder Unterrichtsideen – ich kann Tools für dich auch direkt öffnen oder ein Kahoot-Quiz vorbereiten.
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
                              onClick={() => onExecuteAction(action)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-hbs-blue-soft hover:bg-hbs-blue text-hbs-blue-dark hover:text-white border border-hbs-blue/25 text-xs font-bold transition-all active:scale-95 shadow-2xs"
                            >
                              {getActionIcon(action)}
                              <span>{action.label}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* API Key Config Shortcut on Auth Error */}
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

                      {/* Follow-Up Suggestion Chips */}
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

                      {/* Copy Message Footer */}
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

        {/* Thinking Bubble */}
        {isThinking && (
          <div className="flex items-end gap-2 justify-start animate-fadeIn">
            <div className="w-8 h-8 rounded-xl bg-hbs-blue-soft border border-hbs-blue/20 p-0.5 shrink-0 flex items-center justify-center">
              <img
                src="/heimi-mascot.png"
                alt="Heimi denkt nach"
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
                Heimi sucht & denkt mit…
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form
        onSubmit={handleSubmit}
        className="px-3.5 pt-2.5 pb-3 bg-white/95 border-t border-slate-200/80 shrink-0"
      >
        {micError && (
          <p className="text-[11px] text-rose-600 font-semibold mb-1.5 px-1">
            {micError}
          </p>
        )}

        <div className="flex items-end gap-2 bg-slate-50 border border-slate-200/90 focus-within:border-hbs-blue focus-within:bg-white rounded-2xl px-3 py-2 transition-all shadow-2xs">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isThinking || isTranscribing}
            placeholder={
              isListening
                ? 'Ich höre zu… tippe oder klicke Stopp'
                : isTranscribing
                  ? 'Sprache wird verfeinert…'
                  : 'Frag Heimi nach Apps, Tipps oder Ideen…'
            }
            className="flex-1 bg-transparent resize-none outline-none text-[13.5px] text-hbs-slate-dark placeholder:text-slate-400 max-h-32 py-1 leading-snug"
          />

          {speechSupported && (
            <button
              type="button"
              onClick={handleToggleMic}
              disabled={isThinking || isTranscribing}
              title={isListening ? 'Aufnahme beenden' : 'Per Mikrofon diktieren'}
              aria-label={isListening ? 'Aufnahme beenden' : 'Spracheingabe starten'}
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all active:scale-95 ${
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
            disabled={!input.trim() || isThinking || isTranscribing}
            title="Nachricht an Heimi senden"
            aria-label="Nachricht senden"
            className="w-9 h-9 rounded-xl bg-gradient-to-br from-hbs-blue to-hbs-teal hover:from-hbs-blue-deep hover:to-hbs-teal-deep disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 text-white flex items-center justify-center shrink-0 shadow-xs transition-all active:scale-95"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-1.5 text-[10px] text-center text-slate-400 font-medium">
          Nur für diese Sitzung · Bitte keine Schüler-Klarnamen eingeben
        </p>
      </form>
    </div>
  );
};
