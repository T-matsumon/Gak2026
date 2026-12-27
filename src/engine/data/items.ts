import type { EquipSlot, Rarity, StatKey } from '../types.ts';

export type RarityMeta = {
  id: Rarity;
  label: string;
  shortLabel: string;
  color: string;
  bgClass: string;
  mult: number;
  affixCount: number;
  sellStars: number;
  sellShards: number;
};

export const RARITY_META: Record<Rarity, RarityMeta> = {
  common: {
    id: 'common',
    label: 'コモン',
    shortLabel: 'C',
    color: '#64748b',
    bgClass: 'rarity-common',
    mult: 1.0,
    affixCount: 1,
    sellStars: 22,
    sellShards: 1,
  },
  uncommon: {
    id: 'uncommon',
    label: 'アンコモン',
    shortLabel: 'UC',
    color: '#16a34a',
    bgClass: 'rarity-uncommon',
    mult: 1.24,
    affixCount: 1,
    sellStars: 48,
    sellShards: 2,
  },
  rare: {
    id: 'rare',
    label: 'レア',
    shortLabel: 'R',
    color: '#0284c7',
    bgClass: 'rarity-rare',
    mult: 1.56,
    affixCount: 2,
    sellStars: 110,
    sellShards: 5,
  },
  epic: {
    id: 'epic',
    label: 'エピック',
    shortLabel: 'SR',
    color: '#7c3aed',
    bgClass: 'rarity-epic',
    mult: 2.02,
    affixCount: 2,
    sellStars: 260,
    sellShards: 12,
  },
  legendary: {
    id: 'legendary',
    label: 'レジェンダリー',
    shortLabel: 'SSR',
    color: '#d97706',
    bgClass: 'rarity-legendary',
    mult: 2.68,
    affixCount: 3,
    sellStars: 640,
    sellShards: 28,
  },
  mythic: {
    id: 'mythic',
    label: 'ミシック',
    shortLabel: 'UR',
    color: '#e11d48',
    bgClass: 'rarity-mythic',
    mult: 3.55,
    affixCount: 4,
    sellStars: 1550,
    sellShards: 64,
  },
};

export type EquipBase = {
  id: string;
  name: string;
  slot: EquipSlot;
  minLevel: number;
  weights: Partial<Record<StatKey, number>>;
};

export const EQUIP_BASES: readonly EquipBase[] = [
  // Weapons
  { id: 'wood_sword', name: '木のソード', slot: 'weapon', minLevel: 1, weights: { atk: 1.0, spd: 0.1 } },
  { id: 'star_blade', name: 'スターブレード', slot: 'weapon', minLevel: 4, weights: { atk: 1.12, critRate: 0.02 } },
  { id: 'candy_hammer', name: 'キャンディハンマー', slot: 'weapon', minLevel: 9, weights: { atk: 1.24, armorPen: 0.04 } },
  { id: 'halberd_lance', name: 'ハルバードスピア', slot: 'weapon', minLevel: 18, weights: { atk: 1.32, critDmg: 0.08 } },
  { id: 'dimension_edge', name: 'ローアの星剣', slot: 'weapon', minLevel: 30, weights: { atk: 1.48, armorPen: 0.06 } },
  // Armor
  { id: 'leaf_vest', name: '若葉のマント', slot: 'armor', minLevel: 1, weights: { hp: 1.0, def: 1.0 } },
  { id: 'cloud_cape', name: 'わたぐもローブ', slot: 'armor', minLevel: 5, weights: { hp: 1.1, def: 1.05, statusResist: 0.03 } },
  { id: 'dedede_coat', name: '大王の厚手コート', slot: 'armor', minLevel: 12, weights: { hp: 1.28, def: 1.2 } },
  { id: 'knight_mail', name: '鋼翼のプレート', slot: 'armor', minLevel: 22, weights: { hp: 1.32, def: 1.35, statusResist: 0.05 } },
  { id: 'crown_mantle', name: '星界の守護衣', slot: 'armor', minLevel: 34, weights: { hp: 1.5, def: 1.45, statusResist: 0.07 } },
  // Accessories
  { id: 'pop_ribbon', name: 'ポップリボン', slot: 'accessory', minLevel: 1, weights: { hp: 0.45, spd: 0.9, critRate: 0.03 } },
  { id: 'sky_charm', name: 'そらのおまもり', slot: 'accessory', minLevel: 6, weights: { statusResist: 0.08, dropRate: 0.06, spd: 1.0 } },
  { id: 'star_ring', name: '星屑のリング', slot: 'accessory', minLevel: 14, weights: { atk: 0.32, critRate: 0.05, critDmg: 0.1 } },
  { id: 'mirror_brooch', name: 'かがみのブローチ', slot: 'accessory', minLevel: 24, weights: { statusResist: 0.12, regenPct: 0.025, def: 0.45 } },
  { id: 'galaxy_badge', name: '銀河のエンブレム', slot: 'accessory', minLevel: 35, weights: { atk: 0.42, critRate: 0.06, trueBossDmg: 0.08 } },
];

