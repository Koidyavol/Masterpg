import { useCallback, useEffect, useRef, useState } from 'react';
import { BaseModal } from './components/BaseModal';
import { FacilityModal } from './components/FacilityModal';
import { GameHud } from './components/GameHud';
import { InventoryModal } from './components/InventoryModal';
import { PauseModal } from './components/PauseModal';
import { RecruitModal } from './components/RecruitModal';
import { TitleScreen } from './components/TitleScreen';
import { gameAudio } from './game/audio';
import { RpgEngine } from './game/engine';
import {
  EngineSettings,
  FacilityType,
  GameState,
  HudSnapshot,
  InventoryItemId,
  SpriteSheetData,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  regionName: 'Desa Awal',
  tileX: 60,
  tileY: 63,
  hp: 5,
  maxHp: 5,
  stamina: 100,
  isSprinting: false,
  facing: 'down',
  cameraMode: 'lookahead',
  zoom: 3.5,
  moveSpeedScale: 1,
  interactPrompt: null,
  dialogue: null,
  activeFacility: null,
  activatedRunes: 0,
  totalRunes: 6,
  slimesDefeated: 0,
  gold: 0,
  inventory: [],
  companions: [
    { id: 'npc_hana', name: 'Hana', rarity: 'Common', role: 'Ksatria', characterId: 'hana', skillPoints: 0, skillRanks: { assault: 0, guardian: 0, scout: 0 }, hp: 6, maxHp: 6, level: 1, xp: 0, xpToNext: 100, gold: 0, stones: 0, inventoryCapacity: 20, weaponLevel: 1, weaponName: 'Katana Besi', weaponDamage: 1, slimesDefeated: 0, commandMode: 'autonomous', armorLevel: 0, armorName: 'Pakaian Tempur' },
  ],
  maxCompanions: 6,
  baseLevel: 1,
  baseStorageGold: 0,
  baseStorageStones: 0,
  baseUpgradeGoldCost: 120,
  baseUpgradeStoneCost: 12,
  customSpriteName: null,
  npcStatus: {
    name: 'Hana',
    brainLabel: 'Menuju Desa Awal',
    hp: 6,
    maxHp: 6,
    level: 1,
    xp: 0,
    xpToNext: 100,
    gold: 0,
    stones: 0,
    inventoryCapacity: 20,
    slimesDefeated: 0,
    behaviorMode: 'autonomous',
    weaponLevel: 1,
    weaponName: 'Katana Besi',
    weaponDamage: 1,
  },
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

  const handleToggleInventory = useCallback(() => {
    setGameState((prev) => {
      const next = prev === 'PLAYING' ? 'INVENTORY' : prev === 'INVENTORY' ? 'PLAYING' : prev;
      engineRef.current?.setGameState(next);
      gameAudio.playUiClick();
      return next;
    });
  }, []);

  const handleFacilityChange = useCallback((facility: FacilityType | null) => {
    const next: GameState = facility ? 'FACILITY' : 'PLAYING';
    setGameState(next);
    engineRef.current?.setGameState(next);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new RpgEngine(
      canvas,
      (snapshot) => setHud(snapshot),
      () => handleTogglePause(),
      () => handleToggleInventory(),
      (facility) => handleFacilityChange(facility),
      () => setGameState('GAME_OVER')
    );
    engineRef.current = engine;
    engine.setGameState(gameStateRef.current);
    engine.startLoop();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleTogglePause, handleToggleInventory, handleFacilityChange]);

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

  const handleOpenInventory = useCallback(() => {
    gameAudio.playUiClick();
    setGameState('INVENTORY');
    engineRef.current?.setGameState('INVENTORY');
  }, []);

  const handleOpenRecruit = useCallback(() => {
    gameAudio.playUiClick();
    setGameState('RECRUIT');
    engineRef.current?.setGameState('RECRUIT');
  }, []);

  const handleRecruit = useCallback((count: 1 | 5) => {
    return engineRef.current?.recruitGacha(count) ?? [];
  }, []);

  const handleSetCommand = useCallback((memberId: string, mode: import('./game/types').NpcCommandMode) => {
    engineRef.current?.setCompanionCommand(memberId, mode);
  }, []);

  const handleUnlockSkill = useCallback((memberId: string, path: import('./game/types').CompanionSkillPath) => {
    engineRef.current?.unlockCompanionSkill(memberId, path);
  }, []);

  const handleUpgradeCompanionWeapon = useCallback((memberId: string) => {
    engineRef.current?.upgradeCompanionWeapon(memberId);
  }, []);

  const handleUpgradeCompanionArmor = useCallback((memberId: string) => {
    engineRef.current?.upgradeCompanionArmor(memberId);
  }, []);

  const handleCloseRecruit = useCallback(() => {
    gameAudio.playUiClick();
    setGameState('PLAYING');
    engineRef.current?.setGameState('PLAYING');
  }, []);

  const handleCraftPotion = useCallback(() => {
    engineRef.current?.craftSlimePotion();
  }, []);

  const handleUseInventoryItem = useCallback(
    (itemId: InventoryItemId, target: 'player' | 'npc') => {
      engineRef.current?.useInventoryItem(itemId, target);
    },
    []
  );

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
    <main className="relative w-screen h-screen overflow-hidden bg-[#0d0a14]">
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
          onOpenInventory={handleOpenInventory}
          onOpenRecruit={handleOpenRecruit}
          onBindMinimap={handleBindMinimap}
          onAdvanceDialogue={() => engineRef.current?.triggerInteract()}
          onSelectDialogueChoice={(choiceId) => engineRef.current?.handleDialogueChoice(choiceId)}
          onTouchMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onTouchDash={() => engineRef.current?.triggerTouchDash()}
          onTouchAttack={() => engineRef.current?.triggerTouchAttack()}
          onTouchInteract={() => engineRef.current?.triggerInteract()}
        />
      )}

      {gameState === 'GAME_OVER' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#08060e]/82">
          <div className="w-full max-w-sm bg-[#1a1526] border-2 border-[#b82838] rounded-md p-6 text-center shadow-2xl">
            <h2 className="font-pixel text-2xl text-[#f87171]">Tumbang!</h2>
            <p className="mt-2 text-sm text-[#d8cce8]">
              Slime di Hutan Rimbun berhasil mengalahkanmu. Total Slime dikalahkan Hana:{' '}
              <span className="font-mono-tabular text-[#f5efff] font-semibold">
                {hud.npcStatus.slimesDefeated}
              </span>
            </p>
            <button
              type="button"
              onClick={() => {
                gameAudio.playUiClick();
                engineRef.current?.resetToSpawn();
                setGameState('PLAYING');
                engineRef.current?.setGameState('PLAYING');
              }}
              className="mt-5 w-full py-3 rounded bg-[#b99be2] hover:bg-[#d4b8f7] text-[#1a1425] font-pixel text-sm shadow-[0_3px_0_#70568f] cursor-pointer"
            >
              Bangkit di Desa
            </button>
          </div>
        </div>
      )}

      {gameState === 'FACILITY' && hud.activeFacility && hud.activeFacility !== 'base' && (
        <FacilityModal
          facility={hud.activeFacility}
          gold={hud.gold}
          playerHp={hud.hp}
          playerMaxHp={hud.maxHp}
          npcStatus={hud.npcStatus}
          companions={hud.companions}
          inventory={hud.inventory}
          onHealHospital={() => engineRef.current?.healAtHospital()}
          onUpgradeWeapon={() => engineRef.current?.upgradeNpcWeapon()}
          onUpgradeCompanionWeapon={handleUpgradeCompanionWeapon}
          onUpgradeCompanionArmor={handleUpgradeCompanionArmor}
          onBuyPotion={(id) => engineRef.current?.buyShopItem(id)}
          onSellSlimeStone={(qty) => engineRef.current?.sellSlimeStone(qty)}
          onClose={() => engineRef.current?.closeFacility()}
        />
      )}

      {gameState === 'FACILITY' && hud.activeFacility === 'base' && (
        <BaseModal
          gold={hud.gold}
          stones={hud.inventory.find((item) => item.id === 'slime_stone')?.quantity ?? 0}
          baseLevel={hud.baseLevel}
          baseStorageGold={hud.baseStorageGold}
          baseStorageStones={hud.baseStorageStones}
          baseUpgradeGoldCost={hud.baseUpgradeGoldCost}
          baseUpgradeStoneCost={hud.baseUpgradeStoneCost}
          memberCount={hud.companions.length}
          maxCompanions={hud.maxCompanions}
          onDeposit={() => engineRef.current?.depositBaseResources()}
          onWithdraw={() => engineRef.current?.withdrawBaseResources()}
          onUpgrade={() => engineRef.current?.upgradeBase()}
          onRest={() => engineRef.current?.restAtBase()}
          onClose={() => engineRef.current?.closeFacility()}
        />
      )}

      {gameState === 'RECRUIT' && (
        <RecruitModal
          gold={hud.gold}
          companions={hud.companions}
          maxCompanions={hud.maxCompanions}
          onRecruit={handleRecruit}
          onSetCommand={handleSetCommand}
          onUnlockSkill={handleUnlockSkill}
          onClose={handleCloseRecruit}
        />
      )}

      {gameState === 'INVENTORY' && (
        <InventoryModal
          gold={hud.gold}
          hp={hud.hp}
          maxHp={hud.maxHp}
          npcHp={hud.npcStatus.hp}
          npcMaxHp={hud.npcStatus.maxHp}
          inventory={hud.inventory}
          onCraftPotion={handleCraftPotion}
          onUseItem={handleUseInventoryItem}
          onClose={handleResumeGame}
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
