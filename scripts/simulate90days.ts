import {
  bulkSellInventory,
  canCraftRelic,
  challengeAreaBoss,
  craftLegendRelic,
  enhanceItem,
  equipCopyAbility,
  equipItem,
  equipRelicSlot,
  fightCurrentArenaBoss,
  proceedArenaNextBoss,
  restEatTomato,
  setCurrentArea,
  startArena,
  toggleCompanion,
  upgradeCopyAbility,
} from '../src/engine/actions.ts';
import { getCompendiumProgress } from '../src/engine/compendium.ts';
import { AREA_MAP, BOSS_MAP, NORMAL_BOSS_ORDER } from '../src/engine/data/areas.ts';
import { COPY_ABILITY_MAP, MAX_ABILITY_LEVEL, getAbilityUpgradeCost } from '../src/engine/data/copyAbilities.ts';
import { PRESTIGE_UPGRADES, getPrestigeUpgradeCost } from '../src/engine/data/prestige.ts';
import { resolveOfflineProgress } from '../src/engine/offline.ts';
import { buyPrestigeUpgrade, canPrestige, performPrestige } from '../src/engine/prestige.ts';
import { createInitialState } from '../src/engine/save.ts';
import { computePlayerStats } from '../src/engine/stats.ts';
import { HOUR_MS } from '../src/engine/time.ts';
import type { GameState, PrestigeUpgradeId, RelicId } from '../src/engine/types.ts';

type Milestones = {
  area1Day: number | null;
  area3Day: number | null;
  area7Day: number | null;
  firstPrestigeDay: number | null;
  thirdPrestigeDay: number | null;
  firstPartDay: number | null;
  dragoonDay: number | null;
  hydraDay: number | null;
  arenaClearDay: number | null;
  halberdDay: number | null;
  trueArenaClearDay: number | null;
  compendium80Day: number | null;
  infinite10Day: number | null;
  infinite20Day: number | null;
  finalCompendiumPct: number;
  finalLevel: number;
  finalPrestige: number;
  finalInfiniteFloor: number;
  finalPower: number;
  highTierCount: number;
  bossTimeUps: number;
  bossTimeUpIds: Record<string, number>;
};

const ABILITY_PRIORITY = [
  'ultra_sword',
  'crash',
  'ufo',
  'mike',
  'hammer',
  'mirror',
  'ice',
  'plasma',
  'fire',
  'cutter',
  'bomb',
  'beam',
  'sword',
] as const;

const RELIC_PRIORITY_NORMAL: RelicId[] = [
  'warp_star',
  'hydra',
  'dragoon',
  'master_crown',
  'galaxia',
  'maxim_tomato',
  'dedede_hammer',
  'invincible_candy',
  'energy_drink',
  'star_rod',
];

const RELIC_PRIORITY_TRUE_ARENA: RelicId[] = [
  'star_rod',
  'hydra',
  'master_crown',
  'maxim_tomato',
  'galaxia',
  'dragoon',
  'invincible_candy',
  'energy_drink',
  'dedede_hammer',
  'warp_star',
];

