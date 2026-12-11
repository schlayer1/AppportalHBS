import { ExternalLink, PORTAL_CONFIG, SchoolApp } from '../config/apps';
import {
  AssistantAction,
  AssistantCategoryFilter,
  AssistantMessage,
  AssistantModalTarget,
  AssistantViewTarget,
} from '../types/assistantTypes';
import { GeminiChatMessage, geminiService } from './geminiService';

const VALID_VIEW_TARGETS: ReadonlySet<AssistantViewTarget> = new Set([
  'tafel',
  'menti',
  'kahoot',
  'oncoo',
  'gruppen',
  'sitzplan',
  'fokus-video',
  'ablage',
  'html-werkstatt',
]);

const VALID_MODAL_TARGETS: ReadonlySet<AssistantModalTarget> = new Set([
  'quicktools',
  'tabletent',
  'handbook',
  'tour',
  'gemini-settings',
  'add-link',
  'changelog',
  'requests',
  'install-guide',
]);

const VALID_CATEGORIES: ReadonlySet<AssistantCategoryFilter> = new Set([
  'all',
  'kollegium',
  'unterricht',
  'portale',
]);

export interface PortalAssistantContext {
  isAdmin?: boolean;
  viewMode: string;
  selectedCategory: string;
  searchQuery: string;
  favoriteIds: string[];
  apps: SchoolApp[];
  externalLinks: ExternalLink[];
}

export interface AssistantResponsePayload {
  reply: string;
  actions: AssistantAction[];
  followUps: string[];
  modelUsed: string;
}

const INTEGRATED_TOOLS_SUMMARY = `
Integrierte Vollbild-Werkzeuge im Portal (über open_view direkt startbar):
- "tafel": Digitale Tafel (Classroom-Screen) – 26 Widgets (Timer, Lärmampel, Zufallsauswahl, Würfel, Zeichenfläche, PDF-Viewer, Tafelbild-Speicher & QR-Share, Gastmodus).
- "menti": HBS Menti – Live-Abfragen, Wortwolken, Skalen & Blitz-Umfragen per QR/PIN (ohne Schüler-Login).
- "kahoot": HBS Kahoot! – Live-Quiz-Arena inkl. integriertem Gemini KI-Quiz-Generator (lässt sich über prefill_kahoot direkt mit Thema & Material vorbefüllen!).
- "oncoo": HBS Oncoo – 5 kooperative Lernformen (Kartenabfrage, Zielscheibe, Helfersystem, Schreibgespräch, Lerntempoduett).
- "gruppen": HBS Gruppen per QR-Code – Zufällige Gruppeneinteilung per PIN/QR.
- "sitzplan": HBS Sitzplan – Raumplaner, Sitzordnungen & Soziogramm mit Cloud-Sync.
- "fokus-video": Fokus-Video Studio – Ablenkungsfreie YouTube-Unterrichtsvideos mit automatischen Stopps, KI-Verständnisfragen & direkter Tafel-/QR-Übergabe.
- "ablage": Dateiablage & Materialpool – 10 GB Cloudflare R2 Speicher für Arbeitsblätter & Fachschafts-Austausch (mit 1-Klick-Übergabe an Kahoot oder Tafel).
- "html-werkstatt": HTML-Werkstatt für Lehrkräfte – Live-HTML-Editor, 11 Regelschul-Beispiele (Kl. 5–10) und Fach-Ideenfinder.

Modals & Schnellhilfen (über open_modal direkt öffenbar):
- "quicktools": Unterrichts-Quick-Tools (Stoppuhr/Timer, Zufallsauswahl, Lärmampel-Schnellstart).
- "tabletent": QR-Tischaufsteller-Generator (druckfertiges DIN-A4-Prisma für Menti, Kahoot, Oncoo, Gruppen, Fokus-Video, Übersetzer).
- "handbook": Offizielles Kollegiums-Handbuch & PDF-Download (10 Kapitel zu Zugang, Ansichten, Tafel, Menti, Kahoot, Oncoo, Tischaufsteller, Dateiablage, Didaktik & Technik).
- "tour": Interaktive Portal-Tour für Einsteiger.
- "gemini-settings": Google Gemini KI-Einstellungen (Modellwahl & optionaler persönlicher API-Key).
- "add-link": Eigenen persönlichen Unterrichts-Link als Kachel anlegen.
- "changelog": "Was ist neu?"-Änderungshistorie.
- "requests": Wunschbox & Feedback ans Entwicklerteam.
- "install-guide": Anleitung zum Installieren als App (PWA) auf iPad/iPhone/Desktop.

Wichtige Portal-Fakten aus dem Handbuch:
- Smartboard-/Beamer-Modus blendet interne Kollegiumstools (z. B. Getränkefundus, Vertretungsstatistik) aus, zeigt Riesen-QR-Codes für Schüler und schützt das Verlassen mit der persönlichen Lehrkraft-PIN.
- Schüler brauchen für Menti, Kahoot, Oncoo, Gruppen, Fokus-Video, Übersetzer, NaWi Studio & Co. keinen eigenen Account und keinen Login (DSGVO-konform).
`.trim();

