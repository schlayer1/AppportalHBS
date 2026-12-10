interface VideoResult {
  id: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
}

interface YouTubeChapter {
  timeSec: number;
  title: string;
}

interface YouTubeVideoContext {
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

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function extractBalancedJson(source: string, marker: string): any | null {
  const idx = source.indexOf(marker);
  if (idx === -1) return null;
  const start = source.indexOf('{', idx);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(source.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function parseChaptersFromDescription(description: string): YouTubeChapter[] {
  const chapters: YouTubeChapter[] = [];
  const lines = (description || '').split('\n');
  for (const line of lines) {
    const match = line.trim().match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\s+[-–—|]?\s*(.{2,100})$/);
    if (match) {
      const hrs = match[1] ? parseInt(match[1], 10) : 0;
      const mins = parseInt(match[2], 10);
      const secs = parseInt(match[3], 10);
      if (mins < 60 && secs < 60) {
        chapters.push({
          timeSec: hrs * 3600 + mins * 60 + secs,
          title: match[4].trim(),
        });
      }
    }
  }
  return chapters.slice(0, 40);
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatTranscriptLines(entries: Array<{ startSec: number; text: string }>): string {
  const chunks: string[] = [];
  let bucketStart = -1;
  let bucketTexts: string[] = [];

  for (const entry of entries) {
    const line = (entry.text || '').trim();
    if (!line) continue;
    if (bucketStart === -1) bucketStart = entry.startSec;
    bucketTexts.push(line);
    if (entry.startSec - bucketStart >= 20 || bucketTexts.join(' ').length >= 220) {
      chunks.push(`[${formatClock(bucketStart)}] ${bucketTexts.join(' ')}`);
      bucketStart = -1;
      bucketTexts = [];
    }
  }
  if (bucketTexts.length > 0 && bucketStart >= 0) {
    chunks.push(`[${formatClock(bucketStart)}] ${bucketTexts.join(' ')}`);
  }
  return chunks.join('\n').slice(0, 11000);
}

async function fetchTrackTranscript(baseUrl: string): Promise<string> {
  try {
    const cleanUrl = baseUrl.replace(/&fmt=[^&]+/g, '');
    const res = await fetch(`${cleanUrl}&fmt=json3`);
    if (!res.ok) return '';
    const raw = await res.text();
    if (!raw.trim()) return '';

    if (raw.trim().startsWith('{')) {
      const capData: any = JSON.parse(raw);
      const events: any[] = Array.isArray(capData?.events) ? capData.events : [];
      const entries = events
        .filter((ev) => Array.isArray(ev?.segs))
        .map((ev) => ({
          startSec: Math.floor((Number(ev.tStartMs) || 0) / 1000),
          text: decodeXmlEntities(ev.segs.map((s: any) => String(s?.utf8 || '')).join('')),
        }))
        .filter((e) => e.text.length > 0);
      return formatTranscriptLines(entries);
    }

    // XML timedtext fallback (<p t="4220" ...> or <text start="4.22" ...>)
    const entries: Array<{ startSec: number; text: string }> = [];
    const pMatches = raw.matchAll(/<p\b[^>]*\bt="(\d+)"[^>]*>([\s\S]*?)<\/p>/g);
    for (const m of pMatches) {
      const startSec = Math.floor((parseInt(m[1], 10) || 0) / 1000);
      const text = decodeXmlEntities(m[2]);
      if (text) entries.push({ startSec, text });
    }
    if (entries.length === 0) {
      const tMatches = raw.matchAll(/<text\b[^>]*\bstart="([\d.]+)"[^>]*>([\s\S]*?)<\/text>/g);
      for (const m of tMatches) {
        const startSec = Math.floor(parseFloat(m[1]) || 0);
        const text = decodeXmlEntities(m[2]);
        if (text) entries.push({ startSec, text });
      }
    }
    return formatTranscriptLines(entries);
  } catch {
    return '';
  }
}

const videoContextCache = new Map<string, { expiresAt: number; context: YouTubeVideoContext }>();

async function fetchVideoContext(videoId: string): Promise<YouTubeVideoContext> {
  const cached = videoContextCache.get(videoId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.context;
  }

  const context: YouTubeVideoContext = {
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

  let tracks: any[] = [];

  try {
    const watchRes = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&hl=de`, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
      },
    });

    if (watchRes.ok) {
      const html = await watchRes.text();
      const playerResponse =
        extractBalancedJson(html, 'var ytInitialPlayerResponse =') ||
        extractBalancedJson(html, 'ytInitialPlayerResponse =');

      const details = playerResponse?.videoDetails;
      if (details) {
        if (details.title) context.title = String(details.title);
        if (details.author) context.channel = String(details.author);
        if (details.lengthSeconds) {
          const len = parseInt(String(details.lengthSeconds), 10);
          if (Number.isFinite(len) && len > 0) context.durationSec = len;
        }
        if (details.shortDescription) {
          const fullDesc = String(details.shortDescription);
          context.description = fullDesc.slice(0, 2800);
          context.chapters = parseChaptersFromDescription(fullDesc);
        }
      }

      tracks = playerResponse?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
    }
  } catch (err) {
    console.warn('YouTube context watch fetch warning:', err);
  }

  const pickPreferredTrack = (trackList: any[]) =>
    trackList.find((t) => String(t.languageCode || '').startsWith('de') && t.kind !== 'asr') ||
    trackList.find((t) => String(t.languageCode || '').startsWith('de')) ||
    trackList.find((t) => String(t.languageCode || '').startsWith('en') && t.kind !== 'asr') ||
    trackList.find((t) => String(t.languageCode || '').startsWith('en')) ||
    trackList[0];

  if (tracks.length > 0) {
    const preferredTrack = pickPreferredTrack(tracks);
    if (preferredTrack?.baseUrl) {
      const transcript = await fetchTrackTranscript(String(preferredTrack.baseUrl));
      if (transcript) {
        context.transcript = transcript;
        context.hasTranscript = true;
      }
    }
  }

  // Fallback über Innertube ANDROID Player API, wenn Watch-HTML keine Tracks liefert
  // ODER wenn die Watch-HTML-Timedtext-URLs einen leeren Body zurückgeben (exp=xpe).
  if (!context.hasTranscript) {
    try {
      const innertubeRes = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'com.google.android.youtube/20.10.38 (Linux; U; Android 14)',
        },
        body: JSON.stringify({
          context: {
            client: {
              clientName: 'ANDROID',
              clientVersion: '20.10.38',
              hl: 'de',
              gl: 'DE',
            },
          },
          videoId,
        }),
      });
      if (innertubeRes.ok) {
        const iData: any = await innertubeRes.json().catch(() => null);
        const iDetails = iData?.videoDetails;
        if (iDetails) {
          if (context.title === 'YouTube-Video' && iDetails.title) context.title = String(iDetails.title);
          if (context.channel === 'YouTube' && iDetails.author) context.channel = String(iDetails.author);
          if (!context.durationSec && iDetails.lengthSeconds) {
            const len = parseInt(String(iDetails.lengthSeconds), 10);
            if (Number.isFinite(len) && len > 0) context.durationSec = len;
          }
          if (!context.description && iDetails.shortDescription) {
            const fullDesc = String(iDetails.shortDescription);
            context.description = fullDesc.slice(0, 2800);
            context.chapters = parseChaptersFromDescription(fullDesc);
          }
        }
        const androidTracks: any[] =
          iData?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
        if (androidTracks.length > 0) {
          const preferredAndroid = pickPreferredTrack(androidTracks);
          if (preferredAndroid?.baseUrl) {
            const transcript = await fetchTrackTranscript(String(preferredAndroid.baseUrl));
            if (transcript) {
              context.transcript = transcript;
              context.hasTranscript = true;
            }
          }
        }
      }
    } catch {
      // ignore
    }
  }

  if (context.title === 'YouTube-Video') {
    try {
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`
      );
      if (oembedRes.ok) {
        const oembed: any = await oembedRes.json();
        if (oembed?.title) context.title = String(oembed.title);
        if (oembed?.author_name) context.channel = String(oembed.author_name);
        if (oembed?.thumbnail_url) context.thumbnail = String(oembed.thumbnail_url);
      }
    } catch {
      // ignore
    }
  }

  if (context.title !== 'YouTube-Video' || context.hasTranscript) {
    videoContextCache.set(videoId, {
      expiresAt: Date.now() + 15 * 60 * 1000,
      context,
    });
  }

  return context;
}

export default async function handler(req: any, res: any) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const videoIdParam = ((req.query?.videoId as string) || '').trim();
  if (videoIdParam) {
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoIdParam)) {
      return res.status(400).json({ error: 'Ungültige YouTube videoId.' });
    }
    const context = await fetchVideoContext(videoIdParam);
    return res.status(200).json({ context });
  }

  const query = (req.query?.q as string) || '';
  if (!query.trim()) {
    return res.status(200).json({ results: [] });
  }

  try {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query.trim())}`;
    const response = await fetch(searchUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7'
      }
    });

    if (!response.ok) {
      return res.status(200).json({ results: [] });
    }

    const html = await response.text();
    const videos: VideoResult[] = [];

    // Approach 1: Parse ytInitialData JSON
    const jsonMatch =
      html.match(/var ytInitialData = ({.*?});<\/script>/s) ||
      html.match(/window\["ytInitialData"\] = ({.*?});<\/script>/s);

    if (jsonMatch) {
      try {
        const data = JSON.parse(jsonMatch[1]);
        const contents =
          data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents?.[0]
            ?.itemSectionRenderer?.contents || [];

        for (const item of contents) {
          const v = item.videoRenderer;
          if (v && v.videoId) {
            videos.push({
              id: v.videoId,
              title: v.title?.runs?.[0]?.text || 'Video',
              channel: v.ownerText?.runs?.[0]?.text || '',
              duration: v.lengthText?.simpleText || '',
              thumbnail:
                v.thumbnail?.thumbnails?.[0]?.url ||
                `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`
            });
          }
        }
      } catch (err) {
        console.error('Error parsing ytInitialData JSON:', err);
      }
    }

    // Approach 2: Fallback regex if ytInitialData wasn't found or returned empty
    if (videos.length === 0) {
      const idMatches = html.matchAll(/\/watch\?v=([a-zA-Z0-9_-]{11})/g);
      const seenIds = new Set<string>();
      for (const match of idMatches) {
        const id = match[1];
        if (!seenIds.has(id)) {
          seenIds.add(id);
          videos.push({
            id,
            title: `YouTube Video (${id})`,
            channel: 'YouTube',
            duration: '',
            thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
          });
          if (videos.length >= 10) break;
        }
      }
    }

    return res.status(200).json({ results: videos.slice(0, 15) });
  } catch (error: any) {
    console.error('YouTube Search Handler Error:', error);
    return res.status(200).json({ results: [], error: error.message });
  }
}
