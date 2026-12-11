import { describe, expect, it } from 'vitest';
import {
  buildStoreZip,
  crc32,
  extensionOf,
  fileLabel,
  fileNameFromUrl,
  filterByExtension,
  formatBytes,
  formatDuration,
  isClosedSource,
  parseHlsMedia,
  pieceIv,
  streamProblem,
  isLikelyJunkImage,
  isSegmentedStream,
  kindFromType,
  kindFromUrl,
  listExtensions,
  parseHlsMaster,
  preferLargerImageUrl,
  uniqueName,
  videoLabel,
} from '../../src/core/mediaGrab';

describe('media grab', () => {
  it('sorts addresses into image, audio, video, and icon', () => {
    expect(kindFromUrl('https://cdn.example/track.mp3?play=1')).toBe('audio');
    expect(kindFromUrl('https://cdn.example/clip.webm')).toBe('video');
    expect(kindFromUrl('https://cdn.example/photo.JPEG')).toBe('image');
    expect(kindFromUrl('https://cdn.example/favicon.ico')).toBe('icon');
    expect(kindFromType('audio/mpeg')).toBe('audio');
    expect(kindFromType('image/png')).toBe('image');
  });

  it('keeps the file name the site used', () => {
    expect(fileNameFromUrl('https://cdn.example/media/%D0%B7%D0%B2%D1%83%D0%BA.mp3', 'audio')).toBe('звук.mp3');
  });

  it('hides tiny icons but keeps a photo', () => {
    expect(isLikelyJunkImage({ url: 'https://cdn.example/sprite.png', width: 16, height: 16 })).toBe(true);
    expect(isLikelyJunkImage({ url: 'https://cdn.example/cover.jpg', name: 'cover.jpg', width: 800, height: 600 })).toBe(
      false,
    );
  });

  it('asks for a larger picture when the address is a thumbnail', () => {
    const larger = preferLargerImageUrl('https://cdn.example/pic-150x150.jpg?w=200&h=200');
    expect(larger).toBe('https://cdn.example/pic.jpg');
    expect(formatBytes(2 * 1048576)).toBe('2.00 МБ');
    expect(formatBytes(null)).toBe('размер неизвестен');
    expect(videoLabel('https://cdn.example/film-1920x1080.mp4')).toBe('1920×1080');
    expect(videoLabel('https://cdn.example/film.mp4', 1280, 720)).toBe('1280×720');
  });

  it('sorts documents, archives, and subtitles into files', () => {
    expect(kindFromUrl('https://cdn.example/report.pdf')).toBe('file');
    expect(kindFromUrl('https://cdn.example/list.XLSX?v=2')).toBe('file');
    expect(kindFromUrl('https://cdn.example/pack.7z')).toBe('file');
    expect(kindFromUrl('https://cdn.example/lines.vtt')).toBe('file');
    expect(kindFromUrl('https://cdn.example/page.html')).toBe(null);
    expect(kindFromType('application/pdf')).toBe('file');
    expect(kindFromType('application/vnd.openxmlformats-officedocument.wordprocessingml.document')).toBe('file');
    expect(fileLabel('docx')).toBe('документ');
    expect(fileLabel('csv')).toBe('таблица');
    expect(fileLabel('rar')).toBe('архив');
    expect(fileLabel('srt')).toBe('субтитры');
    expect(fileLabel('xyz')).toBe('файл');
  });

  it('lists extensions and filters by one', () => {
    const rows = [
      { url: 'https://cdn.example/a.PNG' },
      { url: 'https://cdn.example/b.jpg?x=1' },
      { url: 'https://cdn.example/c.png' },
      { url: 'https://cdn.example/noext' },
    ];
    expect(extensionOf('https://cdn.example/a.PNG')).toBe('png');
    expect(extensionOf('https://cdn.example/noext')).toBe('');
    expect(listExtensions(rows)).toEqual(['jpg', 'png']);
    expect(filterByExtension(rows, 'png').length).toBe(2);
    expect(filterByExtension(rows, '').length).toBe(4);
  });

  it('marks streams from pieces and closed sources', () => {
    expect(isSegmentedStream('https://cdn.example/live/master.m3u8?t=1')).toBe(true);
    expect(isSegmentedStream('https://cdn.example/dash/manifest.mpd')).toBe(true);
    expect(isSegmentedStream('https://cdn.example/clip.mp4')).toBe(false);
    expect(isClosedSource('blob:https://site.example/1234')).toBe(true);
    expect(isClosedSource('https://cdn.example/clip.mp4')).toBe(false);
  });

  it('keeps two files with the same name apart', () => {
    const used = new Set<string>();
    expect(uniqueName('icon.png', used)).toBe('icon.png');
    expect(uniqueName('icon.png', used)).toBe('icon (2).png');
    expect(uniqueName('icon.png', used)).toBe('icon (3).png');
    expect(uniqueName('a/b:c.png', used)).toBe('a_b_c.png');
  });

  it('builds a zip archive that lists every file', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    const zip = buildStoreZip([
      { name: 'one.txt', data: new TextEncoder().encode('first') },
      { name: 'значок.png', data: new Uint8Array([1, 2, 3]) },
    ]);
    const view = new DataView(zip.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    const end = zip.length - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 10, true)).toBe(2);
    const centralAt = view.getUint32(end + 16, true);
    expect(view.getUint32(centralAt, true)).toBe(0x02014b50);
    const text = new TextDecoder().decode(zip);
    expect(text).toContain('one.txt');
    expect(text).toContain('first');
    expect(text).toContain('значок.png');
  });

  it('reads qualities from a stream playlist', () => {
    const master = [
      '#EXTM3U',
      '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",NAME="Main",URI="audio/main.m3u8"',
      '#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360',
      'low/index.m3u8',
      '#EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080,CODECS="avc1.640028,mp4a.40.2"',
      'https://cdn.example/hd/index.m3u8',
    ].join('\n');
    const variants = parseHlsMaster(master, 'https://cdn.example/live/master.m3u8');
    expect(variants.map((v) => v.label)).toEqual(['1080p', '360p', 'Main']);
    expect(variants[1].url).toBe('https://cdn.example/live/low/index.m3u8');
    expect(variants[2].kind).toBe('audio');
    expect(parseHlsMaster('#EXTM3U\n#EXTINF:4,\nseg1.ts', 'https://cdn.example/x.m3u8')).toEqual([]);
    expect(parseHlsMaster('not a playlist', 'https://cdn.example/x.m3u8')).toEqual([]);
  });
});

