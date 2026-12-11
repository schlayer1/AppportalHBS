import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, Sparkles } from 'lucide-react';
import { ExternalLink, SchoolApp } from '../../config/apps';
import { askPortalAssistant } from '../../services/portalAssistantService';
import {
  getVisibleStorageFileById,
  searchVisibleStorage,
} from '../../services/storageSearchService';
import {
  AssistantAction,
  AssistantAttachment,
  AssistantMessage,
  StorageSearchHit,
} from '../../types/assistantTypes';
import { loadR2StorageFileAsAttachment } from '../../utils/assistantFileUtils';
import { HeimiChatPanel } from './HeimiChatPanel';

interface FloatingHeimiProps {
  messages: AssistantMessage[];
  setMessages: React.Dispatch<React.SetStateAction<AssistantMessage[]>>;
  teacherId?: string;
  isAdmin?: boolean;
  viewMode: string;
  selectedCategory: string;
  searchQuery: string;
  favoriteIds: string[];
  apps: SchoolApp[];
  externalLinks: ExternalLink[];
  onExecuteAction: (action: AssistantAction) => void | Promise<void>;
  onOpenGeminiSettings: () => void;
}

interface OrbPosition {
  x: number;
  y: number;
}

const SESSION_POS_KEY = 'hbs_heimi_orb_pos_v1';
const ORB_WIDTH = 76;
const ORB_HEIGHT = 96;
const DRAG_THRESHOLD_PX = 6;

function getSafeBounds(viewportW: number, viewportH: number) {
  const isMobile = viewportW < 640;
  const minX = 12;
  const maxX = Math.max(minX, viewportW - ORB_WIDTH - 12);
  const minY = 76;
  const bottomReserve = isMobile ? 84 : 20;
  const maxY = Math.max(minY, viewportH - ORB_HEIGHT - bottomReserve);
  return { minX, maxX, minY, maxY, isMobile };
}

function getDefaultPosition(viewportW: number, viewportH: number): OrbPosition {
  const { maxX, maxY, isMobile } = getSafeBounds(viewportW, viewportH);
  return {
    x: isMobile ? maxX : Math.max(12, maxX - 8),
    y: maxY,
  };
}

function clampPosition(pos: OrbPosition, viewportW: number, viewportH: number): OrbPosition {
  const { minX, maxX, minY, maxY } = getSafeBounds(viewportW, viewportH);
  return {
    x: Math.min(Math.max(pos.x, minX), maxX),
    y: Math.min(Math.max(pos.y, minY), maxY),
  };
}

function loadSessionPosition(): OrbPosition | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(SESSION_POS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
      return clampPosition(
        { x: parsed.x, y: parsed.y },
        window.innerWidth,
        window.innerHeight
      );
    }
  } catch {
    // ignore
  }
  return null;
}

