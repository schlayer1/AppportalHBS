import { collection, getDocs } from 'firebase/firestore';
import { StorageSearchHit } from '../types/assistantTypes';
import { StorageFile, StorageFolder } from '../types/storageTypes';
import { getStorageFileAiReadability } from '../utils/assistantFileUtils';
import { getFileExtension } from '../utils/fileUtils';
import { db } from './firebase';
import {
  DEFAULT_SHARED_FOLDERS,
  getCachedFiles,
  getCachedFolders,
  setCachedFiles,
  setCachedFolders,
} from './storageFirestoreService';

const FOLDERS_COLLECTION = 'hbs_storage_folders';
const FILES_COLLECTION = 'hbs_storage_files';
const CACHE_TTL_MS = 600_000;

let inMemoryCache: {
  loadedAt: number;
  folders: StorageFolder[];
  files: StorageFile[];
} | null = null;

const STOPWORDS = new Set([
  'ich',
  'du',
  'er',
  'sie',
  'es',
  'wir',
  'ihr',
  'mir',
  'mich',
  'dir',
  'dich',
  'mein',
  'meine',
  'meiner',
  'meinen',
  'dein',
  'deine',
  'ein',
  'eine',
  'einen',
  'einem',
  'einer',
  'der',
  'die',
  'das',
  'dem',
  'den',
  'des',
  'und',
  'oder',
  'aber',
  'fuer',
  'fur',
  'für',
  'mit',
  'ohne',
  'auf',
  'aus',
  'bei',
  'von',
  'vom',
  'zum',
  'zur',
  'zu',
  'im',
  'in',
  'am',
  'an',
  'als',
  'wie',
  'was',
  'wer',
  'wo',
  'kannst',
  'kann',
  'koennen',
  'können',
  'moechte',
  'möchte',
  'will',
  'wollen',
  'bitte',
  'gerne',
  'sehr',
  'mal',
  'noch',
  'schon',
  'auch',
  'nur',
  'bauen',
  'erstellen',
  'machen',
  'oeffnen',
  'öffnen',
  'zeigen',
  'zeig',
  'suche',
  'suchen',
  'finde',
  'finden',
  'schau',
  'schauen',
  'sieh',
  'guck',
  'heimi',
  'kahoot',
  'quiz',
  'tafel',
  'digitale',
  'html',
  'werkstatt',
  'datei',
  'dateien',
  'ablage',
  'dateiablage',
  'speicher',
  'cloudflare',
  'ordner',
  'material',
  'materialien',
  'klasse',
  'unterricht',
  'thema',
]);

const STORAGE_INTENT_KEYWORDS = [
  'ablage',
  'dateiablage',
  'datei',
  'dateien',
  'ordner',
  'speicher',
  'cloudflare',
  'material',
  'materialpool',
  'arbeitsblatt',
  'pdf',
  'hochgeladen',
];

