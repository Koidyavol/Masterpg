import { CompanionSkillPath, CompanionSkillRanks } from './types';

export interface SkillNode {
  name: string;
  description: string;
  requiredLevel: number;
}

export interface SkillPathDefinition {
  id: CompanionSkillPath;
  name: string;
  accent: string;
  summary: string;
  nodes: [SkillNode, SkillNode, SkillNode];
}

export const SKILL_PATHS: SkillPathDefinition[] = [
  {
    id: 'assault',
    name: 'Penyerang',
    accent: '#f59e0b',
    summary: 'Meningkatkan damage serangan NPC.',
    nodes: [
      { name: 'Teknik Tajam', description: '+12% damage serangan', requiredLevel: 2 },
      { name: 'Kombo Terlatih', description: '+24% damage total', requiredLevel: 5 },
      { name: 'Master Serangan', description: '+36% damage total', requiredLevel: 8 },
    ],
  },
  {
    id: 'guardian',
    name: 'Pelindung',
    accent: '#38bdf8',
    summary: 'Menambah HP dan mengurangi damage yang diterima.',
    nodes: [
      { name: 'Pertahanan Dasar', description: '+2 HP maksimal, damage masuk -8%', requiredLevel: 2 },
      { name: 'Tembok Baja', description: '+4 HP maksimal, damage masuk -16%', requiredLevel: 5 },
      { name: 'Benteng Hidup', description: '+6 HP maksimal, damage masuk -24%', requiredLevel: 8 },
    ],
  },
  {
    id: 'scout',
    name: 'Penjelajah',
    accent: '#34d399',
    summary: 'Bergerak lebih cepat dan membawa lebih banyak hasil.',
    nodes: [
      { name: 'Langkah Ringan', description: '+8% kecepatan, kapasitas tas +4', requiredLevel: 2 },
      { name: 'Penjelajah Andal', description: '+16% kecepatan, kapasitas tas +8', requiredLevel: 5 },
      { name: 'Pengelana Ahli', description: '+24% kecepatan, kapasitas tas +12', requiredLevel: 8 },
    ],
  },
];

export const EMPTY_SKILL_RANKS: CompanionSkillRanks = { assault: 0, guardian: 0, scout: 0 };

export function getNextSkillNode(path: SkillPathDefinition, ranks: CompanionSkillRanks): SkillNode | null {
  const rank = ranks[path.id];
  return rank < path.nodes.length ? path.nodes[rank] : null;
}

export function canUnlockSkill(
  level: number,
  skillPoints: number,
  ranks: CompanionSkillRanks,
  path: SkillPathDefinition
): boolean {
  const next = getNextSkillNode(path, ranks);
  return Boolean(next && skillPoints > 0 && level >= next.requiredLevel);
}
