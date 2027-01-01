import { PlatformId } from '../types/game';
import { ParsedGameCandidate } from './parsers';

export interface LocalFileLike {
  name: string;
  webkitRelativePath?: string;
  size: number;
  rawFile?: File;
}

export interface DetectedDriveGame extends ParsedGameCandidate {
  id: string;
  selected: boolean;
  fileCount: number;
  exeCandidates: string[];
  coverFile?: File;
  coverFileName?: string;
}

const IGNORED_EXE_PATTERNS = [
  /^unins\d*\.exe$/i,
  /uninstall/i,
  /crashhandler/i,
  /crashreport/i,
  /crashsender/i,
  /bugsplat/i,
  /vc_?redist/i,
  /vcredist/i,
  /dxsetup/i,
  /dxwebsetup/i,
  /directx/i,
  /dotnet/i,
  /ue\d?prereq/i,
  /prereqsetup/i,
  /redist/i,
  /setup\.exe$/i,
  /install\.exe$/i,
  /installer\.exe$/i,
  /updater\.exe$/i,
  /cleanup\.exe$/i,
  /easyanticheat/i,
  /battleye/i,
  /beclient/i,
  /webview2/i,
  /physx/i,
  /openal/i,
  /oalinst/i,
  /7z\.exe$/i,
  /python\.exe$/i,
  /cefprocess/i,
  /zfgamebrowser/i,
  /activationui/i,
  /touchup\.exe$/i,
  /helper\.exe$/i,
];

/**
 * Extracts Windows drive letter (e.g. "C:", "D:") from a path string.
 */
export function extractDriveLetter(pathStr: string): string | null {
  if (!pathStr) return null;
  const match = pathStr.trim().match(/^([a-zA-Z]):[\\/]/);
  return match ? `${match[1].toUpperCase()}:` : null;
}

/**
 * Joins a Windows base drive/folder path with a browser relative file path.
 */
