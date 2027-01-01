import { GameEntry, GameStatus, PlatformId } from '../types/game';

export interface ParsedGameCandidate {
  title: string;
  platform: PlatformId;
  launchUri: string;
  executablePath: string;
  installDir: string;
  sizeGB: number;
  lastPlayedIso: string | null;
  appId?: string;
  genre?: string;
  developer?: string;
  notes?: string;
  coverUrl?: string;
  hidden?: boolean;
  sourceLabel: string;
}

export interface ParseResult {
  games: ParsedGameCandidate[];
  error?: string;
}

function bytesToGB(bytes: number): number {
  if (!Number.isFinite(bytes) || bytes <= 0) return 0;
  return Math.round((bytes / (1024 * 1024 * 1024)) * 10) / 10;
}

function extractVdfValue(content: string, key: string): string | null {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`"${escaped}"\\s*"([^"]*)"`, 'i');
  const match = content.match(regex);
  return match ? match[1] : null;
}

/**
 * Parses a Steam appmanifest_*.acf VDF file.
 */
export function parseSteamAcf(content: string, steamRoot = 'C:\\Program Files (x86)\\Steam\\steamapps\\common'): ParseResult {
  const appId = extractVdfValue(content, 'appid');
  const name = extractVdfValue(content, 'name');
  if (!appId || !name) {
    return {
      games: [],
      error: 'Format file .acf Steam tidak lengkap: kolom "appid" atau "name" tidak ditemukan.',
    };
  }

  const installDirName = extractVdfValue(content, 'installdir') ?? name;
  const sizeRaw = Number(extractVdfValue(content, 'SizeOnDisk') ?? '0');
  const lastPlayedUnix = Number(extractVdfValue(content, 'LastPlayed') ?? '0');
  const normalizedRoot = steamRoot.replace(/\\+$/, '');
  const fullDir = `${normalizedRoot}\\${installDirName}`;

  return {
    games: [
      {
        title: name.trim(),
        platform: PlatformId.STEAM,
        appId: appId.trim(),
        launchUri: `steam://rungameid/${appId.trim()}`,
        executablePath: fullDir,
        installDir: fullDir,
        sizeGB: bytesToGB(sizeRaw),
        lastPlayedIso: lastPlayedUnix > 0 ? new Date(lastPlayedUnix * 1000).toISOString() : null,
        genre: 'PC Game',
        developer: 'Steam Library',
        sourceLabel: `Steam Manifest (${appId.trim()})`,
      },
    ],
  };
}

/**
 * Parses an Epic Games Launcher *.item JSON manifest.
 */
export function parseEpicItem(content: string): ParseResult {
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(content) as Record<string, unknown>;
  } catch {
    return {
      games: [],
      error: 'File .item Epic Games bukan JSON yang valid.',
    };
  }

  const displayName = typeof data.DisplayName === 'string' ? data.DisplayName.trim() : '';
  if (!displayName) {
    return {
      games: [],
      error: 'Kolom "DisplayName" tidak ditemukan di manifest Epic Games.',
    };
  }

  const installLocation = typeof data.InstallLocation === 'string' ? data.InstallLocation : '';
  const launchExecutable = typeof data.LaunchExecutable === 'string' ? data.LaunchExecutable : '';
  const ns = typeof data.CatalogNamespace === 'string' ? data.CatalogNamespace : '';
  const itemId = typeof data.CatalogItemId === 'string' ? data.CatalogItemId : '';
  const appName = typeof data.AppName === 'string' ? data.AppName : '';
  const installSize = Number(data.InstallSize ?? 0);

  const uriTarget =
    ns && itemId && appName
      ? `${encodeURIComponent(ns)}%3A${encodeURIComponent(itemId)}%3A${encodeURIComponent(appName)}`
      : encodeURIComponent(appName || displayName);

  const exePath =
    installLocation && launchExecutable
      ? `${installLocation.replace(/\\+$/, '')}\\${launchExecutable.replace(/\//g, '\\')}`
      : installLocation || launchExecutable;

  return {
    games: [
      {
        title: displayName,
        platform: PlatformId.EPIC,
        launchUri: `com.epicgames.launcher://apps/${uriTarget}?action=launch&silent=true`,
        executablePath: exePath,
        installDir: installLocation,
        sizeGB: bytesToGB(installSize),
        lastPlayedIso: null,
        appId: appName || itemId || undefined,
        genre: 'PC Game',
        developer: 'Epic Games Store',
        sourceLabel: 'Epic Manifest (.item)',
      },
    ],
  };
}

