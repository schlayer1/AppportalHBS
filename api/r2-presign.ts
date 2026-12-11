import { S3Client, PutObjectCommand, GetObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const MAX_FILE_SIZE_BYTES = 30 * 1024 * 1024; // 30 MB pro Einzeldatei
const MAX_AI_READ_BYTES = 3 * 1024 * 1024; // 3 MB Grenze für sichere KI-Auswertung über Serverless
const MAX_AI_READ_TEXT_CHARS = 20000;

const READABLE_TEXT_EXTENSIONS = new Set(['txt', 'md', 'csv']);
const READABLE_BINARY_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'odt',
  'ppt',
  'pptx',
  'odp',
  'xls',
  'xlsx',
  'ods',
  'txt',
  'md',
  'csv',
  'json',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'svg',
  'mp3',
  'm4a',
  'wav',
]);

const ALLOWED_MIME_PREFIXES = ['image/', 'audio/', 'text/'];
const ALLOWED_EXACT_MIMES = new Set([
  'application/pdf',
  'application/json',
  'application/msword',
  'application/vnd.ms-excel',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.oasis.opendocument.text',
  'application/vnd.oasis.opendocument.spreadsheet',
  'application/vnd.oasis.opendocument.presentation',
  'application/octet-stream',
]);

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

function isAllowedUploadType(key: string, contentType: string): boolean {
  const ext = key.split('.').pop()?.toLowerCase() || '';
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return false;
  }

  const normalizedMime = (contentType || 'application/octet-stream').split(';')[0].trim().toLowerCase();
  if (ALLOWED_EXACT_MIMES.has(normalizedMime)) return true;
  return ALLOWED_MIME_PREFIXES.some((prefix) => normalizedMime.startsWith(prefix));
}

