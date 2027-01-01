import { ChevronDown, Eye, EyeOff, FolderSearch, Heart, LayoutGrid, List, Play, Plus } from 'lucide-react';
import {
  GameEntry,
  GameStatus,
  LibrarySummary,
  PLATFORM_MAP,
  SortOption,
  STATUS_LABELS,
  ViewMode,
} from '../types/game';
import {
  formatLastPlayed,
  formatPlaytime,
  formatSizeGB,
  LibraryFilterKey,
} from '../utils/library';
import { GameArtwork } from './GameArtwork';

interface LibraryViewProps {
  heading: string;
  subheading: string;
  games: GameEntry[];
  spotlightGame: GameEntry | null;
  summary: LibrarySummary;
  activeFilter: LibraryFilterKey;
  searchQuery: string;
  statusFilter: GameStatus | 'all';
  sortBy: SortOption;
  viewMode: ViewMode;
  onChangeStatusFilter: (status: GameStatus | 'all') => void;
  onChangeSort: (sort: SortOption) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onSelectGame: (game: GameEntry) => void;
  onLaunchGame: (game: GameEntry) => void;
  onToggleFavorite: (id: string) => void;
  onToggleHidden: (id: string) => void;
  onOpenAddModal: () => void;
  onOpenScanImport: () => void;
  onClearFilters: () => void;
}

const STATUS_TABS: Array<{ id: GameStatus | 'all'; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: GameStatus.PLAYING, label: 'Dimainkan' },
  { id: GameStatus.BACKLOG, label: 'Belum Mulai' },
  { id: GameStatus.COMPLETED, label: 'Tamat' },
];