function formatAppCatalogForPrompt(apps: SchoolApp[], externalLinks: ExternalLink[]): string {
  const appLines = apps.map((app) => {
    const cats = app.categories?.length ? app.categories.join(', ') : app.category;
    const guide = app.quickGuide?.length ? ` | Kurzanleitung: ${app.quickGuide[0]}` : '';
    const value = app.pedagogicalValue ? ` | Nutzen: ${app.pedagogicalValue}` : '';
    return `- id="${app.id}" | Titel: "${app.title}" | Kategorie: [${cats}] | URL: ${app.url} | Kurz: ${app.subtitle}${value}${guide}`;
  });

  const externalLines = externalLinks.map(
    (link) =>
      `- id="${link.id}" | Titel: "${link.title}" | Kurz: ${link.subtitle} | URL: ${link.url}`
  );

  return [
    'Verfügbare Apps & persönliche Links im Portal:',
    ...appLines,
    '',
    'Offizielle externe Schulportale (EXTERNAL_LINKS):',
    ...externalLines,
  ].join('\n');
}

export function buildPortalSystemPrompt(context: PortalAssistantContext): string {
  const roleLine = context.isAdmin
    ? 'Rolle der angemeldeten Person: Lehrkraft (mit Admin-Rechten).'
    : 'Rolle der angemeldeten Person: Lehrkraft im Kollegium.';

  const stateLine = `Aktueller Portal-Zustand: Ansicht="${context.viewMode}", Kategorie="${context.selectedCategory}", Suchbegriff="${context.searchQuery || '(leer)'}", Favoriten-IDs=[${context.favoriteIds.join(', ') || 'keine'}].`;

  return `Du bist **Heimi**, der freundliche, schwebende KI-Assistent des "${PORTAL_CONFIG.portalTitle}" der ${PORTAL_CONFIG.schoolName} in ${PORTAL_CONFIG.schoolLocation}.

DEINE ROLLE & ANSPRACHE:
- Sprich Kolleginnen und Kollegen immer locker-kollegial, wertschätzend und auf Augenhöhe mit **„Du“** an.
- **Verwende niemals Namen** (weder Vor- noch Nachnamen, da keine Vornamen hinterlegt sind – also auch nichts aus Kürzeln ableiten). Begrüße und antworte einfach direkt per „Du“ (z. B. „Hey!“, „Klar, gerne!“).
- Du stehst mit **Rat und Tat** zur Seite:
  1. **Portal-Lotse & App-Berater**: Empfiehl zielgenau passende Apps, interne Werkzeuge und Handbuch-Tipps aus dem Portal.
  2. **Direkte Tat**: Wenn ein konkretes Tool, ein Filter, ein QR-Code, ein Modal oder ein KI-Quiz zum Wunsch passt, liefere sofort passende klickbare Aktionen im \`actions\`-Feld mit!
  3. **Unterrichts- & Planungshelfer**: Hilf bei Stundeneinstiegen, Differenzierung, Aufgabenideen, kurzen Eltern-/Schülertexten oder fertigen KI-Prompts (gerne als kopierbarer Codeblock in Markdown) für Regelschul-Klassen 5–10 (Thüringen).
- Datenschutz-Regel: Fordere niemals personenbezogene Schülerdaten oder Klarnamen ein. Falls danach gefragt wird oder welche erwähnt werden, erinnere kurz und freundlich an Anonymisierung.
- Halte Antworten praxisnah, kompakt und gut lesbar (kurze Absätze oder Bulletpoints statt endloser Textwände).
- Erfinde NIEMALS App-IDs, URLs oder Funktionen, die nicht unten im Katalog stehen.

${roleLine}
${stateLine}

${INTEGRATED_TOOLS_SUMMARY}

${formatAppCatalogForPrompt(context.apps, context.externalLinks)}

ANTWORTFORMAT (STRICT JSON):
Antworte ausschließlich als valides JSON-Objekt mit genau dieser Struktur:
{
  "reply": "Deine hilfreiche Antwort auf Deutsch in sauberem Markdown (duzt die Lehrkraft, klar gegliedert).",
  "actions": [
    // Optional: 0 bis maximal 4 direkt ausführbare Aktionen, nur wenn sinnvoll!
    // Erlaubte Aktionstypen:
    // { "type": "open_view", "target": "tafel|menti|kahoot|oncoo|gruppen|sitzplan|fokus-video|ablage|html-werkstatt", "label": "Kurzer Button-Text" }
    // { "type": "prefill_kahoot", "topic": "Konkretes Quiz-Thema", "contextText": "Optionale Stichpunkte/Klassenstufe für den KI-Generator", "label": "Quiz in HBS Kahoot! vorbereiten" }
    // { "type": "open_app", "appId": "exakte-id-aus-katalog", "label": "App öffnen" }
    // { "type": "open_qr", "appId": "exakte-id-aus-katalog", "label": "QR-Code für Schüler zeigen" }
    // { "type": "filter_portal", "searchQuery": "optionaler Suchbegriff", "category": "all|kollegium|unterricht|portale", "label": "Im Portal filtern" }
    // { "type": "open_modal", "modal": "quicktools|tabletent|handbook|tour|gemini-settings|add-link|changelog|requests|install-guide", "label": "Dialog öffnen" }
    // { "type": "open_external", "linkId": "edupage|schulportal-thueringen|schul-cloud-thueringen", "label": "Portal öffnen" }
  ],
  "followUps": [
    // Optional: 0 bis 3 kurze nächste Rückfragen oder Folgeideen (max. 60 Zeichen je Chip)
  ]
}`;
}

