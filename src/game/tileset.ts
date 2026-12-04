import { PropType, TileType, WorldProp } from './types';
import { TILE_SIZE } from './worldMap';

export const USER_TILESET_URL =
  '/assets/aistudio/file_0000000026ac8211a48cd2570a2980ed_42bfda29.png';

/** Baked offscreen tile resolution for sharp custom pixel-art tiles */
const BAKED_TILE_PX = 64;

/** Exact interior crop rects for the 5x4 tileset image (1536x1024), excluding divider borders */
const COLS = [
  { x: 6, w: 294 },
  { x: 316, w: 293 },
  { x: 624, w: 290 },
  { x: 928, w: 293 },
  { x: 1238, w: 292 },
];
const ROWS = [
  { y: 6, h: 242 },
  { y: 266, h: 236 },
  { y: 518, h: 238 },
  { y: 775, h: 241 },
];

/**
 * Crisp 8-bit procedural pixel-art tile cache + prop renderer.
 * Starts with procedural 16x16 tiles immediately and upgrades seamlessly to the user's 64x64 tileset sheet.
 */
export class PixelTileset {
  private tileCache = new Map<string, HTMLCanvasElement>();

  constructor() {
    this.prebakeAllTiles();
  }

  public loadFromSheetUrl(url: string = USER_TILESET_URL, onLoaded?: () => void): void {
    const img = new Image();
    img.onload = () => {
      this.bakeFromExternalSheet(img);
      onLoaded?.();
    };
    img.src = url;
  }

  private bakeFromExternalSheet(img: HTMLImageElement): void {
    const makeCanvas = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
      const c = document.createElement('canvas');
      c.width = BAKED_TILE_PX;
      c.height = BAKED_TILE_PX;
      const ctx = c.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      return [c, ctx];
    };

    const bakeCell = (
      col: number,
      row: number,
      flipX = false,
      flipY = false
    ): HTMLCanvasElement => {
      const [c, ctx] = makeCanvas();
      const { x, w } = COLS[col];
      const { y, h } = ROWS[row];
      ctx.save();
      ctx.translate(flipX ? BAKED_TILE_PX : 0, flipY ? BAKED_TILE_PX : 0);
      ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      ctx.drawImage(img, x, y, w, h, 0, 0, BAKED_TILE_PX, BAKED_TILE_PX);
      ctx.restore();
      return c;
    };

    const bakeCrop = (
      sx: number,
      sy: number,
      sw: number,
      sh: number,
      rotate90 = false
    ): HTMLCanvasElement => {
      const [c, ctx] = makeCanvas();
      ctx.save();
      if (rotate90) {
        ctx.translate(BAKED_TILE_PX, 0);
        ctx.rotate(Math.PI / 2);
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, BAKED_TILE_PX, BAKED_TILE_PX);
      ctx.restore();
      return c;
    };

    // Row 0: Grass, Meadow, Tall Grass, Forest Floor (with flip variations so large zones look natural)
    for (let v = 0; v < 4; v++) {
      const fx = v === 1 || v === 3;
      const fy = v === 2 || v === 3;
      this.tileCache.set(`${TileType.GRASS}_${v}`, bakeCell(0, 0, fx, fy));
      this.tileCache.set(`${TileType.MEADOW}_${v}`, bakeCell(1, 0, fx, fy));
      this.tileCache.set(`${TileType.TALL_GRASS}_${v}`, bakeCell(2, 0, fx, false));
      this.tileCache.set(`${TileType.FOREST_FLOOR}_${v}`, bakeCell(3, 0, fx, fy));
    }

    // Row 1: Dirt Path, Cobblestone, Sand, Shallow Water (2 frames)
    for (let v = 0; v < 4; v++) {
      const fx = v === 1 || v === 3;
      const fy = v === 2 || v === 3;
      this.tileCache.set(`${TileType.DIRT_PATH}_${v}`, bakeCell(0, 1, fx, fy));
      this.tileCache.set(`${TileType.COBBLESTONE}_${v}`, bakeCell(1, 1, fx, fy));
      // Pure golden sand cropped from the upper-left beach region of (2, 1)
      this.tileCache.set(`${TileType.SAND}_${v}`, bakeCrop(628, 268, 132, 126));
    }
    this.tileCache.set(`${TileType.WATER}_0`, bakeCell(3, 1));
    this.tileCache.set(`${TileType.WATER}_1`, bakeCell(4, 1));

    // Row 2: Deep Water (2 frames), Wood Bridge, Stone Ruin, Cliff Rock
    this.tileCache.set(`${TileType.DEEP_WATER}_0`, bakeCell(0, 2));
    this.tileCache.set(`${TileType.DEEP_WATER}_1`, bakeCell(1, 2));

    // Wood Bridge: variant 0 = left rail, 1 = middle planks, 2 = right rail, 3 = full single-tile bridge
    {
      const { x, w } = COLS[2];
      const { y, h } = ROWS[2];
      // Left edge (crop left rail + planks, extend planks to right)
      const [cL, ctxL] = makeCanvas();
      ctxL.drawImage(img, x, y, 160, h, 0, 0, 36, BAKED_TILE_PX);
      ctxL.drawImage(img, x + 90, y, 110, h, 36, 0, 28, BAKED_TILE_PX);
      this.tileCache.set(`${TileType.WOOD_BRIDGE}_0`, cL);

      // Middle planks only (seamless wood planks across whole tile)
      this.tileCache.set(`${TileType.WOOD_BRIDGE}_1`, bakeCrop(x + 76, y, 138, h));

      // Right edge (planks on left + right rail)
      const [cR, ctxR] = makeCanvas();
      ctxR.drawImage(img, x + 90, y, 110, h, 0, 0, 28, BAKED_TILE_PX);
      ctxR.drawImage(img, x + w - 160, y, 160, h, 28, 0, 36, BAKED_TILE_PX);
      this.tileCache.set(`${TileType.WOOD_BRIDGE}_2`, cR);

      this.tileCache.set(`${TileType.WOOD_BRIDGE}_3`, bakeCell(2, 2));
    }

