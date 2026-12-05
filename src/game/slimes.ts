import { SlimeEnemy, SlimeVariant } from './types';
import { MAP_WIDTH, TILE_SIZE, WorldData } from './worldMap';

/**
 * Spawns Slimes across the Forest, Ancient Ruins, Sunlit Meadow, and Highland Ridge,
 * nudging each one onto walkable ground away from solid tiles and tree trunks.
 */
export function createTopLeftSlimes(world: WorldData): SlimeEnemy[] {
  const candidates: Array<{ tx: number; ty: number; variant: SlimeVariant }> = [
    // Near Forest entrance / bridge crossing (so player finds slimes right away upon entering top-left!)
    { tx: 37, ty: 32, variant: 'green' },
    { tx: 34, ty: 36, variant: 'green' },
    { tx: 29, ty: 34, variant: 'green' },
    { tx: 23, ty: 38, variant: 'blue' },
    // Mid Hutan Rimbun clearings
    { tx: 32, ty: 24, variant: 'green' },
    { tx: 24, ty: 26, variant: 'blue' },
    { tx: 19, ty: 31, variant: 'green' },
    { tx: 14, ty: 24, variant: 'green' },
    // Deep North-West Forest Glade
    { tx: 18, ty: 16, variant: 'blue' },
    { tx: 28, ty: 17, variant: 'green' },
    { tx: 38, ty: 18, variant: 'blue' },
    // Forest King Slime near the far top-left glade
    { tx: 14, ty: 13, variant: 'king' },
    // Ancient Ruins
    { tx: 84, ty: 28, variant: 'blue' },
    { tx: 96, ty: 30, variant: 'green' },
    { tx: 89, ty: 18, variant: 'blue' },
    { tx: 97, ty: 20, variant: 'green' },
    { tx: 91, ty: 36, variant: 'king' },
    // Sunlit Meadow
    { tx: 15, ty: 76, variant: 'green' },
    { tx: 27, ty: 87, variant: 'blue' },
    { tx: 39, ty: 82, variant: 'green' },
    { tx: 43, ty: 94, variant: 'blue' },
    // Highland Ridge and camp outskirts
    { tx: 80, ty: 84, variant: 'green' },
    { tx: 95, ty: 86, variant: 'blue' },
    { tx: 83, ty: 97, variant: 'green' },
    { tx: 98, ty: 96, variant: 'king' },
  ];

  const isWalkable = (px: number, py: number): boolean => {
    const tx = Math.floor(px / TILE_SIZE);
    const ty = Math.floor(py / TILE_SIZE);
    if (tx < 4 || ty < 4 || tx >= 104 || ty >= 104) return false;
    if (world.solidTiles[ty * MAP_WIDTH + tx] === 1) return false;
    for (const prop of world.props) {
      if (!prop.collider) continue;
      if (Math.abs(prop.x - px) > 24 || Math.abs(prop.y - py) > 24) continue;
      const l = prop.x + prop.collider.offsetX - 5;
      const r = l + prop.collider.width + 10;
      const t = prop.y + prop.collider.offsetY - 5;
      const b = t + prop.collider.height + 10;
      if (px >= l && px <= r && py >= t && py <= b) return false;
    }
    return true;
  };

  const findNearestWalkable = (tx: number, ty: number): { x: number; y: number } => {
    const baseX = tx * TILE_SIZE + TILE_SIZE * 0.5;
    const baseY = ty * TILE_SIZE + TILE_SIZE * 0.5;
    if (isWalkable(baseX, baseY)) return { x: baseX, y: baseY };
    for (let rad = 1; rad <= 5; rad++) {
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          const px = (tx + dx) * TILE_SIZE + TILE_SIZE * 0.5;
          const py = (ty + dy) * TILE_SIZE + TILE_SIZE * 0.5;
          if (isWalkable(px, py)) return { x: px, y: py };
        }
      }
    }
    return { x: baseX, y: baseY };
  };

  return candidates.map((c, idx) => {
    const pos = findNearestWalkable(c.tx, c.ty);
    const maxHp = c.variant === 'king' ? 7 : c.variant === 'blue' ? 4 : 3;
    const radius = c.variant === 'king' ? 8 : 6;
    return {
      id: `slime_${idx}`,
      variant: c.variant,
      spawnX: pos.x,
      spawnY: pos.y,
      x: pos.x,
      y: pos.y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      radius,
      state: 'patrol',
      stateTimer: 0.6 + (idx % 4) * 0.35,
      hopPhase: idx * 1.1,
      patrolAngle: (idx * Math.PI) / 3,
      lungeDirX: 0,
      lungeDirY: 1,
      hitFlashTimer: 0,
      dead: false,
      respawnTimer: 0,
    };
  });
}

/**
 * Draws an expressive 8-bit pixel-art Slime with squish/hop animation,
 * windup telegraph pulse, hit flash, and HP bar when damaged.
 */
