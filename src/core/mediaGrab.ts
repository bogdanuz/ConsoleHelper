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
  if (/\.ico(\?|#|$)/i.test(value) || /favicon/i.test(value)) return 'icon';
  if (IMAGE.test(value)) return 'image';
  if (FILE.test(value)) return 'file';
  return null;
}

/** URL and/or Content-Type from the tab network — for extension background sniff. */
export function networkMediaKind(url: string, contentType = ''): MediaKind | null {
  const href = String(url || '');
  if (!href || /^(data|blob|chrome|chrome-extension|about|devtools):/i.test(href)) return null;
  const byUrl = kindFromUrl(href);
  if (byUrl) return byUrl;
  const byMime = kindFromType(contentType);
  if (byMime) return byMime;
  // Open media hosts without a file extension in the path (not DRM bypass).
  if (/googlevideo\.com/i.test(href) || /\/videoplayback(?:\?|$)/i.test(href)) return 'video';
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

const MEDIA_KINDS: MediaKind[] = ['image', 'audio', 'video', 'icon'];

/**
 * After HEAD/Range: keep pictures, sound and video on their tabs when the server
 * lies with text/plain or another «file» Content-Type (common for .jpg/.png links).
 */
export function kindAfterHeaders(url: string, current: MediaKind, contentType: string): MediaKind {
  const byUrl = kindFromUrl(url);
  if (byUrl && MEDIA_KINDS.includes(byUrl)) return byUrl;
  if (MEDIA_KINDS.includes(current)) {
    const byMime = kindFromType(contentType);
    if (!byMime || byMime === 'file') return current;
    return byMime;
  }
  return kindFromType(contentType) || current;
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

/**
 * Poster / preview still — not the film. Do not offer «Собрать файл».
 * Real playlists (.m3u8 / .mpd) are never treated as posters.
 */
export function isLikelyStreamPoster(item: {
  url: string;
  kind?: string;
  name?: string;
  poster?: boolean;
}): boolean {
  if (item.poster) return true;
  const url = String(item.url || '');
  if (/\.(m3u8|mpd)(\?|#|$)/i.test(url)) return false;
  if (item.kind === 'video' && IMAGE.test(url)) return true;
  const blob = `${item.name || ''} ${url}`.toLowerCase();
  if (/poster|preview[_-]?image|thumbnail|\/thumbs?\/|splash|cover[_-]?art|og[_-]?image/.test(blob)) {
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

/** Case-insensitive match on file name or address. Empty query = all rows. */
export function filterMediaByQuery<T extends { url: string; name?: string }>(
  rows: T[],
  query: string,
): T[] {
  const q = String(query || '')
    .trim()
    .toLowerCase();
  if (!q) return rows;
  return rows.filter((row) => {
    const name = String(row.name || '').toLowerCase();
    const url = String(row.url || '').toLowerCase();
    return name.includes(q) || url.includes(q);
  });
}

export type MediaSort = 'name' | 'size' | 'type';

/** Row spacing in «Файлы и видео» (§3.2). Remembered per site. */
export type MediaDensity = 'comfortable' | 'compact';

export type MediaDensityLayout = {
  rowPad: string;
  rowGap: string;
  listGap: string;
  tileWidth: string;
  tileMinHeight: string;
  tileImgHeight: string;
  largeMinHeight: string;
  largeImgHeight: string;
  nameSize: string;
  metaSize: string;
  checkSize: string;
  pageSize: number;
};

export function readMediaDensity(raw: unknown): MediaDensity {
  return raw === 'compact' ? 'compact' : 'comfortable';
}

/** Pixels and type sizes for list / tile rows. */
export function mediaDensityLayout(density: MediaDensity): MediaDensityLayout {
  if (density === 'compact') {
    return {
      rowPad: '4px 0',
      rowGap: '6px',
      listGap: '4px',
      tileWidth: '112px',
      tileMinHeight: '112px',
      tileImgHeight: '72px',
      largeMinHeight: '200px',
      largeImgHeight: '140px',
      nameSize: '12px',
      metaSize: '11px',
      checkSize: '15px',
      pageSize: 40,
    };
  }
  return {
    rowPad: '8px 0',
    rowGap: '8px',
    listGap: '8px',
    tileWidth: '148px',
    tileMinHeight: '148px',
    tileImgHeight: '100px',
    largeMinHeight: '260px',
    largeImgHeight: '200px',
    nameSize: '13px',
    metaSize: '12px',
    checkSize: '18px',
    pageSize: 24,
  };
}

/** Sort top-level rows. Parent→quality kids stay glued in the UI separately. */
export function sortMediaRows<
  T extends { url: string; name?: string; size?: number | null; parent?: string },
>(rows: T[], sortBy: MediaSort | ''): T[] {
  if (!sortBy) return rows;
  const copy = [...rows];
  copy.sort((a, b) => {
    if (sortBy === 'name') {
      return String(a.name || a.url).localeCompare(String(b.name || b.url), 'ru', {
        sensitivity: 'base',
      });
    }
    if (sortBy === 'size') {
      const as = a.size == null || !Number.isFinite(a.size) ? -1 : Number(a.size);
      const bs = b.size == null || !Number.isFinite(b.size) ? -1 : Number(b.size);
      return bs - as;
    }
    const ae = extensionOf(a.url);
    const be = extensionOf(b.url);
    return ae.localeCompare(be) || String(a.name || '').localeCompare(String(b.name || ''), 'ru');
  });
  return copy;
}

/** Keep only rows whose url is in the selection set. */
export function filterMediaSelected<T extends { url: string }>(rows: T[], selected: Set<string> | string[]): T[] {
  const set = selected instanceof Set ? selected : new Set(selected);
  if (!set.size) return [];
  return rows.filter((row) => set.has(row.url));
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

export type DashVariant = StreamVariant & {
  /** Representation @id from the MPD. */
  repId: string;
  /** True when SegmentList or expandable SegmentTemplate gives glueable pieces. */
  hasSegments: boolean;
  /** Representation uses SegmentTemplate (may still be glueable). */
  hasTemplate: boolean;
  /** Direct file when Representation has a progressive BaseURL. */
  progressive: boolean;
};

/** ISO-8601 media duration on MPD (PT1H2M3.5S) → seconds. */
export function parseIsoDuration(value: string): number | null {
  const raw = String(value || '').trim();
  if (!raw) return null;
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i.exec(raw);
  if (!m) return null;
  const days = Number(m[1] || 0);
  const hours = Number(m[2] || 0);
  const mins = Number(m[3] || 0);
  const secs = Number(m[4] || 0);
  const total = days * 86400 + hours * 3600 + mins * 60 + secs;
  return Number.isFinite(total) && total > 0 ? total : null;
}

/** Fill $Number$ / $Time$ / $Bandwidth$ / $RepresentationID$ in a SegmentTemplate URL. */
export function expandDashTemplate(
  template: string,
  opts: { number?: number; time?: number; bandwidth?: number; repId?: string },
): string {
  let out = String(template || '');
  out = out.replace(/\$RepresentationID\$/gi, encodeURIComponent(String(opts.repId || '')));
  out = out.replace(/\$Bandwidth\$/gi, String(opts.bandwidth ?? ''));
  out = out.replace(/\$Number(?:%0(\d+)d)?\$/gi, (_all, width) => {
    const n = String(opts.number ?? 1);
    const w = width ? Number(width) : 0;
    return w > 0 ? n.padStart(w, '0') : n;
  });
  out = out.replace(/\$Time(?:%0(\d+)d)?\$/gi, (_all, width) => {
    const n = String(opts.time ?? 0);
    const w = width ? Number(width) : 0;
    return w > 0 ? n.padStart(w, '0') : n;
  });
  return out;
}

const MAX_DASH_SEGMENTS = 400;

/** Sibling audio/video tip when DASH (or HLS) keeps them on separate rows. */
export function pairStreamHint(opts: {
  kind: string;
  hasSiblingAudio?: boolean;
  hasSiblingVideo?: boolean;
}): string | null {
  const kind = String(opts.kind || '').toLowerCase();
  if (kind === 'video' && opts.hasSiblingAudio) {
    return 'Видео без звука в этой строке. Нажми «Видео+звук» — склеит картинку и звук в один файл, если получится.';
  }
  if (kind === 'audio' && opts.hasSiblingVideo) {
    return 'Это только звук. Картинку бери отдельной строкой во вкладке «Видео».';
  }
  return null;
}

/** Hint before «Видео+звук»: prefer one muxed file, honest fallback. */
export function formatAvPackHint(): string {
  return 'Склеит картинку и звук в один файл .mp4 (MP4-куски или старый HLS .ts). Иначе скачает двумя файлами.';
}

export function formatAvPackDone(
  okVideo: boolean,
  okAudio: boolean,
  opts?: { muxed?: boolean; fallbackTwo?: boolean },
): string {
  if (okVideo && okAudio && opts?.muxed) {
    return 'Готово: один файл с картинкой и звуком.';
  }
  if (okVideo && okAudio && opts?.fallbackTwo) {
    return 'Готово: видео и звук двумя файлами (в один склеить не вышло — открой оба в плеере).';
  }
  if (okVideo && okAudio) {
    return 'Готово: видео и звук двумя файлами.';
  }
  if (okVideo && !okAudio) return 'Видео скачано, звук сайт не отдал.';
  if (!okVideo && okAudio) return 'Звук скачан, видео сайт не отдал.';
  return 'Сайт не отдал ни видео, ни звук.';
}

export function hasSiblingOfKind(
  rows: Array<{ kind?: string; parent?: string | null }>,
  parent: string | null | undefined,
  want: 'audio' | 'video',
): boolean {
  if (!parent) return false;
  return rows.some(
    (row) => row && row.parent === parent && String(row.kind || '').toLowerCase() === want,
  );
}

/** Prefer the loudest audio sibling under the same parent stream. */
export function pickSiblingAudio<T extends { kind?: string; parent?: string | null; bandwidth?: number | null }>(
  rows: T[],
  parent: string | null | undefined,
): T | null {
  if (!parent) return null;
  const audios = rows.filter(
    (row) => row && row.parent === parent && String(row.kind || '').toLowerCase() === 'audio',
  );
  if (!audios.length) return null;
  return audios.slice().sort((a, b) => (b.bandwidth || 0) - (a.bandwidth || 0))[0] || null;
}

export type DashManifest = {
  dynamic: boolean;
  protectedBy: string | null;
  variants: DashVariant[];
};

const resolveUrl = (value: string, baseUrl: string): string => {
  try {
    return new URL(value, baseUrl).href;
  } catch {
    return value;
  }
};

const textOf = (el: Element | null, tag: string): string => {
  if (!el) return '';
  const hit = el.getElementsByTagName(tag)[0] || el.getElementsByTagName(tag.toLowerCase())[0];
  return hit ? String(hit.textContent || '').trim() : '';
};

const attr = (el: Element | null, name: string): string => {
  if (!el) return '';
  return el.getAttribute(name) || el.getAttribute(name.toLowerCase()) || '';
};

const localName = (el: Element): string => {
  const n = el.localName || el.tagName || '';
  return String(n).replace(/^.*:/, '').toLowerCase();
};

/**
 * Open DASH (.mpd): list Representations as qualities.
 * Progressive BaseURL → ordinary download; SegmentList → glueable pieces.
 * SegmentTemplate / DRM ContentProtection → listed or blocked honestly.
 */
export function parseDashManifest(text: string, baseUrl: string): DashManifest {
  const raw = String(text || '');
  const empty: DashManifest = { dynamic: false, protectedBy: null, variants: [] };
  if (!/<MPD[\s>]/i.test(raw) && !/<mpd[\s>]/i.test(raw)) return empty;

  let doc: Document | null = null;
  try {
    if (typeof DOMParser !== 'undefined') {
      doc = new DOMParser().parseFromString(raw, 'application/xml');
    }
  } catch {
    doc = null;
  }
  if (!doc || doc.getElementsByTagName('parsererror').length) return empty;

  const root =
    doc.getElementsByTagName('MPD')[0] ||
    doc.getElementsByTagName('mpd')[0] ||
    doc.documentElement;
  if (!root) return empty;

  const dynamic = /^dynamic$/i.test(attr(root, 'type'));
  const presentationSeconds = parseIsoDuration(attr(root, 'mediaPresentationDuration'));
  let protectedBy: string | null = null;
  const protections = [...doc.getElementsByTagName('*')].filter((el) => localName(el) === 'contentprotection');
  if (protections.length) {
    const scheme = attr(protections[0]!, 'schemeIdUri') || 'DRM';
    protectedBy = /widevine|playready|fairplay|cenc|marlin/i.test(scheme) ? scheme : 'DRM';
  }

  const rootBase = textOf(root, 'BaseURL') || textOf(root, 'baseurl');
  const periodBase = (() => {
    const period = [...doc.getElementsByTagName('*')].find((el) => localName(el) === 'period');
    return period ? textOf(period, 'BaseURL') || textOf(period, 'baseurl') : '';
  })();
  const stackBase = resolveUrl(periodBase || rootBase || '.', baseUrl);

  const templateLooksExpandable = (tpl: Element | null): boolean => {
    if (!tpl) return false;
    const media = attr(tpl, 'media');
    if (!media || !/\$Number|\$Time/i.test(media)) return false;
    if ([...tpl.children].some((el) => localName(el) === 'segmenttimeline')) return true;
    if (attr(tpl, 'duration') && presentationSeconds) return true;
    return false;
  };

  const variants: DashVariant[] = [];
  const sets = [...doc.getElementsByTagName('*')].filter((el) => localName(el) === 'adaptationset');
  for (const set of sets) {
    const setType = (attr(set, 'contentType') || attr(set, 'mimeType') || '').toLowerCase();
    const setBase = textOf(set, 'BaseURL') || textOf(set, 'baseurl');
    const setResolved = setBase ? resolveUrl(setBase, stackBase) : stackBase;
    const setTpl = [...set.children].find((el) => localName(el) === 'segmenttemplate') || null;
    const reps = [...set.children].filter((el) => localName(el) === 'representation');
    for (const rep of reps) {
      const mime = (attr(rep, 'mimeType') || setType || '').toLowerCase();
      const kind: 'video' | 'audio' =
        mime.startsWith('audio') || setType.startsWith('audio') ? 'audio' : 'video';
      const width = attr(rep, 'width') ? Number(attr(rep, 'width')) : null;
      const height = attr(rep, 'height') ? Number(attr(rep, 'height')) : null;
      const bandwidth = attr(rep, 'bandwidth') ? Number(attr(rep, 'bandwidth')) : null;
      const repId = attr(rep, 'id') || `${kind}-${variants.length + 1}`;
      const label = height
        ? `${height}p`
        : kind === 'audio'
          ? attr(rep, 'codecs') || (bandwidth ? `${Math.round(bandwidth / 1000)} кбит/с` : 'звук')
          : bandwidth
            ? `${Math.round(bandwidth / 1000)} кбит/с`
            : 'качество DASH';

      const repBase = textOf(rep, 'BaseURL') || textOf(rep, 'baseurl');
      const repResolved = repBase ? resolveUrl(repBase, setResolved) : setResolved;
      const segmentList = [...rep.children].find((el) => localName(el) === 'segmentlist');
      const segmentTemplate =
        [...rep.children].find((el) => localName(el) === 'segmenttemplate') || setTpl;
      const hasList = Boolean(segmentList);
      const hasTemplate = Boolean(segmentTemplate);
      const progressive =
        Boolean(repBase) &&
        !hasList &&
        !hasTemplate &&
        /\.(mp4|m4v|m4a|webm|aac|mp3)(\?|#|$)/i.test(repResolved);

      const url = progressive
        ? repResolved
        : `${baseUrl}${baseUrl.includes('#') ? '&' : '#'}ch_rep=${encodeURIComponent(repId)}`;

      variants.push({
        url,
        kind,
        label,
        width: Number.isFinite(width) ? width : null,
        height: Number.isFinite(height) ? height : null,
        bandwidth: Number.isFinite(bandwidth) ? bandwidth : null,
        repId,
        hasSegments: (hasList || templateLooksExpandable(segmentTemplate)) && !protectedBy,
        hasTemplate,
        progressive,
      });
    }
  }

  variants.sort(
    (a, b) => (b.height || 0) - (a.height || 0) || (b.bandwidth || 0) - (a.bandwidth || 0),
  );
  return { dynamic, protectedBy, variants };
}

/** Build a glue plan for one Representation with SegmentList (VOD). */
export function parseDashMedia(text: string, baseUrl: string, repId: string): StreamPlan {
  const empty: StreamPlan = {
    pieces: [],
    init: null,
    initRange: null,
    finished: false,
    protectedBy: null,
    seconds: 0,
    ext: 'mp4',
  };
  const parsed = parseDashManifest(text, baseUrl);
  if (parsed.protectedBy) {
    empty.protectedBy = parsed.protectedBy;
    return empty;
  }
  if (parsed.dynamic) return empty;

  let doc: Document | null = null;
  try {
    if (typeof DOMParser !== 'undefined') {
      doc = new DOMParser().parseFromString(String(text || ''), 'application/xml');
    }
  } catch {
    return empty;
  }
  if (!doc) return empty;

  const root =
    doc.getElementsByTagName('MPD')[0] ||
    doc.getElementsByTagName('mpd')[0] ||
    doc.documentElement;
  const rootBase = textOf(root, 'BaseURL') || textOf(root, 'baseurl');
  const period = [...doc.getElementsByTagName('*')].find((el) => localName(el) === 'period');
  const periodBase = period ? textOf(period, 'BaseURL') || textOf(period, 'baseurl') : '';
  let stack = resolveUrl(periodBase || rootBase || '.', baseUrl);

  const want = String(repId || '');
  let target: Element | null = null;
  let setEl: Element | null = null;
  for (const set of [...doc.getElementsByTagName('*')].filter((el) => localName(el) === 'adaptationset')) {
    for (const rep of [...set.children].filter((el) => localName(el) === 'representation')) {
      if (attr(rep, 'id') === want) {
        target = rep;
        setEl = set;
        break;
      }
    }
    if (target) break;
  }
  if (!target) return empty;

  const setBase = setEl ? textOf(setEl, 'BaseURL') || textOf(setEl, 'baseurl') : '';
  if (setBase) stack = resolveUrl(setBase, stack);
  const repBase = textOf(target, 'BaseURL') || textOf(target, 'baseurl');
  if (repBase) stack = resolveUrl(repBase, stack);

  const setTpl = setEl
    ? [...setEl.children].find((el) => localName(el) === 'segmenttemplate') || null
    : null;
  const list = [...target.children].find((el) => localName(el) === 'segmentlist');
  const tpl =
    [...target.children].find((el) => localName(el) === 'segmenttemplate') || setTpl;

  if (!list && !tpl) {
    // Progressive file — one «piece».
    if (repBase && /\.(mp4|m4v|m4a|webm)(\?|#|$)/i.test(stack)) {
      empty.pieces.push({
        url: stack,
        duration: 0,
        sequence: 0,
        key: null,
        range: null,
      });
      empty.finished = true;
      empty.ext = extensionOf(stack) || 'mp4';
    }
    return empty;
  }

  if (list) {
    const timescale = Number(attr(list, 'timescale') || '1') || 1;
    const durationUnits = Number(attr(list, 'duration') || '0') || 0;
    const pieceSeconds = durationUnits > 0 ? durationUnits / timescale : 0;

    const initEl = [...list.children].find((el) => localName(el) === 'initialization');
    if (initEl) {
      const src = attr(initEl, 'sourceURL') || attr(initEl, 'sourceurl');
      if (src) empty.init = resolveUrl(src, stack);
    }

    let sequence = 0;
    for (const seg of [...list.children].filter((el) => localName(el) === 'segmenturl')) {
      const media = attr(seg, 'media');
      if (!media) continue;
      empty.pieces.push({
        url: resolveUrl(media, stack),
        duration: pieceSeconds,
        sequence,
        key: null,
        range: null,
      });
      empty.seconds += pieceSeconds;
      sequence += 1;
    }
    empty.finished = empty.pieces.length > 0;
    empty.ext = 'mp4';
    return empty;
  }

  // SegmentTemplate → expand $Number$ / SegmentTimeline for open VOD.
  if (!tpl) return empty;
  const mediaTpl = attr(tpl, 'media');
  if (!mediaTpl) return empty;

  const timescale = Number(attr(tpl, 'timescale') || '1') || 1;
  const durationUnits = Number(attr(tpl, 'duration') || '0') || 0;
  const pieceSeconds = durationUnits > 0 ? durationUnits / timescale : 0;
  const startNumber = Number(attr(tpl, 'startNumber') || '1') || 1;
  const bandwidth = attr(target, 'bandwidth') ? Number(attr(target, 'bandwidth')) : 0;
  const initAttr = attr(tpl, 'initialization');
  if (initAttr) {
    empty.init = resolveUrl(
      expandDashTemplate(initAttr, { number: startNumber, time: 0, bandwidth, repId: want }),
      stack,
    );
  }

  const timeline = [...tpl.children].find((el) => localName(el) === 'segmenttimeline');
  type Tick = { number: number; time: number; duration: number };
  const ticks: Tick[] = [];

  if (timeline) {
    let number = startNumber;
    let time = 0;
    for (const s of [...timeline.children].filter((el) => localName(el) === 's')) {
      if (attr(s, 't')) time = Number(attr(s, 't')) || time;
      const d = Number(attr(s, 'd') || '0') || 0;
      const r = Number(attr(s, 'r') || '0') || 0;
      const count = 1 + Math.max(0, r);
      for (let i = 0; i < count; i++) {
        ticks.push({ number, time, duration: d });
        time += d;
        number += 1;
        if (ticks.length >= MAX_DASH_SEGMENTS) break;
      }
      if (ticks.length >= MAX_DASH_SEGMENTS) break;
    }
  } else if (durationUnits > 0) {
    const presentationSeconds = parseIsoDuration(attr(root, 'mediaPresentationDuration'));
    const totalUnits = presentationSeconds
      ? Math.ceil((presentationSeconds * timescale) / durationUnits) * durationUnits
      : 0;
    if (totalUnits > 0) {
      let time = 0;
      let number = startNumber;
      while (time + durationUnits <= totalUnits + 0.5 && ticks.length < MAX_DASH_SEGMENTS) {
        ticks.push({ number, time, duration: durationUnits });
        time += durationUnits;
        number += 1;
      }
    }
  }

  for (const tick of ticks) {
    const media = expandDashTemplate(mediaTpl, {
      number: tick.number,
      time: tick.time,
      bandwidth,
      repId: want,
    });
    const durSec = tick.duration > 0 ? tick.duration / timescale : pieceSeconds;
    empty.pieces.push({
      url: resolveUrl(media, stack),
      duration: durSec,
      sequence: tick.number,
      key: null,
      range: null,
    });
    empty.seconds += durSec;
  }
  empty.finished = empty.pieces.length > 0;
  empty.ext = 'mp4';
  return empty;
}

export function dashRepIdFromUrl(url: string): string | null {
  const href = String(url || '');
  const hash = href.includes('#') ? href.slice(href.indexOf('#') + 1) : '';
  const q = href.includes('?') ? href.slice(href.indexOf('?') + 1) : '';
  const bag = `${hash}&${q}`;
  const m = /(?:^|&)ch_rep=([^&]+)/i.exec(bag);
  return m ? decodeURIComponent(m[1]) : null;
}

export function dashManifestUrl(url: string): string {
  return String(url || '').replace(/#.*$/, '').replace(/\?ch_rep=[^&]+&?/, '?').replace(/\?$/, '');
}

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
  // Live / unfinished playlists are allowed: assemble current pieces; Stop keeps what landed.
  return null;
}

/** Soft tip when the playlist has no end (live). Assemble still runs. */
export function streamLiveNote(plan: Pick<StreamPlan, 'finished' | 'pieces'>): string | null {
  if (plan.finished) return null;
  if (!plan.pieces?.length) return null;
  return 'Прямой эфир: конца нет. Коплю новые куски, пока окно открыто. «Остановить» сохранит то, что уже скачалось.';
}

/** New pieces from a refreshed live playlist (same url is not downloaded twice). */
export function mergeLivePieces<T extends { url?: string }>(have: T[], incoming: T[]): T[] {
  const seen = new Set((have || []).map((piece) => String(piece?.url || '')).filter(Boolean));
  return (incoming || []).filter((piece) => {
    const url = String(piece?.url || '');
    return !!url && !seen.has(url);
  });
}

export function formatDuration(seconds: number): string {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}
