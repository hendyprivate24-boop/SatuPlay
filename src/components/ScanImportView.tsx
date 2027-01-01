import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileCode2,
  FileUp,
  FolderOpen,
  HardDrive,
  ImagePlus,
  Plus,
  Terminal,
  X,
} from 'lucide-react';
import { GameEntry, PLATFORM_LIST, PLATFORM_MAP, PlatformId } from '../types/game';
import {
  buildWindowsPath,
  cleanGameTitleFromFolder,
  DetectedDriveGame,
  extractDriveLetter,
  inferPlatformFromPath,
  mergeDetectedGames,
  normalizeDrivePrefix,
  scanPickedDriveFiles,
} from '../utils/driveScanner';
import {
  candidateToGameEntry,
  ParsedGameCandidate,
  parseGameManifest,
} from '../utils/parsers';
import { formatSizeGB } from '../utils/library';
import { readImageFileAsDataUrl } from '../utils/imageHelper';
import { downloadTextFile, generatePowerShellScannerScript } from '../utils/windowsScripts';

interface ScanImportViewProps {
  onImportGames: (games: GameEntry[]) => { addedCount: number; skippedCount: number };
}

const DRIVE_PRESETS = ['C:\\', 'D:\\', 'E:\\', 'F:\\'];

export function ScanImportView({ onImportGames }: ScanImportViewProps) {
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const exeInputRef = useRef<HTMLInputElement | null>(null);
  const manifestInputRef = useRef<HTMLInputElement | null>(null);

  // Section 1: Multi-drive Folder & .exe Scanner state
  const [selectedDrives, setSelectedDrives] = useState<string[]>(['D:\\', 'E:\\']);
  const [customFolders, setCustomFolders] = useState<string[]>([]);
  const [customFolderInput, setCustomFolderInput] = useState('');
  const [activeScanTarget, setActiveScanTarget] = useState('D:\\');
  const [scannedSources, setScannedSources] = useState<string[]>([]);
  const [driveGames, setDriveGames] = useState<DetectedDriveGame[]>([]);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveStatus, setDriveStatus] = useState<string | null>(null);

  // Section 2: Manifest importer state
  const [rawText, setRawText] = useState('');
  const [sourceFilename, setSourceFilename] = useState('');
  const [candidates, setCandidates] = useState<ParsedGameCandidate[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Section 3: PowerShell script copy state
  const [copiedPs, setCopiedPs] = useState(false);

  const allTargets = useMemo(
    () => [...selectedDrives, ...customFolders],
    [selectedDrives, customFolders],
  );

  const effectiveScanTarget = useMemo(() => {
    if (allTargets.includes(activeScanTarget)) return activeScanTarget;
    return allTargets[0] || 'D:\\';
  }, [allTargets, activeScanTarget]);

  const psScript = useMemo(
    () => generatePowerShellScannerScript(selectedDrives, customFolders),
    [selectedDrives, customFolders],
  );

  const selectedDriveCount = useMemo(
    () => driveGames.filter((g) => g.selected).length,
    [driveGames],
  );

  const scriptTargetSummary = useMemo(() => {
    const driveLabels = selectedDrives.map((d) => d.replace(/\\+$/, ''));
    return [...driveLabels, ...customFolders].join(', ') || 'C:, D:, E:, F:';
  }, [selectedDrives, customFolders]);

  const handleToggleDrive = (drive: string) => {
    setSelectedDrives((prev) => {
      const exists = prev.includes(drive);
      if (exists) {
        if (prev.length === 1 && customFolders.length === 0) return prev;
        const next = prev.filter((d) => d !== drive);
        if (activeScanTarget === drive) {
          setActiveScanTarget(next[0] || customFolders[0] || 'D:\\');
        }
        return next;
      }
      const next = [...prev, drive].sort((a, b) => a.localeCompare(b));
      setActiveScanTarget(drive);
      return next;
    });
  };

  const handleAddCustomFolder = () => {
    const normalized = normalizeDrivePrefix(customFolderInput);
    if (!normalized) return;
    const isPreset = DRIVE_PRESETS.includes(normalized);
    if (isPreset) {
      if (!selectedDrives.includes(normalized)) {
        setSelectedDrives((prev) => [...prev, normalized].sort((a, b) => a.localeCompare(b)));
      }
    } else if (!customFolders.includes(normalized)) {
      setCustomFolders((prev) => [...prev, normalized]);
    }
    setActiveScanTarget(normalized);
    setCustomFolderInput('');
  };

  const handleRemoveCustomFolder = (folder: string) => {
    setCustomFolders((prev) => {
      const next = prev.filter((f) => f !== folder);
      if (activeScanTarget === folder) {
        setActiveScanTarget(selectedDrives[0] || next[0] || 'D:\\');
      }
      return next;
    });
  };

  const handleDriveFolderPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList).map((f) => ({
      name: f.name,
      webkitRelativePath: (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name,
      size: f.size,
      rawFile: f,
    }));

    const rootName = files[0].webkitRelativePath.split('/')[0] || 'Folder Drive';
    const targetPrefix = effectiveScanTarget;
    const detected = scanPickedDriveFiles(files, targetPrefix);

    if (detected.length === 0) {
      setDriveError(
        `Tidak ditemukan file game .exe di folder "${rootName}" (${targetPrefix}). Pemindai hanya mendeteksi file .exe game (bukan installer/crash handler/file lain).`,
      );
      e.target.value = '';
      return;
    }

    // Automatically compress any cover image found inside each game folder
    const withCovers = await Promise.all(
      detected.map(async (item) => {
        if (!item.coverFile) return item;
        try {
          const dataUrl = await readImageFileAsDataUrl(item.coverFile);
          return { ...item, coverUrl: dataUrl };
        } catch {
          return item;
        }
      }),
    );

    const mergedResult = mergeDetectedGames(driveGames, withCovers);
    setDriveGames(mergedResult.merged);
    setScannedSources((prev) => {
      const label = `${buildWindowsPath(targetPrefix, rootName)} (${detected.length} .exe)`;
      return prev.includes(label) ? prev : [...prev, label];
    });
    setDriveError(null);
    setDriveStatus(
      mergedResult.skippedCount > 0
        ? `${mergedResult.addedCount} game .exe baru ditambahkan dari ${targetPrefix} (${mergedResult.skippedCount} duplikat dilewati).`
        : `${mergedResult.addedCount} game .exe terdeteksi dari ${buildWindowsPath(targetPrefix, rootName)}. Kamu bisa lanjut pilih drive lain atau unggah gambar cover.`,
    );
    e.target.value = '';
  };

  const handleRowCoverUpload = async (gameId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      handleUpdateDriveGame(gameId, { coverUrl: dataUrl, coverFileName: file.name });
    } catch {
      // ignore failed read
    }
    e.target.value = '';
  };

  const handleDirectExePick = (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const targetPrefix = effectiveScanTarget;
    const added: DetectedDriveGame[] = Array.from(fileList)
      .filter((f) => f.name.toLowerCase().endsWith('.exe'))
      .map((f, idx) => {
        const cleanTitle = cleanGameTitleFromFolder(f.name);
        const exePath = buildWindowsPath(targetPrefix, `${cleanTitle}\\${f.name}`);
        const platform = inferPlatformFromPath(exePath);
        return {
          id: `picked-exe-${Date.now()}-${idx}`,
          selected: true,
          title: cleanTitle,
          platform,
          launchUri: exePath,
          executablePath: exePath,
          installDir: buildWindowsPath(targetPrefix, cleanTitle),
          sizeGB: Math.round((f.size / (1024 * 1024 * 1024)) * 100) / 100,
          lastPlayedIso: null,
          genre: 'PC Game',
          developer: 'Drive Lokal',
          notes: `Ditambahkan langsung dari file ${f.name} (${targetPrefix}).`,
          sourceLabel: 'Pilih File .exe',
          fileCount: 1,
          exeCandidates: [exePath],
        };
      });

    if (added.length === 0) {
      setDriveError('Pilih file berekstensi .exe.');
      return;
    }

    const mergedResult = mergeDetectedGames(driveGames, added);
    setDriveGames(mergedResult.merged);
    setScannedSources((prev) => {
      const label = `${targetPrefix} (${added.length} .exe)`;
      return prev.includes(label) ? prev : [...prev, label];
    });
    setDriveError(null);
    setDriveStatus(
      mergedResult.skippedCount > 0
        ? `${mergedResult.addedCount} file .exe ditambahkan dari ${targetPrefix} (${mergedResult.skippedCount} duplikat dilewati).`
        : `${mergedResult.addedCount} file .exe ditambahkan dari ${targetPrefix}.`,
    );
    e.target.value = '';
  };

  const handleUpdateDriveGame = (id: string, patch: Partial<DetectedDriveGame>) => {
    setDriveGames((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const handleImportDriveSelection = () => {
    const picked = driveGames.filter((g) => g.selected && g.title.trim());
    if (picked.length === 0) return;

    const entries = picked.map((g, idx) =>
      candidateToGameEntry(
        {
          title: g.title.trim(),
          platform: g.platform,
          launchUri: g.launchUri || g.executablePath,
          executablePath: g.executablePath,
          installDir: g.installDir,
          sizeGB: g.sizeGB,
          lastPlayedIso: null,
          genre: g.genre,
          developer: g.developer,
          notes: g.notes,
          coverUrl: g.coverUrl,
          sourceLabel: g.sourceLabel,
        },
        idx,
      ),
    );

    const { addedCount, skippedCount } = onImportGames(entries);
    setDriveStatus(
      skippedCount > 0
        ? `${addedCount} game dari multi-drive berhasil masuk ke SatuPlay (${skippedCount} duplikat dilewati).`
        : `${addedCount} game dari multi-drive berhasil masuk ke SatuPlay.`,
    );
    setDriveGames([]);
    setScannedSources([]);
  };

  // Manifest parser handlers
  const runParse = (content: string, filename = '') => {
    setStatusMessage(null);
    const result = parseGameManifest(content, filename);
    if (result.error) {
      setError(result.error);
      setCandidates([]);
      return;
    }
    setError(null);
    setCandidates(result.games);
  };

  const handleManifestFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const collected: ParsedGameCandidate[] = [];
    const errors: string[] = [];

    for (const file of Array.from(files)) {
      const text = await file.text();
      const res = parseGameManifest(text, file.name);
      if (res.games.length > 0) {
        collected.push(...res.games);
      } else if (res.error) {
        errors.push(`${file.name}: ${res.error}`);
      }
    }

    setSourceFilename(files.length === 1 ? files[0].name : `${files.length} file dipilih`);
    if (collected.length > 0) {
      setCandidates(collected);
      setError(errors.length > 0 ? errors.join(' ') : null);
      setStatusMessage(null);
    } else {
      setCandidates([]);
      setError(errors.join(' ') || 'Tidak ada data game yang berhasil dibaca.');
    }

    e.target.value = '';
  };

  const handleAddManifestToLibrary = () => {
    if (candidates.length === 0) return;
    const entries = candidates.map((c, idx) => candidateToGameEntry(c, idx));
    const { addedCount, skippedCount } = onImportGames(entries);
    setStatusMessage(
      skippedCount > 0
        ? `${addedCount} game berhasil ditambahkan ke SatuPlay (${skippedCount} duplikat dilewati).`
        : `${addedCount} game berhasil ditambahkan ke SatuPlay.`,
    );
    setCandidates([]);
    setRawText('');
    setSourceFilename('');
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(psScript);
      setCopiedPs(true);
      setTimeout(() => setCopiedPs(false), 1800);
    } catch {
      setCopiedPs(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-10 pb-12">
      {/* Intro */}
      <div className="border-b border-[#232833] pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Masukkan Game dari Drive &amp; Impor PC
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#9BA3B4]">
          Pilih langsung folder game yang sudah terunduh di drive lokal (seperti <code className="font-mono text-xs text-[#D5DAE3]">D:\Games</code> atau <code className="font-mono text-xs text-[#D5DAE3]">E:\SteamLibrary</code>), pilih file <code className="font-mono text-xs text-[#D5DAE3]">.exe</code>, atau impor manifest launcher.
        </p>
      </div>

      {/* Section 1: Local Drive Folder & .exe Picker */}
      <section className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-white">1. Pindai File Game (.exe) di Multi-Drive PC</h2>
          <p className="mt-0.5 text-sm text-[#8B93A4]">
            Hanya mendeteksi file <code className="font-mono text-xs text-[#D5DAE3]">.exe</code> game di beberapa drive sekaligus (mengabaikan file lain, installer, &amp; crash handler). Gambar cover di folder game ikut terdeteksi atau bisa diunggah langsung.
          </p>
        </div>

        {/* Multi-drive selector + custom locations */}
        <div className="space-y-4 rounded-lg border border-[#262C38] bg-[#14171D] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#C2C9D6]">
              <HardDrive className="h-3.5 w-3.5 text-[#69B1F6]" />
              <span>Pilih Drive &amp; Lokasi Game (Bisa Lebih dari Satu)</span>
            </div>
            <span className="font-mono text-xs text-[#8E97A8] tabular-nums">
              {allTargets.length} lokasi aktif
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {DRIVE_PRESETS.map((drv) => {
              const checked = selectedDrives.includes(drv);
              return (
                <button
                  key={drv}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => handleToggleDrive(drv)}
                  className={`flex items-center gap-2 rounded-md border px-3 py-2 font-mono text-xs font-medium transition-colors whitespace-nowrap ${
                    checked
                      ? 'border-[#0078D4] bg-[#0078D4]/16 text-white'
                      : 'border-[#2D3340] bg-[#0F1115] text-[#9BA3B4] hover:border-[#3D4759] hover:text-white'
                  }`}
                >
                  <span
                    className={`flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border ${
                      checked
                        ? 'border-[#0078D4] bg-[#0078D4] text-white'
                        : 'border-[#4A5366] bg-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  </span>
                  Drive {drv}
                </button>
              );
            })}
          </div>

          {/* Custom locations list */}
          {customFolders.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {customFolders.map((folder) => (
                <div
                  key={folder}
                  className="flex items-center gap-2 rounded-md border border-[#303848] bg-[#1A202B] px-2.5 py-1.5 font-mono text-xs text-[#E5E8EE]"
                >
                  <span>{folder}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomFolder(folder)}
                    aria-label={`Hapus lokasi ${folder}`}
                    className="rounded p-0.5 text-[#8E97A8] hover:bg-[#2A3242] hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Add custom folder path */}
          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
            <input
              id="custom-folder-input"
              type="text"
              value={customFolderInput}
              onChange={(e) => setCustomFolderInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomFolder();
                }
              }}
              placeholder="Tambah drive/folder lain, mis. G:\Games\ atau H:\SteamLibrary\"
              aria-label="Tambah lokasi drive atau folder game lain"
              className="min-w-0 flex-1 rounded-md border border-[#2D3340] bg-[#0F1115] px-3 py-2 font-mono text-xs text-white placeholder-[#687182] focus:border-[#0078D4] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddCustomFolder}
              disabled={!customFolderInput.trim()}
              className="flex items-center justify-center gap-1.5 rounded-md border border-[#303848] bg-[#1B2029] px-3.5 py-2 text-xs font-medium text-[#E5E8EE] hover:bg-[#242A36] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Lokasi
            </button>
          </div>

          <p className="text-xs text-[#7E8799]">
            Browser menyembunyikan huruf drive demi keamanan—pilih semua drive tempat game tersimpan agar path Windows 10 dan skrip PowerShell langsung akurat.
          </p>
        </div>

        {/* Folder & Exe picker actions */}
        <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-dashed border-[#343C4B] bg-[#14171D] p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <FolderOpen className="mt-0.5 h-5 w-5 shrink-0 text-[#69B1F6]" />
            <div>
              <div className="text-sm font-medium text-white">
                {scannedSources.length > 0
                  ? `Sumber terdeteksi: ${scannedSources.join(' · ')}`
                  : 'Pilih folder game atau file .exe dari drive yang dipilih'}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#8B93A4]">
                <label htmlFor="active-scan-target" className="text-[#9BA3B4]">
                  Lokasi pindai berikutnya:
                </label>
                <div className="relative inline-block w-fit">
                  <select
                    id="active-scan-target"
                    value={effectiveScanTarget}
                    onChange={(e) => setActiveScanTarget(e.target.value)}
                    className="appearance-none rounded border border-[#2F3747] bg-[#0F1115] py-1 pl-2.5 pr-7 font-mono text-xs text-white focus:border-[#0078D4] focus:outline-none"
                  >
                    {allTargets.map((target) => (
                      <option key={target} value={target}>
                        {target}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E97A8]"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>
          </div>

          <input
            ref={folderInputRef}
            type="file"
            multiple
            webkitdirectory=""
            onChange={handleDriveFolderPick}
            className="hidden"
          />
          <input
            ref={exeInputRef}
            type="file"
            multiple
            accept=".exe"
            onChange={handleDirectExePick}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-md border border-[#303848] bg-[#1B2029] px-3.5 py-2 text-sm font-medium text-[#E5E8EE] hover:bg-[#242A36] whitespace-nowrap"
            >
              <FolderOpen className="h-4 w-4" />
              Pindai Folder (.exe)
            </button>
            <button
              type="button"
              onClick={() => exeInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-md bg-[#0078D4] px-4 py-2 text-sm font-medium text-white hover:bg-[#1A88DF] whitespace-nowrap"
            >
              <FileCode2 className="h-4 w-4" />
              Pilih File .exe
            </button>
          </div>
        </div>

        {driveError && (
          <div
            role="alert"
            className="rounded-md border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            {driveError}
          </div>
        )}

        {driveStatus && (
          <div
            role="status"
            className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            {driveStatus}
          </div>
        )}

        {/* Detected games editable review table */}
        {driveGames.length > 0 && (
          <div className="overflow-hidden rounded-lg border border-[#262C38] bg-[#14171D]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232833] px-5 py-3.5">
              <div className="text-sm font-medium text-white">
                Ditemukan <span className="font-mono tabular-nums">{driveGames.length}</span> game ·{' '}
                <span className="font-mono tabular-nums text-[#9BA3B4]">{selectedDriveCount} dipilih</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDriveGames([]);
                    setScannedSources([]);
                    setDriveStatus(null);
                  }}
                  className="rounded-md px-3 py-1.5 text-xs text-[#9BA3B4] hover:bg-[#1E232D] hover:text-white whitespace-nowrap"
                >
                  Kosongkan
                </button>
                <button
                  type="button"
                  onClick={handleImportDriveSelection}
                  disabled={selectedDriveCount === 0}
                  className="flex items-center gap-1.5 rounded-md bg-[#0078D4] px-4 py-1.5 text-sm font-medium text-white hover:bg-[#1A88DF] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  Masukkan {selectedDriveCount} Game
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#232833] text-xs text-[#8891A2]">
                  <tr>
                    <th className="w-10 px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedDriveCount === driveGames.length && driveGames.length > 0}
                        onChange={(e) =>
                          setDriveGames((prev) =>
                            prev.map((g) => ({ ...g, selected: e.target.checked })),
                          )
                        }
                        aria-label="Pilih semua game yang terdeteksi"
                        className="h-4 w-4 rounded border-[#3A4252] accent-[#0078D4]"
                      />
                    </th>
                    <th className="w-16 px-3 py-2.5 font-medium">Gambar</th>
                    <th className="px-3 py-2.5 font-medium">Judul Game (Bisa Diedit)</th>
                    <th className="px-3 py-2.5 font-medium">Launcher</th>
                    <th className="px-3 py-2.5 font-medium">Drive</th>
                    <th className="px-3 py-2.5 font-medium">Path Windows (.exe)</th>
                    <th className="px-4 py-2.5 text-right font-medium">Ukuran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F242E]">
                  {driveGames.map((g) => (
                    <tr key={g.id} className="hover:bg-[#191D26]">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={g.selected}
                          onChange={(e) => handleUpdateDriveGame(g.id, { selected: e.target.checked })}
                          aria-label={`Pilih ${g.title}`}
                          className="h-4 w-4 rounded border-[#3A4252] accent-[#0078D4]"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <label
                          className="group relative flex h-12 w-10 cursor-pointer items-center justify-center overflow-hidden rounded border border-[#2D3340] bg-[#0F1115] hover:border-[#0078D4]"
                          title={g.coverUrl ? 'Ganti gambar cover' : 'Unggah gambar cover'}
                          aria-label={`Unggah gambar untuk ${g.title}`}
                        >
                          {g.coverUrl ? (
                            <img
                              src={g.coverUrl}
                              alt={`Cover ${g.title}`}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImagePlus className="h-4 w-4 text-[#737D91] group-hover:text-[#69B1F6]" />
                          )}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={(e) => void handleRowCoverUpload(g.id, e)}
                            className="hidden"
                          />
                        </label>
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="text"
                          value={g.title}
                          onChange={(e) => handleUpdateDriveGame(g.id, { title: e.target.value })}
                          aria-label={`Edit judul ${g.title}`}
                          className="w-full min-w-[160px] rounded border border-[#2B313E] bg-[#0F1115] px-2.5 py-1.5 text-sm text-white focus:border-[#0078D4] focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="relative inline-block w-fit">
                          <select
                            value={g.platform}
                            onChange={(e) =>
                              handleUpdateDriveGame(g.id, { platform: e.target.value as PlatformId })
                            }
                            aria-label={`Launcher untuk ${g.title}`}
                            className="appearance-none rounded border border-[#2B313E] bg-[#0F1115] py-1.5 pl-2.5 pr-7 text-xs text-white focus:border-[#0078D4] focus:outline-none"
                          >
                            {PLATFORM_LIST.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.shortLabel}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E97A8]"
                            aria-hidden="true"
                          />
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-[#9BA3B4] whitespace-nowrap">
                        {extractDriveLetter(g.executablePath) ? `${extractDriveLetter(g.executablePath)}\\` : '—'}
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="text"
                          value={g.executablePath}
                          onChange={(e) =>
                            handleUpdateDriveGame(g.id, {
                              executablePath: e.target.value,
                              launchUri: e.target.value,
                            })
                          }
                          aria-label={`Path executable untuk ${g.title}`}
                          className="w-full min-w-[230px] rounded border border-[#2B313E] bg-[#0F1115] px-2.5 py-1.5 font-mono text-xs text-[#CFD6E4] focus:border-[#0078D4] focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#C2C9D6] whitespace-nowrap">
                        {formatSizeGB(g.sizeGB)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Manifest Importer */}
      <section className="space-y-5 border-t border-[#232833] pt-8">
        <div>
          <h2 className="text-base font-semibold text-white">2. Impor dari File Manifest Launcher</h2>
          <p className="mt-0.5 text-sm text-[#8B93A4]">
            Mendukung Steam (<code className="font-mono text-xs">.acf</code>), Epic Games (
            <code className="font-mono text-xs">.item</code>), shortcut (<code className="font-mono text-xs">.url</code>), atau backup (<code className="font-mono text-xs">.json</code>).
          </p>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-dashed border-[#343C4B] bg-[#14171D] p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <FileUp className="mt-0.5 h-5 w-5 shrink-0 text-[#69B1F6]" />
            <div>
              <div className="text-sm font-medium text-white">
                {sourceFilename || 'Unggah file manifest atau cadangan JSON'}
              </div>
              <div className="mt-0.5 text-xs text-[#8B93A4]">
                Steam: <code className="font-mono">steamapps\appmanifest_*.acf</code> · Epic:{' '}
                <code className="font-mono">ProgramData\Epic\...\Manifests\*.item</code>
              </div>
            </div>
          </div>

          <input
            ref={manifestInputRef}
            type="file"
            multiple
            accept=".acf,.item,.url,.json,.txt"
            onChange={handleManifestFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => manifestInputRef.current?.click()}
            className="rounded-md border border-[#303848] bg-[#1B2029] px-4 py-2 text-sm font-medium text-white hover:bg-[#242A36] whitespace-nowrap shrink-0"
          >
            Pilih File Manifest
          </button>
        </div>

        <div className="space-y-2.5">
          <label htmlFor="manifest-textarea" className="block text-xs font-medium text-[#A9B1C1]">
            Atau tempel isi file manifest / JSON di sini
          </label>
          <textarea
            id="manifest-textarea"
            rows={4}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder='Tempel isi appmanifest_*.acf, *.item, [InternetShortcut], atau satuplay-library.json...'
            className="w-full rounded-md border border-[#2A303C] bg-[#0F1115] px-3.5 py-2.5 font-mono text-xs text-[#E5E8EE] placeholder-[#5F6879] focus:border-[#0078D4] focus:outline-none"
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => runParse(rawText, sourceFilename)}
              className="rounded-md border border-[#303848] bg-[#1B2029] px-4 py-2 text-sm font-medium text-white hover:bg-[#242A36] whitespace-nowrap"
            >
              Baca Manifest
            </button>
            {rawText && (
              <button
                type="button"
                onClick={() => {
                  setRawText('');
                  setSourceFilename('');
                  setCandidates([]);
                  setError(null);
                }}
                className="text-xs text-[#8B93A4] hover:text-white"
              >
                Bersihkan
              </button>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            {error}
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            {statusMessage}
          </div>
        )}

        {candidates.length > 0 && (
          <div className="overflow-hidden rounded-lg border border-[#262C38] bg-[#14171D]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232833] px-5 py-3.5">
              <div className="text-sm font-medium text-white">
                Siap diimpor: <span className="font-mono tabular-nums">{candidates.length}</span> game
              </div>
              <button
                type="button"
                onClick={handleAddManifestToLibrary}
                className="flex items-center gap-1.5 rounded-md bg-[#0078D4] px-4 py-1.5 text-sm font-medium text-white hover:bg-[#1A88DF] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Tambahkan ke Perpustakaan
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#232833] text-xs text-[#8891A2]">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Judul</th>
                    <th className="px-5 py-2.5 font-medium">Launcher</th>
                    <th className="px-5 py-2.5 font-medium">Target Peluncuran</th>
                    <th className="px-5 py-2.5 text-right font-medium">Ukuran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F242E]">
                  {candidates.map((c, idx) => (
                    <tr key={`${c.title}-${idx}`} className="hover:bg-[#191D26]">
                      <td className="px-5 py-3 font-medium text-white">{c.title}</td>
                      <td className="px-5 py-3 text-[#C2C9D6]">{PLATFORM_MAP[c.platform].label}</td>
                      <td className="max-w-xs truncate px-5 py-3 font-mono text-xs text-[#9CA3B4]">
                        {c.launchUri || c.executablePath || '—'}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-[#C2C9D6]">
                        {formatSizeGB(c.sizeGB)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Section 3: PowerShell Scanner */}
      <section className="space-y-4 border-t border-[#232833] pt-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Terminal className="h-4 w-4 text-[#69B1F6]" />
              3. Pemindai Otomatis Windows 10 (PowerShell)
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-[#8B93A4]">
              Alternatif tercepat untuk ratusan game: jalankan skrip ini di PC Windows 10 untuk memindai seluruh library Steam, Epic Games, GOG, dan Xbox sekaligus ke{' '}
              <code className="font-mono text-xs text-[#D5DAE3]">satuplay-library.json</code>.
            </p>
            <p className="mt-1 font-mono text-xs text-[#69B1F6]">
              Target skrip aktif: {scriptTargetSummary}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyScript}
              className="flex items-center gap-1.5 rounded-md border border-[#2D3340] px-3.5 py-2 text-xs font-medium text-[#D5DAE3] hover:bg-[#1E232D] whitespace-nowrap"
            >
              {copiedPs ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedPs ? 'Skrip Disalin' : 'Salin Skrip'}
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile('Pindai-Game-SatuPlay.ps1', psScript)}
              className="flex items-center gap-1.5 rounded-md bg-[#0078D4] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1A88DF] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh .ps1
            </button>
          </div>
        </div>

        <pre className="max-h-56 overflow-auto rounded-lg border border-[#262C38] bg-[#0B0D11] p-4 font-mono text-xs leading-relaxed text-[#BFC8D8]">
          {psScript}
        </pre>
      </section>
    </div>
  );
}
