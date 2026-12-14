/**
 * SPA / lazy lists (§7.9 / §8.7): merge grids from several snapshots
 * without duplicating the same logical row.
 */

/** Stable key for «same row» across scroll snapshots. */
export function rowFingerprint(row: string[]): string {
  return row
    .map((c) => String(c ?? '').trim().replace(/\s+/g, ' ').toLowerCase())
    .filter(Boolean)
    .join('\t');
}

const padWidth = (rows: string[][]): string[][] => {
  const width = Math.max(0, ...rows.map((r) => r.length));
  return rows.map((r) => {
    const next = [...r];
    while (next.length < width) next.push('');
    return next;
  });
};

/**
 * Append rows from `incoming` that are not already in `base`.
 * Skips an incoming header that matches `base[0]`.
 */
export function mergeCaptureRows(
  base: string[][],
  incoming: string[][],
): { rows: string[][]; added: number } {
  const out = base.map((r) => [...r]);
  const seen = new Set(out.map(rowFingerprint).filter(Boolean));
  const headerFp = out[0] ? rowFingerprint(out[0]) : '';
  let added = 0;
  for (const row of incoming) {
    const fp = rowFingerprint(row);
    if (!fp) continue;
    if (headerFp && fp === headerFp) continue;
    if (seen.has(fp)) continue;
    seen.add(fp);
    out.push([...row]);
    added++;
  }
  return { rows: padWidth(out), added };
}
