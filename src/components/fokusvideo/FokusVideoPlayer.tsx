import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  RotateCcw,
  Settings,
  Eye,
  EyeOff,
  MessageCircleQuestion,
  CheckCircle2,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import {
  FokusVideoItem,
  FokusVideoPause,
  FokusVideoSpeed,
  formatSeconds,
} from '../../types/fokusVideoTypes';
import { useYouTubePlayer } from './useYouTubePlayer';

type PlayerPhase = 'start' | 'countdown' | 'playing' | 'paused-question' | 'ended';

interface FokusVideoPlayerProps {
  video: FokusVideoItem;
  mode: 'preview' | 'stage';
  onTimeSample?: (currentSec: number) => void;
  onDurationDetected?: (durationSec: number) => void;
  onSpeedChange?: (speed: FokusVideoSpeed) => void;
  onOpenSettings?: () => void;
  className?: string;
}

export const FokusVideoPlayer: React.FC<FokusVideoPlayerProps> = ({
  video,
  mode,
  onTimeSample,
  onDurationDetected,
  onSpeedChange,
  onOpenSettings,
  className = '',
}) => {
  const [phase, setPhase] = useState<PlayerPhase>(mode === 'preview' ? 'playing' : 'start');
  const [countdownVal, setCountdownVal] = useState<number>(3);
  const [activePause, setActivePause] = useState<FokusVideoPause | null>(null);
  const [localSpeed, setLocalSpeed] = useState<FokusVideoSpeed>(video.playbackRate || 1);
  const [showNativeYouTube, setShowNativeYouTube] = useState<boolean>(false);
  const [controlsVisible, setControlsVisible] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const triggeredPausesRef = useRef<Set<string>>(new Set());
  const hideTimerRef = useRef<number | null>(null);

  const sortedPauses = useMemo(
    () => [...(video.pauses || [])].sort((a, b) => a.timeSec - b.timeSec),
    [video.pauses]
  );

  // Reset phase cleanly when video changes in stage mode
  useEffect(() => {
    setLocalSpeed(video.playbackRate || 1);
    triggeredPausesRef.current = new Set();
    setActivePause(null);
    if (mode === 'stage') {
      setPhase('start');
    } else {
      setPhase('playing');
    }
  }, [video.youtubeId, video.code, mode]);

  useEffect(() => {
    setLocalSpeed(video.playbackRate || 1);
  }, [video.playbackRate]);

  const effectiveStart = Math.max(0, video.startSec || 0);

  const handlePlayerTimeUpdate = (t: number) => {
    onTimeSample?.(t);

    if (mode !== 'stage' || phase !== 'playing') return;

    // 1. Prüfe Endzeitpunkt
    if (video.endSec !== null && video.endSec > effectiveStart && t >= video.endSec) {
      pause();
      setPhase('ended');
      return;
    }

    // 2. Prüfe Pausen-Stopps
    for (const p of sortedPauses) {
      if (p.timeSec < effectiveStart) continue;
      if (video.endSec !== null && p.timeSec >= video.endSec) continue;
      if (triggeredPausesRef.current.has(p.id)) continue;

      if (t >= p.timeSec && t <= p.timeSec + 1.8) {
        triggeredPausesRef.current.add(p.id);
        pause();
        setActivePause(p);
        setPhase('paused-question');
        return;
      }
    }
  };

  const {
    hostRef,
    isReady,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    playerError,
    play,
    pause,
    seekTo,
    setVolume,
    toggleMute,
  } = useYouTubePlayer({
    youtubeId: video.youtubeId,
    startSec: effectiveStart,
    captionsEnabled: video.captionsEnabled,
    playbackRate: localSpeed,
    showNativeControls: showNativeYouTube,
    onTimeUpdate: handlePlayerTimeUpdate,
    onReady: (dur) => {
      if (dur > 0) onDurationDetected?.(Math.round(dur));
    },
    onEnded: () => {
      if (mode === 'stage') {
        setPhase('ended');
      }
    },
  });

  const totalDur = duration || video.durationSec || 0;
  const effectiveEnd =
    video.endSec !== null && video.endSec > effectiveStart
      ? video.endSec
      : totalDur > 0
        ? totalDur
        : Math.max(effectiveStart + 60, currentTime + 10);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Countdown Ablauf
  useEffect(() => {
    if (phase !== 'countdown') return;
    if (countdownVal <= 0) {
      setPhase('playing');
      seekTo(effectiveStart, true);
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdownVal((c) => c - 1);
    }, 750);
    return () => window.clearTimeout(timer);
  }, [phase, countdownVal, effectiveStart, seekTo]);

  // Tastaturkürzel im Stage-Modus
  useEffect(() => {
    if (mode !== 'stage') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (e.code === 'Space') {
        e.preventDefault();
        if (phase === 'start') {
          handleStartPresentation();
        } else if (phase === 'paused-question') {
          handleContinueFromPause();
        } else if (phase === 'playing') {
          isPlaying ? pause() : play();
        }
      } else if (key === 'arrowleft') {
        e.preventDefault();
        handleSeek(Math.max(effectiveStart, currentTime - 10));
      } else if (key === 'arrowright') {
        e.preventDefault();
        handleSeek(Math.min(effectiveEnd, currentTime + 10));
      } else if (key === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (key === 'f') {
        e.preventDefault();
        handleToggleFullscreen();
      } else if (key === 'y') {
        e.preventDefault();
        setShowNativeYouTube((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Auto-hide schwebende Kontrollleiste im Stage-Modus
  const revealControls = () => {
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    if (mode === 'stage' && isPlaying) {
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 2800);
    }
  };

  useEffect(() => {
    if (!isPlaying || mode === 'preview') {
      setControlsVisible(true);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    } else {
      revealControls();
    }
  }, [isPlaying, mode]);

  const handleStartPresentation = () => {
    triggeredPausesRef.current = new Set();
    setActivePause(null);
    if (video.countdownEnabled) {
      setCountdownVal(3);
      setPhase('countdown');
    } else {
      setPhase('playing');
      seekTo(effectiveStart, true);
    }
  };

  const handleContinueFromPause = () => {
    setActivePause(null);
    setPhase('playing');
    play();
  };

  const handleWatchAgain = () => {
    triggeredPausesRef.current = new Set();
    setActivePause(null);
    if (video.countdownEnabled) {
      setCountdownVal(3);
      setPhase('countdown');
    } else {
      setPhase('playing');
      seekTo(effectiveStart, true);
    }
  };

  const handleSeek = (targetSec: number) => {
    // Erlaube Pausen-Stopps hinter dem neuen Zielpunkt wieder
    const nextTriggered = new Set<string>();
    for (const p of sortedPauses) {
      if (p.timeSec < targetSec - 1) {
        nextTriggered.add(p.id);
      }
    }
    triggeredPausesRef.current = nextTriggered;
    seekTo(targetSec);
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await stageContainerRef.current?.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // ignore
    }
  };

  const handleSpeedSelect = (rate: FokusVideoSpeed) => {
    setLocalSpeed(rate);
    onSpeedChange?.(rate);
  };

  const isCleanCropped = video.cleanScreen && !showNativeYouTube;
  const scrubMin = mode === 'stage' ? effectiveStart : 0;
  const scrubMax = mode === 'stage' ? Math.max(scrubMin + 10, effectiveEnd) : Math.max(10, totalDur || 60);
  const clampedTime = Math.min(scrubMax, Math.max(scrubMin, currentTime));
  const progressPct = ((clampedTime - scrubMin) / Math.max(1, scrubMax - scrubMin)) * 100;

  return (
    <div className={`flex flex-col ${className}`}>
      {/* Video Viewport */}
      <div
        ref={stageContainerRef}
        onMouseMove={revealControls}
        onTouchStart={revealControls}
        className="relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-950 shadow-xl border border-slate-800/80 select-none group"
      >
        {/* YouTube IFrame Mount Container (bleibt strikt 100% × 100% im 16:9-Rahmen) */}
        <div className="absolute inset-0 w-full h-full">
          <div ref={hostRef} className="w-full h-full" />
        </div>

        {/* Clean-Screen Cinema-Blenden (verdecken YouTube-Titel, Logo & „Weitere Videos“ ohne Iframe-Überlauf) */}
        {isCleanCropped && phase === 'playing' && (
          <>
            <div className="absolute inset-x-0 top-0 h-14 z-10 bg-slate-950 pointer-events-auto" />
            <div
              className={`absolute inset-x-0 bottom-0 z-10 bg-slate-950 pointer-events-auto transition-all duration-200 ${
                isPlaying ? 'h-12' : 'h-24'
              }`}
            />
          </>
        )}

        {/* Click-Abfang-Schicht im Clean-Screen-Modus (verhindert YouTube-Pause-Empfehlungen & Klicks auf YouTube) */}
        {!showNativeYouTube && phase === 'playing' && (
          <div
            onClick={() => (isPlaying ? pause() : play())}
            className="absolute inset-0 z-10 cursor-pointer"
            title={isPlaying ? 'Klicken zum Pausieren' : 'Klicken zum Abspielen'}
          />
        )}

        {/* Fehler-Hinweis falls YouTube Embedding sperrt */}
        {playerError && (
          <div className="absolute inset-0 z-30 bg-slate-950/95 text-white flex flex-col items-center justify-center p-6 text-center gap-3">
            <p className="text-sm font-bold text-amber-300">{playerError}</p>
            <a
              href={`https://www.youtube.com/watch?v=${video.youtubeId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Direkt auf YouTube ansehen
            </a>
          </div>
        )}

        {/* STARTBILDSCHIRM (Stage-Modus) */}
        {mode === 'stage' && phase === 'start' && (
          <div className="absolute inset-0 z-30 bg-gradient-to-br from-[#091D2E]/95 via-[#0B3C5D]/95 to-[#091D2E]/95 backdrop-blur-md text-white flex flex-col justify-between p-5 sm:p-8 overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-sky-200 truncate">
                  {video.channel}
                </span>
                {video.subject && video.subject !== 'Allgemein' && (
                  <span className="px-2.5 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-[11px] font-bold text-teal-200">
                    {video.subject}
                  </span>
                )}
              </div>
              {onOpenSettings && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Einstellungen</span>
                </button>
              )}
            </div>

            <div className="my-auto py-4 max-w-2xl mx-auto text-center space-y-4">
              {video.startQuestion ? (
                <>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-200 text-xs font-black uppercase tracking-wider">
                    <MessageCircleQuestion className="w-3.5 h-3.5" />
                    Vor dem Anschauen
                  </span>
                  <h2 className="text-xl sm:text-3xl font-black leading-snug text-white">
                    {video.startQuestion}
                  </h2>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-400/20 border border-sky-300/30 text-sky-200 text-xs font-black uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" />
                    Fokus-Video bereit
                  </span>
                  <h2 className="text-lg sm:text-2xl font-black leading-snug text-white">
                    {video.title}
                  </h2>
                </>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleStartPresentation}
                  className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#00A896] to-[#0B7BA7] hover:brightness-110 active:scale-95 text-white font-black text-base shadow-xl shadow-teal-950/40 inline-flex items-center gap-2.5 transition-all cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-white" />
                  <span>Video starten</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300/90 border-t border-white/10 pt-3">
              <span>
                {sortedPauses.length > 0
                  ? `${sortedPauses.length} geplante ${sortedPauses.length === 1 ? 'Denkpause' : 'Denkpausen'}`
                  : 'Keine Zwischenstopps'}{' '}
                · Ausschnitt {formatSeconds(effectiveStart)} –{' '}
                {video.endSec ? formatSeconds(video.endSec) : totalDur ? formatSeconds(totalDur) : 'Ende'}
              </span>
              <span className="hidden sm:inline text-slate-400">
                Leertaste Pause · ← → 10s · F Vollbild · M Stumm · Y YouTube-Leiste
              </span>
            </div>
          </div>
        )}

        {/* 3-2-1 COUNTDOWN VORHANG */}
        {mode === 'stage' && phase === 'countdown' && (
          <div className="absolute inset-0 z-30 bg-[#091D2E] text-white flex flex-col items-center justify-center gap-3 animate-fadeIn">
            <span className="text-xs font-bold uppercase tracking-widest text-teal-300">
              Gleich geht’s los …
            </span>
            <div className="w-24 h-24 rounded-full bg-white/10 border-4 border-teal-400 flex items-center justify-center text-5xl font-black tabular-nums shadow-2xl">
              {Math.max(1, countdownVal)}
            </div>
          </div>
        )}

        {/* PAUSEN-FRAGE OVERLAY */}
        {mode === 'stage' && phase === 'paused-question' && activePause && (
          <div className="absolute inset-0 z-30 bg-[#091D2E]/95 backdrop-blur-md text-white flex flex-col items-center justify-center p-6 sm:p-10 text-center animate-fadeIn">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-black uppercase tracking-wider mb-4">
              <Pause className="w-3.5 h-3.5" />
              Kurz innehalten &amp; nachdenken · {formatSeconds(activePause.timeSec)}
            </span>
            <h3 className="text-xl sm:text-3xl font-black leading-snug max-w-2xl mb-6">
              {activePause.question}
            </h3>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleContinueFromPause}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#00A896] to-[#0B7BA7] hover:brightness-110 active:scale-95 text-white font-black text-sm sm:text-base shadow-lg inline-flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Weiter abspielen</span>
              </button>
            </div>
          </div>
        )}

        {/* ENDBILDSCHIRM */}
        {mode === 'stage' && phase === 'ended' && (
          <div className="absolute inset-0 z-30 bg-gradient-to-br from-[#091D2E]/95 via-[#0F2940]/95 to-[#062E2B]/95 backdrop-blur-md text-white flex flex-col items-center justify-center p-6 sm:p-10 text-center animate-fadeIn">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-xs font-black uppercase tracking-wider mb-4">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Ende des Ausschnitts
            </span>
            {video.endQuestion ? (
              <h3 className="text-xl sm:text-3xl font-black leading-snug max-w-2xl mb-4">
                {video.endQuestion}
              </h3>
            ) : (
              <h3 className="text-xl sm:text-2xl font-black mb-4">Gut gemacht!</h3>
            )}
            <p className="text-xs text-slate-300 mb-6 max-w-lg truncate">{video.title}</p>
            <button
              type="button"
              onClick={handleWatchAgain}
              className="px-6 py-3 rounded-2xl bg-white text-slate-900 hover:bg-slate-100 active:scale-95 font-black text-sm inline-flex items-center gap-2 shadow-lg cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Nochmal ansehen</span>
            </button>
          </div>
        )}

        {/* SCHWEBENDE KONTROLLLEISTE (Stage-Modus beim Abspielen) */}
        {mode === 'stage' && phase === 'playing' && (
          <div
            className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/65 to-transparent px-3 sm:px-4 pt-8 pb-3 text-white transition-opacity duration-200 ${
              controlsVisible || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {/* Zeitleiste mit Pausen-Markern */}
            <div className="relative flex items-center mb-2">
              <input
                type="range"
                min={scrubMin}
                max={scrubMax}
                step={0.5}
                value={clampedTime}
                onChange={(e) => handleSeek(Number(e.target.value))}
                className="w-full h-1.5 accent-teal-400 cursor-pointer"
                aria-label="Videoposition"
              />
              {sortedPauses.map((p) => {
                if (p.timeSec < scrubMin || p.timeSec > scrubMax) return null;
                const leftPct = ((p.timeSec - scrubMin) / Math.max(1, scrubMax - scrubMin)) * 100;
                return (
                  <span
                    key={p.id}
                    title={`Stopp bei ${formatSeconds(p.timeSec)}: ${p.question}`}
                    style={{ left: `${leftPct}%` }}
                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-amber-400 border border-slate-900 shadow"
                  />
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => (isPlaying ? pause() : play())}
                  className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 transition-colors cursor-pointer"
                  title={isPlaying ? 'Pausieren (Leertaste)' : 'Abspielen (Leertaste)'}
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
                  title="Stumm schalten (M)"
                >
                  {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                <input
                  type="range"
                  min={0}
                  max={100}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="hidden sm:block w-16 h-1 accent-white cursor-pointer"
                  aria-label="Lautstärke"
                />

                <span className="tabular-nums font-bold text-[11px] text-slate-200">
                  {formatSeconds(clampedTime)} / {formatSeconds(scrubMax)}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="hidden sm:flex items-center bg-white/10 rounded-lg p-0.5">
                  {([0.75, 1, 1.25] as FokusVideoSpeed[]).map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => handleSpeedSelect(rate)}
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                        localSpeed === rate ? 'bg-teal-500 text-white' : 'text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {rate}×
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowNativeYouTube((prev) => !prev)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                    showNativeYouTube ? 'bg-amber-500 text-slate-950' : 'bg-white/15 hover:bg-white/25 text-white'
                  }`}
                  title="YouTube-eigene Buttons ein-/ausblenden (Taste Y)"
                >
                  {showNativeYouTube ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span className="hidden sm:inline">YouTube [Y]</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
                  title="Vollbild (F)"
                >
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* UNTERE STEUERLEISTE IM PREVIEW-/SETUP-MODUS */}
      {mode === 'preview' && (
        <div className="mt-2.5 p-3 rounded-2xl bg-slate-900 text-white space-y-2 border border-slate-800 shadow-sm">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => (isPlaying ? pause() : play())}
              disabled={!isReady}
              className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-white" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>

            <span className="tabular-nums text-xs font-bold text-slate-300 shrink-0">
              {formatSeconds(currentTime)}
            </span>

            <div className="relative flex-1 flex items-center">
              <input
                type="range"
                min={0}
                max={Math.max(10, totalDur || 120)}
                step={1}
                value={Math.min(currentTime, Math.max(10, totalDur || 120))}
                onChange={(e) => handleSeek(Number(e.target.value))}
                className="w-full h-1.5 accent-teal-400 cursor-pointer"
                aria-label="Im Video spulen"
              />
            </div>

            <span className="tabular-nums text-xs font-bold text-slate-400 shrink-0">
              {totalDur > 0 ? formatSeconds(totalDur) : '--:--'}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span className="truncate">
              Vorschau im {video.cleanScreen ? 'Clean-Screen' : 'Standard'}-Modus ({Math.round(progressPct)}%)
            </span>
            <button
              type="button"
              onClick={() => setShowNativeYouTube((prev) => !prev)}
              className="text-sky-300 hover:text-sky-200 font-bold cursor-pointer"
            >
              {showNativeYouTube ? 'Clean-Screen-Vorschau aktivieren' : 'YouTube-Buttons kurz einblenden'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
