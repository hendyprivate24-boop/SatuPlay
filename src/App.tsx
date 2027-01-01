import { useEffect, useMemo, useState } from 'react';
import { Menu, Plus, Search, X } from 'lucide-react';
import { SEED_COLLECTIONS } from './data/seedGames';
import {
  AppSection,
  GameCollection,
  GameEntry,
  GameStatus,
  PLATFORM_LIST,
  PLATFORM_MAP,
  PlatformId,
  SortOption,
  ViewMode,
} from './types/game';
import {
  computeDriveSummary,
  computeLibrarySummary,
  deduplicateGames,
  filterAndSortGames,
  LibraryFilterKey,
} from './utils/library';
import { Sidebar } from './components/Sidebar';
import { LibraryView } from './components/LibraryView';
import { GameDetailDrawer } from './components/GameDetailDrawer';
import { GameFormModal } from './components/GameFormModal';
import { LaunchDialog } from './components/LaunchDialog';
import { ScanImportView } from './components/ScanImportView';
import { WindowsExportView } from './components/WindowsExportView';
import { CollectionsView } from './components/CollectionsView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const STORAGE_GAMES_KEY = 'satuplay_games_v1';
const STORAGE_COLLECTIONS_KEY = 'satuplay_collections_v1';

function loadStoredGames(): GameEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_GAMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    // Bersihkan game contoh bawaan lama agar hanya game milik pengguna yang tersimpan
    return (parsed as GameEntry[]).filter((g) => g && typeof g.id === 'string' && !g.id.startsWith('seed-'));
  } catch {
    return [];
  }
}

function loadStoredCollections(): GameCollection[] {
  try {
    const raw = localStorage.getItem(STORAGE_COLLECTIONS_KEY);
    if (!raw) return SEED_COLLECTIONS;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as GameCollection[]) : SEED_COLLECTIONS;
  } catch {
    return SEED_COLLECTIONS;
  }
}