function autoManageBuild(state: GameState, forTrueArena = false): void {
  // Craft Dragoon / Hydra if parts ready
  if (canCraftRelic(state, 'dragoon')) craftLegendRelic(state, 'dragoon');
  if (canCraftRelic(state, 'hydra')) craftLegendRelic(state, 'hydra');

  // Auto-equip highest scoring item per slot
  for (const slot of ['weapon', 'armor', 'accessory'] as const) {
    const candidates = state.inventory
      .filter((i) => i.slot === slot)
      .sort((a, b) => b.score - a.score);
    const best = candidates[0];
    const current = state.equipped[slot];
    if (best && (!current || best.score > current.score * 1.04)) {
      equipItem(state, best.id);
    }
  }

  // Upgrade equipped gear conservatively (up to +10/+15 as resources allow)
  const targetEnh = state.highestAreaCleared >= 7 ? 15 : Math.min(10, 2 + state.highestAreaCleared);
  for (const slot of ['weapon', 'armor', 'accessory'] as const) {
    const eq = state.equipped[slot];
    if (eq && eq.enhance < targetEnh) {
      enhanceItem(state, eq.id, 1);
    }
  }

  // Pick best unlocked copy ability (awaken Sleep late-game once rich!)
  if (state.highestAreaCleared >= 7 && state.abilities.sleep?.unlocked && state.abilities.sleep.level < MAX_ABILITY_LEVEL) {
    // Only push Sleep if player has strong reserves for compendium/achievement
    if (state.stars > 250000 && state.upgradeShards > 8000) {
      while (state.abilities.sleep.level < MAX_ABILITY_LEVEL) {
        const res = upgradeCopyAbility(state, 'sleep');
        if (!res.ok) break;
      }
    }
  }
  const bestAb =
    state.abilities.sleep?.level >= MAX_ABILITY_LEVEL
      ? 'sleep'
      : ABILITY_PRIORITY.find((id) => state.abilities[id]?.unlocked) ?? 'sword';
  if (state.equippedAbility !== bestAb) {
    equipCopyAbility(state, bestAb);
  }
  // Level up equipped ability
  for (let i = 0; i < 3; i++) {
    const cur = state.abilities[state.equippedAbility];
    if (!cur || cur.level >= MAX_ABILITY_LEVEL) break;
    const cost = getAbilityUpgradeCost(cur.level, COPY_ABILITY_MAP[state.equippedAbility].isSupreme);
    if (state.stars >= cost.stars * 1.3 && state.upgradeShards >= cost.shards * 1.3) {
      upgradeCopyAbility(state, state.equippedAbility);
    } else {
      break;
    }
  }

  // Equip best 2 companions
  const compOrder = forTrueArena
    ? (['kirby', 'meta_knight', 'magolor', 'king_dedede', 'animal_friends', 'bandana_waddle_dee'] as const)
    : (['kirby', 'magolor', 'meta_knight', 'animal_friends', 'king_dedede', 'bandana_waddle_dee'] as const);
  const targetComps = compOrder.filter((id) => state.companions[id]).slice(0, 2);
  if (
    targetComps.length !== state.equippedCompanions.length ||
    targetComps.some((c) => !state.equippedCompanions.includes(c))
  ) {
    state.equippedCompanions = [];
    for (const c of targetComps) toggleCompanion(state, c);
  }

  // Equip best 2 relics
  const prio = forTrueArena ? RELIC_PRIORITY_TRUE_ARENA : RELIC_PRIORITY_NORMAL;
  const owned = prio.filter((id) => state.relicsOwned.includes(id));
  equipRelicSlot(state, 0, owned[0] ?? null);
  equipRelicSlot(state, 1, owned[1] ?? null);

  // Auto-sell setting rises smoothly over time
  if (state.highestAreaCleared >= 7 && state.arenaClearCount >= 1) {
    state.settings.autoSellBelow = 'rare';
  } else if (state.highestAreaCleared >= 5) {
    state.settings.autoSellBelow = 'uncommon';
  } else {
    state.settings.autoSellBelow = 'common';
  }
  bulkSellInventory(state);
}

function autoBuyPrestigeUpgrades(state: GameState): void {
  const priority: PrestigeUpgradeId[] = [
    'star_power',
    'star_vitality',
    'star_scholar',
    'star_fortune',
    'star_speed',
    'star_resonance',
    'warp_clock',
    'star_smith',
  ];
  let bought = true;
  while (bought) {
    bought = false;
    for (const id of priority) {
      const def = PRESTIGE_UPGRADES.find((u) => u.id === id)!;
      const lv = state.prestigeUpgrades[id] ?? 0;
      if (lv >= def.maxLevel) continue;
      if (id === 'warp_clock' && lv >= 2 && state.prestigeCount < 3) continue;
      const cost = getPrestigeUpgradeCost(id, lv);
      if (state.starFragments >= cost) {
        buyPrestigeUpgrade(state, id);
        bought = true;
      }
    }
  }
}

