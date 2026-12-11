/**
 * Cloudflare Web Analytics & Geräteübergreifende Schul-Nutzungsmetriken für das HBS App-Portal
 * - Cloudflare Web Analytics: 100 % cookie-freie Seitenreichweite & Edge-Latenz-Diagnose
 * - Firestore Portal-Telemetrie: Geräte- & nutzerübergreifende Auswertung im Adminbereich
 */

import { SCHOOL_APPS, EXTERNAL_LINKS } from '../config/apps';
import { CustomUserApp, formatTeacherName } from '../types/user';
import {
  recordToolLaunchToCloud,
  migrateLegacyLocalToolStatsToCloud,
} from './firebase';

export const CF_ANALYTICS_TOKEN_STORAGE_KEY = 'hbs_cf_analytics_token';
export const APP_LAUNCH_STATS_STORAGE_KEY = 'hbs_app_launch_stats_v2';
export const APP_LAUNCH_MIGRATED_KEY = 'hbs_app_launch_stats_v2_migrated';

// Standard-Token aus Umgebungsvariablen (falls konfiguriert)
export const DEFAULT_CF_TOKEN = (import.meta as any).env?.VITE_CF_ANALYTICS_TOKEN || '';

export interface ToolLaunchActor {
  userId?: string;
  userName?: string;
}

const TOOL_ID_ALIASES: Record<string, string> = {
  tafel: 'digitale-tafel',
  menti: 'menti-hbs',
  kahoot: 'kahoot-hbs',
  oncoo: 'hbs-oncoo',
  gruppen: 'hbs-gruppen-qr',
  sitzplan: 'hbs-sitzplan',
  ablage: 'schul-ablage',
  files: 'schul-ablage',
  handbuch: 'kollegiums-handbuch',
  tipswitch: 'tip-matching',
};

const LAUNCH_DEDUP_WINDOW_MS = 1500;
const recentLaunchTimestamps = new Map<string, number>();
let legacyMigrationPromise: Promise<void> | null = null;

/**
 * Normalisiert interne Hash-/View-IDs auf kanonische App-IDs aus SCHOOL_APPS / EXTERNAL_LINKS
 */
export function normalizeToolId(rawAppId: string): string {
  const cleaned = String(rawAppId || '').trim();
  if (!cleaned) return 'unknown';
  return TOOL_ID_ALIASES[cleaned] || cleaned;
}

/**
 * Ermittelt den aktuellen Nutzerkontext (explizit übergeben oder aus dem aktiven Login-Status)
 */
function resolveLaunchActor(actor?: ToolLaunchActor): { userId: string; userName: string } {
  if (actor?.userId && actor?.userName) {
    return { userId: actor.userId, userName: actor.userName };
  }

  if (typeof window !== 'undefined') {
    try {
      const savedUserRaw = localStorage.getItem('hbs_current_portal_user_v1');
      if (savedUserRaw) {
        const parsed = JSON.parse(savedUserRaw);
        if (parsed?.id) {
          return {
            userId: String(parsed.id),
            userName: formatTeacherName(parsed) || parsed.name || 'Kollege',
          };
        }
      }
      if (localStorage.getItem('hbs_guest_portal_mode_v1') === 'true') {
        return { userId: 'guest', userName: 'Tafel-Gast' };
      }
    } catch {
      // ignore storage read errors
    }
  }

  return {
    userId: actor?.userId || 'unbekannt',
    userName: actor?.userName || 'Unbekannt',
  };
}

/**
 * Löst Anzeigename & Kategorie eines Tools anhand der kanonischen ID auf
 */
export function resolveToolDisplayInfo(
  toolId: string,
  customApps: CustomUserApp[] = []
): { id: string; title: string; categoryLabel: string } {
  const canonicalId = normalizeToolId(toolId);

  const schoolApp = SCHOOL_APPS.find((a) => a.id === canonicalId);
  if (schoolApp) {
    const categoryLabel =
      schoolApp.category === 'unterricht'
        ? 'Unterricht'
        : schoolApp.category === 'verwaltung'
          ? 'Verwaltung'
          : 'Kollegium';
    return { id: canonicalId, title: schoolApp.shortTitle || schoolApp.title, categoryLabel };
  }

  const extLink = EXTERNAL_LINKS.find((l) => l.id === canonicalId);
  if (extLink) {
    return { id: canonicalId, title: `${extLink.title} (${extLink.subtitle.split(',')[0]})`, categoryLabel: 'Schulportal' };
  }

  if (canonicalId === 'fokus-video') {
    return { id: canonicalId, title: 'Fokus-Video', categoryLabel: 'Unterricht' };
  }

  const customApp = customApps.find((c) => c.id === canonicalId);
  if (customApp) {
    return { id: canonicalId, title: customApp.title, categoryLabel: 'Eigener Link' };
  }

  if (canonicalId.startsWith('custom-')) {
    return { id: canonicalId, title: 'Persönlicher Kollegiums-Link', categoryLabel: 'Eigener Link' };
  }

  return { id: canonicalId, title: canonicalId, categoryLabel: 'Tool' };
}

