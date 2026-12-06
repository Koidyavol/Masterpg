import { Direction, SpriteSheetData } from './types';

/**
 * Palette for the built-in 8-bit adventurer sprite (16x16 per frame, 4x4 sheet = 64x64).
 * Designed cleanly so the user can replace it with their own 8-bit PNG sprite sheet anytime.
 */
const PALETTE: Record<string, string> = {
  '.': 'transparent',
  K: '#17191f', // Crisp pixel outline
  H: '#5c3824', // Chestnut hair
  h: '#845234', // Hair highlight
  S: '#f4c79c', // Skin
  s: '#dba275', // Skin shadow
  E: '#1d222e', // Eyes
  T: '#2f8a57', // Forest tunic
  t: '#1f613d', // Tunic shadow
  G: '#48b573', // Tunic highlight
  C: '#b84237', // Cape / scarf accent
  c: '#872b24', // Cape shadow
  B: '#6e4726', // Leather belt / boots
  Y: '#eab308', // Belt buckle / gold trim
  P: '#354259', // Trousers
};

type FrameDef = {
  dir: Direction;
  step: 'idle' | 'left' | 'right';
};

/**
 * Renders a 16x16 pixel adventurer frame onto a canvas context at (ox, oy).
 */
function drawHeroFrame(ctx: CanvasRenderingContext2D, ox: number, oy: number, def: FrameDef): void {
  const { dir, step } = def;
  const bob = step === 'idle' ? 0 : -1;

  const px = (x: number, y: number, code: string) => {
    const color = PALETTE[code];
    if (!color || color === 'transparent') return;
    ctx.fillStyle = color;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  };

  const rect = (x: number, y: number, w: number, h: number, code: string) => {
    const color = PALETTE[code];
    if (!color || color === 'transparent') return;
    ctx.fillStyle = color;
    ctx.fillRect(ox + x, oy + y, w, h);
  };

  if (dir === 'down') {
    // Hair & Head outline
    rect(5, 1 + bob, 6, 1, 'K');
    rect(4, 2 + bob, 1, 5, 'K');
    rect(11, 2 + bob, 1, 5, 'K');
    rect(5, 2 + bob, 6, 2, 'H');
    rect(6, 2 + bob, 3, 1, 'h');
    // Face
    rect(5, 4 + bob, 6, 3, 'S');
    px(5, 4 + bob, 'H');
    px(10, 4 + bob, 'H');
    px(6, 5 + bob, 'E');
    px(9, 5 + bob, 'E');
    rect(6, 7 + bob, 4, 1, 's');
    // Scarf & Tunic
    rect(4, 8 + bob, 8, 1, 'C');
    rect(3, 8 + bob, 1, 3, 'K');
    rect(12, 8 + bob, 1, 3, 'K');
    rect(4, 9 + bob, 8, 3, 'T');
    rect(5, 9 + bob, 2, 2, 'G');
    rect(10, 9 + bob, 2, 3, 't');
    // Belt
    rect(4, 11 + bob, 8, 1, 'B');
    rect(7, 11 + bob, 2, 1, 'Y');
    // Arms swing
    const lArmY = step === 'left' ? 11 + bob : step === 'right' ? 9 + bob : 10 + bob;
    const rArmY = step === 'right' ? 11 + bob : step === 'left' ? 9 + bob : 10 + bob;
    rect(3, lArmY, 1, 2, 'S');
    rect(12, rArmY, 1, 2, 'S');
    // Legs & Boots
    rect(5, 12, 6, 2, 'P');
    if (step === 'idle') {
      rect(5, 14, 2, 2, 'B');
      rect(9, 14, 2, 2, 'B');
    } else if (step === 'left') {
      rect(5, 13, 2, 2, 'B');
      rect(9, 14, 2, 2, 'B');
    } else {
      rect(5, 14, 2, 2, 'B');
      rect(9, 13, 2, 2, 'B');
    }
    rect(4, 15, 1, 1, 'K');
    rect(11, 15, 1, 1, 'K');
    return;
  }

  if (dir === 'up') {
    // Head back
    rect(5, 1 + bob, 6, 1, 'K');
    rect(4, 2 + bob, 1, 5, 'K');
    rect(11, 2 + bob, 1, 5, 'K');
    rect(5, 2 + bob, 6, 5, 'H');
    rect(6, 3 + bob, 4, 1, 'h');
    rect(5, 7 + bob, 6, 1, 'K');
    // Cape
    rect(4, 8 + bob, 8, 4, 'C');
    rect(5, 9 + bob, 6, 3, 'c');
    rect(3, 8 + bob, 1, 3, 'K');
    rect(12, 8 + bob, 1, 3, 'K');
    // Arms
    const lArmY = step === 'left' ? 9 + bob : step === 'right' ? 11 + bob : 10 + bob;
    const rArmY = step === 'right' ? 9 + bob : step === 'left' ? 11 + bob : 10 + bob;
    rect(3, lArmY, 1, 2, 'S');
    rect(12, rArmY, 1, 2, 'S');
    // Legs & Boots
    rect(5, 12, 6, 2, 'P');
    if (step === 'idle') {
      rect(5, 14, 2, 2, 'B');
      rect(9, 14, 2, 2, 'B');
    } else if (step === 'left') {
      rect(5, 13, 2, 2, 'B');
      rect(9, 14, 2, 2, 'B');
    } else {
      rect(5, 14, 2, 2, 'B');
      rect(9, 13, 2, 2, 'B');
    }
    return;
  }

  // Left or Right side profile (base drawn facing right, mirrored for left)
  const drawSide = () => {
    // Head
    rect(5, 1 + bob, 5, 1, 'K');
    rect(4, 2 + bob, 1, 5, 'K');
    rect(10, 2 + bob, 1, 5, 'K');
    rect(5, 2 + bob, 5, 2, 'H');
    rect(4, 3 + bob, 2, 4, 'H');
    rect(6, 2 + bob, 3, 1, 'h');
    rect(6, 4 + bob, 4, 3, 'S');
    px(9, 5 + bob, 'E');
    rect(6, 7 + bob, 4, 1, 's');
    // Cape back
    rect(4, 8 + bob, 2, 4, 'C');
    px(4, 11 + bob, 'c');
    // Body tunic
    rect(6, 8 + bob, 4, 1, 'C');
    rect(6, 9 + bob, 4, 3, 'T');
    rect(7, 9 + bob, 2, 2, 'G');
    rect(6, 11 + bob, 4, 1, 'B');
    px(9, 11 + bob, 'Y');
    // Arm swing
    const armOffsetX = step === 'left' ? 1 : step === 'right' ? -1 : 0;
    rect(7 + armOffsetX, 9 + bob, 2, 3, 'T');
    px(7 + armOffsetX, 12 + bob, 'S');
    // Legs
    if (step === 'idle') {
      rect(6, 12, 3, 2, 'P');
      rect(6, 14, 3, 2, 'B');
    } else if (step === 'left') {
      rect(5, 12, 2, 2, 'P');
      rect(8, 12, 2, 2, 'P');
      rect(4, 14, 3, 2, 'B');
      rect(9, 13, 2, 2, 'B');
    } else {
      rect(5, 12, 2, 2, 'P');
      rect(8, 12, 2, 2, 'P');
      rect(5, 13, 2, 2, 'B');
      rect(8, 14, 3, 2, 'B');
    }
  };

  if (dir === 'right') {
    drawSide();
  } else {
    ctx.save();
    ctx.translate(ox + 16, oy);
    ctx.scale(-1, 1);
    const prevOx = ox;
    const prevOy = oy;
    // Draw at (0, 0) in flipped local space
    const drawFlipped = (x: number, y: number, w: number, h: number, code: string) => {
      const color = PALETTE[code];
      if (!color || color === 'transparent') return;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    const pxF = (x: number, y: number, code: string) => drawFlipped(x, y, 1, 1, code);
    void prevOx;
    void prevOy;

    drawFlipped(5, 1 + bob, 5, 1, 'K');
    drawFlipped(4, 2 + bob, 1, 5, 'K');
    drawFlipped(10, 2 + bob, 1, 5, 'K');
    drawFlipped(5, 2 + bob, 5, 2, 'H');
    drawFlipped(4, 3 + bob, 2, 4, 'H');
    drawFlipped(6, 2 + bob, 3, 1, 'h');
    drawFlipped(6, 4 + bob, 4, 3, 'S');
    pxF(9, 5 + bob, 'E');
    drawFlipped(6, 7 + bob, 4, 1, 's');
    drawFlipped(4, 8 + bob, 2, 4, 'C');
    pxF(4, 11 + bob, 'c');
    drawFlipped(6, 8 + bob, 4, 1, 'C');
    drawFlipped(6, 9 + bob, 4, 3, 'T');
    drawFlipped(7, 9 + bob, 2, 2, 'G');
    drawFlipped(6, 11 + bob, 4, 1, 'B');
    pxF(9, 11 + bob, 'Y');
    const armOffsetX = step === 'left' ? 1 : step === 'right' ? -1 : 0;
    drawFlipped(7 + armOffsetX, 9 + bob, 2, 3, 'T');
    pxF(7 + armOffsetX, 12 + bob, 'S');
    if (step === 'idle') {
      drawFlipped(6, 12, 3, 2, 'P');
      drawFlipped(6, 14, 3, 2, 'B');
    } else if (step === 'left') {
      drawFlipped(5, 12, 2, 2, 'P');
      drawFlipped(8, 12, 2, 2, 'P');
      drawFlipped(4, 14, 3, 2, 'B');
      drawFlipped(9, 13, 2, 2, 'B');
    } else {
      drawFlipped(5, 12, 2, 2, 'P');
      drawFlipped(8, 12, 2, 2, 'P');
      drawFlipped(5, 13, 2, 2, 'B');
      drawFlipped(8, 14, 3, 2, 'B');
    }
    ctx.restore();
  }
}

export function createDefaultSpriteSheet(): SpriteSheetData {
  const frameSize = 16;
  const cols = 4;
  const rows = 4;
  const canvas = document.createElement('canvas');
  canvas.width = frameSize * cols;
  canvas.height = frameSize * rows;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const directions: Direction[] = ['down', 'up', 'left', 'right'];
  const steps: Array<'idle' | 'left' | 'right'> = ['idle', 'left', 'idle', 'right'];

  directions.forEach((dir, row) => {
    steps.forEach((step, col) => {
      drawHeroFrame(ctx, col * frameSize, row * frameSize, { dir, step });
    });
  });

  return {
    source: canvas,
    frameWidth: frameSize,
    frameHeight: frameSize,
    cols,
    rows,
    rowMap: {
      down: 0,
      up: 1,
      left: 2,
      right: 3,
    },
    isCustom: false,
    label: 'Default 8-Bit Hero (16×16)',
  };
}

/**
 * Generates a downloadable 64x64 PNG template of the default 4x4 sprite sheet
 * so the user can edit or trace their own 8-bit character frames cleanly.
 */
export function exportDefaultSpriteSheetPng(): string {
  const sheet = createDefaultSpriteSheet();
  return (sheet.source as HTMLCanvasElement).toDataURL('image/png');
}

export const USER_DEFAULT_SPRITE_URL =
  '/assets/aistudio/file_00000000f4d48211adc99cc0807fc27a_4c089ae4.png';
export const USER_DEFAULT_SPRITE_LABEL = 'Ronin Ungu (4×4)';

export const NPC_RONIN_SPRITE_URL =
  '/assets/aistudio/a_clean_high_resolution_sprite_sheet_on_a_transpa_c54d68ca.png';
export const NPC_RONIN_SPRITE_LABEL = 'Hana Topi Jerami (4×4)';

export const KUROHA_SPRITE_URL = '/assets/aistudio/kuroha_gacha_sheet.webp';
export const KUROHA_SPRITE_LABEL = 'Kuroha (4×4)';

export const AKARI_SPRITE_URL = '/assets/aistudio/akari_gacha_sheet.webp';
export const AKARI_SPRITE_LABEL = 'Akari (4×4)';

function stripCellCheckerboard(
  data: Uint8ClampedArray,
  imgW: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): void {
  const cw = x1 - x0;
  const ch = y1 - y0;
  if (cw <= 0 || ch <= 0) return;

  const visited = new Uint8Array(cw * ch);
  const queue = new Int32Array(cw * ch);
  let head = 0;
  let tail = 0;

  const isBgPixel = (gx: number, gy: number): boolean => {
    const o = (gy * imgW + gx) * 4;
    const a = data[o + 3];
    if (a < 20) return true;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    // Baked light-gray/white checkerboard squares are bright & near-achromatic
    return minC >= 206 && maxC - minC <= 20;
  };

  const tryPush = (lx: number, ly: number) => {
    if (lx < 0 || ly < 0 || lx >= cw || ly >= ch) return;
    const li = ly * cw + lx;
    if (visited[li]) return;
    if (!isBgPixel(x0 + lx, y0 + ly)) return;
    visited[li] = 1;
    queue[tail++] = li;
  };

  // Seed flood-fill from all 4 borders of the cell
  for (let lx = 0; lx < cw; lx++) {
    tryPush(lx, 0);
    tryPush(lx, ch - 1);
  }
  for (let ly = 0; ly < ch; ly++) {
    tryPush(0, ly);
    tryPush(cw - 1, ly);
  }

  while (head < tail) {
    const li = queue[head++];
    const lx = li % cw;
    const ly = (li - lx) / cw;
    const gx = x0 + lx;
    const gy = y0 + ly;
    data[(gy * imgW + gx) * 4 + 3] = 0;

    tryPush(lx - 1, ly);
    tryPush(lx + 1, ly);
    tryPush(lx, ly - 1);
    tryPush(lx, ly + 1);
  }

  // Clean 1px anti-aliased light halo next to removed background pixels
  for (let ly = 1; ly < ch - 1; ly++) {
    for (let lx = 1; lx < cw - 1; lx++) {
      const li = ly * cw + lx;
      if (visited[li]) continue;
      if (
        !visited[li - 1] &&
        !visited[li + 1] &&
        !visited[li - cw] &&
        !visited[li + cw]
      ) {
        continue;
      }
      const gx = x0 + lx;
      const gy = y0 + ly;
      const o = (gy * imgW + gx) * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      if (minC >= 182 && maxC - minC <= 24) {
        data[o + 3] = 0;
      }
    }
  }
}

function normalizeSpriteSheetGrid(
  img: HTMLImageElement,
  layout: '4x4' | '4x3_rpgmaker',
  isCustom: boolean,
  label: string,
  stripCheckerboardBg = false
): SpriteSheetData {
  const rows = 4;
  const cols = layout === '4x3_rpgmaker' ? 3 : 4;

  const rowMap: Record<Direction, number> =
    layout === '4x3_rpgmaker'
      ? { down: 0, left: 1, right: 2, up: 3 }
      : { down: 0, up: 1, left: 2, right: 3 };

  // Extract pixels once to align each cell cleanly (removes center wobble & preserves walk step lift)
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = img.width;
  srcCanvas.height = img.height;
  const srcCtx = srcCanvas.getContext('2d')!;
  srcCtx.drawImage(img, 0, 0);
  const imageDataObj = srcCtx.getImageData(0, 0, img.width, img.height);
  const imgData = imageDataObj.data;

  if (stripCheckerboardBg) {
    for (let r = 0; r < rows; r++) {
      const y0 = Math.floor((r * img.height) / rows);
      const y1 = Math.floor(((r + 1) * img.height) / rows);
      for (let c = 0; c < cols; c++) {
        const x0 = Math.floor((c * img.width) / cols);
        const x1 = Math.floor(((c + 1) * img.width) / cols);
        stripCellCheckerboard(imgData, img.width, x0, y0, x1, y1);
      }
    }
    srcCtx.putImageData(imageDataObj, 0, 0);
  }

  interface CellBox {
    sx: number;
    sy: number;
    sw: number;
    sh: number;
    maxYInCell: number;
  }
  const cellBoxes: Array<Array<CellBox | null>> = [];
  let maxBoxW = 16;
  let maxBoxH = 16;

  for (let r = 0; r < rows; r++) {
    const rowArr: Array<CellBox | null> = [];
    const y0 = Math.floor((r * img.height) / rows);
    const y1 = Math.floor(((r + 1) * img.height) / rows);

    for (let c = 0; c < cols; c++) {
      const x0 = Math.floor((c * img.width) / cols);
      const x1 = Math.floor(((c + 1) * img.width) / cols);

      let minX = x1;
      let maxX = x0 - 1;
      let minY = y1;
      let maxY = y0 - 1;

      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const alpha = imgData[(y * img.width + x) * 4 + 3];
          if (alpha > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX >= minX && maxY >= minY) {
        const sw = maxX - minX + 1;
        const sh = maxY - minY + 1;
        if (sw > maxBoxW) maxBoxW = sw;
        if (sh > maxBoxH) maxBoxH = sh;
        rowArr.push({
          sx: minX,
          sy: minY,
          sw,
          sh,
          maxYInCell: maxY - y0,
        });
      } else {
        rowArr.push(null);
      }
    }
    cellBoxes.push(rowArr);
  }

  const pad = Math.max(2, Math.round(maxBoxH * 0.04));
  const frameWidth = maxBoxW + pad * 2;
  const frameHeight = maxBoxH + pad * 2;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = frameWidth * cols;
  outCanvas.height = frameHeight * rows;
  const outCtx = outCanvas.getContext('2d')!;
  outCtx.imageSmoothingEnabled = false;

  for (let r = 0; r < rows; r++) {
    let rowBaselineY = 0;
    for (let c = 0; c < cols; c++) {
      const box = cellBoxes[r][c];
      if (box && box.maxYInCell > rowBaselineY) {
        rowBaselineY = box.maxYInCell;
      }
    }

    for (let c = 0; c < cols; c++) {
      const box = cellBoxes[r][c];
      if (!box) continue;
      const cellOriginX = c * frameWidth;
      const cellOriginY = r * frameHeight;
      const liftOffset = rowBaselineY - box.maxYInCell;
      const destX = cellOriginX + Math.round((frameWidth - box.sw) * 0.5);
      const destY = cellOriginY + frameHeight - pad - box.sh - liftOffset;
      outCtx.drawImage(
        srcCanvas,
        box.sx,
        box.sy,
        box.sw,
        box.sh,
        destX,
        destY,
        box.sw,
        box.sh
      );
    }
  }

  return {
    source: outCanvas,
    frameWidth,
    frameHeight,
    cols,
    rows,
    rowMap,
    isCustom,
    label,
  };
}

export function loadSpriteSheetFromUrl(
  url: string,
  label = USER_DEFAULT_SPRITE_LABEL,
  layout: '4x4' | '4x3_rpgmaker' = '4x4',
  isCustom = false,
  stripCheckerboardBg = false
): Promise<SpriteSheetData> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve(normalizeSpriteSheetGrid(img, layout, isCustom, label, stripCheckerboardBg));
    };
    img.onerror = () => reject(new Error('Gagal memuat gambar sprite sheet.'));
    img.src = url;
  });
}

