export type FokusVideoSpeed = 0.75 | 1 | 1.25;

export interface FokusVideoPause {
  id: string;
  timeSec: number;
  question: string;
}

export interface FokusVideoItem {
  id: string;
  code: string; // 6-stelliger Share-Code ^[A-Z0-9]{6}$, dient auch als Firestore-Doc-ID
  youtubeId: string; // 11-stellige YouTube-Video-ID
  title: string;
  channel: string;
  durationSec?: number;
  subject?: string;
  grade?: string;
  startSec: number;
  endSec: number | null;
  startQuestion: string;
  pauses: FokusVideoPause[];
  endQuestion: string;
  countdownEnabled: boolean;
  captionsEnabled: boolean;
  playbackRate: FokusVideoSpeed;
  cleanScreen: boolean;
  sharedWithSchool: boolean;
  authorId: string;
  authorName: string;
  createdAt: number;
  updatedAt: number;
}

export interface YouTubeChapter {
  timeSec: number;
  title: string;
}

export interface YouTubeVideoContext {
  videoId: string;
  title: string;
  channel: string;
  durationSec: number | null;
  description: string;
  chapters: YouTubeChapter[];
  transcript: string;
  hasTranscript: boolean;
  thumbnail: string;
}

export const FOKUS_VIDEO_SUBJECTS = [
  'Allgemein',
  'Mathematik',
  'Deutsch',
  'Englisch',
  'Physik',
  'Chemie',
  'Biologie',
  'Geschichte',
  'Geografie',
  'Ethik / Religion',
  'Wirtschaft / Recht',
  'Informatik',
  'Kunst',
  'Musik',
  'Sport',
] as const;

export const FOKUS_VIDEO_GRADES = [
  'Alle Klassen',
  'Klasse 5',
  'Klasse 6',
  'Klasse 7',
  'Klasse 8',
  'Klasse 9',
  'Klasse 10',
  'Klassen 5–7',
  'Klassen 8–10',
] as const;

export function formatSeconds(totalSec: number | null | undefined): string {
  if (totalSec === null || totalSec === undefined || !Number.isFinite(totalSec) || totalSec < 0) {
    return '0:00';
  }
  const rounded = Math.floor(totalSec);
  const hours = Math.floor(rounded / 3600);
  const mins = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function parseTimeInput(value: string): number | null {
  const trimmed = (value || '').trim();
  if (!trimmed) return null;

  if (/^\d+$/.test(trimmed)) {
    const sec = parseInt(trimmed, 10);
    return Number.isFinite(sec) && sec >= 0 ? sec : null;
  }

  const parts = trimmed.split(':').map((p) => p.trim());
  if (parts.length === 2 && parts.every((p) => /^\d+$/.test(p))) {
    const mins = parseInt(parts[0], 10);
    const secs = parseInt(parts[1], 10);
    if (secs < 60) {
      return mins * 60 + secs;
    }
  }
  if (parts.length === 3 && parts.every((p) => /^\d+$/.test(p))) {
    const hrs = parseInt(parts[0], 10);
    const mins = parseInt(parts[1], 10);
    const secs = parseInt(parts[2], 10);
    if (mins < 60 && secs < 60) {
      return hrs * 3600 + mins * 60 + secs;
    }
  }
  return null;
}
