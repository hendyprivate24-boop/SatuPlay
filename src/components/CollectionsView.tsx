import { FormEvent, useState } from 'react';
import { ArrowRight, FolderKanban, Plus, Trash2 } from 'lucide-react';
import { GameCollection } from '../types/game';

interface CollectionsViewProps {
  collections: GameCollection[];
  collectionCounts: Record<string, number>;
  onCreateCollection: (name: string, description: string) => void;
  onDeleteCollection: (id: string) => void;
  onOpenCollection: (id: string) => void;
}

export function CollectionsView({
  collections,
  collectionCounts,
  onCreateCollection,
  onDeleteCollection,
  onOpenCollection,
}: CollectionsViewProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama koleksi wajib diisi.');
      return;
    }
    setError(null);
    onCreateCollection(name.trim(), description.trim());
    setName('');
    setDescription('');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      <div className="border-b border-[#232833] pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Kelola Koleksi Game</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#9BA3B4]">
          Kelompokkan game lintas Steam, Epic Games, Xbox, dan lainnya ke satu folder khusus agar cepat ditemukan.
        </p>
      </div>

      {/* Create form */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 items-end gap-4 rounded-lg border border-[#262C38] bg-[#14171D] p-5 md:grid-cols-12"
      >
        <div className="md:col-span-4">
          <label htmlFor="new-collection-name" className="mb-1.5 block text-xs font-medium text-[#C2C9D6]">
            Nama Koleksi
          </label>
          <input
            id="new-collection-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Game Co-op"
            className="w-full rounded-md border border-[#2D3340] bg-[#0F1115] px-3 py-2 text-sm text-white placeholder-[#687182] focus:border-[#0078D4] focus:outline-none"
          />
        </div>
        <div className="md:col-span-6">
          <label htmlFor="new-collection-desc" className="mb-1.5 block text-xs font-medium text-[#C2C9D6]">
            Deskripsi Singkat (Opsional)
          </label>
          <input
            id="new-collection-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Keterangan genre atau momen bermain"
            className="w-full rounded-md border border-[#2D3340] bg-[#0F1115] px-3 py-2 text-sm text-white placeholder-[#687182] focus:border-[#0078D4] focus:outline-none"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-md bg-[#0078D4] px-4 py-2 text-sm font-medium text-white hover:bg-[#1A88DF] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Buat
          </button>
        </div>
        {error && <p className="text-xs text-red-400 md:col-span-12">{error}</p>}
      </form>

      {/* Collection list */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {collections.map((col) => {
          const count = collectionCounts[col.id] || 0;
          return (
            <div
              key={col.id}
              className="flex flex-col justify-between rounded-lg border border-[#262C38] bg-[#14171D] p-5 transition-colors hover:border-[#353E50]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <FolderKanban className="h-5 w-5 text-[#69B1F6]" />
                  <button
                    type="button"
                    onClick={() => onDeleteCollection(col.id)}
                    className="rounded p-1 text-[#7D8698] hover:bg-[#232833] hover:text-red-400"
                    aria-label={`Hapus koleksi ${col.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <h2 className="mt-3 text-base font-semibold text-white">{col.name}</h2>
                <p className="mt-1 text-sm text-[#8F98AA]">
                  {col.description || 'Belum ada deskripsi koleksi.'}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#232833] pt-3.5">
                <span className="font-mono text-xs tabular-nums text-[#9BA3B4]">{count} game</span>
                <button
                  type="button"
                  onClick={() => onOpenCollection(col.id)}
                  className="flex items-center gap-1 text-xs font-medium text-[#69B1F6] hover:text-white whitespace-nowrap"
                >
                  Lihat Game
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
