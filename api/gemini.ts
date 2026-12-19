/**
 * Vercel Serverless Function: /api/gemini
 * Schützt den Schul-GEMINI_API_KEY serverseitig als Vercel Secret
 * und verhindert clientseitige Offenlegung im Browser-Bundle.
 * Bewusst eigenständig (ohne relative Imports) für maximale Vercel-ESM-Kompatibilität.
 */

const DEFAULT_CANDIDATE_FLASH_MODELS = [
  'gemini-helium',
  'gemini-4-hydrogen',
  'gemini-flash-lite-latest',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-flash-latest',
];

const DEFAULT_THINKING_NATIVE_PREFIXES = ['gemini-helium', 'gemini-4-'];

const DEFAULT_EXCLUDED_MODELS = new Set([
  'gemini-1.0-pro',
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.0-pro',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-pro',
  'gemini-3.5-flash',
  'gemini-3.7-flash',
  'gemini-3-flash-preview',
  'gemini-3-pro-preview',
  'gemini-3.1-flash-lite-preview',
  'gemini-3.1-pro-preview',
  'gemini-pro-latest',
  'gemini-4-argon',
  'gemini-4-carbon',
  'gemini-4-neon',
]);

const CENTRAL_CONFIG_URL = 'https://appportalhbs.vercel.app/gemini-config.json';
const CONFIG_CACHE_TTL_MS = 5 * 60 * 1000;
const CONFIG_RETRY_COOLDOWN_MS = 60 * 1000;
const CONFIG_FETCH_TIMEOUT_MS = 2000;
const VALID_MODEL_ID_RE = /^gemini-[a-z0-9._-]+$/i;

interface ServerModelConfig {
  cascade: string[];
  thinkingNativePrefixes: string[];
}

const DEFAULT_SERVER_CONFIG: ServerModelConfig = {
  cascade: DEFAULT_CANDIDATE_FLASH_MODELS,
  thinkingNativePrefixes: DEFAULT_THINKING_NATIVE_PREFIXES,
};

let cachedServerConfig: ServerModelConfig | null = null;
let cachedServerConfigFetchedAt = 0;
let lastConfigFetchFailedAt = 0;

function sanitizeServerModelConfig(raw: any): ServerModelConfig | null {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.cascade)) return null;

  const excluded = new Set(DEFAULT_EXCLUDED_MODELS);
  if (Array.isArray(raw.excluded)) {
    for (const item of raw.excluded) {
      if (typeof item === 'string') {
        const clean = item.trim().toLowerCase();
        if (clean) excluded.add(clean);
      }
    }
  }

  const cascade: string[] = [];
  for (const item of raw.cascade) {
    if (typeof item !== 'string') continue;
    const clean = item.trim();
    const lower = clean.toLowerCase();
    if (!VALID_MODEL_ID_RE.test(clean) || excluded.has(lower)) continue;
    if (!cascade.includes(clean)) cascade.push(clean);
  }
  if (cascade.length === 0) return null;

  const prefixes: string[] = [];
  if (Array.isArray(raw.thinkingNativePrefixes)) {
    for (const item of raw.thinkingNativePrefixes) {
      if (typeof item !== 'string') continue;
      const clean = item.trim();
      if (VALID_MODEL_ID_RE.test(clean) && !prefixes.includes(clean)) {
        prefixes.push(clean);
      }
    }
  }

  return {
    cascade,
    thinkingNativePrefixes:
      prefixes.length > 0 ? prefixes : DEFAULT_THINKING_NATIVE_PREFIXES,
  };
}

