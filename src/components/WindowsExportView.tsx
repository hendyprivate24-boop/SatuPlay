import { useState } from 'react';
import { AppWindow, Download, FileJson, MonitorDown, Terminal, Trash2 } from 'lucide-react';
import { GameEntry, LibrarySummary } from '../types/game';
import { formatPlaytime, formatSizeGB } from '../utils/library';
import {
  downloadTextFile,
  generateBatchLauncherScript,
  generatePowerShellScannerScript,
} from '../utils/windowsScripts';
import { PWAInstallButton } from './PWAInstallButton';

interface WindowsExportViewProps {
  games: GameEntry[];
  summary: LibrarySummary;
  onClearAllGames: () => void;
}

export function WindowsExportView({
  games,
  summary,
  onClearAllGames,
}: WindowsExportViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const currentUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  const handleDownloadJson = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        source: 'SatuPlay',
        games,
      },
      null,
      2,
    );
    downloadTextFile('satuplay-library.json', payload, 'application/json;charset=utf-8');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-10 pb-12">
      <div className="border-b border-[#232833] pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Aplikasi Windows 10</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#9BA3B4]">
          Pasang SatuPlay langsung ke Windows 10 sebagai aplikasi desktop mandiri (punya ikon di
          Start Menu, Taskbar, dan bekerja secara offline), atau unduh alat bantu pemindai file{' '}
          <code className="font-mono text-xs text-[#D5DAE3]">.exe</code>.
        </p>
      </div>

      {/* Primary Windows 10 Desktop App Install Box */}
      <section className="rounded-lg border border-[#0078D4]/40 bg-[#141922] p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-base font-semibold text-white">
              <MonitorDown className="h-5 w-5 text-[#69B1F6]" />
              <span>Pasang SatuPlay di PC Windows 10</span>
            </div>
            <p className="max-w-xl text-sm leading-relaxed text-[#A7B0C0]">
              Mendukung instalasi aplikasi desktop lewat Microsoft Edge atau Google Chrome tanpa
              toolbar browser. Data game dan gambar cover tersimpan langsung di PC kamu (tetap bisa
              dibuka saat offline).
            </p>
          </div>
          <div className="shrink-0 sm:min-w-[210px]">
            <PWAInstallButton variant="primary" label="Pasang di Windows 10" />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#232D3F] pt-4 text-xs text-[#9BA3B4] sm:grid-cols-2">
          <div>
            <span className="font-medium text-[#E5E8EE]">Di Microsoft Edge:</span> klik ikon menu{' '}
            <span className="font-mono text-[#D5DAE3]">···</span> → <span className="text-white">Apps</span> →{' '}
            <span className="text-white">Install this site as an app</span>.
          </div>
          <div>
            <span className="font-medium text-[#E5E8EE]">Di Google Chrome:</span> klik ikon instal di
            ujung kanan address bar atau menu <span className="font-mono text-[#D5DAE3]">⋮</span> →{' '}
            <span className="text-white">Save and share</span> → <span className="text-white">Install SatuPlay</span>.
          </div>
        </div>
      </section>

      {/* Download action cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-lg border border-[#262C38] bg-[#14171D] p-5">
          <div>
            <AppWindow className="h-5 w-5 text-[#69B1F6]" />
            <h2 className="mt-3 text-base font-semibold text-white">Peluncur Desktop (.bat)</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#949CAE]">
              Alternatif cepat: membuka SatuPlay sebagai jendela aplikasi mandiri lewat Edge atau Chrome tanpa address bar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => downloadTextFile('Buka-SatuPlay.bat', generateBatchLauncherScript(currentUrl))}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-[#0078D4] px-4 py-2 text-sm font-medium text-white hover:bg-[#1A88DF] whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Unduh Buka-SatuPlay.bat
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-[#262C38] bg-[#14171D] p-5">
          <div>
            <Terminal className="h-5 w-5 text-[#69B1F6]" />
            <h2 className="mt-3 text-base font-semibold text-white">Skrip Pindai .exe (.ps1)</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#949CAE]">
              Memindai file game <code className="font-mono text-xs">.exe</code> di drive PC Windows 10 kamu ke satu file JSON.
            </p>
          </div>
          <button
            type="button"
            onClick={() => downloadTextFile('Pindai-Game-SatuPlay.ps1', generatePowerShellScannerScript())}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-md border border-[#303848] bg-[#1B2029] px-4 py-2 text-sm font-medium text-white hover:bg-[#242A36] whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Unduh Skrip (.ps1)
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-[#262C38] bg-[#14171D] p-5">
          <div>
            <FileJson className="h-5 w-5 text-[#69B1F6]" />
            <h2 className="mt-3 text-base font-semibold text-white">Cadangan Library (.json)</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#949CAE]">
              Simpan seluruh daftar {games.length} game, gambar cover, catatan pribadi, waktu main, dan koleksi ke file lokal.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-md border border-[#303848] bg-[#1B2029] px-4 py-2 text-sm font-medium text-white hover:bg-[#242A36] whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Ekspor JSON
          </button>
        </div>
      </div>

      {/* Platform breakdown table (only show if user has games) */}
      {summary.platformRows.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-white">Ringkasan Penyimpanan per Launcher</h2>
          <div className="overflow-hidden rounded-lg border border-[#262C38] bg-[#14171D]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#232833] text-xs text-[#8891A2]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Launcher</th>
                    <th className="px-5 py-3 text-right font-medium">Jumlah Game</th>
                    <th className="px-5 py-3 text-right font-medium">Terinstal</th>
                    <th className="px-5 py-3 text-right font-medium">Total Waktu Main</th>
                    <th className="px-5 py-3 text-right font-medium">Ukuran Disk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F242E]">
                  {summary.platformRows.map((row) => (
                    <tr key={row.platform} className="hover:bg-[#191D26]">
                      <td className="px-5 py-3 font-medium text-white">{row.label}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#D5DAE3]">
                        {row.count}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#9BA3B4]">
                        {row.installedCount}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#D5DAE3]">
                        {formatPlaytime(row.totalMinutes)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-[#D5DAE3]">
                        {formatSizeGB(row.totalSizeGB)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#181C24] font-medium text-white">
                    <td className="px-5 py-3">Total Game Aktif</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">{summary.totalGames}</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">{summary.installedGames}</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatPlaytime(summary.totalMinutes)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatSizeGB(summary.totalSizeGB)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Setup guide */}
      <section className="space-y-4 border-t border-[#232833] pt-8">
        <h2 className="text-base font-semibold text-white">Cara Pakai di Windows 10</h2>
        <ol className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <li>
            <div className="font-mono text-xs text-[#69B1F6]">01. Pasang ke Desktop</div>
            <p className="mt-1.5 text-sm leading-relaxed text-[#9CA3B4]">
              Klik <span className="text-white">Pasang di Windows 10</span> (atau gunakan{' '}
              <code className="font-mono text-xs text-[#E5E8EE]">Buka-SatuPlay.bat</code>) lalu pin ikon SatuPlay ke Taskbar.
            </p>
          </li>
          <li>
            <div className="font-mono text-xs text-[#69B1F6]">02. Masukkan Game .exe</div>
            <p className="mt-1.5 text-sm leading-relaxed text-[#9CA3B4]">
              Buka menu <span className="text-white">Pindai &amp; Impor</span> untuk memilih beberapa drive sekaligus,
              lalu unggah file <code className="font-mono text-xs text-[#E5E8EE]">.exe</code> game atau hasil skrip PowerShell.
            </p>
          </li>
          <li>
            <div className="font-mono text-xs text-[#69B1F6]">03. Tambah Gambar &amp; Atur</div>
            <p className="mt-1.5 text-sm leading-relaxed text-[#9CA3B4]">
              Unggah gambar cover dari PC untuk setiap game, kelompokkan ke koleksi, dan sembunyikan game yang tidak ingin tampil di Home.
            </p>
          </li>
        </ol>
      </section>

      {/* Clear data */}
      {games.length > 0 && (
        <section className="border-t border-[#232833] pt-6">
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="flex items-center gap-2 text-xs font-medium text-[#9CA3B4] hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Kosongkan semua data game lokal
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="text-[#CBD2DF]">
                Hapus semua {games.length} game dari SatuPlay? (File game di PC tetap aman)
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearAllGames();
                  setConfirmClear(false);
                }}
                className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-500"
              >
                Ya, Kosongkan
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-md border border-[#2D3340] px-3 py-1.5 text-xs text-[#CBD2DF] hover:bg-[#1E232D]"
              >
                Batal
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
