import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseEpicItem,
  parseGameManifest,
  parseLibraryJson,
  parseSteamAcf,
  parseWindowsUrlShortcut,
  SAMPLE_EPIC_ITEM,
  SAMPLE_STEAM_ACF,
} from './parsers';
import {
  computeLibrarySummary,
  deduplicateGames,
  filterAndSortGames,
  formatPlaytime,
  formatSizeGB,
  getLaunchCommandPreview,
  validateGameForm,
} from './library';
import { GameEntry, GameStatus, PlatformId } from '../types/game';

const TEST_GAMES: GameEntry[] = [
  {
    id: 'test-1',
    title: 'Counter Tactics',
    platform: PlatformId.STEAM,
    appId: '730',
    launchUri: 'steam://rungameid/730',
    executablePath: 'D:\\SteamLibrary\\steamapps\\common\\Counter Tactics\\ct.exe',
    launchArgs: '',
    installDir: 'D:\\SteamLibrary\\steamapps\\common\\Counter Tactics',
    installed: true,
    favorite: true,
    status: GameStatus.PLAYING,
    genre: 'Tactical Shooter',
    developer: 'Test Studio',
    releaseYear: 2023,
    playtimeMinutes: 420,
    lastPlayedIso: '2026-12-30T10:00:00.000Z',
    sizeGB: 45,
    notes: '',
    collectionIds: [],
  },
  {
    id: 'test-2',
    title: 'Coastal Drift GT',
    platform: PlatformId.STEAM,
    appId: '1551360',
    launchUri: 'steam://rungameid/1551360',
    executablePath: 'E:\\SteamLibrary\\steamapps\\common\\Coastal Drift GT\\drift.exe',
    launchArgs: '',
    installDir: 'E:\\SteamLibrary\\steamapps\\common\\Coastal Drift GT',
    installed: true,
    favorite: true,
    status: GameStatus.PLAYING,
    genre: 'Racing',
    developer: 'Test Studio',
    releaseYear: 2024,
    playtimeMinutes: 180,
    lastPlayedIso: '2026-12-29T10:00:00.000Z',
    sizeGB: 110,
    notes: '',
    collectionIds: [],
  },
  {
    id: 'test-3',
    title: 'Iron Horizon',
    platform: PlatformId.EPIC,
    launchUri: 'com.epicgames.launcher://apps/iron',
    executablePath: 'D:\\EpicGames\\IronHorizon\\iron.exe',
    launchArgs: '',
    installDir: 'D:\\EpicGames\\IronHorizon',
    installed: true,
    favorite: true,
    status: GameStatus.BACKLOG,
    genre: 'Action RPG',
    developer: 'Test Studio',
    releaseYear: 2024,
    playtimeMinutes: 60,
    lastPlayedIso: null,
    sizeGB: 68,
    notes: '',
    collectionIds: [],
  },
  {
    id: 'test-4',
    title: 'Starbound Sector',
    platform: PlatformId.XBOX,
    launchUri: 'ms-windows-store://pdp/?productid=9ABC',
    executablePath: 'C:\\XboxGames\\StarboundSector\\star.exe',
    launchArgs: '',
    installDir: 'C:\\XboxGames\\StarboundSector',
    installed: true,
    favorite: false,
    status: GameStatus.PLAYING,
    genre: 'Sci-Fi RPG',
    developer: 'Test Studio',
    releaseYear: 2023,
    playtimeMinutes: 120,
    lastPlayedIso: null,
    sizeGB: 85,
    notes: '',
    collectionIds: [],
  },
  {
    id: 'test-5',
    title: 'Mythic Vale',
    platform: PlatformId.GOG,
    launchUri: 'goggalaxy://openGameView/55',
    executablePath: 'D:\\GOG Games\\Mythic Vale\\vale.exe',
    launchArgs: '',
    installDir: 'D:\\GOG Games\\Mythic Vale',
    installed: true,
    favorite: false,
    status: GameStatus.COMPLETED,
    genre: 'Fantasy RPG',
    developer: 'Test Studio',
    releaseYear: 2021,
    playtimeMinutes: 300,
    lastPlayedIso: null,
    sizeGB: 42,
    notes: '',
    collectionIds: [],
  },
  {
    id: 'test-6',
    title: 'Metro Outpost',
    platform: PlatformId.RIOT,
    launchUri: 'riotclient://launch/metro',
    executablePath: 'D:\\Riot Games\\MetroOutpost\\metro.exe',
    launchArgs: '',
    installDir: 'D:\\Riot Games\\MetroOutpost',
    installed: true,
    favorite: false,
    status: GameStatus.PLAYING,
    genre: 'FPS',
    developer: 'Test Studio',
    releaseYear: 2022,
    playtimeMinutes: 90,
    lastPlayedIso: null,
    sizeGB: 32,
    notes: '',
    collectionIds: [],
  },
  {
    id: 'test-7',
    title: 'Timber Survival',
    platform: PlatformId.UBISOFT,
    launchUri: 'uplay://launch/777/0',
    executablePath: 'E:\\Ubisoft\\TimberSurvival\\timber.exe',
    launchArgs: '',
    installDir: 'E:\\Ubisoft\\TimberSurvival',
    installed: true,
    favorite: false,
    status: GameStatus.BACKLOG,
    genre: 'Survival',
    developer: 'Test Studio',
    releaseYear: 2023,
    playtimeMinutes: 0,
    lastPlayedIso: null,
    sizeGB: 28,
    notes: '',
    collectionIds: [],
  },
  {
    id: 'test-8',
    title: 'Gridline Football',
    platform: PlatformId.STANDALONE,
    launchUri: 'D:\\Games\\Gridline\\grid.exe',
    executablePath: 'D:\\Games\\Gridline\\grid.exe',
    launchArgs: '',
    installDir: 'D:\\Games\\Gridline',
    installed: true,
    favorite: false,
    status: GameStatus.BACKLOG,
    genre: 'Sports',
    developer: 'Test Studio',
    releaseYear: 2025,
    playtimeMinutes: 30,
    lastPlayedIso: null,
    sizeGB: 52,
    notes: '',
    collectionIds: [],
  },
];

