import blacksmithUrl from '../assets/images/pixel_blacksmith_building_1796427012572.jpg';
import castleKeepUrl from '../assets/images/pixel_castle_keep_1796427013700.jpg';
import castleTowerUrl from '../assets/images/pixel_castle_tower_1796427014072.jpg';
import cottageUrl from '../assets/images/pixel_village_cottage_1796427013785.jpg';
import hospitalUrl from '../assets/images/pixel_hospital_building_1796427012711.jpg';
import itemShopUrl from '../assets/images/pixel_item_shop_1796427014458.jpg';
import boulderRockUrl from '../assets/images/rpg_boulder_rock_1796430877330.jpg';
import flowerBushUrl from '../assets/images/rpg_flower_bush_1796430876308.jpg';
import oakTreeUrl from '../assets/images/rpg_oak_tree_1796430874865.jpg';
import pineTreeUrl from '../assets/images/rpg_pine_tree_1796430874443.jpg';
import ruinPillarUrl from '../assets/images/rpg_ruin_pillar_1796430876997.jpg';
import runeObeliskUrl from '../assets/images/rpg_rune_obelisk_1796430878205.jpg';
import { PropType } from './types';

export type BuildingPropType =
  | PropType.HOSPITAL
  | PropType.BLACKSMITH
  | PropType.ITEM_SHOP
  | PropType.COTTAGE
  | PropType.CASTLE_KEEP
  | PropType.CASTLE_TOWER
  | PropType.PINE_TREE
  | PropType.OAK_TREE
  | PropType.FLOWER_BUSH
  | PropType.BOULDER
  | PropType.RUIN_PILLAR
  | PropType.RUNE_OBELISK;

const BUILDING_URL_MAP: Record<BuildingPropType, string> = {
  [PropType.HOSPITAL]: hospitalUrl,
  [PropType.BLACKSMITH]: blacksmithUrl,
  [PropType.ITEM_SHOP]: itemShopUrl,
  [PropType.COTTAGE]: cottageUrl,
  [PropType.CASTLE_KEEP]: castleKeepUrl,
  [PropType.CASTLE_TOWER]: castleTowerUrl,
  [PropType.PINE_TREE]: pineTreeUrl,
  [PropType.OAK_TREE]: oakTreeUrl,
  [PropType.FLOWER_BUSH]: flowerBushUrl,
  [PropType.BOULDER]: boulderRockUrl,
  [PropType.RUIN_PILLAR]: ruinPillarUrl,
  [PropType.RUNE_OBELISK]: runeObeliskUrl,
};

/**
 * Strips solid white (#FFFFFF) outer background using a border-seeded flood-fill,
 * cleans 1px JPEG edge halos so dark outlines sit crisply on grass/stone,
 * and tightly crops the building silhouette to its non-transparent bounds.
 */
function cutOutWhiteBackground(img: HTMLImageElement): HTMLCanvasElement {
  // Downsample huge 1024px source slightly to ~384px max side for fast cutout + crisp runtime rendering
  const maxDim = 384;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(32, Math.round(img.width * scale));
  const h = Math.max(32, Math.round(img.height * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wctx = work.getContext('2d')!;
  wctx.imageSmoothingEnabled = true;
  wctx.imageSmoothingQuality = 'high';
  wctx.drawImage(img, 0, 0, w, h);

  const imgData = wctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBg = (idx: number): boolean => {
    const o = idx * 4;
    if (data[o + 3] < 20) return true;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    // Pure white & near-white JPEG compression pixels
    return minC >= 224 && maxC - minC <= 26;
  };

  const tryPush = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (!isBg(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < w; x++) {
    tryPush(x, 0);
    tryPush(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    tryPush(0, y);
    tryPush(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    tryPush(x - 1, y);
    tryPush(x + 1, y);
    tryPush(x, y - 1);
    tryPush(x, y + 1);
  }

  // Clean 1px anti-aliased light halo bordering the removed white background
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (visited[idx]) continue;
      const touchesBg =
        visited[idx - 1] ||
        visited[idx + 1] ||
        visited[idx - w] ||
        visited[idx + w] ||
        visited[idx - w - 1] ||
        visited[idx - w + 1] ||
        visited[idx + w - 1] ||
        visited[idx + w + 1];
      if (!touchesBg) continue;

      const o = idx * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      if (minC >= 198 && maxC - minC <= 30) {
        data[o + 3] = 0;
      } else if (minC >= 140 && maxC - minC <= 26) {
        data[o + 3] = Math.round(((220 - minC) / 80) * 200);
        data[o] = Math.round(r * 0.72);
        data[o + 1] = Math.round(g * 0.72);
        data[o + 2] = Math.round(b * 0.72);
      }
    }
  }

  wctx.putImageData(imgData, 0, 0);

  // Tightly crop to non-transparent bounding box
  let minX = w;
  let maxX = -1;
  let minY = h;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return work;
  }

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cctx = cropped.getContext('2d')!;
  cctx.drawImage(work, minX, minY, cw, ch, 0, 0, cw, ch);
  return cropped;
}

export class BuildingSpriteAtlas {
  private sprites = new Map<BuildingPropType, HTMLCanvasElement>();

  public loadAll(onLoaded?: () => void): void {
    const entries = Object.entries(BUILDING_URL_MAP) as Array<
      [BuildingPropType, string]
    >;
    let remaining = entries.length;

    for (const [propType, url] of entries) {
      const img = new Image();
      img.onload = () => {
        this.sprites.set(propType, cutOutWhiteBackground(img));
        remaining -= 1;
        if (remaining <= 0) {
          onLoaded?.();
        }
      };
      img.onerror = () => {
        remaining -= 1;
      };
      img.src = url;
    }
  }

  public getSprite(type: PropType): HTMLCanvasElement | undefined {
    return this.sprites.get(type as BuildingPropType);
  }
}
