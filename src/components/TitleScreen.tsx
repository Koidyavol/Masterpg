import { useEffect } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface TitleScreenProps {
  onStart: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export function TitleScreen({ onStart, muted, onToggleMute }: TitleScreenProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStart]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 bg-gradient-to-b from-[#0b130e]/75 via-[#0b130e]/35 to-[#0b130e]/85">
      {/* Top right audio toggle */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
          className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-[#131d17]/90 border border-[#3a4d3f] text-[#e7e2d3] hover:bg-[#1c2a21] hover:border-[#62836a] transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Center Lockup */}
      <div className="flex flex-col items-center text-center max-w-2xl mx-auto px-4">
        {/* Bespoke 8-bit RPG Crest SVG */}
        <svg
          width="84"
          height="84"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="mb-5 drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
          aria-hidden="true"
        >
          {/* Shield Frame */}
          <path d="M5 3H19V13L12 21L5 13V3Z" fill="#18241d" stroke="#d4a74a" strokeWidth="1.5" />
          <path d="M7 5H17V12.2L12 18.2L7 12.2V5Z" fill="#233b2c" />
          {/* Pixel Rune Sword */}
          <rect x="11" y="6" width="2" height="8" fill="#f3ebd3" />
          <rect x="9" y="12" width="6" height="1.5" fill="#d4a74a" />
          <rect x="11" y="13.5" width="2" height="2.5" fill="#8f5d34" />
          {/* Emerald Gem */}
          <rect x="11" y="7" width="2" height="2" fill="#34d399" />
        </svg>

        <h1 className="font-pixel text-4xl sm:text-5xl md:text-6xl tracking-wider text-[#f6f1e1] drop-shadow-[0_4px_0_#132018] text-balance">
          ELDORIA
        </h1>

        <p className="mt-3 text-base sm:text-lg text-[#d8d2bf] font-medium max-w-md drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
          Dunia terbuka 8-bit dengan pergerakan karakter 4-arah yang mulus dan kamera dinamis.
        </p>

        <button
          type="button"
          onClick={onStart}
          className="mt-8 px-8 py-3.5 rounded-md bg-[#d4a74a] hover:bg-[#e3b85b] active:translate-y-0.5 text-[#141c17] font-pixel text-base sm:text-lg tracking-wide shadow-[0_4px_0_#7d5b18] transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6f1e1]"
        >
          Mulai Jelajah
        </button>
      </div>

      {/* Flat single-line control hint */}
      <div className="flex justify-center">
        <p className="text-xs sm:text-sm text-[#cfc9b6] font-mono-tabular tracking-wide text-center drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          WASD / Panah Jalan · Shift Lari · Space Dash · J Serang · E Interaksi · I Tas · Esc Menu
        </p>
      </div>
    </div>
  );
}