export const FloatingHeimi: React.FC<FloatingHeimiProps> = ({
  messages,
  setMessages,
  teacherId,
  isAdmin,
  viewMode,
  selectedCategory,
  searchQuery,
  favoriteIds,
  apps,
  externalLinks,
  onExecuteAction,
  onOpenGeminiSettings,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [loadingActionLabel, setLoadingActionLabel] = useState<string | null>(null);
  const [isExpandedWidth, setIsExpandedWidth] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [showIntroBubble, setShowIntroBubble] = useState(true);

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const [position, setPosition] = useState<OrbPosition>(() => {
    const saved = loadSessionPosition();
    if (saved) return saved;
    if (typeof window !== 'undefined') {
      return getDefaultPosition(window.innerWidth, window.innerHeight);
    }
    return { x: 1160, y: 660 };
  });

  const [hasCustomPosition, setHasCustomPosition] = useState<boolean>(() => Boolean(loadSessionPosition()));
  const [isDragging, setIsDragging] = useState(false);
  const [dragTiltDeg, setDragTiltDeg] = useState(0);

  const lastAttachedImageDataUrlRef = useRef<string | null>(null);
  const messagesRef = useRef<AssistantMessage[]>(messages);
  messagesRef.current = messages;

  const dragStateRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    lastClientX: number;
    startPosX: number;
    startPosY: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    if (!showIntroBubble) return;
    const timer = setTimeout(() => setShowIntroBubble(false), 6000);
    return () => clearTimeout(timer);
  }, [showIntroBubble]);

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setViewport({ w, h });
      setPosition((prev) =>
        hasCustomPosition ? clampPosition(prev, w, h) : getDefaultPosition(w, h)
      );
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [hasCustomPosition]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const persistSessionPosition = useCallback((pos: OrbPosition) => {
    try {
      sessionStorage.setItem(SESSION_POS_KEY, JSON.stringify(pos));
    } catch {
      // ignore
    }
  }, []);

  const handleResetPosition = useCallback(() => {
    const def = getDefaultPosition(window.innerWidth, window.innerHeight);
    setPosition(def);
    setHasCustomPosition(false);
    try {
      sessionStorage.removeItem(SESSION_POS_KEY);
    } catch {
      // ignore
    }
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      lastClientX: e.clientX,
      startPosX: position.x,
      startPosY: position.y,
      moved: false,
    };
    setShowIntroBubble(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;

    const dxTotal = e.clientX - state.startClientX;
    const dyTotal = e.clientY - state.startClientY;

    if (!state.moved && Math.hypot(dxTotal, dyTotal) >= DRAG_THRESHOLD_PX) {
      state.moved = true;
      setIsDragging(true);
    }

    if (state.moved) {
      const next = clampPosition(
        { x: state.startPosX + dxTotal, y: state.startPosY + dyTotal },
        viewport.w,
        viewport.h
      );
      const stepDx = e.clientX - state.lastClientX;
      state.lastClientX = e.clientX;
      const tilt = Math.max(-10, Math.min(10, stepDx * 0.9));
      setDragTiltDeg(tilt);
      setPosition(next);
      setHasCustomPosition(true);
    }
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLButtonElement>, isCancel = false) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    const wasMoved = state.moved;
    dragStateRef.current = null;
    setIsDragging(false);
    setDragTiltDeg(0);

    if (wasMoved) {
      persistSessionPosition(position);
    } else if (!isCancel) {
      setIsOpen((prev) => !prev);
    }
  };

  const handleSendMessage = useCallback(
    async (rawText: string, attachments: AssistantAttachment[] = []) => {
      const text = rawText.trim();
      if ((!text && attachments.length === 0) || isThinking) return;

      const latestImg = attachments.find((a) => a.kind === 'image' && a.previewDataUrl);
      if (latestImg?.previewDataUrl) {
        lastAttachedImageDataUrlRef.current = latestImg.previewDataUrl;
      }

      const userMsg: AssistantMessage = {
        id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        text,
        timestamp: Date.now(),
        attachments: attachments.map((a) => ({
          name: a.name,
          kind: a.kind,
          previewDataUrl: a.previewDataUrl,
          sourceLabel: a.sourceStorageFileId ? 'Dateiablage' : undefined,
        })),
      };

      const historyBeforeTurn = [...messagesRef.current];
      setMessages((prev) => [...prev, userMsg]);
      setIsThinking(true);

      try {
        // Privacy-scoped storage search (errors never break normal chat)
        let storageHits: StorageSearchHit[] = [];
        if (text) {
          try {
            storageHits = await searchVisibleStorage(text, teacherId, 8);
          } catch {
            storageHits = [];
          }
        }

        const result = await askPortalAssistant({
          history: historyBeforeTurn,
          userText: text,
          attachments,
          context: {
            isAdmin,
            viewMode,
            selectedCategory,
            searchQuery,
            favoriteIds,
            apps,
            externalLinks,
            storageHits,
          },
        });

        const assistantMsg: AssistantMessage = {
          id: `heimi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          text: result.reply,
          actions: result.actions,
          followUps: result.followUps,
          modelUsed: result.modelUsed,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err: any) {
        const errMsg = err?.message || 'Verbindung zu Gemini fehlgeschlagen.';
        const needsKey =
          errMsg.includes('API-Schlüssel') ||
          errMsg.includes('401') ||
          errMsg.includes('ungültig');

        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text: `Hoppla, da hakt gerade die Leitung: ${errMsg}`,
            timestamp: Date.now(),
            isError: true,
            needsApiKeyConfig: needsKey,
          },
        ]);
      } finally {
        setIsThinking(false);
      }
    },
    [
      isThinking,
      setMessages,
      teacherId,
      isAdmin,
      viewMode,
      selectedCategory,
      searchQuery,
      favoriteIds,
      apps,
      externalLinks,
    ]
  );

  const handlePanelAction = useCallback(
    async (action: AssistantAction, closeOnNavigate: boolean) => {
      if (action.type === 'attach_storage_file') {
        setLoadingActionLabel('Lade Datei aus der Ablage…');
        try {
          const storageFile = await getVisibleStorageFileById(action.fileId, teacherId);
          if (!storageFile) {
            throw new Error('Datei wurde nicht gefunden oder ist nicht mehr freigegeben.');
          }
          const attachment = await loadR2StorageFileAsAttachment(storageFile);
          setLoadingActionLabel(null);
          await handleSendMessage(
            action.followUpPrompt ||
              `Lies die Datei „${storageFile.name}“ aus meiner Ablage aus und bereite konkrete Vorschläge (z. B. Kahoot, Tafelbild oder HTML-Übung) vor.`,
            [attachment]
          );
        } catch (err: any) {
          setLoadingActionLabel(null);
          setMessages((prev) => [
            ...prev,
            {
              id: `err-r2-${Date.now()}`,
              role: 'assistant',
              text: err?.message || 'Die Datei konnte nicht aus der Ablage geladen werden.',
              timestamp: Date.now(),
              isError: true,
            },
          ]);
        }
        return;
      }

      let actionToDispatch: AssistantAction = action;
      if (
        action.type === 'send_to_board' &&
        action.widgetType === 'image' &&
        action.useAttachedImage &&
        !action.resolvedImageUrl &&
        lastAttachedImageDataUrlRef.current
      ) {
        actionToDispatch = {
          ...action,
          resolvedImageUrl: lastAttachedImageDataUrlRef.current,
        };
      }

      if (
        action.type === 'send_to_board' &&
        (action.widgetType === 'image' || action.widgetType === 'pdf') &&
        action.storageFileId
      ) {
        setLoadingActionLabel('Bereite Datei für die Digitale Tafel vor…');
        try {
          await onExecuteAction(actionToDispatch);
          if (closeOnNavigate) setIsOpen(false);
        } finally {
          setLoadingActionLabel(null);
        }
        return;
      }

      await onExecuteAction(actionToDispatch);
      if (
        closeOnNavigate &&
        (action.type === 'open_view' ||
          action.type === 'prefill_kahoot' ||
          action.type === 'prefill_html_werkstatt' ||
          action.type === 'send_to_board')
      ) {
        setIsOpen(false);
      }
    },
    [teacherId, handleSendMessage, setMessages, onExecuteAction]
  );

  const desktopPanelStyle = useMemo<React.CSSProperties>(() => {
    const panelWidth = Math.min(isExpandedWidth ? 560 : 420, viewport.w - 32);
    const panelHeight = Math.min(640, Math.max(420, viewport.h - 110));

    const orbCenterX = position.x + ORB_WIDTH / 2;
    const orbCenterY = position.y + ORB_HEIGHT / 2;

    let left =
      orbCenterX > viewport.w / 2
        ? position.x + ORB_WIDTH - panelWidth
        : position.x;
    left = Math.max(16, Math.min(left, viewport.w - panelWidth - 16));

    let top =
      orbCenterY > viewport.h * 0.45
        ? position.y - panelHeight - 12
        : position.y + ORB_HEIGHT + 12;

    if (top < 76) {
      top = Math.min(viewport.h - panelHeight - 20, position.y + ORB_HEIGHT + 12);
    }
    top = Math.max(72, Math.min(top, viewport.h - panelHeight - 16));

    return {
      width: `${panelWidth}px`,
      height: `${panelHeight}px`,
      left: `${left}px`,
      top: `${top}px`,
    };
  }, [isExpandedWidth, viewport, position]);

  const orbOnRightSide = position.x + ORB_WIDTH / 2 > viewport.w / 2;

  return (
    <div className="print:hidden">
      {/* Open Chat Panel */}
      {isOpen && (
        <>
          <div
            className="sm:hidden fixed inset-0 z-[45] bg-slate-950/45 backdrop-blur-xs animate-fadeIn"
            onClick={() => setIsOpen(false)}
          />

          <section
            aria-label="Heimi KI-Assistent"
            className="sm:hidden fixed inset-x-2.5 bottom-3 top-16 z-50 animate-fadeIn"
          >
            <HeimiChatPanel
              messages={messages}
              isThinking={isThinking}
              loadingActionLabel={loadingActionLabel}
              teacherId={teacherId}
              isExpandedWidth={isExpandedWidth}
              onToggleExpandedWidth={() => setIsExpandedWidth((v) => !v)}
              hasCustomPosition={hasCustomPosition}
              onResetPosition={handleResetPosition}
              onSendMessage={handleSendMessage}
              onExecuteAction={(action) => handlePanelAction(action, true)}
              onClearChat={() => setMessages([])}
              onOpenGeminiSettings={() => {
                setIsOpen(false);
                onOpenGeminiSettings();
              }}
              onClose={() => setIsOpen(false)}
            />
          </section>

          <section
            aria-label="Heimi KI-Assistent"
            style={desktopPanelStyle}
            className="hidden sm:block fixed z-50 animate-fadeIn"
          >
            <HeimiChatPanel
              messages={messages}
              isThinking={isThinking}
              loadingActionLabel={loadingActionLabel}
              teacherId={teacherId}
              isExpandedWidth={isExpandedWidth}
              onToggleExpandedWidth={() => setIsExpandedWidth((v) => !v)}
              hasCustomPosition={hasCustomPosition}
              onResetPosition={handleResetPosition}
              onSendMessage={handleSendMessage}
              onExecuteAction={(action) => handlePanelAction(action, false)}
              onClearChat={() => setMessages([])}
              onOpenGeminiSettings={() => {
                setIsOpen(false);
                onOpenGeminiSettings();
              }}
              onClose={() => setIsOpen(false)}
            />
          </section>
        </>
      )}

      {/* Draggable Floating Heimi Character */}
      <div
        style={{
          transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
          width: `${ORB_WIDTH}px`,
          height: `${ORB_HEIGHT}px`,
        }}
        className={`fixed top-0 left-0 z-40 select-none ${
          isOpen ? 'hidden sm:block ' : ''
        }${
          isDragging ? 'cursor-grabbing' : 'transition-transform duration-150 ease-out'
        }`}
      >
        {!isOpen && !isDragging && (isHovered || showIntroBubble) && (
          <div
            className={`pointer-events-none absolute top-2 ${
              orbOnRightSide ? 'right-full mr-2' : 'left-full ml-2'
            } px-3 py-1.5 rounded-2xl bg-white/95 backdrop-blur-md border border-hbs-blue/25 shadow-lg text-xs font-bold text-hbs-slate-dark whitespace-nowrap flex items-center gap-1.5 animate-fadeIn`}
          >
            <Sparkles className="w-3.5 h-3.5 text-hbs-amber shrink-0" />
            <span>
              {showIntroBubble ? 'Hey! Frag Heimi 👋' : 'Heimi · Klicken oder verschieben'}
            </span>
          </div>
        )}

        <button
          type="button"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishPointerDrag(e, false)}
          onPointerCancel={(e) => finishPointerDrag(e, true)}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          aria-label={isOpen ? 'Heimi Chat schließen' : 'Heimi KI-Assistent öffnen (ziehbar)'}
          aria-expanded={isOpen}
          style={{ touchAction: 'none' }}
          className={`group relative w-full h-full flex flex-col items-center justify-center bg-transparent border-0 p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-hbs-blue rounded-3xl ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div
            className={`absolute inset-1 rounded-full blur-xl transition-opacity duration-300 pointer-events-none ${
              isThinking || isDragging
                ? 'bg-gradient-to-tr from-cyan-400/50 via-hbs-blue/35 to-hbs-amber/40 opacity-100'
                : 'bg-gradient-to-tr from-cyan-400/35 to-hbs-blue/20 opacity-75 group-hover:opacity-100'
            }`}
          />

          {(isThinking || (isHovered && !isOpen)) && (
            <span className="heimi-orbit-1 absolute -top-1 right-0 z-20 w-5 h-5 rounded-full bg-white shadow-md border border-cyan-200 text-hbs-blue flex items-center justify-center pointer-events-none">
              {isThinking ? (
                <Sparkles className="w-3 h-3 text-hbs-amber animate-spin" />
              ) : (
                <MessageCircle className="w-3 h-3 text-hbs-blue" />
              )}
            </span>
          )}

          <div
            style={{
              transform: isDragging
                ? `scale(1.1) rotate(${dragTiltDeg}deg)`
                : isHovered
                  ? 'scale(1.07)'
                  : 'scale(1)',
            }}
            className="relative z-10 w-[72px] h-[82px] flex items-center justify-center transition-transform duration-150 pointer-events-none"
          >
            <img
              src="/heimi-mascot.png"
              alt="Heimi KI-Assistent"
              draggable={false}
              className={`w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(9,29,46,0.28)] ${
                isDragging
                  ? ''
                  : isThinking
                    ? 'heimi-float-thinking'
                    : 'heimi-float-idle'
              }`}
            />
          </div>

          <div className="relative z-10 flex flex-col items-center -mt-2 pointer-events-none">
            <div
              className={`heimi-ring-cyan rounded-full border-2 border-cyan-400/85 shadow-[0_0_12px_rgba(34,211,238,0.85)] transition-all ${
                isDragging || isThinking ? 'w-14 h-2.5' : 'w-11 h-2'
              }`}
            />
            <div
              className={`heimi-ring-amber rounded-full border-2 border-hbs-amber/85 shadow-[0_0_10px_rgba(243,146,0,0.7)] mt-0.5 transition-all ${
                isDragging || isThinking ? 'w-9 h-1.5' : 'w-7 h-1.5'
              }`}
            />
            <div className="heimi-shadow w-11 h-1.5 rounded-full bg-slate-900/35 blur-[2px] mt-1" />
          </div>

          <span className="relative z-20 -mt-1 px-2 py-0.5 rounded-full bg-hbs-slate-dark/90 text-white text-[10px] font-extrabold tracking-wide shadow-sm border border-white/25 pointer-events-none">
            Heimi
          </span>
        </button>
      </div>
    </div>
  );
};
