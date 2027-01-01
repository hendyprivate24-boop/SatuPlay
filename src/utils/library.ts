import {
  GameEntry,
  GameFormInput,
  GameStatus,
  LibrarySummary,
  PLATFORM_LIST,
  PlatformId,
  PlatformStatRow,
  SortOption,
} from '../types/game';

import { extractDriveLetter } from './driveScanner';

export type LibraryFilterKey =
  | { type: 'all' }
  | { type: 'recent' }
  | { type: 'favorites' }
  | { type: 'installed' }
  | { type: 'hidden' }
  | { type: 'platform'; platform: PlatformId }
  | { type: 'drive'; drives: string[] }
  | { type: 'collection'; collectionId: string };

export function filterAndSortGames(
  games: GameEntry[],
  filter: LibraryFilterKey,
  searchQuery: string,
  statusFilter: GameStatus | 'all',
  sortBy: SortOption,
): GameEntry[] {
  const q = searchQuery.trim().toLowerCase();

  const filtered = games.filter((game) => {
    if (filter.type === 'hidden') {
      if (!game.hidden) return false;
    } else if (game.hidden) {
      return false;
    }

    if (filter.type === 'favorites' && !game.favorite) return false;
    if (filter.type === 'installed' && !game.installed) return false;
    if (filter.type === 'recent' && !game.lastPlayedIso) return false;
    if (filter.type === 'platform' && game.platform !== filter.platform) return false;
    if (filter.type === 'drive') {
      const drv = extractDriveLetter(game.executablePath || game.installDir);
      if (!drv || !filter.drives.includes(drv)) return false;
    }
    if (filter.type === 'collection' && !game.collectionIds.includes(filter.collectionId)) return false;

    if (statusFilter !== 'all' && game.status !== statusFilter) return false;

    if (q) {
      const haystack = `${game.title} ${game.genre} ${game.developer} ${game.platform}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'title':
        return a.title.localeCompare(b.title, 'id');
      case 'playtime':
        return b.playtimeMinutes - a.playtimeMinutes;
      case 'size':
        return b.sizeGB - a.sizeGB;
      case 'lastPlayed':
      default: {
        const ta = a.lastPlayedIso ? Date.parse(a.lastPlayedIso) : 0;
        const tb = b.lastPlayedIso ? Date.parse(b.lastPlayedIso) : 0;
        if (tb !== ta) return tb - ta;
        return a.title.localeCompare(b.title, 'id');
      }
    }
  });
}

export function computeLibrarySummary(games: GameEntry[]): LibrarySummary {
  const rowMap = new Map<PlatformId, PlatformStatRow>();
  for (const meta of PLATFORM_LIST) {
    rowMap.set(meta.id, {
      platform: meta.id,
      label: meta.label,
      count: 0,
      installedCount: 0,
      totalMinutes: 0,
      totalSizeGB: 0,
    });
  }

  let visibleCount = 0;
  let installedGames = 0;
  let hiddenCount = 0;
  let totalMinutes = 0;
  let totalSizeGB = 0;
  let favoriteCount = 0;

  for (const g of games) {
    if (g.hidden) {
      hiddenCount += 1;
      continue;
    }
    visibleCount += 1;
    if (g.installed) installedGames += 1;
    if (g.favorite) favoriteCount += 1;
    totalMinutes += g.playtimeMinutes;
    totalSizeGB += g.sizeGB;

    const row = rowMap.get(g.platform);
    if (row) {
      row.count += 1;
      if (g.installed) row.installedCount += 1;
      row.totalMinutes += g.playtimeMinutes;
      row.totalSizeGB = Math.round((row.totalSizeGB + g.sizeGB) * 10) / 10;
    }
  }

  return {
    totalGames: visibleCount,
    installedGames,
    hiddenCount,
    totalMinutes,
    totalSizeGB: Math.round(totalSizeGB * 10) / 10,
    favoriteCount,
    platformRows: Array.from(rowMap.values()).filter((r) => r.count > 0),
  };
}

export interface DriveSummaryItem {
  drive: string;
  count: number;
  totalSizeGB: number;
}

export function computeDriveSummary(games: GameEntry[]): DriveSummaryItem[] {
  const map = new Map<string, DriveSummaryItem>();
  for (const g of games) {
    if (g.hidden) continue;
    const drive = extractDriveLetter(g.executablePath || g.installDir);
    if (!drive) continue;
    const current = map.get(drive) ?? { drive, count: 0, totalSizeGB: 0 };
    current.count += 1;
    current.totalSizeGB = Math.round((current.totalSizeGB + g.sizeGB) * 10) / 10;
    map.set(drive, current);
  }
  return Array.from(map.values()).sort((a, b) => a.drive.localeCompare(b.drive));
}

export function formatPlaytime(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return 'Belum dimainkan';
  if (minutes < 60) return `${Math.round(minutes)} mnt`;
  const hours = minutes / 60;
  if (hours >= 100) return `${Math.round(hours)} jam`;
  return `${hours.toFixed(1).replace(/\.0$/, '')} jam`;
}

export function formatSizeGB(gb: number): string {
  if (!Number.isFinite(gb) || gb <= 0) return '—';
  return `${gb.toFixed(1).replace(/\.0$/, '')} GB`;
}

export function formatLastPlayed(iso: string | null, nowIso = '2027-01-01T08:45:00.000Z'): string {
  if (!iso) return 'Belum pernah';
  const played = Date.parse(iso);
  const now = Date.parse(nowIso);
  if (!Number.isFinite(played)) return 'Belum pernah';
  const diffHours = Math.max(0, Math.floor((now - played) / (1000 * 60 * 60)));
  if (diffHours < 1) return 'Baru saja';
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Kemarin';
  if (diffDays < 30) return `${diffDays} hari lalu`;
  const date = new Date(played);
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function getLaunchCommandPreview(game: GameEntry): string {
  const target = game.launchUri.trim() || game.executablePath.trim();
  if (!target) return '';
  if (/^[a-z0-9+.-]+:\/\//i.test(target) || target.toLowerCase().startsWith('shell:')) {
    return target;
  }
  return game.launchArgs.trim() ? `"${target}" ${game.launchArgs.trim()}` : `"${target}"`;
}

export function isWebLaunchableProtocol(uri: string): boolean {
  const lower = uri.trim().toLowerCase();
  return (
    lower.startsWith('steam://') ||
    lower.startsWith('com.epicgames.launcher://') ||
    lower.startsWith('goggalaxy://') ||
    lower.startsWith('uplay://') ||
    lower.startsWith('origin2://')
  );
}

export function validateGameForm(input: GameFormInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.title.trim()) {
    errors.title = 'Judul game wajib diisi.';
  }
  if (!input.launchUri.trim() && !input.executablePath.trim()) {
    errors.launchTarget = 'Isi minimal satu tautan launcher (URI) atau path file .exe.';
  }
  const sizeVal = input.sizeGB.trim();
  if (sizeVal !== '' && (Number.isNaN(Number(sizeVal)) || Number(sizeVal) < 0)) {
    errors.sizeGB = 'Ukuran disk harus berupa angka nol atau positif.';
  }
  const hoursVal = input.playtimeHours.trim();
  if (hoursVal !== '' && (Number.isNaN(Number(hoursVal)) || Number(hoursVal) < 0)) {
    errors.playtimeHours = 'Jam bermain harus berupa angka nol atau positif.';
  }
  const yearVal = input.releaseYear.trim();
  if (yearVal !== '') {
    const parsedYear = Number(yearVal);
    if (!Number.isInteger(parsedYear) || parsedYear < 1970 || parsedYear > 2100) {
      errors.releaseYear = 'Tahun rilis tidak valid (1970–2100).';
    }
  }
  return errors;
}

export function deduplicateGames(existing: GameEntry[], incoming: GameEntry[]): {
  merged: GameEntry[];
  addedCount: number;
  skippedCount: number;
} {
  const seenKeys = new Set<string>();
  for (const g of existing) {
    seenKeys.add(`${g.platform}::${g.title.trim().toLowerCase()}`);
    if (g.appId) seenKeys.add(`${g.platform}::id::${g.appId}`);
  }

  const additions: GameEntry[] = [];
  let skippedCount = 0;

  for (const item of incoming) {
    const titleKey = `${item.platform}::${item.title.trim().toLowerCase()}`;
    const idKey = item.appId ? `${item.platform}::id::${item.appId}` : null;
    if (seenKeys.has(titleKey) || (idKey && seenKeys.has(idKey))) {
      skippedCount += 1;
      continue;
    }
    seenKeys.add(titleKey);
    if (idKey) seenKeys.add(idKey);
    additions.push(item);
  }

  return {
    merged: [...additions, ...existing],
    addedCount: additions.length,
    skippedCount,
  };
}
