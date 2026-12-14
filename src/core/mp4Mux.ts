/**
 * Merge video-only + audio-only fragmented MP4 (DASH/CMAF/HLS fMP4) into one
 * playable file. Copies samples as-is — no re-encode, no ffmpeg.
 *
 * Algorithm: combine moov tracks, interleave moof/mdat, patch track ids and
 * fragment sequence numbers so players see one container with both tracks.
 */

export type Mp4Box = {
  type: string;
  start: number;
  end: number;
  dataStart: number;
};

export function parseMp4Boxes(data: Uint8Array, start = 0, end = data.length): Mp4Box[] {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const boxes: Mp4Box[] = [];
  let offset = start;
  while (offset + 8 <= end) {
    let size = view.getUint32(offset);
    const type = String.fromCharCode(data[offset + 4], data[offset + 5], data[offset + 6], data[offset + 7]);
    let dataStart = offset + 8;
    if (size === 1) {
      if (offset + 16 > end) break;
      const hi = view.getUint32(offset + 8);
      const lo = view.getUint32(offset + 12);
      size = hi * 0x100000000 + lo;
      dataStart = offset + 16;
    } else if (size === 0) {
      size = end - offset;
    }
    if (size < 8 || offset + size > end) break;
    boxes.push({ type, start: offset, end: offset + size, dataStart });
    offset += size;
  }
  return boxes;
}

export function findMp4Box(boxes: Mp4Box[], type: string): Mp4Box | undefined {
  return boxes.find((box) => box.type === type);
}

function childBoxes(data: Uint8Array, box: Mp4Box): Mp4Box[] {
  return parseMp4Boxes(data, box.dataStart, box.end);
}

function sliceBox(data: Uint8Array, box: Mp4Box): Uint8Array {
  return data.slice(box.start, box.end);
}

export function buildMp4Box(type: string, payload: Uint8Array): Uint8Array {
  const out = new Uint8Array(8 + payload.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, out.length);
  out[4] = type.charCodeAt(0);
  out[5] = type.charCodeAt(1);
  out[6] = type.charCodeAt(2);
  out[7] = type.charCodeAt(3);
  out.set(payload, 8);
  return out;
}