export type AffixTemplate = {
  id: string;
  label: string;
  stat: StatKey;
  kind: 'prefix' | 'suffix';
  baseValue: number;
  scalePerLevel: number;
  isPercent: boolean;
  statNameJa: string;
};

export const AFFIX_PREFIXES: readonly AffixTemplate[] = [
  { id: 'pre_fierce', label: '剛力の', stat: 'atk', kind: 'prefix', baseValue: 0.07, scalePerLevel: 0.0022, isPercent: true, statNameJa: '攻撃' },
  { id: 'pre_sturdy', label: '頑丈な', stat: 'hp', kind: 'prefix', baseValue: 0.09, scalePerLevel: 0.0028, isPercent: true, statNameJa: '最大HP' },
  { id: 'pre_iron', label: '鋼鉄の', stat: 'def', kind: 'prefix', baseValue: 0.09, scalePerLevel: 0.0026, isPercent: true, statNameJa: '防御' },
  { id: 'pre_swift', label: '疾風の', stat: 'spd', kind: 'prefix', baseValue: 0.06, scalePerLevel: 0.0018, isPercent: true, statNameJa: '速度' },
  { id: 'pre_sharp', label: '鋭利な', stat: 'critRate', kind: 'prefix', baseValue: 0.03, scalePerLevel: 0.0008, isPercent: true, statNameJa: '会心率' },
  { id: 'pre_brutal', label: '会心の', stat: 'critDmg', kind: 'prefix', baseValue: 0.09, scalePerLevel: 0.0025, isPercent: true, statNameJa: '会心ダメージ' },
  { id: 'pre_pierce', label: '貫く', stat: 'armorPen', kind: 'prefix', baseValue: 0.045, scalePerLevel: 0.0014, isPercent: true, statNameJa: '防御貫通' },
  { id: 'pre_ward', label: '守護の', stat: 'statusResist', kind: 'prefix', baseValue: 0.06, scalePerLevel: 0.0016, isPercent: true, statNameJa: '状態異常耐性' },
  { id: 'pre_lucky', label: '幸運の', stat: 'dropRate', kind: 'prefix', baseValue: 0.07, scalePerLevel: 0.0018, isPercent: true, statNameJa: 'ドロップ率' },
  { id: 'pre_wise', label: '博識の', stat: 'expMult', kind: 'prefix', baseValue: 0.08, scalePerLevel: 0.002, isPercent: true, statNameJa: '獲得経験値' },
  { id: 'pre_golden', label: '黄金の', stat: 'starMult', kind: 'prefix', baseValue: 0.09, scalePerLevel: 0.002, isPercent: true, statNameJa: '獲得スター' },
  { id: 'pre_star', label: '星詠みの', stat: 'skillPower', kind: 'prefix', baseValue: 0.08, scalePerLevel: 0.0022, isPercent: true, statNameJa: 'スキル威力' },
];