/**
 * Loads a user-provided 8-bit PNG/WebP sprite sheet.
 * Supports 4x4 standard RPG layout (Row 0: Down, Row 1: Up, Row 2: Left, Row 3: Right).
 * Also accepts 3-column RPG Maker sheets.
 */
export function loadCustomSpriteSheet(
  file: File,
  layout: '4x4' | '4x3_rpgmaker' = '4x4'
): Promise<SpriteSheetData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar sprite sheet.'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        resolve(normalizeSpriteSheetGrid(img, layout, true, file.name));
      };
      img.onerror = () => reject(new Error('Format gambar tidak valid. Gunakan PNG transparan.'));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}


/**
 * Loads the compressed recruit atlas from binary chunks and builds one 4x4
 * directional sheet per recruit. Source atlas is 18x8 poses (6 x 4 characters,
 * with 3 x 2 poses per character).
 */
export const NPC_RECRUIT_ATLAS_PART_URLS = [
  '/assets/aistudio/npc_recruit_atlas.part1.bin',
  '/assets/aistudio/npc_recruit_atlas.part2.bin',
  '/assets/aistudio/npc_recruit_atlas.part3.bin',
];

export async function loadCharacterSpriteAtlasFromUrl(
  partUrls: string[],
  characterIds: string[]
): Promise<Map<string, SpriteSheetData>> {
  const loadedParts = await Promise.all(partUrls.map(async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Gagal memuat bagian atlas: ${url}`);
    return new Uint8Array(await response.arrayBuffer());
  }));
  const totalLength = loadedParts.reduce((total, part) => total + part.length, 0);
  const imageBytes = new Uint8Array(totalLength);
  let offset = 0;
  loadedParts.forEach((part) => {
    imageBytes.set(part, offset);
    offset += part.length;
  });
  const objectUrl = URL.createObjectURL(new Blob([imageBytes.buffer as ArrayBuffer], { type: 'image/png' }));

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Gagal membaca atlas NPC recruit.'));
      image.src = objectUrl;
    });

    const atlasCols = 6;
    const poseCols = 3;
    const frameWidth = Math.floor(img.width / (atlasCols * poseCols));
    const frameHeight = Math.floor(img.height / 8);
    if (frameWidth <= 0 || frameHeight <= 0 || img.width !== frameWidth * 18 || img.height !== frameHeight * 8) {
      throw new Error('Ukuran atlas NPC tidak sesuai grid 18x8.');
    }

    const frameLayout: Array<Array<[number, number]>> = [
      [[1, 0], [0, 0], [1, 0], [2, 0]],
      [[1, 1], [0, 1], [1, 1], [2, 1]],
      [[0, 1], [0, 1], [0, 1], [0, 1]],
      [[2, 1], [2, 1], [2, 1], [2, 1]],
    ];
    const sheets = new Map<string, SpriteSheetData>();

    characterIds.slice(0, 24).forEach((characterId, index) => {
      const groupCol = index % atlasCols;
      const groupRow = Math.floor(index / atlasCols);
      const canvas = document.createElement('canvas');
      canvas.width = frameWidth * 4;
      canvas.height = frameHeight * 4;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;

      frameLayout.forEach((directionFrames, directionRow) => {
        directionFrames.forEach(([poseCol, poseRow], frameCol) => {
          const sourceCol = groupCol * poseCols + poseCol;
          const sourceRow = groupRow * 2 + poseRow;
          const sx = sourceCol * frameWidth;
          const sy = sourceRow * frameHeight;
          ctx.drawImage(img, sx, sy, frameWidth, frameHeight,
            frameCol * frameWidth, directionRow * frameHeight, frameWidth, frameHeight);
        });
      });

      sheets.set(characterId, {
        source: canvas,
        frameWidth,
        frameHeight,
        cols: 4,
        rows: 4,
        rowMap: { down: 0, up: 1, left: 2, right: 3 },
        isCustom: false,
        label: `Recruit Atlas - ${characterId}`,
      });
    });

    return sheets;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
