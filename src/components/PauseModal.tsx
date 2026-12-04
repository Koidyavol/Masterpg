import { ChangeEvent, useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import {
  exportDefaultSpriteSheetPng,
  loadCustomSpriteSheet,
} from '../game/spriteSheet';
import { CameraMode, EngineSettings, SpriteSheetData } from '../game/types';

interface PauseModalProps {
  settings: EngineSettings;
  customSpriteName: string | null;
  onUpdateSettings: (partial: Partial<EngineSettings>) => void;
  onResume: () => void;
  onResetSpawn: () => void;
  onUploadSpriteSheet: (sheet: SpriteSheetData) => void;
  onResetSpriteSheet: () => void;
}

export function PauseModal({
  settings,
  customSpriteName,
  onUpdateSettings,
  onResume,
  onResetSpawn,
  onUploadSpriteSheet,
  onResetSpriteSheet,
}: PauseModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [layoutMode, setLayoutMode] = useState<'4x4' | '4x3_rpgmaker'>('4x4');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const sheet = await loadCustomSpriteSheet(file, layoutMode);
      onUploadSpriteSheet(sheet);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal memuat sprite sheet.');
    } finally {
      e.target.value = '';
    }
  };

  const handleDownloadTemplate = () => {
    const url = exportDefaultSpriteSheetPng();
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eldoria_8bit_character_4x4_template.png';
    a.click();
  };

  const cameraModes: Array<{ value: CameraMode; label: string; desc: string }> = [
    {
      value: 'lookahead',
      label: 'Look-Ahead',
      desc: 'Kamera halus & sedikit mendahului arah langkah',
    },
    {
      value: 'smooth',
      label: 'Smooth Follow',
      desc: 'Mengikuti posisi karakter dengan redaman lembut',
    },
    {
      value: 'locked',
      label: 'Locked Center',
      desc: 'Terkunci rapat di tengah karakter',
    },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#070c09]/80">
      <div className="w-full max-w-lg bg-[#121b16] border-2 border-[#465c4c] rounded-md shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2b3b30]">
          <h2 className="font-pixel text-lg text-[#f4f1e8]">Pengaturan & Karakter</h2>
          <button
            type="button"
            onClick={onResume}
            aria-label="Tutup menu"
            className="w-9 h-9 inline-flex items-center justify-center rounded bg-[#1b2720] hover:bg-[#27382e] text-[#d8d2bf] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Camera Mode */}
          <div>
            <div className="text-xs font-semibold text-[#c5d1c8] mb-2">
              Mode Kamera Open World
            </div>
            <div className="grid grid-cols-3 gap-2">
              {cameraModes.map((m) => {
                const active = settings.cameraMode === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => onUpdateSettings({ cameraMode: m.value })}
                    className={`px-3 py-2 rounded text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#d4a74a] border-[#e6bd66] text-[#141c17] font-semibold'
                        : 'bg-[#1a2620] border-[#314236] text-[#d8d2bf] hover:border-[#5b7562]'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-[#9cb0a1]">
              {cameraModes.find((m) => m.value === settings.cameraMode)?.desc}
            </p>
          </div>

          {/* Zoom & Movement Speed */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between text-xs text-[#c5d1c8] mb-2">
                <span>Zoom Kamera</span>
                <span className="font-mono-tabular text-[#d4a74a]">{settings.zoom.toFixed(1)}x</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[2.5, 3.5, 4.5].map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => onUpdateSettings({ zoom: z })}
                    className={`py-2 rounded text-xs font-mono-tabular border cursor-pointer ${
                      Math.abs(settings.zoom - z) < 0.2
                        ? 'bg-[#2a3f31] border-[#d4a74a] text-[#f4f1e8]'
                        : 'bg-[#1a2620] border-[#314236] text-[#b5c2b8] hover:border-[#5b7562]'
                    }`}
                  >
                    {z}x
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-[#c5d1c8] mb-2">
                <span>Kecepatan Gerak</span>
                <span className="font-mono-tabular text-[#d4a74a]">
                  {settings.moveSpeedScale.toFixed(1)}x
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[0.8, 1.0, 1.3].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => onUpdateSettings({ moveSpeedScale: spd })}
                    className={`py-2 rounded text-xs font-mono-tabular border cursor-pointer ${
                      Math.abs(settings.moveSpeedScale - spd) < 0.05
                        ? 'bg-[#2a3f31] border-[#d4a74a] text-[#f4f1e8]'
                        : 'bg-[#1a2620] border-[#314236] text-[#b5c2b8] hover:border-[#5b7562]'
                    }`}
                  >
                    {spd.toFixed(1)}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Custom 8-Bit Sprite Sheet Uploader */}
          <div className="pt-4 border-t border-[#2b3b30]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-[#c5d1c8]">
                Sprite Sheet Karakter 8-Bit
              </span>
              <span className="text-[11px] font-mono-tabular text-[#8fa394] truncate max-w-[200px]">
                {customSpriteName ?? 'Ronin Ungu (4×4)'}
              </span>
            </div>

            <div className="flex items-center gap-2 mb-2.5">
              <button
                type="button"
                onClick={() => setLayoutMode('4x4')}
                className={`px-2.5 py-1.5 rounded text-xs border cursor-pointer ${
                  layoutMode === '4x4'
                    ? 'bg-[#2a3f31] border-[#d4a74a] text-[#f4f1e8]'
                    : 'bg-[#1a2620] border-[#314236] text-[#9cb0a1]'
                }`}
              >
                4×4 (Bawah/Atas/Kiri/Kanan)
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('4x3_rpgmaker')}
                className={`px-2.5 py-1.5 rounded text-xs border cursor-pointer ${
                  layoutMode === '4x3_rpgmaker'
                    ? 'bg-[#2a3f31] border-[#d4a74a] text-[#f4f1e8]'
                    : 'bg-[#1a2620] border-[#314236] text-[#9cb0a1]'
                }`}
              >
                3×4 (RPG Maker)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#233429] hover:bg-[#2e4436] border border-[#486351] text-xs font-medium text-[#f4f1e8] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#d4a74a]" />
                Upload PNG Sheet
              </button>

              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#1a2620] hover:bg-[#23322a] border border-[#314236] text-xs font-medium text-[#d8d2bf] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh Template 64×64
              </button>

              {customSpriteName && (
                <button
                  type="button"
                  onClick={onResetSpriteSheet}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-[#2d1e1e] hover:bg-[#3d2828] border border-[#613b3b] text-xs text-[#f5c2c2] cursor-pointer"
                >
                  Reset Bawaan
                </button>
              )}
            </div>

            {uploadError && (
              <p className="mt-2 text-xs text-[#fca5a5]">{uploadError}</p>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-t border-[#2b3b30] bg-[#0e1511]">
          <button
            type="button"
            onClick={() => {
              onResetSpawn();
              onResume();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded bg-[#1a2620] hover:bg-[#23322a] border border-[#314236] text-xs font-medium text-[#d8d2bf] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Kembali ke Desa
          </button>

          <button
            type="button"
            onClick={onResume}
            className="px-6 py-2.5 rounded bg-[#d4a74a] hover:bg-[#e3b85b] text-[#141c17] font-pixel text-xs tracking-wide shadow-[0_3px_0_#7d5b18] cursor-pointer"
          >
            Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
}
