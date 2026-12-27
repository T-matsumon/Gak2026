import {
  AFFIX_PREFIXES,
  AFFIX_SUFFIXES,
  EQUIP_BASES,
  RARITY_META,
  type AffixTemplate,
} from './data/items.ts';
import type { Rng } from './rng.ts';
import { computeItemScore } from './stats.ts';
import {
  EQUIP_SLOTS,
  RARITY_ORDER,
  type Affix,
  type AreaId,
  type EquipSlot,
  type EquipmentItem,
  type Rarity,
  type StatKey,
} from './types.ts';

export function rarityRank(r: Rarity): number {
  return RARITY_ORDER.indexOf(r);
}

export function shouldAutoSell(item: EquipmentItem, threshold: Rarity | 'none'): boolean {
  if (item.locked || threshold === 'none') return false;
  return rarityRank(item.rarity) < rarityRank(threshold);
}

export function getSellValue(item: EquipmentItem): { stars: number; shards: number } {
  const meta = RARITY_META[item.rarity];
  const lvlMult = 1 + item.level * 0.08;
  const enhMult = 1 + item.enhance * 0.25;
  return {
    stars: Math.round(meta.sellStars * lvlMult * enhMult),
    shards: Math.round(meta.sellShards * (1 + item.level * 0.04) * enhMult),
  };
}

export function rollRarity(
  rng: Rng,
  itemLevel: number,
  dropRate: number,
  isBoss = false,
): Rarity {
  const luckBonus = Math.min(2.8, Math.max(0, (dropRate - 1) * 0.85));
  const tierFactor = Math.min(1.6, itemLevel / 38);

  const weights: Record<Rarity, number> = {
    common: Math.max(6, 52 - itemLevel * 0.9 - luckBonus * 10),
    uncommon: Math.max(12, 32 - itemLevel * 0.35),
    rare: 12 + tierFactor * 16 + luckBonus * 5,
    epic: 3.5 + tierFactor * 14 + luckBonus * 6.5,
    legendary: Math.max(0.25, (itemLevel >= 6 ? 1.1 : 0.25) + tierFactor * 6.2 + luckBonus * 3.8),
    mythic: Math.max(0.05, (itemLevel >= 18 ? 0.35 : 0.05) + Math.max(0, tierFactor - 0.3) * 3.4 + luckBonus * 1.9),
  };

  if (isBoss) {
    weights.common = 0;
    weights.uncommon *= 0.25;
    weights.rare *= 1.3;
    weights.epic *= 1.85;
    weights.legendary *= 2.4;
    weights.mythic *= 2.6;
  }

  return rng.weightedPick(
    RARITY_ORDER.map((r) => ({ item: r, weight: Math.max(0, weights[r]) })),
  );
}

function buildAffix(rng: Rng, tpl: AffixTemplate, itemLevel: number, rarity: Rarity, id: string): Affix {
  const rBoost = 0.85 + RARITY_META[rarity].mult * 0.26;
  const variance = rng.rangeFloat(0.84, 1.18);
  const raw = (tpl.baseValue + itemLevel * tpl.scalePerLevel) * rBoost * variance;
  const value = Math.round(raw * 1000) / 1000;
  return {
    id,
    label: tpl.label,
    stat: tpl.stat,
    value,
    kind: tpl.kind,
    isPercent: tpl.isPercent,
    locked: false,
  };
}

