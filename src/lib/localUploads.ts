import dns from 'dns/promises';
import net from 'net';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_HTML_BYTES = 1.5 * 1024 * 1024; // 1.5 MB

export const ALLOWED_IMAGE_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
};

export const EXT_TO_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
};

/**
 * Returns the persistent local directory on Hostinger (or local dev) for portfolio images.
 * Tip for Hostinger production: set UPLOAD_DIR=/home/<user>/domains/dnbdigitals.in/uploads
 * in hPanel Environment Variables so images persist outside versioned Git deploy directories.
 */
export function getPortfolioUploadDir(): string {
  if (process.env.UPLOAD_DIR && process.env.UPLOAD_DIR.trim()) {
    return path.join(path.resolve(process.env.UPLOAD_DIR.trim()), 'portfolio');
  }
  return path.join(process.cwd(), 'uploads', 'portfolio');
}

export async function ensurePortfolioUploadDir(): Promise<string> {
  const dir = getPortfolioUploadDir();
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

export function sanitizeFilename(name: string): string | null {
  if (!name || typeof name !== 'string') return null;
  const base = path.basename(name);
  // Reject any path traversal or unsafe characters
  if (base !== name || !/^[a-zA-Z0-9._-]+$/.test(base)) {
    return null;
  }
  const ext = path.extname(base).toLowerCase();
  if (!EXT_TO_MIME[ext]) return null;
  return base;
}

export function isPrivateIp(ip: string): boolean {
  const normalized = ip.toLowerCase();

  // Strip IPv4-mapped IPv6 prefix ::ffff:
  const v4Mapped = normalized.startsWith('::ffff:') ? normalized.slice(7) : normalized;
  if (net.isIPv4(v4Mapped)) {
    const parts = v4Mapped.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // Multicast / reserved
    return false;
  }

  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA
    if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
      return true; // Link-local
    }
    if (normalized.startsWith('ff')) return true; // Multicast
    return false;
  }

  return true;
}

export async function isSafePublicUrl(rawUrl: string): Promise<{ ok: true; url: URL } | { ok: false; reason: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'Invalid URL format.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Only http:// and https:// URLs are supported.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '0.0.0.0'
  ) {
    return { ok: false, reason: 'Private or local network URLs are not allowed.' };
  }

  // Literal IP check
  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      return { ok: false, reason: 'Private IP addresses are not allowed.' };
    }
    return { ok: true, url: parsed };
  }

  // DNS resolution check (guards against hostnames pointing to internal IPs)
  try {
    const records = await dns.lookup(host, { all: true });
    if (!records || records.length === 0) {
      return { ok: false, reason: 'Could not resolve website hostname.' };
    }
    for (const rec of records) {
      if (isPrivateIp(rec.address)) {
        return { ok: false, reason: 'URL resolves to a restricted private IP.' };
      }
    }
  } catch {
    return { ok: false, reason: 'Could not resolve website hostname.' };
  }

  return { ok: true, url: parsed };
}

export function normalizeUrlInput(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function makeSafeImageFilename(ext: string, prefix = 'proj'): string {
  const safeExt = ext.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'jpg';
  const rand = crypto.randomBytes(6).toString('hex');
  return `${prefix}-${Date.now()}-${rand}.${safeExt}`;
}

/**
 * Reads up to maxBytes from a Fetch Response body safely.
 */
export async function readResponseWithLimit(res: Response, maxBytes: number): Promise<Buffer> {
  const contentLength = res.headers.get('content-length');
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new Error('Remote file exceeds size limit.');
  }
  const reader = res.body?.getReader();
  if (!reader) {
    const ab = await res.arrayBuffer();
    if (ab.byteLength > maxBytes) throw new Error('Remote file exceeds size limit.');
    return Buffer.from(ab);
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error('Remote file exceeds size limit.');
      }
      chunks.push(value);
    }
  }
  return Buffer.concat(chunks);
}

/**
 * Downloads a remote image (with SSRF protection, timeout & size cap) and saves it
 * directly into Hostinger local storage, returning the public app route URL.
 */
export async function downloadAndSaveRemoteImage(remoteUrl: string): Promise<string | null> {
  const check = await isSafePublicUrl(remoteUrl);
  if (!check.ok) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(check.url.toString(), {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; DNBPortfolioBot/1.0)',
        'Accept': 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8',
      },
      cache: 'no-store',
    });

    if (!res.ok) return null;

    // Validate final redirected URL too
    if (res.url && res.url !== check.url.toString()) {
      const finalCheck = await isSafePublicUrl(res.url);
      if (!finalCheck.ok) return null;
    }

    const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    let ext = ALLOWED_IMAGE_MIME[contentType];

    // Fallback extension from URL path if server sends generic octet-stream
    if (!ext) {
      const urlExt = path.extname(check.url.pathname).toLowerCase().replace('.', '');
      if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'ico'].includes(urlExt)) {
        ext = urlExt === 'jpeg' ? 'jpg' : urlExt;
      }
    }

    if (!ext) return null;

    const buffer = await readResponseWithLimit(res, MAX_IMAGE_BYTES);
    if (buffer.length < 128) return null;

    const dir = await ensurePortfolioUploadDir();
    const filename = makeSafeImageFilename(ext, 'auto');
    const filePath = path.join(dir, filename);
    await fs.writeFile(filePath, buffer);

    return `/api/uploads/portfolio/${filename}`;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function saveUploadedImageFile(file: File): Promise<{ url: string; filename: string }> {
  const mime = (file.type || '').toLowerCase();
  let ext = ALLOWED_IMAGE_MIME[mime];
  if (!ext) {
    const rawExt = path.extname(file.name).toLowerCase().replace('.', '');
    if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'].includes(rawExt)) {
      ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
    }
  }

  if (!ext) {
    throw new Error('Unsupported file type. Please upload JPG, PNG, WebP, GIF, or AVIF images.');
  }

  if (file.size === 0) {
    throw new Error('Uploaded file is empty.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image exceeds the 5 MB limit.');
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const dir = await ensurePortfolioUploadDir();
  const filename = makeSafeImageFilename(ext, 'proj');
  const filePath = path.join(dir, filename);
  await fs.writeFile(filePath, buffer);

  return {
    filename,
    url: `/api/uploads/portfolio/${filename}`,
  };
}
