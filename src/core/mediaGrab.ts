export type MediaKind = 'image' | 'audio' | 'video' | 'icon' | 'file';

const AUDIO = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|weba|wma|aiff?|aif|mid|midi)(\?|#|$)/i;
const VIDEO = /\.(mp4|m4v|webm|ogv|mov|mkv|avi|m3u8|mpd)(\?|#|$)/i;
const IMAGE = /\.(jpe?g|png|gif|webp|avif|bmp|svg|ico|tiff?)(\?|#|$)/i;
const FILE =
  /\.(pdf|docx?|odt|rtf|xlsx?|xlsm|ods|csv|pptx?|odp|zip|rar|7z|tar|gz|txt|epub|vtt|srt)(\?|#|$)/i;

export function kindFromUrl(url: string): MediaKind | null {
  const value = String(url || '');
  if (AUDIO.test(value)) return 'audio';
  if (VIDEO.test(value)) return 'video';
  if (FILE.test(value)) return 'file';
  if (/\.ico(\?|#|$)/i.test(value) || /favicon/i.test(value)) return 'icon';
  if (IMAGE.test(value)) return 'image';
  return null;
}

export function kindFromType(mime: string): MediaKind | null {
  const value = String(mime || '').toLowerCase();
  if (!value) return null;
  if (value.startsWith('audio/')) return 'audio';
  if (value.startsWith('video/') || value.includes('mpegurl') || value.includes('dash+xml')) return 'video';
  if (value.includes('icon')) return 'icon';
  if (value.startsWith('image/')) return 'image';
  if (
    /pdf|msword|officedocument|opendocument|ms-excel|ms-powerpoint|zip|rar|7z|x-tar|gzip|epub|rtf/.test(value) ||
    /^text\/(csv|plain|vtt)/.test(value)
  ) {
    return 'file';
  }
  return null;
}

export function fileNameFromUrl(url: string, fallback = 'file'): string {
  try {
    const path = new URL(url, 'https://example.com').pathname;
    const raw = path.split('/').filter(Boolean).pop() || fallback;
    const name = decodeURIComponent(raw);
    return name || fallback;
  } catch {
    return fallback;
  }
}

export function formatBytes(bytes: number | null): string {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return 'размер неизвестен';
  if (bytes >= 1048576) return (bytes / 1048576).toFixed(2) + ' МБ';
  if (bytes >= 1024) return (bytes / 1024).toFixed(1) + ' КБ';
  return bytes + ' Б';
}

export function isLikelyJunkImage(item: {
  url: string;
  name?: string;
  width?: number | null;
  height?: number | null;
}): boolean {
  const blob = `${item.name || ''} ${item.url}`.toLowerCase();
  if (/favicon|sprite|spacer|pixel|1x1|blank\.gif|tracking|badge/.test(blob)) return true;
  if (/\.ico(\?|#|$)/i.test(item.url)) return true;
  if (
    item.width &&
    item.height &&
    item.width > 0 &&
    item.height > 0 &&
    item.width <= 48 &&
    item.height <= 48
  ) {
    return true;
  }
  return false;
}

/** Drop thumbnail suffixes and size query params. Same address if nothing changed. */
export function preferLargerImageUrl(url: string): string {
  try {
    const parsed = new URL(url, 'https://example.com');
    const nextPath = parsed.pathname
      .replace(/-\d{2,4}x\d{2,4}(?=\.)/i, '')
      .replace(/_(?:thumb|small|medium|preview)(?=\.)/i, '');
    parsed.pathname = nextPath;
    ['w', 'h', 'width', 'height', 'resize', 'size', 'fit'].forEach((key) => parsed.searchParams.delete(key));
    return parsed.href;
  } catch {
    return url;
  }
}

export function videoLabel(url: string, width?: number | null, height?: number | null): string {
  if (width && height) return `${width}×${height}`;
  const pair = String(url).match(/(\d{3,4})[xх×](\d{3,4})/i);
  if (pair) return `${pair[1]}×${pair[2]}`;
  const progressive = String(url).match(/(?:^|[^\d])(\d{3,4})p(?:[^\d]|$)/i);
  if (progressive) return `${progressive[1]}p`;
  return 'кадр неизвестен';
}

/** Lowercase extension of the address path without the dot, or ''. */
export function extensionOf(url: string): string {
  try {
    const path = new URL(url, 'https://example.com').pathname;
    const last = path.split('/').pop() || '';
    const match = last.match(/\.([a-z0-9]{1,5})$/i);
    return match ? match[1].toLowerCase() : '';
  } catch {
    return '';
  }
}

export function fileLabel(ext: string): string {
  const value = String(ext || '').toLowerCase();
  if (value === 'pdf') return 'PDF';
  if (/^(docx?|odt|rtf)$/.test(value)) return 'документ';
  if (/^(xlsx?|xlsm|ods|csv)$/.test(value)) return 'таблица';
  if (/^(pptx?|odp)$/.test(value)) return 'презентация';
  if (/^(zip|rar|7z|tar|gz)$/.test(value)) return 'архив';
  if (value === 'txt') return 'текст';
  if (/^(vtt|srt)$/.test(value)) return 'субтитры';
  if (value === 'epub') return 'книга';
  return 'файл';
}

export function listExtensions(rows: { url: string }[]): string[] {
  const set = new Set<string>();
  rows.forEach((row) => {
    const ext = extensionOf(row.url);
    if (ext) set.add(ext);
  });
  return [...set].sort();
}

export function filterByExtension<T extends { url: string }>(rows: T[], ext: string): T[] {
  if (!ext) return rows;
  return rows.filter((row) => extensionOf(row.url) === ext);
}

/** Streams the page plays from pieces or from a closed source. */
export function isSegmentedStream(url: string): boolean {
  return /\.(m3u8|mpd)(\?|#|$)/i.test(String(url || ''));
}

export function isClosedSource(url: string): boolean {
  return /^(blob|mediasource):/i.test(String(url || ''));
}

/** Adds « (2)», « (3)» before the extension when the name is taken. */
export function uniqueName(name: string, used: Set<string>): string {
  const clean = String(name || 'file').replace(/[\\/:*?"<>|]+/g, '_') || 'file';
  if (!used.has(clean)) {
    used.add(clean);
    return clean;
  }
  const dot = clean.lastIndexOf('.');
  const stem = dot > 0 ? clean.slice(0, dot) : clean;
  const tail = dot > 0 ? clean.slice(dot) : '';
  let index = 2;
  while (used.has(`${stem} (${index})${tail}`)) index++;
  const next = `${stem} (${index})${tail}`;
  used.add(next);
  return next;
}

let crcTable: number[] | null = null;

export function crc32(bytes: Uint8Array): number {
  if (!crcTable) {
    crcTable = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable.push(c >>> 0);
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** Zip without compression: pictures and documents are already packed. */
export function buildStoreZip(entries: { name: string; data: Uint8Array }[]): Uint8Array {
  const encoder = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  entries.forEach((entry) => {
    const name = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const size = entry.data.length;
    const local = new Uint8Array(30 + name.length + size);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 33, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, name.length, true);
    lv.setUint16(28, 0, true);
    local.set(name, 30);
    local.set(entry.data, 30 + name.length);
    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 33, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    central.set(name, 46);
    locals.push(local);
    centrals.push(central);
    offset += local.length;
  });
  const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  const out = new Uint8Array(offset + centralSize + end.length);
  let at = 0;
  [...locals, ...centrals, end].forEach((part) => {
    out.set(part, at);
    at += part.length;
  });
  return out;
}

export interface StreamVariant {
  url: string;
  kind: 'video' | 'audio';
  label: string;
  width: number | null;
  height: number | null;
  bandwidth: number | null;
}

const readAttrs = (line: string): Record<string, string> => {
  const out: Record<string, string> = {};
  const re = /([A-Z0-9-]+)=("[^"]*"|[^,]*)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(line))) out[match[1]] = match[2].replace(/^"|"$/g, '');
  return out;
};

/** Qualities listed in an HLS master playlist. Empty when the playlist is a single quality. */
export function parseHlsMaster(text: string, baseUrl: string): StreamVariant[] {
  const lines = String(text || '').split(/\r?\n/).map((line) => line.trim());
  if (!lines.some((line) => line.startsWith('#EXTM3U'))) return [];
  const resolve = (value: string) => {
    try {
      return new URL(value, baseUrl).href;
    } catch {
      return value;
    }
  };
  const out: StreamVariant[] = [];
  lines.forEach((line, index) => {
    if (line.startsWith('#EXT-X-STREAM-INF:')) {
      const attrs = readAttrs(line.slice(18));
      const next = lines.slice(index + 1).find((value) => value && !value.startsWith('#'));
      if (!next) return;
      const res = (attrs.RESOLUTION || '').match(/(\d+)x(\d+)/i);
      const width = res ? Number(res[1]) : null;
      const height = res ? Number(res[2]) : null;
      const bandwidth = attrs.BANDWIDTH ? Number(attrs.BANDWIDTH) : null;
      const label = height
        ? `${height}p`
        : bandwidth
          ? `${Math.round(bandwidth / 1000)} кбит/с`
          : 'качество неизвестно';
      out.push({ url: resolve(next), kind: 'video', label, width, height, bandwidth });
    } else if (line.startsWith('#EXT-X-MEDIA:')) {
      const attrs = readAttrs(line.slice(13));
      if (attrs.TYPE !== 'AUDIO' || !attrs.URI) return;
      const label = attrs.NAME || attrs.LANGUAGE || 'звуковая дорожка';
      out.push({ url: resolve(attrs.URI), kind: 'audio', label, width: null, height: null, bandwidth: null });
    }
  });
  return out.sort((a, b) => (b.height || 0) - (a.height || 0) || (b.bandwidth || 0) - (a.bandwidth || 0));
}

export interface StreamKey {
  method: string;
  uri: string;
  iv: string | null;
}

export interface StreamPiece {
  url: string;
  duration: number;
  sequence: number;
  key: StreamKey | null;
  range: { offset: number; length: number } | null;
}

export interface StreamPlan {
  pieces: StreamPiece[];
  init: string | null;
  initRange: { offset: number; length: number } | null;
  finished: boolean;
  protectedBy: string | null;
  seconds: number;
  ext: string;
}

const readRange = (value: string, nextOffset: number) => {
  const match = String(value || '').match(/^(\d+)(?:@(\d+))?$/);
  if (!match) return null;
  const length = Number(match[1]);
  const offset = match[2] != null ? Number(match[2]) : nextOffset;
  return { offset, length };
};

/** Pieces of one quality from an HLS playlist, in play order. */
export function parseHlsMedia(text: string, baseUrl: string): StreamPlan {
  const lines = String(text || '').split(/\r?\n/).map((line) => line.trim());
  const resolve = (value: string) => {
    try {
      return new URL(value, baseUrl).href;
    } catch {
      return value;
    }
  };
  const plan: StreamPlan = {
    pieces: [],
    init: null,
    initRange: null,
    finished: false,
    protectedBy: null,
    seconds: 0,
    ext: 'ts',
  };
  let sequence = 0;
  let duration = 0;
  let key: StreamKey | null = null;
  let range: { offset: number; length: number } | null = null;
  let nextOffset = 0;
  lines.forEach((line) => {
    if (line.startsWith('#EXT-X-MEDIA-SEQUENCE:')) sequence = Number(line.slice(22)) || 0;
    else if (line.startsWith('#EXTINF:')) duration = parseFloat(line.slice(8)) || 0;
    else if (line.startsWith('#EXT-X-ENDLIST')) plan.finished = true;
    else if (line.startsWith('#EXT-X-BYTERANGE:')) range = readRange(line.slice(17), nextOffset);
    else if (line.startsWith('#EXT-X-MAP:')) {
      const attrs = readAttrs(line.slice(11));
      if (attrs.URI) plan.init = resolve(attrs.URI);
      if (attrs.BYTERANGE) plan.initRange = readRange(attrs.BYTERANGE, 0);
    } else if (line.startsWith('#EXT-X-KEY:')) {
      const attrs = readAttrs(line.slice(11));
      const method = (attrs.METHOD || 'NONE').toUpperCase();
      if (method === 'NONE') key = null;
      else if (method === 'AES-128' && attrs.URI) key = { method, uri: resolve(attrs.URI), iv: attrs.IV || null };
      else {
        key = { method, uri: attrs.URI ? resolve(attrs.URI) : '', iv: attrs.IV || null };
        plan.protectedBy = method;
      }
    } else if (line.startsWith('#EXT-X-SESSION-KEY:')) {
      const method = (readAttrs(line.slice(19)).METHOD || '').toUpperCase();
      if (method && method !== 'NONE' && method !== 'AES-128') plan.protectedBy = method;
    } else if (line && !line.startsWith('#')) {
      plan.pieces.push({ url: resolve(line), duration, sequence, key, range });
      plan.seconds += duration;
      if (range) nextOffset = range.offset + range.length;
      sequence++;
      duration = 0;
      range = null;
    }
  });
  if (lines.some((line) => line.startsWith('#EXT-X-STREAM-INF:'))) {
    plan.pieces = [];
    plan.seconds = 0;
  }
  const first = plan.pieces[0] ? extensionOf(plan.pieces[0].url) : '';
  if (plan.init || /^(m4s|mp4|m4v|cmfv|cmfa)$/.test(first)) plan.ext = 'mp4';
  else if (/^(aac|mp3|ac3|ec3)$/.test(first)) plan.ext = first;
  return plan;
}

/** AES-128 starting vector: from the playlist, or the piece number as 16 bytes. */
export function pieceIv(piece: StreamPiece): Uint8Array {
  const out = new Uint8Array(16);
  const hex = piece.key?.iv ? piece.key.iv.replace(/^0x/i, '') : '';
  if (hex) {
    const padded = hex.padStart(32, '0').slice(-32);
    for (let i = 0; i < 16; i++) out[i] = parseInt(padded.slice(i * 2, i * 2 + 2), 16) || 0;
    return out;
  }
  let n = piece.sequence;
  for (let i = 15; i >= 8 && n > 0; i--) {
    out[i] = n % 256;
    n = Math.floor(n / 256);
  }
  return out;
}

/** Why a stream cannot be glued, in plain words; null when it can. */
export function streamProblem(plan: StreamPlan): string | null {
  if (!plan.pieces.length) return 'В этом списке нет кусков. Выбери качество в строках ниже.';
  if (plan.protectedBy) return 'Ролик защищён сайтом (' + plan.protectedBy + '). Собрать его нельзя.';
  if (!plan.finished) return 'Это прямой эфир: у него нет конца, целиком его не собрать.';
  return null;
}

export function formatDuration(seconds: number): string {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}
