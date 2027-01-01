import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { FolderOpen, ImagePlus, Trash2, X } from 'lucide-react';
import {
  GameCollection,
  GameEntry,
  GameFormInput,
  GameStatus,
  PLATFORM_LIST,
  PLATFORM_MAP,
  PlatformId,
  STATUS_LABELS,
} from '../types/game';
import { validateGameForm } from '../utils/library';
import { buildWindowsPath, cleanGameTitleFromFolder } from '../utils/driveScanner';
import { readImageFileAsDataUrl } from '../utils/imageHelper';

interface GameFormModalProps {
  open: boolean;
  editingGame: GameEntry | null;
  collections: GameCollection[];
  onClose: () => void;
  onSave: (entry: GameEntry, isEdit: boolean) => void;
}

const EMPTY_INPUT: GameFormInput = {
  title: '',
  platform: PlatformId.STEAM,
  genre: '',
  developer: '',
  releaseYear: String(new Date().getFullYear()),
  status: GameStatus.BACKLOG,
  installed: true,
  hidden: false,
  sizeGB: '',
  playtimeHours: '0',
  launchUri: '',
  executablePath: '',
  launchArgs: '',
  installDir: '',
  coverUrl: '',
  notes: '',
  collectionIds: [],
};

export function GameFormModal({
  open,
  editingGame,
  collections,
  onClose,
  onSave,
}: GameFormModalProps) {
  const [form, setForm] = useState<GameFormInput>(EMPTY_INPUT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [imageError, setImageError] = useState<string | null>(null);
  const exePickerRef = useRef<HTMLInputElement | null>(null);
  const imagePickerRef = useRef<HTMLInputElement | null>(null);

  const handlePickImageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setImageError('Pilih file gambar (JPG, PNG, WebP, atau GIF).');
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      setImageError(null);
      setForm((prev) => ({ ...prev, coverUrl: dataUrl }));
    } catch {
      setImageError('Gagal membaca file gambar tersebut.');
    }
    e.target.value = '';
  };

  const handlePickExeFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const guessedTitle = cleanGameTitleFromFolder(file.name);
    const defaultDir =
      form.installDir.trim() || `${PLATFORM_MAP[form.platform].defaultFolder}\\${guessedTitle}`;
    const guessedPath = buildWindowsPath(defaultDir, file.name);
    setForm((prev) => ({
      ...prev,
      title: prev.title.trim() ? prev.title : guessedTitle,
      executablePath: guessedPath,
      launchUri: prev.launchUri.trim() ? prev.launchUri : guessedPath,
      installDir: defaultDir,
      installed: true,
    }));
    e.target.value = '';
  };

  useEffect(() => {
    if (!open) return;
    if (editingGame) {
      setForm({
        title: editingGame.title,
        platform: editingGame.platform,
        genre: editingGame.genre,
        developer: editingGame.developer,
        releaseYear: String(editingGame.releaseYear || new Date().getFullYear()),
        status: editingGame.status,
        installed: editingGame.installed,
        hidden: Boolean(editingGame.hidden),
        sizeGB: editingGame.sizeGB > 0 ? String(editingGame.sizeGB) : '',
        playtimeHours: String(Math.round((editingGame.playtimeMinutes / 60) * 10) / 10),
        launchUri: editingGame.launchUri,
        executablePath: editingGame.executablePath,
        launchArgs: editingGame.launchArgs,
        installDir: editingGame.installDir,
        coverUrl: editingGame.coverUrl || '',
        notes: editingGame.notes,
        collectionIds: [...editingGame.collectionIds],
      });
    } else {
      setForm(EMPTY_INPUT);
    }
    setErrors({});
    setImageError(null);
  }, [open, editingGame]);

  if (!open) return null;

  const platformMeta = PLATFORM_MAP[form.platform];

  const handleToggleCollection = (colId: string) => {
    setForm((prev) => ({
      ...prev,
      collectionIds: prev.collectionIds.includes(colId)
        ? prev.collectionIds.filter((id) => id !== colId)
        : [...prev.collectionIds, colId],
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validation = validateGameForm(form);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    const hours = form.playtimeHours.trim() === '' ? 0 : Math.max(0, Number(form.playtimeHours));
    const size = form.sizeGB.trim() === '' ? 0 : Math.max(0, Math.round(Number(form.sizeGB) * 10) / 10);
    const year = form.releaseYear.trim() === '' ? new Date().getFullYear() : Number(form.releaseYear);

    const entry: GameEntry = editingGame
      ? {
          ...editingGame,
          title: form.title.trim(),
          platform: form.platform,
          genre: form.genre.trim() || 'PC Game',
          developer: form.developer.trim() || platformMeta.label,
          releaseYear: year,
          status: form.status,
          installed: form.installed,
          hidden: form.hidden,
          sizeGB: size,
          playtimeMinutes: Math.round(hours * 60),
          launchUri: form.launchUri.trim(),
          executablePath: form.executablePath.trim(),
          launchArgs: form.launchArgs.trim(),
          installDir: form.installDir.trim(),
          coverUrl: form.coverUrl.trim() || undefined,
          heroUrl: form.coverUrl.trim() ? form.coverUrl.trim() : editingGame.heroUrl,
          notes: form.notes.trim(),
          collectionIds: form.collectionIds,
        }
      : {
          id: `custom-${Date.now()}`,
          title: form.title.trim(),
          platform: form.platform,
          genre: form.genre.trim() || 'PC Game',
          developer: form.developer.trim() || platformMeta.label,
          releaseYear: year,
          status: form.status,
          favorite: false,
          hidden: form.hidden,
          installed: form.installed,
          playtimeMinutes: Math.round(hours * 60),
          sizeGB: size,
          lastPlayedIso: null,
          launchUri: form.launchUri.trim(),
          executablePath: form.executablePath.trim(),
          launchArgs: form.launchArgs.trim(),
          installDir: form.installDir.trim(),
          coverUrl: form.coverUrl.trim() || undefined,
          accentHue: '#0078D4',
          notes: form.notes.trim(),
          collectionIds: form.collectionIds,
        };

    onSave(entry, Boolean(editingGame));
    onClose();
  };

  const inputClass =
    'w-full rounded-md border border-[#2D3340] bg-[#0F1115] px-3 py-2 text-sm text-white placeholder-[#687182] focus:border-[#0078D4] focus:outline-none';

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-form-title"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-lg border border-[#2B313E] bg-[#161920] shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[#232833] px-6 py-4">
          <h2 id="game-form-title" className="text-lg font-semibold text-white">
            {editingGame ? 'Edit Data Game' : 'Tambah Game Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#9CA3B4] hover:bg-[#232833] hover:text-white"
            aria-label="Tutup form game"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden" noValidate>
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="game-title" className="mb-1.5 block text-xs font-medium text-[#C2C9D6]">
                  Judul Game *
                </label>
                <input
                  id="game-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Contoh: Elden Ring"
                  className={inputClass}
                />
                {errors.title && <p className="mt-1 text-xs text-red-400">{errors.title}</p>}
              </div>

              {/* Cover Image input */}
              <div className="sm:col-span-2 rounded-md border border-[#282E3A] bg-[#12151B] p-3.5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="h-24 w-20 shrink-0 overflow-hidden rounded border border-[#2D3340] bg-[#0F1115] flex items-center justify-center">
                    {form.coverUrl.trim() ? (
                      <img
                        src={form.coverUrl.trim()}
                        alt="Pratinjau gambar game"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImagePlus className="h-5 w-5 text-[#5D6678]" aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="game-cover-url" className="text-xs font-medium text-[#C2C9D6]">
                        Gambar Cover Game
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          ref={imagePickerRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={handlePickImageFile}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => imagePickerRef.current?.click()}
                          className="flex items-center gap-1.5 rounded border border-[#303848] bg-[#1B2029] px-2.5 py-1 text-xs font-medium text-[#E5E8EE] hover:bg-[#252C38] whitespace-nowrap"
                        >
                          <ImagePlus className="h-3.5 w-3.5" />
                          Pilih Gambar dari PC
                        </button>
                        {form.coverUrl && (
                          <button
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, coverUrl: '' }))}
                            className="flex items-center gap-1 rounded px-2 py-1 text-xs text-[#9CA3B4] hover:bg-[#232833] hover:text-red-300"
                            aria-label="Hapus gambar cover"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      id="game-cover-url"
                      type="text"
                      value={form.coverUrl.startsWith('data:') ? '' : form.coverUrl}
                      onChange={(e) => setForm({ ...form, coverUrl: e.target.value })}
                      placeholder={
                        form.coverUrl.startsWith('data:')
                          ? 'Gambar lokal sudah dimuat (klik Hapus untuk ganti URL)'
                          : 'Atau tempel URL gambar https://...'
                      }
                      className={`${inputClass} text-xs`}
                    />
                    {imageError && <p className="text-xs text-red-400">{imageError}</p>}
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="game-platform" className="mb-1.5 block text-xs font-medium text-[#C2C9D6]">
                  Launcher / Platform
                </label>
                <select
                  id="game-platform"
                  value={form.platform}
                  onChange={(e) => setForm({ ...form, platform: e.target.value as PlatformId })}
                  className={inputClass}
                >
                  {PLATFORM_LIST.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="game-status" className="mb-1.5 block text-xs font-medium text-[#C2C9D6]">
                  Status
                </label>
                <select
                  id="game-status"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as GameStatus })}
                  className={inputClass}
                >
                  {Object.values(GameStatus).map((st) => (
                    <option key={st} value={st}>
                      {STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="game-uri" className="mb-1.5 block text-xs font-medium text-[#C2C9D6]">
                  URI Peluncuran (steam://, epic://, dll.)
                </label>
                <input
                  id="game-uri"
                  type="text"
                  value={form.launchUri}
                  onChange={(e) => setForm({ ...form, launchUri: e.target.value })}
                  placeholder={platformMeta.protocolHint}
                  className={`${inputClass} font-mono text-xs`}
                />
              </div>

              <div className="sm:col-span-2">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="game-exe" className="text-xs font-medium text-[#C2C9D6]">
                    Path File .exe di Windows 10
                  </label>
                  <input
                    ref={exePickerRef}
                    type="file"
                    accept=".exe"
                    onChange={handlePickExeFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => exePickerRef.current?.click()}
                    className="flex items-center gap-1.5 text-xs font-medium text-[#69B1F6] hover:text-white whitespace-nowrap"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    Pilih .exe dari Drive
                  </button>
                </div>
                <input
                  id="game-exe"
                  type="text"
                  value={form.executablePath}
                  onChange={(e) => setForm({ ...form, executablePath: e.target.value })}
                  placeholder={`${platformMeta.defaultFolder}\\NamaGame\\Game.exe`}
                  className={`${inputClass} font-mono text-xs`}
                />
                {errors.launchTarget && (
                  <p className="mt-1 text-xs text-red-400">{errors.launchTarget}</p>
                )}
              </div>

              <div>
                <label htmlFor="game-genre" className="mb-1.5 block text-xs font-medium text-[#C2C9D6]">
                  Genre
                </label>
                <input
                  id="game-genre"
                  type="text"
                  value={form.genre}
                  onChange={(e) => setForm({ ...form, genre: e.target.value })}
                  placeholder="Action RPG, FPS, Racing..."
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="game-developer" className="mb-1.5 block text-xs font-medium text-[#C2C9D6]">
                  Developer / Penerbit
                </label>
                <input
                  id="game-developer"
                  type="text"
                  value={form.developer}
                  onChange={(e) => setForm({ ...form, developer: e.target.value })}
                  placeholder="Nama studio"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="game-size" className="mb-1.5 block text-xs font-medium text-[#C2C9D6]">
                  Ukuran Disk (GB)
                </label>
                <input
                  id="game-size"
                  type="number"
                  step="0.1"
                  min="0"
                  value={form.sizeGB}
                  onChange={(e) => setForm({ ...form, sizeGB: e.target.value })}
                  placeholder="45.5"
                  className={`${inputClass} font-mono tabular-nums`}
                />
                {errors.sizeGB && <p className="mt-1 text-xs text-red-400">{errors.sizeGB}</p>}
              </div>

              <div>
                <label htmlFor="game-playtime" className="mb-1.5 block text-xs font-medium text-[#C2C9D6]">
                  Waktu Main (Jam)
                </label>
                <input
                  id="game-playtime"
                  type="number"
                  step="0.5"
                  min="0"
                  value={form.playtimeHours}
                  onChange={(e) => setForm({ ...form, playtimeHours: e.target.value })}
                  className={`${inputClass} font-mono tabular-nums`}
                />
                {errors.playtimeHours && (
                  <p className="mt-1 text-xs text-red-400">{errors.playtimeHours}</p>
                )}
              </div>

              <div>
                <label htmlFor="game-year" className="mb-1.5 block text-xs font-medium text-[#C2C9D6]">
                  Tahun Rilis
                </label>
                <input
                  id="game-year"
                  type="number"
                  value={form.releaseYear}
                  onChange={(e) => setForm({ ...form, releaseYear: e.target.value })}
                  className={`${inputClass} font-mono tabular-nums`}
                />
                {errors.releaseYear && (
                  <p className="mt-1 text-xs text-red-400">{errors.releaseYear}</p>
                )}
              </div>

              <div className="flex flex-wrap items-end gap-5 pb-2">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#D5DAE3]">
                  <input
                    type="checkbox"
                    checked={form.installed}
                    onChange={(e) => setForm({ ...form, installed: e.target.checked })}
                    className="h-4 w-4 rounded border-[#3A4252] accent-[#0078D4]"
                  />
                  <span>Terinstal di PC ini</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#D5DAE3]">
                  <input
                    type="checkbox"
                    checked={form.hidden}
                    onChange={(e) => setForm({ ...form, hidden: e.target.checked })}
                    className="h-4 w-4 rounded border-[#3A4252] accent-[#0078D4]"
                  />
                  <span>Sembunyikan dari Home</span>
                </label>
              </div>

              {collections.length > 0 && (
                <div className="sm:col-span-2">
                  <div className="mb-1.5 text-xs font-medium text-[#C2C9D6]">Masukkan ke Koleksi</div>
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {collections.map((col) => (
                      <label key={col.id} className="flex cursor-pointer items-center gap-2 text-sm text-[#C9D0DC]">
                        <input
                          type="checkbox"
                          checked={form.collectionIds.includes(col.id)}
                          onChange={() => handleToggleCollection(col.id)}
                          className="h-4 w-4 rounded border-[#3A4252] accent-[#0078D4]"
                        />
                        <span>{col.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="sm:col-span-2">
                <label htmlFor="game-args" className="mb-1.5 block text-xs font-medium text-[#C2C9D6]">
                  Argumen Peluncuran (Opsional)
                </label>
                <input
                  id="game-args"
                  type="text"
                  value={form.launchArgs}
                  onChange={(e) => setForm({ ...form, launchArgs: e.target.value })}
                  placeholder="-novid -dx12"
                  className={`${inputClass} font-mono text-xs`}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="game-notes" className="mb-1.5 block text-xs font-medium text-[#C2C9D6]">
                  Catatan Pribadi
                </label>
                <textarea
                  id="game-notes"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Preset grafis, sensitivitas mouse, progres cerita..."
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[#232833] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#2E3442] px-4 py-2 text-sm font-medium text-[#D5DAE3] hover:bg-[#232833] whitespace-nowrap shrink-0"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#0078D4] px-5 py-2 text-sm font-medium text-white hover:bg-[#1A88DF] whitespace-nowrap shrink-0"
            >
              {editingGame ? 'Simpan Perubahan' : 'Simpan Game'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
