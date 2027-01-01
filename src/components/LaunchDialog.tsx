import { useState } from 'react';
import { Check, Copy, ExternalLink, Terminal, X } from 'lucide-react';
import { GameEntry, PLATFORM_MAP } from '../types/game';
import { getLaunchCommandPreview, isWebLaunchableProtocol } from '../utils/library';

interface LaunchDialogProps {
  game: GameEntry | null;
  onClose: () => void;
}

export function LaunchDialog({ game, onClose }: LaunchDialogProps) {
  const [copied, setCopied] = useState(false);

  if (!game) return null;

  const command = getLaunchCommandPreview(game);
  const canProtocolLaunch = isWebLaunchableProtocol(game.launchUri);
  const meta = PLATFORM_MAP[game.platform];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="launch-dialog-title"
        className="w-full max-w-lg rounded-lg border border-[#2B313E] bg-[#161920] shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-[#232833] px-6 py-4">
          <div>
            <h2 id="launch-dialog-title" className="text-lg font-semibold text-white">
              Menjalankan {game.title}
            </h2>
            <p className="mt-0.5 text-sm text-[#9CA3B4]">
              {meta.label} · Siap dijalankan di Windows 10
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#9CA3B4] hover:bg-[#232833] hover:text-white"
            aria-label="Tutup dialog peluncuran"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <p className="text-sm leading-relaxed text-[#C9D0DC]">
            {canProtocolLaunch
              ? `Klik tombol di bawah untuk memicu protokol ${meta.label} di Windows 10, atau salin perintahnya jika browser meminta izin.`
              : 'Karena aplikasi sedang berjalan di browser, file lokal .exe tidak bisa dieksekusi langsung. Salin path berikut untuk menjalankannya lewat Run (Win + R) atau shortcut desktop Windows 10.'}
          </p>

          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#8B93A4]">
              <Terminal className="h-3.5 w-3.5" />
              <span>Perintah peluncuran</span>
            </div>
            <div className="flex items-center gap-2 rounded-md border border-[#2A303C] bg-[#0F1115] px-3 py-2.5">
              <code className="flex-1 overflow-x-auto font-mono text-xs text-[#E5E8EE] whitespace-nowrap">
                {command || 'Belum ada path/URI yang diatur'}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="flex shrink-0 items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium text-[#69B1F6] hover:bg-[#1E2430] whitespace-nowrap"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Disalin' : 'Salin'}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#232833] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#2E3442] px-4 py-2 text-sm font-medium text-[#D5DAE3] hover:bg-[#232833] whitespace-nowrap shrink-0"
          >
            Tutup
          </button>
          {canProtocolLaunch && (
            <a
              href={game.launchUri}
              onClick={onClose}
              className="flex items-center gap-2 rounded-md bg-[#0078D4] px-4 py-2 text-sm font-medium text-white hover:bg-[#1A88DF] whitespace-nowrap shrink-0"
            >
              <ExternalLink className="h-4 w-4" />
              Buka {meta.shortLabel}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