export function drawSlime(
  ctx: CanvasRenderingContext2D,
  slime: SlimeEnemy,
  playerX: number,
  playerY: number,
  time: number
): void {
  if (slime.dead) return;

  const isKing = slime.variant === 'king';
  const scale = isKing ? 1.45 : 1.0;

  // Compute hop bounce & squash-and-stretch
  const speed = Math.hypot(slime.vx, slime.vy);
  const hopWave =
    slime.state === 'windup'
      ? -0.25
      : speed > 6
      ? Math.abs(Math.sin(slime.hopPhase * 7))
      : 0.18 * Math.max(0, Math.sin(time * 3.2 + slime.hopPhase));

  const liftY = slime.state === 'windup' ? 0 : hopWave * 4.5 * scale;
  const squashX =
    slime.state === 'windup'
      ? 1.24
      : 1 + (0.5 - hopWave) * 0.18;
  const squashY =
    slime.state === 'windup'
      ? 0.72
      : 1 - (0.5 - hopWave) * 0.18;

  const x = slime.x;
  const y = slime.y;

  // Ground shadow
  ctx.fillStyle = 'rgba(10, 18, 12, 0.34)';
  ctx.fillRect(Math.round(x - 6 * scale), Math.round(y - 2), Math.round(12 * scale), 3);

  // Telegraph ring during windup before lunge
  if (slime.state === 'windup') {
    const pulse = 0.45 + 0.45 * Math.sin(time * 28);
    ctx.strokeStyle = `rgba(248, 113, 113, ${pulse})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y - 1, 9 * scale, 4.5 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(x, y - liftY);
  ctx.scale(scale * squashX, scale * squashY);

  const isFlashing = slime.hitFlashTimer > 0;
  let outline = '#173822';
  let body = '#34d399';
  let dark = '#169c65';
  let highlight = '#a7f3d0';

  if (slime.variant === 'blue') {
    outline = '#142c4d';
    body = '#38bdf8';
    dark = '#0284c7';
    highlight = '#bae6fd';
  } else if (slime.variant === 'king') {
    outline = '#3b174f';
    body = '#a855f7';
    dark = '#7e22ce';
    highlight = '#e9d5ff';
  }

  if (isFlashing) {
    outline = '#ffffff';
    body = '#ffffff';
    dark = '#fef08a';
    highlight = '#ffffff';
  } else if (slime.state === 'windup') {
    outline = '#dc2626';
  }

  // Pixel-art slime dome (12x10 native units)
  ctx.fillStyle = outline;
  ctx.fillRect(-6, -8, 12, 7);
  ctx.fillRect(-5, -10, 10, 9);
  ctx.fillRect(-3, -11, 6, 10);

  ctx.fillStyle = body;
  ctx.fillRect(-5, -8, 10, 6);
  ctx.fillRect(-4, -9, 8, 7);
  ctx.fillRect(-2, -10, 4, 8);

  // Bottom shadow belly
  ctx.fillStyle = dark;
  ctx.fillRect(-5, -4, 10, 2);
  ctx.fillRect(-4, -3, 8, 1);

  // Glossy slime shine
  ctx.fillStyle = highlight;
  ctx.fillRect(-3, -9, 2, 2);
  ctx.fillRect(-4, -7, 1, 1);

  // King Slime Golden Crown
  if (isKing && !isFlashing) {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-3, -13, 6, 2);
    ctx.fillRect(-3, -15, 1, 2);
    ctx.fillRect(0, -15, 1, 2);
    ctx.fillRect(2, -15, 1, 2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(0, -13, 1, 1);
  }

  // Expressive eyes looking slightly toward player
  if (!isFlashing) {
    const lookX = Math.max(-1, Math.min(1, Math.round((playerX - x) / 35)));
    const lookY = Math.max(-1, Math.min(1, Math.round((playerY - y) / 40)));
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-3 + lookX, -6 + lookY, 2, 2);
    ctx.fillRect(1 + lookX, -6 + lookY, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3 + lookX, -6 + lookY, 1, 1);
    ctx.fillRect(1 + lookX, -6 + lookY, 1, 1);
  }

  ctx.restore();

  // Compact HP bar above damaged slime
  if (slime.hp < slime.maxHp) {
    const barW = Math.round(12 * scale);
    const barX = Math.round(x - barW * 0.5);
    const barY = Math.round(y - 14 * scale - liftY);
    ctx.fillStyle = '#090d0b';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, 4);
    ctx.fillStyle = '#374151';
    ctx.fillRect(barX, barY, barW, 2);
    ctx.fillStyle = slime.variant === 'king' ? '#c084fc' : '#4ade80';
    ctx.fillRect(barX, barY, Math.max(1, Math.round((barW * slime.hp) / slime.maxHp)), 2);
  }
}
