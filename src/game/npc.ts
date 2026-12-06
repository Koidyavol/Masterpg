import {
  DialogueData,
  Direction,
  NpcCommandMode,
  NpcBrainState,
  NpcCompanion,
  SlimeEnemy,
  WorldLootDrop,
} from './types';
import { getRegionName, TILE_SIZE } from './worldMap';
import { getCharacterInnateSkill } from './innateSkills';

interface Landmark {
  tx: number;
  ty: number;
  label: string;
  weight: number;
}

const NPC_LANDMARKS: Landmark[] = [
  { tx: 27, ty: 26, label: 'Hutan Rimbun', weight: 3 },
  { tx: 22, ty: 21, label: 'Sarang Slime', weight: 2.5 },
  { tx: 57, ty: 61, label: 'Desa Awal', weight: 2 },
  { tx: 60, ty: 34, label: 'Gerbang Kerajaan', weight: 1.8 },
  { tx: 60, ty: 23, label: 'Alun-alun Kerajaan', weight: 1.6 },
  { tx: 60, ty: 81, label: 'Kawasan Toko & Klinik', weight: 1.5 },
  { tx: 34, ty: 78, label: 'Padang Rumput', weight: 1.2 },
  { tx: 88, ty: 28, label: 'Reruntuhan Kuno', weight: 1.2 },
  { tx: 88, ty: 90, label: 'Bukit Perkemahan', weight: 1.0 },
];

export interface NpcUpdateContext {
  dt: number;
  playerX: number;
  playerY: number;
  isDialogueOpen: boolean;
  formationX: number;
  formationY: number;
  slimes: SlimeEnemy[];
  lootDrops: WorldLootDrop[];
  collidesAt: (px: number, py: number, hw: number, hh: number) => boolean;
  onAttackSlash: (angle: number) => void;
  onHitSlime: (slime: SlimeEnemy, dx: number, dy: number, dist: number, damage: number, angle: number) => void;
  onCollectLoot: (drop: WorldLootDrop) => void;
  onDeliverLoot: (npc: NpcCompanion) => void;
  onHealEffect: (x: number, y: number, text: string) => void;
  onDashDust: (x: number, y: number) => void;
}

export function createAutonomousNpc(): NpcCompanion {
  return {
    id: 'npc_hana',
    name: 'Hana',
    characterId: 'hana',
    rarity: 'Common',
    role: 'Ksatria',
    x: 56 * TILE_SIZE + 8,
    y: 61 * TILE_SIZE + 8,
    vx: 0,
    vy: 0,
    facing: 'right',
    animDistance: 0,
    lastStepIndex: 0,
    isMoving: false,
    isSprinting: false,
    hp: 7,
    maxHp: 7,
    level: 1,
    xp: 0,
    xpToNext: 100,
    skillPoints: 0,
    skillRanks: { assault: 0, guardian: 0, scout: 0 },
    inventoryCapacity: 20,
    weaponLevel: 1,
    weaponName: 'Katana Besi',
    weaponDamage: 1,
    invulnTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: 1,
    attackTimer: 0,
    attackCooldown: 0,
    attackAngle: 0,
    attackSwingDir: 1,
    attackHitIds: new Set<string>(),
    squashX: 1,
    squashY: 1,
    behaviorMode: 'autonomous',
    commandMode: 'autonomous',
    orderX: 56 * TILE_SIZE + 8,
    orderY: 61 * TILE_SIZE + 8,
    armorLevel: 0,
    armorName: 'Pakaian Tempur',
    armorDefense: 0,
    brainState: 'explore',
    brainTimer: 1.8,
    restRegenTimer: 0,
    stuckTimer: 0,
    lastCheckX: 56 * TILE_SIZE + 8,
    lastCheckY: 61 * TILE_SIZE + 8,
    currentGoalLabel: 'Desa Awal',
    thoughtText: 'Ayo jelajah Eldoria!',
    thoughtTimer: 2.6,
    thoughtCooldown: 3.5,
    waypoints: [],
    targetSlimeId: null,
    targetLootId: null,
    slimesDefeated: 0,
    gold: 0,
    stones: 0,
  };
}