export function generateEquipment(
  rng: Rng,
  seq: number,
  itemLevel: number,
  dropRate: number,
  options?: {
    slot?: EquipSlot;
    minRarity?: Rarity;
    forcedRarity?: Rarity;
    isBoss?: boolean;
    now?: number;
    originArea?: AreaId;
  },
): EquipmentItem {
  const slot = options?.slot ?? rng.pick(EQUIP_SLOTS);
  const eligibleBases = EQUIP_BASES.filter(
    (b) => b.slot === slot && b.minLevel <= itemLevel + 2,
  );
  const base = eligibleBases.length > 0 ? eligibleBases[eligibleBases.length - 1] : EQUIP_BASES.find((b) => b.slot === slot)!;

  let rarity = options?.forcedRarity ?? rollRarity(rng, itemLevel, dropRate, options?.isBoss);
  if (options?.minRarity && rarityRank(rarity) < rarityRank(options.minRarity)) {
    rarity = options.minRarity;
  }

  const rMeta = RARITY_META[rarity];
  const baseStats: Partial<Record<StatKey, number>> = {};
  const scale = Math.pow(1.072, itemLevel - 1) * rMeta.mult * rng.rangeFloat(0.92, 1.1);

  if (slot === 'weapon') {
    baseStats.atk = Math.max(4, Math.round(14 * scale * (base.weights.atk ?? 1)));
    if (base.weights.spd) baseStats.spd = Math.max(1, Math.round(2 * (1 + itemLevel * 0.04)));
    if (base.weights.critRate) baseStats.critRate = Math.round(base.weights.critRate * (0.9 + rMeta.mult * 0.2) * 1000) / 1000;
    if (base.weights.critDmg) baseStats.critDmg = Math.round(base.weights.critDmg * (0.9 + rMeta.mult * 0.22) * 1000) / 1000;
    if (base.weights.armorPen) baseStats.armorPen = Math.round(base.weights.armorPen * (0.9 + rMeta.mult * 0.2) * 1000) / 1000;
  } else if (slot === 'armor') {
    baseStats.hp = Math.max(25, Math.round(92 * scale * (base.weights.hp ?? 1)));
    baseStats.def = Math.max(2, Math.round(6.5 * scale * (base.weights.def ?? 1)));
    if (base.weights.statusResist) baseStats.statusResist = Math.round(base.weights.statusResist * (0.9 + rMeta.mult * 0.22) * 1000) / 1000;
  } else {
    baseStats.spd = Math.max(2, Math.round((3.8 + itemLevel * 0.22) * (0.85 + rMeta.mult * 0.25)));
    if (base.weights.hp) baseStats.hp = Math.max(15, Math.round(52 * scale * base.weights.hp));
    if (base.weights.atk) baseStats.atk = Math.max(3, Math.round(11 * scale * base.weights.atk));
    if (base.weights.def) baseStats.def = Math.max(2, Math.round(5 * scale * base.weights.def));
    if (base.weights.critRate) baseStats.critRate = Math.round(base.weights.critRate * (0.9 + rMeta.mult * 0.2) * 1000) / 1000;
    if (base.weights.critDmg) baseStats.critDmg = Math.round(base.weights.critDmg * (0.9 + rMeta.mult * 0.2) * 1000) / 1000;
    if (base.weights.statusResist) baseStats.statusResist = Math.round(base.weights.statusResist * (0.9 + rMeta.mult * 0.22) * 1000) / 1000;
    if (base.weights.dropRate) baseStats.dropRate = Math.round(base.weights.dropRate * (0.9 + rMeta.mult * 0.2) * 1000) / 1000;
    if (base.weights.regenPct) baseStats.regenPct = Math.round(base.weights.regenPct * (0.85 + rMeta.mult * 0.16) * 1000) / 1000;
    if (base.weights.trueBossDmg) baseStats.trueBossDmg = Math.round(base.weights.trueBossDmg * (0.9 + rMeta.mult * 0.25) * 1000) / 1000;
  }

  const affixCount = rMeta.affixCount;
  const affixes: Affix[] = [];
  const usedStats = new Set<StatKey>();
  const shuffledPre = rng.shuffle(AFFIX_PREFIXES);
  const shuffledSuf = rng.shuffle(AFFIX_SUFFIXES);

  let pIdx = 0;
  let sIdx = 0;
  for (let i = 0; i < affixCount; i++) {
    const pickPrefix = i % 2 === 0;
    const pool = pickPrefix ? shuffledPre : shuffledSuf;
    let cursor = pickPrefix ? pIdx : sIdx;
    let chosen = pool[cursor % pool.length];
    for (let tries = 0; tries < pool.length; tries++) {
      const candidate = pool[(cursor + tries) % pool.length];
      if (!usedStats.has(candidate.stat)) {
        chosen = candidate;
        cursor = cursor + tries + 1;
        break;
      }
    }
    if (pickPrefix) pIdx = cursor;
    else sIdx = cursor;
    usedStats.add(chosen.stat);
    affixes.push(buildAffix(rng, chosen, itemLevel, rarity, `af_${seq}_${i}`));
  }

  const prefixLabel = affixes.find((a) => a.kind === 'prefix')?.label ?? '';
  const suffixLabel = affixes.find((a) => a.kind === 'suffix')?.label ?? '';

  const item: EquipmentItem = {
    id: `it_${seq}_${itemLevel}`,
    name: `${prefixLabel}${base.name}${suffixLabel}`,
    baseId: base.id,
    slot,
    rarity,
    level: itemLevel,
    enhance: 0,
    baseStats,
    affixes,
    locked: false,
    score: 0,
    createdAt: options?.now ?? Date.now(),
    originArea: options?.originArea,
  };
  item.score = computeItemScore(item);
  return item;
}

export function rerollItemAffixes(
  rng: Rng,
  item: EquipmentItem,
  lockedAffixId?: string,
  seq = 1,
): EquipmentItem {
  const usedStats = new Set<StatKey>();
  const nextAffixes: Affix[] = item.affixes.map((affix, idx) => {
    if (lockedAffixId && affix.id === lockedAffixId) {
      usedStats.add(affix.stat);
      return { ...affix, locked: true };
    }
    const pool = affix.kind === 'prefix' ? AFFIX_PREFIXES : AFFIX_SUFFIXES;
    const candidates = pool.filter((t) => !usedStats.has(t.stat));
    const chosen = candidates.length > 0 ? rng.pick(candidates) : rng.pick(pool);
    usedStats.add(chosen.stat);
    return buildAffix(rng, chosen, item.level, item.rarity, `af_${seq}_r_${idx}`);
  });

  const base = EQUIP_BASES.find((b) => b.id === item.baseId);
  const baseName = base?.name ?? item.name;
  const prefixLabel = nextAffixes.find((a) => a.kind === 'prefix')?.label ?? '';
  const suffixLabel = nextAffixes.find((a) => a.kind === 'suffix')?.label ?? '';

  const updated: EquipmentItem = {
    ...item,
    name: `${prefixLabel}${baseName}${suffixLabel}`,
    affixes: nextAffixes,
  };
  updated.score = computeItemScore(updated);
  return updated;
}