test('parseSteamAcf extracts appid, title, install path, and size in GB', () => {
  const res = parseSteamAcf(SAMPLE_STEAM_ACF);
  assert.equal(res.error, undefined);
  assert.equal(res.games.length, 1);
  assert.equal(res.games[0].title, 'Night City Chronicles');
  assert.equal(res.games[0].platform, PlatformId.STEAM);
  assert.equal(res.games[0].appId, '1091500');
  assert.equal(res.games[0].launchUri, 'steam://rungameid/1091500');
  assert.equal(res.games[0].sizeGB, 65);
});

test('parseSteamAcf reports error on incomplete manifest', () => {
  const res = parseSteamAcf('"AppState" { "name" "NoId" }');
  assert.equal(res.games.length, 0);
  assert.ok(res.error);
});

test('parseEpicItem extracts DisplayName, launcher URI, executable path, and size', () => {
  const res = parseEpicItem(SAMPLE_EPIC_ITEM);
  assert.equal(res.error, undefined);
  assert.equal(res.games.length, 1);
  assert.equal(res.games[0].title, 'Frostline Odyssey');
  assert.equal(res.games[0].platform, PlatformId.EPIC);
  assert.ok(res.games[0].launchUri.startsWith('com.epicgames.launcher://apps/'));
  assert.equal(res.games[0].executablePath, 'D:\\EpicGames\\FrostlineOdyssey\\Binaries\\Win64\\Frostline.exe');
  assert.equal(res.games[0].sizeGB, 36);
});

test('parseWindowsUrlShortcut detects platform protocol and extracts game title', () => {
  const res = parseWindowsUrlShortcut('[InternetShortcut]\nURL=steam://rungameid/570\n', 'Dota_2.url');
  assert.equal(res.error, undefined);
  assert.equal(res.games[0].title, 'Dota 2');
  assert.equal(res.games[0].platform, PlatformId.STEAM);
  assert.equal(res.games[0].appId, '570');
});

test('parseLibraryJson accepts both wrapper object and array formats', () => {
  const wrapped = parseLibraryJson(
    JSON.stringify({
      games: [{ title: 'Alpha Test', platform: 'gog', sizeGB: 12.34, launchUri: 'goggalaxy://openGameView/1' }],
    }),
  );
  assert.equal(wrapped.games.length, 1);
  assert.equal(wrapped.games[0].platform, PlatformId.GOG);
  assert.equal(wrapped.games[0].sizeGB, 12.3);

  const bad = parseLibraryJson('{ invalid');
  assert.equal(bad.games.length, 0);
  assert.ok(bad.error);
});

test('parseGameManifest auto-detects format reliably', () => {
  assert.equal(parseGameManifest(SAMPLE_STEAM_ACF).games[0].platform, PlatformId.STEAM);
  assert.equal(parseGameManifest(SAMPLE_EPIC_ITEM).games[0].platform, PlatformId.EPIC);
  assert.equal(parseGameManifest('not valid anything').error?.includes('Format'), true);
});

