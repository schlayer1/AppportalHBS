import { AssistantAttachment } from '../types/assistantTypes';
import { StorageFile } from '../types/storageTypes';
import { getFileExtension } from './fileUtils';

export const MAX_ATTACHMENTS_PER_TURN = 3;
export const MAX_PDF_BYTES = Math.floor(2.8 * 1024 * 1024); // ~2.8 MB (passt mit Base64 sicher unter 4.5 MB Vercel-Limit)
export const MAX_STORAGE_AI_READ_BYTES = 3 * 1024 * 1024;
export const MAX_TEXT_CHARS = 16000;
export const MAX_IMAGE_EDGE_PX = 1800;
export const IMAGE_JPEG_QUALITY = 0.82;

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp']);
const TEXT_EXTENSIONS = new Set(['txt', 'md', 'csv']);

export function getStorageFileAiReadability(file: StorageFile): boolean {
  const ext = (file.fileExtension || getFileExtension(file.name)).toLowerCase();
  if (TEXT_EXTENSIONS.has(ext)) {
    return (file.fileSize || 0) <= MAX_STORAGE_AI_READ_BYTES;
  }
  if (ext === 'pdf' || IMAGE_EXTENSIONS.has(ext)) {
    return (file.fileSize || 0) <= MAX_STORAGE_AI_READ_BYTES;
  }
  return false;
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Datei konnte nicht gelesen werden.'));
      }
    };
    reader.onerror = () => reject(new Error('Fehler beim Lesen der Datei.'));
    reader.readAsDataURL(blob);
  });
}

function loadImageElementFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Bild konnte nicht dekodiert werden.'));
    };
    img.src = url;
  });
}

export async function compressImageBlobToJpeg(blob: Blob): Promise<{
  base64: string;
  previewDataUrl: string;
  sizeBytes: number;
}> {
  let width = 0;
  let height = 0;
  let source: CanvasImageSource | null = null;
  let bitmap: ImageBitmap | null = null;

  if (typeof createImageBitmap === 'function') {
    try {
      bitmap = await createImageBitmap(blob);
      width = bitmap.width;
      height = bitmap.height;
      source = bitmap;
    } catch {
      bitmap = null;
    }
  }

  if (!bitmap || !source) {
    const img = await loadImageElementFromBlob(blob);
    width = img.naturalWidth || img.width;
    height = img.naturalHeight || img.height;
    source = img;
  }

  const maxEdge = Math.max(width, height, 1);
  const scale = maxEdge > MAX_IMAGE_EDGE_PX ? MAX_IMAGE_EDGE_PX / maxEdge : 1;
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap?.close();
    throw new Error('Bildverarbeitung im Browser nicht verfügbar.');
  }

  // White background in case transparent PNG is converted to JPEG
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(source, 0, 0, targetW, targetH);
  bitmap?.close();

  const dataUrl = canvas.toDataURL('image/jpeg', IMAGE_JPEG_QUALITY);
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const sizeBytes = Math.round((base64.length * 3) / 4);

  return {
    base64,
    previewDataUrl: dataUrl,
    sizeBytes,
  };
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteChars = atob(base64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  return new Blob([new Uint8Array(byteNumbers)], { type: mimeType });
}