export function LibraryView({
  heading,
  subheading,
  games,
  spotlightGame,
  summary,
  activeFilter,
  searchQuery,
  statusFilter,
  sortBy,
  viewMode,
  onChangeStatusFilter,
  onChangeSort,
  onChangeViewMode,
  onSelectGame,
  onLaunchGame,
  onToggleFavorite,
  onToggleHidden,
  onOpenAddModal,
  onOpenScanImport,
  onClearFilters,
}: LibraryViewProps) {
  const isLibraryCompletelyEmpty =
    summary.totalGames === 0 &&
    activeFilter.type === 'all' &&
    !searchQuery.trim() &&
    statusFilter === 'all';

  const showSpotlight =
    Boolean(spotlightGame) &&
    activeFilter.type === 'all' &&
    !searchQuery.trim() &&
    statusFilter === 'all';

  return (
    <div className="space-y-6 pb-12">
      {/* Spotlight Hero (only on main unfiltered library view) */}
      {showSpotlight && spotlightGame && (
        <section
          aria-label="Game Terakhir Dimainkan"
          className="relative overflow-hidden rounded-lg border border-[#262C38] bg-[#14171D]"
        >
          <div className="relative h-[224px] w-full sm:h-[236px]">
            <GameArtwork game={spotlightGame} variant="hero" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0F1115]/95 via-[#0F1115]/70 to-[#0F1115]/15" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F1115]/85 via-transparent to-transparent" />

            <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-7">
              <div className="max-w-xl">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-[#BFC8D8]">
                  <span>Lanjutkan bermain</span>
                  <span aria-hidden="true">·</span>
                  <span>{PLATFORM_MAP[spotlightGame.platform].label}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatLastPlayed(spotlightGame.lastPlayedIso)}</span>
                </div>

                <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
                  {spotlightGame.title}
                </h1>

                <p className="mt-2 flex flex-wrap items-center gap-x-2.5 text-sm text-[#C8D0DD]">
                  <span>{spotlightGame.genre}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatPlaytime(spotlightGame.playtimeMinutes)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatSizeGB(spotlightGame.sizeGB)}</span>
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onLaunchGame(spotlightGame)}
                    className="flex items-center gap-2 rounded-md bg-[#0078D4] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1A88DF] whitespace-nowrap shrink-0"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Mainkan
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectGame(spotlightGame)}
                    className="rounded-md border border-white/25 bg-black/35 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/15 whitespace-nowrap shrink-0"
                  >
                    Detail Game
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Crisp summary row attached below hero */}
          <div className="grid grid-cols-2 border-t border-[#232833] bg-[#14171D] sm:grid-cols-4">
            <div className="border-b border-r border-[#232833] px-5 py-3 sm:border-b-0">
              <div className="text-xs text-[#8690A2]">Total Game</div>
              <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-white">
                {summary.totalGames}
              </div>
            </div>
            <div className="border-b border-[#232833] px-5 py-3 sm:border-b-0 sm:border-r">
              <div className="text-xs text-[#8690A2]">Terinstal di PC</div>
              <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-white">
                {summary.installedGames}
              </div>
            </div>
            <div className="border-r border-[#232833] px-5 py-3">
              <div className="text-xs text-[#8690A2]">Total Waktu Main</div>
              <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-white">
                {formatPlaytime(summary.totalMinutes)}
              </div>
            </div>
            <div className="px-5 py-3">
              <div className="text-xs text-[#8690A2]">Ruang Disk Dipakai</div>
              <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-white">
                {formatSizeGB(summary.totalSizeGB)}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section header when spotlight is hidden */}
      {!showSpotlight && (
        <div className="border-b border-[#232833] pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-white">{heading}</h1>
          <p className="mt-1 text-sm text-[#8F98AA]">{subheading}</p>
        </div>
      )}

      {/* Empty State: Welcome when brand new library has 0 games */}
      {isLibraryCompletelyEmpty ? (
        <section
          aria-label="Selamat datang di SatuPlay"
          className="rounded-lg border border-[#262C38] bg-[#14171D] p-6 sm:p-10"
        >
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
              Belum ada game di SatuPlay
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#9BA3B4] sm:text-base">
              Satukan semua game PC Windows 10 milikmu dari Steam, Epic Games, Xbox, GOG, maupun folder lokal di beberapa drive. Pemindai otomatis menyaring file <code className="font-mono text-xs text-[#E5E8EE]">.exe</code> saja dan mendukung unggah gambar cover sendiri.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenScanImport}
                className="flex items-center gap-2 rounded-md bg-[#0078D4] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1A88DF] whitespace-nowrap"
              >
                <FolderSearch className="h-4 w-4" />
                Pindai File .exe di Drive
              </button>
              <button
                type="button"
                onClick={onOpenAddModal}
                className="flex items-center gap-1.5 rounded-md border border-[#303848] bg-[#1B2029] px-4 py-2.5 text-sm font-medium text-[#E5E8EE] transition-colors hover:bg-[#242A36] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Tambah Game Manual
              </button>
            </div>
          </div>

          <div className="mt-8 grid gap-4 border-t border-[#232833] pt-7 sm:grid-cols-3">
            <div className="space-y-1.5">
              <div className="font-mono text-xs text-[#69B1F6]">01. Pilih Multi-Drive</div>
              <div className="text-sm font-medium text-white">Gabungkan lokasi game</div>
              <p className="text-xs leading-relaxed text-[#8B93A4]">
                Pilih drive <code className="font-mono text-[#CBD2DF]">C:\</code>, <code className="font-mono text-[#CBD2DF]">D:\</code>, <code className="font-mono text-[#CBD2DF]">E:\</code>, atau folder kustom lain di satu daftar.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="font-mono text-xs text-[#69B1F6]">02. File .exe &amp; Gambar</div>
              <div className="text-sm font-medium text-white">Deteksi bersih tanpa file sampah</div>
              <p className="text-xs leading-relaxed text-[#8B93A4]">
                Hanya file game <code className="font-mono text-[#CBD2DF]">.exe</code> yang masuk. Tambahkan cover gambar dari PC dan sembunyikan game bila perlu.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="font-mono text-xs text-[#69B1F6]">03. Pasang di Windows 10</div>
              <div className="text-sm font-medium text-white">Jalan sebagai aplikasi mandiri</div>
              <p className="text-xs leading-relaxed text-[#8B93A4]">
                Buka menu <span className="text-[#CBD2DF]">Aplikasi Windows 10</span> untuk memasang SatuPlay ke Start Menu dan Taskbar, bisa dipakai offline.
              </p>
            </div>
          </div>
        </section>
      ) : (
      <>
      {/* Filter & View Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter status game"
          className="flex flex-wrap items-center gap-1 rounded-md bg-[#161920] p-1 border border-[#232833] self-start"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeStatusFilter(tab.id)}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#262C38] text-white'
                    : 'text-[#9BA3B4] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <label htmlFor="sort-select" className="sr-only">
            Urutkan game
          </label>
          <div className="relative">
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => onChangeSort(e.target.value as SortOption)}
              className="appearance-none rounded-md border border-[#262C38] bg-[#161920] py-2 pl-3 pr-9 text-xs font-medium text-[#E5E8EE] focus:border-[#0078D4] focus:outline-none"
            >
              <option value="lastPlayed">Urut: Terakhir Dimainkan</option>
              <option value="title">Urut: Nama A–Z</option>
              <option value="playtime">Urut: Waktu Main</option>
              <option value="size">Urut: Ukuran Disk</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E97A8]"
              aria-hidden="true"
            />
          </div>

          <div className="flex items-center rounded-md border border-[#262C38] bg-[#161920] p-0.5">
            <button
              type="button"
              onClick={() => onChangeViewMode('grid')}
              className={`flex h-8 w-8 items-center justify-center rounded transition-colors ${
                viewMode === 'grid' ? 'bg-[#262C38] text-white' : 'text-[#8B93A4] hover:text-white'
              }`}
              aria-label="Tampilan Grid Sampul"
              aria-pressed={viewMode === 'grid'}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('list')}
              className={`flex h-8 w-8 items-center justify-center rounded transition-colors ${
                viewMode === 'list' ? 'bg-[#262C38] text-white' : 'text-[#8B93A4] hover:text-white'
              }`}
              aria-label="Tampilan Daftar Tabel"
              aria-pressed={viewMode === 'list'}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Filtered Empty State */}
      {games.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#2C3341] bg-[#14171D] px-6 py-16 text-center">
          <h2 className="text-base font-semibold text-white">
            {activeFilter.type === 'hidden'
              ? 'Belum ada game yang disembunyikan'
              : 'Tidak ada game yang cocok'}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[#8F98AA]">
            {activeFilter.type === 'hidden'
              ? 'Klik ikon mata pada kartu game di Home jika ingin menyembunyikannya dari tampilan utama.'
              : 'Coba ubah kata kunci pencarian atau filter launcher, atau tambahkan game PC baru secara manual.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onClearFilters}
              className="rounded-md border border-[#303848] px-4 py-2 text-sm font-medium text-[#D5DAE3] hover:bg-[#1E232D] whitespace-nowrap"
            >
              Reset Filter
            </button>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="flex items-center gap-1.5 rounded-md bg-[#0078D4] px-4 py-2 text-sm font-medium text-white hover:bg-[#1A88DF] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Tambah Game
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid View */
        <div
          data-testid="game-grid"
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-5 xl:grid-cols-4"
        >
          {games.map((game) => {
            const meta = PLATFORM_MAP[game.platform];
            return (
              <article
                key={game.id}
                className="group flex flex-col overflow-hidden rounded-lg border border-[#232833] bg-[#14171D] transition-colors duration-150 hover:border-[#3A4355]"
              >
                <div className="relative aspect-[4/4.6] w-full overflow-hidden bg-[#0F1115]">
                  <button
                    type="button"
                    onClick={() => onSelectGame(game)}
                    className="block h-full w-full text-left"
                    aria-label={`Buka detail ${game.title}`}
                  >
                    <GameArtwork
                      game={game}
                      variant="cover"
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>

                  <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleHidden(game.id)}
                      aria-label={
                        game.hidden
                          ? `Tampilkan ${game.title} di Home`
                          : `Sembunyikan ${game.title} dari Home`
                      }
                      title={game.hidden ? 'Tampilkan di Home' : 'Sembunyikan dari Home'}
                      className={`flex h-8 w-8 items-center justify-center rounded-md bg-black/55 backdrop-blur-sm transition-opacity ${
                        game.hidden
                          ? 'text-[#7DC0FA] opacity-100'
                          : 'text-white/75 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-white'
                      }`}
                    >
                      {game.hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(game.id)}
                      aria-label={game.favorite ? `Hapus ${game.title} dari favorit` : `Tandai ${game.title} favorit`}
                      className={`flex h-8 w-8 items-center justify-center rounded-md bg-black/55 backdrop-blur-sm transition-opacity ${
                        game.favorite
                          ? 'text-[#7DC0FA] opacity-100'
                          : 'text-white/75 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-white'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${game.favorite ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectGame(game)}
                      className="line-clamp-1 text-left text-sm font-semibold text-white hover:text-[#69B1F6]"
                    >
                      {game.title}
                    </button>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-[#8E97A8]">
                      <span className="truncate">{meta.shortLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums whitespace-nowrap">
                        {formatPlaytime(game.playtimeMinutes)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#20252F] pt-2.5">
                    <span className="text-xs text-[#7D8698] truncate">{STATUS_LABELS[game.status]}</span>
                    <button
                      type="button"
                      onClick={() => onLaunchGame(game)}
                      className="flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#69B1F6] hover:bg-[#0078D4]/15 hover:text-white whitespace-nowrap shrink-0"
                      aria-label={`Mainkan ${game.title}`}
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Main
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* High-Density Table List View */
        <div
          data-testid="game-list"
          className="overflow-hidden rounded-lg border border-[#232833] bg-[#14171D]"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#232833] text-xs text-[#8891A2]">
                <tr>
                  <th className="px-4 py-3 font-medium">Game</th>
                  <th className="px-4 py-3 font-medium">Launcher</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Waktu Main</th>
                  <th className="px-4 py-3 text-right font-medium">Ukuran</th>
                  <th className="px-4 py-3 text-right font-medium">Terakhir Main</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E232D]">
                {games.map((game) => (
                  <tr key={game.id} className="transition-colors hover:bg-[#1A1F28]">
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectGame(game)}
                        className="flex items-center gap-3 text-left"
                      >
                        <div className="h-9 w-7 shrink-0 overflow-hidden rounded bg-[#0F1115]">
                          <GameArtwork game={game} variant="thumb" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate font-medium text-white hover:text-[#69B1F6]">
                            {game.title}
                          </div>
                          <div className="truncate text-xs text-[#7D8698]">{game.genre}</div>
                        </div>
                      </button>
                    </td>
                    <td className="px-4 py-2.5 text-[#C2C9D6] whitespace-nowrap">
                      {PLATFORM_MAP[game.platform].shortLabel}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#9BA3B4] whitespace-nowrap">
                      {STATUS_LABELS[game.status]}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-[#D5DAE3] whitespace-nowrap">
                      {formatPlaytime(game.playtimeMinutes)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-[#9BA3B4] whitespace-nowrap">
                      {formatSizeGB(game.sizeGB)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-xs text-[#9BA3B4] whitespace-nowrap">
                      {formatLastPlayed(game.lastPlayedIso)}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleHidden(game.id)}
                          aria-label={
                            game.hidden
                              ? `Tampilkan ${game.title} di Home`
                              : `Sembunyikan ${game.title} dari Home`
                          }
                          title={game.hidden ? 'Tampilkan di Home' : 'Sembunyikan dari Home'}
                          className="inline-flex h-7 w-7 items-center justify-center rounded text-[#8E97A8] hover:bg-[#232833] hover:text-white"
                        >
                          {game.hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onLaunchGame(game)}
                          className="inline-flex items-center gap-1 rounded bg-[#0078D4]/15 px-3 py-1.5 text-xs font-medium text-[#7DC0FA] hover:bg-[#0078D4] hover:text-white"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          Mainkan
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