/**
 * Holt den gespeicherten Cloudflare Analytics Beacon Token
 */
export function getCloudflareAnalyticsToken(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(CF_ANALYTICS_TOKEN_STORAGE_KEY) || DEFAULT_CF_TOKEN;
}

/**
 * Speichert einen neuen Cloudflare Analytics Beacon Token
 */
export function setCloudflareAnalyticsToken(token: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = token.trim();
  if (trimmed) {
    localStorage.setItem(CF_ANALYTICS_TOKEN_STORAGE_KEY, trimmed);
    initCloudflareWebAnalytics(trimmed);
  } else {
    localStorage.removeItem(CF_ANALYTICS_TOKEN_STORAGE_KEY);
  }
}

/**
 * Initialisiert das offizielle Cloudflare Web Analytics Beacon-Skript
 * mit aktiviertem SPA-Modus (Single Page Application für #tafel, #menti, etc.)
 */
export function initCloudflareWebAnalytics(overrideToken?: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  const token = overrideToken || getCloudflareAnalyticsToken();
  if (!token) return false;

  const EXISTING_BEACON_ID = 'cf-web-analytics-beacon';
  const existing = document.getElementById(EXISTING_BEACON_ID);
  if (existing) {
    existing.remove(); // Re-initialisieren bei Token-Wechsel
  }

  try {
    const script = document.createElement('script');
    script.id = EXISTING_BEACON_ID;
    script.defer = true;
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    script.setAttribute(
      'data-cf-beacon',
      JSON.stringify({
        token,
        spa: true // Erkennt virtuelle Routenwechsel (#tafel, #menti, #kahoot, #ablage)
      })
    );
    document.head.appendChild(script);
    return true;
  } catch (err) {
    console.warn('Cloudflare Web Analytics Beacon konnte nicht geladen werden:', err);
    return false;
  }
}

/**
 * Überträgt einmalig bestehende lokale Tool-Altdaten (hbs_app_launch_stats_v2)
 * in die globale Firestore-Statistik, damit bisherige Nutzungswerte erhalten bleiben.
 */
export async function migrateLegacyAppStatsIfNeeded(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (legacyMigrationPromise) return legacyMigrationPromise;

  legacyMigrationPromise = (async () => {
    try {
      if (localStorage.getItem(APP_LAUNCH_MIGRATED_KEY) === 'true') return;
      const raw = localStorage.getItem(APP_LAUNCH_STATS_STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(APP_LAUNCH_MIGRATED_KEY, 'true');
        return;
      }

      const parsed = JSON.parse(raw);
      const rawApps: Record<string, number> =
        parsed && typeof parsed === 'object' && parsed.apps && typeof parsed.apps === 'object'
          ? parsed.apps
          : {};

      const normalizedApps: Record<string, number> = {};
      Object.entries(rawApps).forEach(([appId, count]) => {
        if (typeof count !== 'number' || count <= 0) return;
        const canonicalId = normalizeToolId(appId);
        normalizedApps[canonicalId] = (normalizedApps[canonicalId] || 0) + count;
      });

      if (Object.keys(normalizedApps).length === 0) {
        localStorage.setItem(APP_LAUNCH_MIGRATED_KEY, 'true');
        return;
      }

      const ok = await migrateLegacyLocalToolStatsToCloud(normalizedApps);
      if (ok) {
        localStorage.setItem(APP_LAUNCH_MIGRATED_KEY, 'true');
      }
    } catch (e) {
      console.warn('Fehler bei der Migration lokaler App-Altdaten:', e);
    } finally {
      legacyMigrationPromise = null;
    }
  })();

  return legacyMigrationPromise;
}

/**
 * Registriert den Start einer Schul-App geräte- und nutzerübergreifend in Firestore
 * (inkl. lokalem Backup und Schutz gegen Doppelzählungen im 1,5s-Fenster).
 */
