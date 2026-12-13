import { geminiService } from './geminiService';
import {
  FokusVideoPause,
  YouTubeVideoContext,
  formatSeconds,
} from '../types/fokusVideoTypes';

export interface FokusVideoAiRequest {
  context: YouTubeVideoContext;
  subject?: string;
  grade?: string;
  learningGoal?: string;
  desiredPauseCount?: number; // 0 = auto (2..4 je nach Videolänge)
  existingStartSec?: number;
  existingEndSec?: number | null;
  respectExistingRange?: boolean;
}

export interface FokusVideoAiResult {
  suggestedTitle: string;
  startSec: number;
  endSec: number | null;
  startQuestion: string;
  pauses: FokusVideoPause[];
  endQuestion: string;
  didacticSummary: string;
  modelUsed: string;
  usedTranscript: boolean;
}

function extractJsonObject(rawText: string): any {
  const cleaned = geminiService.cleanJsonOutput(rawText);
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Die KI-Antwort enthielt kein gültiges JSON-Format.');
  }
}

function parseAiTime(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
    return Math.round(val);
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (/^\d+$/.test(trimmed)) return parseInt(trimmed, 10);
    const parts = trimmed.split(':').map((p) => p.trim());
    if (parts.length === 2 && parts.every((p) => /^\d+$/.test(p))) {
      return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
    }
    if (parts.length === 3 && parts.every((p) => /^\d+$/.test(p))) {
      return parseInt(parts[0], 10) * 3600 + parseInt(parts[1], 10) * 60 + parseInt(parts[2], 10);
    }
  }
  return null;
}

function sanitizeAiPauses(
  rawPauses: unknown,
  rangeStart: number,
  rangeEnd: number,
  targetCount: number
): FokusVideoPause[] {
  const minBound = rangeStart + 8;
  const maxBound = Math.max(minBound + 5, rangeEnd - 8);
  const span = Math.max(15, maxBound - minBound);

  const parsed: Array<{ timeSec: number; question: string }> = Array.isArray(rawPauses)
    ? rawPauses
        .filter((p) => p && typeof p === 'object')
        .map((p: any) => {
          const t = parseAiTime(p.timeSec ?? p.timestamp ?? p.time);
          const q = String(p.question ?? p.text ?? '').trim();
          return {
            timeSec: t ?? -1,
            question: q,
          };
        })
        .filter((p) => p.question.length > 3)
    : [];

  if (parsed.length === 0) return [];

  // Fallback-Verteilung falls Zeitstempel ungültig oder außerhalb liegen
  const fixed = parsed
    .map((p, idx) => {
      let t = p.timeSec;
      if (t < minBound || t > maxBound) {
        t = Math.round(minBound + ((idx + 1) / (parsed.length + 1)) * span);
      }
      return {
        timeSec: Math.min(maxBound, Math.max(minBound, t)),
        question: p.question.slice(0, 480),
      };
    })
    .sort((a, b) => a.timeSec - b.timeSec);

  // Mindestabstand von 12 Sekunden sicherstellen, sofern genügend Videolänge da ist
  const minGap = span >= fixed.length * 16 ? 12 : 5;
  const deduped: FokusVideoPause[] = [];
  for (let i = 0; i < fixed.length; i++) {
    const prev = deduped[deduped.length - 1];
    let nextSec = fixed[i].timeSec;
    if (prev && nextSec - prev.timeSec < minGap) {
      nextSec = Math.min(maxBound, prev.timeSec + minGap);
    }
    if (prev && nextSec <= prev.timeSec) {
      continue;
    }
    deduped.push({
      id: `ai-pause-${Date.now()}-${i}`,
      timeSec: nextSec,
      question: fixed[i].question,
    });
    if (deduped.length >= Math.max(1, targetCount)) break;
  }

  return deduped;
}