export function concatMp4Parts(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function readU32(data: Uint8Array, offset: number): number {
  return new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(offset);
}

function writeU32(data: Uint8Array, offset: number, value: number): void {
  new DataView(data.buffer, data.byteOffset, data.byteLength).setUint32(offset, value);
}

function boxVersion(data: Uint8Array, box: Mp4Box): number {
  return data[box.dataStart] ?? 0;
}

type Fmp4Source = {
  data: Uint8Array;
  ftyp: Mp4Box;
  moov: Mp4Box;
  trak: Mp4Box;
  mvex: Mp4Box;
  trackId: number;
  fragments: { moof: Mp4Box; mdat: Mp4Box }[];
};

function trackHeaderId(data: Uint8Array, tkhd: Mp4Box): number {
  return readU32(data, tkhd.dataStart + (boxVersion(data, tkhd) === 1 ? 20 : 12));
}

function analyzeFmp4(data: Uint8Array): Fmp4Source {
  const top = parseMp4Boxes(data);
  const ftyp = findMp4Box(top, 'ftyp');
  const moov = findMp4Box(top, 'moov');
  if (!ftyp || !moov) throw new Error('not a fragmented MP4');
  const moovChildren = childBoxes(data, moov);
  const trak = findMp4Box(moovChildren, 'trak');
  const mvex = findMp4Box(moovChildren, 'mvex');
  if (!trak || !mvex) throw new Error('MP4 is not fragmented (no trak/mvex)');
  const tkhd = findMp4Box(childBoxes(data, trak), 'tkhd');
  if (!tkhd) throw new Error('track header not found');
  const fragments: { moof: Mp4Box; mdat: Mp4Box }[] = [];
  for (let index = 0; index < top.length; index += 1) {
    if (top[index].type === 'moof') {
      const mdat = top[index + 1];
      if (!mdat || mdat.type !== 'mdat') throw new Error('fragment without mdat');
      fragments.push({ moof: top[index], mdat });
    }
  }
  if (!fragments.length) throw new Error('MP4 has no fragments');
  return {
    data,
    ftyp,
    moov,
    trak,
    mvex,
    trackId: trackHeaderId(data, tkhd),
    fragments,
  };
}

function patchedMvhd(video: Fmp4Source, audioTrackId: number): Uint8Array {
  const mvhd = findMp4Box(childBoxes(video.data, video.moov), 'mvhd');
  if (!mvhd) throw new Error('movie header not found');
  const copy = sliceBox(video.data, mvhd);
  writeU32(copy, copy.length - 4, Math.max(video.trackId, audioTrackId) + 1);
  return copy;
}

function retrackTrak(trak: Uint8Array, trackId: number): Uint8Array {
  const tkhd = findMp4Box(parseMp4Boxes(trak, 8, trak.length), 'tkhd');
  if (!tkhd) throw new Error('track header not found');
  writeU32(trak, tkhd.dataStart + (boxVersion(trak, tkhd) === 1 ? 20 : 12), trackId);
  return trak;
}

function buildMvex(video: Fmp4Source, audio: Fmp4Source, audioTrackId: number): Uint8Array {
  const videoMvex = childBoxes(video.data, video.mvex);
  const mehd = findMp4Box(videoMvex, 'mehd');
  const videoTrex = findMp4Box(videoMvex, 'trex');
  const audioTrex = findMp4Box(childBoxes(audio.data, audio.mvex), 'trex');
  if (!videoTrex || !audioTrex) throw new Error('track extends box not found');
  const audioTrexCopy = sliceBox(audio.data, audioTrex);
  writeU32(audioTrexCopy, audioTrex.dataStart - audioTrex.start + 4, audioTrackId);
  const children: Uint8Array[] = [];
  if (mehd) children.push(sliceBox(video.data, mehd));
  children.push(sliceBox(video.data, videoTrex), audioTrexCopy);
  return buildMp4Box('mvex', concatMp4Parts(children));
}

function buildMoov(video: Fmp4Source, audio: Fmp4Source, audioTrackId: number): Uint8Array {
  const moovChildren = childBoxes(video.data, video.moov);
  const mvhd = patchedMvhd(video, audioTrackId);
  const meta = findMp4Box(moovChildren, 'meta');
  const videoTrak = sliceBox(video.data, video.trak);
  const audioTrak = retrackTrak(sliceBox(audio.data, audio.trak), audioTrackId);
  const mvex = buildMvex(video, audio, audioTrackId);
  const children = [mvhd];
  if (meta) children.push(sliceBox(video.data, meta));
  children.push(videoTrak, audioTrak, mvex);
  return buildMp4Box('moov', concatMp4Parts(children));
}

function rewriteMoof(
  data: Uint8Array,
  moofBox: Mp4Box,
  trackId: number | null,
  sequence: number,
): Uint8Array {
  const moof = sliceBox(data, moofBox);
  const moofChildren = parseMp4Boxes(moof, 8, moof.length);
  const mfhd = findMp4Box(moofChildren, 'mfhd');
  if (!mfhd) throw new Error('movie fragment header not found');
  writeU32(moof, mfhd.dataStart + 4, sequence);
  if (trackId !== null) {
    const traf = findMp4Box(moofChildren, 'traf');
    const tfhd = traf ? findMp4Box(parseMp4Boxes(moof, traf.dataStart, traf.end), 'tfhd') : undefined;
    if (!tfhd) throw new Error('track fragment header not found');
    writeU32(moof, tfhd.dataStart + 4, trackId);
  }
  return moof;
}

/** True when bytes look like fragmented MP4 with init + at least one moof/mdat. */
export function looksLikeFmp4(data: Uint8Array): boolean {
  try {
    analyzeFmp4(data);
    return true;
  } catch {
    return false;
  }
}

/**
 * Merge video-only and audio-only fMP4 into one file with both tracks.
 * Throws if either side is not fragmented MP4.
 */
export function mergeFmp4Av(video: Uint8Array, audio: Uint8Array): Uint8Array {
  const videoSource = analyzeFmp4(video);
  const audioSource = analyzeFmp4(audio);
  const audioTrackId = videoSource.trackId === 1 ? 2 : 1;
  const moov = buildMoov(videoSource, audioSource, audioTrackId);
  const parts: Uint8Array[] = [sliceBox(video, videoSource.ftyp), moov];
  let sequence = 1;
  const fragmentCount = Math.max(videoSource.fragments.length, audioSource.fragments.length);
  for (let index = 0; index < fragmentCount; index += 1) {
    const videoFragment = videoSource.fragments[index];
    if (videoFragment) {
      parts.push(rewriteMoof(video, videoFragment.moof, null, sequence));
      parts.push(video.subarray(videoFragment.mdat.start, videoFragment.mdat.end));
      sequence += 1;
    }
    const audioFragment = audioSource.fragments[index];
    if (audioFragment) {
      parts.push(rewriteMoof(audio, audioFragment.moof, audioTrackId, sequence));
      parts.push(audio.subarray(audioFragment.mdat.start, audioFragment.mdat.end));
      sequence += 1;
    }
  }
  return concatMp4Parts(parts);
}

/** Exts we can merge after optional MPEG-TS → fMP4 (see tsToFmp4). */
export function canMuxAssembledStreams(videoExt: string, audioExt: string): boolean {
  const ok = (ext: string) => {
    const value = String(ext || '')
      .toLowerCase()
      .replace(/^\./, '');
    return (
      value === 'mp4' ||
      value === 'm4a' ||
      value === 'm4v' ||
      value === 'm4s' ||
      value === 'ts' ||
      value === 'm2ts' ||
      value === 'mts'
    );
  };
  return ok(videoExt) && ok(audioExt);
}
