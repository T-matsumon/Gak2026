import type { PrestigeUpgradeDefinition, PrestigeUpgradeId } from '../types.ts';

export const PRESTIGE_UPGRADES: readonly PrestigeUpgradeDefinition[] = [
  {
    id: 'star_power',
    name: '星の攻撃力',
    description: '全攻撃力を恒久的に強化する。',
    maxLevel: 25,
    baseCost: 2,
    costStep: 2,
    effectPerLevelText: '攻撃 +12%/Lv',
  },
  {
    id: 'star_vitality',
    name: '星の生命力',
    description: '最大HPと防御力を恒久的に強化する。',
    maxLevel: 25,
    baseCost: 2,
    costStep: 2,
    effectPerLevelText: 'HP/防御 +12%/Lv',
  },
  {
    id: 'star_speed',
    name: '星の俊足',
    description: '行動速度と会心率を恒久的に強化する。',
    maxLevel: 15,
    baseCost: 3,
    costStep: 3,
    effectPerLevelText: '速度 +5% / 会心 +1.5%/Lv',
  },
  {
    id: 'star_fortune',
    name: '星の幸運',
    description: '装備・遺物・パーツのドロップ率を高める。',
    maxLevel: 15,
    baseCost: 3,
    costStep: 3,
    effectPerLevelText: 'ドロップ率 +12%/Lv',
  },
  {
    id: 'star_scholar',
    name: '星の叡智',
    description: '獲得経験値とスターを恒久的に増加させる。',
    maxLevel: 20,
    baseCost: 2,
    costStep: 2,
    effectPerLevelText: 'EXP/スター +18%/Lv',
  },
  {
    id: 'warp_clock',
    name: 'ワープ時計',
    description: '1回の放置上限時間を延長する（基本12時間→最大24時間）。',
    maxLevel: 6,
    baseCost: 3,
    costStep: 4,
    effectPerLevelText: '放置上限 +2時間/Lv',
  },
  {
    id: 'star_smith',
    name: '星の鍛冶術',
    description: '装備強化・リロールの素材コストを割引する。',
    maxLevel: 10,
    baseCost: 3,
    costStep: 3,
    effectPerLevelText: '強化/再抽選コスト -5%/Lv',
  },
  {
    id: 'star_resonance',
    name: '星界の共鳴',
    description: 'コピー能力スキル威力と裏ボス特攻を高める。',
    maxLevel: 15,
    baseCost: 4,
    costStep: 4,
    effectPerLevelText: 'スキル +8% / 裏ボス +6%/Lv',
  },
];

export const PRESTIGE_UPGRADE_MAP: Record<PrestigeUpgradeId, PrestigeUpgradeDefinition> =
  Object.fromEntries(
    PRESTIGE_UPGRADES.map((u) => [u.id, u]),
  ) as Record<PrestigeUpgradeId, PrestigeUpgradeDefinition>;

export function getPrestigeUpgradeCost(id: PrestigeUpgradeId, currentLevel: number): number {
  const def = PRESTIGE_UPGRADE_MAP[id];
  return def.baseCost + currentLevel * def.costStep;
}

export function createInitialPrestigeUpgrades(): Record<PrestigeUpgradeId, number> {
  return {
    star_power: 0,
    star_vitality: 0,
    star_speed: 0,
    star_fortune: 0,
    star_scholar: 0,
    warp_clock: 0,
    star_smith: 0,
    star_resonance: 0,
  };
}