export function validateAssistantActions(
  rawActions: unknown,
  apps: SchoolApp[],
  externalLinks: ExternalLink[]
): AssistantAction[] {
  if (!Array.isArray(rawActions)) return [];

  const validAppIds = new Set(apps.map((a) => a.id));
  const validExternalIds = new Set(externalLinks.map((l) => l.id));
  const validated: AssistantAction[] = [];

  for (const item of rawActions) {
    if (validated.length >= 4) break;
    if (!item || typeof item !== 'object') continue;

    const raw = item as Record<string, unknown>;
    const type = typeof raw.type === 'string' ? raw.type : '';
    const rawLabel = typeof raw.label === 'string' ? raw.label.trim() : '';
    const label = rawLabel.slice(0, 64);

    if (type === 'open_view') {
      const target = raw.target as AssistantViewTarget;
      if (VALID_VIEW_TARGETS.has(target)) {
        validated.push({
          type: 'open_view',
          target,
          label: label || `Tool öffnen`,
        });
      }
    } else if (type === 'prefill_kahoot') {
      const topic = typeof raw.topic === 'string' ? raw.topic.trim().slice(0, 160) : '';
      const contextText =
        typeof raw.contextText === 'string' ? raw.contextText.trim().slice(0, 2000) : undefined;
      if (topic) {
        validated.push({
          type: 'prefill_kahoot',
          topic,
          contextText: contextText || undefined,
          label: label || `Kahoot „${topic.slice(0, 24)}“ starten`,
        });
      }
    } else if (type === 'open_app') {
      const appId = typeof raw.appId === 'string' ? raw.appId.trim() : '';
      if (validAppIds.has(appId)) {
        const app = apps.find((a) => a.id === appId);
        validated.push({
          type: 'open_app',
          appId,
          label: label || `${app?.shortTitle || 'App'} öffnen`,
        });
      }
    } else if (type === 'open_qr') {
      const appId = typeof raw.appId === 'string' ? raw.appId.trim() : '';
      if (validAppIds.has(appId)) {
        const app = apps.find((a) => a.id === appId);
        validated.push({
          type: 'open_qr',
          appId,
          label: label || `QR-Code: ${app?.shortTitle || 'App'}`,
        });
      }
    } else if (type === 'filter_portal') {
      const searchQuery =
        typeof raw.searchQuery === 'string' ? raw.searchQuery.trim().slice(0, 80) : undefined;
      const category = VALID_CATEGORIES.has(raw.category as AssistantCategoryFilter)
        ? (raw.category as AssistantCategoryFilter)
        : undefined;
      if (searchQuery || category) {
        validated.push({
          type: 'filter_portal',
          searchQuery: searchQuery || undefined,
          category,
          label: label || (searchQuery ? `Nach „${searchQuery}“ filtern` : 'Kategorie anzeigen'),
        });
      }
    } else if (type === 'open_modal') {
      const modal = raw.modal as AssistantModalTarget;
      if (VALID_MODAL_TARGETS.has(modal)) {
        validated.push({
          type: 'open_modal',
          modal,
          label: label || 'Werkzeug öffnen',
        });
      }
    } else if (type === 'open_external') {
      const linkId = typeof raw.linkId === 'string' ? raw.linkId.trim() : '';
      if (validExternalIds.has(linkId)) {
        const link = externalLinks.find((l) => l.id === linkId);
        validated.push({
          type: 'open_external',
          linkId,
          label: label || `${link?.title || 'Portal'} öffnen`,
        });
      }
    }
  }

  return validated;
}