async function resolveActiveModelConfig(): Promise<{
  config: ServerModelConfig;
  source: 'central' | 'cache' | 'stale-cache' | 'default';
}> {
  const now = Date.now();
  if (cachedServerConfig && now - cachedServerConfigFetchedAt < CONFIG_CACHE_TTL_MS) {
    return { config: cachedServerConfig, source: 'cache' };
  }
  if (now - lastConfigFetchFailedAt < CONFIG_RETRY_COOLDOWN_MS) {
    return cachedServerConfig
      ? { config: cachedServerConfig, source: 'stale-cache' }
      : { config: DEFAULT_SERVER_CONFIG, source: 'default' };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CONFIG_FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(CENTRAL_CONFIG_URL, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeoutId);
    if (response.ok) {
      const json = await response.json().catch(() => null);
      const sanitized = sanitizeServerModelConfig(json);
      if (sanitized) {
        cachedServerConfig = sanitized;
        cachedServerConfigFetchedAt = Date.now();
        lastConfigFetchFailedAt = 0;
        return { config: sanitized, source: 'central' };
      }
    }
  } catch {
    clearTimeout(timeoutId);
  }

  lastConfigFetchFailedAt = Date.now();
  return cachedServerConfig
    ? { config: cachedServerConfig, source: 'stale-cache' }
    : { config: DEFAULT_SERVER_CONFIG, source: 'default' };
}

function isThinkingNativeModel(modelName: string, prefixes: string[]): boolean {
  return prefixes.some((p) =>
    p.endsWith('-') ? modelName.startsWith(p) : modelName === p || modelName.startsWith(`${p}-`)
  );
}

const REQUEST_TIMEOUT_MS = 16000;
const TOTAL_BUDGET_MS = 50000;
const MAX_CHAT_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 12000;
const MAX_ATTACHMENTS = 3;
const MAX_TOTAL_ATTACHMENT_BASE64_CHARS = 4_200_000;

let serverKeyCursor = 0;

function collectServerKeys(): string[] {
  const keys: string[] = [];
  const pushKeys = (raw?: string) => {
    if (!raw) return;
    for (const part of raw.split(/[\s,;]+/)) {
      const clean = part.trim();
      if (clean && !keys.includes(clean)) {
        keys.push(clean);
      }
    }
  };
  pushKeys(process.env.GEMINI_API_KEY);
  pushKeys(process.env.GEMINI_BACKUP_API_KEY);
  pushKeys(process.env.GEMINI_API_KEYS);
  return keys;
}

