import { useState } from 'react';
import { MonitorDown } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'sidebar' | 'compact';
  label?: string;
}

export function PWAInstallButton({
  variant = 'primary',
  label = 'Pasang di Windows 10',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    const className =
      variant === 'sidebar'
        ? 'flex w-full items-center gap-2.5 rounded-md bg-[#0078D4]/18 px-3 py-2 text-sm font-medium text-[#7DC0FA] transition-colors hover:bg-[#0078D4] hover:text-white'
        : variant === 'compact'
          ? 'flex items-center gap-1.5 rounded-md border border-[#0078D4]/60 bg-[#0078D4]/15 px-3 py-2 text-xs font-medium text-[#7DC0FA] transition-colors hover:bg-[#0078D4] hover:text-white whitespace-nowrap shrink-0'
          : 'flex w-full items-center justify-center gap-2 rounded-md bg-[#0078D4] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1A88DF] whitespace-nowrap';

    return (
      <button type="button" onClick={() => void install()} className={className}>
        <MonitorDown className="h-4 w-4 shrink-0" />
        <span className="truncate">{label}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center justify-center gap-2 rounded-md border border-[#303848] bg-[#1B2029] px-3.5 py-2 text-xs font-medium text-[#E5E8EE] hover:bg-[#242A36] whitespace-nowrap"
        >
          <MonitorDown className="h-4 w-4 shrink-0" />
          Pasang Aplikasi
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-lg border border-[#2B313E] bg-[#161920] p-6 shadow-2xl">
              <h3 className="text-base font-semibold text-white">Pasang SatuPlay</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9BA3B4]">
                1. Ketuk tombol <strong className="text-white">Share</strong> di Safari.<br />
                2. Pilih <strong className="text-white">Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-md bg-[#0078D4] py-2 text-sm font-medium text-white hover:bg-[#1A88DF]"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