    for (let v = 0; v < 4; v++) {
      const fx = v === 1 || v === 3;
      const fy = v === 2 || v === 3;
      this.tileCache.set(`${TileType.STONE_RUIN}_${v}`, bakeCell(3, 2, fx, fy));
      this.tileCache.set(`${TileType.CLIFF_ROCK}_${v}`, bakeCell(4, 2, fx, false));
    }

    // Row 3: Royal Paving (variant 3 = Compass Medallion, variants 0..2 = clean white marble slab)
    {
      const { x, w } = COLS[0];
      const { y, h } = ROWS[3];
      // Clean marble slab assembled from the outer marble frame of (0,3) without duplicating compass everywhere
      const [cMarble, ctxM] = makeCanvas();
      ctxM.drawImage(img, x, y, 64, 64, 0, 0, 32, 32);
      ctxM.drawImage(img, x + w - 64, y, 64, 64, 32, 0, 32, 32);
      ctxM.drawImage(img, x, y + h - 64, 64, 64, 0, 32, 32, 32);
      ctxM.drawImage(img, x + w - 64, y + h - 64, 64, 64, 32, 32, 32, 32);
      // Subtle center marble seam
      ctxM.strokeStyle = 'rgba(130, 128, 135, 0.35)';
      ctxM.lineWidth = 2;
      ctxM.beginPath();
      ctxM.moveTo(32, 4);
      ctxM.lineTo(32, 60);
      ctxM.moveTo(4, 32);
      ctxM.lineTo(60, 32);
      ctxM.stroke();

      this.tileCache.set(`${TileType.ROYAL_PAVING}_0`, cMarble);
      this.tileCache.set(`${TileType.ROYAL_PAVING}_1`, cMarble);
      this.tileCache.set(`${TileType.ROYAL_PAVING}_2`, cMarble);
      this.tileCache.set(`${TileType.ROYAL_PAVING}_3`, bakeCell(0, 3));
    }

    // Royal Carpet (1, 3): keep gold borders & crimson fleur-de-lis crest
    for (let v = 0; v < 4; v++) {
      this.tileCache.set(`${TileType.ROYAL_CARPET}_${v}`, bakeCell(1, 3));
    }

