import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { gameAudio } from './game/audio';
import { RpgEngine } from './game/engine';
import { EngineSettings, GameState, HudSnapshot, SpriteSheetData } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  regionName: 'Desa Awal',
  tileX: 60,
  tileY: 63,
  stamina: 100,
  isSprinting: false,
  facing: 'down',
  cameraMode: 'lookahead',
  zoom: 3.5,
  moveSpeedScale: 1,
  interactPrompt: null,
  dialogue: null,
  activatedRunes: 0,
  totalRunes: 6,
  customSpriteName: null,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<RpgEngine | null>(null);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);

  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;

  const handleTogglePause = useCallback(() => {
    setGameState((prev) => {
      const next = prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev;
      engineRef.current?.setGameState(next);
      gameAudio.playUiClick();
      return next;
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new RpgEngine(
      canvas,
      (snapshot) => setHud(snapshot),
      () => handleTogglePause()
    );
    engineRef.current = engine;
    engine.setGameState(gameStateRef.current);
    engine.startLoop();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleTogglePause]);

  const handleStartGame = useCallback(() => {
    gameAudio.playUiClick();
    setGameState('PLAYING');
    engineRef.current?.setGameState('PLAYING');
  }, []);

  const handleResumeGame = useCallback(() => {
    gameAudio.playUiClick();
    setGameState('PLAYING');
    engineRef.current?.setGameState('PLAYING');
  }, []);

  const handleOpenPause = useCallback(() => {
    gameAudio.playUiClick();
    setGameState('PAUSED');
    engineRef.current?.setGameState('PAUSED');
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      gameAudio.setMuted(next);
      if (!next) gameAudio.playUiClick();
      return next;
    });
  }, []);

  const handleUpdateSettings = useCallback((partial: Partial<EngineSettings>) => {
    engineRef.current?.updateSettings(partial);
  }, []);

  const handleBindMinimap = useCallback((minimapCanvas: HTMLCanvasElement | null) => {
    engineRef.current?.setMinimapCanvas(minimapCanvas);
  }, []);

  const handleUploadSpriteSheet = useCallback((sheet: SpriteSheetData) => {
    gameAudio.playRuneChime();
    engineRef.current?.setSpriteSheet(sheet);
  }, []);

  const handleResetSpriteSheet = useCallback(() => {
    gameAudio.playUiClick();
    engineRef.current?.resetDefaultSpriteSheet();
  }, []);

  const handleResetSpawn = useCallback(() => {
    gameAudio.playUiClick();
    engineRef.current?.resetToSpawn();
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0e1512]">
      {/* Isolated full-viewport game canvas */}
      <canvas ref={canvasRef} className="block w-full h-full pixelated" />

      {gameState === 'TITLE_MENU' && (
        <TitleScreen
          onStart={handleStartGame}
          muted={muted}
          onToggleMute={handleToggleMute}
        />
      )}

      {gameState !== 'TITLE_MENU' && (
        <GameHud
          hud={hud}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenPause={handleOpenPause}
          onBindMinimap={handleBindMinimap}
          onAdvanceDialogue={() => engineRef.current?.triggerInteract()}
          onTouchMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onTouchDash={() => engineRef.current?.triggerTouchDash()}
          onTouchInteract={() => engineRef.current?.triggerInteract()}
        />
      )}

      {gameState === 'PAUSED' && (
        <PauseModal
          settings={{
            cameraMode: hud.cameraMode,
            zoom: hud.zoom,
            moveSpeedScale: hud.moveSpeedScale,
          }}
          customSpriteName={hud.customSpriteName}
          onUpdateSettings={handleUpdateSettings}
          onResume={handleResumeGame}
          onResetSpawn={handleResetSpawn}
          onUploadSpriteSheet={handleUploadSpriteSheet}
          onResetSpriteSheet={handleResetSpriteSheet}
        />
      )}
    </main>
  );
}
