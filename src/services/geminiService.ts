/**
 * Google Gemini KI Service für das HBS App-Portal
 * Nutzt primär den sicheren Serverless-Proxy (/api/gemini mit GEMINI_API_KEY Secret)
 * ohne Offenlegung des Schulschlüssels im Browser-Bundle.
 * Unterstützt optional einen persönlichen Kollegen-Key (BYOK) aus localStorage.
 */

export const STORAGE_KEYS = {
  API_KEY: 'hbs_gemini_api_key',
  SELECTED_MODEL: 'hbs_gemini_selected_model',
  CACHED_MODEL: 'hbs_gemini_cached_working_model',
  MODEL_CONFIG_CACHE: 'hbs_gemini_model_config_v1',
  DIAGNOSTICS: 'hbs_ai_diagnostics_v1',
};

// Zentrale Single Source of Truth (im App-Portal same-origin; andere Schul-Apps nutzen
// https://appportalhbs.vercel.app/gemini-config.json)
export const CENTRAL_GEMINI_CONFIG_URL = '/gemini-config.json';
const CONFIG_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CONFIG_FETCH_TIMEOUT_MS = 2500;
const VALID_MODEL_ID_RE = /^gemini-[a-z0-9._-]+$/i;

export interface GeminiModelConfig {
  version?: number;
  updated?: string;
  cascade: string[];
  fast: string[];
  thinkingNativePrefixes: string[];
  excluded: string[];
}

export interface AiDiagnostics {
  totalRequests: number;
  rateLimitHits: number;
  retriesSucceeded: number;
  lastModelUsed: string;
  lastKeyPoolSize: number;
  lastErrorMsg: string;
  lastUpdatedAt: number;
}

const EMPTY_DIAGNOSTICS: AiDiagnostics = {
  totalRequests: 0,
  rateLimitHits: 0,
  retriesSucceeded: 0,
  lastModelUsed: '',
  lastKeyPoolSize: 0,
  lastErrorMsg: '',
  lastUpdatedAt: 0,
};

// Eingebauter Offline-/Notfall-Fallback (identisch zu public/gemini-config.json)
export const CANDIDATE_FLASH_MODELS = [
  'gemini-helium',
  'gemini-4-hydrogen',
  'gemini-flash-lite-latest',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-flash-latest',
];

const FAST_LOAD_BALANCED_MODELS = [
  'gemini-flash-lite-latest',
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
];

const DEFAULT_THINKING_NATIVE_PREFIXES = ['gemini-helium', 'gemini-4-'];

const DEFAULT_EXCLUDED_MODELS = [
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
];

const DEFAULT_MODEL_CONFIG: GeminiModelConfig = {
  version: 1,
  cascade: CANDIDATE_FLASH_MODELS,
  fast: FAST_LOAD_BALANCED_MODELS,
  thinkingNativePrefixes: DEFAULT_THINKING_NATIVE_PREFIXES,
  excluded: DEFAULT_EXCLUDED_MODELS,
};

function sanitizeModelConfig(raw: any): GeminiModelConfig | null {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.cascade)) return null;

  const excludedSet = new Set(DEFAULT_EXCLUDED_MODELS.map((m) => m.toLowerCase()));
  if (Array.isArray(raw.excluded)) {
    for (const item of raw.excluded) {
      if (typeof item === 'string') {
        const clean = item.trim().toLowerCase();
        if (clean) excludedSet.add(clean);
      }
    }
  }

  const sanitizeList = (list: unknown): string[] => {
    if (!Array.isArray(list)) return [];
    const out: string[] = [];
    for (const item of list) {
      if (typeof item !== 'string') continue;
      const clean = item.trim();
      if (!VALID_MODEL_ID_RE.test(clean) || excludedSet.has(clean.toLowerCase())) continue;
      if (!out.includes(clean)) out.push(clean);
    }
    return out;
  };

  const cascade = sanitizeList(raw.cascade);
  if (cascade.length === 0) return null;

  const fast = sanitizeList(raw.fast);
  const thinkingNativePrefixes = Array.isArray(raw.thinkingNativePrefixes)
    ? raw.thinkingNativePrefixes
        .filter((p: unknown): p is string => typeof p === 'string' && VALID_MODEL_ID_RE.test(p.trim()))
        .map((p: string) => p.trim())
    : [];

  return {
    version: typeof raw.version === 'number' ? raw.version : 1,
    updated: typeof raw.updated === 'string' ? raw.updated : undefined,
    cascade,
    fast: fast.length > 0 ? fast : FAST_LOAD_BALANCED_MODELS,
    thinkingNativePrefixes:
      thinkingNativePrefixes.length > 0
        ? thinkingNativePrefixes
        : DEFAULT_THINKING_NATIVE_PREFIXES,
    excluded: Array.from(excludedSet),
  };
}

