/**
 * Qualities already requested by the player (open playback URLs).
 * The address is used as-is. Signatures are not refreshed and DRM is not bypassed.
 */

const VIDEO_ITAG: Record<number, { height: number; progressive?: boolean }> = {
  18: { height: 360, progressive: true },
  22: { height: 720, progressive: true },
  37: { height: 1080, progressive: true },
  38: { height: 3072, progressive: true },
  59: { height: 480, progressive: true },
  78: { height: 480, progressive: true },
  160: { height: 144 },
  133: { height: 240 },
  134: { height: 360 },
  135: { height: 480 },
  136: { height: 720 },
  137: { height: 1080 },
  264: { height: 1440 },
  266: { height: 2160 },
  298: { height: 720 },
  299: { height: 1080 },
  278: { height: 144 },
  242: { height: 240 },
  243: { height: 360 },
  244: { height: 480 },
  247: { height: 720 },
  248: { height: 1080 },
  271: { height: 1440 },
  313: { height: 2160 },
  302: { height: 720 },
  303: { height: 1080 },
  308: { height: 1440 },
  315: { height: 2160 },
  394: { height: 144 },
  395: { height: 240 },
  396: { height: 360 },
  397: { height: 480 },
  398: { height: 720 },
  399: { height: 1080 },
};

const AUDIO_ITAG: Record<number, string> = {
  139: 'звук AAC',
  140: 'звук AAC',
  141: 'звук AAC',
  171: 'звук AAC',
  172: 'звук AAC',
  249: 'звук Opus',
  250: 'звук Opus',
  251: 'звук Opus',
  256: 'звук AAC',
  258: 'звук AAC',
  327: 'звук AAC',
  338: 'звук Opus',
};

export type OpenPlayback = {
  /** Shared clip id. Empty when this address should not be merged with others. */
  groupId: string;
  kind: 'video' | 'audio';
  label: string;
  height: number | null;
  bytes: number | null;
  /** Picture and sound are already in this one file. */
  progressive: boolean;
  /** The address already carries the player's signature. We do not refresh it. */
  signed: boolean;
  /** expire= in the address is already in the past. */
  stale: boolean;
};

function param(url: URL, names: string[]): string {
  for (const name of names) {
    const value = url.searchParams.get(name);
    if (value) return value;
  }
  return '';
}

function readHeight(raw: string): number | null {
  const match = String(raw || '').match(/(\d{3,4})/);
  if (!match) return null;
  const height = Number(match[1]);
  if (height < 144 || height > 8000) return null;
  return height;
}

function hostFamily(hostname: string): string {
  const host = String(hostname || '').toLowerCase();
  if (host.endsWith('googlevideo.com')) return 'googlevideo.com';
  return host;
}

/** Label one playback address the page already loaded. Returns null for ordinary files. */
export function describeOpenPlayback(raw: string, nowMs = Date.now()): OpenPlayback | null {
  let url: URL;
  try {
    url = new URL(String(raw || ''));
  } catch {
    return null;
  }
  const path = url.pathname.toLowerCase();
  const playbackPath = path.includes('videoplayback') || hostFamily(url.hostname) === 'googlevideo.com';
  const mime = param(url, ['mime', 'mime_type']).toLowerCase();
  const itag = Number(param(url, ['itag'])) || 0;
  if (mime.startsWith('image/') || mime.startsWith('text/')) return null;
  if (!playbackPath && itag <= 0) return null;

  const audioLabel = AUDIO_ITAG[itag] || '';
  const videoInfo = VIDEO_ITAG[itag];
  const audio = mime.startsWith('audio/') || !!audioLabel;
  const height = audio ? null : readHeight(param(url, ['h', 'height', 'res'])) || videoInfo?.height || null;
  let label = audio ? audioLabel : '';
  if (audio && !label) {
    if (mime.includes('opus')) label = 'звук Opus';
    else if (mime.includes('mp4') || mime.includes('aac')) label = 'звук AAC';
    else label = 'звук';
  }
  if (!audio) {
    if (height) label = height + 'p';
    else if (itag) label = 'качество ' + itag;
    else if (mime.startsWith('video/') || playbackPath) label = 'ролик';
    else return null;
  }
  const token = param(url, ['id', 'docid', 'video_id']);
  const groupId = token.length >= 6 ? hostFamily(url.hostname) + '|' + token : '';
  const bytes = Number(param(url, ['clen', 'content_length'])) || 0;
  const expire = Number(param(url, ['expire'])) || 0;
  const signed = ['sig', 'signature', 'lsig', 'n'].some((key) => url.searchParams.has(key));
  return {
    groupId,
    kind: audio ? 'audio' : 'video',
    label,
    height,
    bytes: bytes > 0 ? bytes : null,
    progressive: !audio && !!videoInfo?.progressive,
    signed,
    stale: expire > 0 && expire * 1000 < nowMs,
  };
}

export type PlaybackMember<T> = { row: T; info: OpenPlayback };

/** Several qualities of one clip the player already asked for. Single addresses stay out. */
export function groupOpenPlaybackRows<T extends { url: string }>(
  rows: T[],
  nowMs = Date.now(),
): Array<{ parentKey: string; members: PlaybackMember<T>[] }> {
  const buckets = new Map<string, PlaybackMember<T>[]>();
  for (const row of rows || []) {
    const info = describeOpenPlayback(row?.url, nowMs);
    if (!info?.groupId) continue;
    const list = buckets.get(info.groupId) || [];
    list.push({ row, info });
    buckets.set(info.groupId, list);
  }
  const out: Array<{ parentKey: string; members: PlaybackMember<T>[] }> = [];
  for (const [groupId, members] of buckets) {
    if (members.length < 2) continue;
    members.sort(
      (a, b) =>
        (b.info.height || 0) - (a.info.height || 0) ||
        Number(a.info.kind === 'audio') - Number(b.info.kind === 'audio'),
    );
    out.push({
      parentKey: 'https://playback.invalid/g/' + encodeURIComponent(groupId),
      members,
    });
  }
  return out;
}
