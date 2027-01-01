import { useEffect, useState } from 'react';
import { GameEntry, PLATFORM_MAP } from '../types/game';

interface GameArtworkProps {
  game: GameEntry;
  variant: 'cover' | 'hero' | 'thumb';
  className?: string;
}

export function GameArtwork({ game, variant, className = '' }: GameArtworkProps) {
  const [failed, setFailed] = useState(false);
  const src = variant === 'hero' ? game.heroUrl || game.coverUrl : game.coverUrl || game.heroUrl;

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const meta = PLATFORM_MAP[game.platform];
  const baseHue = game.accentHue || '#2B4C7E';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={`Sampul game ${game.title}`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  // Editorial SVG/CSS typographic artwork fallback for slots beyond raster art or failed images
  const initials = game.title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  if (variant === 'thumb') {
    return (
      <div
        className={`flex h-full w-full items-center justify-center text-xs font-semibold tracking-wider text-white/90 ${className}`}
        style={{
          background: `linear-gradient(145deg, ${baseHue}, #131720 90%)`,
        }}
        aria-hidden="true"
      >
        {initials || 'PC'}
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden p-5 ${className}`}
      style={{
        background: `radial-gradient(circle at 82% 18%, ${baseHue}88 0%, #151922 52%, #0E1117 100%)`,
      }}
      aria-label={`Artwork tipografi untuk ${game.title}`}
    >
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        viewBox="0 0 300 400"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <circle cx="240" cy="70" r="110" fill="none" stroke="white" strokeWidth="1" />
        <circle cx="240" cy="70" r="165" fill="none" stroke="white" strokeWidth="0.6" />
        <line x1="0" y1="310" x2="300" y2="210" stroke="white" strokeWidth="0.7" />
        <line x1="0" y1="350" x2="300" y2="250" stroke="white" strokeWidth="0.5" />
      </svg>

      <div className="relative z-10 text-xs font-medium tracking-wide text-white/75">
        {meta.shortLabel}
      </div>

      <div className="relative z-10">
        <div
          className={`font-semibold tracking-tight text-white [text-wrap:balance] ${
            variant === 'hero' ? 'text-4xl' : 'text-xl leading-snug'
          }`}
        >
          {game.title}
        </div>
        <div className="mt-1 line-clamp-2 text-xs text-white/70">{game.genre}</div>
      </div>
    </div>
  );
}
