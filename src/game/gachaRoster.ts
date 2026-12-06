import { RecruitRarity, RecruitRole } from './types';

export interface GachaCharacterProfile {
  id: string;
  name: string;
  rarity: RecruitRarity;
  role: RecruitRole;
  epithet: string;
}

export const GACHA_CHARACTER_ROSTER: GachaCharacterProfile[] = [
  { id: 'isolde', name: 'Isolde', rarity: 'Legendary', role: 'Penjaga', epithet: 'Penjaga Fajar' },
  { id: 'raiga', name: 'Raiga', rarity: 'Legendary', role: 'Ronin', epithet: 'Pengembara Badai' },
  { id: 'seraphine', name: 'Seraphine', rarity: 'Legendary', role: 'Pemburu', epithet: 'Pemanah Langit' },
  { id: 'valerian', name: 'Valerian', rarity: 'Legendary', role: 'Ksatria', epithet: 'Ksatria Sumpah' },

  { id: 'mirei', name: 'Mirei', rarity: 'Epic', role: 'Pemburu', epithet: 'Pengintai Senja' },
  { id: 'darius', name: 'Darius', rarity: 'Epic', role: 'Ksatria', epithet: 'Benteng Utara' },
  { id: 'freya', name: 'Freya', rarity: 'Epic', role: 'Penjaga', epithet: 'Pelindung Rimba' },
  { id: 'kaien', name: 'Kaien', rarity: 'Epic', role: 'Ronin', epithet: 'Pendekar Bara' },
  { id: 'elowen', name: 'Elowen', rarity: 'Epic', role: 'Penjaga', epithet: 'Tabib Hutan' },
  { id: 'nox', name: 'Nox', rarity: 'Epic', role: 'Pemburu', epithet: 'Pemburu Malam' },
  { id: 'sylvi', name: 'Sylvi', rarity: 'Epic', role: 'Pemburu', epithet: 'Penjejak Angin' },
  { id: 'riku', name: 'Riku', rarity: 'Epic', role: 'Ronin', epithet: 'Ronin Pengelana' },

  { id: 'tessa', name: 'Tessa', rarity: 'Rare', role: 'Pemburu', epithet: 'Penjelajah Lembah' },
  { id: 'bram', name: 'Bram', rarity: 'Rare', role: 'Penjaga', epithet: 'Penjaga Gerbang' },
  { id: 'yuna', name: 'Yuna', rarity: 'Rare', role: 'Ronin', epithet: 'Bilah Embun' },
  { id: 'eren', name: 'Eren', rarity: 'Rare', role: 'Ksatria', epithet: 'Ksatria Muda' },
  { id: 'lune', name: 'Lune', rarity: 'Rare', role: 'Pemburu', epithet: 'Pengamat Bintang' },
  { id: 'kaito', name: 'Kaito', rarity: 'Rare', role: 'Ronin', epithet: 'Pengelana Biru' },
  { id: 'nalia', name: 'Nalia', rarity: 'Rare', role: 'Penjaga', epithet: 'Penjaga Mata Air' },
  { id: 'orin', name: 'Orin', rarity: 'Rare', role: 'Ksatria', epithet: 'Ksatria Perbatasan' },

  { id: 'mika', name: 'Mika', rarity: 'Common', role: 'Pemburu', epithet: 'Pengumpul Jejak' },
  { id: 'jiro', name: 'Jiro', rarity: 'Common', role: 'Ronin', epithet: 'Murid Dojo' },
  { id: 'edda', name: 'Edda', rarity: 'Common', role: 'Penjaga', epithet: 'Penjaga Desa' },
  { id: 'finn', name: 'Finn', rarity: 'Common', role: 'Ksatria', epithet: 'Penjaga Muda' },
  { id: 'niko', name: 'Niko', rarity: 'Common', role: 'Pemburu', epithet: 'Pencari Barang' },
  { id: 'paya', name: 'Paya', rarity: 'Common', role: 'Penjaga', epithet: 'Perawat Kemah' },
  { id: 'lio', name: 'Lio', rarity: 'Common', role: 'Ronin', epithet: 'Petualang Baru' },
  { id: 'sumi', name: 'Sumi', rarity: 'Common', role: 'Ksatria', epithet: 'Ksatria Akademi' },
];

export const GACHA_RARITY_ORDER: RecruitRarity[] = ['Legendary', 'Epic', 'Rare', 'Common'];