test('filterAndSortGames filters by platform, search query, and sorts by playtime', () => {
  const steamOnly = filterAndSortGames(TEST_GAMES, { type: 'platform', platform: PlatformId.STEAM }, '', 'all', 'playtime');
  assert.equal(steamOnly.length, 2);
  assert.ok(steamOnly[0].playtimeMinutes >= steamOnly[1].playtimeMinutes);

  const searched = filterAndSortGames(TEST_GAMES, { type: 'all' }, 'coastal', 'all', 'title');
  assert.equal(searched.length, 1);
  assert.equal(searched[0].title, 'Coastal Drift GT');

  const favorites = filterAndSortGames(TEST_GAMES, { type: 'favorites' }, '', 'all', 'title');
  assert.equal(favorites.length, 3);

  const multiDriveGames = [
    { ...TEST_GAMES[0], id: 'drv-c', executablePath: 'C:\\Games\\A\\A.exe', installDir: 'C:\\Games\\A' },
    { ...TEST_GAMES[1], id: 'drv-d', executablePath: 'D:\\Games\\B\\B.exe', installDir: 'D:\\Games\\B' },
    { ...TEST_GAMES[2], id: 'drv-e', executablePath: 'E:\\Games\\C\\C.exe', installDir: 'E:\\Games\\C' },
  ];
  const cdOnly = filterAndSortGames(multiDriveGames, { type: 'drive', drives: ['C:', 'D:'] }, '', 'all', 'title');
  assert.equal(cdOnly.length, 2);
  assert.ok(cdOnly.some((g) => g.id === 'drv-c'));
  assert.ok(cdOnly.some((g) => g.id === 'drv-d'));
  assert.ok(!cdOnly.some((g) => g.id === 'drv-e'));
});

test('computeLibrarySummary totals games, size, platform counts, and excludes hidden games', () => {
  const summary = computeLibrarySummary(TEST_GAMES);
  assert.equal(summary.totalGames, 8);
  assert.equal(summary.installedGames, 8);
  assert.equal(summary.hiddenCount, 0);
  assert.equal(summary.favoriteCount, 3);
  assert.ok(summary.totalSizeGB > 400);
  assert.ok(summary.platformRows.some((r) => r.platform === PlatformId.STEAM && r.count === 2));

  const withHidden = TEST_GAMES.map((g, i) => (i === 0 ? { ...g, hidden: true } : g));
  const hiddenSummary = computeLibrarySummary(withHidden);
  assert.equal(hiddenSummary.totalGames, 7);
  assert.equal(hiddenSummary.hiddenCount, 1);

  const visibleHome = filterAndSortGames(withHidden, { type: 'all' }, '', 'all', 'title');
  assert.equal(visibleHome.length, 7);
  const hiddenOnly = filterAndSortGames(withHidden, { type: 'hidden' }, '', 'all', 'title');
  assert.equal(hiddenOnly.length, 1);
  assert.equal(hiddenOnly[0].id, TEST_GAMES[0].id);
});

test('validateGameForm catches missing title and missing launch target', () => {
  const errors = validateGameForm({
    title: '   ',
    platform: PlatformId.STEAM,
    genre: '',
    developer: '',
    releaseYear: '1800',
    status: GameStatus.BACKLOG,
    installed: true,
    hidden: false,
    sizeGB: '-5',
    playtimeHours: 'abc',
    launchUri: '',
    executablePath: '',
    launchArgs: '',
    installDir: '',
    coverUrl: '',
    notes: '',
    collectionIds: [],
  });
  assert.ok(errors.title);
  assert.ok(errors.launchTarget);
  assert.ok(errors.sizeGB);
  assert.ok(errors.playtimeHours);
  assert.ok(errors.releaseYear);
});

test('formatters and deduplication produce clean results', () => {
  assert.equal(formatPlaytime(0), 'Belum dimainkan');
  assert.equal(formatPlaytime(45), '45 mnt');
  assert.equal(formatPlaytime(150), '2.5 jam');
  assert.equal(formatSizeGB(0), '—');
  assert.equal(formatSizeGB(68.4), '68.4 GB');
  assert.equal(getLaunchCommandPreview(TEST_GAMES[0]), 'steam://rungameid/730');

  const dup = deduplicateGames(TEST_GAMES, [TEST_GAMES[0], { ...TEST_GAMES[0], id: 'new-1', title: 'New Indie', appId: '99999' }]);
  assert.equal(dup.addedCount, 1);
  assert.equal(dup.skippedCount, 1);
});