    // Stone Bridge spanning (2..3, 3): rotated masonry road for North-South crossing + upright royal banners on sides
    {
      // Pure stone road masonry from center of bridge (x=760..1080, y=832..958) rotated 90deg
      const roadMiddle = bakeCrop(760, 832, 300, 126, true);
      this.tileCache.set(`${TileType.STONE_BRIDGE}_1`, roadMiddle);
      this.tileCache.set(`${TileType.STONE_BRIDGE}_3`, roadMiddle);

      // Left edge with stone curb & royal blue banner
      const [cSL, ctxSL] = makeCanvas();
      ctxSL.drawImage(roadMiddle, 0, 0);
      ctxSL.fillStyle = '#6f6c78';
      ctxSL.fillRect(0, 0, 8, BAKED_TILE_PX);
      ctxSL.fillStyle = '#c4c0cc';
      ctxSL.fillRect(4, 0, 4, BAKED_TILE_PX);
      ctxSL.drawImage(img, 641, 839, 55, 108, 2, 10, 22, 44);
      this.tileCache.set(`${TileType.STONE_BRIDGE}_0`, cSL);

      // Right edge with stone curb & royal blue banner
      const [cSR, ctxSR] = makeCanvas();
      ctxSR.drawImage(roadMiddle, 0, 0);
      ctxSR.fillStyle = '#6f6c78';
      ctxSR.fillRect(BAKED_TILE_PX - 8, 0, 8, BAKED_TILE_PX);
      ctxSR.fillStyle = '#c4c0cc';
      ctxSR.fillRect(BAKED_TILE_PX - 8, 0, 4, BAKED_TILE_PX);
      ctxSR.drawImage(img, 1136, 839, 55, 108, BAKED_TILE_PX - 24, 10, 22, 44);
      this.tileCache.set(`${TileType.STONE_BRIDGE}_2`, cSR);
    }
  }

  private createTileCanvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const c = document.createElement('canvas');
    c.width = TILE_SIZE;
    c.height = TILE_SIZE;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    return [c, ctx];
  }

  private prebakeAllTiles(): void {
    const types = [
      TileType.GRASS,
      TileType.MEADOW,
      TileType.TALL_GRASS,
      TileType.DIRT_PATH,
      TileType.COBBLESTONE,
      TileType.SAND,
      TileType.WATER,
      TileType.DEEP_WATER,
      TileType.WOOD_BRIDGE,
      TileType.STONE_RUIN,
      TileType.CLIFF_ROCK,
      TileType.FOREST_FLOOR,
      TileType.ROYAL_PAVING,
      TileType.ROYAL_CARPET,
      TileType.STONE_BRIDGE,
    ];

    for (const type of types) {
      const variants = type === TileType.WATER || type === TileType.DEEP_WATER ? 2 : 4;
      for (let v = 0; v < variants; v++) {
        this.tileCache.set(`${type}_${v}`, this.bakeTile(type, v));
      }
    }
  }

  private bakeTile(type: TileType, variant: number): HTMLCanvasElement {
    const [canvas, ctx] = this.createTileCanvas();

    const fill = (color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    };
    const px = (x: number, y: number, color: string, w = 1, h = 1) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };

    switch (type) {
      case TileType.GRASS: {
        fill('#4b8c47');
        const tufts = [
          [2 + variant, 3],
          [10 - variant, 8],
          [5, 12],
          [12, 2 + variant],
        ];
        tufts.forEach(([tx, ty], i) => {
          px(tx % 15, ty % 15, i % 2 === 0 ? '#5ea455' : '#3d773b', 1, 1);
          px((tx + 1) % 15, (ty + 1) % 15, '#5ea455', 1, 1);
        });
        if (variant === 2) {
          px(7, 6, '#71b863');
          px(8, 5, '#71b863');
        }
        break;
      }
      case TileType.MEADOW: {
        fill('#5a9c4b');
        px((3 + variant * 3) % 14, 4, '#70b85c', 2, 1);
        px((9 + variant * 2) % 14, 11, '#4b8a3f', 2, 1);
        if (variant === 0) {
          px(4, 10, '#f3d46b');
          px(5, 10, '#ffffff');
        } else if (variant === 3) {
          px(11, 5, '#f48fb1');
          px(11, 6, '#4b8a3f');
        }
        break;
      }
      case TileType.TALL_GRASS: {
        fill('#438240');
        for (let gx = 1; gx < 15; gx += 3) {
          const offset = (gx + variant) % 3;
          px(gx, 4 + offset, '#2c5c2d', 1, 4);
          px(gx + 1, 3 + offset, '#6cb85b', 1, 4);
          px(gx, 10 + (offset % 2), '#2c5c2d', 1, 4);
          px(gx + 1, 9 + (offset % 2), '#7bc767', 1, 4);
        }
        break;
      }
      case TileType.FOREST_FLOOR: {
        fill('#366838');
        px((2 + variant * 3) % 14, 5, '#2b552e', 2, 1);
        px((8 + variant * 2) % 14, 12, '#457d44', 2, 1);
        if (variant === 1) {
          px(11, 4, '#9c6644');
          px(11, 3, '#d9534f', 2, 1);
        }
        break;
      }
      case TileType.DIRT_PATH: {
        fill('#b38b59');
        px((2 + variant * 3) % 14, 3, '#c79e6a', 2, 1);
        px((6 + variant * 2) % 13, 9, '#9c7546', 2, 1);
        px((11 + variant) % 14, 13, '#8a6439', 1, 1);
        if (variant === 2) {
          px(4, 6, '#a37b4b', 2, 2);
        }
        break;
      }
      case TileType.COBBLESTONE: {
        fill('#696e75');
        // Brick joints
        px(0, 7, '#4d5259', 16, 1);
        px(0, 15, '#4d5259', 16, 1);
        px(7, 0, '#4d5259', 1, 7);
        px(15, 0, '#4d5259', 1, 7);
        px(3, 8, '#4d5259', 1, 7);
        px(11, 8, '#4d5259', 1, 7);
        // Highlights
        px(1, 1, '#848a91', 5, 1);
        px(9, 1, '#7c828a', 5, 1);
        px(5, 9, '#848a91', 5, 1);
        if (variant === 1) px(2, 4, '#5a6e58', 2, 1); // subtle moss
        break;
      }
      case TileType.SAND: {
        fill('#e3c88d');
        px((3 + variant * 3) % 14, 4, '#edd6a1', 2, 1);
        px((9 + variant * 2) % 14, 11, '#cbb074', 2, 1);
        px((5 + variant) % 15, 13, '#bfa265', 1, 1);
        break;
      }
      case TileType.WATER: {
        fill('#3584b8');
        const shift = variant * 4;
        px((2 + shift) % 12, 4, '#5caad9', 4, 1);
        px((7 + shift) % 11, 11, '#75c1eb', 3, 1);
        px((1 + shift) % 13, 13, '#2b6f9e', 3, 1);
        break;
      }
      case TileType.DEEP_WATER: {
        fill('#225f91');
        const shift = variant * 5;
        px((3 + shift) % 11, 5, '#357cb3', 4, 1);
        px((8 + shift) % 12, 12, '#4893c9', 3, 1);
        break;
      }
      case TileType.WOOD_BRIDGE: {
        fill('#7d512d');
        for (let y = 0; y < 16; y += 4) {
          px(0, y, '#59371d', 16, 1);
          px(1, y + 1, '#946239', 14, 1);
          px(2, y + 2, '#694324', 1, 1);
          px(13, y + 2, '#694324', 1, 1);
        }
        // Bridge side rails
        px(0, 0, '#472a15', 1, 16);
        px(15, 0, '#472a15', 1, 16);
        break;
      }
      case TileType.STONE_RUIN: {
        fill('#7b817c');
        px(0, 0, '#636863', 16, 1);
        px(0, 0, '#636863', 1, 16);
        px(2, 2, '#919791', 11, 1);
        if (variant === 0) {
          px(5, 6, '#565c56', 5, 1);
          px(8, 7, '#565c56', 1, 4);
        } else if (variant === 2) {
          px(3, 11, '#4b784e', 3, 2);
        }
        break;
      }
      case TileType.CLIFF_ROCK: {
        fill('#4f5359');
        px(1, 1, '#6a7078', 14, 5);
        px(2, 2, '#838992', 11, 2);
        px(0, 6, '#393d42', 16, 2);
        px(1, 8, '#464a50', 14, 6);
        px(3, 10, '#36393e', 4, 3);
        px(10, 9, '#5e636b', 4, 3);
        px(0, 14, '#2c2f33', 16, 2);
        break;
      }
      case TileType.ROYAL_PAVING: {
        fill('#cfc9ba');
        px(0, 0, '#a69e8c', 16, 1);
        px(0, 0, '#a69e8c', 1, 16);
        px(1, 1, '#e6e0d2', 14, 1);
        px(1, 1, '#e6e0d2', 1, 14);
        px(8, 1, '#b8b09e', 1, 14);
        px(1, 8, '#b8b09e', 14, 1);
        if (variant === 1) {
          px(3, 3, '#ded7c7', 3, 3);
        } else if (variant === 2) {
          px(10, 10, '#ded7c7', 3, 3);
        }
        break;
      }
      case TileType.ROYAL_CARPET: {
        fill('#9e1f2d');
        // Woven texture
        px(2, 2 + (variant % 2), '#b82838', 12, 1);
        px(2, 9 + (variant % 2), '#b82838', 12, 1);
        px(4, 5, '#821622', 8, 2);
        // Gold border edges on sides
        px(0, 0, '#d4a74a', 1, 16);
        px(15, 0, '#d4a74a', 1, 16);
        px(1, 0, '#78141f', 1, 16);
        px(14, 0, '#78141f', 1, 16);
        // Gold diamond motif
        if (variant % 2 === 0) {
          px(7, 7, '#eab308', 2, 2);
        }
        break;
      }
      case TileType.STONE_BRIDGE: {
        fill('#949087');
        for (let y = 0; y < 16; y += 4) {
          px(1, y, '#6e6a61', 14, 1);
          px(2, y + 1, '#aba69c', 12, 2);
        }
        // Parapet stone rails
        px(0, 0, '#59554d', 2, 16);
        px(14, 0, '#59554d', 2, 16);
        px(0, 2, '#c4bfb4', 1, 3);
        px(15, 2, '#c4bfb4', 1, 3);
        px(0, 10, '#c4bfb4', 1, 3);
        px(15, 10, '#c4bfb4', 1, 3);
        break;
      }
    }

    return canvas;
  }

  public getTile(type: TileType, variant: number, animTick: number): HTMLCanvasElement {
    if (type === TileType.WATER || type === TileType.DEEP_WATER) {
      const frame = Math.floor(animTick * 1.6) % 2;
      return this.tileCache.get(`${type}_${frame}`)!;
    }
    return this.tileCache.get(`${type}_${variant % 4}`)!;
  }

  /**
   * Renders Y-sorted 8-bit props anchored at bottom-center (prop.x, prop.y).
   */
  public drawProp(ctx: CanvasRenderingContext2D, prop: WorldProp, time: number): void {
    const x = Math.round(prop.x);
    const y = Math.round(prop.y);

    switch (prop.type) {
      case PropType.PINE_TREE: {
        // Ground shadow
        ctx.fillStyle = 'rgba(12, 20, 14, 0.32)';
        ctx.fillRect(x - 10, y - 4, 20, 5);
        // Trunk
        ctx.fillStyle = '#5c3c22';
        ctx.fillRect(x - 3, y - 10, 6, 10);
        ctx.fillStyle = '#402815';
        ctx.fillRect(x + 1, y - 10, 2, 10);
        // Layered pine tiers
        const tiers = [
          { w: 26, h: 10, oy: 18, c1: '#1d4f2b', c2: '#2d6e3a', c3: '#3f8a48' },
          { w: 20, h: 10, oy: 26, c1: '#215930', c2: '#337a40', c3: '#47994e' },
          { w: 12, h: 9, oy: 34, c1: '#276636', c2: '#3c8c49', c3: '#54ab59' },
        ];
        for (const t of tiers) {
          ctx.fillStyle = t.c1;
          ctx.fillRect(x - t.w / 2, y - t.oy, t.w, t.h);
          ctx.fillStyle = t.c2;
          ctx.fillRect(x - t.w / 2 + 2, y - t.oy - 2, t.w - 4, t.h - 1);
          ctx.fillStyle = t.c3;
          ctx.fillRect(x - t.w / 2 + 4, y - t.oy - 2, Math.max(4, t.w / 2 - 2), 3);
        }
        ctx.fillStyle = '#54ab59';
        ctx.fillRect(x - 2, y - 38, 4, 4);
        break;
      }

      case PropType.OAK_TREE: {
        ctx.fillStyle = 'rgba(12, 20, 14, 0.32)';
        ctx.fillRect(x - 12, y - 4, 24, 5);
        // Trunk
        ctx.fillStyle = '#6b4426';
        ctx.fillRect(x - 4, y - 12, 8, 12);
        ctx.fillStyle = '#4a2e18';
        ctx.fillRect(x + 1, y - 12, 3, 12);
        // Canopy
        ctx.fillStyle = '#255c2e';
        ctx.fillRect(x - 14, y - 28, 28, 17);
        ctx.fillRect(x - 10, y - 34, 20, 22);
        ctx.fillStyle = '#38803c';
        ctx.fillRect(x - 12, y - 30, 24, 13);
        ctx.fillRect(x - 8, y - 34, 16, 12);
        ctx.fillStyle = '#55a64d';
        ctx.fillRect(x - 9, y - 32, 10, 6);
        ctx.fillRect(x + 2, y - 27, 6, 4);
        break;
      }

      case PropType.COTTAGE: {
        // Shadow
        ctx.fillStyle = 'rgba(12, 18, 14, 0.35)';
        ctx.fillRect(x - 24, y - 3, 48, 5);
        // Walls
        ctx.fillStyle = '#e6d7b9';
        ctx.fillRect(x - 21, y - 24, 42, 24);
        ctx.fillStyle = '#c9b693';
        ctx.fillRect(x - 21, y - 6, 42, 6);
        // Timber beams
        ctx.fillStyle = '#634128';
        ctx.fillRect(x - 21, y - 24, 3, 24);
        ctx.fillRect(x + 18, y - 24, 3, 24);
        ctx.fillRect(x - 21, y - 24, 42, 3);
        // Door
        ctx.fillStyle = '#4a2d18';
        ctx.fillRect(x - 5, y - 13, 10, 13);
        ctx.fillStyle = '#734928';
        ctx.fillRect(x - 4, y - 12, 8, 12);
        ctx.fillStyle = '#e5b842';
        ctx.fillRect(x + 2, y - 7, 1, 2);
        // Windows with warm glow
        const drawWindow = (wx: number, wy: number) => {
          ctx.fillStyle = '#4a2d18';
          ctx.fillRect(wx, wy, 7, 7);
          ctx.fillStyle = '#f5cc62';
          ctx.fillRect(wx + 1, wy + 1, 5, 5);
          ctx.fillStyle = '#4a2d18';
          ctx.fillRect(wx + 3, wy + 1, 1, 5);
          ctx.fillRect(wx + 1, wy + 3, 5, 1);
        };
        drawWindow(x - 16, y - 16);
        drawWindow(x + 9, y - 16);
        // Pitched terracotta roof
        ctx.fillStyle = '#8a3529';
        ctx.fillRect(x - 24, y - 30, 48, 8);
        ctx.fillStyle = '#a84434';
        ctx.fillRect(x - 21, y - 36, 42, 7);
        ctx.fillStyle = '#bf5341';
        ctx.fillRect(x - 16, y - 41, 32, 6);
        ctx.fillStyle = '#6b251c';
        ctx.fillRect(x - 24, y - 24, 48, 2);
        // Chimney
        ctx.fillStyle = '#6b7078';
        ctx.fillRect(x + 11, y - 46, 6, 10);
        ctx.fillStyle = '#494e54';
        ctx.fillRect(x + 10, y - 47, 8, 2);
        break;
      }

      case PropType.WELL: {
        ctx.fillStyle = 'rgba(12, 18, 14, 0.32)';
        ctx.fillRect(x - 12, y - 2, 24, 4);
        // Stone base
        ctx.fillStyle = '#696e75';
        ctx.fillRect(x - 10, y - 10, 20, 10);
        ctx.fillStyle = '#8b9199';
        ctx.fillRect(x - 9, y - 10, 18, 3);
        ctx.fillStyle = '#2b6b94';
        ctx.fillRect(x - 6, y - 9, 12, 3);
        // Posts & roof
        ctx.fillStyle = '#634128';
        ctx.fillRect(x - 9, y - 22, 2, 12);
        ctx.fillRect(x + 7, y - 22, 2, 12);
        ctx.fillStyle = '#9e4332';
        ctx.fillRect(x - 12, y - 26, 24, 5);
        ctx.fillStyle = '#bd5844';
        ctx.fillRect(x - 9, y - 29, 18, 4);
        break;
      }

      case PropType.SIGNPOST: {
        ctx.fillStyle = 'rgba(12, 18, 14, 0.28)';
        ctx.fillRect(x - 6, y - 2, 12, 3);
        ctx.fillStyle = '#5c3c22';
        ctx.fillRect(x - 2, y - 8, 4, 8);
        ctx.fillStyle = '#9c6b3f';
        ctx.fillRect(x - 7, y - 16, 14, 9);
        ctx.fillStyle = '#5c3c22';
        ctx.fillRect(x - 7, y - 16, 14, 1);
        ctx.fillRect(x - 7, y - 8, 14, 1);
        ctx.fillStyle = '#d6b68a';
        ctx.fillRect(x - 5, y - 13, 10, 1);
        ctx.fillRect(x - 5, y - 11, 7, 1);
        break;
      }

      case PropType.LANTERN: {
        const flicker = Math.sin(time * 7 + x) > 0 ? 1 : 0;
        ctx.fillStyle = 'rgba(255, 204, 92, 0.14)';
        ctx.beginPath();
        ctx.arc(x, y - 15, 16 + flicker, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#3b3e45';
        ctx.fillRect(x - 2, y - 14, 4, 14);
        ctx.fillRect(x - 4, y - 2, 8, 2);
        ctx.fillStyle = '#2b2e33';
        ctx.fillRect(x - 4, y - 20, 8, 7);
        ctx.fillStyle = '#ffcf5c';
        ctx.fillRect(x - 2, y - 18, 4, 4);
        break;
      }

      case PropType.CAMPFIRE: {
        const flicker = Math.floor(time * 9) % 3;
        ctx.fillStyle = 'rgba(255, 145, 56, 0.18)';
        ctx.beginPath();
        ctx.arc(x, y - 6, 22 + flicker * 2, 0, Math.PI * 2);
        ctx.fill();

        // Stones & logs
        ctx.fillStyle = '#6d7278';
        ctx.fillRect(x - 8, y - 5, 16, 5);
        ctx.fillStyle = '#5c3921';
        ctx.fillRect(x - 5, y - 6, 10, 4);
        // Animated pixel flame
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(x - 4, y - 11 - (flicker % 2), 8, 6);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x - 2, y - 13 + (flicker % 2), 4, 6);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x - 1, y - 9, 2, 3);
        break;
      }

      case PropType.RUNE_OBELISK: {
        const pulse = 0.5 + 0.5 * Math.sin(time * 3.5);
        const glowColor = prop.activated
          ? `rgba(52, 211, 153, ${0.18 + pulse * 0.16})`
          : `rgba(56, 189, 248, ${0.12 + pulse * 0.1})`;
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.arc(x, y - 14, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4f5659';
        ctx.fillRect(x - 7, y - 6, 14, 6);
        ctx.fillStyle = '#697275';
        ctx.fillRect(x - 5, y - 24, 10, 19);
        ctx.fillStyle = '#879194';
        ctx.fillRect(x - 4, y - 27, 8, 4);
        // Rune sigil
        ctx.fillStyle = prop.activated ? '#34d399' : '#38bdf8';
        ctx.fillRect(x - 2, y - 20, 4, 2);
        ctx.fillRect(x - 1, y - 18, 2, 6);
        ctx.fillRect(x - 3, y - 14, 6, 2);
        break;
      }

      case PropType.RUIN_PILLAR: {
        ctx.fillStyle = 'rgba(12, 18, 14, 0.28)';
        ctx.fillRect(x - 7, y - 2, 14, 3);
        ctx.fillStyle = '#6b706c';
        ctx.fillRect(x - 6, y - 22, 12, 22);
        ctx.fillStyle = '#898f8a';
        ctx.fillRect(x - 5, y - 22, 4, 20);
        ctx.fillStyle = '#4e524e';
        ctx.fillRect(x - 7, y - 4, 14, 4);
        ctx.fillRect(x - 7, y - 24, 14, 3);
        // Moss accent
        ctx.fillStyle = '#4d7c4f';
        ctx.fillRect(x - 4, y - 16, 3, 4);
        break;
      }

      case PropType.BOULDER: {
        ctx.fillStyle = 'rgba(12, 18, 14, 0.25)';
        ctx.fillRect(x - 7, y - 2, 14, 3);
        ctx.fillStyle = '#676c73';
        ctx.fillRect(x - 6, y - 10, 12, 9);
        ctx.fillStyle = '#858b94';
        ctx.fillRect(x - 5, y - 11, 8, 5);
        ctx.fillStyle = '#4d5157';
        ctx.fillRect(x - 5, y - 4, 10, 3);
        break;
      }

      case PropType.WOOD_CRATE: {
        ctx.fillStyle = 'rgba(12, 18, 14, 0.25)';
        ctx.fillRect(x - 7, y - 2, 14, 3);
        ctx.fillStyle = '#85552d';
        ctx.fillRect(x - 6, y - 12, 12, 12);
        ctx.fillStyle = '#a8703e';
        ctx.fillRect(x - 5, y - 11, 10, 10);
        ctx.fillStyle = '#5c391c';
        ctx.fillRect(x - 6, y - 7, 12, 2);
        ctx.fillRect(x - 1, y - 12, 2, 12);
        break;
      }

      case PropType.FLOWER_BUSH: {
        ctx.fillStyle = '#2d6330';
        ctx.fillRect(x - 6, y - 7, 12, 7);
        ctx.fillStyle = '#428a42';
        ctx.fillRect(x - 5, y - 8, 10, 5);
        const flowerColors = ['#fbbf24', '#f472b6', '#60a5fa', '#f87171'];
        ctx.fillStyle = flowerColors[(prop.variant ?? 0) % flowerColors.length];
        ctx.fillRect(x - 3, y - 7, 2, 2);
        ctx.fillRect(x + 2, y - 6, 2, 2);
        ctx.fillRect(x, y - 4, 2, 2);
        break;
      }

      case PropType.FENCE_H: {
        ctx.fillStyle = '#694426';
        ctx.fillRect(x - 8, y - 9, 16, 2);
        ctx.fillRect(x - 8, y - 5, 16, 2);
        ctx.fillStyle = '#875a34';
        ctx.fillRect(x - 7, y - 12, 3, 12);
        ctx.fillRect(x + 4, y - 12, 3, 12);
        break;
      }

      case PropType.FENCE_V: {
        ctx.fillStyle = '#875a34';
        ctx.fillRect(x - 2, y - 14, 4, 14);
        break;
      }

      case PropType.CASTLE_WALL: {
        // Shadow
        ctx.fillStyle = 'rgba(12, 16, 18, 0.34)';
        ctx.fillRect(x - 8, y - 2, 16, 4);
        // Stone wall body (16px wide, 24px tall)
        ctx.fillStyle = '#7b8087';
        ctx.fillRect(x - 8, y - 22, 16, 22);
        ctx.fillStyle = '#5c6066';
        ctx.fillRect(x - 8, y - 6, 16, 6);
        // Brick lines
        ctx.fillStyle = '#656a70';
        ctx.fillRect(x - 8, y - 15, 16, 1);
        ctx.fillRect(x - 8, y - 10, 16, 1);
        ctx.fillRect(x - 1, y - 15, 1, 5);
        ctx.fillRect(x + 4, y - 10, 1, 5);
        // Parapet & crenellations
        ctx.fillStyle = '#9aa0a8';
        ctx.fillRect(x - 8, y - 24, 16, 3);
        ctx.fillStyle = '#858b94';
        ctx.fillRect(x - 8, y - 27, 5, 3);
        ctx.fillRect(x + 2, y - 27, 5, 3);
        break;
      }

      case PropType.CASTLE_TOWER: {
        const wave = Math.sin(time * 5 + x) > 0 ? 1 : 0;
        // Ground shadow
        ctx.fillStyle = 'rgba(12, 16, 18, 0.38)';
        ctx.fillRect(x - 14, y - 3, 28, 5);
        // Stone tower shaft
        ctx.fillStyle = '#737880';
        ctx.fillRect(x - 11, y - 36, 22, 36);
        ctx.fillStyle = '#8f959e';
        ctx.fillRect(x - 10, y - 35, 8, 33);
        ctx.fillStyle = '#565a61';
        ctx.fillRect(x + 5, y - 35, 6, 35);
        // Stone base trim
        ctx.fillStyle = '#4c5057';
        ctx.fillRect(x - 12, y - 5, 24, 5);
        // Arrow slit window
        ctx.fillStyle = '#1e242b';
        ctx.fillRect(x - 1, y - 23, 2, 7);
        // Battlement crown
        ctx.fillStyle = '#9aa0a8';
        ctx.fillRect(x - 13, y - 40, 26, 5);
        ctx.fillStyle = '#656a70';
        ctx.fillRect(x - 13, y - 36, 26, 2);
        // Royal blue conical spire roof
        ctx.fillStyle = '#1d4d7a';
        ctx.fillRect(x - 12, y - 45, 24, 6);
        ctx.fillStyle = '#28649c';
        ctx.fillRect(x - 9, y - 51, 18, 6);
        ctx.fillStyle = '#367cbd';
        ctx.fillRect(x - 5, y - 56, 10, 5);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x - 1, y - 61, 2, 5);
        // Fluttering royal pennant
        ctx.fillStyle = '#b82838';
        ctx.fillRect(x + 1, y - 60 + wave, 7, 3);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x + 2, y - 59 + wave, 2, 1);
        break;
      }

      case PropType.CASTLE_KEEP: {
        const wave = Math.sin(time * 4.5) > 0 ? 1 : 0;
        // Grand shadow
        ctx.fillStyle = 'rgba(10, 14, 16, 0.42)';
        ctx.fillRect(x - 50, y - 4, 100, 7);

        // Main Citadel Masonry (92px wide, 44px high wall)
        ctx.fillStyle = '#858a91';
        ctx.fillRect(x - 46, y - 44, 92, 44);
        ctx.fillStyle = '#a0a6ad';
        ctx.fillRect(x - 44, y - 42, 34, 38);
        ctx.fillStyle = '#666b73';
        ctx.fillRect(x + 24, y - 42, 22, 42);
        ctx.fillStyle = '#53575e';
        ctx.fillRect(x - 46, y - 6, 92, 6);

        // Upper Throne Hall Tier
        ctx.fillStyle = '#9298a1';
        ctx.fillRect(x - 28, y - 64, 56, 22);
        ctx.fillStyle = '#abb1ba';
        ctx.fillRect(x - 26, y - 62, 20, 18);

        // Twin Side Turrets
        for (const side of [-1, 1]) {
          const tx = x + side * 38;
          ctx.fillStyle = '#757a82';
          ctx.fillRect(tx - 8, y - 56, 16, 56);
          ctx.fillStyle = '#959ba3';
          ctx.fillRect(tx - 6, y - 56, 5, 52);
          // Turret Royal Blue Roof
          ctx.fillStyle = '#1d4d7a';
          ctx.fillRect(tx - 10, y - 63, 20, 7);
          ctx.fillStyle = '#28649c';
          ctx.fillRect(tx - 7, y - 69, 14, 6);
          ctx.fillStyle = '#367cbd';
          ctx.fillRect(tx - 4, y - 74, 8, 5);
          ctx.fillStyle = '#eab308';
          ctx.fillRect(tx - 1, y - 78, 2, 4);
        }

        // Central Spire Roof
        ctx.fillStyle = '#1b4770';
        ctx.fillRect(x - 30, y - 70, 60, 7);
        ctx.fillStyle = '#28649c';
        ctx.fillRect(x - 22, y - 78, 44, 8);
        ctx.fillStyle = '#367cbd';
        ctx.fillRect(x - 13, y - 85, 26, 7);
        ctx.fillStyle = '#4c94d6';
        ctx.fillRect(x - 6, y - 91, 12, 6);
        // Gold Spire & Royal Flag
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x - 1, y - 99, 2, 8);
        ctx.fillStyle = '#b82838';
        ctx.fillRect(x + 1, y - 98 + wave, 11, 5);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x + 3, y - 96 + wave, 4, 2);

        // Crenellations along main battlement
        for (let bx = -44; bx <= 38; bx += 8) {
          ctx.fillStyle = '#b2b8c2';
          ctx.fillRect(x + bx, y - 47, 5, 3);
        }

        // Grand Arched Royal Gate Doors
        ctx.fillStyle = '#474b52';
        ctx.fillRect(x - 12, y - 24, 24, 24);
        ctx.fillStyle = '#d4a74a';
        ctx.fillRect(x - 10, y - 22, 20, 22);
        ctx.fillStyle = '#63381d';
        ctx.fillRect(x - 8, y - 20, 16, 20);
        ctx.fillStyle = '#452410';
        ctx.fillRect(x - 1, y - 20, 2, 20);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x - 3, y - 10, 1, 2);
        ctx.fillRect(x + 2, y - 10, 1, 2);

        // Royal Crest & Stained Glass Windows
        ctx.fillStyle = '#9e1f2d';
        ctx.fillRect(x - 6, y - 36, 12, 8);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x - 4, y - 34, 8, 4);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x - 2, y - 33, 4, 2);

        for (const wx of [-26, 20]) {
          ctx.fillStyle = '#2d333b';
          ctx.fillRect(x + wx, y - 24, 7, 11);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(x + wx + 1, y - 23, 5, 9);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(x + wx + 2, y - 22, 3, 3);
        }
        // Upper Throne Hall Windows
        for (const wx of [-15, -3, 9]) {
          ctx.fillStyle = '#2d333b';
          ctx.fillRect(x + wx, y - 56, 6, 8);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(x + wx + 1, y - 55, 4, 6);
        }
        break;
      }

      case PropType.ROYAL_BANNER: {
        const sway = Math.sin(time * 4.5 + x) > 0.2 ? 1 : 0;
        ctx.fillStyle = 'rgba(12, 16, 18, 0.25)';
        ctx.fillRect(x - 4, y - 2, 8, 3);
        // Pole
        ctx.fillStyle = '#5c3c22';
        ctx.fillRect(x - 1, y - 26, 2, 26);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x - 2, y - 28, 4, 2);
        ctx.fillRect(x - 5, y - 24, 10, 2);
        // Banner cloth
        ctx.fillStyle = '#9e1f2d';
        ctx.fillRect(x - 4 + sway, y - 22, 8, 12);
        ctx.fillRect(x - 2 + sway, y - 10, 4, 3);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x - 2 + sway, y - 19, 4, 4);
        break;
      }

      case PropType.ROYAL_FOUNTAIN: {
        const splash = Math.floor(time * 6) % 2;
        ctx.fillStyle = 'rgba(12, 16, 18, 0.3)';
        ctx.fillRect(x - 16, y - 2, 32, 4);
        // Outer stone basin
        ctx.fillStyle = '#9ba1a8';
        ctx.fillRect(x - 15, y - 9, 30, 9);
        ctx.fillStyle = '#c4c9cf';
        ctx.fillRect(x - 14, y - 10, 28, 3);
        // Water pool
        ctx.fillStyle = '#2b7bb3';
        ctx.fillRect(x - 12, y - 9, 24, 5);
        ctx.fillStyle = '#60b6eb';
        ctx.fillRect(x - 10 + splash * 2, y - 8, 6, 1);
        ctx.fillRect(x + 2 - splash * 2, y - 6, 6, 1);
        // Center pedestal
        ctx.fillStyle = '#b4bac2';
        ctx.fillRect(x - 4, y - 20, 8, 13);
        ctx.fillStyle = '#d5dbe3';
        ctx.fillRect(x - 7, y - 18, 14, 3);
        // Animated water jet
        ctx.fillStyle = '#93d8ff';
        ctx.fillRect(x - 1, y - 24 - splash, 2, 5);
        ctx.fillRect(x - 4, y - 21 + splash, 2, 3);
        ctx.fillRect(x + 2, y - 21 + splash, 2, 3);
        break;
      }

      case PropType.ROYAL_GUARD: {
        const idle = Math.sin(time * 2.5 + x) > 0.7 ? 1 : 0;
        ctx.fillStyle = 'rgba(12, 16, 18, 0.34)';
        ctx.fillRect(x - 5, y - 2, 10, 3);
        // Boots & legs
        ctx.fillStyle = '#323740';
        ctx.fillRect(x - 3, y - 4, 2, 4);
        ctx.fillRect(x + 1, y - 4, 2, 4);
        // Silver armor & crimson tabard
        ctx.fillStyle = '#9ba3ad';
        ctx.fillRect(x - 4, y - 10 + idle, 8, 6);
        ctx.fillStyle = '#9e1f2d';
        ctx.fillRect(x - 2, y - 9 + idle, 4, 5);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x - 1, y - 8 + idle, 2, 2);
        // Helmet & plume
        ctx.fillStyle = '#b8c0c9';
        ctx.fillRect(x - 3, y - 15 + idle, 6, 5);
        ctx.fillStyle = '#1b1f26';
        ctx.fillRect(x - 2, y - 13 + idle, 4, 1);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(x - 1, y - 18 + idle, 3, 3);
        // Halberd spear
        ctx.fillStyle = '#694426';
        ctx.fillRect(x + 5, y - 18, 1, 18);
        ctx.fillStyle = '#d1d5db';
        ctx.fillRect(x + 4, y - 21, 3, 4);
        break;
      }

      case PropType.MARKET_STALL: {
        ctx.fillStyle = 'rgba(12, 16, 18, 0.32)';
        ctx.fillRect(x - 16, y - 2, 32, 4);
        // Counter & posts
        ctx.fillStyle = '#694426';
        ctx.fillRect(x - 14, y - 8, 28, 8);
        ctx.fillStyle = '#8a5b34';
        ctx.fillRect(x - 13, y - 9, 26, 3);
        ctx.fillRect(x - 14, y - 22, 2, 14);
        ctx.fillRect(x + 12, y - 22, 2, 14);
        // Goods on counter
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x - 9, y - 11, 3, 2);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x - 2, y - 11, 4, 2);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(x + 6, y - 11, 3, 2);
        // Striped Awning
        const mainColor = (prop.variant ?? 0) % 2 === 0 ? '#b82838' : '#2563eb';
        for (let sx = -16; sx < 16; sx += 4) {
          ctx.fillStyle = (sx / 4) % 2 === 0 ? mainColor : '#f3ebd3';
          ctx.fillRect(x + sx, y - 25, 4, 7);
        }
        ctx.fillStyle = '#1f1610';
        ctx.fillRect(x - 16, y - 26, 32, 1);
        break;
      }
    }
  }
}
