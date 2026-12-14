import { concatMp4Parts, looksLikeFmp4 } from './mp4Mux';

/** Minimal mux.js surface used for MPEG-TS → fMP4. */
export type MuxJsLike = {
  mp4: {
    Transmuxer: new (opts?: {
      remux?: boolean;
      keepOriginalTimestamps?: boolean;
    }) => {
      on: (event: string, cb: (segment: MuxJsSegment) => void) => void;
      push: (data: Uint8Array) => void;
      flush: () => void;
    };
  };
};

export type MuxJsSegment = {
  type?: string;
  initSegment?: Uint8Array | ArrayBuffer | null;
  data?: Uint8Array | ArrayBuffer | null;
};

function asBytes(value: Uint8Array | ArrayBuffer | null | undefined): Uint8Array | null {
  if (!value) return null;
  if (value instanceof Uint8Array) return value.byteLength ? value : null;
  const view = new Uint8Array(value);
  return view.byteLength ? view : null;
}

/**
 * Transmux MPEG-TS bytes into a fragmented MP4 with one track kind.
 * `track`: `video` | `audio` | `auto` (first emitted track, or combined when remux).
 */
export function tsToFmp4(
  tsBytes: Uint8Array,
  muxjs: MuxJsLike,
  track: 'video' | 'audio' | 'auto' = 'auto',
): Uint8Array {
  if (!tsBytes?.byteLength) throw new Error('empty MPEG-TS');
  if (!muxjs?.mp4?.Transmuxer) throw new Error('mux.js Transmuxer missing');

  const remux = track === 'auto';
  const transmuxer = new muxjs.mp4.Transmuxer({
    remux,
    keepOriginalTimestamps: true,
  });

  let init: Uint8Array | null = null;
  const fragments: Uint8Array[] = [];
  let seenType: string | null = null;

  transmuxer.on('data', (segment) => {
    const type = String(segment?.type || '').toLowerCase();
    if (track === 'video' && type && type !== 'video') return;
    if (track === 'audio' && type && type !== 'audio') return;
    if (track !== 'auto' && type === 'combined') return;

    const initSeg = asBytes(segment.initSegment ?? null);
    const dataSeg = asBytes(segment.data ?? null);
    if (initSeg) {
      // Keep the init that matches the first accepted media fragment.
      if (!init || !fragments.length) init = initSeg;
      seenType = type || seenType;
    }
    if (dataSeg) {
      if (!init && initSeg) init = initSeg;
      fragments.push(dataSeg);
      seenType = type || seenType;
    }
  });

  transmuxer.push(tsBytes);
  transmuxer.flush();

  if (!init || !fragments.length) {
    throw new Error(
      track === 'auto'
        ? 'MPEG-TS did not yield an MP4 track'
        : `MPEG-TS has no ${track} track`,
    );
  }
  return concatMp4Parts([init, ...fragments]);
}

export function normalizeMuxExt(ext: string): string {
  const value = String(ext || '')
    .toLowerCase()
    .replace(/^\./, '');
  if (value === 'm4a' || value === 'm4v' || value === 'cmfv' || value === 'cmfa' || value === 'm4s') {
    return 'mp4';
  }
  if (value === 'm2ts' || value === 'mts' || value === 'mpegts') return 'ts';
  return value || 'mp4';
}

/**
 * Turn an assembled stream into fMP4 ready for mergeFmp4Av.
 * MPEG-TS goes through mux.js; fMP4 passes through.
 */
export function prepareTrackForAvMux(
  bytes: Uint8Array,
  ext: string,
  muxjs: MuxJsLike | null | undefined,
  role: 'video' | 'audio',
): Uint8Array {
  const kind = normalizeMuxExt(ext);
  if (kind === 'mp4') {
    if (!looksLikeFmp4(bytes)) throw new Error('MP4 is not fragmented');
    return bytes;
  }
  if (kind === 'ts') {
    if (!muxjs) throw new Error('mux.js not loaded');
    return tsToFmp4(bytes, muxjs, role);
  }
  throw new Error('unsupported stream type for mux');
}
