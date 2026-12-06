export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'INVENTORY'
  | 'FACILITY'
  | 'GAME_OVER'
  | 'RECRUIT';

export type FacilityType = 'hospital' | 'blacksmith' | 'item_shop' | 'base';

export type NpcCommandMode = 'autonomous' | 'follow' | 'guard' | 'hunt';

export type Direction = 'down' | 'up' | 'left' | 'right';

export type CameraMode = 'smooth' | 'lookahead' | 'locked';

export enum TileType {
  GRASS = 0,
  MEADOW = 1,
  TALL_GRASS = 2,
  DIRT_PATH = 3,
  COBBLESTONE = 4,
  SAND = 5,
  WATER = 6,
  DEEP_WATER = 7,
  WOOD_BRIDGE = 8,
  STONE_RUIN = 9,
  CLIFF_ROCK = 10,
  FOREST_FLOOR = 11,
  ROYAL_PAVING = 12,
  ROYAL_CARPET = 13,
  STONE_BRIDGE = 14,
}

export enum PropType {
  PINE_TREE = 'pine_tree',
  OAK_TREE = 'oak_tree',
  COTTAGE = 'cottage',
  WELL = 'well',
  SIGNPOST = 'signpost',
  LANTERN = 'lantern',
  CAMPFIRE = 'campfire',
  RUNE_OBELISK = 'rune_obelisk',
  BOULDER = 'boulder',
  FLOWER_BUSH = 'flower_bush',
  FENCE_H = 'fence_h',
  FENCE_V = 'fence_v',
  WOOD_CRATE = 'wood_crate',
  RUIN_PILLAR = 'ruin_pillar',
  CASTLE_KEEP = 'castle_keep',
  CASTLE_WALL = 'castle_wall',
  CASTLE_TOWER = 'castle_tower',
  ROYAL_BANNER = 'royal_banner',
  ROYAL_FOUNTAIN = 'royal_fountain',
  ROYAL_GUARD = 'royal_guard',
  MARKET_STALL = 'market_stall',
  HOSPITAL = 'hospital',
  BLACKSMITH = 'blacksmith',
  ITEM_SHOP = 'item_shop',
}

export interface WorldProp {
  id: string;
  type: PropType;
  /** World pixel coordinates (anchor at bottom-center / base of prop) */
  x: number;
  y: number;
  /** Solid collision box relative to world (x, y) */
  collider?: {
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
  };
  /** Optional interactive prompt & text */
  interactTitle?: string;
  interactLines?: string[];
  /** Variant seed for visual variety */
  variant?: number;
  /** Whether rune obelisk has been activated */
  activated?: boolean;
  /** Optional interactive building facility */
  facility?: FacilityType;
}

export interface DialogueChoice {
  id: string;
  label: string;
}

export interface DialogueData {
  title: string;
  lines: string[];
  lineIndex: number;
  choices?: DialogueChoice[];
}

export interface SpriteSheetData {
  source: HTMLCanvasElement | HTMLImageElement;
  frameWidth: number;
  frameHeight: number;
  cols: number;
  rows: number;
  /** Row indices for each direction in standard 4-row sheet */
  rowMap: Record<Direction, number>;
  isCustom: boolean;
  label: string;
}

export type SlimeVariant = 'green' | 'blue' | 'king';

export interface SlimeEnemy {
  id: string;
  variant: SlimeVariant;
  spawnX: number;
  spawnY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  state: 'patrol' | 'chase' | 'windup' | 'lunge';
  stateTimer: number;
  hopPhase: number;
  patrolAngle: number;
  lungeDirX: number;
  lungeDirY: number;
  hitFlashTimer: number;
  dead: boolean;
  respawnTimer: number;
}

export type LootDropType = 'gold' | 'slime_stone';

export interface WorldLootDrop {
  id: string;
  type: LootDropType;
  amount: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  pickupDelay: number;
  bobPhase: number;
  life: number;
}

export type InventoryItemId = 'slime_stone' | 'slime_potion' | 'great_potion';

export interface InventoryItem {
  id: InventoryItemId;
  name: string;
  category: string;
  description: string;
  quantity: number;
}