export function recordAppLaunch(appId: string, actor?: ToolLaunchActor): void {
  if (typeof window === 'undefined') return;

  const canonicalId = normalizeToolId(appId);
  if (!canonicalId || canonicalId === 'unknown') return;

  const resolvedActor = resolveLaunchActor(actor);
  const dedupKey = `${resolvedActor.userId}::${canonicalId}`;
  const now = Date.now();
  const lastRecorded = recentLaunchTimestamps.get(dedupKey) || 0;
  if (now - lastRecorded < LAUNCH_DEDUP_WINDOW_MS) {
    return;
  }
  recentLaunchTimestamps.set(dedupKey, now);

  // Lokales Backup weiterhin aktualisieren
  try {
    const raw = localStorage.getItem(APP_LAUNCH_STATS_STORAGE_KEY);
    const data: { total: number; apps: Record<string, number> } = raw
      ? JSON.parse(raw)
      : { total: 0, apps: {} };

    data.total = (data.total || 0) + 1;
    data.apps[canonicalId] = (data.apps[canonicalId] || 0) + 1;

    localStorage.setItem(APP_LAUNCH_STATS_STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('Fehler beim lokalen Aufzeichnen des App-Starts:', e);
  }

  // Geräte- & nutzerübergreifend in Firestore speichern
  void recordToolLaunchToCloud({
    toolId: canonicalId,
    userId: resolvedActor.userId,
    userName: resolvedActor.userName,
  });
}

/**
 * Holt lokale Backup-App-Nutzungsstatistiken (primär wird im Adminbereich Firestore genutzt)
 */
export function getAppLaunchStats(): { total: number; apps: Record<string, number> } {
  if (typeof window === 'undefined') return { total: 0, apps: {} };
  try {
    const raw = localStorage.getItem(APP_LAUNCH_STATS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.total === 'number' && parsed.apps) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Fehler beim Lesen der App-Statistiken:', e);
  }
  return { total: 0, apps: {} };
}

/**
 * Setzt die lokale App-Statistik zurück
 */
export function resetAppLaunchStats(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(APP_LAUNCH_STATS_STORAGE_KEY);
  localStorage.setItem(APP_LAUNCH_MIGRATED_KEY, 'true');
}

/**
 * Misst die Netzwerk-Latenz zur Cloudflare / Vercel Edge in Millisekunden
 */
export async function measureEdgeLatency(): Promise<number> {
  const start = performance.now();
  try {
    await fetch('/favicon-32x32.png', { method: 'HEAD', cache: 'no-store' });
    const duration = Math.round(performance.now() - start);
    return duration;
  } catch {
    return Math.round(performance.now() - start);
  }
}

/**
 * Ermittelt das aktuelle Client-Gerät (Smartboard, iPad, iMac, Smartphone)
 */
export function detectClientEnvironment(): {
  deviceType: 'Smartboard / Großbild' | 'iPad / Tablet' | 'Desktop / Laptop' | 'Smartphone';
  os: string;
  browser: string;
  resolution: string;
  pixelRatio: number;
} {
  if (typeof window === 'undefined') {
    return {
      deviceType: 'Desktop / Laptop',
      os: 'Unbekannt',
      browser: 'Unbekannt',
      resolution: '1920 × 1080',
      pixelRatio: 1
    };
  }

  const ua = navigator.userAgent;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const pixelRatio = window.devicePixelRatio || 1;

  // OS Detection
  let os = 'Unbekannt';
  if (/Macintosh|Mac OS X/i.test(ua)) os = 'macOS';
  else if (/iPad|iPhone|iPod/i.test(ua)) os = 'iOS / iPadOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Linux/i.test(ua)) os = 'Linux';

  // Browser Detection
  let browser = 'Unbekannt';
  if (/Edg/i.test(ua)) browser = 'Microsoft Edge';
  else if (/Chrome|CriOS/i.test(ua)) browser = 'Google Chrome';
  else if (/Firefox|FxiOS/i.test(ua)) browser = 'Mozilla Firefox';
  else if (/Safari/i.test(ua)) browser = 'Apple Safari';

  // Device Category
  let deviceType: 'Smartboard / Großbild' | 'iPad / Tablet' | 'Desktop / Laptop' | 'Smartphone' = 'Desktop / Laptop';
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  if (w >= 2000 && isTouch) {
    deviceType = 'Smartboard / Großbild';
  } else if (/iPad|Tablet/i.test(ua) || (isTouch && w >= 600 && w <= 1366)) {
    deviceType = 'iPad / Tablet';
  } else if (/Mobile|iPhone|Android.*Mobile/i.test(ua) || (isTouch && w < 600)) {
    deviceType = 'Smartphone';
  } else {
    deviceType = 'Desktop / Laptop';
  }

  return {
    deviceType,
    os,
    browser,
    resolution: `${w} × ${h}`,
    pixelRatio
  };
}
