/**
 * Shared keyboard helpers for panels (§8.3).
 */

/** True for Escape in every browser spelling we care about. */
export function isEscKey(event: { key?: string; code?: string }): boolean {
  return event.key === 'Escape' || event.key === 'Esc' || event.code === 'Escape';
}

const tipSeenMemory = new Set<string>();

/**
 * One-time tip per tool id. Returns the text the first time, then null.
 * Survives reloads via localStorage when available.
 */
export function consumeFirstTip(toolId: string, message: string): string | null {
  const id = String(toolId || '').trim();
  const text = String(message || '').trim();
  if (!id || !text) return null;
  if (tipSeenMemory.has(id)) return null;
  const key = `ch-first-tip:${id}`;
  try {
    if (localStorage.getItem(key)) {
      tipSeenMemory.add(id);
      return null;
    }
    localStorage.setItem(key, '1');
  } catch {
    /* private mode — still only once per page session via memory */
  }
  tipSeenMemory.add(id);
  return text;
}

/** Test helper: forget tips (memory + storage). */
export function resetFirstTips(toolId?: string): void {
  if (toolId) {
    tipSeenMemory.delete(toolId);
    try {
      localStorage.removeItem(`ch-first-tip:${toolId}`);
    } catch {
      /* ignore */
    }
    return;
  }
  tipSeenMemory.clear();
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith('ch-first-tip:')) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  } catch {
    /* ignore */
  }
}