export const AFFIX_SUFFIXES: readonly AffixTemplate[] = [
  { id: 'suf_power', label: '・覇王', stat: 'atk', kind: 'suffix', baseValue: 0.08, scalePerLevel: 0.0025, isPercent: true, statNameJa: '攻撃' },
  { id: 'suf_vigor', label: '・生命', stat: 'hp', kind: 'suffix', baseValue: 0.1, scalePerLevel: 0.003, isPercent: true, statNameJa: '最大HP' },
  { id: 'suf_guard', label: '・鉄壁', stat: 'def', kind: 'suffix', baseValue: 0.1, scalePerLevel: 0.0028, isPercent: true, statNameJa: '防御' },
  { id: 'suf_gale', label: '・神速', stat: 'spd', kind: 'suffix', baseValue: 0.07, scalePerLevel: 0.002, isPercent: true, statNameJa: '速度' },
  { id: 'suf_eagle', label: '・天眼', stat: 'critRate', kind: 'suffix', baseValue: 0.035, scalePerLevel: 0.0009, isPercent: true, statNameJa: '会心率' },
  { id: 'suf_smash', label: '・砕撃', stat: 'critDmg', kind: 'suffix', baseValue: 0.11, scalePerLevel: 0.003, isPercent: true, statNameJa: '会心ダメージ' },
  { id: 'suf_breaker', label: '・破甲', stat: 'armorPen', kind: 'suffix', baseValue: 0.055, scalePerLevel: 0.0016, isPercent: true, statNameJa: '防御貫通' },
  { id: 'suf_clear', label: '・浄化', stat: 'statusResist', kind: 'suffix', baseValue: 0.08, scalePerLevel: 0.002, isPercent: true, statNameJa: '状態異常耐性' },
  { id: 'suf_regen', label: '・再生', stat: 'regenPct', kind: 'suffix', baseValue: 0.02, scalePerLevel: 0.0005, isPercent: true, statNameJa: '毎T回復' },
  { id: 'suf_treasure', label: '・宝星', stat: 'dropRate', kind: 'suffix', baseValue: 0.08, scalePerLevel: 0.002, isPercent: true, statNameJa: 'ドロップ率' },
  { id: 'suf_slayer', label: '・滅星', stat: 'trueBossDmg', kind: 'suffix', baseValue: 0.1, scalePerLevel: 0.0025, isPercent: true, statNameJa: '裏ボス特攻' },
  { id: 'suf_echo', label: '・共鳴', stat: 'skillPower', kind: 'suffix', baseValue: 0.1, scalePerLevel: 0.0026, isPercent: true, statNameJa: 'スキル威力' },
];

export const STAT_LABEL_JA: Record<StatKey, string> = {
  hp: '最大HP',
  atk: '攻撃',
  def: '防御',
  spd: '速度',
  critRate: '会心率',
  critDmg: '会心倍率',
  armorPen: '防御貫通',
  statusResist: '異常耐性',
  dropRate: 'ドロップ',
  expMult: '経験値',
  starMult: 'スター',
  regenPct: '毎T回復',
  trueBossDmg: '裏ボス特攻',
  skillPower: 'スキル威力',
};

export const SLOT_LABEL_JA: Record<EquipSlot, string> = {
  weapon: '武器',
  armor: '防具',
  accessory: 'アクセサリ',
};

export const MAX_ENHANCE = 15;

export function getEnhanceCost(
  currentEnhance: number,
  rarity: Rarity,
  smithDiscountMult = 1,
): { stars: number; shards: number } {
  const rMult = 0.75 + RARITY_META[rarity].mult * 0.45;
  const step = Math.pow(1.42, currentEnhance);
  return {
    stars: Math.max(20, Math.round(70 * step * rMult * smithDiscountMult)),
    shards: Math.max(2, Math.round(5 * step * rMult * smithDiscountMult)),
  };
}

export function getRerollCost(
  rarity: Rarity,
  level: number,
  rerollCostMult = 1,
  smithDiscountMult = 1,
  lockOne = false,
): { stars: number; shards: number; orbs: number } {
  const rMult = RARITY_META[rarity].mult;
  const lvlMult = 1 + level * 0.04;
  const discount = rerollCostMult * smithDiscountMult;
  return {
    stars: Math.max(30, Math.round(130 * rMult * lvlMult * discount)),
    shards: Math.max(3, Math.round(10 * rMult * discount)),
    orbs: lockOne ? 1 : 0,
  };
}
