import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  FokusVideoItem,
  FokusVideoPause,
  FokusVideoSpeed,
  YouTubeVideoContext,
} from '../types/fokusVideoTypes';

export const FOKUS_VIDEO_COLLECTION = 'hbs_fokus_videos';
const CACHE_KEY = 'hbs_fokus_videos_cache_v1';
const CLEAN_DEFAULT_KEY = 'hbs_fokusvideo_clean_default_v1';
const BOARD_DECK_STORAGE_KEY = 'hbs_board_deck_v1';

export function generateFokusVideoCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

export function isValidFokusVideoCode(code: string): boolean {
  return /^[A-Z0-9]{6}$/.test((code || '').trim().toUpperCase());
}

export function parseYouTubeVideoId(input: string): string | null {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  const match = trimmed.match(
    /^.*(?:youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/|live\/)([A-Za-z0-9_-]{11}).*/
  );
  return match && match[1] ? match[1] : null;
}

export function getCleanScreenDefault(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const val = localStorage.getItem(CLEAN_DEFAULT_KEY);
    if (val === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function setCleanScreenDefault(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CLEAN_DEFAULT_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

function normalizePauses(pauses: unknown): FokusVideoPause[] {
  if (!Array.isArray(pauses)) return [];
  return pauses
    .filter((p) => p && typeof p === 'object')
    .map((p: any, idx: number) => ({
      id: String(p.id || `pause-${idx}-${Date.now()}`).slice(0, 64),
      timeSec: Math.max(0, Math.round(Number(p.timeSec) || 0)),
      question: String(p.question || '').trim().slice(0, 500),
    }))
    .filter((p) => p.question.length > 0 || p.timeSec > 0)
    .sort((a, b) => a.timeSec - b.timeSec)
    .slice(0, 30);
}

function normalizeSpeed(val: unknown): FokusVideoSpeed {
  const num = Number(val);
  if (num === 0.75 || num === 1.25) return num;
  return 1;
}

export function sanitizeFokusVideoItem(raw: any): FokusVideoItem {
  const now = Date.now();
  const code = isValidFokusVideoCode(raw?.code || raw?.id || '')
    ? String(raw.code || raw.id).trim().toUpperCase()
    : generateFokusVideoCode();

  const startSec = Math.max(0, Math.round(Number(raw?.startSec) || 0));
  const rawEnd = raw?.endSec;
  const endSec =
    rawEnd !== null && rawEnd !== undefined && Number.isFinite(Number(rawEnd)) && Number(rawEnd) > startSec
      ? Math.round(Number(rawEnd))
      : null;

  const durationSec =
    raw?.durationSec !== null &&
    raw?.durationSec !== undefined &&
    Number.isFinite(Number(raw.durationSec)) &&
    Number(raw.durationSec) > 0
      ? Math.round(Number(raw.durationSec))
      : undefined;

  return {
    id: code,
    code,
    youtubeId: String(raw?.youtubeId || '').trim().slice(0, 20),
    title: String(raw?.title || 'YouTube-Video').trim().slice(0, 200) || 'YouTube-Video',
    channel: String(raw?.channel || 'YouTube').trim().slice(0, 120) || 'YouTube',
    ...(durationSec ? { durationSec } : {}),
    subject: raw?.subject ? String(raw.subject).trim().slice(0, 60) : 'Allgemein',
    grade: raw?.grade ? String(raw.grade).trim().slice(0, 40) : 'Alle Klassen',
    startSec,
    endSec,
    startQuestion: String(raw?.startQuestion || '').trim().slice(0, 500),
    pauses: normalizePauses(raw?.pauses),
    endQuestion: String(raw?.endQuestion || '').trim().slice(0, 500),
    countdownEnabled: raw?.countdownEnabled !== false,
    captionsEnabled: raw?.captionsEnabled !== false,
    playbackRate: normalizeSpeed(raw?.playbackRate),
    cleanScreen: raw?.cleanScreen !== false,
    sharedWithSchool: Boolean(raw?.sharedWithSchool),
    authorId: String(raw?.authorId || 'teacher-local').trim().slice(0, 128),
    authorName: String(raw?.authorName || 'Lehrkraft').trim().slice(0, 150),
    createdAt: typeof raw?.createdAt === 'number' && raw.createdAt > 0 ? raw.createdAt : now,
    updatedAt: typeof raw?.updatedAt === 'number' && raw.updatedAt > 0 ? raw.updatedAt : now,
  };
}

export function getCachedFokusVideos(): FokusVideoItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => sanitizeFokusVideoItem(item))
      .filter((item) => Boolean(parseYouTubeVideoId(item.youtubeId)))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

function setCachedFokusVideos(items: FokusVideoItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

function upsertInLocalCache(item: FokusVideoItem): FokusVideoItem[] {
  const existing = getCachedFokusVideos().filter((x) => x.code !== item.code);
  const next = [item, ...existing].sort((a, b) => b.updatedAt - a.updatedAt);
  setCachedFokusVideos(next);
  return next;
}

function removeFromLocalCache(code: string): FokusVideoItem[] {
  const next = getCachedFokusVideos().filter((x) => x.code !== code);
  setCachedFokusVideos(next);
  return next;
}

export async function fetchAllFokusVideos(): Promise<FokusVideoItem[]> {
  if (!db) {
    return getCachedFokusVideos();
  }
  try {
    const snap = await getDocs(collection(db, FOKUS_VIDEO_COLLECTION));
    const items = snap.docs
      .map((d) => sanitizeFokusVideoItem({ ...d.data(), id: d.id, code: d.id }))
      .filter((item) => Boolean(parseYouTubeVideoId(item.youtubeId)))
      .sort((a, b) => b.updatedAt - a.updatedAt);
    setCachedFokusVideos(items);
    return items;
  } catch (err) {
    console.warn('[FokusVideo] Firestore-Laden fehlgeschlagen, nutze lokalen Cache:', err);
    return getCachedFokusVideos();
  }
}

export function subscribeToFokusVideos(
  onUpdate: (items: FokusVideoItem[], fromCloud: boolean) => void
): () => void {
  const cached = getCachedFokusVideos();
  if (cached.length > 0) {
    onUpdate(cached, false);
  }

  if (!db) {
    onUpdate(cached, false);
    return () => {};
  }

  try {
    const unsubscribe = onSnapshot(
      collection(db, FOKUS_VIDEO_COLLECTION),
      (snap) => {
        const items = snap.docs
          .map((d) => sanitizeFokusVideoItem({ ...d.data(), id: d.id, code: d.id }))
          .filter((item) => Boolean(parseYouTubeVideoId(item.youtubeId)))
          .sort((a, b) => b.updatedAt - a.updatedAt);
        setCachedFokusVideos(items);
        onUpdate(items, true);
      },
      (err) => {
        console.warn('[FokusVideo] Snapshot-Fehler, bleibe beim Cache:', err);
        onUpdate(getCachedFokusVideos(), false);
      }
    );
    return unsubscribe;
  } catch {
    onUpdate(cached, false);
    return () => {};
  }
}

export async function saveFokusVideo(
  draft: Partial<FokusVideoItem> & { youtubeId: string }
): Promise<{ item: FokusVideoItem; syncedToCloud: boolean; error?: string }> {
  const normalized = sanitizeFokusVideoItem({
    ...draft,
    updatedAt: Date.now(),
  });

  if (!parseYouTubeVideoId(normalized.youtubeId)) {
    throw new Error('Ungültige YouTube-Video-ID.');
  }

  upsertInLocalCache(normalized);

  if (!db) {
    return { item: normalized, syncedToCloud: false, error: 'Offline-Modus (nur lokal gespeichert)' };
  }

  try {
    const docRef = doc(db, FOKUS_VIDEO_COLLECTION, normalized.code);
    await setDoc(docRef, normalized, { merge: false });
    return { item: normalized, syncedToCloud: true };
  } catch (err: any) {
    console.warn('[FokusVideo] Cloud-Speicherung fehlgeschlagen, lokal gesichert:', err);
    return {
      item: normalized,
      syncedToCloud: false,
      error: err?.message || 'Cloud-Speicherung derzeit nicht möglich',
    };
  }
}

export async function deleteFokusVideo(code: string): Promise<void> {
  const upper = (code || '').trim().toUpperCase();
  removeFromLocalCache(upper);
  if (!db || !isValidFokusVideoCode(upper)) return;
  try {
    await deleteDoc(doc(db, FOKUS_VIDEO_COLLECTION, upper));
  } catch (err) {
    console.warn('[FokusVideo] Cloud-Löschung fehlgeschlagen:', err);
  }
}

export async function loadFokusVideoByCode(rawCode: string): Promise<FokusVideoItem | null> {
  const code = (rawCode || '').trim().toUpperCase();
  if (!isValidFokusVideoCode(code)) return null;

  if (db) {
    try {
      const snap = await getDoc(doc(db, FOKUS_VIDEO_COLLECTION, code));
      if (snap.exists()) {
        const item = sanitizeFokusVideoItem({ ...snap.data(), id: snap.id, code: snap.id });
        upsertInLocalCache(item);
        return item;
      }
    } catch (err) {
      console.warn('[FokusVideo] Einzelabruf aus Firestore fehlgeschlagen:', err);
    }
  }

  const cached = getCachedFokusVideos().find((x) => x.code === code);
  return cached || null;
}

export function encodeStatelessFokusVideo(item: FokusVideoItem): string {
  const compact = {
    v: item.youtubeId,
    t: item.title,
    c: item.channel,
    d: item.durationSec,
    s: item.startSec,
    e: item.endSec,
    q: item.startQuestion,
    x: item.endQuestion,
    p: item.pauses.map((p) => [p.timeSec, p.question]),
    cd: item.countdownEnabled ? 1 : 0,
    cc: item.captionsEnabled ? 1 : 0,
    r: item.playbackRate,
    cl: item.cleanScreen ? 1 : 0,
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeStatelessFokusVideo(encoded: string): FokusVideoItem | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json);
    const youtubeId = parseYouTubeVideoId(String(data?.v || ''));
    if (!youtubeId) return null;

    return sanitizeFokusVideoItem({
      code: 'DIRECT',
      youtubeId,
      title: data.t || 'Fokus-Video',
      channel: data.c || 'YouTube',
      durationSec: data.d,
      startSec: data.s || 0,
      endSec: data.e ?? null,
      startQuestion: data.q || '',
      endQuestion: data.x || '',
      pauses: Array.isArray(data.p)
        ? data.p.map((entry: any, idx: number) => ({
            id: `fv-p-${idx}`,
            timeSec: Number(entry?.[0]) || 0,
            question: String(entry?.[1] || ''),
          }))
        : [],
      countdownEnabled: data.cd !== 0,
      captionsEnabled: data.cc !== 0,
      playbackRate: data.r || 1,
      cleanScreen: data.cl !== 0,
      sharedWithSchool: false,
      authorId: 'link',
      authorName: 'Geteiltes Fokus-Video',
    });
  } catch {
    return null;
  }
}

const YT_CONTEXT_CACHE_PREFIX = 'hbs_yt_ctx_v1_';
const YT_CONTEXT_CACHE_TTL_MS = 30 * 60 * 1000;

export async function fetchYouTubeVideoContext(videoId: string): Promise<YouTubeVideoContext> {
  const fallback: YouTubeVideoContext = {
    videoId,
    title: 'YouTube-Video',
    channel: 'YouTube',
    durationSec: null,
    description: '',
    chapters: [],
    transcript: '',
    hasTranscript: false,
    thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  };

  if (typeof window !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(`${YT_CONTEXT_CACHE_PREFIX}${videoId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed?.cachedAt &&
          Date.now() - Number(parsed.cachedAt) < YT_CONTEXT_CACHE_TTL_MS &&
          parsed?.context?.videoId === videoId
        ) {
          return parsed.context as YouTubeVideoContext;
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  try {
    const res = await fetch(`/api/youtube-search?videoId=${encodeURIComponent(videoId)}`);
    if (res.ok) {
      const data = await res.json();
      if (data?.context && data.context.videoId) {
        const ctx = data.context as YouTubeVideoContext;
        if (typeof window !== 'undefined' && (ctx.title !== 'YouTube-Video' || ctx.hasTranscript)) {
          try {
            sessionStorage.setItem(
              `${YT_CONTEXT_CACHE_PREFIX}${videoId}`,
              JSON.stringify({ cachedAt: Date.now(), context: ctx })
            );
          } catch {
            // ignore storage quota errors
          }
        }
        return ctx;
      }
    }
  } catch {
    // fallback to oembed below
  }

  try {
    const oembedRes = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`
    );
    if (oembedRes.ok) {
      const oembed = await oembedRes.json();
      return {
        ...fallback,
        title: String(oembed.title || fallback.title),
        channel: String(oembed.author_name || fallback.channel),
        thumbnail: String(oembed.thumbnail_url || fallback.thumbnail),
      };
    }
  } catch {
    // ignore
  }

  return fallback;
}

/**
 * Hängt ein vorbereitetes Fokus-Video direkt als Widget auf die aktive Digitale Tafel
 * (hbs_board_deck_v1 in localStorage), sodass beim Wechsel zu #tafel das Widget sofort erscheint.
 */
export function sendFokusVideoToBoardStorage(video: FokusVideoItem): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(BOARD_DECK_STORAGE_KEY);
    let screens: any[] = [];
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        screens = parsed;
      }
    }

    if (screens.length === 0) {
      screens = [
        {
          id: 'screen-1',
          title: 'Tafel 1',
          backgroundId: 'chalkboard',
          drawings: [],
          widgets: [],
        },
      ];
    }

    const firstScreen = screens[0];
    const widgets = Array.isArray(firstScreen.widgets) ? [...firstScreen.widgets] : [];
    const maxZ = widgets.reduce((max, w) => Math.max(max, Number(w?.zIndex) || 10), 10);
    const offset = (widgets.length % 5) * 32;

    const newWidget = {
      id: `w-fokus-video-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type: 'fokus-video',
      title: `Fokus-Video: ${video.title}`.slice(0, 48),
      x: 48 + offset,
      y: 78 + offset,
      width: 560,
      height: 430,
      zIndex: maxZ + 1,
      isMinimized: false,
      data: {
        fokusVideo: video,
        code: video.code,
      },
    };

    screens[0] = {
      ...firstScreen,
      widgets: [...widgets, newWidget],
    };

    localStorage.setItem(BOARD_DECK_STORAGE_KEY, JSON.stringify(screens));
  } catch (err) {
    console.warn('[FokusVideo] Konnte Video nicht ins Tafel-Deck schreiben:', err);
  }
}

export function buildFokusVideoStudentUrl(item: FokusVideoItem, preferStateless = false): string {
  const base =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://appportalhbs.vercel.app/';
  if (!preferStateless && isValidFokusVideoCode(item.code)) {
    return `${base}?fokusvideo=${encodeURIComponent(item.code)}`;
  }
  return `${base}?fv=${encodeURIComponent(encodeStatelessFokusVideo(item))}`;
}
