import { gameAudio } from './audio';
import {
  createDefaultSpriteSheet,
  loadSpriteSheetFromUrl,
  USER_DEFAULT_SPRITE_LABEL,
  USER_DEFAULT_SPRITE_URL,
} from './spriteSheet';
import { PixelTileset } from './tileset';
import {
  CameraMode,
  DialogueData,
  Direction,
  EngineSettings,
  GameState,
  HudSnapshot,
  PropType,
  SpriteSheetData,
  TileType,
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

export class RpgEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private minimapBase: HTMLCanvasElement;

  private world: WorldData;
  private tileset: PixelTileset;
  private spriteSheet: SpriteSheetData;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedTime = 0;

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
    stamina: 100,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: 1,
    squashX: 1,
    squashY: 1,
    grassSoundCooldown: 0,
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

  // World interaction & dialogue
  private nearestInteractable: WorldProp | null = null;
  private dialogue: DialogueData | null = null;
  private activatedRuneIds = new Set<string>();

  // Particles
  private particles: Particle[] = [];
  private ambientFireflies: Array<{ x: number; y: number; phase: number; speed: number }> = [];

  // HUD throttle
  private onHudChange: (snapshot: HudSnapshot) => void;
  private onRequestPauseToggle: () => void;
  private lastHudPush = 0;
  private lastHudSignature = '';

  constructor(
    canvas: HTMLCanvasElement,
    onHudChange: (snapshot: HudSnapshot) => void,
    onRequestPauseToggle: () => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.onHudChange = onHudChange;
    this.onRequestPauseToggle = onRequestPauseToggle;

    this.world = generateOpenWorld();
    this.tileset = new PixelTileset();
    this.spriteSheet = createDefaultSpriteSheet();
    this.minimapBase = this.bakeMinimapTerrain();
    this.tileset.loadFromSheetUrl();
    this.loadUserDefaultSprite();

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

  public triggerInteract(): void {
    this.justPressed.add('KeyE');
  }

  public resetToSpawn(): void {
    this.player.x = SPAWN_TILE.x * TILE_SIZE + TILE_SIZE / 2;
    this.player.y = SPAWN_TILE.y * TILE_SIZE + TILE_SIZE / 2;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.facing = 'down';
    this.player.stamina = 100;
    this.dialogue = null;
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
      if (this.gameState === 'PLAYING' || this.gameState === 'PAUSED') {
        this.onRequestPauseToggle();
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

    // Decaying camera shake
    if (this.camera.shakeMag > 0.01) {
      this.camera.shakeMag *= Math.exp(-18 * dt);
    } else {
      this.camera.shakeMag = 0;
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

    if (this.gameState === 'PAUSED') {
      return;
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
      } else if (this.nearestInteractable) {
        this.startDialogue(this.nearestInteractable);
        this.dashBufferTimer = 0;
        return;
      }
    }

    // Freeze character locomotion while reading RPG dialogue
    if (this.dialogue) {
      this.player.vx *= Math.exp(-22 * dt);
      this.player.vy *= Math.exp(-22 * dt);
      this.player.isMoving = false;
      this.updateCamera(dt, 0, 0);
      return;
    }

    this.updatePlayerMovement(dt);
    this.updateNearestInteractable();
    this.updateCamera(dt, this.player.vx, this.player.vy);
    this.pushHud(false);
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
    this.nearestInteractable = best;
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

    // 1. Tilemap Layer (seam-free integer boundary math)
    const scaledTile = TILE_SIZE * zoom;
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
        const tileCanvas = this.tileset.getTile(tileType, variant, this.elapsedTime);
        ctx.drawImage(tileCanvas, px0, py0, dw, dh);
      }
    }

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

    // Sort by foot Y coordinate so player walks naturally behind roofs & tree canopies
    type RenderItem =
      | { kind: 'prop'; y: number; prop: WorldProp }
      | { kind: 'player'; y: number };

    const queue: RenderItem[] = visibleProps.map((prop) => ({ kind: 'prop', y: prop.y, prop }));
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
      } else {
        this.drawPlayer(ctx);
      }
    }

    // 3. Dust, grass & rune burst particles
    for (const p of this.particles) {
      const progress = p.life / p.maxLife;
      ctx.globalAlpha = p.alpha * (1 - progress);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
    }
    ctx.globalAlpha = 1;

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

    // 6. Render minimap if mounted
    this.renderMinimap();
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

    // Subtle idle breathing pulse when standing still
    const idleBreath = !this.player.isMoving ? Math.sin(this.elapsedTime * 3.2) * 0.025 : 0;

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

  // =========================================================================
  // Minimap
  // =========================================================================

  private bakeMinimapTerrain(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = MAP_WIDTH;
    c.height = MAP_HEIGHT;
    const mctx = c.getContext('2d')!;
    const colorMap: Record<TileType, string> = {
      [TileType.GRASS]: '#4b8c47',
      [TileType.MEADOW]: '#5ea455',
      [TileType.TALL_GRASS]: '#3e7a3b',
      [TileType.FOREST_FLOOR]: '#2e5930',
      [TileType.DIRT_PATH]: '#b38b59',
      [TileType.COBBLESTONE]: '#7a8087',
      [TileType.SAND]: '#e3c88d',
      [TileType.WATER]: '#3584b8',
      [TileType.DEEP_WATER]: '#225f91',
      [TileType.WOOD_BRIDGE]: '#8f5d34',
      [TileType.STONE_RUIN]: '#8d948e',
      [TileType.CLIFF_ROCK]: '#3b3e45',
      [TileType.ROYAL_PAVING]: '#d4cec0',
      [TileType.ROYAL_CARPET]: '#9e1f2d',
      [TileType.STONE_BRIDGE]: '#a19d94',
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
      }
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
    const prompt = this.nearestInteractable?.interactTitle ?? null;

    const signature = [
      regionName,
      tileX,
      tileY,
      staminaInt,
      this.player.isSprinting ? 1 : 0,
      this.player.facing,
      this.settings.cameraMode,
      this.settings.zoom,
      this.settings.moveSpeedScale,
      prompt ?? '',
      this.dialogue ? `${this.dialogue.title}:${this.dialogue.lineIndex}` : '',
      this.activatedRuneIds.size,
      this.spriteSheet.isCustom ? this.spriteSheet.label : '',
    ].join('|');

    if (!force && signature === this.lastHudSignature) return;
    this.lastHudSignature = signature;
    this.lastHudPush = now;

    this.onHudChange({
      regionName,
      tileX,
      tileY,
      stamina: staminaInt,
      isSprinting: this.player.isSprinting,
      facing: this.player.facing,
      cameraMode: this.settings.cameraMode,
      zoom: this.settings.zoom,
      moveSpeedScale: this.settings.moveSpeedScale,
      interactPrompt: prompt,
      dialogue: this.dialogue,
      activatedRunes: this.activatedRuneIds.size,
      totalRunes: this.world.totalRunes,
      customSpriteName: this.spriteSheet.isCustom ? this.spriteSheet.label : null,
    });
  }
}
