import { GameCollection, GameEntry } from '../types/game';

export const SEED_COLLECTIONS: GameCollection[] = [
  {
    id: 'col-mabar',
    name: 'Mabar Akhir Pekan',
    description: 'Game kompetitif dan co-op untuk main bareng teman.',
  },
  {
    id: 'col-cerita',
    name: 'Game Cerita',
    description: 'Judul single-player dengan alur cerita mendalam.',
  },
  {
    id: 'col-santai',
    name: 'Sesi Singkat',
    description: 'Cocok dimainkan 30–45 menit sepulang kerja atau kuliah.',
  },
];

// Mulai dengan daftar game kosong — pengguna menambahkan game asli milik mereka dari PC.
export const SEED_GAMES: GameEntry[] = [];