function getS3Client() {
  const accountId = process.env.R2_ACCOUNT_ID || process.env.CLOUDFLARE_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

export default async function handler(req: any, res: any) {
  if (!applyOriginProtection(req, res)) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Nur POST-Anfragen sind zulässig.' });
  }

  const s3 = getS3Client();
  const bucketName = process.env.R2_BUCKET_NAME;

  if (!s3 || !bucketName) {
    return res.status(500).json({
      error:
        'Cloudflare R2 Umgebungsvariablen sind auf dem Server noch nicht konfiguriert (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME).',
    });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: 'Ungültiger JSON-Body.' });
      }
    }
    body = body || {};

    const { action = 'upload', key, prefix, contentType = 'application/octet-stream', fileSize } = body;

    if (action === 'list') {
      const rawPrefix = typeof prefix === 'string' ? prefix.replace(/\.\./g, '').replace(/^\/+/, '') : '';
      if (!rawPrefix || !rawPrefix.startsWith('sitzplan/')) {
        return res.status(400).json({ error: 'Ungültiges Prefix für R2-Listing.' });
      }
      const command = new ListObjectsV2Command({
        Bucket: bucketName,
        Prefix: rawPrefix,
        MaxKeys: 500,
      });
      const listed = await s3.send(command);
      const objects = (listed.Contents || [])
        .filter((obj) => obj.Key)
        .map((obj) => ({
          key: obj.Key!,
          size: obj.Size ?? 0,
          etag: obj.ETag ? obj.ETag.replace(/"/g, '') : '',
          lastModified: obj.LastModified ? obj.LastModified.getTime() : 0,
        }));
      return res.status(200).json({
        success: true,
        action: 'list',
        prefix: rawPrefix,
        objects,
      });
    }

    if (!key || typeof key !== 'string') {
      return res.status(400).json({ error: 'Dateischlüssel (key) fehlt oder ist ungültig.' });
    }

    const sanitizedKey = key.replace(/\.\./g, '').replace(/^\/+/, '');
    if (!sanitizedKey) {
      return res.status(400).json({ error: 'Ungültiger Pfad.' });
    }

    if (action === 'upload') {
      if (!isAllowedUploadType(sanitizedKey, contentType)) {
        return res.status(400).json({
          error: 'Dateiformat oder MIME-Typ ist für die Schul-Dateiablage nicht zulässig.',
        });
      }

      const parsedSize = typeof fileSize === 'number' ? Math.floor(fileSize) : NaN;
      if (!Number.isFinite(parsedSize) || parsedSize <= 0 || parsedSize > MAX_FILE_SIZE_BYTES) {
        return res.status(413).json({
          error: 'Dateigröße fehlt oder überschreitet das maximale Limit von 30 MB.',
        });
      }

      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: sanitizedKey,
        ContentType: contentType,
        ContentLength: parsedSize,
      });

      const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 900 });

      return res.status(200).json({
        success: true,
        action: 'upload',
        key: sanitizedKey,
        uploadUrl,
        expiresInSeconds: 900,
      });
    } else if (action === 'download') {
      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: sanitizedKey,
      });

      const downloadUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });

      return res.status(200).json({
        success: true,
        action: 'download',
        key: sanitizedKey,
        downloadUrl,
        expiresInSeconds: 3600,
      });
    } else if (action === 'read') {
      const ext = sanitizedKey.split('.').pop()?.toLowerCase() || '';
      const isText = READABLE_TEXT_EXTENSIONS.has(ext);
      const binaryMime = READABLE_BINARY_MIME[ext];

      if (!isText && !binaryMime) {
        return res.status(400).json({
          error:
            'Dieses Dateiformat kann Heimi derzeit noch nicht direkt auslesen (unterstützt: PDF, PNG, JPG, WebP, TXT, MD, CSV).',
        });
      }

      const command = new GetObjectCommand({
        Bucket: bucketName,
        Key: sanitizedKey,
      });
      const objectRes = await s3.send(command);

      if (typeof objectRes.ContentLength === 'number' && objectRes.ContentLength > MAX_AI_READ_BYTES) {
        return res.status(413).json({
          error:
            'Die Datei ist größer als 3 MB und überschreitet das Limit für die direkte KI-Auswertung.',
        });
      }

      const bodyStream: any = objectRes.Body;
      let bytes: Uint8Array;
      if (bodyStream && typeof bodyStream.transformToByteArray === 'function') {
        bytes = await bodyStream.transformToByteArray();
      } else if (bodyStream && Symbol.asyncIterator in bodyStream) {
        const chunks: Buffer[] = [];
        let total = 0;
        for await (const chunk of bodyStream) {
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          total += buf.length;
          if (total > MAX_AI_READ_BYTES) {
            return res.status(413).json({
              error:
                'Die Datei ist größer als 3 MB und überschreitet das Limit für die direkte KI-Auswertung.',
            });
          }
          chunks.push(buf);
        }
        bytes = Buffer.concat(chunks);
      } else {
        return res.status(500).json({ error: 'Dateiinhalt konnte nicht aus R2 gelesen werden.' });
      }

      if (bytes.byteLength > MAX_AI_READ_BYTES) {
        return res.status(413).json({
          error:
            'Die Datei ist größer als 3 MB und überschreitet das Limit für die direkte KI-Auswertung.',
        });
      }

      if (isText) {
        const decoded = Buffer.from(bytes).toString('utf-8').slice(0, MAX_AI_READ_TEXT_CHARS);
        return res.status(200).json({
          success: true,
          action: 'read',
          kind: 'text',
          key: sanitizedKey,
          mimeType: objectRes.ContentType || 'text/plain',
          fileSize: bytes.byteLength,
          text: decoded,
        });
      }

      return res.status(200).json({
        success: true,
        action: 'read',
        kind: 'binary',
        key: sanitizedKey,
        mimeType: binaryMime,
        fileSize: bytes.byteLength,
        base64: Buffer.from(bytes).toString('base64'),
      });
    } else {
      return res.status(400).json({ error: 'Unbekannte Aktion. Erlaubt: upload, download, list, read.' });
    }
  } catch (err: any) {
    console.error('Fehler bei R2 Presigned URL:', err);
    return res.status(500).json({
      error: 'Fehler beim Erzeugen der signierten R2-URL.',
      details: err?.message || String(err),
    });
  }
}
