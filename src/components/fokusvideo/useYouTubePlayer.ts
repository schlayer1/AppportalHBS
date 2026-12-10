import { useEffect, useRef, useState, useCallback } from 'react';
import { FokusVideoSpeed } from '../../types/fokusVideoTypes';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
    __hbsYtApiPromise?: Promise<any>;
  }
}

export function loadYouTubeIframeApi(): Promise<any> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser-Umgebung erforderlich'));
  }
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (window.__hbsYtApiPromise) {
    return window.__hbsYtApiPromise;
  }

  window.__hbsYtApiPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');
    const prevCallback = window.onYouTubeIframeAPIReady;

    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevCallback === 'function') {
        try {
          prevCallback();
        } catch {
          // ignore
        }
      }
      if (window.YT && window.YT.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube Player API konnte nicht initialisiert werden.'));
      }
    };

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        window.__hbsYtApiPromise = undefined;
        reject(new Error('YouTube IFrame API Script konnte nicht geladen werden.'));
      };
      document.head.appendChild(script);
    }

    // Fallback polling falls onYouTubeIframeAPIReady bereits vorher gefeuert hat
    const poll = window.setInterval(() => {
      if (window.YT && window.YT.Player) {
        window.clearInterval(poll);
        resolve(window.YT);
      }
    }, 150);

    window.setTimeout(() => {
      window.clearInterval(poll);
    }, 15000);
  });

  return window.__hbsYtApiPromise;
}

interface UseYouTubePlayerOptions {
  youtubeId: string;
  startSec?: number;
  captionsEnabled?: boolean;
  playbackRate?: FokusVideoSpeed;
  showNativeControls?: boolean;
  onTimeUpdate?: (sec: number) => void;
  onEnded?: () => void;
  onReady?: (durationSec: number) => void;
  onPlayStateChange?: (isPlaying: boolean) => void;
}

export function useYouTubePlayer({
  youtubeId,
  startSec = 0,
  captionsEnabled = true,
  playbackRate = 1,
  showNativeControls = false,
  onTimeUpdate,
  onEnded,
  onReady,
  onPlayStateChange,
}: UseYouTubePlayerOptions) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(startSec);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(100);
  const [isMuted, setIsMuted] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);

  const callbacksRef = useRef({ onTimeUpdate, onEnded, onReady, onPlayStateChange });
  callbacksRef.current = { onTimeUpdate, onEnded, onReady, onPlayStateChange };

  const startSecRef = useRef(startSec);
  startSecRef.current = startSec;

  const rateRef = useRef(playbackRate);
  rateRef.current = playbackRate;

  useEffect(() => {
    let active = true;
    setIsReady(false);
    setIsPlaying(false);
    setPlayerError(null);

    if (!youtubeId || !hostRef.current) return;

    // Erzeuge frischen inneren Mount-Knoten, den YouTube durch <iframe> ersetzen darf
    const container = hostRef.current;
    container.innerHTML = '';
    const mountEl = document.createElement('div');
    mountEl.style.width = '100%';
    mountEl.style.height = '100%';
    container.appendChild(mountEl);

    loadYouTubeIframeApi()
      .then((YT) => {
        if (!active || !mountEl.isConnected) return;
        const player = new YT.Player(mountEl, {
          host: 'https://www.youtube-nocookie.com',
          videoId: youtubeId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 0,
            controls: showNativeControls ? 1 : 0,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            iv_load_policy: 3,
            disablekb: showNativeControls ? 0 : 1,
            fs: 1,
            cc_load_policy: captionsEnabled ? 1 : 0,
            cc_lang_pref: 'de',
            start: Math.max(0, Math.floor(startSecRef.current)),
            origin: window.location.origin,
          },
          events: {
            onReady: (ev: any) => {
              if (!active) return;
              const p = ev.target;
              playerRef.current = p;
              try {
                p.setPlaybackRate(rateRef.current);
                const dur = Number(p.getDuration?.() || 0);
                if (dur > 0) setDuration(dur);
                setVolumeState(Number(p.getVolume?.() ?? 100));
                setIsMuted(Boolean(p.isMuted?.()));
                setIsReady(true);
                callbacksRef.current.onReady?.(dur);
              } catch {
                setIsReady(true);
              }
            },
            onStateChange: (ev: any) => {
              if (!active) return;
              const state = ev.data;
              const playing = state === YT.PlayerState.PLAYING;
              setIsPlaying(playing);
              callbacksRef.current.onPlayStateChange?.(playing);

              if (playing) {
                try {
                  ev.target.setPlaybackRate(rateRef.current);
                  const dur = Number(ev.target.getDuration?.() || 0);
                  if (dur > 0) setDuration(dur);
                } catch {
                  // ignore
                }
              }

              if (state === YT.PlayerState.ENDED) {
                setIsPlaying(false);
                callbacksRef.current.onEnded?.();
              }
            },
            onError: () => {
              if (!active) return;
              setPlayerError('Dieses YouTube-Video lässt sich leider nicht eingebettet abspielen.');
            },
          },
        });
        playerRef.current = player;
      })
      .catch((err) => {
        if (!active) return;
        setPlayerError(err?.message || 'YouTube-Player konnte nicht geladen werden.');
      });

    return () => {
      active = false;
      try {
        playerRef.current?.destroy?.();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, [youtubeId, captionsEnabled, showNativeControls]);

  // Synchronisiere Geschwindigkeit live
  useEffect(() => {
    try {
      playerRef.current?.setPlaybackRate?.(playbackRate);
    } catch {
      // ignore
    }
  }, [playbackRate]);

  // Präzises Zeit-Polling während Wiedergabe
  useEffect(() => {
    if (!isReady) return;
    const interval = window.setInterval(() => {
      const p = playerRef.current;
      if (!p || typeof p.getCurrentTime !== 'function') return;
      try {
        const t = Number(p.getCurrentTime() || 0);
        if (Number.isFinite(t)) {
          setCurrentTime(t);
          callbacksRef.current.onTimeUpdate?.(t);
        }
        const dur = Number(p.getDuration?.() || 0);
        if (dur > 0) setDuration(dur);
      } catch {
        // ignore
      }
    }, isPlaying ? 200 : 600);

    return () => window.clearInterval(interval);
  }, [isReady, isPlaying]);

  const play = useCallback(() => {
    try {
      playerRef.current?.playVideo?.();
    } catch {
      // ignore
    }
  }, []);

  const pause = useCallback(() => {
    try {
      playerRef.current?.pauseVideo?.();
    } catch {
      // ignore
    }
  }, []);

  const seekTo = useCallback((sec: number, autoPlay?: boolean) => {
    const target = Math.max(0, sec);
    setCurrentTime(target);
    try {
      playerRef.current?.seekTo?.(target, true);
      if (autoPlay === true) {
        playerRef.current?.playVideo?.();
      } else if (autoPlay === false) {
        playerRef.current?.pauseVideo?.();
      }
    } catch {
      // ignore
    }
  }, []);

  const setVolume = useCallback((nextVol: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVol)));
    setVolumeState(clamped);
    try {
      if (clamped > 0 && playerRef.current?.isMuted?.()) {
        playerRef.current?.unMute?.();
        setIsMuted(false);
      }
      playerRef.current?.setVolume?.(clamped);
    } catch {
      // ignore
    }
  }, []);

  const toggleMute = useCallback(() => {
    try {
      const p = playerRef.current;
      if (!p) return;
      if (p.isMuted?.()) {
        p.unMute?.();
        setIsMuted(false);
      } else {
        p.mute?.();
        setIsMuted(true);
      }
    } catch {
      // ignore
    }
  }, []);

  return {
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
  };
}