function getRotatedServerKeys(): string[] {
  const keys = collectServerKeys();
  if (keys.length <= 1) return keys;
  const startIdx = serverKeyCursor % keys.length;
  serverKeyCursor = (serverKeyCursor + 1) % keys.length;
  return [...keys.slice(startIdx), ...keys.slice(0, startIdx)];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const ALLOWED_ATTACHMENT_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

interface SanitizedChatMessage {
  role: 'user' | 'model';
  text: string;
}

interface SanitizedAttachment {
  mimeType: string;
  data: string;
}

function sanitizeAttachments(rawAttachments: unknown): {
  attachments: SanitizedAttachment[];
  error?: string;
} {
  if (rawAttachments === undefined || rawAttachments === null) {
    return { attachments: [] };
  }
  if (!Array.isArray(rawAttachments)) {
    return { attachments: [], error: 'Ungültiges Format für Dateianhänge.' };
  }
  if (rawAttachments.length > MAX_ATTACHMENTS) {
    return {
      attachments: [],
      error: `Maximal ${MAX_ATTACHMENTS} Dateianhänge pro Nachricht zulässig.`,
    };
  }

  const cleaned: SanitizedAttachment[] = [];
  let totalChars = 0;

  for (const item of rawAttachments) {
    if (!item || typeof item !== 'object') continue;
    const rawMime =
      typeof (item as any).mimeType === 'string'
        ? (item as any).mimeType.split(';')[0].trim().toLowerCase()
        : '';
    if (!ALLOWED_ATTACHMENT_MIMES.has(rawMime)) {
      return {
        attachments: [],
        error: `Nicht unterstütztes Anhang-Format: ${rawMime || 'unbekannt'}. Erlaubt: JPEG, PNG, WebP, PDF.`,
      };
    }

    let rawData = typeof (item as any).data === 'string' ? (item as any).data.trim() : '';
    const dataPrefixMatch = rawData.match(/^data:[^;]+;base64,(.+)$/i);
    if (dataPrefixMatch) {
      rawData = dataPrefixMatch[1].trim();
    }
    if (!rawData) continue;

    totalChars += rawData.length;
    if (totalChars > MAX_TOTAL_ATTACHMENT_BASE64_CHARS) {
      return {
        attachments: [],
        error: 'Die Dateianhänge sind zusammen zu groß (max. ca. 3 MB pro Anfrage).',
      };
    }

    cleaned.push({ mimeType: rawMime, data: rawData });
  }

  return { attachments: cleaned };
}

function sanitizeChatMessages(rawMessages: unknown): SanitizedChatMessage[] {
  if (!Array.isArray(rawMessages)) return [];
  const cleaned: SanitizedChatMessage[] = [];
  for (const item of rawMessages) {
    if (!item || typeof item !== 'object') continue;
    const text = typeof (item as any).text === 'string' ? (item as any).text.trim() : '';
    if (!text) continue;
    const rawRole = (item as any).role;
    const role: 'user' | 'model' =
      rawRole === 'model' || rawRole === 'assistant' ? 'model' : 'user';
    cleaned.push({
      role,
      text: text.slice(0, MAX_MESSAGE_CHARS),
    });
  }
  return cleaned.slice(-MAX_CHAT_MESSAGES);
}

function isOriginAllowed(urlStr: string, requestHost: string): boolean {
  try {
    const parsed = new URL(urlStr);
    const hostname = parsed.hostname.toLowerCase();
    const host = parsed.host.toLowerCase();
    if (requestHost && host === requestHost.toLowerCase()) return true;
    if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
    const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    return extraOrigins.includes(parsed.origin.toLowerCase());
  } catch {
    return false;
  }
}

function applyOriginProtection(req: any, res: any): boolean {
  const rawHost = req.headers?.['x-forwarded-host'] || req.headers?.host || '';
  const requestHost = (Array.isArray(rawHost) ? rawHost[0] : String(rawHost)).split(',')[0].trim();
  const rawOrigin = req.headers?.origin;
  const origin = Array.isArray(rawOrigin) ? rawOrigin[0] : (rawOrigin || '');
  const rawReferer = req.headers?.referer;
  const referer = Array.isArray(rawReferer) ? rawReferer[0] : (rawReferer || '');

  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  res.setHeader('Vary', 'Origin');

  if (origin && isOriginAllowed(origin, requestHost)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }

  if (req.method === 'OPTIONS') {
    if (origin && !isOriginAllowed(origin, requestHost)) {
      res.status(403).json({ error: 'CORS: Herkunft nicht erlaubt.' });
      return false;
    }
    res.status(200).end();
    return false;
  }

  if (origin) {
    if (!isOriginAllowed(origin, requestHost)) {
      res.status(403).json({ error: 'Zugriff verweigert: Unzulässige Herkunft (Origin).' });
      return false;
    }
    return true;
  }

  if (referer && isOriginAllowed(referer, requestHost)) {
    return true;
  }

  res.status(403).json({ error: 'Zugriff verweigert: Fehlender Origin-Header.' });
  return false;
}

export default async function handler(req: any, res: any) {
  if (!applyOriginProtection(req, res)) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Nur POST-Anfragen sind für /api/gemini zulässig.' });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: 'Ungültiges JSON im Request-Body.' });
      }
    }
    body = body || {};

    const {
      systemPrompt,
      userPrompt,
      messages,
      attachments,
      model,
      temperature = 0.3,
      responseMimeType,
      maxOutputTokens = 4096,
    } = body;

    const sanitizedMessages = sanitizeChatMessages(messages);
    const { attachments: sanitizedAttachments, error: attachmentError } =
      sanitizeAttachments(attachments);

    if (attachmentError) {
      return res.status(400).json({ error: attachmentError });
    }

    const clientKey =
      typeof body.apiKey === 'string' && body.apiKey.trim() && body.apiKey.trim() !== 'serverless-proxy'
        ? body.apiKey.trim()
        : '';
    const rotatedServerKeys = getRotatedServerKeys();
    const candidateKeys: string[] = [];
    if (clientKey) candidateKeys.push(clientKey);
    for (const sk of rotatedServerKeys) {
      if (!candidateKeys.includes(sk)) candidateKeys.push(sk);
    }

    if (candidateKeys.length === 0) {
      return res.status(401).json({
        error:
          'Kein Gemini API-Schlüssel konfiguriert. Bitte hinterlege GEMINI_API_KEY (oder GEMINI_API_KEYS) in Vercel als Secret oder trage einen persönlichen Schlüssel in den KI-Einstellungen ein.',
      });
    }

    if (
      sanitizedMessages.length === 0 &&
      sanitizedAttachments.length === 0 &&
      !userPrompt &&
      !systemPrompt
    ) {
      return res.status(400).json({ error: 'userPrompt, messages, attachments oder systemPrompt erforderlich.' });
    }

    const { config: activeConfig, source: configSource } = await resolveActiveModelConfig();
    const candidateModels: string[] = [];
    if (typeof model === 'string' && model.trim() && model !== 'auto') {
      candidateModels.push(model.trim());
    }
    for (const m of activeConfig.cascade) {
      if (!candidateModels.includes(m)) {
        candidateModels.push(m);
      }
    }

    const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${userPrompt || ''}`.trim() : String(userPrompt || '');
    const inlineParts = sanitizedAttachments.map((att) => ({
      inlineData: {
        mimeType: att.mimeType,
        data: att.data,
      },
    }));

    const baseGenerationConfig: Record<string, any> = {
      maxOutputTokens:
        typeof maxOutputTokens === 'number' ? Math.max(1024, Math.min(maxOutputTokens, 8192)) : 4096,
    };
    if (responseMimeType === 'application/json') {
      baseGenerationConfig.responseMimeType = 'application/json';
    }
    const clampedTemperature =
      typeof temperature === 'number' && Number.isFinite(temperature)
        ? Math.max(0, Math.min(2, temperature))
        : 0.3;

    let contents: Array<{ role: string; parts: any[] }>;
    if (sanitizedMessages.length > 0) {
      contents = sanitizedMessages.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));
      if (inlineParts.length > 0) {
        let lastUserIdx = -1;
        for (let i = contents.length - 1; i >= 0; i--) {
          if (contents[i].role === 'user') {
            lastUserIdx = i;
            break;
          }
        }
        if (lastUserIdx !== -1) {
          contents[lastUserIdx].parts = [...contents[lastUserIdx].parts, ...inlineParts];
        } else {
          contents.push({
            role: 'user',
            parts: [{ text: 'Bitte analysiere diesen Dateianhang.' }, ...inlineParts],
          });
        }
      }
    } else {
      const singleParts: any[] = [];
      if (fullPrompt) {
        singleParts.push({ text: fullPrompt });
      } else {
        singleParts.push({ text: 'Bitte analysiere diesen Dateianhang.' });
      }
      singleParts.push(...inlineParts);
      contents = [{ role: 'user', parts: singleParts }];
    }

    const requestBody: Record<string, any> = {
      contents,
    };

    if (sanitizedMessages.length > 0 && typeof systemPrompt === 'string' && systemPrompt.trim()) {
      requestBody.systemInstruction = {
        parts: [{ text: systemPrompt.trim() }],
      };
    }

    const requestStartedAt = Date.now();
    let lastErrorMessage = '';
    let sawRateLimit = false;
    let sawTransient = false;

    outer: for (const currentModel of candidateModels) {
      for (const activeKey of candidateKeys) {
        const elapsedMs = Date.now() - requestStartedAt;
        const remainingBudgetMs = TOTAL_BUDGET_MS - elapsedMs;
        if (remainingBudgetMs < 2000) {
          break outer;
        }

        const attemptTimeoutMs = Math.min(REQUEST_TIMEOUT_MS, remainingBudgetMs - 400);
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(currentModel)}:generateContent?key=${encodeURIComponent(activeKey)}`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), attemptTimeoutMs);
        const modelRequestBody = {
          ...requestBody,
          generationConfig: isThinkingNativeModel(
            currentModel,
            activeConfig.thinkingNativePrefixes
          )
            ? baseGenerationConfig
            : { ...baseGenerationConfig, temperature: clampedTemperature },
        };

        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify(modelRequestBody),
          });

          clearTimeout(timeoutId);

          const data: any = await response.json().catch(() => null);

          if (response.ok && data) {
            const firstCandidate = data.candidates?.[0];
            const parts: any[] = Array.isArray(firstCandidate?.content?.parts)
              ? firstCandidate.content.parts
              : [];
            const nonThoughtParts = parts.filter(
              (p) => !p?.thought && typeof p?.text === 'string' && p.text.trim().length > 0
            );
            const text =
              nonThoughtParts.length > 0
                ? nonThoughtParts.map((p) => p.text).join('\n')
                : typeof parts[0]?.text === 'string'
                  ? parts[0].text
                  : undefined;
            if (typeof text === 'string' && text.trim().length > 0) {
              return res.status(200).json({
                text,
                model: currentModel,
                keyPoolSize: candidateKeys.length,
                configSource,
              });
            }

            const finishReason = firstCandidate?.finishReason;
            const blockReason = data.promptFeedback?.blockReason;
            if (finishReason && finishReason !== 'STOP') {
              lastErrorMessage = `Modell ${currentModel} beendet mit Status "${finishReason}".`;
            } else if (blockReason) {
              lastErrorMessage = `Prompt wurde durch Sicherheitsfilter geblockt (${blockReason}).`;
            } else {
              lastErrorMessage = `Modell ${currentModel} lieferte eine leere Antwort.`;
            }
            // Empty/blocked response depends on model rather than key; move to next model
            break;
          }

          const errMsg = data?.error?.message || `HTTP ${response.status}`;
          lastErrorMessage = errMsg;

          if (
            response.status === 400 &&
            (errMsg.includes('API_KEY_INVALID') || errMsg.includes('key not valid'))
          ) {
            if (clientKey && activeKey === clientKey) {
              return res.status(400).json({
                error: 'Der Gemini API-Schlüssel ist ungültig. Bitte prüfen Sie den hinterlegten Schlüssel.',
              });
            }
            continue;
          }

          if (response.status === 404 || response.status === 410) {
            // Model unavailable; switch model immediately without burning remaining keys
            break;
          }

          if (response.status === 429 || response.status === 503) {
            if (response.status === 429) sawRateLimit = true;
            if (response.status === 503) sawTransient = true;
            const jitterMs = 300 + Math.floor(Math.random() * 500);
            const postElapsedMs = Date.now() - requestStartedAt;
            if (TOTAL_BUDGET_MS - postElapsedMs > jitterMs + 2000) {
              await sleep(jitterMs);
            }
            continue;
          }

          if (response.status === 401 || response.status === 403) {
            continue;
          }

          break;
        } catch (err: any) {
          clearTimeout(timeoutId);
          lastErrorMessage =
            err?.name === 'AbortError'
              ? `Zeitüberschreitung nach ${Math.round(attemptTimeoutMs / 1000)}s bei Modell ${currentModel}`
              : err?.message || String(err);
          sawTransient = true;
        }
      }
    }

    if (sawRateLimit) {
      return res.status(429).json({
        error:
          'Die KI-Kontingente sind gerade stark ausgelastet (Rate-Limit). Bitte in ein paar Sekunden erneut versuchen.',
        code: 'RATE_LIMIT',
      });
    }

    return res.status(sawTransient ? 503 : 502).json({
      error: `Kein Gemini-Modell erreichbar. Letzter Fehler: ${lastErrorMessage}`,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Interner Serverfehler im Gemini-Proxy.' });
  }
}
