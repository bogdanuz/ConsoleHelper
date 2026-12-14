/**
 * §2 / D34 — extension HUD for media: badge text, net summary, download queue labels.
 * Bookmark keeps tables first; extension surfaces files / video / audio.
 */

export type NetMediaKind = 'video' | 'audio' | 'image' | 'file' | 'icon' | string;

export type NetKindCounts = {
  total: number;
  video: number;
  audio: number;
  image: number;
  file: number;
  other: number;
};

export type ExtDownloadJob = {
  id: number;
  url: string;
  filename: string;
  state: 'in_progress' | 'complete' | 'interrupted' | 'unknown';
  startedAt: number;
};

export function emptyNetKindCounts(): NetKindCounts {
  return { total: 0, video: 0, audio: 0, image: 0, file: 0, other: 0 };
}

/** Count caught network entries by kind (icons fold into other). */
export function summarizeNetKinds(
  entries: Array<{ kind?: string } | null | undefined>,
): NetKindCounts {
  const out = emptyNetKindCounts();
  for (const item of entries || []) {
    if (!item) continue;
    const kind = String(item.kind || '').toLowerCase();
    out.total += 1;
    if (kind === 'video') out.video += 1;
    else if (kind === 'audio') out.audio += 1;
    else if (kind === 'image') out.image += 1;
    else if (kind === 'file') out.file += 1;
    else out.other += 1;
  }
  return out;
}

export type PanelTabRow = {
  id: number;
  title: string;
  caught: number;
  active: boolean;
};

/** Tabs worth showing: the open one, plus any that already caught files. */
export function pickPanelTabs(rows: PanelTabRow[], max = 6): PanelTabRow[] {
  const cap = Math.max(1, Math.floor(Number(max) || 6));
  const ranked = [...(rows || [])].sort(
    (a, b) => Number(b.active) - Number(a.active) || (b.caught || 0) - (a.caught || 0),
  );
  return ranked.filter((row) => row.active || (row.caught || 0) > 0).slice(0, cap);
}

export function formatTabListLabel(row: Pick<PanelTabRow, 'title' | 'caught' | 'active'>): string {
  const name = shortTabTitle(row.title) || 'Вкладка';
  const count = (row.caught || 0) > 0 ? ` · ${row.caught}` : '';
  const here = row.active ? ' · сейчас' : '';
  return `${name}${count}${here}`;
}

/** Short label of the browser tab the side panel is watching. */
export function shortTabTitle(title: string): string {
  const text = String(title || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '';
  return text.length > 42 ? `${text.slice(0, 39).trimEnd()}…` : text;
}

/** Short Russian line for the side panel status. */
export function formatNetHintRu(counts: NetKindCounts, tabTitle = ''): string {
  const name = shortTabTitle(tabTitle);
  const where = name ? `Вкладка «${name}». ` : '';
  if (!counts.total) {
    return `${where}Сеть вкладки пока пуста для медиа. Открой ролик или страницу с файлами — адреса подтянутся сами.`;
  }
  const parts: string[] = [];
  if (counts.video) parts.push(`видео ${counts.video}`);
  if (counts.audio) parts.push(`аудио ${counts.audio}`);
  if (counts.image) parts.push(`картинки ${counts.image}`);
  if (counts.file) parts.push(`файлы ${counts.file}`);
  if (counts.other) parts.push(`ещё ${counts.other}`);
  const detail = parts.length ? ` (${parts.join(', ')})` : '';
  return `${where}Поймано в сети: ${counts.total}${detail}. Жми «Файлы и видео» — список уже ждёт.`;
}

/**
 * Badge on the extension icon.
 * Prefer active downloads; else show caught media count (capped).
 */
export function formatActionBadge(opts: {
  downloading: number;
  caught: number;
  /** 0–100 while a long video is being glued. Wins over the download count. */
  gluePercent?: number | null;
}): { text: string; title: string; color?: string } {
  if (opts.gluePercent != null && Number.isFinite(opts.gluePercent)) {
    const n = Math.max(0, Math.min(100, Math.round(opts.gluePercent)));
    return {
      text: `${n}%`,
      title: `Склейка ролика: ${n}%`,
      color: '#e6c07b',
    };
  }
  const down = Math.max(0, Math.floor(opts.downloading || 0));
  const caught = Math.max(0, Math.floor(opts.caught || 0));
  if (down > 0) {
    const text = down > 9 ? '9+' : `↓${down}`;
    return {
      text,
      title: `Скачивается файлов: ${down}`,
      color: '#1a7f37',
    };
  }
  if (caught > 0) {
    const text = caught > 99 ? '99+' : String(caught);
    return {
      text,
      title: `Поймано адресов медиа/файлов на вкладке: ${caught}`,
      color: '#3d8bff',
    };
  }
  return { text: '', title: 'ConsoleHelper' };
}

export function countActiveDownloads(jobs: Array<Pick<ExtDownloadJob, 'state'>>): number {
  return (jobs || []).filter((j) => j.state === 'in_progress').length;
}

/** Keep only recent / active jobs so the map does not grow forever. */
export function pruneDownloadJobs(
  jobs: ExtDownloadJob[],
  opts?: { maxAgeMs?: number; now?: number },
): ExtDownloadJob[] {
  const now = opts?.now ?? Date.now();
  const maxAgeMs = opts?.maxAgeMs ?? 30 * 60 * 1000;
  return jobs.filter((j) => j.state === 'in_progress' || now - j.startedAt < maxAgeMs).slice(-40);
}

export function formatDownloadQueueHint(active: number, lastName?: string): string {
  if (active <= 0) return '';
  const name = lastName ? ` · ${lastName}` : '';
  return active === 1
    ? `Скачивается 1 файл${name}`
    : `Скачивается файлов: ${active}${name}`;
}