describe('gluing a stream from pieces', () => {
  const base = 'https://cdn.example/live/hd/index.m3u8';

  it('lists the pieces of a finished stream in order', () => {
    const plan = parseHlsMedia(
      ['#EXTM3U', '#EXT-X-MEDIA-SEQUENCE:7', '#EXTINF:4.0,', 'seg7.ts', '#EXTINF:3.5,', 'https://other.example/seg8.ts', '#EXT-X-ENDLIST'].join('\n'),
      base,
    );
    expect(plan.pieces.map((piece) => [piece.url, piece.sequence])).toEqual([
      ['https://cdn.example/live/hd/seg7.ts', 7],
      ['https://other.example/seg8.ts', 8],
    ]);
    expect(plan.seconds).toBe(7.5);
    expect(plan.ext).toBe('ts');
    expect(streamProblem(plan)).toBe(null);
    expect(formatDuration(plan.seconds)).toBe('0:08');
    expect(formatDuration(3725)).toBe('1:02:05');
  });

  it('keeps the start piece of an mp4 stream and byte ranges', () => {
    const plan = parseHlsMedia(
      [
        '#EXTM3U',
        '#EXT-X-MAP:URI="init.mp4",BYTERANGE="700@0"',
        '#EXTINF:4,',
        '#EXT-X-BYTERANGE:1000@700',
        'all.m4s',
        '#EXTINF:4,',
        '#EXT-X-BYTERANGE:500',
        'all.m4s',
        '#EXT-X-ENDLIST',
      ].join('\n'),
      base,
    );
    expect(plan.init).toBe('https://cdn.example/live/hd/init.mp4');
    expect(plan.initRange).toEqual({ offset: 0, length: 700 });
    expect(plan.pieces.map((piece) => piece.range)).toEqual([
      { offset: 700, length: 1000 },
      { offset: 1700, length: 500 },
    ]);
    expect(plan.ext).toBe('mp4');
  });

  it('reads the simple AES-128 lock and its starting vector', () => {
    const plan = parseHlsMedia(
      [
        '#EXTM3U',
        '#EXT-X-MEDIA-SEQUENCE:258',
        '#EXT-X-KEY:METHOD=AES-128,URI="key.bin"',
        '#EXTINF:4,',
        'a.ts',
        '#EXT-X-KEY:METHOD=AES-128,URI="key2.bin",IV=0x000102030405060708090A0B0C0D0E0F',
        '#EXTINF:4,',
        'b.ts',
        '#EXT-X-ENDLIST',
      ].join('\n'),
      base,
    );
    expect(plan.protectedBy).toBe(null);
    expect(plan.pieces[0].key?.uri).toBe('https://cdn.example/live/hd/key.bin');
    expect([...pieceIv(plan.pieces[0])].slice(14)).toEqual([1, 2]);
    expect([...pieceIv(plan.pieces[1])]).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  });

  it('refuses a live broadcast and a DRM-protected stream in plain words', () => {
    const live = parseHlsMedia('#EXTM3U\n#EXTINF:4,\na.ts', base);
    expect(streamProblem(live)).toContain('прямой эфир');
    const locked = parseHlsMedia('#EXTM3U\n#EXT-X-KEY:METHOD=SAMPLE-AES,URI="skd://x"\n#EXTINF:4,\na.ts\n#EXT-X-ENDLIST', base);
    expect(streamProblem(locked)).toContain('защищён');
    expect(streamProblem(parseHlsMedia('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nlow.m3u8', base))).toContain('Выбери качество');
    expect(parseHlsMedia('#EXTM3U\n#EXTINF:4,\na.aac\n#EXT-X-ENDLIST', base).ext).toBe('aac');
  });
});
