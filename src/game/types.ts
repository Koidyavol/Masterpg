export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED';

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
}

export interface DialogueData {
  title: string;
  lines: string[];
  lineIndex: number;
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

export interface HudSnapshot {
  regionName: string;
  tileX: number;
  tileY: number;
  stamina: number;
  isSprinting: boolean;
  facing: Direction;
  cameraMode: CameraMode;
  zoom: number;
  moveSpeedScale: number;
  interactPrompt: string | null;
  dialogue: DialogueData | null;
  activatedRunes: number;
  totalRunes: number;
  customSpriteName: string | null;
}

export interface EngineSettings {
  cameraMode: CameraMode;
  zoom: number;
  moveSpeedScale: number;
}
