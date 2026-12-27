import { ACHIEVEMENT_MAP } from './data/achievements.ts';
import { COMPANION_MAP } from './data/companions.ts';
import { COPY_ABILITY_MAP, isAbilityAwakened } from './data/copyAbilities.ts';
import { HALBERD_INFO, RELIC_MAP } from './data/relics.ts';
import { BASE_OFFLINE_CAP_MS, HOUR_MS, MAX_RAW_OFFLINE_MS } from './time.ts';
import type { ComputedStats, EquipmentItem, GameState, StatKey } from './types.ts';

export function getRequiredExp(level: number): number {
  const lv = Math.max(1, Math.floor(level));
  return Math.round(280 * Math.pow(1.24, lv - 1) + lv * lv * 14);
}

export function getSmithDiscountMult(state: GameState): number {
  const lv = state.prestigeUpgrades.star_smith ?? 0;
  return Math.max(0.45, 1 - lv * 0.05);
}

export function getOfflineCapMs(state: GameState): number {
  const warpClockLv = state.prestigeUpgrades.warp_clock ?? 0;
  return Math.min(MAX_RAW_OFFLINE_MS, BASE_OFFLINE_CAP_MS + warpClockLv * 2 * HOUR_MS);
}

export function getItemEffectiveBaseStats(item: EquipmentItem): Partial<Record<StatKey, number>> {
  const enhanceMult = 1 + item.enhance * 0.14;
  const result: Partial<Record<StatKey, number>> = {};
  for (const [k, v] of Object.entries(item.baseStats) as [StatKey, number][]) {
    if (k === 'hp' || k === 'atk' || k === 'def' || k === 'spd') {
      result[k] = v * enhanceMult;
    } else {
      result[k] = v * (1 + item.enhance * 0.05);
    }
  }
  return result;
}

export function computeItemScore(item: EquipmentItem): number {
  const base = getItemEffectiveBaseStats(item);
  let score = 0;
  score += (base.hp ?? 0) * 0.25;
  score += (base.atk ?? 0) * 3.1;
  score += (base.def ?? 0) * 2.2;
  score += (base.spd ?? 0) * 5.0;
  score += (base.critRate ?? 0) * 400;
  score += (base.critDmg ?? 0) * 220;
  score += (base.armorPen ?? 0) * 320;
  score += (base.statusResist ?? 0) * 200;
  score += (base.regenPct ?? 0) * 280;
  score += (base.trueBossDmg ?? 0) * 200;
  score += (base.dropRate ?? 0) * 140;

  for (const affix of item.affixes) {
    const val = affix.value;
    switch (affix.stat) {
      case 'atk':
        score += val * 420;
        break;
      case 'hp':
        score += val * 300;
        break;
      case 'def':
        score += val * 260;
        break;
      case 'spd':
        score += val * 290;
        break;
      case 'critRate':
        score += val * 520;
        break;
      case 'critDmg':
        score += val * 340;
        break;
      case 'armorPen':
        score += val * 380;
        break;
      case 'skillPower':
        score += val * 330;
        break;
      case 'statusResist':
        score += val * 240;
        break;
      case 'regenPct':
        score += val * 400;
        break;
      case 'trueBossDmg':
        score += val * 260;
        break;
      default:
        score += val * 180;
        break;
    }
  }

  return Math.max(1, Math.round(score + item.level * 1.5));
}

function addPercent(target: Record<StatKey, number>, src: Partial<Record<StatKey, number>>, mult = 1): void {
  for (const [k, v] of Object.entries(src) as [StatKey, number][]) {
    if (typeof v === 'number') {
      target[k] = (target[k] ?? 0) + v * mult;
    }
  }
}

