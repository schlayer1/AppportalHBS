const BOARD_DECK_STORAGE_KEY = 'hbs_board_deck_v1';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function appendWidgetToFirstScreen(widgetFactory: (maxZ: number, offset: number) => Record<string, any>): void {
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

    widgets.push(widgetFactory(maxZ, offset));
    screens[0] = { ...firstScreen, widgets };
    localStorage.setItem(BOARD_DECK_STORAGE_KEY, JSON.stringify(screens));
  } catch (err) {
    console.warn('Konnte Widget nicht im Tafel-Speicher ablegen:', err);
  }
}

export function sendTextWidgetToBoard(options: {
  title: string;
  noteText?: string;
  mode?: 'text' | 'checklist';
  checklistItems?: string[];
}): void {
  const mode = options.mode === 'checklist' && options.checklistItems?.length ? 'checklist' : 'text';
  const noteText = (options.noteText || '').trim();
  const noteHtml = escapeHtml(noteText).replace(/\n/g, '<br/>');
  const checklist = (options.checklistItems || [])
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item, idx) => ({
      id: `heimi-chk-${Date.now()}-${idx}`,
      text: item,
      done: false,
    }));

  appendWidgetToFirstScreen((maxZ, offset) => ({
    id: `w-heimi-text-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type: 'text',
    title: (options.title || 'Tafelnotiz').slice(0, 48),
    x: 48 + offset,
    y: 72 + offset,
    width: 460,
    height: 360,
    zIndex: maxZ + 1,
    isMinimized: false,
    data: {
      mode,
      fontSize: 'large',
      noteText,
      noteHtml,
      ...(checklist.length > 0 ? { checklist } : {}),
    },
  }));
}

export function sendImageWidgetToBoard(options: {
  title: string;
  imageUrl: string;
}): void {
  if (!options.imageUrl) return;
  appendWidgetToFirstScreen((maxZ, offset) => ({
    id: `w-heimi-img-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type: 'image',
    title: (options.title || 'Tafelbild').slice(0, 48),
    x: 64 + offset,
    y: 76 + offset,
    width: 520,
    height: 420,
    zIndex: maxZ + 1,
    isMinimized: false,
    data: {
      imageUrl: options.imageUrl,
      title: options.title,
    },
  }));
}

export function sendPdfWidgetToBoard(options: {
  title: string;
  pdfUrl: string;
  fileName: string;
}): void {
  if (!options.pdfUrl) return;
  appendWidgetToFirstScreen((maxZ, offset) => ({
    id: `w-heimi-pdf-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type: 'pdf',
    title: (options.title || options.fileName || 'Arbeitsblatt').slice(0, 48),
    x: 56 + offset,
    y: 68 + offset,
    width: 620,
    height: 520,
    zIndex: maxZ + 1,
    isMinimized: false,
    data: {
      pdfUrl: options.pdfUrl,
      fileName: options.fileName,
    },
  }));
}