export async function prepareLocalFileForHeimi(file: File): Promise<AssistantAttachment> {
  const ext = getFileExtension(file.name);
  const mime = (file.type || '').toLowerCase();
  const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const isImage = mime.startsWith('image/') || IMAGE_EXTENSIONS.has(ext);
  if (isImage) {
    if (ext === 'svg' || mime === 'image/svg+xml') {
      const svgText = (await file.text()).slice(0, MAX_TEXT_CHARS);
      return {
        id,
        name: file.name,
        kind: 'text',
        mimeType: 'text/plain',
        sizeBytes: file.size,
        textContent: svgText,
      };
    }

    const compressed = await compressImageBlobToJpeg(file);
    return {
      id,
      name: file.name,
      kind: 'image',
      mimeType: 'image/jpeg',
      sizeBytes: compressed.sizeBytes,
      base64: compressed.base64,
      previewDataUrl: compressed.previewDataUrl,
    };
  }

  const isPdf = mime === 'application/pdf' || ext === 'pdf';
  if (isPdf) {
    if (file.size > MAX_PDF_BYTES) {
      throw new Error(
        `„${file.name}“ ist größer als 2,8 MB. Bitte verkleinere das PDF kurz (z. B. mit TinyWow) oder fotografiere die gewünschte Seite ab.`
      );
    }
    const dataUrl = await readBlobAsDataUrl(file);
    const commaIdx = dataUrl.indexOf(',');
    const base64 = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : dataUrl;
    return {
      id,
      name: file.name,
      kind: 'pdf',
      mimeType: 'application/pdf',
      sizeBytes: file.size,
      base64,
    };
  }

  const isText =
    mime.startsWith('text/') ||
    mime === 'application/json' ||
    TEXT_EXTENSIONS.has(ext);
  if (isText) {
    const rawText = await file.text();
    const trimmed = rawText.trim().slice(0, MAX_TEXT_CHARS);
    if (!trimmed) {
      throw new Error(`Die Textdatei „${file.name}“ ist leer.`);
    }
    return {
      id,
      name: file.name,
      kind: 'text',
      mimeType: mime || 'text/plain',
      sizeBytes: file.size,
      textContent: trimmed,
    };
  }

  throw new Error(
    `Das Format „.${ext || '?'}“ wird aktuell nicht direkt unterstützt. Bitte nutze ein Foto/Bild (JPG, PNG, WebP), ein PDF (bis 2,8 MB) oder eine Textdatei (TXT, MD, CSV).`
  );
}

export async function loadR2StorageFileAsAttachment(
  file: StorageFile
): Promise<AssistantAttachment> {
  const res = await fetch('/api/r2-presign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'read',
      key: file.r2Key,
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      payload?.error || `Datei „${file.name}“ konnte nicht aus Cloudflare R2 geladen werden.`
    );
  }

  const id = `r2-att-${file.id}-${Date.now()}`;

  if (payload.kind === 'text') {
    return {
      id,
      name: file.name,
      kind: 'text',
      mimeType: payload.mimeType || 'text/plain',
      sizeBytes: payload.fileSize || file.fileSize,
      textContent: String(payload.text || '').slice(0, MAX_TEXT_CHARS),
      sourceStorageFileId: file.id,
      sourceR2Key: file.r2Key,
    };
  }

  const mimeType = String(payload.mimeType || file.mimeType || 'application/octet-stream');
  const rawBase64 = String(payload.base64 || '');

  if (mimeType.startsWith('image/')) {
    const blob = base64ToBlob(rawBase64, mimeType);
    if (blob.size > 600 * 1024) {
      const compressed = await compressImageBlobToJpeg(blob);
      return {
        id,
        name: file.name,
        kind: 'image',
        mimeType: 'image/jpeg',
        sizeBytes: compressed.sizeBytes,
        base64: compressed.base64,
        previewDataUrl: compressed.previewDataUrl,
        sourceStorageFileId: file.id,
        sourceR2Key: file.r2Key,
      };
    }
    return {
      id,
      name: file.name,
      kind: 'image',
      mimeType,
      sizeBytes: payload.fileSize || file.fileSize,
      base64: rawBase64,
      previewDataUrl: `data:${mimeType};base64,${rawBase64}`,
      sourceStorageFileId: file.id,
      sourceR2Key: file.r2Key,
    };
  }

  return {
    id,
    name: file.name,
    kind: 'pdf',
    mimeType: 'application/pdf',
    sizeBytes: payload.fileSize || file.fileSize,
    base64: rawBase64,
    sourceStorageFileId: file.id,
    sourceR2Key: file.r2Key,
  };
}
