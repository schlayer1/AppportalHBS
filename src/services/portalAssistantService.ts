import { ExternalLink, PORTAL_CONFIG, SchoolApp } from '../config/apps';
import {
  AssistantAction,
  AssistantAttachment,
  AssistantCategoryFilter,
  AssistantHtmlGoal,
  AssistantMessage,
  AssistantModalTarget,
  AssistantViewTarget,
  StorageSearchHit,
} from '../types/assistantTypes';
import { GeminiChatMessage, GeminiInlineAttachment, geminiService } from './geminiService';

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

const VALID_HTML_GOALS: ReadonlySet<AssistantHtmlGoal> = new Set([
  'einstieg',
  'erarbeitung',
  'uebung',
  'sicherung',
  'orga',
]);

export interface PortalAssistantContext {
  isAdmin?: boolean;
  viewMode: string;
  selectedCategory: string;
  searchQuery: string;
  favoriteIds: string[];
  apps: SchoolApp[];
  externalLinks: ExternalLink[];
  storageHits?: StorageSearchHit[];
  attachedFilesMeta?: Array<{
    name: string;
    kind: 'image' | 'pdf' | 'text';
    sourceStorageFileId?: string;
  }>;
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

function formatStorageHitsForPrompt(hits?: StorageSearchHit[]): string {
  if (!hits || hits.length === 0) return '';
  const lines = hits.map((h) => {
    const meta = [
      `id="${h.id}"`,
      `Name="${h.name}"`,
      `Bereich="${h.scope}"`,
      `Ordner="${h.folderPath}"`,
      `Typ=.${h.extension}`,
      h.subject ? `Fach="${h.subject}"` : '',
      h.grade ? `Klasse="${h.grade}"` : '',
      h.tags?.length ? `Tags=[${h.tags.join(', ')}]` : '',
      h.description ? `Beschreibung="${h.description.slice(0, 120)}"` : '',
      `kiLesbar=${h.readableByAi ? 'ja' : 'nein'}`,
    ]
      .filter(Boolean)
      .join(' | ');
    return `- ${meta}`;
  });
  return [
    'GEFUNDENE DATEIEN IN DER CLOUDFLARE-R2-DATEIABLAGE (nur sichtbare Dateien dieser Lehrkraft / Kollegiums-Austausch):',
    ...lines,
  ].join('\n');
}

function formatAttachedMetaForPrompt(
  attached?: Array<{ name: string; kind: 'image' | 'pdf' | 'text'; sourceStorageFileId?: string }>
): string {
  if (!attached || attached.length === 0) return '';
  const list = attached
    .map(
      (a) =>
        `- "${a.name}" (${a.kind}${a.sourceStorageFileId ? `, storageFileId="${a.sourceStorageFileId}"` : ', lokaler Upload'})`
    )
    .join('\n');
  return `IN DIESER NACHRICHT ANGEHÄNGTE DATEIEN/FOTOS (direkt auswertbar!):\n${list}`;
}

export function buildPortalSystemPrompt(context: PortalAssistantContext): string {
  const roleLine = context.isAdmin
    ? 'Rolle der angemeldeten Person: Lehrkraft (mit Admin-Rechten).'
    : 'Rolle der angemeldeten Person: Lehrkraft im Kollegium.';

  const stateLine = `Aktueller Portal-Zustand: Ansicht="${context.viewMode}", Kategorie="${context.selectedCategory}", Suchbegriff="${context.searchQuery || '(leer)'}", Favoriten-IDs=[${context.favoriteIds.join(', ') || 'keine'}].`;
  const storageSection = formatStorageHitsForPrompt(context.storageHits);
  const attachedSection = formatAttachedMetaForPrompt(context.attachedFilesMeta);

  return `Du bist **Heimi**, der freundliche, schwebende KI-Assistent des "${PORTAL_CONFIG.portalTitle}" der ${PORTAL_CONFIG.schoolName} in ${PORTAL_CONFIG.schoolLocation}.

DEINE ROLLE & ANSPRACHE:
- Sprich Kolleginnen und Kollegen immer locker-kollegial, wertschätzend und auf Augenhöhe mit **„Du“** an.
- **Verwende niemals Namen** (weder Vor- noch Nachnamen, da keine Vornamen hinterlegt sind – also auch nichts aus Kürzeln ableiten). Begrüße und antworte einfach direkt per „Du“ (z. B. „Hey!“, „Klar, gerne!“).
- Du stehst mit **Rat und Tat** zur Seite:
  1. **Portal-Lotse & App-Berater**: Empfiehl zielgenau passende Apps, interne Werkzeuge und Handbuch-Tipps aus dem Portal.
  2. **Direkte Tat**: Liefere passende klickbare Aktionen im \`actions\`-Feld mit – für Apps, Filter, QR-Codes, **HBS Kahoot!**, **Digitale Tafel** und **HTML-Werkstatt**!
  3. **Dateiablage-Lotse & Material-Auswerter**:
     - Wenn unten unter „GEFUNDENE DATEIEN IN DER CLOUDFLARE-R2-DATEIABLAGE“ passende Treffer stehen: Erwähne sie konkret (mit Ordner & Bereich), behaupte aber NIEMALS, ihren Inhalt schon zu kennen, solange sie nicht angehängt sind! Biete stattdessen pro passendem Treffer mit \`kiLesbar=ja\` einen \`attach_storage_file\`-Button an (z. B. mit \`followUpPrompt\`, der zum Wunsch des Nutzers passt). Bei Bild- oder PDF-Treffern kannst du zusätzlich einen \`send_to_board\`-Button (\`widgetType: "image"\` oder \`"pdf"\` mit \`storageFileId\`) anbieten.
     - Wenn unten „ANGEHÄNGTE DATEIEN/FOTOS“ stehen: Werte den Inhalt des Fotos, PDFs oder Textes präzise aus!
       • Für **Kahoot**: Extrahiere die wichtigsten Fakten, Begriffe, Daten und Zusammenhänge direkt in \`prefill_kahoot\` (\`topic\`, detailliertes \`contextText\`, passendes \`subject\` und \`grade\`).
       • Für die **Digitale Tafel**: Biete bei Aufgaben, Tafelanschrieben oder Checklisten \`send_to_board\` (\`widgetType: "text"\` oder \`"checklist"\`) an; bei hochgeladenen Fotos (\`kind: "image"\`) kannst du zusätzlich \`send_to_board\` mit \`widgetType: "image"\` und \`useAttachedImage: true\` (bzw. bei Ablage-Dateien \`storageFileId\`) anbieten!
       • Für die **HTML-Werkstatt**: Wenn eine interaktive Übung / Klappkarte / Zuordnung / Mini-Quiz gewünscht wird, liefere einen vollständigen, eigenständigen HTML+CSS+optional-Vanilla-JS-Baustein für den \`<body>\`-Bereich in \`prefill_html_werkstatt.htmlCode\` (ohne externe CDN-Links, funktioniert komplett offline, sauber im HBS-Stil) plus \`subject\`, \`topic\`, \`grade\`, \`goal\`.
  4. **Unterrichts- & Planungshelfer**: Hilf bei Stundeneinstiegen, Differenzierung, Aufgabenideen oder fertigen Prompts für Regelschul-Klassen 5–10 (Thüringen).
- Datenschutz-Regel: Fordere niemals personenbezogene Schülerdaten oder Klarnamen ein. Falls welche in Dokumenten oder Fragen auftauchen, weise kurz auf Anonymisierung hin.
- Halte Antworten praxisnah, kompakt und gut lesbar.
- Erfinde NIEMALS App-IDs, Datei-IDs, URLs oder Funktionen, die nicht unten im Kontext stehen.

${roleLine}
${stateLine}

${storageSection ? `${storageSection}\n\n` : ''}${attachedSection ? `${attachedSection}\n\n` : ''}${INTEGRATED_TOOLS_SUMMARY}

${formatAppCatalogForPrompt(context.apps, context.externalLinks)}

ANTWORTFORMAT (STRICT JSON):
Antworte ausschließlich als valides JSON-Objekt mit genau dieser Struktur:
{
  "reply": "Deine hilfreiche Antwort auf Deutsch in sauberem Markdown (duzt die Lehrkraft, klar gegliedert).",
  "actions": [
    // Optional: 0 bis maximal 5 direkt ausführbare Aktionen, nur wenn sinnvoll!
    // Erlaubte Aktionstypen:
    // { "type": "open_view", "target": "tafel|menti|kahoot|oncoo|gruppen|sitzplan|fokus-video|ablage|html-werkstatt", "label": "Kurzer Button-Text" }
    // { "type": "prefill_kahoot", "topic": "Konkretes Quiz-Thema", "contextText": "Extrahierte Fakten/Stichpunkte aus Datei oder Gespräch", "subject": "z.B. Geschichte", "grade": "z.B. Klasse 6", "label": "In HBS Kahoot! vorbereiten" }
    // { "type": "attach_storage_file", "fileId": "exakte-id-aus-gefundene-dateien", "followUpPrompt": "Lies diese Datei aus und bereite passende Fakten/Aktionen vor", "label": "Datei auslesen & nutzen" }
    // { "type": "send_to_board", "widgetType": "text|checklist|image|pdf", "title": "Kurzer Widget-Titel", "noteText": "Text bei widgetType=text", "checklistItems": ["Punkt 1", "Punkt 2"], "storageFileId": "id-bei-ablage-bild-oder-pdf", "useAttachedImage": true, "label": "Auf Digitale Tafel legen" }
    // { "type": "prefill_html_werkstatt", "htmlCode": "<div>...</div><script>...</script>", "subject": "Fach", "topic": "Thema", "grade": "Kl. 5/6|Kl. 7/8|Kl. 9/10", "goal": "einstieg|erarbeitung|uebung|sicherung|orga", "label": "In HTML-Werkstatt öffnen" }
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
  externalLinks: ExternalLink[],
  storageHits: StorageSearchHit[] = [],
  hasAttachedImage = false
): AssistantAction[] {
  if (!Array.isArray(rawActions)) return [];

  const validAppIds = new Set(apps.map((a) => a.id));
  const validExternalIds = new Set(externalLinks.map((l) => l.id));
  const storageById = new Map(storageHits.map((h) => [h.id, h]));
  const validated: AssistantAction[] = [];

  for (const item of rawActions) {
    if (validated.length >= 5) break;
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
        typeof raw.contextText === 'string' ? raw.contextText.trim().slice(0, 8000) : undefined;
      const subject =
        typeof raw.subject === 'string' ? raw.subject.trim().slice(0, 60) : undefined;
      const grade = typeof raw.grade === 'string' ? raw.grade.trim().slice(0, 40) : undefined;
      if (topic) {
        validated.push({
          type: 'prefill_kahoot',
          topic,
          contextText: contextText || undefined,
          subject: subject || undefined,
          grade: grade || undefined,
          label: label || `Kahoot „${topic.slice(0, 24)}“ starten`,
        });
      }
    } else if (type === 'attach_storage_file') {
      const fileId = typeof raw.fileId === 'string' ? raw.fileId.trim() : '';
      const hit = storageById.get(fileId);
      if (hit && hit.readableByAi) {
        const followUpPrompt =
          typeof raw.followUpPrompt === 'string'
            ? raw.followUpPrompt.trim().slice(0, 500)
            : undefined;
        validated.push({
          type: 'attach_storage_file',
          fileId,
          followUpPrompt: followUpPrompt || undefined,
          label: label || `„${hit.name.slice(0, 26)}“ auslesen`,
        });
      }
    } else if (type === 'send_to_board') {
      const widgetType = raw.widgetType;
      const title =
        typeof raw.title === 'string' && raw.title.trim()
          ? raw.title.trim().slice(0, 60)
          : 'Tafel-Beitrag';

      if (widgetType === 'text') {
        const noteText =
          typeof raw.noteText === 'string' ? raw.noteText.trim().slice(0, 4000) : '';
        if (noteText) {
          validated.push({
            type: 'send_to_board',
            widgetType: 'text',
            title,
            noteText,
            label: label || 'Auf Digitale Tafel legen',
          });
        }
      } else if (widgetType === 'checklist') {
        const items = Array.isArray(raw.checklistItems)
          ? raw.checklistItems
              .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
              .map((x) => x.trim().slice(0, 200))
              .slice(0, 20)
          : [];
        if (items.length > 0) {
          validated.push({
            type: 'send_to_board',
            widgetType: 'checklist',
            title,
            checklistItems: items,
            label: label || 'Als Checkliste auf Tafel legen',
          });
        }
      } else if (widgetType === 'image') {
        const storageFileId =
          typeof raw.storageFileId === 'string' ? raw.storageFileId.trim() : '';
        const storageHit = storageFileId ? storageById.get(storageFileId) : undefined;
        const isStorageImage = Boolean(
          storageHit && ['png', 'jpg', 'jpeg', 'webp'].includes(storageHit.extension)
        );
        const useAttachedImage = Boolean(raw.useAttachedImage && hasAttachedImage);
        if (isStorageImage || useAttachedImage) {
          validated.push({
            type: 'send_to_board',
            widgetType: 'image',
            title,
            storageFileId: isStorageImage ? storageFileId : undefined,
            useAttachedImage: useAttachedImage || undefined,
            label: label || 'Bild auf Digitale Tafel legen',
          });
        }
      } else if (widgetType === 'pdf') {
        const storageFileId =
          typeof raw.storageFileId === 'string' ? raw.storageFileId.trim() : '';
        const storageHit = storageFileId ? storageById.get(storageFileId) : undefined;
        if (storageHit && storageHit.extension === 'pdf') {
          validated.push({
            type: 'send_to_board',
            widgetType: 'pdf',
            title,
            storageFileId,
            label: label || `PDF auf Tafel legen`,
          });
        }
      }
    } else if (type === 'prefill_html_werkstatt') {
      const htmlCode =
        typeof raw.htmlCode === 'string' ? raw.htmlCode.trim().slice(0, 25000) : undefined;
      const subject =
        typeof raw.subject === 'string' ? raw.subject.trim().slice(0, 60) : undefined;
      const topic = typeof raw.topic === 'string' ? raw.topic.trim().slice(0, 160) : undefined;
      const grade = typeof raw.grade === 'string' ? raw.grade.trim().slice(0, 60) : undefined;
      const goal = VALID_HTML_GOALS.has(raw.goal as AssistantHtmlGoal)
        ? (raw.goal as AssistantHtmlGoal)
        : undefined;
      if (htmlCode || topic || subject) {
        validated.push({
          type: 'prefill_html_werkstatt',
          htmlCode: htmlCode || undefined,
          subject: subject || undefined,
          topic: topic || undefined,
          grade: grade || undefined,
          goal,
          label: label || 'In HTML-Werkstatt öffnen',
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
  externalLinks: ExternalLink[],
  storageHits: StorageSearchHit[] = [],
  hasAttachedImage = false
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
          actions: validateAssistantActions(
            parsed.actions,
            apps,
            externalLinks,
            storageHits,
            hasAttachedImage
          ),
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
  attachments?: AssistantAttachment[];
  context: PortalAssistantContext;
}): Promise<AssistantResponsePayload> {
  const attachments = params.attachments || [];
  const attachedFilesMeta = attachments.map((a) => ({
    name: a.name,
    kind: a.kind,
    sourceStorageFileId: a.sourceStorageFileId,
  }));

  const contextWithMeta: PortalAssistantContext = {
    ...params.context,
    attachedFilesMeta:
      attachedFilesMeta.length > 0 ? attachedFilesMeta : params.context.attachedFilesMeta,
  };

  const systemInstruction = buildPortalSystemPrompt(contextWithMeta);

  const textAttachmentsBlock = attachments
    .filter((a) => a.kind === 'text' && a.textContent)
    .map((a) => `[Angehängte Textdatei: ${a.name}]\n${a.textContent}`)
    .join('\n\n');

  const combinedUserText = [params.userText.trim(), textAttachmentsBlock]
    .filter(Boolean)
    .join('\n\n');

  const inlineAttachments: GeminiInlineAttachment[] = attachments
    .filter((a) => (a.kind === 'image' || a.kind === 'pdf') && a.base64)
    .map((a) => ({
      mimeType: a.mimeType,
      data: a.base64!,
    }));

  const messages: GeminiChatMessage[] = [
    ...toGeminiChatHistory(params.history),
    {
      role: 'user',
      text: combinedUserText || 'Bitte analysiere die angehängte Datei und schlage passende Aktionen vor.',
    },
  ];

  const response = await geminiService.chatWithCascade({
    messages,
    attachments: inlineAttachments.length > 0 ? inlineAttachments : undefined,
    systemInstruction,
    temperature: 0.4,
    responseMimeType: 'application/json',
    maxOutputTokens: 4096,
  });

  const hasAttachedImage = attachments.some((a) => a.kind === 'image' && Boolean(a.previewDataUrl));

  const parsed = parseAssistantResponse(
    response.text,
    params.context.apps,
    params.context.externalLinks,
    params.context.storageHits || [],
    hasAttachedImage
  );

  return {
    ...parsed,
    modelUsed: response.modelUsed,
  };
}