function tryArena(
  state: GameState,
  mode: 'arena' | 'true_arena',
  now: number,
  onTimeUp?: (bossId: string) => void,
): boolean {
  autoManageBuild(state, mode === 'true_arena');
  const start = startArena(state, mode, now);
  if (!start.ok) return false;
  while (state.arena && state.arena.active) {
    if (state.arena.inRest) {
      // Eat Maxim/Normal tomato if below 70% HP
      while (state.arena.currentHp < state.arena.maxHp * 0.72) {
        const idx = state.arena.tomatoes.findIndex((t) => t === 'maxim');
        const fallback = idx !== -1 ? idx : state.arena.tomatoes.findIndex((t) => t === 'normal');
        if (fallback === -1) break;
        const ate = restEatTomato(state, fallback);
        if (!ate.ok) break;
      }
      proceedArenaNextBoss(state);
    }
    const step = fightCurrentArenaBoss(state, now);
    if (!step) return false;
    if (step.failed) {
      if (step.result.diagnostics.timedOut && step.result.bossId) {
        onTimeUp?.(step.result.bossId);
      }
      return false;
    }
    if (step.clearedAll) return true;
  }
  return false;
}

export function simulate90Days(seed: number, verbose = false): Milestones {
  const startMs = 1_767_225_600_000; // fixed deterministic epoch
  const state = createInitialState(seed, startMs);
  let now = startMs;

  const ms: Milestones = {
    area1Day: null,
    area3Day: null,
    area7Day: null,
    firstPrestigeDay: null,
    thirdPrestigeDay: null,
    firstPartDay: null,
    dragoonDay: null,
    hydraDay: null,
    arenaClearDay: null,
    halberdDay: null,
    trueArenaClearDay: null,
    compendium80Day: null,
    infinite10Day: null,
    infinite20Day: null,
    finalCompendiumPct: 0,
    finalLevel: 1,
    finalPrestige: 0,
    finalInfiniteFloor: 0,
    finalPower: 0,
    highTierCount: 0,
    bossTimeUps: 0,
    bossTimeUpIds: {},
  };

  const recordTimeUp = (id: string) => {
    ms.bossTimeUps += 1;
    ms.bossTimeUpIds[id] = (ms.bossTimeUpIds[id] ?? 0) + 1;
  };

  for (let day = 1; day <= 90; day++) {
    // 2 sessions per day: 12h offline each
    for (let session = 0; session < 2; session++) {
      now += 12 * HOUR_MS;
      resolveOfflineProgress(state, now);
      autoManageBuild(state, false);

      // Move to highest unlocked area (or infinite after Arena clear!)
      if (state.highestAreaCleared >= 7 && (state.arenaClearCount >= 1 || day >= 34)) {
        setCurrentArea(state, 'infinite');
      } else {
        const nextArea = Math.min(7, state.highestAreaCleared + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
        setCurrentArea(state, nextArea);
      }

      // Challenge next normal boss (up to 3 attempts across progression)
      for (let tries = 0; tries < 2; tries++) {
        if (state.highestAreaCleared >= 7) break;
        const targetArea = (state.highestAreaCleared + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
        const bossId = AREA_MAP[targetArea].bossId;
        const stats = computePlayerStats(state);
        if (stats.powerScore >= BOSS_MAP[bossId].recommendedPower * 0.72) {
          const res = challengeAreaBoss(state, bossId, now);
          if (res.won) {
            autoManageBuild(state, false);
          } else {
            if (res.diagnostics.timedOut) recordTimeUp(bossId);
            break;
          }
        }
      }

      // Also farm unlocked story bosses once per session if missing relics/parts
      if (state.highestAreaCleared >= 3 && state.highestAreaCleared < 7) {
        const farmBoss = NORMAL_BOSS_ORDER[Math.max(0, state.highestAreaCleared - 1)];
        const farmRes = challengeAreaBoss(state, farmBoss, now);
        if (!farmRes.won && farmRes.diagnostics.timedOut) recordTimeUp(farmBoss);
      }

      // Prestige strategy: realistic safety-valve when hitting walls!
      const wantsPrestige =
        (state.prestigeCount === 0 && day >= 9 && state.highestAreaCleared >= 4) ||
        (state.prestigeCount === 1 && day >= 16 && state.highestAreaCleared >= 5) ||
        (state.prestigeCount === 2 && day >= 24 && state.highestAreaCleared >= 6) ||
        (state.prestigeCount === 3 && day >= 38 && state.highestAreaCleared >= 7) ||
        (state.prestigeCount === 4 && day >= 54 && state.arenaClearCount >= 1 && state.trueArenaClearCount === 0);

      if (wantsPrestige && canPrestige(state)) {
        performPrestige(state, now);
        autoBuyPrestigeUpgrades(state);
        autoManageBuild(state, false);
      } else {
        autoBuyPrestigeUpgrades(state);
      }

      // Try Arena once main story is cleared
      if (state.highestAreaCleared >= 7 && state.arenaClearCount === 0 && day >= 30) {
        const stats = computePlayerStats(state);
        if (stats.powerScore >= 28000) {
          tryArena(state, 'arena', now, recordTimeUp);
        }
      }

      // Try True Arena after Arena clear
      if (state.arenaClearCount >= 1 && state.trueArenaClearCount === 0 && day >= 58) {
        const stats = computePlayerStats(state);
        if (stats.powerScore >= 95000) {
          tryArena(state, 'true_arena', now, recordTimeUp);
        }
      }

      // Push Infinite Dungeon floors
      if (state.highestAreaCleared >= 7 && state.currentArea === 'infinite') {
        const stats = computePlayerStats(state);
        const estReq = 30000 * Math.pow(1.135, state.infiniteFloor - 1);
        if (stats.powerScore >= estReq * 0.78) {
          const infRes = challengeAreaBoss(state, 'infinite_guardian', now);
          if (!infRes.won && infRes.diagnostics.timedOut) recordTimeUp('infinite_guardian');
        }
      }

      // Record milestones
      if (!ms.area1Day && state.highestAreaCleared >= 1) ms.area1Day = day;
      if (!ms.area3Day && state.highestAreaCleared >= 3) ms.area3Day = day;
      if (!ms.area7Day && state.highestAreaCleared >= 7) ms.area7Day = day;
      if (!ms.firstPrestigeDay && state.prestigeCount >= 1) ms.firstPrestigeDay = day;
      if (!ms.thirdPrestigeDay && state.prestigeCount >= 3) ms.thirdPrestigeDay = day;
      if (!ms.firstPartDay && Object.values(state.relicParts).some((c) => c > 0)) ms.firstPartDay = day;
      if (!ms.dragoonDay && state.relicsOwned.includes('dragoon')) ms.dragoonDay = day;
      if (!ms.hydraDay && state.relicsOwned.includes('hydra')) ms.hydraDay = day;
      if (!ms.arenaClearDay && state.arenaClearCount >= 1) ms.arenaClearDay = day;
      if (!ms.halberdDay && state.halberdUnlocked) ms.halberdDay = day;
      if (!ms.trueArenaClearDay && state.trueArenaClearCount >= 1) ms.trueArenaClearDay = day;
      const comp = getCompendiumProgress(state);
      if (!ms.compendium80Day && comp.ratio >= 0.8) ms.compendium80Day = day;
      if (!ms.infinite10Day && state.highestInfiniteFloor >= 10) ms.infinite10Day = day;
      if (!ms.infinite20Day && state.highestInfiniteFloor >= 20) ms.infinite20Day = day;
    }

    if (verbose && [1, 3, 7, 14, 21, 30, 45, 60, 75, 90].includes(day)) {
      const comp = getCompendiumProgress(state);
      const stats = computePlayerStats(state);
      console.log(
        `  Day ${String(day).padStart(2)} | Lv${String(state.level).padStart(3)} | Area:${state.highestAreaCleared}/7 | P:${state.prestigeCount} | Pow:${stats.powerScore} | Arena:${state.arenaClearCount} | True:${state.trueArenaClearCount} | Inf:B${state.highestInfiniteFloor}F | Comp:${comp.percent}% | Halberd:${state.halberdUnlocked ? 'Y' : 'N'} | TU:${ms.bossTimeUps}`,
      );
    }
  }

  const finalComp = getCompendiumProgress(state);
  const finalStats = computePlayerStats(state);
  ms.finalCompendiumPct = finalComp.percent;
  ms.finalLevel = state.level;
  ms.finalPrestige = state.prestigeCount;
  ms.finalInfiniteFloor = state.highestInfiniteFloor;
  ms.finalPower = finalStats.powerScore;
  ms.highTierCount = [
    state.equipped.weapon,
    state.equipped.armor,
    state.equipped.accessory,
    ...state.inventory,
  ].filter((i) => i && (i.rarity === 'epic' || i.rarity === 'legendary' || i.rarity === 'mythic')).length;

  return ms;
}

const strict = process.argv.includes('--strict');
const seeds = [101, 2026, 7777];
const failures: string[] = [];

console.log('=== 星のハクスラ 90日バランスシミュレーター ===');
for (const seed of seeds) {
  console.log(`\n[Seed ${seed}]`);
  const m = simulate90Days(seed, seed === 2026);
  const tuDetail = Object.entries(m.bossTimeUpIds)
    .map(([k, v]) => `${k}:${v}`)
    .join(',');
  console.log(
    `  Summary: A1=D${m.area1Day} A3=D${m.area3Day} A7=D${m.area7Day} P1=D${m.firstPrestigeDay} P3=D${m.thirdPrestigeDay} Part=D${m.firstPartDay} Dragoon=D${m.dragoonDay} Hydra=D${m.hydraDay} Arena=D${m.arenaClearDay} Halberd=D${m.halberdDay} TrueArena=D${m.trueArenaClearDay} Comp80=D${m.compendium80Day} Inf10=D${m.infinite10Day} FinalComp=${m.finalCompendiumPct}% FinalInf=B${m.finalInfiniteFloor}F Pow=${m.finalPower} TimeUps=${m.bossTimeUps}${tuDetail ? `(${tuDetail})` : ''}`,
  );

  if (strict) {
    if (!m.area3Day || m.area3Day > 7) {
      failures.push(`Seed ${seed}: Day 1-7目標未達 (エリア3突破=${m.area3Day})`);
    }
    if (!m.area7Day || m.area7Day > 30) {
      failures.push(`Seed ${seed}: Day 8-30目標未達 (本編クリア=${m.area7Day})`);
    }
    if (!m.firstPrestigeDay || m.firstPrestigeDay > 30) {
      failures.push(`Seed ${seed}: Day 8-30目標未達 (初回転生=${m.firstPrestigeDay})`);
    }
    if (!m.firstPartDay || m.firstPartDay > 30) {
      failures.push(`Seed ${seed}: Day 8-30目標未達 (パーツ収集開始=${m.firstPartDay})`);
    }
    if (!m.arenaClearDay || m.arenaClearDay > 60) {
      failures.push(`Seed ${seed}: Day 31-60目標未達 (格闘王クリア=${m.arenaClearDay})`);
    }
    if (!m.halberdDay || m.halberdDay > 60) {
      failures.push(`Seed ${seed}: Day 31-60目標未達 (ハルバード解放=${m.halberdDay})`);
    }
    if (!m.trueArenaClearDay || m.trueArenaClearDay > 90) {
      failures.push(`Seed ${seed}: Day 61-90目標未達 (真・格闘王クリア=${m.trueArenaClearDay})`);
    }
    if (m.finalCompendiumPct < 80) {
      failures.push(`Seed ${seed}: Day 61-90目標未達 (図鑑達成率=${m.finalCompendiumPct}%)`);
    }
  }
}

if (strict && failures.length > 0) {
  console.error('\nSTRICT CHECK FAILED:');
  for (const f of failures) console.error(' - ' + f);
  process.exit(1);
}
console.log('\n90日バランスシミュレーション完了！' + (strict ? ' (STRICT ALL PASS)' : ''));
