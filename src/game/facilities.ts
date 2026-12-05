import { InventoryItemId } from './types';

export interface WeaponTier {
  level: number;
  name: string;
  damage: number;
  slashColor: string;
  goldCost: number;
  stoneCost: number;
  description: string;
}

export const WEAPON_TIERS: WeaponTier[] = [
  {
    level: 1,
    name: 'Katana Besi',
    damage: 1,
    slashColor: '#e879f9',
    goldCost: 0,
    stoneCost: 0,
    description: 'Pedang ronin standar milik Hana untuk berburu Slime.',
  },
  {
    level: 2,
    name: 'Katana Baja',
    damage: 2,
    slashColor: '#38bdf8',
    goldCost: 12,
    stoneCost: 2,
    description: 'Bilah baja tempa yang menghasilkan serangan 2x lebih kuat.',
  },
  {
    level: 3,
    name: 'Katana Kristal',
    damage: 3,
    slashColor: '#34d399',
    goldCost: 25,
    stoneCost: 4,
    description: 'Diperkuat dengan inti Batu Slime untuk tebasan berenergi.',
  },
  {
    level: 4,
    name: 'Katana Kerajaan',
    damage: 4,
    slashColor: '#fbbf24',
    goldCost: 45,
    stoneCost: 6,
    description: 'Bilah emas tempa setara senjata ksatria Kerajaan Eldoria.',
  },
  {
    level: 5,
    name: 'Pedang Legenda Eldoria',
    damage: 5,
    slashColor: '#fef08a',
    goldCost: 75,
    stoneCost: 10,
    description: 'Mahakarya pandai besi tingkat puncak untuk menaklukkan Raja Slime.',
  },
];

export function getWeaponTier(level: number): WeaponTier {
  const clamped = Math.max(1, Math.min(WEAPON_TIERS.length, level));
  return WEAPON_TIERS[clamped - 1];
}

export interface ShopPotionOffer {
  id: Extract<InventoryItemId, 'slime_potion' | 'great_potion'>;
  name: string;
  price: number;
  healLabel: string;
  description: string;
}

export const SHOP_POTION_OFFERS: ShopPotionOffer[] = [
  {
    id: 'slime_potion',
    name: 'Ramuan Slime',
    price: 10,
    healLabel: '+3 HP',
    description: 'Ramuan penyembuh dasar. Bisa diminum sendiri atau diberikan ke Hana.',
  },
  {
    id: 'great_potion',
    name: 'Ramuan Agung',
    price: 22,
    healLabel: 'HP Penuh',
    description: 'Ramuan kualitas tinggi yang memulihkan HP hingga penuh seketika.',
  },
];

export const SLIME_STONE_SELL_PRICE = 5;
