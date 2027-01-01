import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWindowsPath,
  cleanGameTitleFromFolder,
  extractDriveLetter,
  filterOnlyExeFiles,
  inferPlatformFromPath,
  isIgnorableExecutable,
  isImageFileName,
  mergeDetectedGames,
  normalizeDrivePrefix,
  SAMPLE_DRIVE_FILES,
  SAMPLE_SECONDARY_DRIVE_FILES,
  scanPickedDriveFiles,
} from './driveScanner';
import { generatePowerShellScannerScript } from './windowsScripts';
import { PlatformId } from '../types/game';

test('extractDriveLetter extracts uppercase drive letter from Windows paths', () => {
  assert.equal(extractDriveLetter('D:\\Games\\EldenRing.exe'), 'D:');
  assert.equal(extractDriveLetter('c:/Program Files/Steam/steam.exe'), 'C:');
  assert.equal(extractDriveLetter('steam://rungameid/730'), null);
});

test('normalizeDrivePrefix standardizes Windows drive letters and folder prefixes', () => {
  assert.equal(normalizeDrivePrefix('d:'), 'D:\\');
  assert.equal(normalizeDrivePrefix('e:/'), 'E:\\');
  assert.equal(normalizeDrivePrefix('G:/ArsipGame'), 'G:\\ArsipGame\\');
  assert.equal(normalizeDrivePrefix('   '), '');
});

test('isIgnorableExecutable filters out uninstallers, crash handlers, and redistributables', () => {
  assert.equal(isIgnorableExecutable('unins000.exe'), true);
  assert.equal(isIgnorableExecutable('UnityCrashHandler64.exe'), true);
  assert.equal(isIgnorableExecutable('vc_redist.x64.exe'), true);
  assert.equal(isIgnorableExecutable('DXSETUP.exe'), true);
  assert.equal(isIgnorableExecutable('readme.txt'), true);
  assert.equal(isIgnorableExecutable('EldenRing.exe'), false);
  assert.equal(isIgnorableExecutable('ShogunTotal-Win64-Shipping.exe'), false);
});

test('filterOnlyExeFiles retains strictly valid game .exe files', () => {
  const onlyExes = filterOnlyExeFiles(SAMPLE_DRIVE_FILES);
  assert.equal(onlyExes.length, 2);
  assert.ok(onlyExes.every((f) => f.name.toLowerCase().endsWith('.exe')));
});

test('isImageFileName detects supported cover art extensions', () => {
  assert.equal(isImageFileName('cover.jpg'), true);
  assert.equal(isImageFileName('poster.PNG'), true);
  assert.equal(isImageFileName('boxart.webp'), true);
  assert.equal(isImageFileName('game.exe'), false);
});

test('cleanGameTitleFromFolder removes repack tags, underscores, and version noise', () => {
  assert.equal(cleanGameTitleFromFolder('Hollow_Knight_Silksong_v1.0.2'), 'Hollow Knight Silksong');
  assert.equal(cleanGameTitleFromFolder('Shogun_Total_War [GOG]'), 'Shogun Total War');
  assert.equal(cleanGameTitleFromFolder('Cyber Drift (x64)'), 'Cyber Drift');
});

test('buildWindowsPath joins base drive path and relative browser path cleanly', () => {
  assert.equal(buildWindowsPath('D:\\', 'Games/Hades/Hades.exe'), 'D:\\Games\\Hades\\Hades.exe');
  assert.equal(buildWindowsPath('E:\\Games\\', 'Test/Bin/Test.exe'), 'E:\\Games\\Test\\Bin\\Test.exe');
});

test('inferPlatformFromPath identifies launchers from Windows install paths', () => {
  assert.equal(inferPlatformFromPath('D:\\SteamLibrary\\steamapps\\common\\Foo\\Foo.exe'), PlatformId.STEAM);
  assert.equal(inferPlatformFromPath('C:\\Program Files\\Epic Games\\Bar\\Bar.exe'), PlatformId.EPIC);
  assert.equal(inferPlatformFromPath('D:\\Games\\Indie\\Indie.exe'), PlatformId.STANDALONE);
});