export function getNpcBrainLabel(npc: NpcCompanion): string {
  switch (npc.brainState) {
    case 'hunt_slime':
      return 'Memburu Slime';
    case 'loot':
      return 'Mengambil Drop';
    case 'rest':
      return 'Memulihkan Diri';
    case 'seek_hospital':
      return 'Menuju Rumah Sakit';
    case 'return_loot':
      return 'Mengantar Hasil';
    case 'chat':
      return 'Berbincang';
    case 'follow_player':
      return 'Mengikuti Formasi';
    case 'guard_area':
      return 'Menjaga Pos';
    case 'explore':
    default:
      return `Menuju ${npc.currentGoalLabel}`;
  }
}

export function setNpcThought(npc: NpcCompanion, text: string, duration = 2.1, force = false): void {
  if (!force && npc.thoughtCooldown > 0 && npc.thoughtTimer > 0) return;
  npc.thoughtText = text;
  npc.thoughtTimer = duration;
  npc.thoughtCooldown = 2.6;
}

export function awardNpcExperience(npc: NpcCompanion, amount: number): void {
  if (amount <= 0) return;
  npc.xp += amount;
  let leveledUp = false;

  while (npc.xp >= npc.xpToNext) {
    npc.xp -= npc.xpToNext;
    npc.level += 1;
    npc.skillPoints += 1;
    npc.xpToNext = 100 + (npc.level - 1) * 50;
    npc.maxHp += 1;
    npc.hp = Math.min(npc.maxHp, npc.hp + 2);
    if (npc.level % 3 === 0) npc.weaponDamage += 1;
    leveledUp = true;
  }

  setNpcThought(
    npc,
    leveledUp ? `NAIK LEVEL! Lv.${npc.level}` : `+${amount} EXP`,
    leveledUp ? 2.8 : 1.8,
    true
  );
}

function tileToWorld(tx: number, ty: number): { x: number; y: number } {
  return {
    x: tx * TILE_SIZE + TILE_SIZE * 0.5,
    y: ty * TILE_SIZE + TILE_SIZE * 0.5,
  };
}

function pickWeightedLandmark(currentTx: number, currentTy: number): Landmark {
  const candidates = NPC_LANDMARKS.filter(
    (l) => Math.hypot(l.tx - currentTx, l.ty - currentTy) > 12
  );
  const pool = candidates.length > 0 ? candidates : NPC_LANDMARKS;
  const totalWeight = pool.reduce((sum, l) => sum + l.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const l of pool) {
    roll -= l.weight;
    if (roll <= 0) return l;
  }
  return pool[0];
}

function buildWaypointsTo(
  fromX: number,
  fromY: number,
  destTx: number,
  destTy: number,
  destLabel: string
): Array<{ x: number; y: number; label: string }> {
  const fromTx = fromX / TILE_SIZE;
  const fromTy = fromY / TILE_SIZE;
  const points: Array<{ x: number; y: number; label: string }> = [];

  const inKingdom = (tx: number, ty: number) => tx >= 47 && tx <= 73 && ty <= 31;
  const fromNorth = fromTy < 43;
  const destNorth = destTy < 43;
  const fromSouth = fromTy > 50;
  const destSouth = destTy > 50;

  // Exit kingdom moat cleanly first if currently inside Kingdom
  if (inKingdom(fromTx, fromTy) && !inKingdom(destTx, destTy)) {
    const gate = tileToWorld(60, 34);
    points.push({ ...gate, label: 'Gerbang Kerajaan' });
  }

  // Cross river via nearest bridge (x=26 wooden bridge or x=60 stone bridge)
  if ((fromSouth && destNorth) || (fromNorth && destSouth)) {
    const useWestBridge = (fromTx + destTx) * 0.5 < 43;
    const bridgeTx = useWestBridge ? 26 : 60;
    const approach = tileToWorld(bridgeTx, fromSouth ? 54 : 38);
    const exit = tileToWorld(bridgeTx, fromSouth ? 38 : 54);
    points.push({ ...approach, label: 'Jembatan' });
    points.push({ ...exit, label: 'Jembatan' });
  }

  // Enter kingdom moat cleanly via front stone bridge
  if (!inKingdom(fromTx, fromTy) && inKingdom(destTx, destTy)) {
    const gate = tileToWorld(60, 34);
    const inner = tileToWorld(60, 29);
    points.push({ ...gate, label: 'Gerbang Kerajaan' });
    points.push({ ...inner, label: 'Gerbang Kerajaan' });
  }

  const finalPt = tileToWorld(destTx, destTy);
  points.push({ ...finalPt, label: destLabel });
  return points;
}