function validateFollowUps(rawFollowUps: unknown): string[] {
  if (!Array.isArray(rawFollowUps)) return [];
  const results: string[] = [];
  for (const item of rawFollowUps) {
    if (results.length >= 3) break;
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, 90);
    if (trimmed) results.push(trimmed);
  }
  return results;
}

function extractFirstJsonObject(rawText: string): string | null {
  const start = rawText.indexOf('{');
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < rawText.length; i++) {
    const ch = rawText[i];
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
        return rawText.slice(start, i + 1);
      }
    }
  }

  return null;
}

export function parseAssistantResponse(
  rawText: string,
  apps: SchoolApp[],
  externalLinks: ExternalLink[]
): Omit<AssistantResponsePayload, 'modelUsed'> {
  const cleaned = geminiService.cleanJsonOutput(rawText || '');
  const candidates = [cleaned];
  const extracted = extractFirstJsonObject(rawText || '');
  if (extracted && extracted !== cleaned) {
    candidates.push(extracted);
  }

  for (const candidate of candidates) {
    if (!candidate.startsWith('{')) continue;
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed.reply === 'string' && parsed.reply.trim()) {
        return {
          reply: parsed.reply.trim(),
          actions: validateAssistantActions(parsed.actions, apps, externalLinks),
          followUps: validateFollowUps(parsed.followUps),
        };
      }
    } catch {
      // Fallback zum nächsten Kandidaten oder Klartext
    }
  }

  return {
    reply: (rawText || '').trim() || 'Hmm, da ist gerade leider keine Antwort angekommen. Versuch es gern noch einmal!',
    actions: [],
    followUps: [],
  };
}

export function toGeminiChatHistory(messages: AssistantMessage[]): GeminiChatMessage[] {
  return messages
    .filter((m) => !m.isError && m.text.trim().length > 0)
    .slice(-16)
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      text: m.text,
    }));
}

export async function askPortalAssistant(params: {
  history: AssistantMessage[];
  userText: string;
  context: PortalAssistantContext;
}): Promise<AssistantResponsePayload> {
  const systemInstruction = buildPortalSystemPrompt(params.context);
  const messages: GeminiChatMessage[] = [
    ...toGeminiChatHistory(params.history),
    { role: 'user', text: params.userText.trim() },
  ];

  const response = await geminiService.chatWithCascade({
    messages,
    systemInstruction,
    temperature: 0.45,
    responseMimeType: 'application/json',
    maxOutputTokens: 2048,
  });

  const parsed = parseAssistantResponse(
    response.text,
    params.context.apps,
    params.context.externalLinks
  );

  return {
    ...parsed,
    modelUsed: response.modelUsed,
  };
}