export function normalizeSearchText(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildSearchForms(raw: string): string[] {
  const aeForm = normalizeSearchText(raw);
  const plainUmlautForm = (raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return aeForm === plainUmlautForm ? [aeForm] : [aeForm, plainUmlautForm];
}

function isVisibleToTeacher(
  item: { isShared?: boolean; ownerId?: string },
  teacherId?: string
): boolean {
  if (item.isShared === true) return true;
  if (teacherId && item.ownerId === teacherId) return true;
  return false;
}

export async function loadVisibleStorageData(
  teacherId?: string,
  forceRefresh = false
): Promise<{ folders: StorageFolder[]; files: StorageFile[] }> {
  const now = Date.now();
  let rawFolders: StorageFolder[];
  let rawFiles: StorageFile[];

  if (!forceRefresh && inMemoryCache && now - inMemoryCache.loadedAt < CACHE_TTL_MS) {
    rawFolders = inMemoryCache.folders;
    rawFiles = inMemoryCache.files;
  } else if (db) {
    try {
      const [folderSnap, fileSnap] = await Promise.all([
        getDocs(collection(db, FOLDERS_COLLECTION)),
        getDocs(collection(db, FILES_COLLECTION)),
      ]);

      const fetchedFolders: StorageFolder[] = [];
      folderSnap.forEach((docSnap) => {
        fetchedFolders.push({
          id: docSnap.id,
          ...(docSnap.data() as Omit<StorageFolder, 'id'>),
        });
      });

      const fetchedFiles: StorageFile[] = [];
      fileSnap.forEach((docSnap) => {
        fetchedFiles.push({
          id: docSnap.id,
          ...(docSnap.data() as Omit<StorageFile, 'id'>),
        });
      });

      rawFolders = fetchedFolders.length > 0 ? fetchedFolders : DEFAULT_SHARED_FOLDERS;
      rawFiles = fetchedFiles;

      setCachedFolders(rawFolders);
      setCachedFiles(rawFiles);
      inMemoryCache = { loadedAt: now, folders: rawFolders, files: rawFiles };
    } catch {
      rawFolders = getCachedFolders();
      rawFiles = getCachedFiles();
    }
  } else {
    rawFolders = getCachedFolders();
    rawFiles = getCachedFiles();
  }

  return {
    folders: rawFolders.filter((f) => isVisibleToTeacher(f, teacherId)),
    files: rawFiles.filter((f) => isVisibleToTeacher(f, teacherId)),
  };
}

export function buildFolderPathMap(folders: StorageFolder[]): Map<string, string> {
  const byId = new Map<string, StorageFolder>();
  for (const f of folders) {
    byId.set(f.id, f);
  }

  const pathMap = new Map<string, string>();
  for (const folder of folders) {
    const parts: string[] = [];
    const visited = new Set<string>();
    let current: StorageFolder | undefined = folder;

    while (current && !visited.has(current.id)) {
      visited.add(current.id);
      parts.unshift(current.name);
      current = current.parentId ? byId.get(current.parentId) : undefined;
    }

    pathMap.set(folder.id, parts.join(' / '));
  }

  return pathMap;
}

export function extractSearchKeywords(queryText: string): string[] {
  const forms = buildSearchForms(queryText);
  const tokens = new Set<string>();
  for (const form of forms) {
    for (const part of form.split(' ')) {
      if (part.length >= 2 && !STOPWORDS.has(part)) {
        tokens.add(part);
      }
    }
  }
  return Array.from(tokens);
}

export function scoreAndFilterVisibleFiles(
  queryText: string,
  folders: StorageFolder[],
  files: StorageFile[],
  limit = 8
): StorageSearchHit[] {
  if (files.length === 0) return [];

  const folderPaths = buildFolderPathMap(folders);
  const keywords = extractSearchKeywords(queryText);
  const normalizedQuery = normalizeSearchText(queryText);
  const hasExplicitStorageIntent = STORAGE_INTENT_KEYWORDS.some((kw) =>
    normalizedQuery.includes(kw)
  );

  const toHit = (file: StorageFile): StorageSearchHit => {
    const ext = (file.fileExtension || getFileExtension(file.name)).toLowerCase();
    const scope = file.isShared ? 'Kollegiums-Austausch' : 'Mein Speicher';
    const folderPath = file.folderId ? folderPaths.get(file.folderId) || scope : scope;

    return {
      id: file.id,
      name: file.name,
      folderPath,
      scope,
      subject: file.subject,
      grade: file.grade,
      extension: ext,
      mimeType: file.mimeType,
      fileSize: file.fileSize,
      r2Key: file.r2Key,
      description: file.description,
      tags: file.tags,
      readableByAi: getStorageFileAiReadability(file),
    };
  };

  if (keywords.length > 0) {
    const scored: Array<{ file: StorageFile; score: number }> = [];

    for (const file of files) {
      const folderPath = file.folderId ? folderPaths.get(file.folderId) || '' : '';
      const nameForms = buildSearchForms(file.name);
      const folderForms = buildSearchForms(folderPath);
      const tagsForms = buildSearchForms((file.tags || []).join(' '));
      const subjectForms = buildSearchForms(file.subject || '');
      const descForms = buildSearchForms(file.description || '');
      const gradeForms = buildSearchForms(file.grade || '');

      let score = 0;
      for (const kw of keywords) {
        if (nameForms.some((f) => f.includes(kw))) score += 5;
        if (folderForms.some((f) => f.includes(kw))) score += 4;
        if (tagsForms.some((f) => f.includes(kw))) score += 4;
        if (subjectForms.some((f) => f.includes(kw))) score += 3;
        if (descForms.some((f) => f.includes(kw))) score += 2;
        if (gradeForms.some((f) => f.includes(kw))) score += 2;
      }

      if (score > 0) {
        scored.push({ file, score });
      }
    }

    if (scored.length > 0) {
      scored.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return (b.file.updatedAt || 0) - (a.file.updatedAt || 0);
      });
      return scored.slice(0, limit).map((s) => toHit(s.file));
    }
  }

  if (hasExplicitStorageIntent) {
    return [...files]
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .slice(0, limit)
      .map(toHit);
  }

  return [];
}

export async function searchVisibleStorage(
  queryText: string,
  teacherId?: string,
  limit = 8
): Promise<StorageSearchHit[]> {
  const { folders, files } = await loadVisibleStorageData(teacherId);
  return scoreAndFilterVisibleFiles(queryText, folders, files, limit);
}

export async function getVisibleStorageFileById(
  fileId: string,
  teacherId?: string
): Promise<StorageFile | null> {
  const { files } = await loadVisibleStorageData(teacherId);
  return files.find((f) => f.id === fileId) || null;
}

export function clearStorageSearchCache(): void {
  inMemoryCache = null;
}
