export enum PlatformId {
  STEAM = 'steam',
  EPIC = 'epic',
  XBOX = 'xbox',
  GOG = 'gog',
  RIOT = 'riot',
  UBISOFT = 'ubisoft',
  EA = 'ea',
  STANDALONE = 'standalone',
}

export enum GameStatus {
  PLAYING = 'playing',
  COMPLETED = 'completed',
  BACKLOG = 'backlog',
  PAUSED = 'paused',
}

export enum AppSection {
  LIBRARY = 'library',
  COLLECTIONS = 'collections',
  SCAN_IMPORT = 'scan_import',
  WINDOWS_EXPORT = 'windows_export',
}

export type SortOption = 'lastPlayed' | 'title' | 'playtime' | 'size';
export type ViewMode = 'grid' | 'list';

export interface PlatformMeta {
  id: PlatformId;
  label: string;
  shortLabel: string;
  protocolHint: string;
  defaultFolder: string;
  accentColor: string;
}

export const PLATFORM_LIST: PlatformMeta[] = [
  {
    id: PlatformId.STEAM,
    label: 'Steam',
    shortLabel: 'Steam',
    protocolHint: 'steam://rungameid/APP_ID',
    defaultFolder: 'C:\\Program Files (x86)\\Steam\\steamapps\\common',
    accentColor: '#66C0F4',
  },
  {
    id: PlatformId.EPIC,
    label: 'Epic Games',
    shortLabel: 'Epic',
    protocolHint: 'com.epicgames.launcher://apps/APP_ID?action=launch',
    defaultFolder: 'C:\\Program Files\\Epic Games',
    accentColor: '#E5E7EB',
  },
  {
    id: PlatformId.XBOX,
    label: 'Xbox / PC Game Pass',
    shortLabel: 'Xbox',
    protocolHint: 'shell:AppsFolder\\PackageFamilyName!Game',
    defaultFolder: 'C:\\XboxGames',
    accentColor: '#52B043',
  },
  {
    id: PlatformId.GOG,
    label: 'GOG Galaxy',
    shortLabel: 'GOG',
    protocolHint: 'goggalaxy://openGameView/GAME_ID',
    defaultFolder: 'C:\\Program Files (x86)\\GOG Galaxy\\Games',
    accentColor: '#B57EDC',
  },
  {
    id: PlatformId.RIOT,
    label: 'Riot Games',
    shortLabel: 'Riot',
    protocolHint: 'C:\\Riot Games\\Riot Client\\RiotClientServices.exe',
    defaultFolder: 'C:\\Riot Games',
    accentColor: '#E64652',
  },
  {
    id: PlatformId.UBISOFT,
    label: 'Ubisoft Connect',
    shortLabel: 'Ubisoft',
    protocolHint: 'uplay://launch/GAME_ID/0',
    defaultFolder: 'C:\\Program Files (x86)\\Ubisoft\\Ubisoft Game Launcher\\games',
    accentColor: '#4C9AFF',
  },
  {
    id: PlatformId.EA,
    label: 'EA App',
    shortLabel: 'EA',
    protocolHint: 'origin2://game/launch?offerIds=OFFER_ID',
    defaultFolder: 'C:\\Program Files\\EA Games',
    accentColor: '#F97316',
  },
  {
    id: PlatformId.STANDALONE,
    label: 'PC Lokal (.exe)',
    shortLabel: 'Lokal',
    protocolHint: 'D:\\Games\\NamaGame\\Game.exe',
    defaultFolder: 'D:\\Games',
    accentColor: '#9CA3AF',
  },
];

export const PLATFORM_MAP: Record<PlatformId, PlatformMeta> = PLATFORM_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PlatformId, PlatformMeta>,
);

export const STATUS_LABELS: Record<GameStatus, string> = {
  [GameStatus.PLAYING]: 'Sedang Dimainkan',
  [GameStatus.COMPLETED]: 'Tamat',
  [GameStatus.BACKLOG]: 'Belum Dimulai',
  [GameStatus.PAUSED]: 'Ditunda',
};

export interface GameEntry {
  id: string;
  title: string;
  platform: PlatformId;
  genre: string;
  developer: string;
  releaseYear: number;
  status: GameStatus;
  favorite: boolean;
  hidden?: boolean;
  installed: boolean;
  playtimeMinutes: number;
  sizeGB: number;
  lastPlayedIso: string | null;
  launchUri: string;
  executablePath: string;
  launchArgs: string;
  installDir: string;
  coverUrl?: string;
  heroUrl?: string;
  accentHue?: string;
  notes: string;
  collectionIds: string[];
  appId?: string;
}

export interface GameCollection {
  id: string;
  name: string;
  description: string;
}

export interface GameFormInput {
  title: string;
  platform: PlatformId;
  genre: string;
  developer: string;
  releaseYear: string;
  status: GameStatus;
  installed: boolean;
  hidden: boolean;
  sizeGB: string;
  playtimeHours: string;
  launchUri: string;
  executablePath: string;
  launchArgs: string;
  installDir: string;
  coverUrl: string;
  notes: string;
  collectionIds: string[];
}

export interface PlatformStatRow {
  platform: PlatformId;
  label: string;
  count: number;
  installedCount: number;
  totalMinutes: number;
  totalSizeGB: number;
}

export interface LibrarySummary {
  totalGames: number;
  installedGames: number;
  hiddenCount: number;
  totalMinutes: number;
  totalSizeGB: number;
  favoriteCount: number;
  platformRows: PlatformStatRow[];
}