export async function generateFokusVideoPlanWithAi(
  req: FokusVideoAiRequest
): Promise<FokusVideoAiResult> {
  const { context } = req;
  const totalDur = context.durationSec && context.durationSec > 20 ? context.durationSec : 300;

  const startSec =
    req.respectExistingRange && typeof req.existingStartSec === 'number' && req.existingStartSec >= 0
      ? Math.min(req.existingStartSec, Math.max(0, totalDur - 30))
      : 0;

  const endSec =
    req.respectExistingRange &&
    typeof req.existingEndSec === 'number' &&
    req.existingEndSec > startSec + 15
      ? Math.min(req.existingEndSec, totalDur)
      : context.durationSec || null;

  const effectiveEnd = endSec ?? totalDur;
  const clipDuration = Math.max(20, effectiveEnd - startSec);
  const autoCount = clipDuration < 120 ? 2 : clipDuration < 360 ? 3 : 4;
  const pauseCount =
    req.desiredPauseCount && req.desiredPauseCount > 0
      ? Math.min(8, req.desiredPauseCount)
      : autoCount;

  const chapterBlock =
    context.chapters.length > 0
      ? `Kapitelmarken aus der Videobeschreibung:\n${context.chapters
          .map((c) => `- [${formatSeconds(c.timeSec)}] (${c.timeSec}s): ${c.title}`)
          .join('\n')}`
      : 'Keine expliziten Kapitelmarken vorhanden.';

  const transcriptBlock = context.hasTranscript
    ? `Transkript mit Zeitstempeln:\n${context.transcript}`
    : `Videobeschreibung:\n${context.description || '(keine Beschreibung verfügbar)'}`;

  const prompt = `Du bist ein erfahrener Fachlehrer und Mediendidaktiker an der Staatlichen Regelschule Heimbürgeschule Kahla (Klassen 5–10).
Bereite das folgende YouTube-Video für den aktiven Unterrichtseinsatz mit „Fokus-Video“ vor.

VIDEO-METADATEN:
- Titel: "${context.title}"
- Kanal: "${context.channel}"
- Gesamtdauer: ${totalDur} Sekunden (${formatSeconds(totalDur)})
- Gewählter Ausschnitt: ${startSec}s (${formatSeconds(startSec)}) bis ${effectiveEnd}s (${formatSeconds(effectiveEnd)})
- Fach: "${req.subject || 'Allgemein'}"
- Lerngruppe: "${req.grade || 'Regelschule Kl. 5–10'}"
${req.learningGoal ? `- Spezielles Lernziel / Fokus der Lehrkraft: "${req.learningGoal}"` : ''}

${chapterBlock}

${transcriptBlock}

AUFGABE:
Erstelle eine sofort einsetzbare didaktische Video-Struktur auf DEUTSCH:
1. "suggestedTitle": Ein kurzer, schülertauglicher deutscher Titel (max. 90 Zeichen), falls der Originaltitel englisch oder zu lang ist.
2. "startQuestion": Eine aktivierende Einstiegsfrage vor Beginn des Videos (Vorwissen aktivieren / Hypothese bilden, 1–2 Sätze).
3. "pauses": Genau ${pauseCount} gezielte Zwischenstopps mit Zeitstempel ("timeSec" als Ganzzahl in Sekunden) und kurzer, konkreter Denk-/Gesprächsfrage ("question", max. 220 Zeichen).
   - Alle "timeSec"-Werte MÜSSEN strikt zwischen ${startSec + 10} und ${Math.max(startSec + 15, effectiveEnd - 10)} liegen und aufsteigend sortiert sein!
   - Nutze nach Möglichkeit echte Themenwechsel oder Schlüsselerklärungen aus dem Transkript bzw. den Kapiteln.
4. "endQuestion": Eine sichernde Abschluss-/Transferfrage für das Unterrichtsgespräch nach dem Video (1–2 Sätze).
5. "didacticSummary": Kurzer 1-Satz-Hinweis für die Lehrkraft, warum diese Stopps gesetzt wurden.

Antworte AUSSCHLIESSLICH als valides JSON-Objekt mit genau dieser Struktur (ohne Markdown-Backticks):
{
  "suggestedTitle": "...",
  "startQuestion": "...",
  "pauses": [
    { "timeSec": 45, "question": "..." }
  ],
  "endQuestion": "...",
  "didacticSummary": "..."
}`;

  const response = await geminiService.executeWithCascade({
    prompt,
    systemInstruction:
      'Du bist ein deutscher Schul-Didaktik-Experte. Du antwortest immer präzise auf Deutsch und ausschließlich mit einem validen JSON-Objekt.',
    temperature: 0.35,
    responseMimeType: 'application/json',
    taskProfile: 'reasoning',
  });

  const parsed = extractJsonObject(response.text);
  const pauses = sanitizeAiPauses(parsed?.pauses, startSec, effectiveEnd, pauseCount);

  if (pauses.length === 0) {
    throw new Error('Die KI konnte keine gültigen Pausenstopps erzeugen. Bitte erneut versuchen.');
  }

  return {
    suggestedTitle: String(parsed?.suggestedTitle || context.title).trim().slice(0, 120) || context.title,
    startSec,
    endSec,
    startQuestion:
      String(parsed?.startQuestion || '').trim().slice(0, 480) ||
      `Was weißt du bereits über „${context.title}“?`,
    pauses,
    endQuestion:
      String(parsed?.endQuestion || '').trim().slice(0, 480) ||
      'Fasse die wichtigste Erkenntnis aus dem Video in zwei Sätzen zusammen.',
    didacticSummary: String(parsed?.didacticSummary || '').trim().slice(0, 240),
    modelUsed: response.modelUsed,
    usedTranscript: context.hasTranscript,
  };
}
