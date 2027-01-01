import {
  Check,
  Clock,
  Download,
  EyeOff,
  FolderKanban,
  Gamepad2,
  HardDrive,
  Heart,
  Layers,
  ScanSearch,
  X,
} from 'lucide-react';
import { AppSection, GameCollection, PLATFORM_LIST, PlatformId } from '../types/game';
import { DriveSummaryItem, LibraryFilterKey } from '../utils/library';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  activeSection: AppSection;
  activeFilter: LibraryFilterKey;
  collections: GameCollection[];
  platformCounts: Record<PlatformId, number>;
  driveSummary: DriveSummaryItem[];
  totalCount: number;
  recentCount: number;
  favoriteCount: number;
  installedCount: number;
  hiddenCount: number;
  collectionCounts: Record<string, number>;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectLibraryFilter: (filter: LibraryFilterKey) => void;
  onToggleDriveFilter: (drive: string) => void;
  onClearDriveFilter: () => void;
  onSelectSection: (section: AppSection) => void;
}

export function Sidebar({
  activeSection,
  activeFilter,
  collections,
  platformCounts,
  driveSummary,
  totalCount,
  recentCount,
  favoriteCount,
  installedCount,
  hiddenCount,
  collectionCounts,
  mobileOpen,
  onCloseMobile,
  onSelectLibraryFilter,
  onToggleDriveFilter,
  onClearDriveFilter,
  onSelectSection,
}: SidebarProps) {
  const isFilterActive = (check: LibraryFilterKey): boolean => {
    if (activeSection !== AppSection.LIBRARY) return false;
    if (activeFilter.type !== check.type) return false;
    if (check.type === 'platform' && activeFilter.type === 'platform') {
      return activeFilter.platform === check.platform;
    }
    if (check.type === 'drive' && activeFilter.type === 'drive') {
      return check.drives.every((d) => activeFilter.drives.includes(d));
    }
    if (check.type === 'collection' && activeFilter.type === 'collection') {
      return activeFilter.collectionId === check.collectionId;
    }
    return true;
  };

  const selectedDrives =
    activeSection === AppSection.LIBRARY && activeFilter.type === 'drive'
      ? activeFilter.drives
      : [];

  const navBtnClass = (active: boolean) =>
    `flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-sm transition-colors duration-150 ${
      active
        ? 'bg-[#0078D4]/16 font-medium text-[#FFFFFF]'
        : 'text-[#B5BCC9] hover:bg-[#1E232D] hover:text-[#F1F3F7]'
    }`;

  const content = (
    <div className="flex h-full flex-col bg-[#14171D] text-[#E5E8EE]">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#232833] px-5">
        <button
          type="button"
          onClick={() => {
            onSelectLibraryFilter({ type: 'all' });
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          aria-label="Kembali ke Semua Game SatuPlay"
        >
          <span
            className="grid h-7 w-7 grid-cols-2 grid-rows-2 gap-0.5 rounded bg-[#0078D4]/15 p-1"
            aria-hidden="true"
          >
            <span className="rounded-[1px] bg-[#0078D4]" />
            <span className="rounded-[1px] bg-[#3DA0F2]" />
            <span className="rounded-[1px] bg-[#3DA0F2]" />
            <span className="rounded-[1px] bg-[#0078D4]/80" />
          </span>
          <span className="text-base font-semibold tracking-tight text-white">SatuPlay</span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="flex h-9 w-9 items-center justify-center rounded-md text-[#9BA3B4] hover:bg-[#232833] hover:text-white lg:hidden"
          aria-label="Tutup menu samping"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable navigation */}
      <nav aria-label="Navigasi Perpustakaan" className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-0.5">
          <div className="px-3 pb-1.5 text-xs font-medium text-[#7C8596]">Perpustakaan</div>
          <button
            type="button"
            onClick={() => {
              onSelectLibraryFilter({ type: 'all' });
              onCloseMobile();
            }}
            className={navBtnClass(isFilterActive({ type: 'all' }))}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Layers className="h-4 w-4 shrink-0" />
              <span className="truncate">Semua Game</span>
            </span>
            <span className="font-mono text-xs tabular-nums text-[#8B93A4]">{totalCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectLibraryFilter({ type: 'recent' });
              onCloseMobile();
            }}
            className={navBtnClass(isFilterActive({ type: 'recent' }))}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Clock className="h-4 w-4 shrink-0" />
              <span className="truncate">Baru Dimainkan</span>
            </span>
            <span className="font-mono text-xs tabular-nums text-[#8B93A4]">{recentCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectLibraryFilter({ type: 'favorites' });
              onCloseMobile();
            }}
            className={navBtnClass(isFilterActive({ type: 'favorites' }))}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Heart className="h-4 w-4 shrink-0" />
              <span className="truncate">Favorit</span>
            </span>
            <span className="font-mono text-xs tabular-nums text-[#8B93A4]">{favoriteCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectLibraryFilter({ type: 'installed' });
              onCloseMobile();
            }}
            className={navBtnClass(isFilterActive({ type: 'installed' }))}
          >
            <span className="flex items-center gap-2.5 truncate">
              <HardDrive className="h-4 w-4 shrink-0" />
              <span className="truncate">Terinstal di PC</span>
            </span>
            <span className="font-mono text-xs tabular-nums text-[#8B93A4]">{installedCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectLibraryFilter({ type: 'hidden' });
              onCloseMobile();
            }}
            className={navBtnClass(isFilterActive({ type: 'hidden' }))}
          >
            <span className="flex items-center gap-2.5 truncate">
              <EyeOff className="h-4 w-4 shrink-0" />
              <span className="truncate">Tersembunyi</span>
            </span>
            <span className="font-mono text-xs tabular-nums text-[#8B93A4]">{hiddenCount}</span>
          </button>
        </div>

        {/* Platform filters */}
        <div className="mt-6 space-y-0.5">
          <div className="px-3 pb-1.5 text-xs font-medium text-[#7C8596]">Launcher</div>
          {PLATFORM_LIST.map((meta) => {
            const count = platformCounts[meta.id] || 0;
            const active = isFilterActive({ type: 'platform', platform: meta.id });
            return (
              <button
                key={meta.id}
                type="button"
                onClick={() => {
                  onSelectLibraryFilter({ type: 'platform', platform: meta.id });
                  onCloseMobile();
                }}
                className={navBtnClass(active)}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Gamepad2 className="h-3.5 w-3.5 shrink-0 opacity-80" />
                  <span className="truncate">{meta.label}</span>
                </span>
                <span className="font-mono text-xs tabular-nums text-[#8B93A4]">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Multi-select drive filters */}
        {driveSummary.length > 0 && (
          <div className="mt-6 space-y-0.5">
            <div className="flex items-center justify-between px-3 pb-1.5">
              <span className="text-xs font-medium text-[#7C8596]">Drive PC</span>
              {selectedDrives.length > 0 && (
                <button
                  type="button"
                  onClick={onClearDriveFilter}
                  className="text-xs text-[#69B1F6] hover:text-white whitespace-nowrap shrink-0"
                >
                  Reset
                </button>
              )}
            </div>
            {driveSummary.map((item) => {
              const active = selectedDrives.includes(item.drive);
              return (
                <button
                  key={item.drive}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleDriveFilter(item.drive)}
                  className={navBtnClass(active)}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <span
                      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border transition-colors ${
                        active
                          ? 'border-[#0078D4] bg-[#0078D4] text-white'
                          : 'border-[#414A5C] bg-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      {active && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </span>
                    <span className="truncate font-mono text-xs">Drive {item.drive}\</span>
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[#8B93A4]">{item.count}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Custom collections */}
        <div className="mt-6 space-y-0.5">
          <div className="flex items-center justify-between px-3 pb-1.5">
            <span className="text-xs font-medium text-[#7C8596]">Koleksi</span>
            <button
              type="button"
              onClick={() => {
                onSelectSection(AppSection.COLLECTIONS);
                onCloseMobile();
              }}
              className="text-xs text-[#69B1F6] hover:text-white whitespace-nowrap shrink-0"
            >
              Atur
            </button>
          </div>
          {collections.map((col) => {
            const active = isFilterActive({ type: 'collection', collectionId: col.id });
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  onSelectLibraryFilter({ type: 'collection', collectionId: col.id });
                  onCloseMobile();
                }}
                className={navBtnClass(active)}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <FolderKanban className="h-3.5 w-3.5 shrink-0 opacity-80" />
                  <span className="truncate">{col.name}</span>
                </span>
                <span className="font-mono text-xs tabular-nums text-[#8B93A4]">
                  {collectionCounts[col.id] || 0}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom utilities */}
      <div className="shrink-0 space-y-0.5 border-t border-[#232833] px-3 py-3">
        <PWAInstallButton variant="sidebar" label="Pasang di Windows 10" />
        <button
          type="button"
          onClick={() => {
            onSelectSection(AppSection.SCAN_IMPORT);
            onCloseMobile();
          }}
          className={navBtnClass(activeSection === AppSection.SCAN_IMPORT)}
        >
          <span className="flex items-center gap-2.5 truncate">
            <ScanSearch className="h-4 w-4 shrink-0" />
            <span className="truncate">Pindai &amp; Impor</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectSection(AppSection.WINDOWS_EXPORT);
            onCloseMobile();
          }}
          className={navBtnClass(activeSection === AppSection.WINDOWS_EXPORT)}
        >
          <span className="flex items-center gap-2.5 truncate">
            <Download className="h-4 w-4 shrink-0" />
            <span className="truncate">Aplikasi Windows 10</span>
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-[252px] shrink-0 border-r border-[#232833] lg:block">
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-label="Tutup latar menu"
          />
          <aside className="relative z-10 h-full w-[264px] max-w-[82vw] border-r border-[#232833] shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
