import React, { useEffect, useState } from 'react';
import { ArrowLeft, Clapperboard, KeyRound, Loader2, Search } from 'lucide-react';
import { FokusVideoItem } from '../../types/fokusVideoTypes';
import {
  decodeStatelessFokusVideo,
  isValidFokusVideoCode,
  loadFokusVideoByCode,
} from '../../services/fokusVideoService';
import { FokusVideoPlayer } from './FokusVideoPlayer';

interface FokusVideoStudentPlayerProps {
  onClose?: () => void;
}

function getInitialQueryParam(name: string): string {
  if (typeof window === 'undefined') return '';
  const searchParams = new URLSearchParams(window.location.search);
  const fromSearch = searchParams.get(name);
  if (fromSearch) return fromSearch;

  const hash = window.location.hash || '';
  const qIdx = hash.indexOf('?');
  if (qIdx !== -1) {
    const hashParams = new URLSearchParams(hash.slice(qIdx));
    const fromHashQuery = hashParams.get(name);
    if (fromHashQuery) return fromHashQuery;
  }
  const match = hash.match(new RegExp(`${name}=([^&]+)`));
  return match ? decodeURIComponent(match[1]) : '';
}

export const FokusVideoStudentPlayer: React.FC<FokusVideoStudentPlayerProps> = ({ onClose }) => {
  const [video, setVideo] = useState<FokusVideoItem | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState<string>('');

  const loadByCode = async (rawCode: string) => {
    const normalized = rawCode.trim().toUpperCase();
    if (!isValidFokusVideoCode(normalized)) {
      setError('Bitte gib einen gültigen 6-stelligen Video-Code ein (z. B. FV4K9M).');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const loaded = await loadFokusVideoByCode(normalized);
    if (loaded) {
      setVideo(loaded);
    } else {
      setError(`Für den Code „${normalized}“ wurde kein Fokus-Video gefunden.`);
    }
    setLoading(false);
  };

  useEffect(() => {
    const fvToken = getInitialQueryParam('fv');
    if (fvToken) {
      const decoded = decodeStatelessFokusVideo(fvToken);
      if (decoded) {
        setVideo(decoded);
        setLoading(false);
        return;
      }
    }

    const codeParam = getInitialQueryParam('fokusvideo');
    if (codeParam && codeParam.toLowerCase() !== 'eingabe' && codeParam.toLowerCase() !== 'active') {
      setCodeInput(codeParam.toUpperCase());
      loadByCode(codeParam);
      return;
    }

    setLoading(false);
  }, []);

  const handleCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadByCode(codeInput);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#091D2E] via-[#0B2B45] to-[#062235] text-white flex flex-col">
      {/* Kompakter HBS Header */}
      <header className="px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/20 backdrop-blur-md flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shrink-0">
            <img src="/Siegel_bunt.png" alt="HBS Siegel" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-teal-300 flex items-center gap-1">
                <Clapperboard className="w-3.5 h-3.5" />
                Fokus-Video
              </span>
              {video && video.code !== 'DIRECT' && (
                <span className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-black tracking-widest text-amber-300">
                  {video.code}
                </span>
              )}
            </div>
            <h1 className="text-sm sm:text-base font-black text-white truncate">
              {video ? video.title : 'Schüler-Ansicht • Heimbürgeschule Kahla'}
            </h1>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Zum Portal</span>
          </button>
        )}
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        {loading ? (
          <div className="flex flex-col items-center gap-3 text-slate-300">
            <Loader2 className="w-8 h-8 animate-spin text-teal-400" />
            <p className="text-sm font-bold">Fokus-Video wird geladen …</p>
          </div>
        ) : video ? (
          <div className="w-full max-w-5xl space-y-3">
            <FokusVideoPlayer video={video} mode="stage" />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 px-1">
              <span>
                {video.channel}
                {video.subject && video.subject !== 'Allgemein' ? ` · ${video.subject}` : ''}
                {video.grade && video.grade !== 'Alle Klassen' ? ` · ${video.grade}` : ''}
              </span>
              {video.authorName && (
                <span className="text-slate-400">Vorbereitet von {video.authorName}</span>
              )}
            </div>
          </div>
        ) : (
          <div className="w-full max-w-md bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-6 sm:p-7 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-teal-500/20 border border-teal-400/30 text-teal-300 flex items-center justify-center mx-auto">
              <KeyRound className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">Video-Code eingeben</h2>
              <p className="text-xs text-slate-300 mt-1">
                Gib den 6-stelligen Fokus-Video-Code von der Tafel ein, um das Lernvideo zu starten.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400/30 text-xs font-bold text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleCodeSubmit} className="space-y-3">
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                maxLength={6}
                placeholder="z. B. FV4K9M"
                className="w-full px-4 py-3 rounded-2xl bg-black/30 border border-white/20 text-center text-xl font-black tracking-[0.25em] text-white placeholder-slate-400 focus:outline-none focus:border-teal-400"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#00A896] to-[#0B7BA7] hover:brightness-110 text-white font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Video öffnen</span>
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};
