import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Clapperboard,
  Clock,
  Cloud,
  CloudOff,
  FolderHeart,
  Layers,
  Loader2,
  MessageCircleQuestion,
  Pause,
  Play,
  Plus,
  Presentation,
  QrCode,
  Save,
  Search,
  Sparkles,
  Trash2,
  Tv,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatTeacherName } from '../../types/user';
import {
  EDUCATIONAL_CATEGORIES,
  PresetTopic,
} from '../../data/educationalVideos';
import {
  FOKUS_VIDEO_GRADES,
  FOKUS_VIDEO_SUBJECTS,
  FokusVideoItem,
  FokusVideoPause,
  FokusVideoSpeed,
  YouTubeVideoContext,
  formatSeconds,
  parseTimeInput,
} from '../../types/fokusVideoTypes';
import {
  deleteFokusVideo,
  fetchYouTubeVideoContext,
  generateFokusVideoCode,
  getCleanScreenDefault,
  parseYouTubeVideoId,
  saveFokusVideo,
  setCleanScreenDefault,
  subscribeToFokusVideos,
} from '../../services/fokusVideoService';
import { generateFokusVideoPlanWithAi } from '../../services/fokusVideoAiService';
import { FokusVideoPlayer } from './FokusVideoPlayer';
import { FokusVideoShareModal } from './FokusVideoShareModal';

interface FokusVideoDashboardProps {
  onBackToPortal: () => void;
  onSendToBoard: (video: FokusVideoItem) => void;
  onOpenTableTentWithCode?: (code: string) => void;
  initialVideoId?: string;
}

type StudioTab = 'studio' | 'mine' | 'pool';

interface SearchResultItem {
  id: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
}

const DEFAULT_VIDEO_ID = 'wHfhvltat9o';

function createInitialDraft(
  authorId: string,
  authorName: string,
  youtubeId = DEFAULT_VIDEO_ID
): FokusVideoItem {
  const now = Date.now();
  return {
    id: generateFokusVideoCode(),
    code: generateFokusVideoCode(),
    youtubeId,
    title: '5 Experimente zum Selbermachen - Physik für die Schule',
    channel: 'Techtastisch Experimente',
    subject: 'Physik',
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
    authorId,
    authorName,
    createdAt: now,
    updatedAt: now,
  };
}