export function buildWindowsPath(baseDrivePath: string, relativePath: string): string {
  const cleanBase = baseDrivePath.trim().replace(/\//g, '\\').replace(/\\+$/, '');
  const cleanRel = relativePath.trim().replace(/\//g, '\\').replace(/^\\+/, '');
  if (!cleanBase) return cleanRel;
  if (!cleanRel) return cleanBase;
  return `${cleanBase}\\${cleanRel}`;
}

/**
 * Checks whether an executable filename is a known helper/installer/crash-reporter
 * rather than the main game binary.
 */
export function isIgnorableExecutable(filename: string): boolean {
  const base = filename.trim().split(/[\\/]/).pop() || '';
  if (!base.toLowerCase().endsWith('.exe')) return true;
  return IGNORED_EXE_PATTERNS.some((pattern) => pattern.test(base));
}

export function isImageFileName(filename: string): boolean {
  return /\.(jpe?g|png|webp)$/i.test(filename.trim());
}

/**
 * Keeps only valid game .exe files, skipping non-executables, installers, and crash handlers.
 */
export function filterOnlyExeFiles(files: LocalFileLike[]): LocalFileLike[] {
  return files.filter((file) => !isIgnorableExecutable(file.name));
}

function scoreImageCandidate(imgName: string, folderName: string): number {
  const lower = imgName.toLowerCase().replace(/\.(jpe?g|png|webp)$/i, '');
  const normFolder = folderName.toLowerCase().replace(/[^a-z0-9]/g, '');
  const normImg = lower.replace(/[^a-z0-9]/g, '');
  let score = 0;
  if (/(cover|poster|boxart|keyart|art|folder)/.test(lower)) score += 50;
  if (/(header|banner|thumb|icon|logo)/.test(lower)) score += 25;
  if (normFolder && normImg && (normImg.includes(normFolder) || normFolder.includes(normImg))) score += 35;
  if (/(screenshot|screen|bg|background|loading)/.test(lower)) score -= 20;
  return score;
}

/**
 * Cleans common folder/repack/version suffixes into a readable game title.
 */
export function cleanGameTitleFromFolder(folderName: string): string {
  let title = folderName
    .replace(/\.exe$/i, '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*(?:repack|gog|steam|epic|build|win64|x64|patch|update|deluxe|goty|crack|edition)[^)]*\)/gi, ' ')
    .replace(/[_]+/g, ' ')
    .replace(/(?<=[a-zA-Z])\.(?=[a-zA-Z])/g, ' ')
    .replace(/\s+v?\d+\.\d+(?:\.\d+)*(?:\s*[-–]\s*\w+)?$/i, '')
    .replace(/\s+(?:win64|win32|x64|x86|shipping)$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!title) {
    title = folderName.replace(/\.exe$/i, '').trim() || 'Game PC';
  }
  return title;
}

/**
 * Infers the most likely PC launcher from the folder path.
 */
export function inferPlatformFromPath(pathStr: string): PlatformId {
  const lower = pathStr.toLowerCase();
  if (lower.includes('steamapps') || lower.includes('steamlibrary') || lower.includes('\\steam\\')) {
    return PlatformId.STEAM;
  }
  if (lower.includes('epic games') || lower.includes('epicgames')) {
    return PlatformId.EPIC;
  }
  if (lower.includes('xboxgames') || lower.includes('windowsapps')) {
    return PlatformId.XBOX;
  }
  if (lower.includes('gog galaxy') || lower.includes('gog games')) {
    return PlatformId.GOG;
  }
  if (lower.includes('riot games') || lower.includes('riotgames')) {
    return PlatformId.RIOT;
  }
  if (lower.includes('ubisoft')) {
    return PlatformId.UBISOFT;
  }
  if (lower.includes('ea games') || lower.includes('origin games')) {
    return PlatformId.EA;
  }
  return PlatformId.STANDALONE;
}

function bytesToRoundedGB(bytes: number): number {
  if (!Number.isFinite(bytes) || bytes <= 0) return 0;
  return Math.round((bytes / (1024 * 1024 * 1024)) * 100) / 100;
}

function scoreExeCandidate(exeRelPath: string, folderName: string, size: number): number {
  const parts = exeRelPath.split('/');
  const filename = parts[parts.length - 1] || '';
  const lowerName = filename.toLowerCase().replace(/\.exe$/, '');
  const lowerFolder = folderName.toLowerCase().replace(/[^a-z0-9]/g, '');
  const normalizedExe = lowerName.replace(/[^a-z0-9]/g, '');

  let score = 0;
  if (lowerName.includes('shipping')) score += 45;
  if (lowerName === 'launcher') score -= 10;
  if (lowerFolder && normalizedExe && (lowerFolder.includes(normalizedExe) || normalizedExe.includes(lowerFolder))) {
    score += 40;
  }
  // Prefer shallower exe depth over deep tool folders
  score -= Math.max(0, parts.length - 2) * 6;
  // Slightly prefer larger main game binary
  score += Math.min(20, size / (1024 * 1024 * 10));
  return score;
}

/**
 * Scans files returned by `<input type="file" webkitdirectory />` from a user's PC drive.
 * Groups files by game folder, filters out installers/crash reporters, sums real folder size,
 * and builds ready-to-import Windows 10 game entries.
 */
export function scanPickedDriveFiles(
  files: LocalFileLike[],
  baseDrivePath = 'D:\\',
): DetectedDriveGame[] {
  if (!files || files.length === 0) return [];

  const normalizedPaths = files.map((file) => ({
    file,
    rel: (file.webkitRelativePath || file.name).replace(/\\/g, '/').replace(/^\/+/, ''),
  }));

  // Determine whether the user picked a parent folder containing multiple games (e.g. D:\Games\...)
  // or picked a single game folder directly (e.g. D:\Games\Hades\...)
  const rootParts = new Set(normalizedPaths.map((p) => p.rel.split('/')[0]).filter(Boolean));
  const subFolders = new Set<string>();
  const hasRootExe = normalizedPaths.some(
    (p) => p.rel.split('/').length === 2 && !isIgnorableExecutable(p.file.name),
  );

  for (const p of normalizedPaths) {
    const segs = p.rel.split('/');
    if (segs.length >= 3) {
      subFolders.add(segs[1]);
    }
  }

  // Group into game buckets
  const buckets = new Map<
    string,
    {
      folderLabel: string;
      relFolder: string;
      totalBytes: number;
      fileCount: number;
      exes: Array<{ rel: string; size: number }>;
      images: Array<{ name: string; size: number; rawFile?: File }>;
    }
  >();

  const rootFolder = Array.from(rootParts)[0] || '';
  const treatAsSingleGame =
    hasRootExe ||
    (subFolders.size > 0 &&
      ['bin', 'binaries', 'content', 'data', 'engine', 'game', 'win64', 'x64'].some((sys) =>
        Array.from(subFolders).some((f) => f.toLowerCase() === sys),
      ));

  for (const { file, rel } of normalizedPaths) {
    const segs = rel.split('/');
    let bucketKey: string;
    let folderLabel: string;
    let relFolder: string;

    if (segs.length === 1) {
      // Single picked .exe file directly
      bucketKey = file.name;
      folderLabel = file.name.replace(/\.exe$/i, '');
      relFolder = '';
    } else if (treatAsSingleGame) {
      bucketKey = rootFolder;
      folderLabel = rootFolder;
      relFolder = rootFolder;
    } else if (segs.length >= 3) {
      bucketKey = `${segs[0]}/${segs[1]}`;
      folderLabel = segs[1];
      relFolder = `${segs[0]}/${segs[1]}`;
    } else {
      bucketKey = segs[0];
      folderLabel = segs[0];
      relFolder = segs[0];
    }

    let bucket = buckets.get(bucketKey);
    if (!bucket) {
      bucket = { folderLabel, relFolder, totalBytes: 0, fileCount: 0, exes: [], images: [] };
      buckets.set(bucketKey, bucket);
    }

    bucket.totalBytes += Number.isFinite(file.size) ? file.size : 0;
    bucket.fileCount += 1;

    if (file.name.toLowerCase().endsWith('.exe') && !isIgnorableExecutable(file.name)) {
      bucket.exes.push({ rel, size: file.size || 0 });
    } else if (isImageFileName(file.name) && (file.size || 0) <= 10 * 1024 * 1024) {
      bucket.images.push({ name: file.name, size: file.size || 0, rawFile: file.rawFile });
    }
  }

  const results: DetectedDriveGame[] = [];
  let idx = 0;

  for (const [key, bucket] of buckets.entries()) {
    // Only include folders that actually contain a game executable
    if (bucket.exes.length === 0) continue;

    const sortedExes = [...bucket.exes].sort(
      (a, b) => scoreExeCandidate(b.rel, bucket.folderLabel, b.size) - scoreExeCandidate(a.rel, bucket.folderLabel, a.size),
    );
    const mainExe = sortedExes[0];
    const exeWindowsPath = buildWindowsPath(baseDrivePath, mainExe.rel);
    const dirWindowsPath = bucket.relFolder
      ? buildWindowsPath(baseDrivePath, bucket.relFolder)
      : exeWindowsPath.replace(/\\[^\\]+$/, '');
    const platform = inferPlatformFromPath(exeWindowsPath);
    const title = cleanGameTitleFromFolder(bucket.folderLabel);
    const bestImage = [...bucket.images].sort(
      (a, b) => scoreImageCandidate(b.name, bucket.folderLabel) - scoreImageCandidate(a.name, bucket.folderLabel),
    )[0];

    results.push({
      id: `drive-scan-${idx}-${key.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      selected: true,
      title,
      platform,
      launchUri: exeWindowsPath,
      executablePath: exeWindowsPath,
      installDir: dirWindowsPath,
      sizeGB: Math.round(bytesToRoundedGB(bucket.totalBytes) * 10) / 10,
      lastPlayedIso: null,
      genre: 'PC Game',
      developer: platform === PlatformId.STANDALONE ? 'Drive Lokal' : `${platform.toUpperCase()} Library`,
      notes: `Terdeteksi dari file .exe (${bucket.exes.length} kandidat exe di folder).`,
      sourceLabel: 'Pindai File .exe',
      fileCount: bucket.fileCount,
      exeCandidates: sortedExes.map((e) => buildWindowsPath(baseDrivePath, e.rel)),
      coverFile: bestImage?.rawFile,
      coverFileName: bestImage?.name,
    });
    idx += 1;
  }

  return results.sort((a, b) => a.title.localeCompare(b.title, 'id'));
}

export function normalizeDrivePrefix(raw: string): string {
  const cleaned = raw.trim().replace(/\//g, '\\').replace(/\\+$/, '');
  if (!cleaned) return '';
  if (/^[a-zA-Z]:$/.test(cleaned)) return `${cleaned.toUpperCase()}\\`;
  return `${cleaned}\\`;
}

/**
 * Merges newly scanned games from another drive/folder without duplicating existing paths.
 */
export function mergeDetectedGames(
  existing: DetectedDriveGame[],
  incoming: DetectedDriveGame[],
): { merged: DetectedDriveGame[]; addedCount: number; skippedCount: number } {
  const seen = new Set<string>();
  for (const g of existing) {
    seen.add(g.executablePath.trim().toLowerCase());
  }

  const additions: DetectedDriveGame[] = [];
  let skippedCount = 0;

  for (const item of incoming) {
    const key = item.executablePath.trim().toLowerCase();
    if (seen.has(key)) {
      skippedCount += 1;
      continue;
    }
    seen.add(key);
    additions.push(item);
  }

  return {
    merged: [...existing, ...additions],
    addedCount: additions.length,
    skippedCount,
  };
}

export const SAMPLE_DRIVE_FILES: LocalFileLike[] = [
  { name: 'CyberDrift.exe', webkitRelativePath: 'Games/Cyber Drift (x64)/CyberDrift.exe', size: 120 * 1024 * 1024 },
  { name: 'data.pak', webkitRelativePath: 'Games/Cyber Drift (x64)/data.pak', size: 14 * 1024 * 1024 * 1024 },
  { name: 'unins000.exe', webkitRelativePath: 'Games/Cyber Drift (x64)/unins000.exe', size: 3 * 1024 * 1024 },
  { name: 'UnityCrashHandler64.exe', webkitRelativePath: 'Games/Cyber Drift (x64)/UnityCrashHandler64.exe', size: 2 * 1024 * 1024 },
  { name: 'HollowKnight_Silksong.exe', webkitRelativePath: 'Games/Hollow_Knight_Silksong_v1.0.2/HollowKnight_Silksong.exe', size: 90 * 1024 * 1024 },
  { name: 'assets.bundle', webkitRelativePath: 'Games/Hollow_Knight_Silksong_v1.0.2/assets.bundle', size: 7.5 * 1024 * 1024 * 1024 },
  { name: 'vc_redist.x64.exe', webkitRelativePath: 'Games/Hollow_Knight_Silksong_v1.0.2/Redist/vc_redist.x64.exe', size: 25 * 1024 * 1024 },
];

export const SAMPLE_SECONDARY_DRIVE_FILES: LocalFileLike[] = [
  { name: 'ShogunTotal-Win64-Shipping.exe', webkitRelativePath: 'SteamLibrary/Shogun_Total_War [GOG]/Binaries/Win64/ShogunTotal-Win64-Shipping.exe', size: 145 * 1024 * 1024 },
  { name: 'world.pak', webkitRelativePath: 'SteamLibrary/Shogun_Total_War [GOG]/Content/Paks/world.pak', size: 28 * 1024 * 1024 * 1024 },
];
