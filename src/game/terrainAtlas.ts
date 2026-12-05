import cliffRockUrl from '../assets/images/rpg_cliff_rock_1796427533270.jpg';
import dirtTerrainUrl from '../assets/images/rpg_dirt_terrain_1796427531120.jpg';
import grassTerrainUrl from '../assets/images/rpg_grass_terrain_1796427532058.jpg';
import royalCourtyardUrl from '../assets/images/rpg_royal_courtyard_1796427532794.jpg';
import stonePavingUrl from '../assets/images/rpg_stone_paving_1796427531398.jpg';
import waterTerrainUrl from '../assets/images/rpg_water_terrain_1796427531442.jpg';
import { TileType } from './types';

export const BAKED_TILE_PX = 64;
export const GRID_SPAN = 4; // 4x4 seamless tile sheet (256x256)
const SHEET_PX = BAKED_TILE_PX * GRID_SPAN;

interface LoadedTerrainImages {
  grass: HTMLImageElement;
  dirt: HTMLImageElement;
  stone: HTMLImageElement;
  water: HTMLImageElement;
  cliff: HTMLImageElement;
  royal: HTMLImageElement;
}

const TERRAIN_URLS: Record<keyof LoadedTerrainImages, string> = {
  grass: grassTerrainUrl,
  dirt: dirtTerrainUrl,
  stone: stonePavingUrl,
  water: waterTerrainUrl,
  cliff: cliffRockUrl,
  royal: royalCourtyardUrl,
};

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return [c, ctx];
}

/**
 * Creates a seamless wrapping SHEET_PX x SHEET_PX canvas from an input texture
 * using a toroidal 2D cosine cross-fade along wrap boundaries so 4x4 slices join invisibly.
 */
function buildSeamlessSheet(
  img: HTMLImageElement,
  sx = 0,
  sy = 0,
  sw = img.width,
  sh = img.height,
  tint?: { rMul: number; gMul: number; bMul: number; rAdd?: number; gAdd?: number; bAdd?: number; soften?: number }
): HTMLCanvasElement {
  const [srcC, srcCtx] = makeCanvas(SHEET_PX, SHEET_PX);
  srcCtx.drawImage(img, sx, sy, sw, sh, 0, 0, SHEET_PX, SHEET_PX);
  const raw = srcCtx.getImageData(0, 0, SHEET_PX, SHEET_PX);
  const src = raw.data;

  // Compute average color for optional softening (keeps background calm behind sprites)
  let avgR = 0;
  let avgG = 0;
  let avgB = 0;
  const totalPx = SHEET_PX * SHEET_PX;
  for (let i = 0; i < totalPx; i++) {
    const o = i * 4;
    avgR += src[o];
    avgG += src[o + 1];
    avgB += src[o + 2];
  }
  avgR /= totalPx;
  avgG /= totalPx;
  avgB /= totalPx;

  if (tint) {
    const soften = tint.soften ?? 0;
    const rAdd = tint.rAdd ?? 0;
    const gAdd = tint.gAdd ?? 0;
    const bAdd = tint.bAdd ?? 0;
    for (let i = 0; i < totalPx; i++) {
      const o = i * 4;
      let r = src[o] * (1 - soften) + avgR * soften;
      let g = src[o + 1] * (1 - soften) + avgG * soften;
      let b = src[o + 2] * (1 - soften) + avgB * soften;
      r = r * tint.rMul + rAdd;
      g = g * tint.gMul + gAdd;
      b = b * tint.bMul + bAdd;
      src[o] = Math.max(0, Math.min(255, Math.round(r)));
      src[o + 1] = Math.max(0, Math.min(255, Math.round(g)));
      src[o + 2] = Math.max(0, Math.min(255, Math.round(b)));
    }
  }

  // Toroidal half-shift cross-fade along a 24px border band so left/right & top/bottom wrap seamlessly
  const band = 24;
  const outImg = new ImageData(SHEET_PX, SHEET_PX);
  const out = outImg.data;
  const half = SHEET_PX >> 1;

  for (let y = 0; y < SHEET_PX; y++) {
    const dyEdge = Math.min(y, SHEET_PX - 1 - y);
    const wy = dyEdge < band ? 0.5 * (1 - Math.cos((Math.PI * dyEdge) / band)) : 1;

    for (let x = 0; x < SHEET_PX; x++) {
      const dxEdge = Math.min(x, SHEET_PX - 1 - x);
      const wx = dxEdge < band ? 0.5 * (1 - Math.cos((Math.PI * dxEdge) / band)) : 1;
      const wCenter = wx * wy;

      const sxShift = (x + half) % SHEET_PX;
      const syShift = (y + half) % SHEET_PX;

      const oA = (y * SHEET_PX + x) * 4;
      const oB = (syShift * SHEET_PX + sxShift) * 4;

      out[oA] = Math.round(src[oA] * wCenter + src[oB] * (1 - wCenter));
      out[oA + 1] = Math.round(src[oA + 1] * wCenter + src[oB + 1] * (1 - wCenter));
      out[oA + 2] = Math.round(src[oA + 2] * wCenter + src[oB + 2] * (1 - wCenter));
      out[oA + 3] = 255;
    }
  }

  srcCtx.putImageData(outImg, 0, 0);
  return srcC;
}