function moveNpcWithSteering(
  npc: NpcCompanion,
  targetX: number,
  targetY: number,
  desiredSpeed: number,
  dt: number,
  collidesAt: (px: number, py: number, hw: number, hh: number) => boolean
): number {
  const innateSkill = getCharacterInnateSkill(npc.characterId, npc.rarity ?? 'Common', npc.role ?? 'Ksatria');
  desiredSpeed *= (1 + npc.skillRanks.scout * 0.08) * (1 + (innateSkill.effect.speedBonus ?? 0));
  const dx = targetX - npc.x;
  const dy = targetY - npc.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) {
    npc.vx *= Math.exp(-20 * dt);
    npc.vy *= Math.exp(-20 * dt);
    return 0;
  }

  const baseAngle = Math.atan2(dy, dx);
  const probeDist = 11;
  const candidateOffsets = [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35];
  let chosenAngle = baseAngle;

  for (const offset of candidateOffsets) {
    const a = baseAngle + offset;
    const px = npc.x + Math.cos(a) * probeDist;
    const py = npc.y + Math.sin(a) * probeDist;
    if (!collidesAt(px, py, 4.2, 2.8)) {
      chosenAngle = a;
      break;
    }
  }

  const tx = Math.cos(chosenAngle) * desiredSpeed;
  const ty = Math.sin(chosenAngle) * desiredSpeed;
  const blend = 1 - Math.exp(-16 * dt);
  npc.vx += (tx - npc.vx) * blend;
  npc.vy += (ty - npc.vy) * blend;

  const prevX = npc.x;
  const prevY = npc.y;

  const stepX = npc.vx * dt;
  if (!collidesAt(npc.x + stepX, npc.y, 4.0, 2.8)) {
    npc.x += stepX;
  } else {
    npc.vx *= -0.2;
  }

  const stepY = npc.vy * dt;
  if (!collidesAt(npc.x, npc.y + stepY, 4.0, 2.8)) {
    npc.y += stepY;
  } else {
    npc.vy *= -0.2;
  }

  return Math.hypot(npc.x - prevX, npc.y - prevY);
}

function updateFacingFromVector(npc: NpcCompanion, vx: number, vy: number): void {
  if (Math.hypot(vx, vy) < 4) return;
  if (Math.abs(vx) > Math.abs(vy) + 2) {
    npc.facing = vx >= 0 ? 'right' : 'left';
  } else {
    npc.facing = vy >= 0 ? 'down' : 'up';
  }
}