function isThinkingNativeModel(modelName: string, prefixes: string[]): boolean {
  return prefixes.some((p) =>
    p.endsWith('-') ? modelName.startsWith(p) : modelName === p || modelName.startsWith(`${p}-`)
  );
}

export interface GeminiTestResult {
  success: boolean;
  activeModel: string;
  latencyMs: number;
  modelsCount: number;
  message: string;
}

export interface GeminiChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface GeminiInlineAttachment {
  mimeType: string;
  data: string;
}

export type GeminiTaskProfile = 'fast' | 'reasoning';

interface GeminiCascadeRequest {
  key?: string;
  prompt?: string;
  messages?: GeminiChatMessage[];
  attachments?: GeminiInlineAttachment[];
  systemInstruction?: string;
  temperature?: number;
  responseMimeType?: 'application/json' | 'text/plain';
  preferredModel?: string;
  availableModels?: string[];
  maxOutputTokens?: number;
  taskProfile?: GeminiTaskProfile;
}

class GeminiService {
  private inMemoryWorkingModel: string | null = null;
  private fastModelCursor = 0;
  private inMemoryConfig: GeminiModelConfig | null = null;
  private inMemoryConfigFetchedAt = 0;
  private lastConfigRefreshFailedAt = 0;
  private inFlightConfigRefresh: Promise<GeminiModelConfig> | null = null;

