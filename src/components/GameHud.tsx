import { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Coins,
  Compass,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Users,
} from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onOpenPause: () => void;
  onOpenInventory: () => void;
  onOpenRecruit: () => void;
  onBindMinimap: (canvas: HTMLCanvasElement | null) => void;
  onAdvanceDialogue: () => void;
  onSelectDialogueChoice: (choiceId: string) => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchDash: () => void;
  onTouchAttack: () => void;
  onTouchInteract: () => void;
}

export function GameHud({
  hud,
  muted,
  onToggleMute,
  onOpenPause,
  onOpenInventory,
  onOpenRecruit,
  onBindMinimap,
  onAdvanceDialogue,
  onSelectDialogueChoice,
  onTouchMove,
  onTouchDash,
  onTouchAttack,
  onTouchInteract,
}: GameHudProps) {
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const [showTouchPad, setShowTouchPad] = useState(false);

  useEffect(() => {
    onBindMinimap(minimapRef.current);
    return () => onBindMinimap(null);
  }, [onBindMinimap]);

  useEffect(() => {
    const isTouch =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    if (isTouch) setShowTouchPad(true);
  }, []);

  const cameraLabel =
    hud.cameraMode === 'lookahead'
      ? 'Look-Ahead'
      : hud.cameraMode === 'smooth'
      ? 'Smooth'
      : 'Locked';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Top Perimeter Bar */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Location, Coordinates, Stamina */}
        <div className="bg-[#111915]/92 border border-[#3a4d3f] rounded-md px-3.5 py-2.5 shadow-lg max-w-[260px]">
          <div className="flex items-center gap-2 text-[#f4f1e8]">
            <Compass className="w-4 h-4 text-[#d4a74a] shrink-0" />
            <span className="font-pixel text-sm tracking-wide truncate">{hud.regionName}</span>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#b5c2b8] font-mono-tabular">
            <span>
              X:{hud.tileX} Y:{hud.tileY}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#7dd3fc]">
              <Sparkles className="w-3 h-3" />
              {hud.activatedRunes}/{hud.totalRunes}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#f87171]">
              <Swords className="w-3 h-3" />
              {hud.npcStatus.slimesDefeated}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#fde047]">
              <Coins className="w-3 h-3" />
              {hud.gold}
            </span>
          </div>

          {/* HP Bar */}
          <div className="mt-2">
            <div className="flex items-center justify-between text-[11px] text-[#e5d5d5] font-mono-tabular mb-0.5">
              <span>HP</span>
              <span>
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
            <div className="w-44 h-2 bg-[#0a0f0c] border border-[#3d2d2d] rounded-xs overflow-hidden">
              <div
                className="h-full bg-[#ef4444] transition-[width] duration-100"
                style={{ width: `${(hud.hp / Math.max(1, hud.maxHp)) * 100}%` }}
              />
            </div>
          </div>

          {/* Stamina Bar */}
          <div className="mt-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#c7d1c9] font-mono-tabular mb-0.5">
              <span>{hud.isSprinting ? 'Lari (Shift)' : 'Stamina'}</span>
              <span>{hud.stamina}</span>
            </div>
            <div className="w-44 h-2 bg-[#0a0f0c] border border-[#2d3c32] rounded-xs overflow-hidden">
              <div
                className={`h-full transition-[width] duration-75 ${
                  hud.isSprinting ? 'bg-[#eab308]' : 'bg-[#34d399]'
                }`}
                style={{ width: `${hud.stamina}%` }}
              />
            </div>
          </div>

          <div className="mt-1.5 text-[11px] text-[#96a69a] font-mono-tabular">
            J Serang · I Tas · E Interaksi · {cameraLabel} {hud.zoom.toFixed(1)}x
          </div>

          <div className="mt-1 text-[11px] text-[#e9d5ff] font-mono-tabular truncate">
            <span className="text-[#e879f9] font-semibold">
              {hud.npcStatus.name} Lv.{hud.npcStatus.weaponLevel}
            </span>
            <span aria-hidden="true"> · </span>
            <span className="text-[#f0abfc]">
              HP {hud.npcStatus.hp}/{hud.npcStatus.maxHp}
            </span>
            <span aria-hidden="true"> · </span>
            <span className="text-[#c4b5fd]">{hud.npcStatus.brainLabel}</span>
          </div>
        </div>

        {/* Top-Right: Minimap & Controls */}
        <div className="flex items-start gap-2.5">
          <div className="pointer-events-auto flex flex-col gap-2">
            <button
              type="button"
              onClick={onOpenInventory}
              title="Buka Inventaris (I)"
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-md bg-[#111915]/92 border border-[#3a4d3f] text-[#f4f1e8] hover:bg-[#1b2721] hover:border-[#62836a] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Backpack className="w-4 h-4 text-[#6ee7b7]" />
              <span className="hidden sm:inline">Tas (I)</span>
            </button>
            <button
              type="button"
              onClick={onOpenRecruit}
              title="Kelola pasukan & rekrut anggota"
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-md bg-[#111915]/92 border border-[#3a4d3f] text-[#f4f1e8] hover:bg-[#1b2721] hover:border-[#62836a] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Users className="w-4 h-4 text-[#6ee7b7]" />
              <span className="hidden sm:inline">Pasukan</span>
            </button>
            <button
              type="button"
              onClick={onOpenPause}
              title="Pengaturan & Sprite Sheet (Esc)"
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-md bg-[#111915]/92 border border-[#3a4d3f] text-[#f4f1e8] hover:bg-[#1b2721] hover:border-[#62836a] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#d4a74a]" />
              <span className="hidden sm:inline">Menu</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
              className="inline-flex items-center justify-center h-10 w-10 sm:w-auto sm:px-3 rounded-md bg-[#111915]/92 border border-[#3a4d3f] text-[#f4f1e8] hover:bg-[#1b2721] hover:border-[#62836a] transition-colors cursor-pointer self-end"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          <div className="bg-[#111915]/92 border-2 border-[#4d6152] rounded-md p-1 shadow-lg">
            <canvas
              ref={minimapRef}
              width={116}
              height={116}
              className="block w-[92px] h-[92px] sm:w-[116px] sm:h-[116px] pixelated rounded-xs"
            />
          </div>
        </div>
      </div>

      {/* Bottom Area: Contextual Prompt / RPG Dialogue / Optional Touch D-Pad */}
      <div className="flex items-end justify-between gap-4">
        {/* Touch D-Pad (shown on touch devices) */}
        {showTouchPad ? (
          <div className="pointer-events-auto grid grid-cols-3 gap-1.5 w-36 h-36 p-1.5 bg-[#111915]/80 border border-[#3a4d3f] rounded-lg">
            <div />
            <button
              type="button"
              onPointerDown={() => onTouchMove(0, -1)}
              onPointerUp={() => onTouchMove(0, 0)}
              onPointerLeave={() => onTouchMove(0, 0)}
              onPointerCancel={() => onTouchMove(0, 0)}
              className="flex items-center justify-center rounded bg-[#223027] active:bg-[#d4a74a] active:text-[#111915] text-[#f4f1e8] font-pixel text-sm"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => onTouchMove(-1, 0)}
              onPointerUp={() => onTouchMove(0, 0)}
              onPointerLeave={() => onTouchMove(0, 0)}
              onPointerCancel={() => onTouchMove(0, 0)}
              className="flex items-center justify-center rounded bg-[#223027] active:bg-[#d4a74a] active:text-[#111915] text-[#f4f1e8] font-pixel text-sm"
            >
              ◀
            </button>
            <div className="rounded bg-[#18221c]" />
            <button
              type="button"
              onPointerDown={() => onTouchMove(1, 0)}
              onPointerUp={() => onTouchMove(0, 0)}
              onPointerLeave={() => onTouchMove(0, 0)}
              onPointerCancel={() => onTouchMove(0, 0)}
              className="flex items-center justify-center rounded bg-[#223027] active:bg-[#d4a74a] active:text-[#111915] text-[#f4f1e8] font-pixel text-sm"
            >
              ▶
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => onTouchMove(0, 1)}
              onPointerUp={() => onTouchMove(0, 0)}
              onPointerLeave={() => onTouchMove(0, 0)}
              onPointerCancel={() => onTouchMove(0, 0)}
              className="flex items-center justify-center rounded bg-[#223027] active:bg-[#d4a74a] active:text-[#111915] text-[#f4f1e8] font-pixel text-sm"
            >
              ▼
            </button>
            <div />
          </div>
        ) : (
          <div />
        )}

        {/* Center Interact Prompt or RPG Dialogue Box */}
        <div className="flex-1 flex justify-center">
          {hud.dialogue ? (
            <div
              onClick={onAdvanceDialogue}
              className="pointer-events-auto w-full max-w-xl bg-[#111915]/96 border-2 border-[#d4a74a] rounded-md px-5 py-4 shadow-2xl cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-pixel text-sm text-[#d4a74a]">{hud.dialogue.title}</span>
                <span className="text-xs text-[#9cb0a1] font-mono-tabular">
                  {hud.dialogue.lineIndex + 1}/{hud.dialogue.lines.length}
                </span>
              </div>
              <p className="text-sm sm:text-base text-[#f4f1e8] leading-relaxed">
                {hud.dialogue.lines[hud.dialogue.lineIndex]}
              </p>
              {hud.dialogue.choices &&
                hud.dialogue.choices.length > 0 &&
                hud.dialogue.lineIndex === hud.dialogue.lines.length - 1 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {hud.dialogue.choices.map((choice) => (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectDialogueChoice(choice.id);
                        }}
                        className="px-3 py-1.5 rounded bg-[#1d2b23] hover:bg-[#2a3f33] border border-[#d4a74a]/70 text-xs text-[#f4f1e8] font-medium cursor-pointer whitespace-nowrap transition-colors"
                      >
                        {choice.label}
                      </button>
                    ))}
                  </div>
                )}
              <div className="mt-2.5 text-right text-xs text-[#b5c2b8] font-mono-tabular">
                Tekan E / Space atau klik untuk lanjut
              </div>
            </div>
          ) : hud.interactPrompt ? (
            <button
              type="button"
              onClick={onTouchInteract}
              className="pointer-events-auto bg-[#111915]/94 border border-[#d4a74a] rounded-md px-4 py-2 text-xs sm:text-sm text-[#f4f1e8] shadow-lg cursor-pointer hover:bg-[#1a2620]"
            >
              <span className="font-pixel text-[#d4a74a] mr-2">[E]</span>
              <span>{hud.interactPrompt}</span>
            </button>
          ) : null}
        </div>

        {/* Touch Action Buttons */}
        {showTouchPad ? (
          <div className="pointer-events-auto flex items-end gap-2">
            <button
              type="button"
              onClick={onTouchInteract}
              className="w-14 h-14 rounded-md bg-[#223027]/90 border border-[#4d6152] text-[#f4f1e8] font-pixel text-xs active:bg-[#d4a74a] active:text-[#111915]"
            >
              Cek
            </button>
            <button
              type="button"
              onClick={onTouchAttack}
              className="w-14 h-14 rounded-md bg-[#9f3b42]/95 border border-[#f87171]/70 text-white font-pixel text-[10px] font-bold active:scale-95"
            >
              Serang
            </button>
            <button
              type="button"
              onClick={onTouchDash}
              className="w-14 h-14 rounded-md bg-[#d4a74a]/90 text-[#111915] font-pixel text-xs font-bold active:scale-95"
            >
              Dash
            </button>
          </div>
        ) : (
          <div />
        )}
      </div>
    </div>
  );
}