export function updateAutonomousNpc(npc: NpcCompanion, ctx: NpcUpdateContext): void {
  const { dt, slimes, lootDrops, collidesAt } = ctx;

  if (npc.invulnTimer > 0) npc.invulnTimer = Math.max(0, npc.invulnTimer - dt);
  if (npc.dashCooldown > 0) npc.dashCooldown = Math.max(0, npc.dashCooldown - dt);
  if (npc.attackCooldown > 0) npc.attackCooldown = Math.max(0, npc.attackCooldown - dt);
  if (npc.thoughtTimer > 0) {
    npc.thoughtTimer = Math.max(0, npc.thoughtTimer - dt);
    if (npc.thoughtTimer <= 0) npc.thoughtText = null;
  }
  if (npc.thoughtCooldown > 0) npc.thoughtCooldown = Math.max(0, npc.thoughtCooldown - dt);

  npc.squashX += (1 - npc.squashX) * (1 - Math.exp(-15 * dt));
  npc.squashY += (1 - npc.squashY) * (1 - Math.exp(-15 * dt));

  if (ctx.isDialogueOpen && Math.hypot(npc.x - ctx.playerX, npc.y - ctx.playerY) < 46) {
    npc.brainState = 'chat';
    npc.vx *= Math.exp(-20 * dt);
    npc.vy *= Math.exp(-20 * dt);
    npc.isMoving = false;
    updateFacingFromVector(npc, ctx.playerX - npc.x, ctx.playerY - npc.y);
    return;
  }

  // Handle active dash movement
  if (npc.dashTimer > 0) {
    npc.dashTimer = Math.max(0, npc.dashTimer - dt);
    const dashSpd = 205;
    npc.vx = npc.dashDirX * dashSpd;
    npc.vy = npc.dashDirY * dashSpd;
    const sx = npc.vx * dt;
    const sy = npc.vy * dt;
    if (!collidesAt(npc.x + sx, npc.y, 4.0, 2.8)) npc.x += sx;
    if (!collidesAt(npc.x, npc.y + sy, 4.0, 2.8)) npc.y += sy;
    npc.isMoving = true;
    npc.animDistance += 0.25;
    return;
  }

  // Active katana hit sweep
  if (npc.attackTimer > 0) {
    npc.attackTimer = Math.max(0, npc.attackTimer - dt);
    const reach = 24;
    const ox = npc.x;
    const oy = npc.y - 5;
    for (const slime of slimes) {
      if (slime.dead || npc.attackHitIds.has(slime.id)) continue;
      const dx = slime.x - ox;
      const dy = slime.y - 4 - oy;
      const dist = Math.hypot(dx, dy);
      if (dist > reach + slime.radius) continue;
      const angleToSlime = Math.atan2(dy, dx);
      let diff = angleToSlime - npc.attackAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) <= 1.35 || dist < 11) {
        npc.attackHitIds.add(slime.id);
        const innateSkill = getCharacterInnateSkill(npc.characterId, npc.rarity ?? 'Common', npc.role ?? 'Ksatria');
        const isCritical = Math.random() < (innateSkill.effect.criticalChance ?? 0);
        const criticalMultiplier = isCritical ? (innateSkill.effect.criticalMultiplier ?? 1.5) : 1;
        const trainedDamage = npc.weaponDamage
          * (1 + npc.skillRanks.assault * 0.12)
          * (1 + (innateSkill.effect.damageBonus ?? 0))
          * criticalMultiplier;
        if (isCritical) setNpcThought(npc, `${innateSkill.name}! Kritis!`, 1.2, true);
        ctx.onHitSlime(slime, dx, dy, dist, trainedDamage, npc.attackAngle);
      }
    }
  }

  // 1. Self-preservation: auto-use collected Batu Slime when hurt!
  if (npc.hp <= 2 && npc.stones >= 2) {
    npc.stones -= 2;
    npc.hp = Math.min(npc.maxHp, npc.hp + 3);
    setNpcThought(npc, 'Minum ramuan!', 2.2, true);
    ctx.onHealEffect(npc.x, npc.y - 14, '+3 HP');
  }

  // 2. Brain Decision Selection
  let nearestSlime: SlimeEnemy | null = null;
  let nearestSlimeDist = npc.commandMode === 'hunt' ? 280 : npc.commandMode === 'guard' ? 150 : npc.role === 'Pemburu' ? 190 : npc.role === 'Penjaga' ? 120 : 135;
  for (const slime of slimes) {
    if (slime.dead) continue;
    const d = Math.hypot(slime.x - npc.x, slime.y - npc.y);
    if (d < nearestSlimeDist) {
      nearestSlimeDist = d;
      nearestSlime = slime;
    }
  }

  let nearestLoot: WorldLootDrop | null = null;
  let nearestLootDist = 68;
  for (const drop of lootDrops) {
    if (drop.pickupDelay > 0) continue;
    const d = Math.hypot(drop.x - npc.x, drop.y - npc.y);
    if (d < nearestLootDist) {
      nearestLootDist = d;
      nearestLoot = drop;
    }
  }

  const distToPlayer = Math.hypot(ctx.playerX - npc.x, ctx.playerY - npc.y);

  // Choose next brain state based on needs & surroundings
  let nextState: NpcBrainState = npc.brainState;
  const inventoryFull = npc.gold + npc.stones >= npc.inventoryCapacity;
  if (npc.hp <= 2) {
    if (nearestSlime && nearestSlimeDist < 48) {
      nextState = 'rest';
    } else {
      nextState = 'seek_hospital';
    }
  } else if (npc.brainState === 'seek_hospital' && npc.hp < npc.maxHp) {
    nextState = 'seek_hospital';
  } else if (npc.brainState === 'return_loot' || inventoryFull) {
    nextState = 'return_loot';
  } else if (nearestSlime) {
    nextState = 'hunt_slime';
    npc.targetSlimeId = nearestSlime.id;
  } else if (npc.commandMode === 'follow') {
    nextState = 'follow_player';
  } else if (npc.commandMode === 'guard') {
    nextState = 'guard_area';
  } else if (nearestLoot) {
    nextState = 'loot';
    npc.targetLootId = nearestLoot.id;
  } else {
    nextState = 'explore';
  }

  if (nextState !== npc.brainState) {
    npc.brainState = nextState;
    if (nextState === 'hunt_slime') {
      setNpcThought(npc, nearestSlime?.variant === 'king' ? 'Raja Slime!' : 'Ada Slime!');
    } else if (nextState === 'rest') {
      setNpcThought(npc, 'Bahaya, mundur dulu!', 2.2, true);
    } else if (nextState === 'seek_hospital') {
      npc.waypoints = buildWaypointsTo(npc.x, npc.y, 53, 80, 'Rumah Sakit');
      npc.currentGoalLabel = 'Rumah Sakit';
      npc.stuckTimer = 0;
      setNpcThought(npc, 'Ke Rumah Sakit dulu...', 2.4, true);
    } else if (nextState === 'loot') {
      setNpcThought(npc, 'Ada jarahan!');
    } else if (nextState === 'return_loot') {
      npc.waypoints = [];
      npc.brainTimer = 0;
      setNpcThought(npc, 'Tas penuh! Aku antar hasilnya.', 2.5, true);
    }
  }

  // 3. Execute Current Brain Behavior
  let movedDist = 0;

  if (npc.brainState === 'seek_hospital') {
    npc.isSprinting = true;
    const hospitalPos = tileToWorld(53, 80);
    const distHospital = Math.hypot(hospitalPos.x - npc.x, hospitalPos.y - npc.y);

    if (distHospital <= 22) {
      npc.vx *= Math.exp(-18 * dt);
      npc.vy *= Math.exp(-18 * dt);
      npc.hp = npc.maxHp;
      npc.waypoints = [];
      ctx.onHealEffect(npc.x, npc.y - 14, 'Pulih Penuh!');
      setNpcThought(npc, 'Sudah sehat lagi!', 2.3, true);
      npc.brainState = 'explore';
    } else {
      if (npc.waypoints.length === 0) {
        npc.waypoints = buildWaypointsTo(npc.x, npc.y, 53, 80, 'Rumah Sakit');
      }
      const wp = npc.waypoints[0] ?? { ...hospitalPos, label: 'Rumah Sakit' };
      const d = Math.hypot(wp.x - npc.x, wp.y - npc.y);
      if (d < 16 && npc.waypoints.length > 0) {
        npc.waypoints.shift();
      } else {
        movedDist = moveNpcWithSteering(npc, wp.x, wp.y, 82, dt, collidesAt);
        updateFacingFromVector(npc, npc.vx, npc.vy);
      }
    }
  } else if (npc.brainState === 'rest') {
    npc.isSprinting = false;
    npc.restRegenTimer += dt;
    if (npc.restRegenTimer >= 1.8) {
      npc.restRegenTimer = 0;
      npc.hp = Math.min(npc.maxHp, npc.hp + 1);
      ctx.onHealEffect(npc.x, npc.y - 14, '+1 HP');
    }

    if (nearestSlime && nearestSlimeDist < 65) {
      // Tactical retreat away from danger
      const awayX = npc.x + (npc.x - nearestSlime.x);
      const awayY = npc.y + (npc.y - nearestSlime.y);
      movedDist = moveNpcWithSteering(npc, awayX, awayY, 76, dt, collidesAt);
      updateFacingFromVector(npc, npc.vx, npc.vy);
    } else {
      npc.vx *= Math.exp(-18 * dt);
      npc.vy *= Math.exp(-18 * dt);
    }

    if (npc.hp >= npc.maxHp - 1) {
      npc.brainState = 'explore';
      setNpcThought(npc, 'Siap tempur lagi!');
    }
  } else if (npc.brainState === 'follow_player') {
    npc.isSprinting = false;
    const targetX = ctx.formationX;
    const targetY = ctx.formationY;
    const distance = Math.hypot(targetX - npc.x, targetY - npc.y);
    if (distance < 25) {
      npc.vx *= Math.exp(-18 * dt);
      npc.vy *= Math.exp(-18 * dt);
    } else {
      movedDist = moveNpcWithSteering(npc, targetX, targetY, 100, dt, collidesAt);
      updateFacingFromVector(npc, npc.vx, npc.vy);
    }
  } else if (npc.brainState === 'guard_area') {
    npc.isSprinting = false;
    const distance = Math.hypot(npc.orderX - npc.x, npc.orderY - npc.y);
    if (distance > 28) {
      movedDist = moveNpcWithSteering(npc, npc.orderX, npc.orderY, 72, dt, collidesAt);
      updateFacingFromVector(npc, npc.vx, npc.vy);
    } else {
      npc.vx *= Math.exp(-18 * dt);
      npc.vy *= Math.exp(-18 * dt);
    }
  } else if (npc.brainState === 'hunt_slime' && nearestSlime) {
    npc.isSprinting = nearestSlimeDist > 36;
    const dx = nearestSlime.x - npc.x;
    const dy = nearestSlime.y - npc.y;

    // Smart dodge when slime winds up a lunge!
    if (nearestSlime.state === 'windup' && nearestSlimeDist < 34 && npc.dashCooldown <= 0) {
      const inv = 1 / Math.max(0.01, nearestSlimeDist);
      const perpX = -dy * inv;
      const perpY = dx * inv;
      const side = Math.random() < 0.5 ? 1 : -1;
      npc.dashDirX = perpX * side * 0.85 - dx * inv * 0.45;
      npc.dashDirY = perpY * side * 0.85 - dy * inv * 0.45;
      const dl = Math.hypot(npc.dashDirX, npc.dashDirY);
      npc.dashDirX /= dl;
      npc.dashDirY /= dl;
      npc.dashTimer = 0.13;
      npc.dashCooldown = 1.15;
      npc.squashX = 1.2;
      npc.squashY = 0.82;
      ctx.onDashDust(npc.x, npc.y);
      setNpcThought(npc, 'Eits, hindar!');
    } else if (nearestSlimeDist <= 21 + nearestSlime.radius * 0.5) {
      // In katana range -> slash!
      npc.vx *= Math.exp(-16 * dt);
      npc.vy *= Math.exp(-16 * dt);
      const aimAngle = Math.atan2(dy - 3, dx);
      updateFacingFromVector(npc, dx, dy);

      if (npc.attackCooldown <= 0) {
        npc.attackAngle = aimAngle;
        npc.attackTimer = 0.16;
        const innateSkill = getCharacterInnateSkill(npc.characterId, npc.rarity ?? 'Common', npc.role ?? 'Ksatria');
        const baseCooldown = npc.role === 'Ronin' ? 0.32 : npc.role === 'Pemburu' ? 0.38 : 0.42;
        npc.attackCooldown = baseCooldown / (1 + (innateSkill.effect.attackSpeedBonus ?? 0));
        npc.attackSwingDir = npc.attackSwingDir === 1 ? -1 : 1;
        npc.attackHitIds.clear();
        npc.vx += Math.cos(aimAngle) * 42;
        npc.vy += Math.sin(aimAngle) * 42;
        npc.squashX = 1.2;
        npc.squashY = 0.82;
        ctx.onAttackSlash(aimAngle);
      }
    } else {
      const chaseSpeed = npc.isSprinting ? 86 : 68;
      movedDist = moveNpcWithSteering(npc, nearestSlime.x, nearestSlime.y, chaseSpeed, dt, collidesAt);
      updateFacingFromVector(npc, npc.vx, npc.vy);
    }
  } else if (npc.brainState === 'loot' && nearestLoot) {
    npc.isSprinting = false;
    movedDist = moveNpcWithSteering(npc, nearestLoot.x, nearestLoot.y, 76, dt, collidesAt);
    updateFacingFromVector(npc, npc.vx, npc.vy);
    if (Math.hypot(nearestLoot.x - npc.x, nearestLoot.y - npc.y) < 11) {
      ctx.onCollectLoot(nearestLoot);
    }
  } else if (npc.brainState === 'return_loot') {
    npc.isSprinting = true;
    if (distToPlayer <= 28) {
      npc.vx *= Math.exp(-18 * dt);
      npc.vy *= Math.exp(-18 * dt);
      ctx.onDeliverLoot(npc);
      npc.brainState = 'explore';
      npc.waypoints = [];
      npc.brainTimer = 1.2;
    } else {
      npc.brainTimer -= dt;
      if (npc.waypoints.length === 0 || npc.brainTimer <= 0) {
        npc.waypoints = buildWaypointsTo(
          npc.x,
          npc.y,
          Math.floor(ctx.playerX / TILE_SIZE),
          Math.floor(ctx.playerY / TILE_SIZE),
          'Pemain'
        );
        npc.brainTimer = 1.1;
      }
      const waypoint = npc.waypoints[0];
      if (waypoint) {
        if (Math.hypot(waypoint.x - npc.x, waypoint.y - npc.y) < 16) {
          npc.waypoints.shift();
        } else {
          movedDist = moveNpcWithSteering(npc, waypoint.x, waypoint.y, 96, dt, collidesAt);
          updateFacingFromVector(npc, npc.vx, npc.vy);
        }
      }
    }
  } else {
    // NPCs now roam independently unless they are hunting, resting, healing, or delivering loot.
    // 'explore': Autonomous world roaming & landmark visiting
    npc.isSprinting = false;
    npc.brainTimer -= dt;

    if (npc.waypoints.length === 0 && npc.brainTimer <= 0) {
      const currTx = npc.x / TILE_SIZE;
      const currTy = npc.y / TILE_SIZE;
      const dest = pickWeightedLandmark(currTx, currTy);
      npc.waypoints = buildWaypointsTo(npc.x, npc.y, dest.tx, dest.ty, dest.label);
      npc.currentGoalLabel = dest.label;
      npc.stuckTimer = 0;
      setNpcThought(npc, `Jalan ke ${dest.label}`);
    }

    if (npc.waypoints.length > 0) {
      const wp = npc.waypoints[0];
      const d = Math.hypot(wp.x - npc.x, wp.y - npc.y);
      if (d < 16) {
        npc.waypoints.shift();
        if (npc.waypoints.length === 0) {
          // Pause briefly at destination to look around
          npc.brainTimer = 2.4 + Math.random() * 2.8;
          const region = getRegionName(Math.floor(npc.x / TILE_SIZE), Math.floor(npc.y / TILE_SIZE));
          setNpcThought(npc, `Sampai di ${region}!`);
        }
      } else {
        movedDist = moveNpcWithSteering(npc, wp.x, wp.y, 58, dt, collidesAt);
        updateFacingFromVector(npc, npc.vx, npc.vy);

        // Stuck detection so she never stalls against geometry
        npc.stuckTimer += dt;
        if (npc.stuckTimer >= 1.6) {
          const netMoved = Math.hypot(npc.x - npc.lastCheckX, npc.y - npc.lastCheckY);
          npc.lastCheckX = npc.x;
          npc.lastCheckY = npc.y;
          npc.stuckTimer = 0;
          if (netMoved < 10) {
            npc.waypoints = [];
            npc.brainTimer = 0.6;
          }
        }
      }
    } else {
      npc.vx *= Math.exp(-18 * dt);
      npc.vy *= Math.exp(-18 * dt);

      // Greet player warmly if standing nearby while idle
      if (distToPlayer < 42 && Math.random() < dt * 0.45) {
        updateFacingFromVector(npc, ctx.playerX - npc.x, ctx.playerY - npc.y);
        const greetings = ['Halo, kawan!', 'Lagi santai nih~', 'Cari Slime yuk!'];
        setNpcThought(npc, greetings[Math.floor(Math.random() * greetings.length)]);
      }
    }
  }

  npc.isMoving = movedDist > 0.06;
  if (npc.isMoving) {
    npc.animDistance += movedDist * 0.115;
    npc.lastStepIndex = Math.floor(npc.animDistance) % 4;
  } else {
    npc.animDistance = 0;
    npc.lastStepIndex = 0;
  }
}