export type NpcBehaviorMode = 'autonomous';

export type RecruitRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';
export type RecruitRole = 'Ksatria' | 'Ronin' | 'Penjaga' | 'Pemburu';

export type CompanionSkillPath = 'assault' | 'guardian' | 'scout';
export interface CompanionSkillRanks {
  assault: number;
  guardian: number;
  scout: number;
}

export interface RecruitSnapshot {
  id: string;
  name: string;
  rarity: RecruitRarity;
  role: RecruitRole;
  spriteId?: 'kuroha' | 'akari';
  characterId?: string;
  skillPoints: number;
  skillRanks: CompanionSkillRanks;
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  xpToNext: number;
  gold: number;
  stones: number;
  inventoryCapacity: number;
  weaponLevel: number;
  weaponName: string;
  weaponDamage: number;
  slimesDefeated: number;
  commandMode: NpcCommandMode;
  armorLevel: number;
  armorName: string;
}

export type NpcBrainState =
  | 'explore'
  | 'hunt_slime'
  | 'loot'
  | 'rest'
  | 'seek_hospital'
  | 'return_loot'
  | 'chat'
  | 'follow_player'
  | 'guard_area';

export interface NpcCompanion {
  id: string;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: Direction;
  animDistance: number;
  lastStepIndex: number;
  isMoving: boolean;
  isSprinting: boolean;
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  xpToNext: number;
  inventoryCapacity: number;
  weaponLevel: number;
  weaponName: string;
  weaponDamage: number;
  rarity?: RecruitRarity;
  role?: RecruitRole;
  spriteId?: 'kuroha' | 'akari';
  characterId?: string;
  skillPoints: number;
  skillRanks: CompanionSkillRanks;
  invulnTimer: number;
  dashTimer: number;
  dashCooldown: number;
  dashDirX: number;
  dashDirY: number;
  attackTimer: number;
  attackCooldown: number;
  attackAngle: number;
  attackSwingDir: number;
  attackHitIds: Set<string>;
  squashX: number;
  squashY: number;
  behaviorMode: NpcBehaviorMode;
  commandMode: NpcCommandMode;
  orderX: number;
  orderY: number;
  armorLevel: number;
  armorName: string;
  armorDefense: number;
  brainState: NpcBrainState;
  brainTimer: number;
  restRegenTimer: number;
  stuckTimer: number;
  lastCheckX: number;
  lastCheckY: number;
  currentGoalLabel: string;
  thoughtText: string | null;
  thoughtTimer: number;
  thoughtCooldown: number;
  waypoints: Array<{ x: number; y: number; label: string }>;
  targetSlimeId: string | null;
  targetLootId: string | null;
  slimesDefeated: number;
  gold: number;
  stones: number;
}

export interface HudSnapshot {
  regionName: string;
  tileX: number;
  tileY: number;
  hp: number;
  maxHp: number;
  stamina: number;
  isSprinting: boolean;
  facing: Direction;
  cameraMode: CameraMode;
  zoom: number;
  moveSpeedScale: number;
  interactPrompt: string | null;
  dialogue: DialogueData | null;
  activeFacility: FacilityType | null;
  activatedRunes: number;
  totalRunes: number;
  slimesDefeated: number;
  gold: number;
  inventory: InventoryItem[];
  companions: RecruitSnapshot[];
  maxCompanions: number;
  baseLevel: number;
  baseStorageGold: number;
  baseStorageStones: number;
  baseUpgradeGoldCost: number;
  baseUpgradeStoneCost: number;
  customSpriteName: string | null;
  npcStatus: {
    name: string;
    brainLabel: string;
    hp: number;
    maxHp: number;
    level: number;
    xp: number;
    xpToNext: number;
    gold: number;
    stones: number;
    inventoryCapacity: number;
    slimesDefeated: number;
    behaviorMode: NpcBehaviorMode;
    weaponLevel: number;
    weaponName: string;
    weaponDamage: number;
  };
}

export interface EngineSettings {
  cameraMode: CameraMode;
  zoom: number;
  moveSpeedScale: number;
}