export function computePlayerStats(state: GameState): ComputedStats {
  const lv = Math.max(1, state.level);
  // Base stats scaled cleanly by level (balanced so both defense and DPS matter)
  let flatHp = 125 + (lv - 1) * 24 + Math.pow(Math.max(0, lv - 1), 1.35) * 2.4;
  let flatAtk = 18 + (lv - 1) * 5.0 + Math.pow(Math.max(0, lv - 1), 1.34) * 0.85;
  let flatDef = 4 + (lv - 1) * 1.6 + Math.pow(Math.max(0, lv - 1), 1.25) * 0.28;
  let flatSpd = 12 + (lv - 1) * 0.38;

  const pct: Record<StatKey, number> = {
    hp: 0,
    atk: 0,
    def: 0,
    spd: 0,
    critRate: 0.08,
    critDmg: 1.5,
    armorPen: 0,
    statusResist: 0,
    dropRate: 1.0,
    expMult: 1.0,
    starMult: 1.0,
    regenPct: 0.005,
    trueBossDmg: 1.0,
    skillPower: 1.0,
  };

  // Equipment base & affixes
  const gearItems = [state.equipped.weapon, state.equipped.armor, state.equipped.accessory];
  for (const item of gearItems) {
    if (!item) continue;
    const base = getItemEffectiveBaseStats(item);
    flatHp += base.hp ?? 0;
    flatAtk += base.atk ?? 0;
    flatDef += base.def ?? 0;
    flatSpd += base.spd ?? 0;
    for (const key of [
      'critRate',
      'critDmg',
      'armorPen',
      'statusResist',
      'dropRate',
      'expMult',
      'starMult',
      'regenPct',
      'trueBossDmg',
      'skillPower',
    ] as const) {
      const val = base[key];
      if (val) {
        pct[key] += val;
      }
    }
    for (const affix of item.affixes) {
      pct[affix.stat] += affix.value;
    }
  }

  // Companions
  let copyPowerMult = 1.0;
  let rerollCostMult = 1.0;
  for (const compId of state.equippedCompanions.slice(0, 2)) {
    const def = COMPANION_MAP[compId];
    if (!def) continue;
    addPercent(pct, def.passive);
    if (def.copyPowerMult) {
      copyPowerMult *= def.copyPowerMult;
    }
    if (def.rerollCostMult) {
      rerollCostMult = Math.min(rerollCostMult, def.rerollCostMult);
    }
  }

  // Copy Ability (affected by Kirby's 1.5x copyPowerMult!)
  const abDef = COPY_ABILITY_MAP[state.equippedAbility];
  const abState = state.abilities[state.equippedAbility];
  if (abDef && abState && abState.unlocked) {
    const abLv = Math.max(1, abState.level);
    addPercent(pct, abDef.passive, copyPowerMult);
    addPercent(pct, abDef.perLevel, (abLv - 1) * copyPowerMult);
    if (isAbilityAwakened(abDef.id, abLv) && abDef.awakenedBonus) {
      addPercent(pct, abDef.awakenedBonus, copyPowerMult);
    }
  }

  // Equipped Relics (2 slots)
  let offlineSpeedMult = 1.0;
  let reviveFull = false;
  let invincibleTurns = 0;
  let doubleActionChance = 0;
  let barrierBreaker = false;
  const seenRelics = new Set<string>();
  for (const relicId of state.equipped.relics) {
    if (!relicId || seenRelics.has(relicId)) continue;
    seenRelics.add(relicId);
    const rDef = RELIC_MAP[relicId];
    if (!rDef) continue;
    addPercent(pct, rDef.stats);
    if (rDef.offlineSpeedMult) {
      offlineSpeedMult = Math.max(offlineSpeedMult, rDef.offlineSpeedMult);
    }
    if (rDef.reviveFull) {
      reviveFull = true;
    }
    if (rDef.invincibleTurns) {
      invincibleTurns = Math.max(invincibleTurns, rDef.invincibleTurns);
    }
    if (rDef.doubleActionChance) {
      doubleActionChance += rDef.doubleActionChance;
    }
    if (rDef.barrierBreaker) {
      barrierBreaker = true;
    }
  }

  // Prestige upgrades
  const pu = state.prestigeUpgrades;
  pct.atk += (pu.star_power ?? 0) * 0.12;
  pct.hp += (pu.star_vitality ?? 0) * 0.09;
  pct.def += (pu.star_vitality ?? 0) * 0.09;
  pct.spd += (pu.star_speed ?? 0) * 0.05;
  pct.critRate += (pu.star_speed ?? 0) * 0.015;
  pct.dropRate += (pu.star_fortune ?? 0) * 0.12;
  pct.expMult += (pu.star_scholar ?? 0) * 0.18;
  pct.starMult += (pu.star_scholar ?? 0) * 0.18;
  pct.skillPower += (pu.star_resonance ?? 0) * 0.08;
  pct.trueBossDmg += (pu.star_resonance ?? 0) * 0.06;

  // Prestige count minor star blessing (+6% all combat per prestige)
  const prestigeBlessing = state.prestigeCount * 0.06;
  pct.atk += prestigeBlessing;
  pct.hp += prestigeBlessing;
  pct.def += prestigeBlessing;

  // Achievements mini-buffs
  for (const achId of state.achievements) {
    const def = ACHIEVEMENT_MAP[achId];
    if (def) {
      addPercent(pct, def.buff);
    }
  }

  // Halberd ultimate completion reward
  const halberdActive = Boolean(state.halberdUnlocked);
  const extraDropSlots = halberdActive ? HALBERD_INFO.extraDropSlots : 0;

  const maxHp = Math.max(100, Math.round(flatHp * (1 + pct.hp)));
  const atk = Math.max(10, Math.round(flatAtk * (1 + pct.atk)));
  const def = Math.max(1, Math.round(flatDef * (1 + pct.def)));
  const spd = Math.max(5, Math.round(flatSpd * (1 + pct.spd)));
  const critRate = Math.min(0.85, Math.max(0.05, pct.critRate));
  const critDmg = Math.min(4.5, Math.max(1.3, pct.critDmg));
  const armorPen = Math.min(0.8, Math.max(0, pct.armorPen));
  const statusResist = Math.min(0.88, Math.max(0, pct.statusResist));
  const dropRate = Math.max(0.5, pct.dropRate);
  const expMult = Math.max(0.5, pct.expMult);
  const starMult = Math.max(0.5, pct.starMult);
  const regenPct = Math.min(0.12, Math.max(0, pct.regenPct));
  const trueBossDmg = Math.max(1.0, pct.trueBossDmg);
  const skillPower = Math.max(0.5, pct.skillPower);

  // Unified combat power score for recommendations
  const effectiveDps = atk * (1 + critRate * (critDmg - 1)) * (1 + armorPen * 0.5) * (0.85 + skillPower * 0.2) * (1 + doubleActionChance * 0.35);
  const effectiveDurability = maxHp * (1 + def / (def + 180)) * (1 + regenPct * 3) * (reviveFull ? 1.32 : 1) * (1 + invincibleTurns * 0.08);
  const powerScore = Math.round(
    effectiveDps * 1.9 +
      effectiveDurability * 0.16 +
      spd * 5.2 +
      statusResist * 160 +
      (halberdActive ? effectiveDps * 0.32 : 0),
  );

  return {
    maxHp,
    atk,
    def,
    spd,
    critRate,
    critDmg,
    armorPen,
    statusResist,
    dropRate,
    expMult,
    starMult,
    regenPct,
    trueBossDmg,
    skillPower,
    powerScore,
    offlineSpeedMult,
    offlineCapMs: getOfflineCapMs(state),
    copyPowerMult,
    rerollCostMult,
    reviveFull,
    invincibleTurns,
    doubleActionChance: Math.min(0.7, doubleActionChance),
    barrierBreaker,
    halberdActive,
    extraDropSlots,
  };
}