export function drawNpcThoughtBubble(
  ctx: CanvasRenderingContext2D,
  npc: NpcCompanion,
  elapsedTime: number
): void {
  if (!npc.thoughtText || npc.thoughtTimer <= 0) return;

  const alpha = Math.min(1, npc.thoughtTimer * 2.2);
  const bob = Math.sin(elapsedTime * 3.5) * 0.8;
  const x = Math.round(npc.x);
  const y = Math.round(npc.y - 29 + bob);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 4.5px monospace';
  const metrics = ctx.measureText(npc.thoughtText);
  const w = Math.max(22, Math.ceil(metrics.width) + 6);
  const h = 8;

  // Crisp pixel speech bubble
  ctx.fillStyle = '#0f1713';
  ctx.fillRect(x - w / 2 - 1, y - h - 1, w + 2, h + 2);
  ctx.fillStyle = '#18241d';
  ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = '#c084fc';
  ctx.fillRect(x - w / 2, y - h, w, 1);

  // Little pointer tail
  ctx.fillStyle = '#0f1713';
  ctx.fillRect(x - 1, y + 1, 2, 2);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f4f1e8';
  ctx.fillText(npc.thoughtText, x, y - h / 2 + 0.5);
  ctx.restore();
}

export function buildNpcDialogue(npc: NpcCompanion): DialogueData {
  const carried = npc.gold + npc.stones;
  const lines = [
    `Aku ${npc.name}. Aku menjelajah dan berburu dengan caraku sendiri: ${getNpcBrainLabel(npc)}.`,
    `Level ${npc.level} · EXP ${npc.xp}/${npc.xpToNext} · HP ${npc.hp}/${npc.maxHp} · ${npc.slimesDefeated} Slime dikalahkan.`,
    `Inventori ${carried}/${npc.inventoryCapacity}: ${npc.gold} Emas dan ${npc.stones} Batu Slime. Kalau penuh, aku akan mengantarkannya kepadamu.`,
  ];

  const choices: NonNullable<DialogueData['choices']> = [];
  if (npc.gold > 0 || npc.stones > 0) {
    choices.push({
      id: 'npc_share_loot',
      label: `Ambil hasil buruan (${npc.gold} Emas, ${npc.stones} Batu)`,
    });
  }

  return {
    title: `${npc.name} · Petualang Mandiri`,
    lines,
    lineIndex: 0,
    choices,
  };
}
