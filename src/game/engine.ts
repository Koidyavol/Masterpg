import { gameAudio } from './audio';
import {
  getWeaponTier,
  getArmorTier,
  ARMOR_TIERS,
  SHOP_POTION_OFFERS,
  SLIME_STONE_SELL_PRICE,
  WEAPON_TIERS,
} from './facilities';
import {
  awardNpcExperience,
  buildNpcDialogue,
  createAutonomousNpc,
  drawNpcThoughtBubble,
  getNpcBrainLabel,
  setNpcThought,
  updateAutonomousNpc,
} from './npc';
import { createTopLeftSlimes, drawSlime } from './slimes';
import { GACHA_CHARACTER_ROSTER } from './gachaRoster';
import { canUnlockSkill, SKILL_PATHS } from './skillTree';
import { getCharacterInnateSkill } from './innateSkills';
import {
  createDefaultSpriteSheet,
  loadSpriteSheetFromUrl,
  loadCharacterSpriteAtlasFromUrl,
  NPC_RECRUIT_ATLAS_PART_URLS,
  AKARI_SPRITE_LABEL,
  AKARI_SPRITE_URL,
  KUROHA_SPRITE_LABEL,
  KUROHA_SPRITE_URL,
  NPC_RONIN_SPRITE_LABEL,
  NPC_RONIN_SPRITE_URL,
  USER_DEFAULT_SPRITE_LABEL,
  USER_DEFAULT_SPRITE_URL,
} from './spriteSheet';
import { PixelTileset } from './tileset';
import {
  CameraMode,
  DialogueData,
  Direction,
  EngineSettings,
  FacilityType,
  GameState,
  HudSnapshot,
  InventoryItem,
  InventoryItemId,
  NpcCompanion,
  NpcCommandMode,
  PropType,
  RecruitRarity,
  RecruitRole,
  RecruitSnapshot,
  SlimeEnemy,
  SpriteSheetData,
  TileType,
  WorldLootDrop,
  WorldProp,
} from './types';
import {
  generateOpenWorld,
  getRegionName,
  MAP_HEIGHT,
  MAP_WIDTH,
  SPAWN_TILE,
  TILE_SIZE,
  WORLD_PIXEL_HEIGHT,
  WORLD_PIXEL_WIDTH,
  WorldData,
} from './worldMap';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export class RpgEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private minimapBase: HTMLCanvasElement;

  private world: WorldData;
  private tileset: PixelTileset;
  private spriteSheet: SpriteSheetData;
  private npcSpriteSheet: SpriteSheetData;
  private kurohaSpriteSheet: SpriteSheetData;
  private akariSpriteSheet: SpriteSheetData;
  private characterSpriteSheets: Map<string, SpriteSheetData> = new Map();
  private npc: NpcCompanion;
  private recruits: NpcCompanion[] = [];
  private baseLevel = 1;
  private baseStorageGold = 0;
  private baseStorageStones = 0;
  private get maxCompanions(): number { return 6 + (this.baseLevel - 1) * 2; }
  private recruitCounter = 0;
  private slimes: SlimeEnemy[] = [];

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private hitstopTimer = 0;
  private damageFlashAlpha = 0;

  private gameState: GameState = 'TITLE_MENU';

  // Player physics & animation state
  private player = {
    x: SPAWN_TILE.x * TILE_SIZE + TILE_SIZE / 2,
    y: SPAWN_TILE.y * TILE_SIZE + TILE_SIZE / 2,
    vx: 0,
    vy: 0,
    facing: 'down' as Direction,
    animDistance: 0,
    lastStepIndex: 0,
    isMoving: false,
    isSprinting: false,
    hp: 5,
    maxHp: 5,
    invulnTimer: 0,
    stamina: 100,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: 1,
    squashX: 1,
    squashY: 1,
    grassSoundCooldown: 0,
    attackTimer: 0,
    attackCooldown: 0,
    attackAngle: 0,
    attackSwingDir: 1,
    attackHitIds: new Set<string>(),
  };

  // Smooth camera state
  private camera = {
    x: SPAWN_TILE.x * TILE_SIZE,
    y: SPAWN_TILE.y * TILE_SIZE,
    lookAheadX: 0,
    lookAheadY: 0,
    shakeMag: 0,
    currentZoom: 3.5,
  };

  private settings: EngineSettings = {
    cameraMode: 'lookahead',
    zoom: 3.5,
    moveSpeedScale: 1,
  };

  // Input state: held vs edge-triggered
  private heldKeys = new Set<string>();
  private justPressed = new Set<string>();
  private dashBufferTimer = 0;
  private touchMove = { x: 0, y: 0 };

  // World interaction, combat stats, loot & dialogue
  private nearestInteractable: WorldProp | null = null;
  private nearestNpc = false;
  private dialogue: DialogueData | null = null;
  private activeFacility: FacilityType | null = null;
  private activatedRuneIds = new Set<string>();
  private slimesDefeated = 0;
  private lootDrops: WorldLootDrop[] = [];
  private lootCounter = 0;
  private gold = 0;
  private inventoryCounts: Record<InventoryItemId, number> = {
    slime_stone: 0,
    slime_potion: 0,
    great_potion: 0,
  };

  // Particles & floating combat text
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private ambientFireflies: Array<{ x: number; y: number; phase: number; speed: number }> = [];

  // HUD throttle & callbacks
  private onHudChange: (snapshot: HudSnapshot) => void;
  private onRequestPauseToggle: () => void;
  private onRequestInventoryToggle: () => void;
  private onRequestFacilityChange: (facility: FacilityType | null) => void;
  private onGameOver: () => void;
  private lastHudPush = 0;
  private lastHudSignature = '';

  constructor(
    canvas: HTMLCanvasElement,
    onHudChange: (snapshot: HudSnapshot) => void,
    onRequestPauseToggle: () => void,
    onRequestInventoryToggle: () => void,
    onRequestFacilityChange: (facility: FacilityType | null) => void,
    onGameOver: () => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.onHudChange = onHudChange;
    this.onRequestPauseToggle = onRequestPauseToggle;
    this.onRequestInventoryToggle = onRequestInventoryToggle;
    this.onRequestFacilityChange = onRequestFacilityChange;
    this.onGameOver = onGameOver;

    this.world = generateOpenWorld();
    this.slimes = createTopLeftSlimes(this.world);
    this.npc = createAutonomousNpc();
    this.tileset = new PixelTileset();
    this.spriteSheet = createDefaultSpriteSheet();
    this.npcSpriteSheet = createDefaultSpriteSheet();
    this.kurohaSpriteSheet = createDefaultSpriteSheet();
    this.akariSpriteSheet = createDefaultSpriteSheet();
    this.minimapBase = this.bakeMinimapTerrain();
    this.tileset.loadFromSheetUrl();
    this.loadUserDefaultSprite();
    this.loadNpcSprite();
    this.loadKurohaSprite();
    this.loadAkariSprite();
    this.loadRecruitAtlasSprites();

    // Seed ambient drifting fireflies/pollen across the world
    for (let i = 0; i < 95; i++) {
      this.ambientFireflies.push({
        x: Math.random() * WORLD_PIXEL_WIDTH,
        y: Math.random() * WORLD_PIXEL_HEIGHT,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 0.8,
      });
    }

    this.bindEvents();
    this.handleResize();
    this.pushHud(true);
  }

  private loadUserDefaultSprite(): void {
    loadSpriteSheetFromUrl(
      USER_DEFAULT_SPRITE_URL,
      USER_DEFAULT_SPRITE_LABEL,
      '4x4',
      false
    )
      .then((sheet) => {
        this.spriteSheet = sheet;
        this.pushHud(true);
      })
      .catch(() => {
        // Fallback to procedural 8-bit sprite already loaded
      });
  }

  private loadNpcSprite(): void {
    loadSpriteSheetFromUrl(
      NPC_RONIN_SPRITE_URL,
      NPC_RONIN_SPRITE_LABEL,
      '4x4',
      false,
      true
    )
      .then((sheet) => {
        this.npcSpriteSheet = sheet;
      })
      .catch(() => {
        // Fallback to procedural sprite already loaded
      });
  }

  private loadKurohaSprite(): void {
    loadSpriteSheetFromUrl(
      KUROHA_SPRITE_URL,
      KUROHA_SPRITE_LABEL,
      '4x4',
      false,
      false
    )
      .then((sheet) => {
        this.kurohaSpriteSheet = sheet;
      })
      .catch(() => {
        // Keep the default procedural sprite if the custom asset cannot load.
      });
  }

  private loadAkariSprite(): void {
    loadSpriteSheetFromUrl(
      AKARI_SPRITE_URL,
      AKARI_SPRITE_LABEL,
      '4x4',
      false,
      false
    )
      .then((sheet) => {
        this.akariSpriteSheet = sheet;
      })
      .catch(() => {
        // Keep the default sprite if Akari's custom asset cannot load.
      });
  }

  private loadRecruitAtlasSprites(): void {
    const characterIds = GACHA_CHARACTER_ROSTER.slice(0, 24).map((character) => character.id);
    loadCharacterSpriteAtlasFromUrl(NPC_RECRUIT_ATLAS_PART_URLS, characterIds)
      .then((sheets) => {
        this.characterSpriteSheets = sheets;
      })
      .catch(() => {
        // Use the normal NPC sheet if the recruit atlas cannot be loaded.
      });
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.update(dt);
      this.render();
      this.justPressed.clear();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
  }

  public setGameState(next: GameState): void {
    this.gameState = next;
    if (next !== 'PLAYING') {
      this.heldKeys.clear();
      this.touchMove = { x: 0, y: 0 };
    }
    if (next === 'PLAYING') {
      // Snap camera close to player if coming straight from title tour
      this.camera.x = this.player.x;
      this.camera.y = this.player.y;
    }
    this.pushHud(true);
  }

  public setMinimapCanvas(canvas: HTMLCanvasElement | null): void {
    this.minimapCanvas = canvas;
  }

  public setSpriteSheet(sheet: SpriteSheetData): void {
    this.spriteSheet = sheet;
    this.pushHud(true);
  }

  public resetDefaultSpriteSheet(): void {
    this.loadUserDefaultSprite();
    this.pushHud(true);
  }

  public updateSettings(partial: Partial<EngineSettings>): void {
    this.settings = { ...this.settings, ...partial };
    this.pushHud(true);
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  public triggerTouchDash(): void {
    this.dashBufferTimer = 0.14;
  }

  public triggerTouchAttack(): void {
    this.justPressed.add('KeyJ');
  }

  public triggerInteract(): void {
    this.justPressed.add('KeyE');
  }

  public resetToSpawn(): void {
    this.player.x = SPAWN_TILE.x * TILE_SIZE + TILE_SIZE / 2;
    this.player.y = SPAWN_TILE.y * TILE_SIZE + TILE_SIZE / 2;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.facing = 'down';
    this.player.hp = this.player.maxHp;
    this.player.invulnTimer = 0.8;
    this.player.stamina = 100;
    this.player.attackTimer = 0;
    this.player.attackCooldown = 0;
    this.player.attackHitIds.clear();
    this.dialogue = null;
    this.activeFacility = null;
    this.camera.x = this.player.x;
    this.camera.y = this.player.y;
    this.camera.lookAheadX = 0;
    this.camera.lookAheadY = 0;
    this.pushHud(true);
  }

  // =========================================================================
  // Events & Input
  // =========================================================================

  private onKeyDown = (e: KeyboardEvent) => {
    // Allow normal browser shortcuts except game controls
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) &&
      this.gameState === 'PLAYING'
    ) {
      e.preventDefault();
    }

    if (e.code === 'Escape' && !e.repeat) {
      if (this.dialogue) {
        this.dialogue = null;
        gameAudio.playUiClick();
        this.pushHud(true);
        return;
      }
      if (this.gameState === 'FACILITY') {
        this.closeFacility();
        return;
      }
      if (this.gameState === 'INVENTORY') {
        this.onRequestInventoryToggle();
        return;
      }
      if (this.gameState === 'PLAYING' || this.gameState === 'PAUSED') {
        this.onRequestPauseToggle();
      }
      return;
    }

    if ((e.code === 'KeyI' || e.code === 'KeyB') && !e.repeat) {
      if (!this.dialogue && (this.gameState === 'PLAYING' || this.gameState === 'INVENTORY')) {
        this.onRequestInventoryToggle();
      }
      return;
    }

    if (this.gameState !== 'PLAYING') return;

    if (!e.repeat) {
      this.justPressed.add(e.code);
      if (e.code === 'Space') {
        this.dashBufferTimer = 0.14;
      }
    }
    this.heldKeys.add(e.code);

    // Zoom hotkeys
    if (!e.repeat && (e.code === 'Equal' || e.code === 'NumpadAdd')) {
      this.updateSettings({ zoom: Math.min(5, +(this.settings.zoom + 0.5).toFixed(1)) });
    } else if (!e.repeat && (e.code === 'Minus' || e.code === 'NumpadSubtract')) {
      this.updateSettings({ zoom: Math.max(2, +(this.settings.zoom - 0.5).toFixed(1)) });
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private onBlur = () => {
    this.heldKeys.clear();
    this.touchMove = { x: 0, y: 0 };
  };

  private onWheel = (e: WheelEvent) => {
    if (this.gameState !== 'PLAYING') return;
    const delta = e.deltaY > 0 ? -0.25 : 0.25;
    const nextZoom = Math.max(2, Math.min(5, +(this.settings.zoom + delta).toFixed(2)));
    if (nextZoom !== this.settings.zoom) {
      this.updateSettings({ zoom: nextZoom });
    }
  };

  private handleResize = () => {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(320, Math.floor(w * dpr));
    this.canvas.height = Math.max(240, Math.floor(h * dpr));
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.handleResize);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: true });
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.handleResize);
    this.canvas.removeEventListener('wheel', this.onWheel);
  }

  // =========================================================================
  // Simulation Update
  // =========================================================================

  private update(dt: number): void {
    this.elapsedTime += dt;

    // Smooth zoom interpolation
    this.camera.currentZoom +=
      (this.settings.zoom - this.camera.currentZoom) * (1 - Math.exp(-12 * dt));

    // Decaying camera shake & damage flash
    if (this.camera.shakeMag > 0.01) {
      this.camera.shakeMag *= Math.exp(-18 * dt);
    } else {
      this.camera.shakeMag = 0;
    }
    if (this.damageFlashAlpha > 0.01) {
      this.damageFlashAlpha *= Math.exp(-10 * dt);
    } else {
      this.damageFlashAlpha = 0;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    this.updateParticles(dt);

    if (this.gameState === 'TITLE_MENU') {
      // Atmospheric live-world figure-8 scenic camera pan
      const t = this.elapsedTime * 0.11;
      const centerX = WORLD_PIXEL_WIDTH * 0.5;
      const centerY = WORLD_PIXEL_HEIGHT * 0.46;
      const targetX = centerX + Math.sin(t) * 280;
      const targetY = centerY + Math.sin(t * 2) * 140;
      this.camera.x += (targetX - this.camera.x) * (1 - Math.exp(-2.5 * dt));
      this.camera.y += (targetY - this.camera.y) * (1 - Math.exp(-2.5 * dt));
      this.clampCamera();
      return;
    }

    if (
      this.gameState === 'PAUSED' ||
      this.gameState === 'INVENTORY' ||
      this.gameState === 'FACILITY' ||
      this.gameState === 'RECRUIT' ||
      this.gameState === 'GAME_OVER'
    ) {
      return;
    }

    if (this.player.invulnTimer > 0) {
      this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    }

    // Check interact / dialogue input
    if (
      this.justPressed.has('KeyE') ||
      this.justPressed.has('Enter') ||
      (this.dialogue && this.justPressed.has('Space'))
    ) {
      if (this.dialogue) {
        this.advanceDialogue();
        this.dashBufferTimer = 0;
        return;
      } else if (this.nearestNpc) {
        this.startNpcDialogue();
        this.dashBufferTimer = 0;
        return;
      } else if (this.nearestInteractable) {
        if (this.nearestInteractable.facility) {
          this.openFacility(this.nearestInteractable.facility);
        } else {
          this.startDialogue(this.nearestInteractable);
        }
        this.dashBufferTimer = 0;
        return;
      }
    }

    // Freeze character locomotion while reading RPG dialogue
    if (this.dialogue) {
      this.player.vx *= Math.exp(-22 * dt);
      this.player.vy *= Math.exp(-22 * dt);
      this.player.isMoving = false;
      this.updateAutonomousNpcStep(dt);
      this.updateCamera(dt, 0, 0);
      return;
    }

    this.updatePlayerMovement(dt);
    this.updatePlayerAttack(dt);
    this.updateAutonomousNpcStep(dt);
    this.shareNpcLootIfClose();
    this.updateSlimes(dt);
    this.updateLootDrops(dt);
    this.updateNearestInteractable();
    this.updateCamera(dt, this.player.vx, this.player.vy);
    this.pushHud(false);
  }

  private shareNpcLootIfClose(): void {
    let collectedAny = false;
    for (const ally of [this.npc, ...this.recruits]) {
      if (ally.gold <= 0 && ally.stones <= 0) continue;
      if (Math.hypot(ally.x - this.player.x, ally.y - this.player.y) > 36) continue;

      const sharedGold = ally.gold;
      const sharedStones = ally.stones;
      ally.gold = 0;
      ally.stones = 0;
      collectedAny = true;

      if (sharedGold > 0) {
        this.gold += sharedGold;
        this.floatingTexts.push({
          x: this.player.x,
          y: this.player.y - 18,
          vy: -20,
          text: `+${sharedGold} Emas`,
          color: '#fde047',
          life: 0,
          maxLife: 0.85,
        });
      }
      if (sharedStones > 0) {
        this.inventoryCounts.slime_stone += sharedStones;
        this.floatingTexts.push({
          x: this.player.x,
          y: this.player.y - 25,
          vy: -20,
          text: `+${sharedStones} Batu Slime`,
          color: '#6ee7b7',
          life: 0,
          maxLife: 0.9,
        });
      }
      setNpcThought(ally, ally.id === 'npc_hana' ? 'Ini hasil buruan kita!' : 'Hasil buruan untuk tim!', 2.0);
    }
    if (collectedAny) {
      gameAudio.playCoinPickup();
      this.pushHud(true);
    }
  }

  private updateAutonomousNpcStep(dt: number): void {
    const roster = [this.npc, ...this.recruits];
    const facing = this.facingToVec(this.player.facing);
    const sideX = -facing.y;
    const sideY = facing.x;
    for (let allyIndex = 0; allyIndex < roster.length; allyIndex++) {
      const ally = roster[allyIndex];
      const rowDistance = 18 + Math.floor(allyIndex / 2) * 14;
      const sideDistance = allyIndex % 2 === 0 ? -10 : 10;
      updateAutonomousNpc(ally, {
        dt,
        playerX: this.player.x,
        playerY: this.player.y,
        formationX: this.player.x - facing.x * rowDistance + sideX * sideDistance,
        formationY: this.player.y - facing.y * rowDistance + sideY * sideDistance,
        isDialogueOpen: Boolean(this.dialogue),
        slimes: this.slimes,
        lootDrops: this.lootDrops,
        collidesAt: (px, py, hw, hh) => this.collidesAt(px, py, hw, hh),
        onAttackSlash: () => {
          if (Math.hypot(ally.x - this.player.x, ally.y - this.player.y) < 165) {
            gameAudio.playSwordSlash();
          }
        },
        onHitSlime: (slime, dx, dy, dist, damage, angle) => {
          this.hitSlime(slime, dx, dy, dist, damage, angle, ally);
        },
        onCollectLoot: (drop) => {
          const idx = this.lootDrops.indexOf(drop);
          if (idx === -1) return;

          const freeSpace = Math.max(0, ally.inventoryCapacity - ally.gold - ally.stones);
          if (freeSpace <= 0) {
            ally.brainState = 'return_loot';
            ally.waypoints = [];
            return;
          }

          const collected = Math.min(drop.amount, freeSpace);
          drop.amount -= collected;
          if (drop.amount <= 0) this.lootDrops.splice(idx, 1);
          const innateSkill = getCharacterInnateSkill(ally.characterId, ally.rarity ?? 'Common', ally.role ?? 'Ksatria');
          const bonusGold = drop.type === 'gold' && freeSpace > collected && collected > 0
            && Math.random() < (innateSkill.effect.lootBonusChance ?? 0) ? 1 : 0;

          const nearPlayer =
            Math.hypot(ally.x - this.player.x, ally.y - this.player.y) < 165;
          if (drop.type === 'gold') {
            ally.gold += collected + bonusGold;
            if (nearPlayer) gameAudio.playCoinPickup();
            setNpcThought(ally, bonusGold ? `+${collected} Emas + bonus skill!` : `+${collected} Emas!`);
          } else {
            ally.stones += collected;
            if (nearPlayer) gameAudio.playItemPickup();
            setNpcThought(ally, `+${collected} Batu Slime!`);
          }

          if (ally.gold + ally.stones >= ally.inventoryCapacity) {
            ally.brainState = 'return_loot';
            ally.waypoints = [];
            setNpcThought(ally, 'Tas penuh! Mengantar hasil...', 2.4, true);
          }
          this.pushHud(true);
        },
        onDeliverLoot: (ally) => {
          const deliveredGold = ally.gold;
          const deliveredStones = ally.stones;
          if (deliveredGold <= 0 && deliveredStones <= 0) return;

          ally.gold = 0;
          ally.stones = 0;
          this.gold += deliveredGold;
          this.inventoryCounts.slime_stone += deliveredStones;

          if (deliveredGold > 0) {
            this.floatingTexts.push({
              x: this.player.x,
              y: this.player.y - 18,
              vy: -20,
              text: `+${deliveredGold} Emas dari ${ally.name}`,
              color: '#fde047',
              life: 0,
              maxLife: 1.05,
            });
          }
          if (deliveredStones > 0) {
            this.floatingTexts.push({
              x: this.player.x,
              y: this.player.y - 27,
              vy: -20,
              text: `+${deliveredStones} Batu Slime`,
              color: '#6ee7b7',
              life: 0,
              maxLife: 1.05,
            });
          }

          gameAudio.playCoinPickup();
          setNpcThought(ally, 'Hasil buruan sudah kuserahkan!', 2.5, true);
          this.pushHud(true);
        },
        onHealEffect: (x, y, text) => {
          this.floatingTexts.push({
            x,
            y,
            vy: -18,
            text,
            color: '#4ade80',
            life: 0,
            maxLife: 0.85,
          });
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            this.particles.push({
              x,
              y: y + 6,
              vx: Math.cos(a) * 20,
              vy: Math.sin(a) * 14 - 8,
              life: 0,
              maxLife: 0.42,
              size: 2,
              color: '#4ade80',
              alpha: 0.9,
            });
          }
        },
        onDashDust: (x, y) => {
          this.spawnDustBurst(x, y, 5);
        },
      });
    }
  }

  private startPlayerAttack(): void {
    if (this.player.attackCooldown > 0 || this.gameState !== 'PLAYING') return;
    const dir = this.facingToVec(this.player.facing);
    this.player.attackAngle = Math.atan2(dir.y, dir.x);
    this.player.attackTimer = 0.16;
    this.player.attackCooldown = 0.34;
    this.player.attackSwingDir = this.player.attackSwingDir === 1 ? -1 : 1;
    this.player.attackHitIds.clear();
    this.player.vx += dir.x * 22;
    this.player.vy += dir.y * 22;
    this.player.squashX = 1.16;
    this.player.squashY = 0.86;
    gameAudio.playSwordSlash();
  }

  private updatePlayerAttack(dt: number): void {
    if (this.player.attackCooldown > 0) {
      this.player.attackCooldown = Math.max(0, this.player.attackCooldown - dt);
    }
    if (this.justPressed.has('KeyJ') || this.justPressed.has('KeyF')) {
      this.startPlayerAttack();
    }
    if (this.player.attackTimer <= 0) return;

    this.player.attackTimer = Math.max(0, this.player.attackTimer - dt);
    const reach = 25;
    const ox = this.player.x;
    const oy = this.player.y - 5;
    for (const slime of this.slimes) {
      if (slime.dead || this.player.attackHitIds.has(slime.id)) continue;
      const dx = slime.x - ox;
      const dy = slime.y - 4 - oy;
      const dist = Math.hypot(dx, dy);
      if (dist > reach + slime.radius) continue;
      const angleToSlime = Math.atan2(dy, dx);
      let diff = angleToSlime - this.player.attackAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) <= 1.25 || dist < 11) {
        this.player.attackHitIds.add(slime.id);
        this.hitSlime(slime, dx, dy, dist, 2, this.player.attackAngle, null);
      }
    }
  }

  private updatePlayerMovement(dt: number): void {
    // 1. Collect normalized directional vector
    let ix = this.touchMove.x;
    let iy = this.touchMove.y;

    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) iy -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) iy += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) ix -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) ix += 1;

    const inputLen = Math.hypot(ix, iy);
    if (inputLen > 1e-4) {
      ix /= Math.max(1, inputLen);
      iy /= Math.max(1, inputLen);
    } else {
      ix = 0;
      iy = 0;
    }

    // 2. Facing direction with anti-jitter diagonal memory
    if (inputLen > 0.1) {
      const absX = Math.abs(ix);
      const absY = Math.abs(iy);
      if (absX > absY + 0.15) {
        this.player.facing = ix < 0 ? 'left' : 'right';
      } else if (absY > absX + 0.15) {
        this.player.facing = iy < 0 ? 'up' : 'down';
      } else {
        // True 45-deg diagonal: preserve current axis if still held, else prefer vertical/horizontal cleanly
        const current = this.player.facing;
        const holdingCurrent =
          (current === 'left' && ix < -0.1) ||
          (current === 'right' && ix > 0.1) ||
          (current === 'up' && iy < -0.1) ||
          (current === 'down' && iy > 0.1);
        if (!holdingCurrent) {
          this.player.facing = iy > 0 ? 'down' : 'up';
        }
      }
    }

    // 3. Dash buffer & cooldown
    if (this.dashBufferTimer > 0) this.dashBufferTimer -= dt;
    if (this.player.dashCooldown > 0) this.player.dashCooldown -= dt;

    if (this.dashBufferTimer > 0 && this.player.dashCooldown <= 0 && this.player.stamina >= 24) {
      this.dashBufferTimer = 0;
      this.player.dashTimer = 0.15;
      this.player.dashCooldown = 0.34;
      this.player.stamina = Math.max(0, this.player.stamina - 24);
      if (inputLen > 0.1) {
        this.player.dashDirX = ix;
        this.player.dashDirY = iy;
      } else {
        const dirVec = this.facingToVec(this.player.facing);
        this.player.dashDirX = dirVec.x;
        this.player.dashDirY = dirVec.y;
      }
      this.player.squashX = 1.24;
      this.player.squashY = 0.78;
      this.camera.shakeMag = 1.3;
      gameAudio.playDash();
      this.spawnDustBurst(this.player.x, this.player.y, 7);
    }

    // 4. Sprint & stamina regeneration
    const wantsSprint =
      (this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight')) && inputLen > 0.1;
    if (wantsSprint && this.player.stamina > 2) {
      this.player.isSprinting = true;
      this.player.stamina = Math.max(0, this.player.stamina - 24 * dt);
    } else {
      this.player.isSprinting = false;
      this.player.stamina = Math.min(100, this.player.stamina + (inputLen < 0.1 ? 32 : 18) * dt);
    }

    // 5. Velocity integration (smooth acceleration / friction)
    const speedScale = this.settings.moveSpeedScale;
    if (this.player.dashTimer > 0) {
      this.player.dashTimer -= dt;
      const dashSpeed = 235 * speedScale;
      this.player.vx = this.player.dashDirX * dashSpeed;
      this.player.vy = this.player.dashDirY * dashSpeed;
      if (Math.random() < 0.7) {
        this.spawnDustParticle(this.player.x, this.player.y - 1);
      }
    } else {
      const targetSpeed = (this.player.isSprinting ? 132 : 82) * speedScale;
      const targetVx = ix * targetSpeed;
      const targetVy = iy * targetSpeed;
      const accel = inputLen > 0.1 ? 20 : 25;
      const blend = 1 - Math.exp(-accel * dt);
      this.player.vx += (targetVx - this.player.vx) * blend;
      this.player.vy += (targetVy - this.player.vy) * blend;

      if (Math.hypot(this.player.vx, this.player.vy) < 1.2 && inputLen === 0) {
        this.player.vx = 0;
        this.player.vy = 0;
      }
    }

    // Recover squash & stretch smoothly
    this.player.squashX += (1 - this.player.squashX) * (1 - Math.exp(-16 * dt));
    this.player.squashY += (1 - this.player.squashY) * (1 - Math.exp(-16 * dt));

    // 6. Axis-separated collision with gentle corner nudging
    const dx = this.player.vx * dt;
    const dy = this.player.vy * dt;
    const prevX = this.player.x;
    const prevY = this.player.y;

    this.moveWithSlide(dx, dy);

    const movedDist = Math.hypot(this.player.x - prevX, this.player.y - prevY);
    this.player.isMoving = movedDist > 0.08;

    // 7. Walk cycle & tile-aware footstep audio
    if (this.player.isMoving) {
      this.player.animDistance += movedDist * 0.115;
      const stepIndex = Math.floor(this.player.animDistance) % 4;
      const currentTile = this.getTileAt(this.player.x, this.player.y);

      if (stepIndex !== this.player.lastStepIndex) {
        this.player.lastStepIndex = stepIndex;
        if (stepIndex === 1 || stepIndex === 3) {
          gameAudio.playFootstep(currentTile, this.player.isSprinting);
          if (this.player.isSprinting || currentTile === TileType.SAND || currentTile === TileType.DIRT_PATH) {
            this.spawnDustParticle(this.player.x, this.player.y);
          }
        }
      }

      if (currentTile === TileType.TALL_GRASS) {
        this.player.grassSoundCooldown -= dt;
        if (this.player.grassSoundCooldown <= 0) {
          this.player.grassSoundCooldown = 0.22;
          this.spawnGrassParticle(this.player.x, this.player.y - 2);
        }
      }
    } else {
      this.player.animDistance = 0;
      this.player.lastStepIndex = 0;
    }
  }

  private moveWithSlide(dx: number, dy: number): void {
    const hw = 4.0;
    const hh = 2.8;

    // Move X
    if (Math.abs(dx) > 1e-5) {
      const nextX = this.player.x + dx;
      if (!this.collidesAt(nextX, this.player.y, hw, hh)) {
        this.player.x = nextX;
      } else {
        // Gentle corner-slide forgiveness along Y
        const nudge = 3.5;
        if (!this.collidesAt(nextX, this.player.y - nudge, hw, hh)) {
          this.player.y -= Math.min(Math.abs(dx), 1.4);
        } else if (!this.collidesAt(nextX, this.player.y + nudge, hw, hh)) {
          this.player.y += Math.min(Math.abs(dx), 1.4);
        } else {
          this.player.vx = 0;
        }
      }
    }

    // Move Y
    if (Math.abs(dy) > 1e-5) {
      const nextY = this.player.y + dy;
      if (!this.collidesAt(this.player.x, nextY, hw, hh)) {
        this.player.y = nextY;
      } else {
        // Gentle corner-slide forgiveness along X
        const nudge = 3.5;
        if (!this.collidesAt(this.player.x - nudge, nextY, hw, hh)) {
          this.player.x -= Math.min(Math.abs(dy), 1.4);
        } else if (!this.collidesAt(this.player.x + nudge, nextY, hw, hh)) {
          this.player.x += Math.min(Math.abs(dy), 1.4);
        } else {
          this.player.vy = 0;
        }
      }
    }

    // Clamp to world boundaries
    this.player.x = Math.max(TILE_SIZE * 3, Math.min(WORLD_PIXEL_WIDTH - TILE_SIZE * 3, this.player.x));
    this.player.y = Math.max(TILE_SIZE * 3, Math.min(WORLD_PIXEL_HEIGHT - TILE_SIZE * 3, this.player.y));
  }

  private collidesAt(px: number, py: number, hw: number, hh: number): boolean {
    const minX = px - hw;
    const maxX = px + hw;
    const minY = py - hh * 2;
    const maxY = py;

    const tx0 = Math.floor(minX / TILE_SIZE);
    const tx1 = Math.floor(maxX / TILE_SIZE);
    const ty0 = Math.floor(minY / TILE_SIZE);
    const ty1 = Math.floor(maxY / TILE_SIZE);

    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        if (tx < 0 || ty < 0 || tx >= MAP_WIDTH || ty >= MAP_HEIGHT) return true;
        if (this.world.solidTiles[ty * MAP_WIDTH + tx] === 1) {
          return true;
        }
      }
    }

    // Prop collision boxes (nearby props only)
    for (const prop of this.world.props) {
      if (!prop.collider) continue;
      if (Math.abs(prop.x - px) > 80 || Math.abs(prop.y - py) > 64) continue;
      const boxLeft = prop.x + prop.collider.offsetX;
      const boxTop = prop.y + prop.collider.offsetY;
      const boxRight = boxLeft + prop.collider.width;
      const boxBottom = boxTop + prop.collider.height;

      if (maxX > boxLeft && minX < boxRight && maxY > boxTop && minY < boxBottom) {
        return true;
      }
    }

    return false;
  }

  private updateCamera(dt: number, vx: number, vy: number): void {
    const mode: CameraMode = this.settings.cameraMode;
    const targetPlayerX = this.player.x;
    const targetPlayerY = this.player.y - 6; // Center slightly on torso

    if (mode === 'locked') {
      const follow = 1 - Math.exp(-26 * dt);
      this.camera.x += (targetPlayerX - this.camera.x) * follow;
      this.camera.y += (targetPlayerY - this.camera.y) * follow;
      this.camera.lookAheadX = 0;
      this.camera.lookAheadY = 0;
    } else if (mode === 'smooth') {
      const follow = 1 - Math.exp(-8.5 * dt);
      this.camera.x += (targetPlayerX - this.camera.x) * follow;
      this.camera.y += (targetPlayerY - this.camera.y) * follow;
      this.camera.lookAheadX *= Math.exp(-8 * dt);
      this.camera.lookAheadY *= Math.exp(-8 * dt);
    } else {
      // Dynamic Look-Ahead RPG camera
      const targetLookX = vx * 0.24;
      const targetLookY = vy * 0.24;
      const lookBlend = 1 - Math.exp(-4.8 * dt);
      this.camera.lookAheadX += (targetLookX - this.camera.lookAheadX) * lookBlend;
      this.camera.lookAheadY += (targetLookY - this.camera.lookAheadY) * lookBlend;

      const targetX = targetPlayerX + this.camera.lookAheadX;
      const targetY = targetPlayerY + this.camera.lookAheadY;
      const follow = 1 - Math.exp(-9.5 * dt);
      this.camera.x += (targetX - this.camera.x) * follow;
      this.camera.y += (targetY - this.camera.y) * follow;
    }

    this.clampCamera();
  }

  private clampCamera(): void {
    const zoom = this.camera.currentZoom;
    const halfViewW = this.canvas.width / (2 * zoom);
    const halfViewH = this.canvas.height / (2 * zoom);

    if (WORLD_PIXEL_WIDTH <= halfViewW * 2) {
      this.camera.x = WORLD_PIXEL_WIDTH / 2;
    } else {
      this.camera.x = Math.max(halfViewW, Math.min(WORLD_PIXEL_WIDTH - halfViewW, this.camera.x));
    }

    if (WORLD_PIXEL_HEIGHT <= halfViewH * 2) {
      this.camera.y = WORLD_PIXEL_HEIGHT / 2;
    } else {
      this.camera.y = Math.max(halfViewH, Math.min(WORLD_PIXEL_HEIGHT - halfViewH, this.camera.y));
    }
  }

  private updateNearestInteractable(): void {
    const npcDist = Math.hypot(this.npc.x - this.player.x, this.npc.y - this.player.y);
    this.nearestNpc = npcDist < 26;

    let best: WorldProp | null = null;
    let bestDist = 30;
    for (const prop of this.world.props) {
      if (!prop.interactTitle || !prop.interactLines) continue;
      const d = Math.hypot(prop.x - this.player.x, prop.y - 6 - (this.player.y - 4));
      if (d < bestDist) {
        bestDist = d;
        best = prop;
      }
    }
    this.nearestInteractable = this.nearestNpc && npcDist <= bestDist ? null : best;
  }

  private startNpcDialogue(): void {
    gameAudio.playDialogueBlip();
    this.dialogue = buildNpcDialogue(this.npc);
    this.pushHud(true);
  }

  public handleDialogueChoice(choiceId: string): void {
    gameAudio.playUiClick();
    if (choiceId === 'npc_share_loot') {
      const sharedGold = this.npc.gold;
      const sharedStones = this.npc.stones;
      this.npc.gold = 0;
      this.npc.stones = 0;
      if (sharedGold > 0) {
        this.gold += sharedGold;
        this.floatingTexts.push({
          x: this.player.x,
          y: this.player.y - 18,
          vy: -20,
          text: `+${sharedGold} Emas`,
          color: '#fde047',
          life: 0,
          maxLife: 0.9,
        });
      }
      if (sharedStones > 0) {
        this.inventoryCounts.slime_stone += sharedStones;
        this.floatingTexts.push({
          x: this.player.x,
          y: this.player.y - 25,
          vy: -20,
          text: `+${sharedStones} Batu Slime`,
          color: '#6ee7b7',
          life: 0,
          maxLife: 0.95,
        });
      }
      gameAudio.playCoinPickup();
      setNpcThought(this.npc, 'Ini buatmu!', 2.2, true);
      this.dialogue = null;
    }
    this.pushHud(true);
  }

  private startDialogue(prop: WorldProp): void {
    if (prop.type === PropType.RUNE_OBELISK && !prop.activated) {
      prop.activated = true;
      this.activatedRuneIds.add(prop.id);
      gameAudio.playRuneChime();
      this.camera.shakeMag = 2.0;
      this.spawnRuneBurst(prop.x, prop.y - 14);
    } else {
      gameAudio.playDialogueBlip();
    }

    this.dialogue = {
      title: prop.interactTitle ?? 'Objek',
      lines: prop.interactLines ?? [],
      lineIndex: 0,
    };
    this.pushHud(true);
  }

  private advanceDialogue(): void {
    if (!this.dialogue) return;
    gameAudio.playUiClick();
    if (this.dialogue.lineIndex + 1 < this.dialogue.lines.length) {
      this.dialogue = {
        ...this.dialogue,
        lineIndex: this.dialogue.lineIndex + 1,
      };
    } else {
      this.dialogue = null;
    }
    this.pushHud(true);
  }

  // =========================================================================
  // Particles
  // =========================================================================

  private spawnDustParticle(x: number, y: number): void {
    if (this.particles.length > 120) return;
    this.particles.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 2,
      vx: (Math.random() - 0.5) * 14,
      vy: -6 - Math.random() * 10,
      life: 0,
      maxLife: 0.28 + Math.random() * 0.14,
      size: 2,
      color: '#e6dcc5',
      alpha: 0.7,
    });
  }

  private spawnDustBurst(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 38,
        vy: -10 - Math.random() * 18,
        life: 0,
        maxLife: 0.34,
        size: 2.5,
        color: '#f3ebd8',
        alpha: 0.85,
      });
    }
  }

  private spawnGrassParticle(x: number, y: number): void {
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y - 2,
        vx: (Math.random() - 0.5) * 24,
        vy: -14 - Math.random() * 12,
        life: 0,
        maxLife: 0.35,
        size: 2,
        color: '#7bc767',
        alpha: 0.9,
      });
    }
  }

  private spawnRuneBurst(x: number, y: number): void {
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      const spd = 22 + Math.random() * 25;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 10,
        life: 0,
        maxLife: 0.65,
        size: 2.5,
        color: i % 2 === 0 ? '#34d399' : '#7dd3fc',
        alpha: 1,
      });
    }
  }

  private hitSlime(
    slime: SlimeEnemy,
    dx: number,
    dy: number,
    dist: number,
    damage = 1,
    attackAngle = 0,
    attacker: NpcCompanion | null = null
  ): void {
    slime.hp -= damage;
    slime.hitFlashTimer = 0.11;

    const nx = dist > 0.1 ? dx / dist : Math.cos(attackAngle);
    const ny = dist > 0.1 ? dy / dist : Math.sin(attackAngle);
    slime.vx = nx * 135;
    slime.vy = ny * 135;
    if (slime.state === 'windup' || slime.state === 'lunge') {
      slime.state = 'chase';
      slime.stateTimer = 0.45;
    }

    const nearPlayer = Math.hypot(slime.x - this.player.x, slime.y - this.player.y) < 165;
    if (!attacker) {
      this.hitstopTimer = slime.hp <= 0 ? 0.045 : 0.032;
      this.camera.shakeMag = slime.hp <= 0 ? 2.4 : 1.5;
    }

    if (nearPlayer) {
      this.floatingTexts.push({
        x: slime.x + (Math.random() - 0.5) * 4,
        y: slime.y - 12,
        vy: -26,
        text: damage > 1 ? `-${damage}!` : `-${damage}`,
        color: attacker ? '#f0abfc' : damage > 1 ? '#fde047' : '#ffffff',
        life: 0,
        maxLife: 0.55,
      });
    }

    const splashColor =
      slime.variant === 'king' ? '#c084fc' : slime.variant === 'blue' ? '#38bdf8' : '#34d399';
    for (let i = 0; i < (slime.hp <= 0 ? 14 : 6); i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 20 + Math.random() * 48;
      this.particles.push({
        x: slime.x,
        y: slime.y - 4,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 12,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.2,
        size: slime.hp <= 0 ? 2.8 : 2,
        color: i % 3 === 0 ? '#ffffff' : splashColor,
        alpha: 0.95,
      });
    }

    if (slime.hp <= 0) {
      slime.dead = true;
      slime.respawnTimer = 14;
      if (attacker) {
        attacker.slimesDefeated += 1;
        const expGain =
          slime.variant === 'king' ? 120 : slime.variant === 'blue' ? 45 : 25;
        awardNpcExperience(attacker, expGain);
        const innateSkill = getCharacterInnateSkill(attacker.characterId, attacker.rarity ?? 'Common', attacker.role ?? 'Ksatria');
        const healOnKill = innateSkill.effect.healOnKill ?? 0;
        if (healOnKill > 0 && attacker.hp < attacker.maxHp) {
          const restored = Math.min(healOnKill, attacker.maxHp - attacker.hp);
          attacker.hp += restored;
          if (nearPlayer && restored >= 0.1) {
            this.floatingTexts.push({ x: attacker.x, y: attacker.y - 27, vy: -22, text: `+${restored.toFixed(1)} HP`, color: '#6ee7b7', life: 0, maxLife: 0.7 });
          }
        }
        if (nearPlayer) {
          this.floatingTexts.push({
            x: attacker.x,
            y: attacker.y - 18,
            vy: -17,
            text: `+${expGain} EXP`,
            color: '#c4b5fd',
            life: 0,
            maxLife: 0.85,
          });
        }
      } else {
        this.slimesDefeated += 1;
      }
      this.spawnSlimeLoot(slime);
      if (nearPlayer) gameAudio.playSlimeDefeat();
      this.pushHud(true);
    } else if (nearPlayer) {
      gameAudio.playSlimeHit();
    }
  }

  private spawnSlimeLoot(slime: SlimeEnemy): void {
    const goldTotal =
      slime.variant === 'king'
        ? 15 + Math.floor(Math.random() * 8)
        : slime.variant === 'blue'
        ? 5 + Math.floor(Math.random() * 4)
        : 2 + Math.floor(Math.random() * 3);

    const coinDrops = slime.variant === 'king' ? 3 : slime.variant === 'blue' ? 2 : 1;
    let remainingGold = goldTotal;
    for (let i = 0; i < coinDrops; i++) {
      const amount =
        i === coinDrops - 1 ? remainingGold : Math.max(1, Math.floor(remainingGold / (coinDrops - i)));
      remainingGold -= amount;
      const angle = Math.random() * Math.PI * 2;
      const spd = 22 + Math.random() * 24;
      this.lootDrops.push({
        id: `loot_${++this.lootCounter}`,
        type: 'gold',
        amount,
        x: slime.x,
        y: slime.y - 2,
        z: 3,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        vz: 48 + Math.random() * 24,
        pickupDelay: 0.26,
        bobPhase: Math.random() * Math.PI * 2,
        life: 60,
      });
    }

    const stoneTotal =
      slime.variant === 'king'
        ? 3 + Math.floor(Math.random() * 2)
        : slime.variant === 'blue'
        ? 2
        : 1;
    const stoneDrops = slime.variant === 'green' ? 1 : 2;
    let remainingStones = stoneTotal;
    for (let i = 0; i < stoneDrops; i++) {
      const amount =
        i === stoneDrops - 1
          ? remainingStones
          : Math.max(1, Math.floor(remainingStones / (stoneDrops - i)));
      remainingStones -= amount;
      const angle = Math.random() * Math.PI * 2;
      const spd = 20 + Math.random() * 22;
      this.lootDrops.push({
        id: `loot_${++this.lootCounter}`,
        type: 'slime_stone',
        amount,
        x: slime.x,
        y: slime.y - 2,
        z: 4,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        vz: 54 + Math.random() * 22,
        pickupDelay: 0.3,
        bobPhase: Math.random() * Math.PI * 2,
        life: 60,
      });
    }
  }

  private updateLootDrops(dt: number): void {
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const drop = this.lootDrops[i];
      drop.life -= dt;
      if (drop.life <= 0) {
        this.lootDrops.splice(i, 1);
        continue;
      }

      if (drop.pickupDelay > 0) {
        drop.pickupDelay = Math.max(0, drop.pickupDelay - dt);
      }

      // Bounce physics
      drop.vz -= 210 * dt;
      drop.z += drop.vz * dt;
      if (drop.z <= 0) {
        drop.z = 0;
        if (Math.abs(drop.vz) > 18) {
          drop.vz = -drop.vz * 0.42;
        } else {
          drop.vz = 0;
        }
      }

      // Ground drag
      const drag = Math.exp(-6.5 * dt);
      drop.vx *= drag;
      drop.vy *= drag;

      // Move drop with collision check so loot doesn't fly into water/walls
      const nextX = drop.x + drop.vx * dt;
      if (!this.collidesAt(nextX, drop.y, 2.5, 2)) {
        drop.x = nextX;
      } else {
        drop.vx *= -0.4;
      }
      const nextY = drop.y + drop.vy * dt;
      if (!this.collidesAt(drop.x, nextY, 2.5, 2)) {
        drop.y = nextY;
      } else {
        drop.vy *= -0.4;
      }

      // Magnetic pull & pickup
      const dx = this.player.x - drop.x;
      const dy = this.player.y - 3 - drop.y;
      const dist = Math.hypot(dx, dy);

      if (drop.pickupDelay <= 0 && dist < 30) {
        const pullSpeed = 135;
        const inv = 1 / Math.max(0.01, dist);
        drop.x += dx * inv * pullSpeed * dt;
        drop.y += dy * inv * pullSpeed * dt;
      }

      if (drop.pickupDelay <= 0 && dist < 10) {
        if (drop.type === 'gold') {
          this.gold += drop.amount;
          gameAudio.playCoinPickup();
          this.floatingTexts.push({
            x: this.player.x,
            y: this.player.y - 18,
            vy: -20,
            text: `+${drop.amount} Emas`,
            color: '#fde047',
            life: 0,
            maxLife: 0.75,
          });
          for (let p = 0; p < 5; p++) {
            this.particles.push({
              x: drop.x,
              y: drop.y - 2,
              vx: (Math.random() - 0.5) * 28,
              vy: -12 - Math.random() * 14,
              life: 0,
              maxLife: 0.3,
              size: 1.8,
              color: '#fde047',
              alpha: 0.95,
            });
          }
        } else {
          this.inventoryCounts.slime_stone += drop.amount;
          gameAudio.playItemPickup();
          this.floatingTexts.push({
            x: this.player.x,
            y: this.player.y - 24,
            vy: -20,
            text: `+${drop.amount} Batu Slime`,
            color: '#6ee7b7',
            life: 0,
            maxLife: 0.85,
          });
          for (let p = 0; p < 6; p++) {
            this.particles.push({
              x: drop.x,
              y: drop.y - 2,
              vx: (Math.random() - 0.5) * 30,
              vy: -12 - Math.random() * 14,
              life: 0,
              maxLife: 0.34,
              size: 2,
              color: '#34d399',
              alpha: 0.95,
            });
          }
        }

        this.lootDrops.splice(i, 1);
        this.pushHud(true);
      }
    }
  }

  public openFacility(facility: FacilityType): void {
    this.activeFacility = facility;
    this.dialogue = null;
    gameAudio.playUiClick();
    this.onRequestFacilityChange(facility);
    this.pushHud(true);
  }

  public closeFacility(): void {
    this.activeFacility = null;
    gameAudio.playUiClick();
    this.onRequestFacilityChange(null);
    this.pushHud(true);
  }

  public healAtHospital(): boolean {
    const allies = [this.npc, ...this.recruits];
    const playerNeeds = this.player.hp < this.player.maxHp;
    const woundedAllies = allies.filter((ally) => ally.hp < ally.maxHp);
    if (!playerNeeds && woundedAllies.length === 0) return false;

    for (const ally of woundedAllies) ally.hp = ally.maxHp;
    this.player.hp = this.player.maxHp;
    gameAudio.playHealOrCraft();
    for (const ally of woundedAllies) setNpcThought(ally, 'Tubuh terasa segar lagi!', 2.4, true);

    const targets = [
      { x: this.player.x, y: this.player.y, show: playerNeeds },
      ...woundedAllies.map((ally) => ({ x: ally.x, y: ally.y, show: true })),
    ];
    for (const t of targets) {
      if (!t.show) continue;
      this.floatingTexts.push({
        x: t.x,
        y: t.y - 20,
        vy: -20,
        text: 'HP Penuh!',
        color: '#4ade80',
        life: 0,
        maxLife: 0.9,
      });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        this.particles.push({
          x: t.x,
          y: t.y - 6,
          vx: Math.cos(a) * 24,
          vy: Math.sin(a) * 16 - 10,
          life: 0,
          maxLife: 0.45,
          size: 2.2,
          color: i % 2 === 0 ? '#4ade80' : '#bbf7d0',
          alpha: 0.95,
        });
      }
    }

    this.pushHud(true);
    return true;
  }

  public recruitGacha(count: 1 | 5): RecruitSnapshot[] {
    const occupied = 1 + this.recruits.length;
    if (occupied + count > this.maxCompanions) return [];
    const cost = count === 5 ? 225 : 50;
    if (this.gold < cost) return [];

    this.gold -= cost;
    const results: RecruitSnapshot[] = [];
    for (let i = 0; i < count; i++) {
      const roll = Math.random() * 100;
      const existingAllies = [this.npc, ...this.recruits];
      const alreadyHasKuroha = existingAllies.some((ally) => ally.characterId === 'kuroha');
      const alreadyHasAkari = existingAllies.some((ally) => ally.characterId === 'akari');
      const isKuroha = !alreadyHasKuroha && roll < 1;
      const isAkari = !alreadyHasAkari && roll >= 1 && roll < 2;
      const isExclusiveRecruit = isKuroha || isAkari;
      const rarity: RecruitRarity =
        roll < 3 ? 'Legendary' : roll < 14 ? 'Epic' : roll < 42 ? 'Rare' : 'Common';
      const normalPool = GACHA_CHARACTER_ROSTER.filter((character) => character.rarity === rarity);
      const availablePool = normalPool.filter(
        (character) => !existingAllies.some((ally) => ally.characterId === character.id)
      );
      const pool = availablePool.length > 0 ? availablePool : normalPool;
      const selectedProfile = isExclusiveRecruit ? null : pool[Math.floor(Math.random() * pool.length)];
      const name = isKuroha ? 'Kuroha' : isAkari ? 'Akari' : selectedProfile?.name ?? `Petarung ${this.recruitCounter + 1}`;
      const role: RecruitRole = isExclusiveRecruit ? 'Ronin' : selectedProfile?.role ?? 'Ksatria';
      const characterId = isKuroha ? 'kuroha' : isAkari ? 'akari' : selectedProfile?.id ?? 'wanderer';

      const stats: Record<RecruitRarity, { hp: number; damage: number; weaponLevel: number }> = {
        Common: { hp: 5, damage: 1, weaponLevel: 1 },
        Rare: { hp: 7, damage: 2, weaponLevel: 2 },
        Epic: { hp: 9, damage: 3, weaponLevel: 3 },
        Legendary: { hp: 11, damage: 4, weaponLevel: 4 },
      };
      const base = stats[rarity];
      const hpBonus = role === 'Penjaga' ? 3 : role === 'Ksatria' ? 2 : 0;
      const damageBonus = role === 'Ronin' || role === 'Pemburu' ? 1 : 0;
      const ally = createAutonomousNpc();
      const id = `recruit_${++this.recruitCounter}`;
      ally.id = id;
      ally.name = name;
      ally.x = this.player.x + 20 + i * 7;
      ally.y = this.player.y + 16 + (i % 2) * 8;
      if (this.collidesAt(ally.x, ally.y, 4, 3)) {
        ally.x = this.npc.x + 18 + i * 5;
        ally.y = this.npc.y + 12;
      }
      const innateSkill = getCharacterInnateSkill(characterId, rarity, role);
      ally.maxHp = base.hp + hpBonus + (innateSkill.effect.maxHpBonus ?? 0);
      ally.hp = ally.maxHp;
      ally.weaponDamage = base.damage + damageBonus;
      ally.weaponLevel = base.weaponLevel;
      ally.weaponName = role === 'Pemburu' ? 'Keris Pemburu' : role === 'Penjaga' ? 'Pedang Penjaga' : role === 'Ronin' ? 'Katana Ronin' : 'Pedang Ksatria';
      ally.rarity = rarity;
      ally.role = role;
      ally.characterId = characterId;
      ally.spriteId = isKuroha ? 'kuroha' : isAkari ? 'akari' : undefined;
      ally.behaviorMode = 'autonomous';
      ally.brainState = 'explore';
      ally.currentGoalLabel = 'Jelajah Eldoria';
      ally.waypoints = [];
      ally.brainTimer = 0.25 + Math.random() * 1.2;
      ally.thoughtText = 'Aku akan menjelajah sendiri!';
      ally.inventoryCapacity = 20;
      ally.thoughtTimer = 3.2;
      ally.thoughtCooldown = 0;
      this.recruits.push(ally);
      results.push({
        id,
        name,
        rarity,
        role,
        spriteId: ally.spriteId,
        characterId: ally.characterId,
        skillPoints: ally.skillPoints,
        skillRanks: { ...ally.skillRanks },
        hp: ally.hp,
        maxHp: ally.maxHp,
        level: ally.level,
        xp: ally.xp,
        xpToNext: ally.xpToNext,
        gold: ally.gold,
        stones: ally.stones,
        inventoryCapacity: ally.inventoryCapacity,
        weaponLevel: ally.weaponLevel,
        weaponName: ally.weaponName,
        weaponDamage: ally.weaponDamage,
        slimesDefeated: ally.slimesDefeated,
        commandMode: ally.commandMode,
        armorLevel: ally.armorLevel,
        armorName: ally.armorName,
      });
    }

    gameAudio.playCoinsTrade();
    this.pushHud(true);
    return results;
  }

  public unlockCompanionSkill(memberId: string, pathId: import('./types').CompanionSkillPath): boolean {
    const ally = [this.npc, ...this.recruits].find((member) => member.id === memberId);
    const path = SKILL_PATHS.find((item) => item.id === pathId);
    if (!ally || !path || !canUnlockSkill(ally.level, ally.skillPoints, ally.skillRanks, path)) return false;

    const nextRank = ally.skillRanks[pathId] + 1;
    ally.skillRanks = { ...ally.skillRanks, [pathId]: nextRank };
    ally.skillPoints -= 1;

    if (pathId === 'guardian') {
      ally.maxHp += 2;
      ally.hp = Math.min(ally.maxHp, ally.hp + 2);
    } else if (pathId === 'scout') {
      ally.inventoryCapacity += 4;
    }

    setNpcThought(ally, `${path.nodes[nextRank - 1].name} dipelajari!`, 2.4, true);
    gameAudio.playHealOrCraft();
    this.pushHud(true);
    return true;
  }

  public upgradeNpcWeapon(): boolean {
    return this.upgradeCompanionWeapon('npc_hana');
  }

  public upgradeCompanionWeapon(memberId: string): boolean {
    const ally = [this.npc, ...this.recruits].find((member) => member.id === memberId);
    if (!ally || ally.weaponLevel >= WEAPON_TIERS.length) return false;
    const nextTier = getWeaponTier(ally.weaponLevel + 1);
    if (this.gold < nextTier.goldCost || this.inventoryCounts.slime_stone < nextTier.stoneCost) return false;
    this.gold -= nextTier.goldCost;
    this.inventoryCounts.slime_stone -= nextTier.stoneCost;
    ally.weaponLevel = nextTier.level;
    ally.weaponName = nextTier.name;
    ally.weaponDamage = nextTier.damage + (ally.role === 'Ronin' || ally.role === 'Pemburu' ? 1 : 0);
    gameAudio.playForgeHammer();
    setNpcThought(ally, `${nextTier.name} siap tempur!`, 2.6, true);
    this.floatingTexts.push({
      x: ally.x, y: ally.y - 24, vy: -22,
      text: `Lv.${nextTier.level} ${nextTier.name}`,
      color: '#fbbf24', life: 0, maxLife: 1.05,
    });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      this.particles.push({
        x: ally.x, y: ally.y - 8,
        vx: Math.cos(a) * 32, vy: Math.sin(a) * 20 - 12,
        life: 0, maxLife: 0.5, size: 2.3,
        color: i % 2 === 0 ? '#fbbf24' : '#fb923c', alpha: 0.95,
      });
    }
    this.pushHud(true);
    return true;
  }

  public upgradeCompanionArmor(memberId: string): boolean {
    const ally = [this.npc, ...this.recruits].find((member) => member.id === memberId);
    if (!ally || ally.armorLevel >= ARMOR_TIERS.length - 1) return false;
    const nextTier = getArmorTier(ally.armorLevel + 1);
    const currentTier = getArmorTier(ally.armorLevel);
    if (this.gold < nextTier.goldCost || this.inventoryCounts.slime_stone < nextTier.stoneCost) return false;
    this.gold -= nextTier.goldCost;
    this.inventoryCounts.slime_stone -= nextTier.stoneCost;
    const hpIncrease = nextTier.hpBonus - currentTier.hpBonus;
    ally.maxHp += hpIncrease;
    ally.hp = Math.min(ally.maxHp, ally.hp + hpIncrease);
    ally.armorLevel = nextTier.level;
    ally.armorName = nextTier.name;
    ally.armorDefense = nextTier.defense;
    setNpcThought(ally, `${nextTier.name} terpasang!`, 2.5, true);
    gameAudio.playForgeHammer();
    this.pushHud(true);
    return true;
  }

  public setCompanionCommand(memberId: string, mode: NpcCommandMode): void {
    const ally = [this.npc, ...this.recruits].find((member) => member.id === memberId);
    if (!ally) return;
    ally.commandMode = mode;
    ally.waypoints = [];
    ally.brainTimer = 0;
    if (mode === 'guard') {
      ally.orderX = ally.x;
      ally.orderY = ally.y;
      ally.brainState = 'guard_area';
      setNpcThought(ally, 'Aku akan menjaga posisi ini.', 2.5, true);
    } else {
      ally.brainState = 'explore';
      const message = mode === 'follow' ? 'Aku akan menjaga formasi!' : mode === 'hunt' ? 'Aku akan mencari monster!' : 'Aku akan menjelajah sendiri!';
      setNpcThought(ally, message, 2.5, true);
    }
    this.pushHud(true);
  }

  public depositBaseResources(): void {
    this.baseStorageGold += this.gold;
    this.baseStorageStones += this.inventoryCounts.slime_stone;
    this.gold = 0;
    this.inventoryCounts.slime_stone = 0;
    setNpcThought(this.npc, 'Gudang markas sudah terisi.', 2.3, true);
    this.pushHud(true);
  }

  public withdrawBaseResources(): void {
    this.gold += this.baseStorageGold;
    this.inventoryCounts.slime_stone += this.baseStorageStones;
    this.baseStorageGold = 0;
    this.baseStorageStones = 0;
    this.pushHud(true);
  }

  public upgradeBase(): boolean {
    if (this.baseLevel >= 3) return false;
    const goldCost = this.baseLevel === 1 ? 120 : 250;
    const stoneCost = this.baseLevel === 1 ? 12 : 25;
    if (this.baseStorageGold < goldCost || this.baseStorageStones < stoneCost) return false;
    this.baseStorageGold -= goldCost;
    this.baseStorageStones -= stoneCost;
    this.baseLevel += 1;
    setNpcThought(this.npc, `Markas naik ke Level ${this.baseLevel}!`, 3, true);
    this.floatingTexts.push({
      x: this.npc.x, y: this.npc.y - 28, vy: -20,
      text: `MARKAS Lv.${this.baseLevel}`, color: '#fbbf24', life: 0, maxLife: 1.4,
    });
    this.pushHud(true);
    return true;
  }

  public restAtBase(): void {
    this.player.hp = this.player.maxHp;
    for (const ally of [this.npc, ...this.recruits]) {
      ally.hp = ally.maxHp;
      ally.invulnTimer = 0.8;
      setNpcThought(ally, 'Istirahat di markas membuatku segar!', 2.2, true);
    }
    gameAudio.playHealOrCraft();
    this.pushHud(true);
  }

  public buyShopItem(itemId: 'slime_potion' | 'great_potion'): boolean {
    const offer = SHOP_POTION_OFFERS.find((o) => o.id === itemId);
    if (!offer || this.gold < offer.price) return false;

    this.gold -= offer.price;
    this.inventoryCounts[itemId] += 1;
    gameAudio.playCoinsTrade();
    this.pushHud(true);
    return true;
  }

  public sellSlimeStone(qty: number): boolean {
    const actual = Math.min(Math.max(0, Math.floor(qty)), this.inventoryCounts.slime_stone);
    if (actual <= 0) return false;

    this.inventoryCounts.slime_stone -= actual;
    this.gold += actual * SLIME_STONE_SELL_PRICE;
    gameAudio.playCoinsTrade();
    this.pushHud(true);
    return true;
  }

  public craftSlimePotion(): boolean {
    if (this.inventoryCounts.slime_stone < 3) return false;
    this.inventoryCounts.slime_stone -= 3;
    this.inventoryCounts.slime_potion += 1;
    gameAudio.playHealOrCraft();
    this.pushHud(true);
    return true;
  }

  public useInventoryItem(
    itemId: InventoryItemId,
    target: 'player' | 'npc' = 'player'
  ): boolean {
    if (itemId !== 'slime_potion' && itemId !== 'great_potion') return false;
    if (this.inventoryCounts[itemId] <= 0) return false;

    const unit = target === 'npc' ? this.npc : this.player;
    if (unit.hp >= unit.maxHp) return false;

    const healAmt = itemId === 'great_potion' ? unit.maxHp : 3;
    const prevHp = unit.hp;
    unit.hp = Math.min(unit.maxHp, unit.hp + healAmt);
    const gained = unit.hp - prevHp;

    this.inventoryCounts[itemId] -= 1;
    gameAudio.playHealOrCraft();
    if (target === 'npc') {
      setNpcThought(this.npc, 'Makasih ramuannya!', 2.2, true);
    }

    this.floatingTexts.push({
      x: unit.x,
      y: unit.y - 20,
      vy: -22,
      text: `+${gained} HP`,
      color: '#4ade80',
      life: 0,
      maxLife: 0.9,
    });
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      this.particles.push({
        x: unit.x,
        y: unit.y - 6,
        vx: Math.cos(angle) * 26,
        vy: Math.sin(angle) * 18 - 10,
        life: 0,
        maxLife: 0.48,
        size: 2.2,
        color: i % 2 === 0 ? '#4ade80' : '#bbf7d0',
        alpha: 0.95,
      });
    }
    this.pushHud(true);
    return true;
  }

  private findMonsterRespawnPosition(slime: SlimeEnemy): { x: number; y: number } {
    const tx = Math.floor(slime.spawnX / TILE_SIZE);
    const ty = Math.floor(slime.spawnY / TILE_SIZE);
    let bounds = { minX: 8, maxX: 44, minY: 8, maxY: 44 };
    if (tx >= 68 && ty < 55) bounds = { minX: 76, maxX: 101, minY: 14, maxY: 43 };
    else if (tx < 52 && ty >= 68) bounds = { minX: 8, maxX: 44, minY: 74, maxY: 101 };
    else if (tx >= 68 && ty >= 68) bounds = { minX: 76, maxX: 101, minY: 76, maxY: 101 };

    for (let attempt = 0; attempt < 32; attempt++) {
      const nextX = bounds.minX + Math.floor(Math.random() * (bounds.maxX - bounds.minX + 1));
      const nextY = bounds.minY + Math.floor(Math.random() * (bounds.maxY - bounds.minY + 1));
      const x = nextX * TILE_SIZE + TILE_SIZE / 2;
      const y = nextY * TILE_SIZE + TILE_SIZE / 2;
      if (this.collidesAt(x, y, slime.radius * 0.6, 2.5)) continue;
      const occupied = this.slimes.some((other) => other !== slime && !other.dead && Math.hypot(other.x - x, other.y - y) < 20);
      if (!occupied) return { x, y };
    }
    return { x: slime.spawnX, y: slime.spawnY };
  }

  private updateSlimes(dt: number): void {
    for (const slime of this.slimes) {
      if (slime.dead) {
        slime.respawnTimer -= dt;
        if (slime.respawnTimer <= 0) {
          slime.dead = false;
          slime.hp = slime.maxHp;
          const respawn = this.findMonsterRespawnPosition(slime);
          slime.spawnX = respawn.x;
          slime.spawnY = respawn.y;
          slime.x = respawn.x;
          slime.y = respawn.y;
          slime.vx = 0;
          slime.vy = 0;
          slime.state = 'patrol';
          slime.stateTimer = 0.8;
        }
        continue;
      }

      if (slime.hitFlashTimer > 0) {
        slime.hitFlashTimer = Math.max(0, slime.hitFlashTimer - dt);
      }

      const dxToPlayer = this.player.x - slime.x;
      const dyToPlayer = this.player.y - slime.y;
      const distToPlayer = Math.hypot(dxToPlayer, dyToPlayer);
      let dxTarget = dxToPlayer;
      let dyTarget = dyToPlayer;
      let distTarget = distToPlayer;
      for (const ally of [this.npc, ...this.recruits]) {
        if (ally.hp <= 0) continue;
        const dx = ally.x - slime.x;
        const dy = ally.y - slime.y;
        const dist = Math.hypot(dx, dy);
        if (dist < distTarget && dist < 95) {
          dxTarget = dx;
          dyTarget = dy;
          distTarget = dist;
        }
      }
      const distToSpawn = Math.hypot(slime.spawnX - slime.x, slime.spawnY - slime.y);

      slime.stateTimer -= dt;

      if (slime.state === 'patrol') {
        if (distTarget < 88 && distToSpawn < 140) {
          slime.state = 'chase';
          slime.stateTimer = 0.6;
        } else if (slime.stateTimer <= 0) {
          if (distToSpawn > 55) {
            slime.patrolAngle = Math.atan2(slime.spawnY - slime.y, slime.spawnX - slime.x);
          } else {
            slime.patrolAngle += (Math.random() - 0.5) * 2.4;
          }
          slime.vx = Math.cos(slime.patrolAngle) * 26;
          slime.vy = Math.sin(slime.patrolAngle) * 26;
          slime.stateTimer = 1.1 + Math.random() * 1.1;
        }
      } else if (slime.state === 'chase') {
        if (distTarget > 135 || distToSpawn > 165) {
          slime.state = 'patrol';
          slime.stateTimer = 0.8;
        } else if (distTarget < 32 && slime.stateTimer <= 0) {
          // Telegraph lunge windup
          slime.state = 'windup';
          slime.stateTimer = 0.42;
          const inv = 1 / Math.max(0.01, distTarget);
          slime.lungeDirX = dxTarget * inv;
          slime.lungeDirY = dyTarget * inv;
        } else {
          const hopSpeed = slime.variant === 'king' ? 34 : 42;
          const inv = 1 / Math.max(0.01, distTarget);
          slime.vx += (dxTarget * inv * hopSpeed - slime.vx) * (1 - Math.exp(-8 * dt));
          slime.vy += (dyTarget * inv * hopSpeed - slime.vy) * (1 - Math.exp(-8 * dt));
        }
      } else if (slime.state === 'windup') {
        slime.vx *= Math.exp(-16 * dt);
        slime.vy *= Math.exp(-16 * dt);
        if (slime.stateTimer <= 0) {
          slime.state = 'lunge';
          slime.stateTimer = 0.24;
          const lungeSpeed = slime.variant === 'king' ? 128 : 118;
          slime.vx = slime.lungeDirX * lungeSpeed;
          slime.vy = slime.lungeDirY * lungeSpeed;
        }
      } else if (slime.state === 'lunge') {
        if (slime.stateTimer <= 0) {
          slime.state = 'chase';
          slime.stateTimer = 0.9;
        }
      }

      // Apply friction & advance slime position with tile/prop collision
      if (slime.state === 'patrol') {
        slime.vx *= Math.exp(-2.8 * dt);
        slime.vy *= Math.exp(-2.8 * dt);
      }

      const stepX = slime.vx * dt;
      const stepY = slime.vy * dt;
      if (!this.collidesAt(slime.x + stepX, slime.y, slime.radius * 0.6, 2.5)) {
        slime.x += stepX;
      } else {
        slime.vx *= -0.4;
      }
      if (!this.collidesAt(slime.x, slime.y + stepY, slime.radius * 0.6, 2.5)) {
        slime.y += stepY;
      } else {
        slime.vy *= -0.4;
      }

      const moveSpd = Math.hypot(slime.vx, slime.vy);
      if (moveSpd > 6) {
        slime.hopPhase += dt * (moveSpd * 0.04);
      }

      // Monster contact damage can hit any member of the active party.
      for (const ally of [this.npc, ...this.recruits]) {
        const dxToAlly = ally.x - slime.x;
        const dyToAlly = ally.y - slime.y;
        const distToAlly = Math.hypot(dxToAlly, dyToAlly);
        if (
          ally.hp <= 0 ||
          ally.invulnTimer > 0 ||
          ally.dashTimer > 0 ||
          distToAlly >= slime.radius + 5
        ) continue;

        const innateSkill = getCharacterInnateSkill(ally.characterId, ally.rarity ?? 'Common', ally.role ?? 'Ksatria');
        const incomingDamage = Math.max(0.15, 1 - ally.armorDefense - ally.skillRanks.guardian * 0.08 - (innateSkill.effect.damageReduction ?? 0));
        ally.hp = Math.max(0, ally.hp - incomingDamage);
        ally.invulnTimer = 0.95;
        const kInv = 1 / Math.max(0.01, distToAlly);
        ally.vx = dxToAlly * kInv * 115;
        ally.vy = dyToAlly * kInv * 115;
        if (distToPlayer < 165) {
          this.floatingTexts.push({
            x: ally.x,
            y: ally.y - 20,
            vy: -20,
            text: '-1',
            color: '#f87171',
            life: 0,
            maxLife: 0.55,
          });
        }
        if (ally.hp <= 0) {
          // A downed companion retreats to the village and recovers before rejoining.
          ally.x = 57 * TILE_SIZE + 8;
          ally.y = 61 * TILE_SIZE + 8;
          ally.hp = Math.max(1, Math.ceil(ally.maxHp * 0.4));
          ally.waypoints = [];
          ally.brainState = 'rest';
          setNpcThought(ally, 'Mundur untuk memulihkan diri...', 2.5, true);
        }
        this.pushHud(true);
      }

      // Check player contact damage (dash grants brief i-frames)
      if (
        this.player.invulnTimer <= 0 &&
        this.player.dashTimer <= 0 &&
        Math.hypot(this.player.x - slime.x, this.player.y - slime.y) < slime.radius + 5
      ) {
        this.player.hp = Math.max(0, this.player.hp - 1);
        this.player.invulnTimer = 0.95;
        this.damageFlashAlpha = 0.45;
        this.camera.shakeMag = 2.6;
        const kInv = 1 / Math.max(0.01, distToPlayer);
        this.player.vx = dxToPlayer * kInv * 130;
        this.player.vy = dyToPlayer * kInv * 130;
        gameAudio.playPlayerHurt();
        this.pushHud(true);

        if (this.player.hp <= 0) {
          this.gameState = 'GAME_OVER';
          this.heldKeys.clear();
          this.onGameOver();
          return;
        }
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life += dt;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  // =========================================================================
  // Rendering
  // =========================================================================

  private render(): void {
    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const zoom = this.camera.currentZoom;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0e1512';
    ctx.fillRect(0, 0, cw, ch);

    const shakeX = this.camera.shakeMag > 0 ? (Math.random() - 0.5) * this.camera.shakeMag * 2 : 0;
    const shakeY = this.camera.shakeMag > 0 ? (Math.random() - 0.5) * this.camera.shakeMag * 2 : 0;

    const originX = cw * 0.5 - (this.camera.x + shakeX) * zoom;
    const originY = ch * 0.5 - (this.camera.y + shakeY) * zoom;

    const viewLeftWorld = -originX / zoom;
    const viewTopWorld = -originY / zoom;
    const viewRightWorld = viewLeftWorld + cw / zoom;
    const viewBottomWorld = viewTopWorld + ch / zoom;

    const startTx = Math.max(0, Math.floor(viewLeftWorld / TILE_SIZE) - 1);
    const endTx = Math.min(MAP_WIDTH - 1, Math.ceil(viewRightWorld / TILE_SIZE) + 1);
    const startTy = Math.max(0, Math.floor(viewTopWorld / TILE_SIZE) - 1);
    const endTy = Math.min(MAP_HEIGHT - 1, Math.ceil(viewBottomWorld / TILE_SIZE) + 1);

    // 1. Tilemap Layer (seam-free integer boundary math + smooth high-res tile filtering)
    const scaledTile = TILE_SIZE * zoom;
    if (this.tileset.isHiResReady()) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    }
    for (let ty = startTy; ty <= endTy; ty++) {
      const py0 = Math.floor(originY + ty * scaledTile);
      const py1 = Math.floor(originY + (ty + 1) * scaledTile);
      const dh = py1 - py0;

      for (let tx = startTx; tx <= endTx; tx++) {
        const px0 = Math.floor(originX + tx * scaledTile);
        const px1 = Math.floor(originX + (tx + 1) * scaledTile);
        const dw = px1 - px0;

        const i = ty * MAP_WIDTH + tx;
        const tileType = this.world.tiles[i] as TileType;
        const variant = this.world.variants[i];
        const tileCanvas = this.tileset.getTile(tileType, variant, this.elapsedTime, tx, ty);
        ctx.drawImage(tileCanvas, px0, py0, dw, dh);
      }
    }
    ctx.imageSmoothingEnabled = false;

    // 2. World-space Y-Sorted Props + Player + Particles
    ctx.save();
    ctx.translate(originX, originY);
    ctx.scale(zoom, zoom);
    ctx.imageSmoothingEnabled = false;

    const visibleProps: WorldProp[] = [];
    for (const prop of this.world.props) {
      if (
        prop.x >= viewLeftWorld - 72 &&
        prop.x <= viewRightWorld + 72 &&
        prop.y >= viewTopWorld - 24 &&
        prop.y <= viewBottomWorld + 115
      ) {
        visibleProps.push(prop);
      }
    }

    // Sort by foot Y coordinate so player, NPC, slimes, loot, and props occlude naturally
    type RenderItem =
      | { kind: 'prop'; y: number; prop: WorldProp }
      | { kind: 'slime'; y: number; slime: SlimeEnemy }
      | { kind: 'loot'; y: number; drop: WorldLootDrop }
      | { kind: 'npc'; y: number; npc: NpcCompanion }
      | { kind: 'player'; y: number };

    const queue: RenderItem[] = visibleProps.map((prop) => ({ kind: 'prop', y: prop.y, prop }));
    for (const slime of this.slimes) {
      if (
        !slime.dead &&
        slime.x >= viewLeftWorld - 24 &&
        slime.x <= viewRightWorld + 24 &&
        slime.y >= viewTopWorld - 24 &&
        slime.y <= viewBottomWorld + 24
      ) {
        queue.push({ kind: 'slime', y: slime.y, slime });
      }
    }
    for (const drop of this.lootDrops) {
      if (
        drop.x >= viewLeftWorld - 16 &&
        drop.x <= viewRightWorld + 16 &&
        drop.y >= viewTopWorld - 16 &&
        drop.y <= viewBottomWorld + 16
      ) {
        queue.push({ kind: 'loot', y: drop.y, drop });
      }
    }
    for (const ally of [this.npc, ...this.recruits]) {
      if (
        ally.x >= viewLeftWorld - 32 &&
        ally.x <= viewRightWorld + 32 &&
        ally.y >= viewTopWorld - 32 &&
        ally.y <= viewBottomWorld + 32
      ) {
        queue.push({ kind: 'npc', y: ally.y, npc: ally });
      }
    }
    if (this.gameState !== 'TITLE_MENU') {
      queue.push({ kind: 'player', y: this.player.y });
    }
    queue.sort((a, b) => a.y - b.y);

    for (const item of queue) {
      if (item.kind === 'prop') {
        this.tileset.drawProp(ctx, item.prop, this.elapsedTime);
        // Subtle floating indicator above nearest interactable
        if (this.gameState === 'PLAYING' && this.nearestInteractable?.id === item.prop.id && !this.dialogue) {
          const bob = Math.sin(this.elapsedTime * 6) * 1.5;
          ctx.fillStyle = '#0f1713';
          ctx.fillRect(item.prop.x - 4, item.prop.y - 35 + bob, 8, 8);
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(item.prop.x - 3, item.prop.y - 34 + bob, 6, 6);
          ctx.fillStyle = '#0f1713';
          ctx.fillRect(item.prop.x - 1, item.prop.y - 33 + bob, 2, 2);
          ctx.fillRect(item.prop.x - 1, item.prop.y - 30 + bob, 2, 1);
        }
      } else if (item.kind === 'slime') {
        drawSlime(ctx, item.slime, this.player.x, this.player.y, this.elapsedTime);
      } else if (item.kind === 'loot') {
        this.drawLootDrop(ctx, item.drop);
      } else if (item.kind === 'npc') {
        this.drawNpc(ctx, item.npc);
        if (item.npc.attackTimer > 0) {
          this.drawKatanaSlashFor(
            ctx,
            item.npc.x,
            item.npc.y - 6,
            item.npc.attackTimer,
            item.npc.attackAngle,
            item.npc.attackSwingDir,
            getWeaponTier(item.npc.weaponLevel).slashColor
          );
        }
        drawNpcThoughtBubble(ctx, item.npc, this.elapsedTime);
      } else {
        this.drawPlayer(ctx);
        if (this.player.attackTimer > 0) {
          this.drawKatanaSlashFor(
            ctx,
            this.player.x,
            this.player.y - 6,
            this.player.attackTimer,
            this.player.attackAngle,
            this.player.attackSwingDir,
            '#fbbf24'
          );
        }
      }
    }

    // 3. Dust, grass, slime splash & rune burst particles
    for (const p of this.particles) {
      const progress = p.life / p.maxLife;
      ctx.globalAlpha = p.alpha * (1 - progress);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // 3b. Floating pixel damage popups
    if (this.floatingTexts.length > 0) {
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      for (const ft of this.floatingTexts) {
        const progress = ft.life / ft.maxLife;
        ctx.globalAlpha = 1 - progress * progress;
        ctx.fillStyle = '#090d0b';
        ctx.fillText(ft.text, ft.x + 0.6, ft.y + 0.6);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;
    }

    // 4. Ambient floating fireflies / pollen motes
    for (const f of this.ambientFireflies) {
      const fx = f.x + Math.sin(this.elapsedTime * f.speed + f.phase) * 14;
      const fy = f.y + Math.cos(this.elapsedTime * f.speed * 0.8 + f.phase) * 10;
      if (fx < viewLeftWorld || fx > viewRightWorld || fy < viewTopWorld || fy > viewBottomWorld) continue;
      const pulse = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(this.elapsedTime * 2.4 + f.phase));
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(fx, fy, 1.5, 1.5);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // 5. Subtle warm edge vignette (keeps center 90% crystal clear)
    const grad = ctx.createRadialGradient(
      cw * 0.5,
      ch * 0.5,
      Math.min(cw, ch) * 0.38,
      cw * 0.5,
      ch * 0.5,
      Math.max(cw, ch) * 0.72
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(8, 14, 11, 0.42)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    if (this.damageFlashAlpha > 0.01) {
      ctx.fillStyle = `rgba(220, 38, 38, ${this.damageFlashAlpha * 0.35})`;
      ctx.fillRect(0, 0, cw, ch);
    }

    // 6. Render minimap if mounted
    this.renderMinimap();
  }

  private drawLootDrop(ctx: CanvasRenderingContext2D, drop: WorldLootDrop): void {
    const hover = drop.z <= 0.1 ? Math.sin(this.elapsedTime * 4.5 + drop.bobPhase) * 1.0 : 0;
    const drawX = Math.round(drop.x);
    const drawY = Math.round(drop.y - drop.z - hover);

    // Blink gently before expiring
    if (drop.life < 6 && Math.floor(drop.life * 8) % 2 === 1) return;

    // Ground shadow
    ctx.fillStyle = 'rgba(10, 18, 12, 0.34)';
    ctx.fillRect(drawX - 3, Math.round(drop.y) - 1, 6, 2);

    if (drop.type === 'gold') {
      // Spinning 8-bit gold coin
      const spin = Math.abs(Math.cos(this.elapsedTime * 5.2 + drop.bobPhase));
      const w = spin < 0.32 ? 2 : spin < 0.65 ? 4 : 6;
      const hx = Math.floor(w / 2);

      // Dark outline
      ctx.fillStyle = '#78350f';
      ctx.fillRect(drawX - hx - 1, drawY - 7, w + 2, 7);
      // Coin body
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(drawX - hx, drawY - 6, w, 5);
      // Inner highlight
      ctx.fillStyle = '#fde047';
      ctx.fillRect(drawX - Math.max(0, hx - 1), drawY - 5, Math.max(1, w - 2), 3);
      if (w >= 4) {
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(drawX - hx, drawY - 6, 1, 1);
      }
    } else {
      // Faceted Batu Slime crystal
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(drawX - 3, drawY - 7, 6, 7);
      ctx.fillRect(drawX - 2, drawY - 8, 4, 9);

      ctx.fillStyle = '#10b981';
      ctx.fillRect(drawX - 2, drawY - 7, 4, 7);
      ctx.fillRect(drawX - 3, drawY - 6, 6, 5);

      ctx.fillStyle = '#6ee7b7';
      ctx.fillRect(drawX - 2, drawY - 6, 2, 4);

      ctx.fillStyle = '#ecfdf5';
      ctx.fillRect(drawX - 1, drawY - 6, 1, 2);
    }
  }

  private drawKatanaSlashFor(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    attackTimer: number,
    baseAngle: number,
    swingDir: number,
    trailColor: string
  ): void {
    const progress = 1 - attackTimer / 0.16;
    const arcSpan = 2.3;
    const startA = baseAngle - (arcSpan * 0.5) * swingDir;
    const endA = startA + arcSpan * Math.min(1, progress * 1.35) * swingDir;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = 1 - progress * 0.55;

    ctx.strokeStyle = trailColor;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 18, Math.min(startA, endA), Math.max(startA, endA));
    ctx.stroke();

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 20, Math.min(startA, endA), Math.max(startA, endA));
    ctx.stroke();

    const bx = Math.cos(endA) * 21;
    const by = Math.sin(endA) * 21;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(endA) * 7, Math.sin(endA) * 7);
    ctx.lineTo(bx, by);
    ctx.stroke();

    ctx.restore();
  }

  private drawNpc(ctx: CanvasRenderingContext2D, npc: NpcCompanion): void {
    const atlasSheet = npc.characterId
      ? this.characterSpriteSheets.get(npc.characterId)
      : undefined;
    const sheet = npc.spriteId === 'kuroha'
      ? this.kurohaSpriteSheet
      : npc.spriteId === 'akari'
        ? this.akariSpriteSheet
        : atlasSheet ?? this.npcSpriteSheet;
    const nx = npc.x;
    const ny = npc.y;

    ctx.fillStyle = 'rgba(10, 18, 12, 0.36)';
    ctx.fillRect(Math.round(nx - 5), Math.round(ny - 2), 10, 3);

    const row = sheet.rowMap[npc.facing] ?? 0;
    const col = npc.isMoving ? Math.floor(npc.animDistance) % sheet.cols : 0;
    const isHiRes = Boolean(atlasSheet) || npc.spriteId === 'akari' || sheet.frameHeight > 64;
    const drawH = isHiRes ? 24 : 16;
    const drawW = (sheet.frameWidth / sheet.frameHeight) * drawH;
    const idleBreath = !npc.isMoving ? Math.sin(this.elapsedTime * 3.1 + 1.2) * 0.024 : 0;
    const blinkHidden = npc.invulnTimer > 0 && Math.floor(npc.invulnTimer * 18) % 2 === 1;

    if (npc.id !== 'npc_hana') {
      const rarityColor =
        npc.rarity === 'Legendary' ? '#fbbf24' :
        npc.rarity === 'Epic' ? '#c084fc' :
        npc.rarity === 'Rare' ? '#38bdf8' : '#94a3b8';
      ctx.fillStyle = rarityColor;
      ctx.fillRect(Math.round(nx - 2), Math.round(ny - 29), 4, 2);
      ctx.font = '5px monospace';
      ctx.textAlign = 'center';
      const shortName = npc.name.split(' ')[0];
      const labelWidth = Math.max(10, ctx.measureText(shortName).width + 4);
      ctx.fillStyle = 'rgba(7, 12, 9, 0.82)';
      ctx.fillRect(Math.round(nx - labelWidth / 2), Math.round(ny - 37), labelWidth, 6);
      ctx.fillStyle = rarityColor;
      ctx.fillText(shortName, Math.round(nx), Math.round(ny - 32));
    }

    if (!blinkHidden) {
      ctx.save();
      ctx.translate(nx, ny);
      ctx.scale(npc.squashX - idleBreath, npc.squashY + idleBreath);
      if (isHiRes) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
      }
      ctx.drawImage(
        sheet.source,
        col * sheet.frameWidth,
        row * sheet.frameHeight,
        sheet.frameWidth,
        sheet.frameHeight,
        -drawW * 0.5,
        -drawH + 1,
        drawW,
        drawH
      );
      ctx.restore();
      ctx.imageSmoothingEnabled = false;
    }

    if (npc.hp < npc.maxHp) {
      const bw = 12;
      ctx.fillStyle = '#090d0b';
      ctx.fillRect(Math.round(nx - bw / 2 - 1), Math.round(ny - 26), bw + 2, 3);
      ctx.fillStyle = npc.id === 'npc_hana' ? '#d946ef' : '#34d399';
      ctx.fillRect(
        Math.round(nx - bw / 2),
        Math.round(ny - 25),
        Math.round((bw * npc.hp) / npc.maxHp),
        1
      );
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const sheet = this.spriteSheet;
    const px = this.player.x;
    const py = this.player.y;

    // Soft pixel shadow under character feet
    ctx.fillStyle = 'rgba(10, 18, 12, 0.36)';
    ctx.fillRect(Math.round(px - 5), Math.round(py - 2), 10, 3);

    // Frame selection
    const row = sheet.rowMap[this.player.facing] ?? 0;
    let col = 0;
    if (this.player.isMoving) {
      if (sheet.cols === 3) {
        // RPG Maker 3-col sequence: [1 (idle), 0, 1, 2]
        const seq = [1, 0, 1, 2];
        col = seq[Math.floor(this.player.animDistance) % 4];
      } else {
        col = Math.floor(this.player.animDistance) % sheet.cols;
      }
    } else if (sheet.cols === 3) {
      col = 1;
    }

    // Normalize rendered character height to world units regardless of custom sheet pixel size
    const isHiRes = sheet.frameHeight > 64;
    const drawH = isHiRes ? 22 : 16;
    const drawW = (sheet.frameWidth / sheet.frameHeight) * drawH;

    // Subtle idle breathing pulse when standing still, and blink during i-frames
    const idleBreath = !this.player.isMoving ? Math.sin(this.elapsedTime * 3.2) * 0.025 : 0;
    const blinkHidden =
      this.player.invulnTimer > 0 && Math.floor(this.player.invulnTimer * 18) % 2 === 1;

    if (!blinkHidden) {
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(this.player.squashX - idleBreath, this.player.squashY + idleBreath);
      if (isHiRes) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
      }
      ctx.drawImage(
        sheet.source,
        col * sheet.frameWidth,
        row * sheet.frameHeight,
        sheet.frameWidth,
        sheet.frameHeight,
        -drawW * 0.5,
        -drawH + 1,
        drawW,
        drawH
      );
      ctx.restore();
      ctx.imageSmoothingEnabled = false;
    }
  }

  // =========================================================================
  // Minimap
  // =========================================================================

  private bakeMinimapTerrain(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = MAP_WIDTH;
    c.height = MAP_HEIGHT;
    const mctx = c.getContext('2d')!;
    const colorMap: Record<TileType, string> = {
      [TileType.GRASS]: '#648552',
      [TileType.MEADOW]: '#72945d',
      [TileType.TALL_GRASS]: '#4e7041',
      [TileType.FOREST_FLOOR]: '#3d5938',
      [TileType.DIRT_PATH]: '#b58756',
      [TileType.COBBLESTONE]: '#78808a',
      [TileType.SAND]: '#d6be8b',
      [TileType.WATER]: '#5aa8bd',
      [TileType.DEEP_WATER]: '#326f8f',
      [TileType.WOOD_BRIDGE]: '#8f5d34',
      [TileType.STONE_RUIN]: '#768276',
      [TileType.CLIFF_ROCK]: '#41464f',
      [TileType.ROYAL_PAVING]: '#dfd9cc',
      [TileType.ROYAL_CARPET]: '#962230',
      [TileType.STONE_BRIDGE]: '#9fa4ad',
    };

    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const t = this.world.tiles[y * MAP_WIDTH + x] as TileType;
        mctx.fillStyle = colorMap[t] || '#4b8c47';
        mctx.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }

  private renderMinimap(): void {
    if (!this.minimapCanvas) return;
    const mctx = this.minimapCanvas.getContext('2d');
    if (!mctx) return;

    const mw = this.minimapCanvas.width;
    const mh = this.minimapCanvas.height;
    mctx.imageSmoothingEnabled = false;
    mctx.drawImage(this.minimapBase, 0, 0, mw, mh);

    // Draw Kingdom Citadel & Rune Obelisks
    const scaleX = mw / WORLD_PIXEL_WIDTH;
    const scaleY = mh / WORLD_PIXEL_HEIGHT;
    for (const prop of this.world.props) {
      if (prop.type === PropType.CASTLE_KEEP) {
        mctx.fillStyle = '#d4a74a';
        mctx.fillRect(Math.round(prop.x * scaleX) - 3, Math.round(prop.y * scaleY) - 2, 6, 4);
      } else if (prop.type === PropType.RUNE_OBELISK) {
        mctx.fillStyle = prop.activated ? '#34d399' : '#38bdf8';
        mctx.fillRect(Math.round(prop.x * scaleX) - 1, Math.round(prop.y * scaleY) - 1, 3, 3);
      } else if (prop.type === PropType.HOSPITAL) {
        mctx.fillStyle = '#ef4444';
        mctx.fillRect(Math.round(prop.x * scaleX) - 2, Math.round(prop.y * scaleY) - 2, 4, 3);
      } else if (prop.type === PropType.BLACKSMITH) {
        mctx.fillStyle = '#fb923c';
        mctx.fillRect(Math.round(prop.x * scaleX) - 2, Math.round(prop.y * scaleY) - 2, 4, 3);
      } else if (prop.type === PropType.ITEM_SHOP) {
        mctx.fillStyle = '#34d399';
        mctx.fillRect(Math.round(prop.x * scaleX) - 2, Math.round(prop.y * scaleY) - 2, 4, 3);
      }
    }

    // Draw live Slimes in top-left forest on minimap
    for (const slime of this.slimes) {
      if (slime.dead) continue;
      mctx.fillStyle = slime.variant === 'king' ? '#c084fc' : '#f87171';
      mctx.fillRect(Math.round(slime.x * scaleX) - 1, Math.round(slime.y * scaleY) - 1, 2, 2);
    }

    // Draw viewport frame
    const zoom = this.camera.currentZoom;
    const vw = (this.canvas.width / zoom) * scaleX;
    const vh = (this.canvas.height / zoom) * scaleY;
    const vx = (this.camera.x * scaleX) - vw * 0.5;
    const vy = (this.camera.y * scaleY) - vh * 0.5;
    mctx.strokeStyle = 'rgba(244, 241, 232, 0.55)';
    mctx.lineWidth = 1;
    mctx.strokeRect(vx, vy, vw, vh);

    // Draw the whole party on the minimap
    for (const ally of [this.npc, ...this.recruits]) {
      const nx = ally.x * scaleX;
      const ny = ally.y * scaleY;
      mctx.fillStyle = '#111827';
      mctx.fillRect(nx - 2, ny - 2, 4, 4);
      mctx.fillStyle = ally.id === 'npc_hana' ? '#e879f9' : '#34d399';
      mctx.fillRect(nx - 1, ny - 1, 2.5, 2.5);
    }

    // Draw Player marker
    const px = this.player.x * scaleX;
    const py = this.player.y * scaleY;
    mctx.fillStyle = '#111827';
    mctx.fillRect(px - 2.5, py - 2.5, 5, 5);
    mctx.fillStyle = '#fbbf24';
    mctx.fillRect(px - 1.5, py - 1.5, 3, 3);
  }

  // =========================================================================
  // Helpers & HUD Sync
  // =========================================================================

  private getTileAt(px: number, py: number): TileType {
    const tx = Math.max(0, Math.min(MAP_WIDTH - 1, Math.floor(px / TILE_SIZE)));
    const ty = Math.max(0, Math.min(MAP_HEIGHT - 1, Math.floor(py / TILE_SIZE)));
    return this.world.tiles[ty * MAP_WIDTH + tx] as TileType;
  }

  private facingToVec(dir: Direction): { x: number; y: number } {
    switch (dir) {
      case 'up':
        return { x: 0, y: -1 };
      case 'down':
        return { x: 0, y: 1 };
      case 'left':
        return { x: -1, y: 0 };
      case 'right':
        return { x: 1, y: 0 };
    }
  }

  private pushHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 70) return;

    const tileX = Math.floor(this.player.x / TILE_SIZE);
    const tileY = Math.floor(this.player.y / TILE_SIZE);
    const regionName = getRegionName(tileX, tileY);
    const staminaInt = Math.round(this.player.stamina);
    const prompt = this.nearestNpc
      ? 'Bicara dengan Hana'
      : this.nearestInteractable?.interactTitle ?? null;
    const npcBrainLabel = getNpcBrainLabel(this.npc);
    const partySignature = [this.npc, ...this.recruits].map((ally) => `${ally.id}:${ally.hp}:${ally.slimesDefeated}:${ally.commandMode}:${ally.armorLevel}:${ally.weaponLevel}`).join(',');
    const baseSignature = `${this.baseLevel}:${this.baseStorageGold}:${this.baseStorageStones}`;

    const signature = [
      regionName,
      tileX,
      tileY,
      this.player.hp,
      staminaInt,
      this.player.isSprinting ? 1 : 0,
      this.player.facing,
      this.settings.cameraMode,
      this.settings.zoom,
      this.settings.moveSpeedScale,
      prompt ?? '',
      this.dialogue ? `${this.dialogue.title}:${this.dialogue.lineIndex}` : '',
      this.activeFacility ?? '',
      this.activatedRuneIds.size,
      this.slimesDefeated,
      this.gold,
      this.inventoryCounts.slime_stone,
      this.inventoryCounts.slime_potion,
      this.inventoryCounts.great_potion,
      this.npc.hp,
      this.npc.slimesDefeated,
      partySignature,
      this.npc.behaviorMode,
      this.npc.weaponLevel,
      this.recruits.length,
      baseSignature,
      npcBrainLabel,
      this.spriteSheet.isCustom ? this.spriteSheet.label : '',
    ].join('|');

    if (!force && signature === this.lastHudSignature) return;
    this.lastHudSignature = signature;
    this.lastHudPush = now;

    this.onHudChange({
      regionName,
      tileX,
      tileY,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      stamina: staminaInt,
      isSprinting: this.player.isSprinting,
      facing: this.player.facing,
      cameraMode: this.settings.cameraMode,
      zoom: this.settings.zoom,
      moveSpeedScale: this.settings.moveSpeedScale,
      interactPrompt: prompt,
      dialogue: this.dialogue,
      activeFacility: this.activeFacility,
      activatedRunes: this.activatedRuneIds.size,
      totalRunes: this.world.totalRunes,
      slimesDefeated: this.slimesDefeated,
      gold: this.gold,
      inventory: this.buildInventorySnapshot(),
      companions: [this.npc, ...this.recruits].map((ally) => ({
        id: ally.id,
        name: ally.name,
        rarity: ally.rarity ?? 'Common',
        role: ally.role ?? 'Ksatria',
        spriteId: ally.spriteId,
        characterId: ally.characterId,
        skillPoints: ally.skillPoints,
        skillRanks: { ...ally.skillRanks },
        hp: ally.hp,
        maxHp: ally.maxHp,
        level: ally.level,
        xp: ally.xp,
        xpToNext: ally.xpToNext,
        gold: ally.gold,
        stones: ally.stones,
        inventoryCapacity: ally.inventoryCapacity,
        weaponLevel: ally.weaponLevel,
        weaponName: ally.weaponName,
        weaponDamage: ally.weaponDamage,
        slimesDefeated: ally.slimesDefeated,
        commandMode: ally.commandMode,
        armorLevel: ally.armorLevel,
        armorName: ally.armorName,
      })),
      maxCompanions: this.maxCompanions,
      baseLevel: this.baseLevel,
      baseStorageGold: this.baseStorageGold,
      baseStorageStones: this.baseStorageStones,
      baseUpgradeGoldCost: this.baseLevel === 1 ? 120 : this.baseLevel === 2 ? 250 : 0,
      baseUpgradeStoneCost: this.baseLevel === 1 ? 12 : this.baseLevel === 2 ? 25 : 0,
      customSpriteName: this.spriteSheet.isCustom ? this.spriteSheet.label : null,
      npcStatus: {
        name: this.npc.name,
        brainLabel: npcBrainLabel,
        hp: this.npc.hp,
        maxHp: this.npc.maxHp,
        level: this.npc.level,
        xp: this.npc.xp,
        xpToNext: this.npc.xpToNext,
        gold: this.npc.gold,
        stones: this.npc.stones,
        inventoryCapacity: this.npc.inventoryCapacity,
        slimesDefeated: this.npc.slimesDefeated,
        behaviorMode: this.npc.behaviorMode,
        weaponLevel: this.npc.weaponLevel,
        weaponName: this.npc.weaponName,
        weaponDamage: this.npc.weaponDamage,
      },
    });
  }

  private buildInventorySnapshot(): InventoryItem[] {
    const items: InventoryItem[] = [];
    if (this.inventoryCounts.slime_stone > 0) {
      items.push({
        id: 'slime_stone',
        name: 'Batu Slime',
        category: 'Material Monster · Drop Slime',
        description:
          'Kristal kenyal berkilau yang terjatuh saat Slime dikalahkan. Bisa dirakit jadi Ramuan, dipakai menempa senjata di Blacksmith, atau dijual di Toko Item.',
        quantity: this.inventoryCounts.slime_stone,
      });
    }
    if (this.inventoryCounts.slime_potion > 0) {
      items.push({
        id: 'slime_potion',
        name: 'Ramuan Slime',
        category: 'Konsumsi · Pulihkan 3 HP',
        description:
          'Ramuan penyembuh dasar. Bisa diminum sendiri atau diberikan ke Hana untuk memulihkan 3 HP.',
        quantity: this.inventoryCounts.slime_potion,
      });
    }
    if (this.inventoryCounts.great_potion > 0) {
      items.push({
        id: 'great_potion',
        name: 'Ramuan Agung',
        category: 'Konsumsi · Pulihkan HP Penuh',
        description:
          'Ramuan istimewa dari Toko Item yang langsung memulihkan seluruh HP Penjelajah atau Hana.',
        quantity: this.inventoryCounts.great_potion,
      });
    }
    return items;
  }
}
