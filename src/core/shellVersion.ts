/**
 * Compare the bookmark copy with version.json on the site.
 * The ordinary bookmark loads the menu from the site. The full bookmark is a snapshot.
 */

export const SHELL_VERSION_URL = 'https://bogdanuz.github.io/ConsoleHelper/version.json';
export const SHELL_HUB_URL = 'https://bogdanuz.github.io/ConsoleHelper/';
export const SHELL_DISMISS_KEY = 'ch-shell-update-dismiss';

export type ShellCompareKind = 'update' | 'current' | 'ahead' | 'hidden' | 'unknown';

export type ShellCompare = {
  kind: ShellCompareKind;
  /** Yellow line: the site package is newer and the person has not hidden this version. */
  warn: boolean;
  text: string;
};

export function semverParts(value: string): number[] {
  return String(value || '')
    .trim()
    .replace(/^v/i, '')
    .split(/[.+-]/)
    .map((part) => parseInt(part, 10) || 0);
}

/** True when remote is a higher major.minor.patch than local. */
export function isNewerVersion(remote: string, local: string): boolean {
  const a = semverParts(remote);
  const b = semverParts(local);
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const x = a[i] || 0;
    const y = b[i] || 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}

export function compareShellVersion(input: {
  remote: string;
  local: string;
  /** Site version the person already hid with «Понятно». */
  dismissed?: string;
}): ShellCompare {
  const remote = String(input.remote || '').trim();
  const local = String(input.local || '').trim();
  const dismissed = String(input.dismissed || '').trim();
  if (!remote || !local) {
    return {
      kind: 'unknown',
      warn: false,
      text: 'Не удалось сверить версию с сайтом. Обычная закладка подтянет меню, когда сеть есть.',
    };
  }
  if (isNewerVersion(remote, local)) {
    if (dismissed === remote) {
      return {
        kind: 'hidden',
        warn: false,
        text: `На сайте ${remote}, закладка ${local}. Подсказку скрыл — полную закладку всё ещё можно скопировать на сайте.`,
      };
    }
    return {
      kind: 'update',
      warn: true,
      text: `На сайте уже ${remote} (закладка ${local}). Скопируй полную закладку заново.`,
    };
  }
  if (isNewerVersion(local, remote)) {
    return {
      kind: 'ahead',
      warn: false,
      text: `Закладка ${local} новее сайта (${remote}). Так бывает, пока обновление ещё не выложено.`,
    };
  }
  return {
    kind: 'current',
    warn: false,
    text: `Закладка ${local} — как на сайте. Меню обычной закладки подтягивается само.`,
  };
}