export const FokusVideoDashboard: React.FC<FokusVideoDashboardProps> = ({
  onBackToPortal,
  onSendToBoard,
  onOpenTableTentWithCode,
  initialVideoId,
}) => {
  const { currentUser } = useAuth();
  const authorId = currentUser?.id || 'teacher-local';
  const authorName = currentUser ? formatTeacherName(currentUser) : 'Lehrkraft';

  const [activeTab, setActiveTab] = useState<StudioTab>('studio');
  const [libraryItems, setLibraryItems] = useState<FokusVideoItem[]>([]);
  const [cloudConnected, setCloudConnected] = useState<boolean>(false);

  const [draft, setDraft] = useState<FokusVideoItem>(() => {
    const base = createInitialDraft(authorId, authorName, initialVideoId || DEFAULT_VIDEO_ID);
    base.id = base.code;
    return base;
  });
  const [savedCodes, setSavedCodes] = useState<Set<string>>(new Set());

  // Time input strings synced with draft
  const [startTimeText, setStartTimeText] = useState<string>('0:00');
  const [endTimeText, setEndTimeText] = useState<string>('');
  const [pauseTimeInputs, setPauseTimeInputs] = useState<Record<string, string>>({});
  const [currentPreviewSec, setCurrentPreviewSec] = useState<number>(0);

  // Source / YouTube Search state
  const [urlOrSearchInput, setUrlOrSearchInput] = useState<string>('');
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [showPresets, setShowPresets] = useState<boolean>(false);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [videoContext, setVideoContext] = useState<YouTubeVideoContext | null>(null);
  const [isLoadingContext, setIsLoadingContext] = useState<boolean>(false);

  // Gemini AI state
  const [aiPauseCount, setAiPauseCount] = useState<number>(0); // 0 = auto
  const [aiLearningGoal, setAiLearningGoal] = useState<string>('');
  const [aiRespectRange, setAiRespectRange] = useState<boolean>(false);
  const [isAiRunning, setIsAiRunning] = useState<boolean>(false);
  const [aiStatus, setAiStatus] = useState<{
    tone: 'success' | 'error';
    message: string;
    detail?: string;
  } | null>(null);

  // Save, Present & Share state
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [toast, setToast] = useState<{ tone: 'success' | 'info' | 'error'; text: string } | null>(null);
  const [isPresentOpen, setIsPresentOpen] = useState<boolean>(false);
  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);
  const [alwaysCleanScreen, setAlwaysCleanScreen] = useState<boolean>(() => getCleanScreenDefault());

  // Library filters
  const [librarySearch, setLibrarySearch] = useState<string>('');
  const [librarySubject, setLibrarySubject] = useState<string>('Alle');

  const showToast = (text: string, tone: 'success' | 'info' | 'error' = 'success') => {
    setToast({ text, tone });
    window.setTimeout(() => setToast(null), 3500);
  };

  // Subscribe to Firestore / Cache
  useEffect(() => {
    const unsub = subscribeToFokusVideos((items, fromCloud) => {
      setLibraryItems(items);
      setCloudConnected(fromCloud);
      setSavedCodes(new Set(items.map((i) => i.code)));
    });
    return unsub;
  }, []);

  // Load context whenever active YouTube video changes (einziger zentraler Fetch ohne Race-Condition)
  useEffect(() => {
    let active = true;
    const targetId = draft.youtubeId;
    if (!targetId) return;
    setIsLoadingContext(true);
    fetchYouTubeVideoContext(targetId)
      .then((ctx) => {
        if (!active) return;
        setVideoContext(ctx);
        setDraft((prev) => {
          if (prev.youtubeId !== targetId) return prev;
          return {
            ...prev,
            title:
              (prev.title === 'Video wird geladen …' ||
                prev.title === '5 Experimente zum Selbermachen - Physik für die Schule') &&
              ctx.title !== 'YouTube-Video'
                ? ctx.title
                : prev.title,
            channel: ctx.channel !== 'YouTube' ? ctx.channel : prev.channel,
            durationSec: ctx.durationSec || prev.durationSec,
          };
        });
      })
      .finally(() => {
        if (active) setIsLoadingContext(false);
      });
    return () => {
      active = false;
    };
  }, [draft.youtubeId]);

  // Sync text inputs when draft switches to a loaded video
  const applyVideoToEditor = (item: FokusVideoItem) => {
    setDraft(item);
    setStartTimeText(formatSeconds(item.startSec));
    setEndTimeText(item.endSec !== null ? formatSeconds(item.endSec) : '');
    const pMap: Record<string, string> = {};
    item.pauses.forEach((p) => {
      pMap[p.id] = formatSeconds(p.timeSec);
    });
    setPauseTimeInputs(pMap);
    setAiStatus(null);
    setActiveTab('studio');
  };

  const loadNewYouTubeVideo = async (videoId: string, presetTitle?: string, presetChannel?: string) => {
    const newCode = generateFokusVideoCode();
    const fresh: FokusVideoItem = {
      ...createInitialDraft(authorId, authorName, videoId),
      id: newCode,
      code: newCode,
      title: presetTitle || 'Video wird geladen …',
      channel: presetChannel || 'YouTube',
      subject: draft.subject || 'Allgemein',
      grade: draft.grade || 'Alle Klassen',
      cleanScreen: alwaysCleanScreen,
    };
    setSourceError(null);
    setSearchResults([]);
    setVideoContext(null);
    applyVideoToEditor(fresh);
  };

  const handleSourceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlOrSearchInput.trim();
    if (!trimmed) return;
    setSourceError(null);

    const directId = parseYouTubeVideoId(trimmed);
    if (directId) {
      await loadNewYouTubeVideo(directId);
      setUrlOrSearchInput('');
      return;
    }

    // Falls kein Link: YouTube-Suche über /api/youtube-search ausführen
    setIsSearching(true);
    try {
      const res = await fetch(`/api/youtube-search?q=${encodeURIComponent(trimmed)}`);
      if (!res.ok) throw new Error(`Suche fehlgeschlagen (Status ${res.status})`);
      const data = await res.json();
      const results: SearchResultItem[] = Array.isArray(data?.results) ? data.results : [];
      setSearchResults(results);
      if (results.length === 0) {
        setSourceError('Keine passenden YouTube-Videos gefunden. Du kannst auch direkt einen YouTube-Link einfügen.');
      }
    } catch (err: any) {
      setSourceError(err?.message || 'YouTube-Suche derzeit nicht erreichbar.');
    } finally {
      setIsSearching(false);
    }
  };

  const handlePresetSelect = async (topic: PresetTopic) => {
    setShowPresets(false);
    await loadNewYouTubeVideo(topic.defaultVideoId, topic.defaultTitle, topic.channel);
  };

  const handleStartTimeBlur = () => {
    const parsed = parseTimeInput(startTimeText);
    const nextStart = parsed !== null ? parsed : 0;
    setDraft((prev) => ({
      ...prev,
      startSec: nextStart,
      endSec: prev.endSec !== null && prev.endSec <= nextStart ? null : prev.endSec,
    }));
    setStartTimeText(formatSeconds(nextStart));
  };

  const handleEndTimeBlur = () => {
    if (!endTimeText.trim()) {
      setDraft((prev) => ({ ...prev, endSec: null }));
      return;
    }
    const parsed = parseTimeInput(endTimeText);
    if (parsed !== null && parsed > draft.startSec) {
      setDraft((prev) => ({ ...prev, endSec: parsed }));
      setEndTimeText(formatSeconds(parsed));
    } else {
      setEndTimeText(draft.endSec !== null ? formatSeconds(draft.endSec) : '');
    }
  };

  const handleAddPause = () => {
    const suggestedSec = Math.max(
      draft.startSec + 5,
      Math.round(currentPreviewSec) > draft.startSec + 3
        ? Math.round(currentPreviewSec)
        : draft.startSec + 30
    );
    const newPause: FokusVideoPause = {
      id: `pause-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timeSec: suggestedSec,
      question: '',
    };
    setPauseTimeInputs((prev) => ({ ...prev, [newPause.id]: formatSeconds(suggestedSec) }));
    setDraft((prev) => ({
      ...prev,
      pauses: [...prev.pauses, newPause].sort((a, b) => a.timeSec - b.timeSec),
    }));
  };

  const handlePauseTimeChange = (pauseId: string, textVal: string) => {
    setPauseTimeInputs((prev) => ({ ...prev, [pauseId]: textVal }));
  };

  const handlePauseTimeCommit = (pauseId: string) => {
    const textVal = pauseTimeInputs[pauseId] ?? '';
    const parsed = parseTimeInput(textVal);
    if (parsed === null) {
      const existing = draft.pauses.find((p) => p.id === pauseId);
      setPauseTimeInputs((prev) => ({
        ...prev,
        [pauseId]: formatSeconds(existing?.timeSec ?? 0),
      }));
      return;
    }
    setPauseTimeInputs((prev) => ({ ...prev, [pauseId]: formatSeconds(parsed) }));
    setDraft((prev) => ({
      ...prev,
      pauses: prev.pauses
        .map((p) => (p.id === pauseId ? { ...p, timeSec: parsed } : p))
        .sort((a, b) => a.timeSec - b.timeSec),
    }));
  };

  const handleSetPauseToCurrent = (pauseId: string) => {
    const sec = Math.max(0, Math.round(currentPreviewSec));
    setPauseTimeInputs((prev) => ({ ...prev, [pauseId]: formatSeconds(sec) }));
    setDraft((prev) => ({
      ...prev,
      pauses: prev.pauses
        .map((p) => (p.id === pauseId ? { ...p, timeSec: sec } : p))
        .sort((a, b) => a.timeSec - b.timeSec),
    }));
  };

  const handleUpdatePauseQuestion = (pauseId: string, question: string) => {
    setDraft((prev) => ({
      ...prev,
      pauses: prev.pauses.map((p) => (p.id === pauseId ? { ...p, question } : p)),
    }));
  };

  const handleRemovePause = (pauseId: string) => {
    setDraft((prev) => ({
      ...prev,
      pauses: prev.pauses.filter((p) => p.id !== pauseId),
    }));
  };

  const handleRunGeminiAi = async () => {
    setIsAiRunning(true);
    setAiStatus(null);
    try {
      const ctx = videoContext && videoContext.videoId === draft.youtubeId
        ? videoContext
        : await fetchYouTubeVideoContext(draft.youtubeId);
      setVideoContext(ctx);

      const effectiveCtx: YouTubeVideoContext = {
        ...ctx,
        title: draft.title && draft.title !== 'Video wird geladen …' ? draft.title : ctx.title,
        durationSec: ctx.durationSec || draft.durationSec || null,
      };

      const aiResult = await generateFokusVideoPlanWithAi({
        context: effectiveCtx,
        subject: draft.subject,
        grade: draft.grade,
        learningGoal: aiLearningGoal.trim() || undefined,
        desiredPauseCount: aiPauseCount,
        existingStartSec: draft.startSec,
        existingEndSec: draft.endSec,
        respectExistingRange: aiRespectRange,
      });

      const pInputs: Record<string, string> = {};
      aiResult.pauses.forEach((p) => {
        pInputs[p.id] = formatSeconds(p.timeSec);
      });
      setPauseTimeInputs(pInputs);
      setStartTimeText(formatSeconds(aiResult.startSec));
      setEndTimeText(aiResult.endSec !== null ? formatSeconds(aiResult.endSec) : '');

      setDraft((prev) => ({
        ...prev,
        title: aiResult.suggestedTitle || prev.title,
        startSec: aiResult.startSec,
        endSec: aiResult.endSec,
        startQuestion: aiResult.startQuestion,
        pauses: aiResult.pauses,
        endQuestion: aiResult.endQuestion,
      }));

      setAiStatus({
        tone: 'success',
        message: `Fertig vorbereitet (${aiResult.pauses.length} Pausen + Start-/Endfrage via ${aiResult.modelUsed})`,
        detail: `${aiResult.usedTranscript ? 'Basierend auf dem Video-Transkript. ' : 'Basierend auf Titel/Kapiteln/Dauer. '}${aiResult.didacticSummary}`,
      });
      showToast('Fokus-Video per Gemini KI komplett vorbereitet!');
    } catch (err: any) {
      setAiStatus({
        tone: 'error',
        message: err?.message || 'Gemini KI konnte das Video nicht analysieren.',
      });
    } finally {
      setIsAiRunning(false);
    }
  };

  const handleSave = async (): Promise<FokusVideoItem | null> => {
    setIsSaving(true);
    try {
      const payload: FokusVideoItem = {
        ...draft,
        authorId: draft.authorId || authorId,
        authorName: draft.authorName || authorName,
      };
      const result = await saveFokusVideo(payload);
      setDraft(result.item);
      setSavedCodes((prev) => new Set(prev).add(result.item.code));
      showToast(
        result.syncedToCloud
          ? `Gespeichert! Schüler-Code: ${result.item.code}`
          : `Lokal gespeichert (Code ${result.item.code}). Cloud-Sync folgt bei Verbindung.`,
        result.syncedToCloud ? 'success' : 'info'
      );
      return result.item;
    } catch (err: any) {
      showToast(err?.message || 'Speichern fehlgeschlagen', 'error');
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendCurrentToBoard = async () => {
    const saved = await handleSave();
    onSendToBoard(saved || draft);
  };

  const myVideos = useMemo(
    () => libraryItems.filter((item) => item.authorId === authorId),
    [libraryItems, authorId]
  );

  const poolVideos = useMemo(
    () => libraryItems.filter((item) => item.sharedWithSchool),
    [libraryItems]
  );

  const filterList = (list: FokusVideoItem[]) => {
    const q = librarySearch.trim().toLowerCase();
    return list.filter((item) => {
      if (librarySubject !== 'Alle' && item.subject !== librarySubject) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.channel.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q)
      );
    });
  };

  const filteredMyVideos = useMemo(() => filterList(myVideos), [myVideos, librarySearch, librarySubject]);
  const filteredPoolVideos = useMemo(() => filterList(poolVideos), [poolVideos, librarySearch, librarySubject]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-[#F2F7FA] to-[#EDF7F6] text-hbs-slate-dark flex flex-col">
      {/* Top Navbar (analog zu SitzplanDashboard) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-6 min-h-16 py-2 flex flex-wrap md:flex-nowrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={onBackToPortal}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-hbs-slate-dark text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Zurück zum Portal</span>
              <span className="sm:hidden">Portal</span>
            </button>

            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0B7BA7] to-[#00A896] text-white flex items-center justify-center shadow-sm shrink-0">
              <Clapperboard className="w-5 h-5" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-hbs-slate-dark truncate">
                  Fokus-Video
                </h1>
                <span
                  className={`hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                    cloudConnected
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {cloudConnected ? <Cloud className="w-3 h-3" /> : <CloudOff className="w-3 h-3" />}
                  {cloudConnected ? 'Cloud aktiv' : 'Lokaler Cache'}
                </span>
              </div>
              <p className="text-[11px] text-hbs-slate-muted truncate hidden lg:block">
                Ablenkungsfreie YouTube-Unterrichtsvideos mit Denkpausen, KI-Planung &amp; Tafel-Sync
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200/70 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'studio'
                  ? 'bg-white text-hbs-blue shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span>Studio</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('mine')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'mine'
                  ? 'bg-white text-hbs-blue shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderHeart className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Meine Videos</span>
              <span className="sm:hidden">Meine</span>
              <span className="px-1.5 py-0.2 rounded-full bg-hbs-blue-soft text-hbs-blue text-[10px] tabular-nums">
                {myVideos.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('pool')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'pool'
                  ? 'bg-white text-hbs-teal-deep shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kollegiums-Pool</span>
              <span className="sm:hidden">Pool</span>
              <span className="px-1.5 py-0.2 rounded-full bg-teal-50 text-teal-700 text-[10px] tabular-nums">
                {poolVideos.length}
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* Toast Banner */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 animate-fadeIn">
          <div
            className={`px-4 py-3 rounded-2xl shadow-xl border text-xs font-black flex items-center gap-2 ${
              toast.tone === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : toast.tone === 'info'
                  ? 'bg-slate-900 text-white border-slate-700'
                  : 'bg-emerald-600 text-white border-emerald-500'
            }`}
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-3 sm:px-6 py-5 sm:py-6">
        {activeTab === 'studio' && (
          <div className="space-y-5">
            {/* Video-Quelle / YouTube-Suche Bar */}
            <section className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-xs space-y-3">
              <form onSubmit={handleSourceSubmit} className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={urlOrSearchInput}
                    onChange={(e) => setUrlOrSearchInput(e.target.value)}
                    placeholder="YouTube-Link einfügen oder Suchbegriff eingeben (z. B. Photosynthese einfach erklärt)…"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium focus:outline-none focus:border-hbs-blue focus:bg-white transition-all"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={isSearching}
                    className="px-4 py-2.5 rounded-2xl bg-hbs-blue hover:bg-hbs-blue-deep disabled:opacity-60 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    <span>{parseYouTubeVideoId(urlOrSearchInput) ? 'Video laden' : 'Suchen / Laden'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPresets((p) => !p)}
                    className={`px-3.5 py-2.5 rounded-2xl border text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0 ${
                      showPresets
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
                    }`}
                  >
                    <Layers className="w-4 h-4" />
                    <span className="hidden md:inline">Unterrichts-Tipps</span>
                  </button>
                </div>
              </form>

              {sourceError && (
                <div className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2">
                  {sourceError}
                </div>
              )}

              {/* Suchergebnisse */}
              {searchResults.length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-700">
                      YouTube-Suchergebnisse ({searchResults.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setSearchResults([])}
                      className="text-xs font-bold text-slate-400 hover:text-slate-700 flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Schließen
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
                    {searchResults.map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => loadNewYouTubeVideo(res.id, res.title, res.channel)}
                        className="flex items-center gap-3 p-2 rounded-2xl border border-slate-200 hover:border-hbs-blue hover:bg-hbs-blue-soft/30 text-left transition-all cursor-pointer group"
                      >
                        <img
                          src={res.thumbnail}
                          alt={res.title}
                          className="w-24 h-14 object-cover rounded-xl shrink-0 bg-slate-200"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-black text-slate-800 line-clamp-2 group-hover:text-hbs-blue">
                            {res.title}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {res.channel} {res.duration ? `· ${res.duration}` : ''}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Kuratierte Presets */}
              {showPresets && (
                <div className="pt-2 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-3">
                  {EDUCATIONAL_CATEGORIES.map((cat) => (
                    <div key={cat.category} className="bg-slate-50 rounded-2xl p-3 border border-slate-200/70">
                      <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">
                        {cat.category}
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {cat.topics.map((topic) => (
                          <button
                            key={topic.label}
                            type="button"
                            onClick={() => handlePresetSelect(topic)}
                            className="px-2.5 py-1 rounded-xl bg-white hover:bg-hbs-blue hover:text-white border border-slate-200 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer"
                          >
                            {topic.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 2-Spalten-Studio: Links Player & Aktionen, Rechts Konfiguration & KI */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* Linke Spalte: Vorschau & Hauptaktionen */}
              <div className="xl:col-span-6 space-y-4">
                <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-xs space-y-3">
                  <FokusVideoPlayer
                    video={draft}
                    mode="preview"
                    onTimeSample={setCurrentPreviewSec}
                    onDurationDetected={(dur) => {
                      if (dur > 0 && draft.durationSec !== dur) {
                        setDraft((prev) => ({ ...prev, durationSec: dur }));
                      }
                    }}
                  />

                  {/* Video-Info */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="min-w-0 flex-1">
                      <h2 className="text-sm sm:text-base font-black text-hbs-slate-dark truncate">
                        {draft.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-slate-500">
                        <span className="font-semibold text-hbs-blue">{draft.channel}</span>
                        {draft.durationSec ? <span>· {formatSeconds(draft.durationSec)}</span> : null}
                        {isLoadingContext ? (
                          <span className="text-[11px] text-slate-400">Lade Videodetails…</span>
                        ) : videoContext?.hasTranscript ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            Transkript für KI verfügbar
                          </span>
                        ) : null}
                      </div>
                    </div>
                    {savedCodes.has(draft.code) && (
                      <span className="px-2.5 py-1 rounded-xl bg-hbs-blue-soft text-hbs-blue border border-hbs-blue/20 text-xs font-black tracking-widest shrink-0">
                        {draft.code}
                      </span>
                    )}
                  </div>

                  {/* Aktionsleiste */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsPresentOpen(true)}
                      className="px-3 py-2.5 rounded-2xl bg-gradient-to-r from-[#00A896] to-[#0B7BA7] hover:brightness-110 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Präsentieren</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSendCurrentToBoard}
                      className="px-3 py-2.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Presentation className="w-3.5 h-3.5" />
                      <span>An Tafel</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsShareOpen(true)}
                      className="px-3 py-2.5 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>QR / Schüler</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isSaving}
                      className="px-3 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      <span>Speichern</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Rechte Spalte: KI-Vorbereitung + Einrichtung */}
              <div className="xl:col-span-6 space-y-4">
                {/* GEMINI KI VOLLAUTOMATIK */}
                <section className="rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-indigo-50 via-purple-50/70 to-sky-50 border-2 border-indigo-200/80 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-sm shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-indigo-950">
                          Gemini KI: Fragen &amp; Pausen automatisch setzen
                        </h3>
                        <p className="text-[11px] text-indigo-800/80">
                          Analysiert Videotitel, Kapitel &amp; Transkript und füllt Start-, Pausen- und Endfragen inkl. Zeitstempeln aus.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={aiPauseCount}
                      onChange={(e) => setAiPauseCount(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl bg-white border border-indigo-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                      aria-label="Anzahl Pausen"
                    >
                      <option value={0}>Pausen: Automatisch</option>
                      <option value={2}>2 Denkpausen</option>
                      <option value={3}>3 Denkpausen</option>
                      <option value={4}>4 Denkpausen</option>
                      <option value={5}>5 Denkpausen</option>
                    </select>

                    <input
                      type="text"
                      value={aiLearningGoal}
                      onChange={(e) => setAiLearningGoal(e.target.value)}
                      placeholder="Optional: Lernziel / Fokus…"
                      className="sm:col-span-2 px-3 py-2 rounded-xl bg-white border border-indigo-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-semibold text-indigo-950 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={aiRespectRange}
                        onChange={(e) => setAiRespectRange(e.target.checked)}
                        className="rounded accent-indigo-600"
                      />
                      <span>Meinen gewählten Zeitbereich berücksichtigen</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleRunGeminiAi}
                      disabled={isAiRunning}
                      className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:brightness-110 disabled:opacity-60 text-white text-xs font-black flex items-center gap-2 shadow-md cursor-pointer"
                    >
                      {isAiRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      <span>{isAiRunning ? 'KI analysiert Video…' : 'Mit Gemini KI vorbereiten'}</span>
                    </button>
                  </div>

                  {aiStatus && (
                    <div
                      className={`p-3 rounded-2xl text-xs border ${
                        aiStatus.tone === 'error'
                          ? 'bg-rose-50 border-rose-200 text-rose-800'
                          : 'bg-white/90 border-emerald-200 text-emerald-900'
                      }`}
                    >
                      <p className="font-black">{aiStatus.message}</p>
                      {aiStatus.detail && <p className="text-[11px] mt-0.5 opacity-85">{aiStatus.detail}</p>}
                    </div>
                  )}
                </section>

                {/* METADATEN & KOLLEGIUMS-FREIGABE */}
                <section className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-xs space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                        Titel im Unterricht
                      </label>
                      <input
                        type="text"
                        value={draft.title}
                        onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-bold focus:outline-none focus:border-hbs-blue focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                        Fach
                      </label>
                      <select
                        value={draft.subject || 'Allgemein'}
                        onChange={(e) => setDraft((prev) => ({ ...prev, subject: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold focus:outline-none focus:border-hbs-blue"
                      >
                        {FOKUS_VIDEO_SUBJECTS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block mb-1">
                        Klassenstufe
                      </label>
                      <select
                        value={draft.grade || 'Alle Klassen'}
                        onChange={(e) => setDraft((prev) => ({ ...prev, grade: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold focus:outline-none focus:border-hbs-blue"
                      >
                        {FOKUS_VIDEO_GRADES.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
                    <span className="text-xs font-bold text-slate-700">
                      Im Kollegiums-Pool für alle Lehrkräfte freigeben
                    </span>
                    <input
                      type="checkbox"
                      checked={draft.sharedWithSchool}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, sharedWithSchool: e.target.checked }))
                      }
                      className="w-4 h-4 accent-hbs-teal cursor-pointer"
                    />
                  </label>
                </section>

                {/* ZEITBEREICH (Start & Ende) */}
                <section className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-xs space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-hbs-blue" />
                    Abspielen von / bis
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Startzeit</label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={startTimeText}
                          onChange={(e) => setStartTimeText(e.target.value)}
                          onBlur={handleStartTimeBlur}
                          placeholder="0:00"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold tabular-nums focus:outline-none focus:border-hbs-blue"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const sec = Math.max(0, Math.round(currentPreviewSec));
                            setStartTimeText(formatSeconds(sec));
                            setDraft((prev) => ({ ...prev, startSec: sec }));
                          }}
                          className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 shrink-0 cursor-pointer"
                        >
                          Aktuell
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Endzeit (leer = bis Schluss)</label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={endTimeText}
                          onChange={(e) => setEndTimeText(e.target.value)}
                          onBlur={handleEndTimeBlur}
                          placeholder="Ende"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold tabular-nums focus:outline-none focus:border-hbs-blue"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const sec = Math.max(draft.startSec + 5, Math.round(currentPreviewSec));
                            setEndTimeText(formatSeconds(sec));
                            setDraft((prev) => ({ ...prev, endSec: sec }));
                          }}
                          className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 shrink-0 cursor-pointer"
                        >
                          Aktuell
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                {/* START-, PAUSEN- & ENDFRAGEN */}
                <section className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-xs space-y-4">
                  <div>
                    <label className="text-xs font-black text-slate-800 flex items-center gap-1.5 mb-1.5">
                      <MessageCircleQuestion className="w-3.5 h-3.5 text-hbs-blue" />
                      Vor dem Start zeigen (Einstiegsfrage)
                    </label>
                    <textarea
                      rows={2}
                      value={draft.startQuestion}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, startQuestion: e.target.value }))
                      }
                      placeholder="z. B. Was fällt dir auf / was vermutest du zu diesem Thema?"
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium focus:outline-none focus:border-hbs-blue focus:bg-white"
                    />
                  </div>

                  {/* Zwischenstopps */}
                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                        <Pause className="w-3.5 h-3.5 text-amber-600" />
                        Pausieren &amp; fragen ({draft.pauses.length})
                      </span>
                      <button
                        type="button"
                        onClick={handleAddPause}
                        className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-black flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Pause hinzufügen</span>
                      </button>
                    </div>

                    {draft.pauses.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">
                        Noch keine Zwischenstopps – füge manuell Stopps hinzu oder nutze oben „Mit Gemini KI vorbereiten“.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {draft.pauses.map((p, idx) => (
                          <div
                            key={p.id}
                            className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-black flex items-center justify-center">
                                  {idx + 1}
                                </span>
                                <input
                                  type="text"
                                  value={pauseTimeInputs[p.id] ?? formatSeconds(p.timeSec)}
                                  onChange={(e) => handlePauseTimeChange(p.id, e.target.value)}
                                  onBlur={() => handlePauseTimeCommit(p.id)}
                                  className="w-20 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-black tabular-nums text-center"
                                  aria-label="Pausenzeit"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSetPauseToCurrent(p.id)}
                                  className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[10px] font-bold text-slate-600 cursor-pointer"
                                >
                                  Aktuelle Zeit
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleRemovePause(p.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Pause entfernen"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <textarea
                              rows={2}
                              value={p.question}
                              onChange={(e) => handleUpdatePauseQuestion(p.id, e.target.value)}
                              placeholder="Frage oder Arbeitsauftrag für diesen Stopp…"
                              className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-medium focus:outline-none focus:border-amber-500"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Endbildschirm */}
                  <div className="pt-2 border-t border-slate-100">
                    <label className="text-xs font-black text-slate-800 block mb-1.5">
                      Nach dem Ende zeigen (Abschlussfrage)
                    </label>
                    <textarea
                      rows={2}
                      value={draft.endQuestion}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, endQuestion: e.target.value }))
                      }
                      placeholder="z. B. Tauscht euch zu zweit aus: Was hat euch überrascht?"
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium focus:outline-none focus:border-hbs-blue focus:bg-white"
                    />
                  </div>
                </section>

                {/* WIEDERGABE & CLEAN-SCREEN EINSTELLUNGEN */}
                <section className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-black text-slate-800">Geschwindigkeit</span>
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                      {([0.75, 1, 1.25] as FokusVideoSpeed[]).map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => setDraft((prev) => ({ ...prev, playbackRate: rate }))}
                          className={`px-3 py-1 rounded-lg text-xs font-black cursor-pointer ${
                            draft.playbackRate === rate
                              ? 'bg-white text-hbs-blue shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {rate}×
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <span className="font-bold text-slate-700">3-2-1 Countdown vor Videostart</span>
                      <input
                        type="checkbox"
                        checked={draft.countdownEnabled}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, countdownEnabled: e.target.checked }))
                        }
                        className="w-4 h-4 accent-hbs-blue cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <span className="font-bold text-slate-700">Untertitel automatisch aktivieren (falls vorhanden)</span>
                      <input
                        type="checkbox"
                        checked={draft.captionsEnabled}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, captionsEnabled: e.target.checked }))
                        }
                        className="w-4 h-4 accent-hbs-blue cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <div>
                        <span className="font-bold text-slate-800 block">Clean-Screen-Modus (Ablenkungsfrei)</span>
                        <span className="text-[11px] text-slate-500">
                          Blendet YouTube-Titel, Vorschläge &amp; Logo aus.
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={draft.cleanScreen}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, cleanScreen: e.target.checked }))
                        }
                        className="w-4 h-4 accent-teal-600 cursor-pointer shrink-0"
                      />
                    </label>

                    <label className="flex items-center justify-between gap-3 cursor-pointer pl-3 border-l-2 border-teal-200">
                      <span className="text-[11px] font-semibold text-slate-600">
                        Auf diesem Gerät immer Clean Screen als Standard nutzen
                      </span>
                      <input
                        type="checkbox"
                        checked={alwaysCleanScreen}
                        onChange={(e) => {
                          const next = e.target.checked;
                          setAlwaysCleanScreen(next);
                          setCleanScreenDefault(next);
                          setDraft((prev) => ({ ...prev, cleanScreen: next }));
                        }}
                        className="w-4 h-4 accent-teal-600 cursor-pointer shrink-0"
                      />
                    </label>
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}

        {/* MEINE VIDEOS & KOLLEGIUMS-POOL */}
        {(activeTab === 'mine' || activeTab === 'pool') && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl p-4 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={librarySearch}
                  onChange={(e) => setLibrarySearch(e.target.value)}
                  placeholder="Nach Titel, Code, Kanal oder Lehrkraft suchen…"
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-hbs-blue"
                />
              </div>
              <select
                value={librarySubject}
                onChange={(e) => setLibrarySubject(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
              >
                <option value="Alle">Alle Fächer</option>
                {FOKUS_VIDEO_SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {(() => {
              const items = activeTab === 'mine' ? filteredMyVideos : filteredPoolVideos;
              if (items.length === 0) {
                return (
                  <div className="bg-white rounded-3xl p-10 text-center border border-slate-200/80 space-y-2">
                    <Tv className="w-10 h-10 text-slate-300 mx-auto" />
                    <h3 className="text-base font-black text-slate-800">
                      {activeTab === 'mine'
                        ? 'Noch keine eigenen Fokus-Videos gespeichert'
                        : 'Noch keine Videos im Kollegiums-Pool'}
                    </h3>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Bereite im Studio ein Video vor und klicke auf „Speichern“, um es hier dauerhaft abzurufen.
                    </p>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {items.map((item) => (
                    <div
                      key={item.code}
                      className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
                    >
                      <div className="relative aspect-video bg-slate-900">
                        <img
                          src={`https://i.ytimg.com/vi/${item.youtubeId}/hqdefault.jpg`}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-xl bg-black/75 text-white text-[10px] font-black tracking-widest">
                          {item.code}
                        </span>
                        <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-black/75 text-amber-300 text-[10px] font-black">
                          {item.pauses.length} {item.pauses.length === 1 ? 'Stopp' : 'Stopps'}
                        </span>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap gap-1.5 mb-1.5">
                            {item.subject && (
                              <span className="px-2 py-0.5 rounded-full bg-hbs-blue-soft text-hbs-blue text-[10px] font-bold">
                                {item.subject}
                              </span>
                            )}
                            {item.grade && item.grade !== 'Alle Klassen' && (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                                {item.grade}
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm font-black text-slate-900 line-clamp-2">{item.title}</h4>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {item.channel} · von {item.authorName}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => {
                              applyVideoToEditor(item);
                              setIsPresentOpen(true);
                            }}
                            className="flex-1 px-2.5 py-2 rounded-xl bg-hbs-blue hover:bg-hbs-blue-deep text-white text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-white" /> Starten
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (item.authorId === authorId) {
                                applyVideoToEditor(item);
                              } else {
                                const clonedCode = generateFokusVideoCode();
                                applyVideoToEditor({
                                  ...item,
                                  id: clonedCode,
                                  code: clonedCode,
                                  authorId,
                                  authorName,
                                  sharedWithSchool: false,
                                  createdAt: Date.now(),
                                  updatedAt: Date.now(),
                                });
                              }
                            }}
                            className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-black cursor-pointer"
                          >
                            {item.authorId === authorId ? 'Bearbeiten' : 'Übernehmen'}
                          </button>

                          <button
                            type="button"
                            onClick={() => onSendToBoard(item)}
                            className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                            title="In Digitale Tafel einhängen"
                          >
                            <Presentation className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setDraft(item);
                              setIsShareOpen(true);
                            }}
                            className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer"
                            title="QR-Code & Schüler-Link"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>

                          {item.authorId === authorId && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (window.confirm(`Fokus-Video „${item.title}“ wirklich löschen?`)) {
                                  await deleteFokusVideo(item.code);
                                  showToast('Fokus-Video gelöscht.', 'info');
                                }
                              }}
                              className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                              title="Löschen"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        )}
      </main>

      {/* VOLLBILD-PRÄSENTATIONSMODAL (Beamer / Smartboard) */}
      {isPresentOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 text-white flex flex-col p-3 sm:p-6">
          <div className="max-w-6xl w-full mx-auto flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Clapperboard className="w-5 h-5 text-teal-400 shrink-0" />
              <h2 className="text-sm sm:text-base font-black truncate">{draft.title}</h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsPresentOpen(false);
                  setIsShareOpen(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">Schüler-QR</span>
              </button>

              <button
                type="button"
                onClick={() => setIsPresentOpen(false)}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Schließen</span>
              </button>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center max-w-6xl w-full mx-auto">
            <FokusVideoPlayer
              video={draft}
              mode="stage"
              onSpeedChange={(rate) => setDraft((prev) => ({ ...prev, playbackRate: rate }))}
              onOpenSettings={() => setIsPresentOpen(false)}
              className="w-full"
            />
          </div>
        </div>
      )}

      {/* TEILEN / QR-CODE MODAL */}
      <FokusVideoShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        video={draft}
        isSavedInCloud={savedCodes.has(draft.code)}
        onSaveToCloud={handleSave}
        onOpenTableTent={onOpenTableTentWithCode}
      />
    </div>
  );
};