/**
 * Parses a Windows Internet Shortcut (.url) file exported by Steam, Epic, Ubisoft, etc.
 */
export function parseWindowsUrlShortcut(content: string, filename = 'Game Shortcut.url'): ParseResult {
  const urlMatch = content.match(/^URL=(.+)$/im);
  if (!urlMatch) {
    return {
      games: [],
      error: 'File shortcut .url tidak memiliki baris "URL=".',
    };
  }

  const rawUrl = urlMatch[1].trim();
  const baseName = filename.replace(/\.url$/i, '').replace(/[_-]+/g, ' ').trim() || 'Game Shortcut';

  let platform = PlatformId.STANDALONE;
  let appId: string | undefined;

  if (rawUrl.toLowerCase().startsWith('steam://')) {
    platform = PlatformId.STEAM;
    const idMatch = rawUrl.match(/rungameid\/(\d+)/i);
    appId = idMatch?.[1];
  } else if (rawUrl.toLowerCase().startsWith('com.epicgames.launcher://')) {
    platform = PlatformId.EPIC;
  } else if (rawUrl.toLowerCase().startsWith('uplay://')) {
    platform = PlatformId.UBISOFT;
  } else if (rawUrl.toLowerCase().startsWith('goggalaxy://')) {
    platform = PlatformId.GOG;
  } else if (rawUrl.toLowerCase().startsWith('origin2://')) {
    platform = PlatformId.EA;
  }

  return {
    games: [
      {
        title: baseName,
        platform,
        launchUri: rawUrl,
        executablePath: rawUrl,
        installDir: '',
        sizeGB: 0,
        lastPlayedIso: null,
        appId,
        genre: 'PC Game',
        developer: 'Shortcut Windows',
        sourceLabel: 'Shortcut (.url)',
      },
    ],
  };
}

function isValidPlatformId(value: unknown): value is PlatformId {
  return Object.values(PlatformId).includes(value as PlatformId);
}

/**
 * Parses a SatuPlay JSON export or PowerShell scanner JSON output.
 */
export function parseLibraryJson(content: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(content);
  } catch {
    return {
      games: [],
      error: 'File JSON tidak dapat dibaca. Pastikan format JSON valid.',
    };
  }

  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { games?: unknown[] }).games)
      ? (raw as { games: unknown[] }).games
      : null;

  if (!list) {
    return {
      games: [],
      error: 'Format JSON harus berupa daftar game [...] atau objek { "games": [...] }.',
    };
  }

  const games: ParsedGameCandidate[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const title = typeof rec.title === 'string' ? rec.title.trim() : '';
    if (!title) continue;

    games.push({
      title,
      platform: isValidPlatformId(rec.platform) ? rec.platform : PlatformId.STANDALONE,
      launchUri: typeof rec.launchUri === 'string' ? rec.launchUri.trim() : '',
      executablePath: typeof rec.executablePath === 'string' ? rec.executablePath.trim() : '',
      installDir: typeof rec.installDir === 'string' ? rec.installDir.trim() : '',
      sizeGB: Number.isFinite(Number(rec.sizeGB)) ? Math.max(0, Math.round(Number(rec.sizeGB) * 10) / 10) : 0,
      lastPlayedIso: typeof rec.lastPlayedIso === 'string' ? rec.lastPlayedIso : null,
      appId: typeof rec.appId === 'string' ? rec.appId : undefined,
      genre: typeof rec.genre === 'string' && rec.genre.trim() ? rec.genre.trim() : 'PC Game',
      developer: typeof rec.developer === 'string' && rec.developer.trim() ? rec.developer.trim() : 'Import PC',
      notes: typeof rec.notes === 'string' ? rec.notes : '',
      coverUrl: typeof rec.coverUrl === 'string' && rec.coverUrl.trim() ? rec.coverUrl.trim() : undefined,
      hidden: Boolean(rec.hidden),
      sourceLabel: 'Backup / Scanner JSON',
    });
  }

  if (games.length === 0) {
    return {
      games: [],
      error: 'Tidak ada data game valid yang ditemukan di dalam file JSON.',
    };
  }

  return { games };
}

