import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Clock,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Heart,
  ImagePlus,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import {
  GameCollection,
  GameEntry,
  GameStatus,
  PLATFORM_MAP,
  STATUS_LABELS,
} from '../types/game';
import { formatLastPlayed, formatPlaytime, formatSizeGB } from '../utils/library';
import { readImageFileAsDataUrl } from '../utils/imageHelper';
import { GameArtwork } from './GameArtwork';

interface GameDetailDrawerProps {
  game: GameEntry | null;
  collections: GameCollection[];
  onClose: () => void;
  onLaunch: (game: GameEntry) => void;
  onEdit: (game: GameEntry) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onToggleHidden: (id: string) => void;
  onUpdateCover: (id: string, coverUrl: string) => void;
  onUpdateStatus: (id: string, status: GameStatus) => void;
  onAddPlaytime: (id: string, minutes: number) => void;
  onUpdateNotes: (id: string, notes: string) => void;
  onToggleCollection: (gameId: string, collectionId: string) => void;
}

export function GameDetailDrawer({
  game,
  collections,
  onClose,
  onLaunch,
  onEdit,
  onDelete,
  onToggleFavorite,
  onToggleHidden,
  onUpdateCover,
  onUpdateStatus,
  onAddPlaytime,
  onUpdateNotes,
  onToggleCollection,
}: GameDetailDrawerProps) {
  const [notesDraft, setNotesDraft] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !game || !file.type.startsWith('image/')) {
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      onUpdateCover(game.id, dataUrl);
    } catch {
      // ignore failed read
    }
    e.target.value = '';
  };

  useEffect(() => {
    if (game) {
      setNotesDraft(game.notes);
      setConfirmDelete(false);
    }
  }, [game?.id]);

  if (!game) return null;

  const meta = PLATFORM_MAP[game.platform];

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      setCopiedKey(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        onClick={onClose}
        className="fixed inset-0 bg-black/65"
        aria-label="Tutup panel detail game"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-game-title"
        className="relative z-10 flex h-full w-full max-w-[540px] flex-col border-l border-[#262C38] bg-[#14171D] shadow-2xl"
      >
        {/* Hero Header */}
        <div className="relative h-56 shrink-0 overflow-hidden bg-[#0F1115]">
          <GameArtwork game={game} variant="hero" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#14171D] via-[#14171D]/60 to-black/20" />

          <input
            ref={coverInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleCoverUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => coverInputRef.current?.click()}
            className="absolute left-4 top-4 flex h-9 items-center gap-1.5 rounded-md bg-black/55 px-3 text-xs font-medium text-white backdrop-blur-sm hover:bg-black/80"
            aria-label={`Ganti gambar ${game.title}`}
          >
            <ImagePlus className="h-3.5 w-3.5" />
            Ganti Gambar
          </button>

          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-md bg-black/55 text-white hover:bg-black/80"
            aria-label="Tutup detail"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="absolute inset-x-0 bottom-0 px-6 pb-4">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#C7D0DF]">
              <span>{meta.label}</span>
              <span aria-hidden="true">·</span>
              <span>{game.genre}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{game.releaseYear}</span>
            </div>
            <h2
              id="detail-game-title"
              className="mt-1 text-2xl font-semibold tracking-tight text-white"
            >
              {game.title}
            </h2>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* Primary action row */}
          <div className="flex flex-wrap items-center gap-2.5 border-b border-[#232833] pb-5">
            <button
              type="button"
              onClick={() => onLaunch(game)}
              className="flex flex-1 items-center justify-center gap-2 rounded-md bg-[#0078D4] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1A88DF] whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              Mainkan
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(game.id)}
              className={`flex h-10 items-center gap-1.5 rounded-md border px-3.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                game.favorite
                  ? 'border-[#0078D4]/60 bg-[#0078D4]/15 text-[#7DC0FA]'
                  : 'border-[#2D3340] text-[#CBD2DF] hover:bg-[#1E232D]'
              }`}
              aria-label={game.favorite ? `Hapus ${game.title} dari favorit` : `Tambahkan ${game.title} ke favorit`}
            >
              <Heart className={`h-4 w-4 ${game.favorite ? 'fill-current' : ''}`} />
              {game.favorite ? 'Favorit' : 'Sukai'}
            </button>

            <button
              type="button"
              onClick={() => onToggleHidden(game.id)}
              className={`flex h-10 w-10 items-center justify-center rounded-md border transition-colors shrink-0 ${
                game.hidden
                  ? 'border-[#0078D4]/60 bg-[#0078D4]/15 text-[#7DC0FA]'
                  : 'border-[#2D3340] text-[#CBD2DF] hover:bg-[#1E232D] hover:text-white'
              }`}
              title={game.hidden ? 'Tampilkan kembali di Home' : 'Sembunyikan dari Home'}
              aria-label={game.hidden ? `Tampilkan ${game.title} di Home` : `Sembunyikan ${game.title} dari Home`}
            >
              {game.hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => onEdit(game)}
              className="flex h-10 w-10 items-center justify-center rounded-md border border-[#2D3340] text-[#CBD2DF] hover:bg-[#1E232D] hover:text-white shrink-0"
              aria-label={`Edit ${game.title}`}
            >
              <Edit3 className="h-4 w-4" />
            </button>
          </div>

          {/* Core stats row */}
          <div className="grid grid-cols-3 gap-4 border-b border-[#232833] py-5">
            <div>
              <div className="text-xs text-[#8891A2]">Waktu Main</div>
              <div className="mt-1 font-mono text-base font-medium tabular-nums text-white">
                {formatPlaytime(game.playtimeMinutes)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#8891A2]">Terakhir Main</div>
              <div className="mt-1 text-sm font-medium text-white">
                {formatLastPlayed(game.lastPlayedIso)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#8891A2]">Ukuran Disk</div>
              <div className="mt-1 font-mono text-base font-medium tabular-nums text-white">
                {formatSizeGB(game.sizeGB)}
              </div>
            </div>
          </div>

          {/* Status & Playtime Logger */}
          <div className="grid grid-cols-1 gap-4 border-b border-[#232833] py-5 sm:grid-cols-2">
            <div>
              <label htmlFor="detail-status-select" className="mb-1.5 block text-xs text-[#8891A2]">
                Status Permainan
              </label>
              <div className="relative">
                <select
                  id="detail-status-select"
                  value={game.status}
                  onChange={(e) => onUpdateStatus(game.id, e.target.value as GameStatus)}
                  className="w-full appearance-none rounded-md border border-[#2D3340] bg-[#0F1115] py-2 pl-3 pr-9 text-sm text-white focus:border-[#0078D4] focus:outline-none"
                >
                  {Object.values(GameStatus).map((st) => (
                    <option key={st} value={st}>
                      {STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E97A8]"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs text-[#8891A2]">Catat Sesi Bermain</div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onAddPlaytime(game.id, 30)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[#2D3340] bg-[#191D26] px-2.5 py-2 text-xs font-medium text-[#D5DAE3] hover:bg-[#232833] whitespace-nowrap"
                >
                  <Clock className="h-3.5 w-3.5" />
                  +30 mnt
                </button>
                <button
                  type="button"
                  onClick={() => onAddPlaytime(game.id, 60)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[#2D3340] bg-[#191D26] px-2.5 py-2 text-xs font-medium text-[#D5DAE3] hover:bg-[#232833] whitespace-nowrap"
                >
                  <Clock className="h-3.5 w-3.5" />
                  +1 jam
                </button>
              </div>
            </div>
          </div>

          {/* Launch paths */}
          <div className="space-y-3 border-b border-[#232833] py-5">
            <div className="text-xs font-medium text-[#8891A2]">Lokasi &amp; Protokol Peluncuran</div>
            {game.launchUri && (
              <div>
                <div className="mb-1 text-xs text-[#6F7888]">URI Protokol</div>
                <div className="flex items-center gap-2 rounded-md border border-[#262C38] bg-[#0F1115] px-3 py-2">
                  <code className="flex-1 truncate font-mono text-xs text-[#D5DAE3]">
                    {game.launchUri}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy('uri', game.launchUri)}
                    className="flex shrink-0 items-center gap-1 text-xs text-[#69B1F6] hover:text-white whitespace-nowrap"
                    aria-label="Salin URI peluncuran"
                  >
                    {copiedKey === 'uri' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === 'uri' ? 'Disalin' : 'Salin'}
                  </button>
                </div>
              </div>
            )}

            {game.executablePath && (
              <div>
                <div className="mb-1 text-xs text-[#6F7888]">Path Executable (.exe)</div>
                <div className="flex items-center gap-2 rounded-md border border-[#262C38] bg-[#0F1115] px-3 py-2">
                  <code className="flex-1 truncate font-mono text-xs text-[#D5DAE3]">
                    {game.executablePath}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy('exe', game.executablePath)}
                    className="flex shrink-0 items-center gap-1 text-xs text-[#69B1F6] hover:text-white whitespace-nowrap"
                    aria-label="Salin path file executable"
                  >
                    {copiedKey === 'exe' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === 'exe' ? 'Disalin' : 'Salin'}
                  </button>
                </div>
              </div>
            )}

            {game.launchArgs && (
              <div className="text-xs text-[#9CA3B4]">
                Argumen: <code className="font-mono text-[#E5E8EE]">{game.launchArgs}</code>
              </div>
            )}
          </div>

          {/* Collections */}
          {collections.length > 0 && (
            <div className="border-b border-[#232833] py-5">
              <div className="mb-2.5 text-xs font-medium text-[#8891A2]">Koleksi</div>
              <div className="flex flex-wrap gap-x-5 gap-y-2.5">
                {collections.map((col) => (
                  <label
                    key={col.id}
                    className="flex cursor-pointer items-center gap-2 text-sm text-[#CFD5E1]"
                  >
                    <input
                      type="checkbox"
                      checked={game.collectionIds.includes(col.id)}
                      onChange={() => onToggleCollection(game.id, col.id)}
                      className="h-4 w-4 rounded border-[#3A4252] accent-[#0078D4]"
                    />
                    <span>{col.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="py-5">
            <label htmlFor="detail-notes" className="mb-2 block text-xs font-medium text-[#8891A2]">
              Catatan Pribadi
            </label>
            <textarea
              id="detail-notes"
              rows={3}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              onBlur={() => {
                if (notesDraft !== game.notes) {
                  onUpdateNotes(game.id, notesDraft);
                }
              }}
              placeholder="Catat pengaturan grafis, progres misi, atau info server..."
              className="w-full rounded-md border border-[#2D3340] bg-[#0F1115] px-3 py-2 text-sm text-[#E5E8EE] placeholder-[#687182] focus:border-[#0078D4] focus:outline-none"
            />
            {notesDraft !== game.notes && (
              <button
                type="button"
                onClick={() => onUpdateNotes(game.id, notesDraft)}
                className="mt-2 rounded-md bg-[#232833] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2F3645]"
              >
                Simpan Catatan
              </button>
            )}
          </div>
        </div>

        {/* Footer delete zone */}
        <div className="shrink-0 border-t border-[#232833] px-6 py-4">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex items-center gap-2 text-xs font-medium text-[#9CA3B4] hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus dari daftar SatuPlay
            </button>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-red-300">Hapus game ini dari SatuPlay? (File PC aman)</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded px-2.5 py-1 text-xs text-[#C2C9D6] hover:bg-[#232833]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(game.id);
                    onClose();
                  }}
                  className="rounded bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-500"
                >
                  Ya, Hapus
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
