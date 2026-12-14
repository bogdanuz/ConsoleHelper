/** Script URLs for a library: extension copy first, then the site. */

export function vendorScriptUrls(
  file: string,
  opts?: { extVendor?: string | null; toolsBase?: string | null },
): string[] {
  const name = String(file || '')
    .replace(/\\/g, '/')
    .split('/')
    .pop();
  if (!name) return [];
  const out: string[] = [];
  const ext = String(opts?.extVendor || '');
  if (ext) {
    try {
      const root = ext.endsWith('/') ? ext : `${ext}/`;
      out.push(new URL(name, root).href);
    } catch {
      /* ignore a bad extension root */
    }
  }
  const base = String(opts?.toolsBase || '');
  if (base) {
    try {
      out.push(new URL(`../vendor/${name}`, base).href);
    } catch {
      /* ignore */
    }
    try {
      out.push(new URL(`vendor/${name}`, base).href);
    } catch {
      /* ignore */
    }
  }
  return out;
}