/**
 * Automatically detects the manifest format from filename or content.
 */
export function parseGameManifest(content: string, filename = ''): ParseResult {
  const lower = filename.toLowerCase();
  const trimmed = content.trim();

  if (!trimmed) {
    return { games: [], error: 'Konten file kosong.' };
  }

  if (lower.endsWith('.acf') || /"AppState"/i.test(trimmed)) {
    return parseSteamAcf(trimmed);
  }
  if (lower.endsWith('.item') || (trimmed.startsWith('{') && /"DisplayName"/.test(trimmed))) {
    return parseEpicItem(trimmed);
  }
  if (lower.endsWith('.url') || /^\[InternetShortcut\]/im.test(trimmed)) {
    return parseWindowsUrlShortcut(trimmed, filename || 'Game Shortcut.url');
  }
  if (lower.endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    return parseLibraryJson(trimmed);
  }

  return {
    games: [],
    error: 'Format belum dikenali. Gunakan file .acf (Steam), .item (Epic), .url (Shortcut), atau .json (SatuPlay).',
  };
}

export function candidateToGameEntry(candidate: ParsedGameCandidate, index = 0): GameEntry {
  const idSeed = `${candidate.platform}-${candidate.appId ?? candidate.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return {
    id: `imp-${idSeed}-${Date.now()}-${index}`,
    title: candidate.title,
    platform: candidate.platform,
    genre: candidate.genre || 'PC Game',
    developer: candidate.developer || 'PC Library',
    releaseYear: new Date().getFullYear(),
    status: GameStatus.BACKLOG,
    favorite: false,
    hidden: Boolean(candidate.hidden),
    installed: true,
    playtimeMinutes: 0,
    sizeGB: candidate.sizeGB,
    lastPlayedIso: candidate.lastPlayedIso,
    launchUri: candidate.launchUri || candidate.executablePath,
    executablePath: candidate.executablePath,
    launchArgs: '',
    installDir: candidate.installDir,
    coverUrl: candidate.coverUrl,
    accentHue: '#0078D4',
    notes: candidate.notes || `Diimpor dari ${candidate.sourceLabel}.`,
    collectionIds: [],
    appId: candidate.appId,
  };
}

export const SAMPLE_STEAM_ACF = `"AppState"
{
\t"appid"\t\t"1091500"
\t"Universe"\t\t"1"
\t"name"\t\t"Night City Chronicles"
\t"StateFlags"\t\t"4"
\t"installdir"\t\t"NightCityChronicles"
\t"LastPlayed"\t\t"1735584000"
\t"SizeOnDisk"\t\t"69793218560"
}`;

export const SAMPLE_EPIC_ITEM = `{
  "FormatVersion": 0,
  "AppName": "FrostlineOdyssey",
  "CatalogNamespace": "ed24e11985a34d3492c12c86a7118987",
  "CatalogItemId": "9a77e1d0b2c44c80a2f4318873c41e11",
  "DisplayName": "Frostline Odyssey",
  "InstallLocation": "D:\\\\EpicGames\\\\FrostlineOdyssey",
  "LaunchExecutable": "Binaries/Win64/Frostline.exe",
  "InstallSize": 38654705664
}`;
