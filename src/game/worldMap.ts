import { PropType, TileType, WorldProp } from './types';

export const TILE_SIZE = 16;
export const MAP_WIDTH = 120;
export const MAP_HEIGHT = 120;
export const WORLD_PIXEL_WIDTH = MAP_WIDTH * TILE_SIZE;
export const WORLD_PIXEL_HEIGHT = MAP_HEIGHT * TILE_SIZE;

export const SPAWN_TILE = { x: 60, y: 63 };

export interface WorldData {
  tiles: Uint8Array;
  variants: Uint8Array;
  solidTiles: Uint8Array;
  props: WorldProp[];
  totalRunes: number;
}

function hash2d(x: number, y: number, seed = 1337): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number, scale: number, seed: number): number {
  const sx = x / scale;
  const sy = y / scale;
  const x0 = Math.floor(sx);
  const y0 = Math.floor(sy);
  const fx = sx - x0;
  const fy = sy - y0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2d(x0, y0, seed);
  const b = hash2d(x0 + 1, y0, seed);
  const c = hash2d(x0, y0 + 1, seed);
  const d = hash2d(x0 + 1, y0 + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function isTileSolid(tile: TileType): boolean {
  return tile === TileType.WATER || tile === TileType.DEEP_WATER || tile === TileType.CLIFF_ROCK;
}

export function getRegionName(tileX: number, tileY: number): string {
  if (tileX >= 48 && tileX <= 72 && tileY >= 9 && tileY <= 30) return 'Kerajaan Eldoria';
  if (tileX >= 53 && tileX <= 67 && tileY >= 31 && tileY <= 37) return 'Gerbang Kerajaan';
  const dx = tileX - 60;
  const dy = tileY - 62;
  if (Math.hypot(dx, dy) < 16) return 'Desa Awal';
  if (tileX < 52 && tileY < 54) return 'Hutan Rimbun';
  if (tileX >= 68 && tileY < 54) return 'Reruntuhan Kuno';
  if (tileX < 52 && tileY >= 68) return 'Padang Rumput';
  if (tileX >= 68 && tileY >= 68) return 'Bukit Perkemahan';
  return 'Lembah Eldoria';
}

export function generateOpenWorld(): WorldData {
  const tiles = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
  const variants = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
  const solidTiles = new Uint8Array(MAP_WIDTH * MAP_HEIGHT);
  const props: WorldProp[] = [];

  const idx = (x: number, y: number) => y * MAP_WIDTH + x;
  const setTile = (x: number, y: number, t: TileType) => {
    if (x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) return;
    const i = idx(x, y);
    tiles[i] = t;
    solidTiles[i] = isTileSolid(t) ? 1 : 0;
  };
  const getTile = (x: number, y: number): TileType => {
    if (x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) return TileType.CLIFF_ROCK;
    return tiles[idx(x, y)] as TileType;
  };

  // 1. Base biomes & organic terrain
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const i = idx(x, y);
      variants[i] = Math.floor(hash2d(x, y, 77) * 4);

      const n1 = valueNoise(x, y, 11, 101);
      const n2 = valueNoise(x, y, 5, 202);
      const moisture = n1 * 0.7 + n2 * 0.3;

      // World border rocky cliffs + deep water coast on far south
      if (x <= 2 || x >= MAP_WIDTH - 3 || y <= 2 || y >= MAP_HEIGHT - 3) {
        setTile(x, y, TileType.CLIFF_ROCK);
        continue;
      }

      // North-west Whispering Woods
      if (x < 50 && y < 52) {
        setTile(x, y, moisture > 0.44 ? TileType.FOREST_FLOOR : TileType.GRASS);
      }
      // North-east Ancient Ruins
      else if (x > 70 && y < 50) {
        setTile(x, y, moisture > 0.56 ? TileType.STONE_RUIN : TileType.GRASS);
      }
      // South-west Sunlit Meadow
      else if (x < 50 && y > 70) {
        if (moisture > 0.6) setTile(x, y, TileType.TALL_GRASS);
        else if (moisture > 0.38) setTile(x, y, TileType.MEADOW);
        else setTile(x, y, TileType.GRASS);
      }
      // South-east Highland Ridge
      else if (x > 70 && y > 70) {
        if (moisture > 0.78 && (x > 82 || y > 82)) setTile(x, y, TileType.CLIFF_ROCK);
        else setTile(x, y, moisture > 0.45 ? TileType.GRASS : TileType.MEADOW);
      }
      // Central Valley
      else {
        if (moisture > 0.67) setTile(x, y, TileType.TALL_GRASS);
        else if (moisture > 0.47) setTile(x, y, TileType.MEADOW);
        else setTile(x, y, TileType.GRASS);
      }
    }
  }

  // 2. Winding Crystal River flowing West -> Center -> South-East & Lake in East
  for (let x = 3; x < MAP_WIDTH - 3; x++) {
    const centerY = Math.round(
      46 + Math.sin(x * 0.085) * 6 + Math.cos(x * 0.04) * 4 + (x > 65 ? (x - 65) * 0.25 : 0)
    );
    const halfWidth = x > 82 && x < 98 ? 3 : 2;
    for (let dy = -halfWidth - 1; dy <= halfWidth + 1; dy++) {
      const ry = centerY + dy;
      if (ry <= 3 || ry >= MAP_HEIGHT - 4) continue;
      if (Math.abs(dy) <= halfWidth - 1) {
        setTile(x, ry, TileType.DEEP_WATER);
      } else if (Math.abs(dy) <= halfWidth) {
        setTile(x, ry, TileType.WATER);
      } else if (getTile(x, ry) !== TileType.CLIFF_ROCK) {
        setTile(x, ry, TileType.SAND);
      }
    }
  }

  // Small peaceful pond in South-West Meadow
  for (let y = 84; y <= 94; y++) {
    for (let x = 22; x <= 34; x++) {
      const dist = Math.hypot((x - 28) / 5.5, (y - 89) / 4.2);
      if (dist < 0.72) setTile(x, y, TileType.DEEP_WATER);
      else if (dist < 0.96) setTile(x, y, TileType.WATER);
      else if (dist < 1.22) setTile(x, y, TileType.SAND);
    }
  }

  // 3. Starter Village Plaza (centered around 60, 62)
  for (let y = 55; y <= 70; y++) {
    for (let x = 51; x <= 69; x++) {
      const dist = Math.hypot(x - 60, y - 62);
      if (dist <= 6.5) {
        setTile(x, y, TileType.COBBLESTONE);
      } else if (dist <= 9.5) {
        setTile(x, y, TileType.GRASS);
      }
    }
  }

  // 4. Carve main dirt roads + wooden bridges across river
  const carveRoad = (x0: number, y0: number, x1: number, y1: number, width = 2) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
    for (let s = 0; s <= steps; s++) {
      const t = steps === 0 ? 0 : s / steps;
      const cx = Math.round(x0 + (x1 - x0) * t);
      const cy = Math.round(y0 + (y1 - y0) * t);
      for (let oy = 0; oy < width; oy++) {
        for (let ox = 0; ox < width; ox++) {
          const tx = cx + ox;
          const ty = cy + oy;
          const current = getTile(tx, ty);
          if (current === TileType.WATER || current === TileType.DEEP_WATER) {
            setTile(tx, ty, TileType.WOOD_BRIDGE);
          } else if (current !== TileType.COBBLESTONE) {
            setTile(tx, ty, TileType.DIRT_PATH);
          }
        }
      }
    }
  };

  // North Royal Road (crosses Crystal River on a stone bridge, widens at Royal Gate Forecourt, leads into Kingdom)
  for (let y = 55; y >= 33; y--) {
    const xStart = y <= 34 ? 58 : 59;
    const xEnd = y <= 34 ? 62 : 61;
    for (let x = xStart; x <= xEnd; x++) {
      const current = getTile(x, y);
      if (current === TileType.WATER || current === TileType.DEEP_WATER) {
        setTile(x, y, TileType.STONE_BRIDGE);
      } else if (current !== TileType.COBBLESTONE) {
        setTile(x, y, y < 43 ? TileType.COBBLESTONE : TileType.DIRT_PATH);
      }
    }
  }
  // Fork from Royal Avenue (y=35) to North-West Forest Glade
  carveRoad(58, 35, 28, 28, 2);
  // Fork from Royal Avenue (y=35) to North-East Ancient Ruins
  carveRoad(62, 35, 90, 28, 2);
  // West road to Meadow
  carveRoad(60, 62, 34, 62, 2);
  carveRoad(34, 62, 34, 82, 2);
  // East road to Highland Camp
  carveRoad(60, 62, 88, 62, 2);
  carveRoad(88, 62, 88, 92, 2);
  // Extra bridge in West Forest
  carveRoad(26, 36, 26, 56, 3);

  // 4b. Kerajaan Eldoria (Royal Citadel & Castle Courtyard at x=48..72, y=9..30)
  // Royal Moat along front & sides of the fortress
  for (let x = 46; x <= 74; x++) {
    setTile(x, 31, TileType.WATER);
    setTile(x, 32, TileType.WATER);
  }
  for (let y = 9; y <= 32; y++) {
    setTile(46, y, TileType.WATER);
    setTile(74, y, TileType.WATER);
  }
  // Stone bridge spanning strictly across the castle moat (y=31..32) into the Royal Gate
  for (let y = 31; y <= 32; y++) {
    for (let x = 58; x <= 62; x++) {
      setTile(x, y, TileType.STONE_BRIDGE);
    }
  }
  // Royal Courtyard Paving
  for (let y = 10; y <= 30; y++) {
    for (let x = 48; x <= 72; x++) {
      setTile(x, y, TileType.ROYAL_PAVING);
    }
  }
  // Crimson Royal Carpet leading cleanly from Gatehouse threshold to Castle Keep doors
  for (let y = 17; y <= 30; y++) {
    for (let x = 59; x <= 61; x++) {
      setTile(x, y, TileType.ROYAL_CARPET);
    }
  }

  // Ancient Ruins Courtyard (centered 90, 28)
  for (let y = 21; y <= 35; y++) {
    for (let x = 82; x <= 98; x++) {
      const d = Math.hypot(x - 90, y - 28);
      if (d < 7.5 && getTile(x, y) !== TileType.WATER && getTile(x, y) !== TileType.DEEP_WATER) {
        setTile(x, y, TileType.STONE_RUIN);
      }
    }
  }

  // Highland Camp Clearing (centered 88, 92)
  for (let y = 86; y <= 98; y++) {
    for (let x = 81; x <= 95; x++) {
      if (Math.hypot(x - 88, y - 92) < 6.5) {
        setTile(x, y, TileType.DIRT_PATH);
      }
    }
  }

  // Bottom-center region: pure grass tiles only (south of Starter Village)
  for (let y = 71; y < MAP_HEIGHT - 3; y++) {
    for (let x = 48; x <= 72; x++) {
      if (Math.hypot(x - 60, y - 62) <= 9.5) continue;
      setTile(x, y, TileType.GRASS);
    }
  }

  // Helper to place props cleanly
  const occupied = new Set<string>();
  const markOccupied = (tx: number, ty: number, w = 1, h = 1) => {
    for (let y = ty; y < ty + h; y++) {
      for (let x = tx; x < tx + w; x++) {
        occupied.add(`${x},${y}`);
      }
    }
  };
  const isOccupied = (tx: number, ty: number) => occupied.has(`${tx},${ty}`);

  const addProp = (
    id: string,
    type: PropType,
    tileX: number,
    tileY: number,
    collider?: WorldProp['collider'],
    interactTitle?: string,
    interactLines?: string[],
    facility?: WorldProp['facility']
  ) => {
    props.push({
      id,
      type,
      x: tileX * TILE_SIZE + TILE_SIZE / 2,
      y: tileY * TILE_SIZE + TILE_SIZE,
      collider,
      interactTitle,
      interactLines,
      facility,
      variant: Math.floor(hash2d(tileX, tileY, 991) * 4),
      activated: false,
    });
  };

  // Reserve spawn zone
  markOccupied(58, 60, 5, 6);

  // 4c. Bottom-Center Town District (Rumah Sakit, Blacksmith, Toko Item) neatly aligned on grass
  addProp(
    'facility_hospital',
    PropType.HOSPITAL,
    53,
    78,
    { offsetX: -20, offsetY: -22, width: 40, height: 22 },
    'Masuk Rumah Sakit',
    ['Klinik penyembuhan untuk memulihkan HP Hana dan penjelajah.'],
    'hospital'
  );
  markOccupied(51, 75, 5, 5);

  addProp(
    'facility_blacksmith',
    PropType.BLACKSMITH,
    60,
    78,
    { offsetX: -20, offsetY: -22, width: 40, height: 22 },
    'Masuk Blacksmith',
    ['Bengkel tempa untuk meng-upgrade senjata Hana menjadi lebih kuat.'],
    'blacksmith'
  );
  markOccupied(58, 75, 5, 5);

  addProp(
    'facility_item_shop',
    PropType.ITEM_SHOP,
    67,
    78,
    { offsetX: -20, offsetY: -22, width: 40, height: 22 },
    'Masuk Toko Item',
    ['Toko perlengkapan untuk membeli potion atau menjual drop monster.'],
    'item_shop'
  );
  markOccupied(65, 75, 5, 5);

  // 5. Village Landmarks
  addProp(
    'village_well',
    PropType.WELL,
    60,
    59,
    { offsetX: -10, offsetY: -10, width: 20, height: 10 },
    'Sumur Desa Awal',
    [
      'Airnya jernih dan sejuk mengalir dari mata air pegunungan.',
      'Di dunia terbuka Eldoria, ada 5 Batu Rune kuno yang tersebar di tiap penjuru wilayah.',
    ]
  );
  markOccupied(59, 58, 3, 2);

  addProp(
    'village_sign_center',
    PropType.SIGNPOST,
    63,
    63,
    { offsetX: -5, offsetY: -6, width: 10, height: 6 },
    'Papan Penunjuk Arah',
    [
      'Utara: Jembatan Sungai Kristal -> Kerajaan Eldoria (Lurus), Hutan Rimbun (Barat), Reruntuhan Kuno (Timur).',
      'Barat Daya: Padang Rumput · Tenggara: Bukit Perkemahan.',
      'Tips: Tahan [Shift] untuk berlari, tekan [Space] untuk Dash cepat!',
    ]
  );
  markOccupied(63, 63, 1, 1);

  // Village Cottages
  const cottages = [
    { id: 'cottage_nw', x: 52, y: 56, title: 'Rumah Penjelajah', lines: ['Rumah kayu yang hangat. Tercium aroma roti panggang dari dalam.'] },
    { id: 'cottage_ne', x: 67, y: 56, title: 'Bengkel Pandai Besi', lines: ['Peralatan tempa tersusun rapi. Kamu bisa menguji kecepatan lari di halaman desa.'] },
    { id: 'cottage_sw', x: 52, y: 67, title: 'Pondok Herbalis', lines: ['Tanaman obat dari Hutan Rimbun digantung mengering di teras.'] },
  ];
  for (const c of cottages) {
    addProp(
      c.id,
      PropType.COTTAGE,
      c.x,
      c.y,
      { offsetX: -20, offsetY: -22, width: 40, height: 22 },
      c.title,
      c.lines
    );
    markOccupied(c.x - 2, c.y - 3, 5, 4);
  }

  // Village Lanterns
  const lanterns = [
    [57, 61],
    [63, 61],
    [57, 65],
    [63, 65],
    [58, 43],
    [62, 43],
  ];
  lanterns.forEach(([lx, ly], idxLantern) => {
    addProp(`lantern_${idxLantern}`, PropType.LANTERN, lx, ly, {
      offsetX: -4,
      offsetY: -6,
      width: 8,
      height: 6,
    });
    markOccupied(lx, ly, 1, 1);
  });

  // 6. Five Ancient Rune Obelisks across the open world
  const runes = [
    {
      id: 'rune_forest',
      x: 28,
      y: 28,
      title: 'Batu Rune Hutan Rimbun',
      lines: ['Cahaya zamrud berdenyut lembut dari ukiran batu kuno ini.', 'Energi alam hutan menyatu dengan langkahmu.'],
    },
    {
      id: 'rune_ruins_1',
      x: 90,
      y: 26,
      title: 'Batu Rune Reruntuhan Kuno',
      lines: ['Ukiran peradaban lama bersinar biru terang saat kamu menyentuhnya.', 'Angin lembah terdengar semakin jelas.'],
    },
    {
      id: 'rune_meadow',
      x: 24,
      y: 80,
      title: 'Batu Rune Padang Rumput',
      lines: ['Batu penanda musim semi di tepi danau tenang.', 'Suara gemericik air menenangkan pikiran.'],
    },
    {
      id: 'rune_camp',
      x: 92,
      y: 90,
      title: 'Batu Rune Bukit Perkemahan',
      lines: ['Prasasti penjaga puncak selatan.', 'Dari sini kamu bisa melihat luasnya peta open world Eldoria.'],
    },
    {
      id: 'rune_river',
      x: 72,
      y: 41,
      title: 'Batu Rune Tepi Sungai',
      lines: ['Batu kuno di pinggir Sungai Kristal.', 'Semua wilayah saling terhubung tanpa batas layar pemuatan!'],
    },
    {
      id: 'rune_kingdom',
      x: 66,
      y: 23,
      title: 'Batu Rune Istana Kerajaan',
      lines: [
        'Batu Rune penjaga keluarga kerajaan Eldoria.',
        'Sinar biru keemasan menyala di tengah alun-alun istana!',
      ],
    },
  ];
  runes.forEach((r) => {
    if (r.id !== 'rune_kingdom') {
      setTile(r.x, r.y, TileType.STONE_RUIN);
      setTile(r.x - 1, r.y, TileType.STONE_RUIN);
      setTile(r.x + 1, r.y, TileType.STONE_RUIN);
    }
    addProp(
      r.id,
      PropType.RUNE_OBELISK,
      r.x,
      r.y,
      { offsetX: -7, offsetY: -8, width: 14, height: 8 },
      r.title,
      r.lines
    );
    markOccupied(r.x - 1, r.y - 1, 3, 3);
  });

  // 6b. Kerajaan Eldoria Structures & NPCs
  markOccupied(45, 7, 31, 28);

  // Grand Castle Keep (anchored at x=60, y=17)
  addProp(
    'kingdom_castle_keep',
    PropType.CASTLE_KEEP,
    60,
    17,
    { offsetX: -44, offsetY: -22, width: 88, height: 22 },
    'Istana Raja Eldoria',
    [
      'Gerbang utama Istana Kerajaan Eldoria berdiri megah dengan lambang mahkota emas.',
      'Raja menyambut setiap penjelajah yang melintasi negeri untuk menjaga 6 Batu Rune tetap menyala.',
    ]
  );

  // Corner Towers & Gatehouse Towers
  const towers: Array<[number, number, string]> = [
    [48, 10, 'tower_nw'],
    [72, 10, 'tower_ne'],
    [48, 30, 'tower_sw'],
    [72, 30, 'tower_se'],
    [57, 30, 'tower_gate_w'],
    [63, 30, 'tower_gate_e'],
  ];
  towers.forEach(([tx, ty, id]) => {
    addProp(id, PropType.CASTLE_TOWER, tx, ty, {
      offsetX: -11,
      offsetY: -12,
      width: 22,
      height: 12,
    });
  });

  // Perimeter Curtain Walls
  for (let x = 49; x <= 71; x++) {
    addProp(`wall_n_${x}`, PropType.CASTLE_WALL, x, 10, {
      offsetX: -8,
      offsetY: -10,
      width: 16,
      height: 10,
    });
  }
  for (let y = 11; y <= 29; y++) {
    addProp(`wall_w_${y}`, PropType.CASTLE_WALL, 48, y, {
      offsetX: -8,
      offsetY: -10,
      width: 16,
      height: 10,
    });
    addProp(`wall_e_${y}`, PropType.CASTLE_WALL, 72, y, {
      offsetX: -8,
      offsetY: -10,
      width: 16,
      height: 10,
    });
  }
  for (let x = 49; x <= 56; x++) {
    addProp(`wall_sw_${x}`, PropType.CASTLE_WALL, x, 30, {
      offsetX: -8,
      offsetY: -10,
      width: 16,
      height: 10,
    });
  }
  for (let x = 64; x <= 71; x++) {
    addProp(`wall_se_${x}`, PropType.CASTLE_WALL, x, 30, {
      offsetX: -8,
      offsetY: -10,
      width: 16,
      height: 10,
    });
  }

  // Royal Fountain in West Courtyard
  addProp(
    'kingdom_fountain',
    PropType.ROYAL_FOUNTAIN,
    54,
    23,
    { offsetX: -14, offsetY: -9, width: 28, height: 9 },
    'Air Mancur Kerajaan',
    ['Air mancur marmer berkilau di tengah halaman barat istana.']
  );

  // Royal Market Stalls
  addProp(
    'kingdom_market_w',
    PropType.MARKET_STALL,
    52,
    27,
    { offsetX: -14, offsetY: -8, width: 28, height: 8 },
    'Kios Pedagang Kerajaan',
    ['Pedagang menjajakan apel segar, roti hangat, dan perbekalan untuk para pengembara.']
  );
  addProp(
    'kingdom_market_e',
    PropType.MARKET_STALL,
    68,
    27,
    { offsetX: -14, offsetY: -8, width: 28, height: 8 },
    'Kios Kain & Perisai',
    ['Kain sutra berlogo kerajaan tertata rapi di meja kayu.']
  );

  // Royal Guards (interactive NPCs)
  addProp(
    'guard_gate_w',
    PropType.ROYAL_GUARD,
    58,
    29,
    { offsetX: -4, offsetY: -6, width: 8, height: 6 },
    'Ksatria Penjaga Gerbang',
    [
      'Selamat datang di Kerajaan Eldoria, Pengembara!',
      'Silakan berkeliling alun-alun kerajaan atau menuju gerbang istana di ujung karpet merah.',
    ]
  );
  addProp(
    'guard_gate_e',
    PropType.ROYAL_GUARD,
    62,
    29,
    { offsetX: -4, offsetY: -6, width: 8, height: 6 },
    'Ksatria Penjaga Gerbang',
    ['Seluruh wilayah Eldoria terhubung mulus. Jembatan batu ini selalu terbuka bagi penjelajah.']
  );
  addProp(
    'guard_keep_w',
    PropType.ROYAL_GUARD,
    57,
    18,
    { offsetX: -4, offsetY: -6, width: 8, height: 6 },
    'Komandan Pengawal Istana',
    ['Baginda Raja berpesan agar semua Batu Rune kuno dijaga agar cahaya negeri tetap abadi.']
  );
  addProp(
    'guard_keep_e',
    PropType.ROYAL_GUARD,
    63,
    18,
    { offsetX: -4, offsetY: -6, width: 8, height: 6 },
    'Pengawal Istana',
    ['Hormat! Istana dalam keadaan aman dan damai hari ini.']
  );

  // Royal Banners & Lanterns along the avenue
  const banners: Array<[number, number]> = [
    [58, 26],
    [62, 26],
    [58, 21],
    [62, 21],
    [55, 17],
    [65, 17],
  ];
  banners.forEach(([bx, by], i) => {
    addProp(`royal_banner_${i}`, PropType.ROYAL_BANNER, bx, by, {
      offsetX: -3,
      offsetY: -5,
      width: 6,
      height: 5,
    });
  });

  const kingdomLanterns: Array<[number, number]> = [
    [57, 34],
    [63, 34],
    [51, 24],
    [69, 24],
  ];
  kingdomLanterns.forEach(([lx, ly], i) => {
    addProp(`kingdom_lantern_${i}`, PropType.LANTERN, lx, ly, {
      offsetX: -4,
      offsetY: -6,
      width: 8,
      height: 6,
    });
  });

  // 7. Ruin Pillars in North-East
  const pillars = [
    [85, 24],
    [95, 24],
    [85, 32],
    [95, 32],
    [82, 28],
    [98, 28],
  ];
  pillars.forEach(([px, py], i) => {
    addProp(`pillar_${i}`, PropType.RUIN_PILLAR, px, py, {
      offsetX: -6,
      offsetY: -8,
      width: 12,
      height: 8,
    });
    markOccupied(px, py, 1, 1);
  });

  // 8. Highland Camp Headquarters, firepit, and supply crates
  addProp(
    'party_base_hq',
    PropType.COTTAGE,
    88,
    87,
    { offsetX: -19, offsetY: -22, width: 38, height: 22 },
    'Masuk Markas Pasukan',
    [
      'Markas kelompok petualang. Simpan hasil buruan, tingkatkan fasilitas, dan pulihkan seluruh anggota.',
      'Peningkatan markas memperluas kapasitas pasukan hingga 10 anggota.',
    ],
    'base'
  );
  markOccupied(86, 84, 5, 4);

  // 8. Highland Campfire & Crates
  addProp(
    'camp_fire_main',
    PropType.CAMPFIRE,
    88,
    92,
    { offsetX: -7, offsetY: -7, width: 14, height: 7 },
    'Api Unggun Perkemahan',
    ['Api unggun masih menyala hangat. Tempat istirahat yang tepat di ujung tenggara peta.']
  );
  markOccupied(88, 92, 1, 1);

  const campProps: Array<[number, number, PropType]> = [
    [86, 91, PropType.WOOD_CRATE],
    [90, 93, PropType.WOOD_CRATE],
    [85, 94, PropType.BOULDER],
    [91, 90, PropType.LANTERN],
  ];
  campProps.forEach(([cx, cy, pt], i) => {
    addProp(`camp_prop_${i}`, pt, cx, cy, { offsetX: -6, offsetY: -6, width: 12, height: 6 });
    markOccupied(cx, cy, 1, 1);
  });

  // Signposts in outer biomes
  addProp(
    'sign_forest',
    PropType.SIGNPOST,
    31,
    30,
    { offsetX: -5, offsetY: -6, width: 10, height: 6 },
    'Penanda Hutan Rimbun',
    ['Kamu berada di Hutan Rimbun. Coba berjalan di belakang kanopi pohon untuk melihat efek kedalaman (Y-sort).']
  );
  markOccupied(31, 30, 1, 1);

  addProp(
    'sign_meadow',
    PropType.SIGNPOST,
    35,
    84,
    { offsetX: -5, offsetY: -6, width: 10, height: 6 },
    'Penanda Padang Rumput',
    ['Jelajahi tepi danau dan rasakan gerakan kamera yang mulus mengikuti langkah karaktermu.']
  );
  markOccupied(35, 84, 1, 1);

  // 9. Populate natural trees, rocks, and flower bushes across open world
  for (let y = 5; y < MAP_HEIGHT - 5; y += 2) {
    for (let x = 5; x < MAP_WIDTH - 5; x += 2) {
      if (isOccupied(x, y)) continue;
      const t = getTile(x, y);
      if (
        t === TileType.DIRT_PATH ||
        t === TileType.COBBLESTONE ||
        t === TileType.WOOD_BRIDGE ||
        t === TileType.WATER ||
        t === TileType.DEEP_WATER ||
        t === TileType.CLIFF_ROCK ||
        t === TileType.STONE_RUIN ||
        t === TileType.SAND
      ) {
        continue;
      }

      // Keep clearings open around village, kingdom, bottom-center grass plains & landmarks
      if (x >= 44 && x <= 76 && y >= 6 && y <= 36) continue;
      if (x >= 48 && x <= 72 && y >= 71) continue;
      if (Math.hypot(x - 60, y - 62) < 12) continue;
      if (Math.hypot(x - 28, y - 28) < 5) continue;
      if (Math.hypot(x - 90, y - 28) < 9) continue;
      if (Math.hypot(x - 88, y - 92) < 6) continue;

      const r = hash2d(x, y, 555);

      if (t === TileType.FOREST_FLOOR) {
        if (r < 0.36) {
          const treeType = r < 0.24 ? PropType.PINE_TREE : PropType.OAK_TREE;
          addProp(`tree_${x}_${y}`, treeType, x, y, {
            offsetX: -6,
            offsetY: -8,
            width: 12,
            height: 8,
          });
          markOccupied(x - 1, y - 1, 3, 2);
        } else if (r > 0.9) {
          addProp(`bush_${x}_${y}`, PropType.FLOWER_BUSH, x, y);
        }
      } else if (t === TileType.GRASS || t === TileType.MEADOW) {
        if (r < 0.085) {
          const treeType = y < 60 ? PropType.PINE_TREE : PropType.OAK_TREE;
          addProp(`tree_${x}_${y}`, treeType, x, y, {
            offsetX: -6,
            offsetY: -8,
            width: 12,
            height: 8,
          });
          markOccupied(x - 1, y - 1, 3, 2);
        } else if (r > 0.89 && r < 0.93) {
          addProp(`boulder_${x}_${y}`, PropType.BOULDER, x, y, {
            offsetX: -6,
            offsetY: -6,
            width: 12,
            height: 6,
          });
        } else if (r >= 0.93) {
          addProp(`flower_${x}_${y}`, PropType.FLOWER_BUSH, x, y);
        }
      }
    }
  }

  // 10. Post-pass: assign edge-aware bridge/carpet bitmasks & royal courtyard paving
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const i = idx(x, y);
      const t = getTile(x, y);
      if (t === TileType.WOOD_BRIDGE) {
        const leftSame = getTile(x - 1, y) === t;
        const rightSame = getTile(x + 1, y) === t;
        if (!leftSame && !rightSame) variants[i] = 3;
        else if (!leftSame && rightSame) variants[i] = 0;
        else if (leftSame && !rightSame) variants[i] = 2;
        else variants[i] = 1;
      } else if (t === TileType.STONE_BRIDGE) {
        const leftEdge = getTile(x - 1, y) !== t ? 1 : 0;
        const rightEdge = getTile(x + 1, y) !== t ? 2 : 0;
        const topEnd = getTile(x, y - 1) !== t ? 4 : 0;
        const bottomEnd = getTile(x, y + 1) !== t ? 8 : 0;
        variants[i] = leftEdge | rightEdge | topEnd | bottomEnd;
      } else if (t === TileType.ROYAL_CARPET) {
        const leftEdge = getTile(x - 1, y) !== t ? 1 : 0;
        const rightEdge = getTile(x + 1, y) !== t ? 2 : 0;
        const topEnd = getTile(x, y - 1) !== t ? 4 : 0;
        const bottomEnd = getTile(x, y + 1) !== t ? 8 : 0;
        const phaseBit = (y & 1) << 4;
        variants[i] = leftEdge | rightEdge | topEnd | bottomEnd | phaseBit;
      } else if (t === TileType.ROYAL_PAVING) {
        variants[i] = 0;
      }
    }
  }

  // Ceremonial Compass Rose Medallions in Kingdom Courtyard
  const medallions: Array<[number, number]> = [
    [54, 24],
    [66, 24],
    [55, 27],
    [65, 27],
    [55, 20],
    [65, 20],
  ];
  medallions.forEach(([mx, my]) => {
    if (getTile(mx, my) === TileType.ROYAL_PAVING) {
      variants[idx(mx, my)] = 3;
    }
  });

  return {
    tiles,
    variants,
    solidTiles,
    props,
    totalRunes: runes.length,
  };
}