function sliceGridTiles(
  sheet: HTMLCanvasElement,
  tileCache: Map<string, HTMLCanvasElement>,
  type: TileType,
  decorator?: (ctx: CanvasRenderingContext2D, gx: number, gy: number) => void
): void {
  for (let gy = 0; gy < GRID_SPAN; gy++) {
    for (let gx = 0; gx < GRID_SPAN; gx++) {
      const [c, ctx] = makeCanvas(BAKED_TILE_PX, BAKED_TILE_PX);
      ctx.drawImage(
        sheet,
        gx * BAKED_TILE_PX,
        gy * BAKED_TILE_PX,
        BAKED_TILE_PX,
        BAKED_TILE_PX,
        0,
        0,
        BAKED_TILE_PX,
        BAKED_TILE_PX
      );
      decorator?.(ctx, gx, gy);
      tileCache.set(`${type}_g_${gx}_${gy}`, c);
    }
  }
}

function drawTinyWildflowers(ctx: CanvasRenderingContext2D, gx: number, gy: number): void {
  const clusters: Array<[number, number, string, string]> = [
    [15 + ((gx * 7) % 10), 17 + ((gy * 5) % 10), '#f8f2e2', '#d9a441'],
    [42 + ((gy * 9) % 10), 23 + ((gx * 11) % 10), '#f6d575', '#b87624'],
    [26 + ((gx * 13) % 12), 46 + ((gy * 7) % 8), '#f5bfd0', '#e8a038'],
  ];

  // Delicate rounded meadow blossoms matching rpg_flower_bush
  clusters.forEach(([fx, fy, petalColor, coreColor], idx) => {
    if ((gx + gy + idx) % 2 !== 0) return;

    // Soft leaf halo underneath
    ctx.fillStyle = 'rgba(42, 66, 36, 0.72)';
    ctx.beginPath();
    ctx.ellipse(fx, fy + 1.2, 4.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4 soft rounded petals
    ctx.fillStyle = petalColor;
    const offsets: Array<[number, number]> = [
      [-1.7, 0],
      [1.7, 0],
      [0, -1.6],
      [0, 1.5],
    ];
    for (const [ox, oy] of offsets) {
      ctx.beginPath();
      ctx.arc(fx + ox, fy + oy, 1.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm pollen center
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(fx, fy, 1.05, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawTallGrassOverlay(ctx: CanvasRenderingContext2D, gx: number, gy: number): void {
  for (let i = 0; i < 6; i++) {
    const bx = 8 + ((i * 11 + gx * 9 + gy * 5) % 48);
    const by = 16 + ((i * 17 + gy * 11 + gx * 3) % 40);
    const sway = ((i + gx) % 2 === 0 ? 1 : -1) * 2.8;

    // Soft shadow at blade base
    ctx.fillStyle = 'rgba(28, 48, 26, 0.35)';
    ctx.beginPath();
    ctx.ellipse(bx + 1, by + 0.5, 4.5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Curved tapered grass blades
    for (let b = -1; b <= 1; b++) {
      const x0 = bx + b * 2.2;
      const tipX = x0 + sway + b * 1.4;
      const tipY = by - (7.5 + ((i + b + gy) % 3) * 1.5);

      ctx.fillStyle = b === 0 ? '#6e9c5a' : '#4a7340';
      ctx.beginPath();
      ctx.moveTo(x0 - 1.1, by);
      ctx.quadraticCurveTo(x0 + sway * 0.3, (by + tipY) * 0.5, tipX, tipY);
      ctx.quadraticCurveTo(x0 + sway * 0.5 + 1.1, (by + tipY) * 0.55, x0 + 1.1, by);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(28, 46, 26, 0.5)';
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
  }
}

function drawForestLeafAccent(ctx: CanvasRenderingContext2D, gx: number, gy: number): void {
  // Subtle mossy woodland shade dapple
  if ((gx + gy) % 2 === 0) {
    const sx = 18 + ((gx * 19 + gy * 7) % 28);
    const sy = 20 + ((gy * 17 + gx * 5) % 26);
    ctx.fillStyle = 'rgba(20, 34, 22, 0.2)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 12, 8, (gx % 3) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft mossy clover tuft
  if ((gx + gy) % 2 === 1) {
    const mx = 20 + ((gy * 19) % 28);
    const my = 38 + ((gx * 11) % 18);
    ctx.fillStyle = 'rgba(31, 48, 29, 0.65)';
    ctx.beginPath();
    ctx.ellipse(mx, my + 0.5, 4.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c874b';
    ctx.beginPath();
    ctx.arc(mx - 1.5, my, 1.8, 0, Math.PI * 2);
    ctx.arc(mx + 1.5, my, 1.6, 0, Math.PI * 2);
    ctx.arc(mx, my - 1.2, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Occasional warm fallen woodland leaf
  if ((gx * 3 + gy) % 3 === 0) {
    const lx = 14 + ((gx * 13) % 34);
    const ly = 16 + ((gy * 17) % 32);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(((gx + gy) % 5) * 0.45);
    ctx.fillStyle = '#253322';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.3, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#99643d';
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.5, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSandRippleOverlay(ctx: CanvasRenderingContext2D, gx: number, gy: number): void {
  const rx = 10 + ((gx * 17) % 22);
  const ry = 18 + ((gy * 19) % 26);

  ctx.lineCap = 'round';
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 246, 218, 0.28)';
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.quadraticCurveTo(rx + 10, ry - 2.5, rx + 20, ry);
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(148, 114, 70, 0.22)';
  ctx.beginPath();
  ctx.moveTo(rx + 2, ry + 2.5);
  ctx.quadraticCurveTo(rx + 10, ry + 0.5, rx + 18, ry + 2.5);
  ctx.stroke();
}

function drawRuinMossAndCracks(ctx: CanvasRenderingContext2D, gx: number, gy: number): void {
  if ((gx + gy) % 2 === 0) {
    const mx = 14 + ((gx * 13) % 32);
    const my = 16 + ((gy * 11) % 32);
    ctx.fillStyle = 'rgba(46, 78, 45, 0.46)';
    ctx.beginPath();
    ctx.ellipse(mx, my, 6.5, 4, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(98, 140, 82, 0.5)';
    ctx.beginPath();
    ctx.ellipse(mx - 1, my - 0.8, 4.2, 2.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Generates a crisp, seamless 256x256 royal ivory-marble courtyard sheet
 * using clean marble veining sampled from imgs.royal (avoids blurry geometric double-lines).
 */
function buildRoyalMarbleCourtyardSheet(royalImg: HTMLImageElement): HTMLCanvasElement {
  // Sample a clean marble interior patch from imgs.royal for subtle organic stone grain
  const [grainC, grainCtx] = makeCanvas(64, 64);
  grainCtx.drawImage(
    royalImg,
    Math.floor(royalImg.width * 0.19),
    Math.floor(royalImg.height * 0.04),
    Math.floor(royalImg.width * 0.12),
    Math.floor(royalImg.height * 0.12),
    0,
    0,
    64,
    64
  );
  const gData = grainCtx.getImageData(0, 0, 64, 64).data;

  const [sheet, ctx] = makeCanvas(SHEET_PX, SHEET_PX);
  const out = ctx.createImageData(SHEET_PX, SHEET_PX);
  const dst = out.data;

  // Base warm ivory-pearl marble slab field with subtle seamless toroidal stone grain
  for (let y = 0; y < SHEET_PX; y++) {
    for (let x = 0; x < SHEET_PX; x++) {
      const gx = (x + Math.floor(y / 64) * 19) % 64;
      const gy = (y + Math.floor(x / 64) * 13) % 64;
      const go = (gy * 64 + gx) * 4;

      // Normalize grain around warm royal limestone/marble (#ebe5d8)
      const gr = gData[go];
      const gg = gData[go + 1];
      const gb = gData[go + 2];
      const delta = ((gr + gg + gb) / 3 - 232) * 0.45;

      const doff = (y * SHEET_PX + x) * 4;
      dst[doff] = Math.max(200, Math.min(248, Math.round(234 + delta)));
      dst[doff + 1] = Math.max(196, Math.min(244, Math.round(229 + delta)));
      dst[doff + 2] = Math.max(186, Math.min(236, Math.round(218 + delta)));
      dst[doff + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);

  // Paint crisp, balanced 64x64 courtyard flagstones (2x2 sub-slabs per 64px tile)
  for (let ty = 0; ty < GRID_SPAN; ty++) {
    for (let tx = 0; tx < GRID_SPAN; tx++) {
      const ox = tx * BAKED_TILE_PX;
      const oy = ty * BAKED_TILE_PX;

      // Subtle alternating stone value per 32x32 slab
      for (let sy = 0; sy < 2; sy++) {
        for (let sx = 0; sx < 2; sx++) {
          const px = ox + sx * 32;
          const py = oy + sy * 32;
          const shade = (tx + ty + sx + sy) % 3;
          if (shade === 0) {
            ctx.fillStyle = 'rgba(255, 252, 245, 0.22)';
            ctx.fillRect(px + 2, py + 2, 28, 28);
          } else if (shade === 2) {
            ctx.fillStyle = 'rgba(182, 174, 160, 0.14)';
            ctx.fillRect(px + 2, py + 2, 28, 28);
          }

          // Top-left crisp highlight & bottom-right bevel shadow
          ctx.fillStyle = 'rgba(255, 255, 250, 0.55)';
          ctx.fillRect(px + 1, py + 1, 30, 1);
          ctx.fillRect(px + 1, py + 1, 1, 30);

          ctx.fillStyle = 'rgba(154, 147, 136, 0.45)';
          ctx.fillRect(px + 1, py + 30, 30, 1);
          ctx.fillRect(px + 30, py + 1, 1, 30);

          // Soft stone mortar seam
          ctx.fillStyle = 'rgba(122, 118, 112, 0.58)';
          ctx.fillRect(px, py, 32, 1);
          ctx.fillRect(px, py, 1, 32);
        }
      }

      // Subtle royal diamond corner inlay at center of every 64x64 tile
      const cx = ox + 32;
      const cy = oy + 32;
      ctx.fillStyle = '#a89f91';
      ctx.fillRect(cx - 2, cy - 2, 5, 5);
      ctx.fillStyle = '#d4b36a';
      ctx.fillRect(cx - 1, cy - 1, 3, 3);
    }
  }

  return sheet;
}

/**
 * Edge-aware crimson Royal Carpet runner resting cleanly atop the Royal Courtyard marble.
 * Bitmask: 1=leftEdge, 2=rightEdge, 4=topEnd, 8=bottomEnd, 16=rowPhase
 */
function bakeRoyalCarpetTile(
  royalSheet: HTMLCanvasElement,
  mask: number
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(BAKED_TILE_PX, BAKED_TILE_PX);
  const leftEdge = (mask & 1) !== 0;
  const rightEdge = (mask & 2) !== 0;
  const topEnd = (mask & 4) !== 0;
  const bottomEnd = (mask & 8) !== 0;
  const phase = (mask & 16) !== 0;

  // Draw matching royal marble courtyard underneath so carpet edges sit naturally on stone
  ctx.drawImage(royalSheet, 0, 0, BAKED_TILE_PX, BAKED_TILE_PX, 0, 0, BAKED_TILE_PX, BAKED_TILE_PX);

  const marginLeft = leftEdge ? 5 : 0;
  const marginRight = rightEdge ? 5 : 0;
  const marginTop = topEnd ? 5 : 0;
  const marginBottom = bottomEnd ? 5 : 0;

  const rx = marginLeft;
  const ry = marginTop;
  const rw = BAKED_TILE_PX - marginLeft - marginRight;
  const rh = BAKED_TILE_PX - marginTop - marginBottom;

  // Soft grounded carpet drop shadow on the courtyard marble
  ctx.fillStyle = 'rgba(32, 24, 24, 0.24)';
  ctx.fillRect(
    rx + (leftEdge ? -2 : 0),
    ry + (topEnd ? 1 : 0),
    rw + (leftEdge ? 2 : 0) + (rightEdge ? 2 : 0),
    rh + (bottomEnd ? 2 : 0)
  );

  // Rich crimson velvet runner
  ctx.fillStyle = '#8c1d2b';
  ctx.fillRect(rx, ry, rw, rh);

  // Subtle vertical velvet sheen towards center
  if (!leftEdge && !rightEdge) {
    ctx.fillStyle = '#9e2333';
    ctx.fillRect(rx + 6, ry, rw - 12, rh);
  } else {
    ctx.fillStyle = '#992130';
    ctx.fillRect(rx + (leftEdge ? 8 : 0), ry, rw - (leftEdge ? 8 : 0) - (rightEdge ? 8 : 0), rh);
  }

  // Subtle woven diamond damask pattern
  ctx.fillStyle = '#781723';
  for (let y = ry + 4; y < ry + rh - 4; y += 8) {
    for (let x = rx + (leftEdge ? 10 : 4); x < rx + rw - (rightEdge ? 10 : 4); x += 8) {
      if (((x >> 3) + (y >> 3)) % 2 === 0) {
        ctx.fillRect(x, y, 3, 3);
      }
    }
  }

  // Outer dark crimson seam & ornate gold trim ONLY on true outer borders of the 3-wide carpet
  const drawBorderStrip = (bx: number, by: number, bw: number, bh: number) => {
    ctx.fillStyle = '#471018';
    ctx.fillRect(bx, by, bw, bh);
  };
  if (leftEdge) {
    drawBorderStrip(rx, ry, 2, rh);
    ctx.fillStyle = '#d4a648';
    ctx.fillRect(rx + 2, ry, 4, rh);
    ctx.fillStyle = '#f5db82';
    ctx.fillRect(rx + 3, ry, 1, rh);
    ctx.fillStyle = '#5c141d';
    ctx.fillRect(rx + 6, ry, 2, rh);
  }
  if (rightEdge) {
    drawBorderStrip(rx + rw - 2, ry, 2, rh);
    ctx.fillStyle = '#d4a648';
    ctx.fillRect(rx + rw - 6, ry, 4, rh);
    ctx.fillStyle = '#f5db82';
    ctx.fillRect(rx + rw - 4, ry, 1, rh);
    ctx.fillStyle = '#5c141d';
    ctx.fillRect(rx + rw - 8, ry, 2, rh);
  }
  if (topEnd) {
    drawBorderStrip(rx, ry, rw, 2);
    ctx.fillStyle = '#d4a648';
    ctx.fillRect(rx + (leftEdge ? 2 : 0), ry + 2, rw - (leftEdge ? 2 : 0) - (rightEdge ? 2 : 0), 4);
    ctx.fillStyle = '#f5db82';
    ctx.fillRect(rx + (leftEdge ? 3 : 0), ry + 3, rw - (leftEdge ? 3 : 0) - (rightEdge ? 3 : 0), 1);
    ctx.fillStyle = '#5c141d';
    ctx.fillRect(rx + (leftEdge ? 6 : 0), ry + 6, rw - (leftEdge ? 6 : 0) - (rightEdge ? 6 : 0), 2);
  }
  if (bottomEnd) {
    drawBorderStrip(rx, ry + rh - 2, rw, 2);
    ctx.fillStyle = '#d4a648';
    ctx.fillRect(rx + (leftEdge ? 2 : 0), ry + rh - 6, rw - (leftEdge ? 2 : 0) - (rightEdge ? 2 : 0), 4);
    ctx.fillStyle = '#f5db82';
    ctx.fillRect(rx + (leftEdge ? 3 : 0), ry + rh - 4, rw - (leftEdge ? 3 : 0) - (rightEdge ? 3 : 0), 1);
    ctx.fillStyle = '#5c141d';
    ctx.fillRect(rx + (leftEdge ? 6 : 0), ry + rh - 8, rw - (leftEdge ? 6 : 0) - (rightEdge ? 6 : 0), 2);
  }

  // Center column (neither leftEdge nor rightEdge): royal golden runner motif & crest
  if (!leftEdge && !rightEdge) {
    const cx = 32;
    const cy = 32;
    ctx.fillStyle = 'rgba(212, 166, 72, 0.28)';
    ctx.fillRect(cx - 10, ry, 1, rh);
    ctx.fillRect(cx + 9, ry, 1, rh);

    if (phase && !topEnd && !bottomEnd) {
      // Ornate royal crest medallion
      ctx.fillStyle = '#5c141d';
      ctx.fillRect(cx - 10, cy - 10, 20, 20);
      ctx.fillStyle = '#d4a648';
      ctx.fillRect(cx - 2, cy - 9, 4, 18);
      ctx.fillRect(cx - 9, cy - 2, 18, 4);
      ctx.fillRect(cx - 6, cy - 6, 12, 12);
      ctx.fillStyle = '#f7df8d';
      ctx.fillRect(cx - 3, cy - 3, 6, 6);
      ctx.fillRect(cx - 1, cy - 7, 2, 14);
      ctx.fillRect(cx - 7, cy - 1, 14, 2);
    } else {
      // Linking gold diamond ornament
      ctx.fillStyle = '#d4a648';
      ctx.fillRect(cx - 3, cy - 3, 6, 6);
      ctx.fillStyle = '#f7df8d';
      ctx.fillRect(cx - 1, cy - 1, 2, 2);
    }
  }

  return c;
}

function bakeWoodBridgeTile(variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(BAKED_TILE_PX, BAKED_TILE_PX);
  ctx.imageSmoothingEnabled = false;

  // Warm dark-ink timber outline & oak planks matching cottages/shops
  ctx.fillStyle = '#382213';
  ctx.fillRect(0, 0, BAKED_TILE_PX, BAKED_TILE_PX);

  for (let py = 0; py < BAKED_TILE_PX; py += 16) {
    ctx.fillStyle = '#8b5a34';
    ctx.fillRect(0, py + 2, BAKED_TILE_PX, 12);
    ctx.fillStyle = '#a36e42';
    ctx.fillRect(0, py + 3, BAKED_TILE_PX, 5);
    ctx.fillStyle = '#6e4323';
    ctx.fillRect(0, py + 11, BAKED_TILE_PX, 3);

    // Subtle wood grain & iron nail heads
    ctx.fillStyle = '#b57f50';
    ctx.fillRect(10 + ((py / 16) % 2) * 14, py + 4, 18, 2);
    ctx.fillStyle = '#382213';
    ctx.fillRect(12, py + 6, 2, 2);
    ctx.fillRect(50, py + 6, 2, 2);
  }

  const drawLeftRail = variant === 0 || variant === 3;
  const drawRightRail = variant === 2 || variant === 3;

  if (drawLeftRail) {
    ctx.fillStyle = '#29180d';
    ctx.fillRect(0, 0, 11, BAKED_TILE_PX);
    ctx.fillStyle = '#6e4323';
    ctx.fillRect(2, 0, 7, BAKED_TILE_PX);
    ctx.fillStyle = '#9c663b';
    ctx.fillRect(3, 0, 3, BAKED_TILE_PX);
    // Rope post
    ctx.fillStyle = '#29180d';
    ctx.fillRect(0, 4, 12, 14);
    ctx.fillStyle = '#b57f50';
    ctx.fillRect(2, 6, 8, 10);
  }

  if (drawRightRail) {
    ctx.fillStyle = '#29180d';
    ctx.fillRect(BAKED_TILE_PX - 11, 0, 11, BAKED_TILE_PX);
    ctx.fillStyle = '#6e4323';
    ctx.fillRect(BAKED_TILE_PX - 9, 0, 7, BAKED_TILE_PX);
    ctx.fillStyle = '#9c663b';
    ctx.fillRect(BAKED_TILE_PX - 8, 0, 3, BAKED_TILE_PX);
    // Rope post
    ctx.fillStyle = '#29180d';
    ctx.fillRect(BAKED_TILE_PX - 12, 4, 12, 14);
    ctx.fillStyle = '#b57f50';
    ctx.fillRect(BAKED_TILE_PX - 10, 6, 8, 10);
  }

  return c;
}

/**
 * Edge-aware carved ashlar Stone Bridge matching the warm gray-beige castle masonry.
 * Bitmask: 1=leftEdge, 2=rightEdge, 4=topEnd, 8=bottomEnd
 */
function bakeStoneBridgeTile(
  royalSheet: HTMLCanvasElement,
  mask: number
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(BAKED_TILE_PX, BAKED_TILE_PX);
  const leftEdge = (mask & 1) !== 0;
  const rightEdge = (mask & 2) !== 0;
  const topEnd = (mask & 4) !== 0;
  const bottomEnd = (mask & 8) !== 0;

  // Base subtle stone grain derived from marble sheet, tinted into warm castle ashlar gray (#b6b9bf)
  ctx.drawImage(royalSheet, 0, 0, BAKED_TILE_PX, BAKED_TILE_PX, 0, 0, BAKED_TILE_PX, BAKED_TILE_PX);
  ctx.fillStyle = 'rgba(130, 138, 150, 0.42)';
  ctx.fillRect(0, 0, BAKED_TILE_PX, BAKED_TILE_PX);

  // Clean horizontal stone deck flagstones (4 courses of 16px)
  for (let row = 0; row < 4; row++) {
    const py = row * 16;
    const offset = (row % 2) * 16;

    // Slight block tone variation
    ctx.fillStyle = row % 2 === 0 ? 'rgba(232, 234, 238, 0.24)' : 'rgba(165, 170, 178, 0.16)';
    ctx.fillRect(0, py + 1, BAKED_TILE_PX, 14);

    // Top bevel highlight & bottom edge shadow
    ctx.fillStyle = 'rgba(242, 244, 248, 0.5)';
    ctx.fillRect(0, py + 1, BAKED_TILE_PX, 1);
    ctx.fillStyle = 'rgba(84, 90, 100, 0.55)';
    ctx.fillRect(0, py + 15, BAKED_TILE_PX, 1);

    // Vertical ashlar joint lines
    for (let bx = offset; bx < BAKED_TILE_PX; bx += 32) {
      ctx.fillStyle = 'rgba(84, 90, 100, 0.52)';
      ctx.fillRect(bx, py, 1, 16);
      ctx.fillStyle = 'rgba(242, 244, 248, 0.35)';
      ctx.fillRect(bx + 1, py + 1, 1, 14);
    }
  }

  // Subtle royal threshold bevel at bridge entry/exit ends
  if (topEnd) {
    ctx.fillStyle = 'rgba(242, 244, 248, 0.45)';
    ctx.fillRect(0, 0, BAKED_TILE_PX, 2);
  }
  if (bottomEnd) {
    ctx.fillStyle = 'rgba(62, 68, 78, 0.5)';
    ctx.fillRect(0, BAKED_TILE_PX - 2, BAKED_TILE_PX, 2);
  }

  const drawParapet = (isLeft: boolean) => {
    const px = isLeft ? 0 : BAKED_TILE_PX - 11;
    // Outer ink outline & moat drop-shadow edge
    ctx.fillStyle = '#2b303a';
    ctx.fillRect(px, 0, 11, BAKED_TILE_PX);

    // Inner stone parapet rail body
    ctx.fillStyle = '#8b919c';
    ctx.fillRect(px + (isLeft ? 2 : 1), 0, 8, BAKED_TILE_PX);

    // Highlight coping top ridge
    ctx.fillStyle = '#c8cdd6';
    ctx.fillRect(px + (isLeft ? 3 : 2), 0, 4, BAKED_TILE_PX);

    // Stone coping block joints along parapet
    ctx.fillStyle = '#4e5461';
    for (let jy = 16; jy < BAKED_TILE_PX; jy += 16) {
      ctx.fillRect(px + 2, jy, 7, 1);
    }

    // Inner curb shadow onto bridge deck
    ctx.fillStyle = 'rgba(28, 34, 44, 0.28)';
    ctx.fillRect(isLeft ? 11 : BAKED_TILE_PX - 14, 0, 3, BAKED_TILE_PX);

    // Compact carved stone post finial ONLY at top/bottom bridge ends (never cluttering the middle!)
    const drawCornerPost = (py: number) => {
      const postX = isLeft ? 0 : BAKED_TILE_PX - 13;
      ctx.fillStyle = '#252933';
      ctx.fillRect(postX, py, 13, 14);
      ctx.fillStyle = '#9aa0ab';
      ctx.fillRect(postX + 2, py + 2, 9, 10);
      ctx.fillStyle = '#d4d8e0';
      ctx.fillRect(postX + 3, py + 3, 6, 4);
      // Small royal blue & gold crest cap
      ctx.fillStyle = '#235391';
      ctx.fillRect(postX + 4, py + 5, 5, 4);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(postX + 5, py + 6, 3, 2);
    };

    if (topEnd) drawCornerPost(2);
    if (bottomEnd) drawCornerPost(BAKED_TILE_PX - 16);
  };

  if (leftEdge) drawParapet(true);
  if (rightEdge) drawParapet(false);

  return c;
}

function bakeRoyalMedallionTile(royalSheet: HTMLCanvasElement): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(BAKED_TILE_PX, BAKED_TILE_PX);
  ctx.drawImage(royalSheet, 0, 0, BAKED_TILE_PX, BAKED_TILE_PX, 0, 0, BAKED_TILE_PX, BAKED_TILE_PX);

  const cx = 32;
  const cy = 32;

  ctx.fillStyle = 'rgba(224, 218, 204, 0.85)';
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#8b8375';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 21, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#cf9f42';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 17, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp compass rose star
  ctx.fillStyle = '#7b818c';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 16);
  ctx.lineTo(cx + 4, cy - 4);
  ctx.lineTo(cx + 16, cy);
  ctx.lineTo(cx + 4, cy + 4);
  ctx.lineTo(cx, cy + 16);
  ctx.lineTo(cx - 4, cy + 4);
  ctx.lineTo(cx - 16, cy);
  ctx.lineTo(cx - 4, cy - 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#d4a648';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

function bakeShiftedWaterFrame(
  waterSheet: HTMLCanvasElement,
  shiftX: number,
  shiftY: number,
  deep: boolean
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(SHEET_PX, SHEET_PX);
  // Tile seamlessly with phase offset
  for (let ox = -SHEET_PX; ox <= SHEET_PX; ox += SHEET_PX) {
    for (let oy = -SHEET_PX; oy <= SHEET_PX; oy += SHEET_PX) {
      ctx.drawImage(waterSheet, ox + shiftX, oy + shiftY);
    }
  }
  if (deep) {
    ctx.fillStyle = 'rgba(18, 54, 94, 0.44)';
    ctx.fillRect(0, 0, SHEET_PX, SHEET_PX);
  }
  return c;
}

export function bakeCastleWallFromStone(): HTMLCanvasElement {
  const wallCanvas = document.createElement('canvas');
  wallCanvas.width = 64;
  wallCanvas.height = 104;
  const wctx = wallCanvas.getContext('2d')!;
  wctx.imageSmoothingEnabled = false;

  // Clean lightened warm-gray ashlar masonry matching Castle Keep & Castle Tower
  // Crenellation teeth
  const drawTooth = (tx: number) => {
    wctx.fillStyle = '#23262e';
    wctx.fillRect(tx, 0, 24, 18);
    wctx.fillStyle = '#b4b8bf';
    wctx.fillRect(tx + 2, 2, 20, 14);
    wctx.fillStyle = '#d6dae0';
    wctx.fillRect(tx + 2, 2, 20, 4);
  };
  drawTooth(2);
  drawTooth(38);

  // Main wall shaft
  wctx.fillStyle = '#23262e';
  wctx.fillRect(0, 14, 64, 90);
  wctx.fillStyle = '#9ca1aa';
  wctx.fillRect(2, 16, 60, 86);

  // Parapet stone ledge coping
  wctx.fillStyle = '#ced3db';
  wctx.fillRect(2, 16, 60, 7);
  wctx.fillStyle = '#5e6470';
  wctx.fillRect(2, 23, 60, 3);

  // Ashlar stone block courses
  const courseH = 14;
  for (let row = 0; row < 5; row++) {
    const cy = 26 + row * courseH;
    wctx.fillStyle = row % 2 === 0 ? '#a8adb6' : '#969ba4';
    wctx.fillRect(2, cy + 1, 60, courseH - 2);
    wctx.fillStyle = '#c4c9d1';
    wctx.fillRect(2, cy + 1, 60, 2);
    wctx.fillStyle = '#626873';
    wctx.fillRect(2, cy + courseH - 1, 60, 1);

    const jointX = row % 2 === 0 ? 32 : 16;
    wctx.fillRect(jointX, cy, 2, courseH);
    if (row % 2 === 1) {
      wctx.fillRect(48, cy, 2, courseH);
    }
  }

  // Base ground shadow shading
  wctx.fillStyle = 'rgba(28, 32, 42, 0.28)';
  wctx.fillRect(2, 82, 60, 20);
  return wallCanvas;
}

export function loadHarmonizedTerrain(
  onComplete: (
    tileCache: Map<string, HTMLCanvasElement>,
    castleWallSprite: HTMLCanvasElement
  ) => void
): void {
  const keys = Object.keys(TERRAIN_URLS) as Array<keyof LoadedTerrainImages>;
  const loaded: Partial<LoadedTerrainImages> = {};
  let remaining = keys.length;

  for (const key of keys) {
    const img = new Image();
    img.onload = () => {
      loaded[key] = img;
      remaining -= 1;
      if (remaining === 0) {
        const imgs = loaded as LoadedTerrainImages;
        const cache = new Map<string, HTMLCanvasElement>();

        // 1. Calm harmonious Grass, Meadow, Tall Grass & Forest Floor sharing same base
        const calmGrassSheet = buildSeamlessSheet(imgs.grass, 0, 0, imgs.grass.width, imgs.grass.height, {
          rMul: 1.02,
          gMul: 1.01,
          bMul: 0.96,
          soften: 0.38,
        });
        sliceGridTiles(calmGrassSheet, cache, TileType.GRASS);
        sliceGridTiles(calmGrassSheet, cache, TileType.MEADOW, drawTinyWildflowers);

        const lushGrassSheet = buildSeamlessSheet(imgs.grass, 0, 0, imgs.grass.width, imgs.grass.height, {
          rMul: 0.96,
          gMul: 1.0,
          bMul: 0.94,
          soften: 0.05,
        });
        sliceGridTiles(lushGrassSheet, cache, TileType.TALL_GRASS, drawTallGrassOverlay);

        const forestFloorSheet = buildSeamlessSheet(imgs.grass, 0, 0, imgs.grass.width, imgs.grass.height, {
          rMul: 0.72,
          gMul: 0.80,
          bMul: 0.72,
          soften: 0.28,
        });
        sliceGridTiles(forestFloorSheet, cache, TileType.FOREST_FLOOR, drawForestLeafAccent);

        // 2. Warm Dirt Path & Sunlit Sand
        const dirtSheet = buildSeamlessSheet(imgs.dirt, 0, 0, imgs.dirt.width, imgs.dirt.height, {
          rMul: 1.02,
          gMul: 1.0,
          bMul: 0.96,
          soften: 0.22,
        });
        sliceGridTiles(dirtSheet, cache, TileType.DIRT_PATH);

        const sandSheet = buildSeamlessSheet(imgs.dirt, 0, 0, imgs.dirt.width, imgs.dirt.height, {
          rMul: 1.15,
          gMul: 1.18,
          bMul: 1.15,
          rAdd: 28,
          gAdd: 28,
          bAdd: 12,
          soften: 0.58,
        });
        sliceGridTiles(sandSheet, cache, TileType.SAND, drawSandRippleOverlay);

        // 3. Harmonized Cobblestone Avenue & Ancient Mossy Stone Ruins
        // Lift dark near-black mortar slightly so cobblestone harmonizes gently with dirt paths & castle masonry
        const stoneSheet = buildSeamlessSheet(imgs.stone, 0, 0, imgs.stone.width, imgs.stone.height, {
          rMul: 0.94,
          gMul: 0.95,
          bMul: 0.96,
          rAdd: 30,
          gAdd: 30,
          bAdd: 28,
          soften: 0.12,
        });
        sliceGridTiles(stoneSheet, cache, TileType.COBBLESTONE);

        const ruinSheet = buildSeamlessSheet(imgs.stone, 0, 0, imgs.stone.width, imgs.stone.height, {
          rMul: 0.88,
          gMul: 0.94,
          bMul: 0.86,
          rAdd: 18,
          gAdd: 20,
          bAdd: 16,
          soften: 0.14,
        });
        sliceGridTiles(ruinSheet, cache, TileType.STONE_RUIN, drawRuinMossAndCracks);

        // 4. Serene Crystal Water & Deep Water (2 animated phases each)
        const waterBaseSheet = buildSeamlessSheet(imgs.water, 0, 0, imgs.water.width, imgs.water.height, {
          rMul: 0.92,
          gMul: 0.96,
          bMul: 1.02,
          soften: 0.08,
        });
        const waterF0 = bakeShiftedWaterFrame(waterBaseSheet, 0, 0, false);
        const waterF1 = bakeShiftedWaterFrame(waterBaseSheet, 18, 6, false);
        for (let gy = 0; gy < GRID_SPAN; gy++) {
          for (let gx = 0; gx < GRID_SPAN; gx++) {
            const [c0, ctx0] = makeCanvas(BAKED_TILE_PX, BAKED_TILE_PX);
            ctx0.drawImage(waterF0, gx * BAKED_TILE_PX, gy * BAKED_TILE_PX, BAKED_TILE_PX, BAKED_TILE_PX, 0, 0, BAKED_TILE_PX, BAKED_TILE_PX);
            cache.set(`${TileType.WATER}_f0_${gx}_${gy}`, c0);

            const [c1, ctx1] = makeCanvas(BAKED_TILE_PX, BAKED_TILE_PX);
            ctx1.drawImage(waterF1, gx * BAKED_TILE_PX, gy * BAKED_TILE_PX, BAKED_TILE_PX, BAKED_TILE_PX, 0, 0, BAKED_TILE_PX, BAKED_TILE_PX);
            cache.set(`${TileType.WATER}_f1_${gx}_${gy}`, c1);
          }
        }

        const deepF0 = bakeShiftedWaterFrame(waterBaseSheet, 8, 8, true);
        const deepF1 = bakeShiftedWaterFrame(waterBaseSheet, 24, 14, true);
        for (let gy = 0; gy < GRID_SPAN; gy++) {
          for (let gx = 0; gx < GRID_SPAN; gx++) {
            const [c0, ctx0] = makeCanvas(BAKED_TILE_PX, BAKED_TILE_PX);
            ctx0.drawImage(deepF0, gx * BAKED_TILE_PX, gy * BAKED_TILE_PX, BAKED_TILE_PX, BAKED_TILE_PX, 0, 0, BAKED_TILE_PX, BAKED_TILE_PX);
            cache.set(`${TileType.DEEP_WATER}_f0_${gx}_${gy}`, c0);

            const [c1, ctx1] = makeCanvas(BAKED_TILE_PX, BAKED_TILE_PX);
            ctx1.drawImage(deepF1, gx * BAKED_TILE_PX, gy * BAKED_TILE_PX, BAKED_TILE_PX, BAKED_TILE_PX, 0, 0, BAKED_TILE_PX, BAKED_TILE_PX);
            cache.set(`${TileType.DEEP_WATER}_f1_${gx}_${gy}`, c1);
          }
        }

        // 5. Mountain Cliff Rock (crop below the grassy top lip so cliff tiles stack seamlessly)
        const cliffSheet = buildSeamlessSheet(
          imgs.cliff,
          0,
          Math.floor(imgs.cliff.height * 0.2),
          imgs.cliff.width,
          Math.floor(imgs.cliff.height * 0.78),
          {
            rMul: 0.96,
            gMul: 0.96,
            bMul: 0.96,
            rAdd: 8,
            gAdd: 8,
            bAdd: 6,
            soften: 0.08,
          }
        );
        sliceGridTiles(cliffSheet, cache, TileType.CLIFF_ROCK);

        // 6. Royal Marble Courtyard, Compass Medallion, Edge-Aware Carpet & Bridges
        const royalSheet = buildRoyalMarbleCourtyardSheet(imgs.royal);
        sliceGridTiles(royalSheet, cache, TileType.ROYAL_PAVING);
        cache.set(`${TileType.ROYAL_PAVING}_3`, bakeRoyalMedallionTile(royalSheet));

        for (let mask = 0; mask < 32; mask++) {
          cache.set(`${TileType.ROYAL_CARPET}_${mask}`, bakeRoyalCarpetTile(royalSheet, mask));
        }
        for (let mask = 0; mask < 16; mask++) {
          cache.set(`${TileType.STONE_BRIDGE}_${mask}`, bakeStoneBridgeTile(royalSheet, mask));
        }
        for (let v = 0; v < 4; v++) {
          cache.set(`${TileType.WOOD_BRIDGE}_${v}`, bakeWoodBridgeTile(v));
        }

        const wallSprite = bakeCastleWallFromStone();
        onComplete(cache, wallSprite);
      }
    };
    img.onerror = () => {
      remaining -= 1;
    };
    img.src = TERRAIN_URLS[key];
  }
}