  private readPersistedConfig(): { config: GeminiModelConfig; fetchedAt: number } | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.MODEL_CONFIG_CACHE);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const config = sanitizeModelConfig(parsed?.config);
      const fetchedAt = Number(parsed?.fetchedAt || 0);
      if (!config || !Number.isFinite(fetchedAt)) return null;
      return { config, fetchedAt };
    } catch {
      return null;
    }
  }

  /**
   * Liefert synchron die aktuell gültige Modellkonfiguration (Memory -> localStorage -> Fallback).
   * Blockiert KI-Anfragen niemals durch Netzwerk-Requests; veralteter Cache wird im Hintergrund aktualisiert.
   */
  public getModelConfig(): GeminiModelConfig {
    const now = Date.now();
    if (this.inMemoryConfig) {
      if (now - this.inMemoryConfigFetchedAt >= CONFIG_CACHE_TTL_MS) {
        void this.refreshModelConfig();
      }
      return this.inMemoryConfig;
    }

    const persisted = this.readPersistedConfig();
    if (persisted) {
      this.inMemoryConfig = persisted.config;
      this.inMemoryConfigFetchedAt = persisted.fetchedAt;
      if (now - persisted.fetchedAt >= CONFIG_CACHE_TTL_MS) {
        void this.refreshModelConfig();
      }
      return persisted.config;
    }

    void this.refreshModelConfig();
    return DEFAULT_MODEL_CONFIG;
  }

  /**
   * Lädt die zentrale Modellkonfiguration mit Timeout & Schema-Validierung.
   * Fällt bei jedem Fehler lautlos auf den letzten gültigen Stand oder den eingebauten Fallback zurück.
   */
  public async refreshModelConfig(force = false): Promise<GeminiModelConfig> {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') {
      return this.inMemoryConfig || DEFAULT_MODEL_CONFIG;
    }

    const now = Date.now();
    if (!force && this.inMemoryConfig && now - this.inMemoryConfigFetchedAt < CONFIG_CACHE_TTL_MS) {
      return this.inMemoryConfig;
    }
    if (!force && now - this.lastConfigRefreshFailedAt < 60_000) {
      return this.inMemoryConfig || this.readPersistedConfig()?.config || DEFAULT_MODEL_CONFIG;
    }
    if (this.inFlightConfigRefresh) {
      return this.inFlightConfigRefresh;
    }

    this.inFlightConfigRefresh = (async () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), CONFIG_FETCH_TIMEOUT_MS);
      try {
        const res = await fetch(CENTRAL_GEMINI_CONFIG_URL, {
          method: 'GET',
          signal: controller.signal,
          cache: 'no-cache',
          headers: { Accept: 'application/json' },
        });
        clearTimeout(timeoutId);
        if (res.ok) {
          const json = await res.json().catch(() => null);
          const sanitized = sanitizeModelConfig(json);
          if (sanitized) {
            const fetchedAt = Date.now();
            this.inMemoryConfig = sanitized;
            this.inMemoryConfigFetchedAt = fetchedAt;
            this.lastConfigRefreshFailedAt = 0;
            try {
              localStorage.setItem(
                STORAGE_KEYS.MODEL_CONFIG_CACHE,
                JSON.stringify({ config: sanitized, fetchedAt })
              );
            } catch {
              // ignore quota/storage errors
            }
            return sanitized;
          }
        }
      } catch {
        clearTimeout(timeoutId);
      } finally {
        this.inFlightConfigRefresh = null;
      }

      this.lastConfigRefreshFailedAt = Date.now();
      return this.inMemoryConfig || this.readPersistedConfig()?.config || DEFAULT_MODEL_CONFIG;
    })();

    return this.inFlightConfigRefresh;
  }

  public getAiDiagnostics(): AiDiagnostics {
    if (typeof window === 'undefined') return { ...EMPTY_DIAGNOSTICS };
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.DIAGNOSTICS);
      if (raw) {
        return { ...EMPTY_DIAGNOSTICS, ...JSON.parse(raw) };
      }
    } catch {
      // ignore
    }
    return { ...EMPTY_DIAGNOSTICS };
  }

  private updateAiDiagnostics(updater: (prev: AiDiagnostics) => AiDiagnostics): void {
    if (typeof window === 'undefined') return;
    try {
      const next = updater(this.getAiDiagnostics());
      next.lastUpdatedAt = Date.now();
      localStorage.setItem(STORAGE_KEYS.DIAGNOSTICS, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  private isTransientRateLimitError(err: any): boolean {
    const status = Number(err?.status || 0);
    if (status === 429 || status === 503) return true;
    const msg = String(err?.message || '').toLowerCase();
    return (
      msg.includes('429') ||
      msg.includes('rate-limit') ||
      msg.includes('rate limit') ||
      msg.includes('resource_exhausted') ||
      msg.includes('503') ||
      msg.includes('high demand')
    );
  }

  /**
   * Gibt einen optional vom Nutzer gesetzten persönlichen Key aus localStorage zurück.
   * Der offizielle Schul-Key liegt ausschließlich serverseitig in Vercel (GEMINI_API_KEY).
   */
  public getApiKey(): string {
    if (typeof window === 'undefined') return '';
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.API_KEY);
      if (stored && stored.trim().length > 0 && stored.trim() !== 'serverless-proxy') {
        return stored.trim();
      }
    } catch {
      // ignore storage error
    }
    return '';
  }

  /**
   * Speichert einen persönlichen API-Key des Kollegen (leer = Server-Schulschlüssel nutzen)
   */
  public saveApiKey(key: string): void {
    if (typeof window === 'undefined') return;
    try {
      const trimmed = (key || '').trim();
      if (!trimmed || trimmed === 'serverless-proxy') {
        localStorage.removeItem(STORAGE_KEYS.API_KEY);
      } else {
        localStorage.setItem(STORAGE_KEYS.API_KEY, trimmed);
      }
      this.inMemoryWorkingModel = null;
    } catch {
      // ignore
    }
  }

  /**
   * Prüft, ob ein individueller BYOK-Schlüssel oder der sichere Server-Schulschlüssel verwendet wird
   */
  public isUsingCustomKey(): boolean {
    return Boolean(this.getApiKey());
  }

  /**
   * Setzt auf den sicheren Server-Schulschlüssel zurück
   */
  public resetToSchoolKey(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(STORAGE_KEYS.API_KEY);
      localStorage.removeItem(STORAGE_KEYS.SELECTED_MODEL);
      this.inMemoryWorkingModel = null;
    } catch {
      // ignore
    }
  }

  /**
   * Gibt das vom Benutzer bevorzugte Modell zurück ('auto' oder konkreter Name)
   */
  public getSelectedModelPreference(): string {
    if (typeof window === 'undefined') return 'auto';
    try {
      return localStorage.getItem(STORAGE_KEYS.SELECTED_MODEL) || 'auto';
    } catch {
      return 'auto';
    }
  }

  /**
   * Speichert die Modellpräferenz
   */
  public setSelectedModelPreference(model: string): void {
    if (typeof window === 'undefined') return;
    try {
      if (model === 'auto') {
        localStorage.removeItem(STORAGE_KEYS.SELECTED_MODEL);
      } else {
        localStorage.setItem(STORAGE_KEYS.SELECTED_MODEL, model);
      }
      this.inMemoryWorkingModel = null;
    } catch {
      // ignore
    }
  }

  /**
   * Liefert die zentrale, validierte Modellliste (mit lokalem Offline-Fallback).
   */
  public async discoverAvailableModels(): Promise<string[]> {
    const config = await this.refreshModelConfig();
    return config.cascade;
  }

  /**
   * Führt einen Live-End-to-End-Test der Verbindung durch (/api/gemini + ggf. BYOK-Key)
   */
  public async testConnection(apiKeyOverride?: string): Promise<GeminiTestResult> {
    const startTime = performance.now();
    const config = this.getModelConfig();

    const response = await this.executeWithCascade({
      key: apiKeyOverride?.trim() || undefined,
      prompt: 'Antworte nur mit dem Wort "Bereit".',
      systemInstruction: 'Du bist ein KI-Assistent für Schulen. Antworte extrem kurz.',
      temperature: 0.1,
      preferredModel: this.getSelectedModelPreference(),
    });

    const latencyMs = Math.round(performance.now() - startTime);

    return {
      success: true,
      activeModel: response.modelUsed,
      latencyMs,
      modelsCount: config.cascade.length,
      message: `Verbindung erfolgreich! Modell "${response.modelUsed}" ist einsatzbereit (${latencyMs} ms).`,
    };
  }

  /**
   * Sendet eine Single-Turn-Anfrage primär über den sicheren Vercel Serverless Proxy (/api/gemini).
   * Direktaufruf erfolgt nur noch als Fallback bei rein statischem Hosting (404),
   * falls die Lehrkraft explizit einen persönlichen BYOK-Key hinterlegt hat.
   */
  public async executeWithCascade(options: {
    key?: string;
    prompt: string;
    systemInstruction?: string;
    temperature?: number;
    responseMimeType?: 'application/json' | 'text/plain';
    preferredModel?: string;
    availableModels?: string[];
    maxOutputTokens?: number;
    taskProfile?: GeminiTaskProfile;
  }): Promise<{ text: string; modelUsed: string }> {
    try {
      return await this.runCascadeRequest(options);
    } catch (firstErr: any) {
      if (!this.isTransientRateLimitError(firstErr)) {
        throw firstErr;
      }
      this.inMemoryWorkingModel = null;
      const jitterMs = 1800 + Math.floor(Math.random() * 1200);
      await new Promise((resolve) => setTimeout(resolve, jitterMs));
      const retryRes = await this.runCascadeRequest(options);
      this.updateAiDiagnostics((prev) => ({
        ...prev,
        retriesSucceeded: prev.retriesSucceeded + 1,
      }));
      return retryRes;
    }
  }

  /**
   * Sendet ein Multi-Turn-Gespräch (z. B. für Heimi) über den sicheren Proxy /api/gemini
   * inklusive nativer System-Instruktion, Gesprächsverlauf und optionalen Dateianhängen.
   */
  public async chatWithCascade(options: {
    key?: string;
    messages: GeminiChatMessage[];
    attachments?: GeminiInlineAttachment[];
    systemInstruction?: string;
    temperature?: number;
    responseMimeType?: 'application/json' | 'text/plain';
    preferredModel?: string;
    availableModels?: string[];
    maxOutputTokens?: number;
  }): Promise<{ text: string; modelUsed: string }> {
    return this.runCascadeRequest(options);
  }

  private async runCascadeRequest(
    options: GeminiCascadeRequest
  ): Promise<{ text: string; modelUsed: string }> {
    const config = this.getModelConfig();
    const customKey = options.key?.trim() || this.getApiKey();
    const preference = options.preferredModel || this.getSelectedModelPreference();
    let requestedModel: string;
    if (preference && preference !== 'auto') {
      requestedModel = preference;
    } else if (options.taskProfile === 'fast') {
      const fastList = config.fast.length > 0 ? config.fast : FAST_LOAD_BALANCED_MODELS;
      requestedModel = fastList[this.fastModelCursor % fastList.length];
      this.fastModelCursor = (this.fastModelCursor + 1) % fastList.length;
    } else if (options.taskProfile === 'reasoning') {
      requestedModel = config.cascade[0] || CANDIDATE_FLASH_MODELS[0];
    } else {
      requestedModel = this.inMemoryWorkingModel || 'auto';
    }
    const hasMessages = Array.isArray(options.messages) && options.messages.length > 0;
    const hasAttachments = Array.isArray(options.attachments) && options.attachments.length > 0;

    this.updateAiDiagnostics((prev) => ({
      ...prev,
      totalRequests: prev.totalRequests + 1,
    }));

    // 1. Primärer Pfad: Sicherer Serverless-Proxy (/api/gemini)
    try {
      const proxyResponse = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: customKey || 'serverless-proxy',
          systemPrompt: options.systemInstruction || '',
          userPrompt: options.prompt || '',
          messages: hasMessages ? options.messages : undefined,
          attachments: hasAttachments ? options.attachments : undefined,
          model: requestedModel,
          temperature: options.temperature ?? 0.3,
          responseMimeType: options.responseMimeType,
          maxOutputTokens: options.maxOutputTokens ?? 4096,
        }),
      });

      if (proxyResponse.ok) {
        const data = await proxyResponse.json();
        if (data?.text) {
          const usedModel = data.model || config.cascade[0] || CANDIDATE_FLASH_MODELS[0];
          this.inMemoryWorkingModel = usedModel;
          this.updateAiDiagnostics((prev) => ({
            ...prev,
            lastModelUsed: usedModel,
            lastKeyPoolSize: Number(data.keyPoolSize) || prev.lastKeyPoolSize || 1,
            lastErrorMsg: '',
          }));
          try {
            localStorage.setItem(STORAGE_KEYS.CACHED_MODEL, usedModel);
          } catch {
            // ignore
          }
          return { text: data.text, modelUsed: usedModel };
        }
      }

      if (proxyResponse.status !== 404) {
        const errJson = await proxyResponse.json().catch(() => ({}));
        const errMsg = errJson?.error || `HTTP ${proxyResponse.status} vom Gemini-Proxy`;
        const err: any = new Error(errMsg);
        err.status = proxyResponse.status;
        if (proxyResponse.status === 429 || proxyResponse.status === 503) {
          this.inMemoryWorkingModel = null;
        }
        this.updateAiDiagnostics((prev) => ({
          ...prev,
          rateLimitHits: prev.rateLimitHits + (proxyResponse.status === 429 ? 1 : 0),
          lastErrorMsg: errMsg,
        }));
        throw err;
      }
    } catch (proxyErr: any) {
      if (proxyErr?.message && !proxyErr.message.includes('404')) {
        throw proxyErr;
      }
    }

    // 2. Fallback nur bei fehlendem Proxy (404) UND vorhandenem persönlichem Key
    if (!customKey) {
      throw new Error(
        'Der Gemini-Server-Proxy (/api/gemini) ist nicht erreichbar und es ist kein persönlicher API-Schlüssel hinterlegt.'
      );
    }

    const candidateModels: string[] = [];
    if (preference && preference !== 'auto') candidateModels.push(preference);
    if (this.inMemoryWorkingModel && !candidateModels.includes(this.inMemoryWorkingModel)) {
      candidateModels.push(this.inMemoryWorkingModel);
    }
    for (const model of options.availableModels || config.cascade) {
      if (!candidateModels.includes(model)) candidateModels.push(model);
    }

    let lastError: any = null;
    for (const model of candidateModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(customKey)}`;
      try {
        const inlineParts = hasAttachments
          ? options.attachments!.map((att) => ({
              inlineData: { mimeType: att.mimeType, data: att.data },
            }))
          : [];

        let contentsPayload: Array<{ role: string; parts: any[] }>;
        if (hasMessages) {
          contentsPayload = options.messages!.map((m) => ({
            role: m.role,
            parts: [{ text: m.text }],
          }));
          if (inlineParts.length > 0) {
            let lastUserIdx = -1;
            for (let i = contentsPayload.length - 1; i >= 0; i--) {
              if (contentsPayload[i].role === 'user') {
                lastUserIdx = i;
                break;
              }
            }
            if (lastUserIdx !== -1) {
              contentsPayload[lastUserIdx].parts = [
                ...contentsPayload[lastUserIdx].parts,
                ...inlineParts,
              ];
            }
          }
        } else {
          contentsPayload = [
            {
              role: 'user',
              parts: [
                {
                  text: options.systemInstruction
                    ? `${options.systemInstruction}\n\n${options.prompt || ''}`
                    : options.prompt || '',
                },
                ...inlineParts,
              ],
            },
          ];
        }

        const clampedTemperature =
          typeof options.temperature === 'number' && Number.isFinite(options.temperature)
            ? Math.max(0, Math.min(2, options.temperature))
            : 0.3;
        const generationConfig: Record<string, any> = {
          maxOutputTokens: options.maxOutputTokens ?? 4096,
        };
        if (!isThinkingNativeModel(model, config.thinkingNativePrefixes)) {
          generationConfig.temperature = clampedTemperature;
        }
        const bodyPayload: any = {
          contents: contentsPayload,
          generationConfig,
        };

        if (hasMessages && options.systemInstruction?.trim()) {
          bodyPayload.systemInstruction = {
            parts: [{ text: options.systemInstruction.trim() }],
          };
        }

        if (options.responseMimeType === 'application/json') {
          bodyPayload.generationConfig.responseMimeType = 'application/json';
        }

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyPayload),
        });

        if (res.ok) {
          const data = await res.json();
          const parts: any[] = Array.isArray(data.candidates?.[0]?.content?.parts)
            ? data.candidates[0].content.parts
            : [];
          const nonThought = parts.filter((p) => !p?.thought && typeof p?.text === 'string' && p.text.trim());
          const text = nonThought.length > 0
            ? nonThought.map((p) => p.text).join('\n')
            : data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            this.inMemoryWorkingModel = model;
            return { text, modelUsed: model };
          }
        } else {
          const errData = await res.json().catch(() => ({}));
          const errMsg = errData.error?.message || `HTTP ${res.status}`;
          lastError = new Error(errMsg);
          if (res.status === 400 && (errMsg.includes('API_KEY_INVALID') || errMsg.includes('key not valid'))) {
            throw new Error('Der Gemini API-Schlüssel ist ungültig. Bitte prüfen Sie den hinterlegten Schlüssel.');
          }
        }
      } catch (err: any) {
        lastError = err;
        if (err?.message && err.message.includes('ungültig')) {
          throw err;
        }
      }
    }

    throw lastError || new Error('Kein funktionierendes Gemini-Modell erreichbar.');
  }

  /**
   * Bereinigt Markdown-JSON-Blöcke (```json ... ```) zu validem JSON-String
   */
  public cleanJsonOutput(rawText: string): string {
    return rawText
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .trim();
  }
}

export const geminiService = new GeminiService();
