import React, { useEffect, useMemo, useState } from 'react';
import {
  Clapperboard,
  FolderOpen,
  KeyRound,
  Loader2,
  Play,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  FokusVideoItem,
  formatSeconds,
} from '../../../types/fokusVideoTypes';
import {
  buildFokusVideoStudentUrl,
  fetchYouTubeVideoContext,
  generateFokusVideoCode,
  getCleanScreenDefault,
  loadFokusVideoByCode,
  parseYouTubeVideoId,
  subscribeToFokusVideos,
} from '../../../services/fokusVideoService';
import { generateFokusVideoPlanWithAi } from '../../../services/fokusVideoAiService';
import { FokusVideoPlayer } from '../../fokusvideo/FokusVideoPlayer';

interface FokusVideoWidgetProps {
  data?: Record<string, any>;
  onUpdateData?: (data: Record<string, any>) => void;
  onOpenStudio?: (videoId?: string) => void;
}

export const FokusVideoWidget: React.FC<FokusVideoWidgetProps> = ({
  data,
  onUpdateData,
  onOpenStudio,
}) => {
  const savedVideo = (data?.fokusVideo as FokusVideoItem | undefined) || null;
  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(!savedVideo);
  const [pickerTab, setPickerTab] = useState<'library' | 'code' | 'youtube'>('library');
  const [libraryItems, setLibraryItems] = useState<FokusVideoItem[]>([]);
  const [libraryFilter, setLibraryFilter] = useState<string>('');

  const [codeInput, setCodeInput] = useState<string>(data?.code || '');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [isLoadingCode, setIsLoadingCode] = useState<boolean>(false);

  const [ytQuery, setYtQuery] = useState<string>('');
  const [ytResults, setYtResults] = useState<
    Array<{ id: string; title: string; channel: string; duration: string; thumbnail: string }>
  >([]);
  const [isSearchingYt, setIsSearchingYt] = useState<boolean>(false);
  const [isPreparingAi, setIsPreparingAi] = useState<boolean>(false);
  const [showQrOverlay, setShowQrOverlay] = useState<boolean>(false);

  useEffect(() => {
    const unsub = subscribeToFokusVideos((items) => {
      setLibraryItems(items);
    });
    return unsub;
  }, []);

  // Falls Widget nur mit Code gespeichert wurde, Video aus Cloud/Cache nachladen
  useEffect(() => {
    if (!savedVideo && data?.code) {
      loadFokusVideoByCode(String(data.code)).then((found) => {
        if (found) {
          onUpdateData?.({ fokusVideo: found, code: found.code });
          setIsPickerOpen(false);
        }
      });
    }
  }, [data?.code, savedVideo]);

  const selectVideo = (item: FokusVideoItem) => {
    onUpdateData?.({ fokusVideo: item, code: item.code });
    setIsPickerOpen(false);
    setShowQrOverlay(false);
  };

  const handleLoadByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setCodeError(null);
    setIsLoadingCode(true);
    try {
      const found = await loadFokusVideoByCode(codeInput);
      if (!found) {
        setCodeError('Kein Fokus-Video mit diesem Code gefunden.');
      } else {
        selectVideo(found);
      }
    } finally {
      setIsLoadingCode(false);
    }
  };

  const handleYtSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = ytQuery.trim();
    if (!trimmed) return;

    const directId = parseYouTubeVideoId(trimmed);
    if (directId) {
      const ctx = await fetchYouTubeVideoContext(directId);
      const item: FokusVideoItem = {
        id: generateFokusVideoCode(),
        code: generateFokusVideoCode(),
        youtubeId: directId,
        title: ctx.title,
        channel: ctx.channel,
        durationSec: ctx.durationSec || undefined,
        subject: 'Allgemein',
        grade: 'Alle Klassen',
        startSec: 0,
        endSec: null,
        startQuestion: '',
        pauses: [],
        endQuestion: '',
        countdownEnabled: true,
        captionsEnabled: true,
        playbackRate: 1,
        cleanScreen: getCleanScreenDefault(),
        sharedWithSchool: false,
        authorId: 'board',
        authorName: 'Digitale Tafel',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      selectVideo(item);
      return;
    }

    setIsSearchingYt(true);
    try {
      const res = await fetch(`/api/youtube-search?q=${encodeURIComponent(trimmed)}`);
      const json = await res.json();
      setYtResults(Array.isArray(json?.results) ? json.results : []);
    } finally {
      setIsSearchingYt(false);
    }
  };

  const handlePickYtResult = async (resItem: {
    id: string;
    title: string;
    channel: string;
  }) => {
    const ctx = await fetchYouTubeVideoContext(resItem.id);
    const item: FokusVideoItem = {
      id: generateFokusVideoCode(),
      code: generateFokusVideoCode(),
      youtubeId: resItem.id,
      title: resItem.title || ctx.title,
      channel: resItem.channel || ctx.channel,
      durationSec: ctx.durationSec || undefined,
      subject: 'Allgemein',
      grade: 'Alle Klassen',
      startSec: 0,
      endSec: null,
      startQuestion: '',
      pauses: [],
      endQuestion: '',
      countdownEnabled: true,
      captionsEnabled: true,
      playbackRate: 1,
      cleanScreen: getCleanScreenDefault(),
      sharedWithSchool: false,
      authorId: 'board',
      authorName: 'Digitale Tafel',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    selectVideo(item);
  };

  const handleQuickAiOnBoard = async () => {
    if (!savedVideo) return;
    setIsPreparingAi(true);
    try {
      const ctx = await fetchYouTubeVideoContext(savedVideo.youtubeId);
      const ai = await generateFokusVideoPlanWithAi({
        context: { ...ctx, title: savedVideo.title || ctx.title },
        subject: savedVideo.subject,
        grade: savedVideo.grade,
      });
      onUpdateData?.({
        code: savedVideo.code,
        fokusVideo: {
          ...savedVideo,
          title: ai.suggestedTitle || savedVideo.title,
          startQuestion: ai.startQuestion,
          pauses: ai.pauses,
          endQuestion: ai.endQuestion,
          updatedAt: Date.now(),
        },
      });
    } catch (err) {
      console.warn('[FokusVideoWidget] KI-Vorbereitung fehlgeschlagen:', err);
    } finally {
      setIsPreparingAi(false);
    }
  };

  const filteredLibrary = useMemo(() => {
    const q = libraryFilter.trim().toLowerCase();
    if (!q) return libraryItems;
    return libraryItems.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q) ||
        (i.subject || '').toLowerCase().includes(q)
    );
  }, [libraryItems, libraryFilter]);

  return (
    <div className="flex flex-col h-full min-h-0 p-1 text-hbs-slate-dark select-none relative">
      {/* Widget Top Bar */}
      <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-white/40 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#0B7BA7] to-[#00A896] text-white flex items-center justify-center shrink-0">
            <Clapperboard className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-black truncate block leading-tight">
              {savedVideo ? savedVideo.title : 'Fokus-Video auswählen'}
            </span>
            {savedVideo && (
              <span className="text-[10px] text-hbs-slate-muted truncate block">
                {savedVideo.pauses.length} Stopps · {savedVideo.code}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {savedVideo && savedVideo.pauses.length === 0 && (
            <button
              type="button"
              onClick={handleQuickAiOnBoard}
              disabled={isPreparingAi}
              className="px-2 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-black flex items-center gap-1 cursor-pointer"
              title="Pausenfragen automatisch mit Gemini KI ergänzen"
            >
              {isPreparingAi ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
              <span className="hidden sm:inline">KI-Fragen</span>
            </button>
          )}

          {savedVideo && (
            <button
              type="button"
              onClick={() => setShowQrOverlay((v) => !v)}
              className={`p-1.5 rounded-xl border text-xs cursor-pointer ${
                showQrOverlay
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-white/80 hover:bg-white text-slate-700 border-white'
              }`}
              title="Schüler-QR-Code anzeigen"
            >
              <QrCode className="w-3.5 h-3.5" />
            </button>
          )}

          {onOpenStudio && (
            <button
              type="button"
              onClick={() => onOpenStudio(savedVideo?.youtubeId)}
              className="px-2 py-1 rounded-xl bg-white/80 hover:bg-white text-hbs-blue border border-white text-[10px] font-black cursor-pointer"
              title="Im Fokus-Video-Studio bearbeiten"
            >
              Studio
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsPickerOpen((p) => !p)}
            className="px-2 py-1 rounded-xl bg-white/80 hover:bg-white text-slate-800 border border-white text-[10px] font-black flex items-center gap-1 cursor-pointer"
            title="Anderes Fokus-Video wählen"
          >
            <RefreshCw className="w-3 h-3" />
            <span className="hidden sm:inline">{isPickerOpen ? 'Player' : 'Wechseln'}</span>
          </button>
        </div>
      </div>

      {/* Picker Overlay */}
      {isPickerOpen || !savedVideo ? (
        <div className="flex-1 min-h-0 flex flex-col gap-2.5 bg-white/90 rounded-2xl p-3 border border-white overflow-hidden">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setPickerTab('library')}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer ${
                pickerTab === 'library' ? 'bg-white text-hbs-blue shadow-2xs' : 'text-slate-600'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Gespeicherte ({libraryItems.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setPickerTab('code')}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer ${
                pickerTab === 'code' ? 'bg-white text-hbs-blue shadow-2xs' : 'text-slate-600'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Code</span>
            </button>
            <button
              type="button"
              onClick={() => setPickerTab('youtube')}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer ${
                pickerTab === 'youtube' ? 'bg-white text-hbs-blue shadow-2xs' : 'text-slate-600'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>YouTube</span>
            </button>
          </div>

          {pickerTab === 'library' && (
            <div className="flex-1 min-h-0 flex flex-col gap-2">
              <input
                type="text"
                value={libraryFilter}
                onChange={(e) => setLibraryFilter(e.target.value)}
                placeholder="Vorbereitetes Video suchen…"
                className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-hbs-blue shrink-0"
              />
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                {filteredLibrary.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    Keine gespeicherten Fokus-Videos gefunden. Bereite im Header unter „Fokus-Video“ ein Video vor oder füge rechts einen YouTube-Link ein.
                  </p>
                ) : (
                  filteredLibrary.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => selectVideo(item)}
                      className="w-full p-2 rounded-xl bg-white hover:bg-hbs-blue-soft/40 border border-slate-200 hover:border-hbs-blue flex items-center gap-2.5 text-left transition-all cursor-pointer"
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${item.youtubeId}/default.jpg`}
                        alt={item.title}
                        className="w-16 h-11 object-cover rounded-lg shrink-0 bg-slate-200"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-black text-slate-900 truncate">{item.title}</p>
                        <p className="text-[10px] text-slate-500 truncate">
                          {item.code} · {item.pauses.length} Stopps
                          {item.durationSec ? ` · ${formatSeconds(item.durationSec)}` : ''}
                        </p>
                      </div>
                      <Play className="w-4 h-4 text-hbs-blue shrink-0" />
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {pickerTab === 'code' && (
            <form onSubmit={handleLoadByCode} className="space-y-2.5 my-auto max-w-xs mx-auto w-full">
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                maxLength={6}
                placeholder="Code z. B. FV4K9M"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center text-base font-black tracking-[0.2em]"
              />
              {codeError && <p className="text-[11px] font-bold text-rose-600 text-center">{codeError}</p>}
              <button
                type="submit"
                disabled={isLoadingCode}
                className="w-full py-2 rounded-xl bg-hbs-blue text-white text-xs font-black cursor-pointer"
              >
                {isLoadingCode ? 'Lade…' : 'Fokus-Video laden'}
              </button>
            </form>
          )}

          {pickerTab === 'youtube' && (
            <div className="flex-1 min-h-0 flex flex-col gap-2">
              <form onSubmit={handleYtSubmit} className="flex gap-1.5 shrink-0">
                <input
                  type="text"
                  value={ytQuery}
                  onChange={(e) => setYtQuery(e.target.value)}
                  placeholder="YouTube-Link oder Suchbegriff…"
                  className="flex-1 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
                <button
                  type="submit"
                  disabled={isSearchingYt}
                  className="px-3 py-1.5 rounded-xl bg-hbs-blue text-white text-xs font-black cursor-pointer"
                >
                  {isSearchingYt ? '…' : 'Los'}
                </button>
              </form>
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                {ytResults.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handlePickYtResult(r)}
                    className="w-full p-1.5 rounded-xl border border-slate-200 hover:border-hbs-blue flex items-center gap-2 text-left cursor-pointer"
                  >
                    <img src={r.thumbnail} alt={r.title} className="w-16 h-10 object-cover rounded-lg shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-black truncate">{r.title}</p>
                      <p className="text-[10px] text-slate-500 truncate">{r.channel}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 min-h-0 relative flex items-center justify-center">
          <FokusVideoPlayer video={savedVideo} mode="stage" className="w-full" />

          {showQrOverlay && (
            <div className="absolute inset-0 z-40 bg-slate-950/90 backdrop-blur-md rounded-2xl text-white flex flex-col items-center justify-center p-4 gap-2">
              <button
                type="button"
                onClick={() => setShowQrOverlay(false)}
                className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <span className="text-[11px] font-black uppercase tracking-wider text-teal-300">
                Für Schüler-iPads scannen
              </span>
              <div className="p-3 bg-white rounded-2xl">
                <QRCodeSVG
                  value={buildFokusVideoStudentUrl(savedVideo, !savedVideo.code || savedVideo.code === 'DIRECT')}
                  size={150}
                  level="H"
                  includeMargin={true}
                />
              </div>
              <span className="text-sm font-black tracking-widest text-amber-300">
                {savedVideo.code}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