export default function App() {
  const [games, setGames] = useState<GameEntry[]>(loadStoredGames);
  const [collections, setCollections] = useState<GameCollection[]>(loadStoredCollections);

  const [activeSection, setActiveSection] = useState<AppSection>(AppSection.LIBRARY);
  const [activeFilter, setActiveFilter] = useState<LibraryFilterKey>({ type: 'all' });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<GameStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('lastPlayed');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [launchGame, setLaunchGame] = useState<GameEntry | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingGame, setEditingGame] = useState<GameEntry | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_GAMES_KEY, JSON.stringify(games));
    } catch {
      // Ignore storage quota issues
    }
  }, [games]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COLLECTIONS_KEY, JSON.stringify(collections));
    } catch {
      // Ignore storage quota issues
    }
  }, [collections]);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 2800);
  };

  const summary = useMemo(() => computeLibrarySummary(games), [games]);
  const driveSummary = useMemo(() => computeDriveSummary(games), [games]);

  const platformCounts = useMemo(() => {
    const counts = PLATFORM_LIST.reduce(
      (acc, p) => {
        acc[p.id] = 0;
        return acc;
      },
      {} as Record<PlatformId, number>,
    );
    for (const g of games) {
      if (g.hidden) continue;
      counts[g.platform] = (counts[g.platform] || 0) + 1;
    }
    return counts;
  }, [games]);

  const collectionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const g of games) {
      if (g.hidden) continue;
      for (const cid of g.collectionIds) {
        counts[cid] = (counts[cid] || 0) + 1;
      }
    }
    return counts;
  }, [games]);

  const recentCount = useMemo(
    () => games.filter((g) => !g.hidden && Boolean(g.lastPlayedIso)).length,
    [games],
  );

  const filteredGames = useMemo(
    () => filterAndSortGames(games, activeFilter, searchQuery, statusFilter, sortBy),
    [games, activeFilter, searchQuery, statusFilter, sortBy],
  );

  const spotlightGame = useMemo(() => {
    const sorted = filterAndSortGames(games, { type: 'all' }, '', 'all', 'lastPlayed');
    return sorted[0] || null;
  }, [games]);

  const selectedGame = useMemo(
    () => games.find((g) => g.id === selectedGameId) || null,
    [games, selectedGameId],
  );

  const { heading, subheading } = useMemo(() => {
    if (activeSection === AppSection.SCAN_IMPORT) {
      return { heading: 'Pindai & Impor', subheading: 'Masukkan file game .exe dari drive Windows 10' };
    }
    if (activeSection === AppSection.WINDOWS_EXPORT) {
      return { heading: 'Aplikasi Windows 10', subheading: 'Pasang SatuPlay sebagai software desktop mandiri' };
    }
    if (activeSection === AppSection.COLLECTIONS) {
      return { heading: 'Koleksi', subheading: 'Kelompok game lintas launcher' };
    }

    switch (activeFilter.type) {
      case 'recent':
        return { heading: 'Baru Dimainkan', subheading: `${filteredGames.length} game dengan riwayat main` };
      case 'favorites':
        return { heading: 'Game Favorit', subheading: `${filteredGames.length} game yang ditandai favorit` };
      case 'installed':
        return { heading: 'Terinstal di PC', subheading: `${filteredGames.length} game siap dimainkan di Windows 10` };
      case 'hidden':
        return {
          heading: 'Game Tersembunyi',
          subheading: `${filteredGames.length} game disembunyikan dari tampilan Home`,
        };
      case 'platform': {
        const meta = PLATFORM_MAP[activeFilter.platform];
        return {
          heading: meta.label,
          subheading: `${filteredGames.length} game · Folder default: ${meta.defaultFolder}`,
        };
      }
      case 'drive': {
        const selectedInfos = driveSummary.filter((d) => activeFilter.drives.includes(d.drive));
        const totalSize =
          Math.round(selectedInfos.reduce((sum, item) => sum + item.totalSizeGB, 0) * 10) / 10;
        const sizeNote = totalSize > 0 ? ` · Total ${totalSize} GB` : '';
        const driveLabels = activeFilter.drives.map((d) => `${d}\\`).join(', ');
        return {
          heading: `Drive ${driveLabels}`,
          subheading:
            activeFilter.drives.length > 1
              ? `${filteredGames.length} game dari ${activeFilter.drives.length} drive${sizeNote}`
              : `${filteredGames.length} game tersimpan di drive ini${sizeNote}`,
        };
      }
      case 'collection': {
        const col = collections.find((c) => c.id === activeFilter.collectionId);
        return {
          heading: col?.name || 'Koleksi',
          subheading: col?.description || `${filteredGames.length} game dalam koleksi ini`,
        };
      }
      default:
        return {
          heading: 'Semua Game',
          subheading: `${filteredGames.length} game lintas semua launcher`,
        };
    }
  }, [activeSection, activeFilter, filteredGames.length, collections, driveSummary]);

  const handleLaunchGame = (game: GameEntry) => {
    const nowIso = new Date().toISOString();
    setGames((prev) =>
      prev.map((item) => (item.id === game.id ? { ...item, lastPlayedIso: nowIso } : item)),
    );
    setLaunchGame({ ...game, lastPlayedIso: nowIso });
  };

  const handleSaveGame = (entry: GameEntry, isEdit: boolean) => {
    if (isEdit) {
      setGames((prev) => prev.map((g) => (g.id === entry.id ? entry : g)));
      showNotice(`Perubahan "${entry.title}" disimpan.`);
    } else {
      setGames((prev) => [entry, ...prev]);
      setActiveSection(AppSection.LIBRARY);
      setActiveFilter({ type: 'all' });
      showNotice(`"${entry.title}" ditambahkan ke perpustakaan.`);
    }
  };

  const handleDeleteGame = (id: string) => {
    const target = games.find((g) => g.id === id);
    setGames((prev) => prev.filter((g) => g.id !== id));
    if (target) showNotice(`"${target.title}" dihapus dari SatuPlay.`);
  };

  const handleToggleFavorite = (id: string) => {
    setGames((prev) =>
      prev.map((g) => (g.id === id ? { ...g, favorite: !g.favorite } : g)),
    );
  };

  const handleToggleHidden = (id: string) => {
    const target = games.find((g) => g.id === id);
    const nextHidden = !target?.hidden;
    setGames((prev) =>
      prev.map((g) => (g.id === id ? { ...g, hidden: !g.hidden } : g)),
    );
    if (target) {
      showNotice(
        nextHidden
          ? `"${target.title}" disembunyikan dari Home.`
          : `"${target.title}" ditampilkan kembali di Home.`,
      );
    }
  };

  const handleUpdateCover = (id: string, coverUrl: string) => {
    setGames((prev) =>
      prev.map((g) => (g.id === id ? { ...g, coverUrl, heroUrl: coverUrl } : g)),
    );
    showNotice('Gambar cover game diperbarui.');
  };

  const handleUpdateStatus = (id: string, status: GameStatus) => {
    setGames((prev) => prev.map((g) => (g.id === id ? { ...g, status } : g)));
  };

  const handleAddPlaytime = (id: string, minutes: number) => {
    const nowIso = new Date().toISOString();
    setGames((prev) =>
      prev.map((g) =>
        g.id === id
          ? { ...g, playtimeMinutes: g.playtimeMinutes + minutes, lastPlayedIso: nowIso }
          : g,
      ),
    );
    showNotice(`+${minutes} menit waktu main dicatat.`);
  };

  const handleUpdateNotes = (id: string, notes: string) => {
    setGames((prev) => prev.map((g) => (g.id === id ? { ...g, notes } : g)));
    showNotice('Catatan disimpan.');
  };

  const handleToggleGameCollection = (gameId: string, collectionId: string) => {
    setGames((prev) =>
      prev.map((g) => {
        if (g.id !== gameId) return g;
        const exists = g.collectionIds.includes(collectionId);
        return {
          ...g,
          collectionIds: exists
            ? g.collectionIds.filter((c) => c !== collectionId)
            : [...g.collectionIds, collectionId],
        };
      }),
    );
  };

  const handleImportGames = (incoming: GameEntry[]) => {
    const result = deduplicateGames(games, incoming);
    if (result.addedCount > 0) {
      setGames(result.merged);
      showNotice(`${result.addedCount} game baru berhasil diimpor.`);
    }
    return { addedCount: result.addedCount, skippedCount: result.skippedCount };
  };

  const handleCreateCollection = (name: string, description: string) => {
    const newCol: GameCollection = {
      id: `col-${Date.now()}`,
      name,
      description,
    };
    setCollections((prev) => [...prev, newCol]);
    showNotice(`Koleksi "${name}" dibuat.`);
  };

  const handleDeleteCollection = (id: string) => {
    setCollections((prev) => prev.filter((c) => c.id !== id));
    setGames((prev) =>
      prev.map((g) => ({
        ...g,
        collectionIds: g.collectionIds.filter((cid) => cid !== id),
      })),
    );
    if (activeFilter.type === 'collection' && activeFilter.collectionId === id) {
      setActiveFilter({ type: 'all' });
    }
  };

  const handleClearAllGames = () => {
    setGames([]);
    setActiveFilter({ type: 'all' });
    setSearchQuery('');
    setStatusFilter('all');
    showNotice('Semua data game lokal telah dikosongkan.');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#0F1115] text-[#F1F3F7]">
      <Sidebar
        activeSection={activeSection}
        activeFilter={activeFilter}
        collections={collections}
        platformCounts={platformCounts}
        driveSummary={driveSummary}
        totalCount={summary.totalGames}
        recentCount={recentCount}
        favoriteCount={summary.favoriteCount}
        installedCount={summary.installedGames}
        hiddenCount={summary.hiddenCount}
        collectionCounts={collectionCounts}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectLibraryFilter={(filter) => {
          setActiveSection(AppSection.LIBRARY);
          setActiveFilter(filter);
        }}
        onToggleDriveFilter={(drive) => {
          setActiveSection(AppSection.LIBRARY);
          setActiveFilter((prev) => {
            if (prev.type !== 'drive') {
              return { type: 'drive', drives: [drive] };
            }
            const exists = prev.drives.includes(drive);
            const next = exists
              ? prev.drives.filter((d) => d !== drive)
              : [...prev.drives, drive].sort((a, b) => a.localeCompare(b));
            return next.length === 0 ? { type: 'all' } : { type: 'drive', drives: next };
          });
        }}
        onClearDriveFilter={() => {
          setActiveSection(AppSection.LIBRARY);
          setActiveFilter({ type: 'all' });
        }}
        onSelectSection={(sec) => setActiveSection(sec)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar (clean desktop launcher chrome) */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#232833] bg-[#12151B] px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#282E3A] text-[#C5CCD8] hover:bg-[#1E232D] hover:text-white lg:hidden"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#768092]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeSection !== AppSection.LIBRARY) {
                    setActiveSection(AppSection.LIBRARY);
                  }
                }}
                placeholder="Cari game atau launcher..."
                aria-label="Cari game di perpustakaan"
                className="w-full rounded-md border border-[#262C38] bg-[#0F1115] py-2 pl-9 pr-8 text-sm text-white placeholder-[#6D7688] focus:border-[#0078D4] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#7D8698] hover:text-white"
                  aria-label="Hapus pencarian"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton variant="compact" label="Pasang App" />
            <button
              type="button"
              onClick={() => {
                setEditingGame(null);
                setFormOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-md bg-[#0078D4] px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1A88DF] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Tambah Game</span>
              <span className="sm:hidden">Tambah</span>
            </button>
          </div>
        </header>

        {/* Scrollable main canvas */}
        <main className="flex-1 overflow-y-auto px-4 pt-5 sm:px-6 lg:px-8">
          {activeSection === AppSection.LIBRARY && (
            <LibraryView
              heading={heading}
              subheading={subheading}
              games={filteredGames}
              spotlightGame={spotlightGame}
              summary={summary}
              activeFilter={activeFilter}
              searchQuery={searchQuery}
              statusFilter={statusFilter}
              sortBy={sortBy}
              viewMode={viewMode}
              onChangeStatusFilter={setStatusFilter}
              onChangeSort={setSortBy}
              onChangeViewMode={setViewMode}
              onSelectGame={(game) => setSelectedGameId(game.id)}
              onLaunchGame={handleLaunchGame}
              onToggleFavorite={handleToggleFavorite}
              onToggleHidden={handleToggleHidden}
              onOpenAddModal={() => {
                setEditingGame(null);
                setFormOpen(true);
              }}
              onOpenScanImport={() => setActiveSection(AppSection.SCAN_IMPORT)}
              onClearFilters={() => {
                setActiveFilter({ type: 'all' });
                setSearchQuery('');
                setStatusFilter('all');
              }}
            />
          )}

          {activeSection === AppSection.SCAN_IMPORT && (
            <ScanImportView onImportGames={handleImportGames} />
          )}

          {activeSection === AppSection.WINDOWS_EXPORT && (
            <WindowsExportView
              games={games}
              summary={summary}
              onClearAllGames={handleClearAllGames}
            />
          )}

          {activeSection === AppSection.COLLECTIONS && (
            <CollectionsView
              collections={collections}
              collectionCounts={collectionCounts}
              onCreateCollection={handleCreateCollection}
              onDeleteCollection={handleDeleteCollection}
              onOpenCollection={(collectionId) => {
                setActiveSection(AppSection.LIBRARY);
                setActiveFilter({ type: 'collection', collectionId });
              }}
            />
          )}
        </main>
      </div>

      {/* Drawers & Modals */}
      <GameDetailDrawer
        game={selectedGame}
        collections={collections}
        onClose={() => setSelectedGameId(null)}
        onLaunch={handleLaunchGame}
        onEdit={(g) => {
          setEditingGame(g);
          setFormOpen(true);
        }}
        onDelete={handleDeleteGame}
        onToggleFavorite={handleToggleFavorite}
        onToggleHidden={handleToggleHidden}
        onUpdateCover={handleUpdateCover}
        onUpdateStatus={handleUpdateStatus}
        onAddPlaytime={handleAddPlaytime}
        onUpdateNotes={handleUpdateNotes}
        onToggleCollection={handleToggleGameCollection}
      />

      <GameFormModal
        open={formOpen}
        editingGame={editingGame}
        collections={collections}
        onClose={() => {
          setFormOpen(false);
          setEditingGame(null);
        }}
        onSave={handleSaveGame}
      />

      <LaunchDialog game={launchGame} onClose={() => setLaunchGame(null)} />

      <OfflineIndicator />

      {/* Quiet transient toast feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[80] rounded-md border border-[#30394A] bg-[#1A1F29] px-4 py-2.5 text-sm text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