test('scanPickedDriveFiles ignores folders without valid .exe files and auto-matches cover images', () => {
  const noExeFolder = scanPickedDriveFiles(
    [
      { name: 'notes.txt', webkitRelativePath: 'Docs/notes.txt', size: 1024 },
      { name: 'unins000.exe', webkitRelativePath: 'Docs/unins000.exe', size: 4096 },
    ],
    'D:\\',
  );
  assert.equal(noExeFolder.length, 0);

  const withCover = scanPickedDriveFiles(
    [
      { name: 'Hades.exe', webkitRelativePath: 'Hades/x64/Hades.exe', size: 80 * 1024 * 1024 },
      { name: 'cover.jpg', webkitRelativePath: 'Hades/cover.jpg', size: 200 * 1024 },
      { name: 'screenshot1.png', webkitRelativePath: 'Hades/screenshot1.png', size: 500 * 1024 },
    ],
    'E:\\Games\\',
  );
  assert.equal(withCover.length, 1);
  assert.equal(withCover[0].coverFileName, 'cover.jpg');
});

test('scanPickedDriveFiles detects multi-game folder, ignores junk exes, and sums real size', () => {
  const results = scanPickedDriveFiles(SAMPLE_DRIVE_FILES, 'D:\\');
  assert.equal(results.length, 2);

  const cyber = results.find((g) => g.title === 'Cyber Drift');
  assert.ok(cyber);
  assert.equal(cyber.executablePath, 'D:\\Games\\Cyber Drift (x64)\\CyberDrift.exe');
  assert.equal(cyber.installDir, 'D:\\Games\\Cyber Drift (x64)');
  assert.ok(cyber.sizeGB > 14);

  const silk = results.find((g) => g.title === 'Hollow Knight Silksong');
  assert.ok(silk);
  assert.ok(silk.sizeGB > 7);
});

test('mergeDetectedGames combines scans from multiple drives and skips duplicate executable paths', () => {
  const driveD = scanPickedDriveFiles(SAMPLE_DRIVE_FILES, 'D:\\');
  const driveE = scanPickedDriveFiles(SAMPLE_SECONDARY_DRIVE_FILES, 'E:\\');
  const combined = mergeDetectedGames(driveD, [...driveE, driveD[0]]);

  assert.equal(combined.merged.length, 3);
  assert.equal(combined.addedCount, 1);
  assert.equal(combined.skippedCount, 1);

  const shogun = combined.merged.find((g) => g.title === 'Shogun Total War');
  assert.ok(shogun);
  assert.equal(
    shogun.executablePath,
    'E:\\SteamLibrary\\Shogun_Total_War [GOG]\\Binaries\\Win64\\ShogunTotal-Win64-Shipping.exe',
  );
  assert.equal(shogun.platform, PlatformId.STEAM);
});

test('generatePowerShellScannerScript scans strictly .exe files on multi-selected drives and custom folders', () => {
  const script = generatePowerShellScannerScript(['D:\\', 'E:\\'], ['G:\\ArsipGame']);
  assert.ok(script.includes('$TargetDrives = @("D:", "E:")'));
  assert.ok(script.includes('$CustomFolders = @("G:\\ArsipGame")'));
  assert.ok(script.includes('.EndsWith(".exe")'));
  assert.ok(script.includes('Filter "*.exe"'));
});

test('scanPickedDriveFiles handles picking a single game directory directly', () => {
  const single = scanPickedDriveFiles(
    [
      { name: 'Hades.exe', webkitRelativePath: 'Hades/x64/Hades.exe', size: 80 * 1024 * 1024 },
      { name: 'content.pkg', webkitRelativePath: 'Hades/Content/content.pkg', size: 11 * 1024 * 1024 * 1024 },
      { name: 'unins000.exe', webkitRelativePath: 'Hades/unins000.exe', size: 2 * 1024 * 1024 },
    ],
    'E:\\Games\\',
  );
  assert.equal(single.length, 1);
  assert.equal(single[0].title, 'Hades');
  assert.equal(single[0].executablePath, 'E:\\Games\\Hades\\x64\\Hades.exe');
});
