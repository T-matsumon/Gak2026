import { simulateBattle } from './battle.ts';
import {
  checkAchievements,
  checkAndUnlockHalberd,
  registerAbilitySeen,
  registerEnemySeen,
  registerRelicSeen,
} from './compendium.ts';
import { AREA_MAP, ENEMY_MAP, enemyTemplateToBattleInput, getInfiniteEnemy } from './data/areas.ts';
import { COPY_ABILITY_MAP } from './data/copyAbilities.ts';
import { RELIC_PARTS } from './data/relics.ts';
import { generateEquipment, getSellValue, shouldAutoSell } from './loot.ts';
import { createRng } from './rng.ts';
import { computePlayerStats, getRequiredExp } from './stats.ts';
import { computeElapsedOfflineMs } from './time.ts';
import type {
  BattleResult,
  CopyAbilityId,
  EnemyIdleAnim,
  EquipmentItem,
  GameState,
  OfflineReport,
  Rarity,
  RelicId,
  RelicPartId,
} from './types.ts';

function estimateWinRateAndDuration(
  state: GameState,
  enemyHp: number,
  enemyAtk: number,
  enemyDef: number,
  enemySpd: number,
): { winRate: number; secPerBattle: number } {
  const stats = computePlayerStats(state);
  const pEffDef = stats.def / (stats.def + 150 + enemyAtk * 0.2);
  const eEffDef = enemyDef / (enemyDef + 140 + stats.atk * 0.22);

  const pDps =
    stats.atk *
    (1 - eEffDef) *
    (1 + stats.critRate * (stats.critDmg - 1)) *
    (1 + stats.armorPen * 0.45) *
    (1 + stats.doubleActionChance * 0.35) *
    (stats.halberdActive ? 1.38 : 1.0) *
    (0.85 + stats.skillPower * 0.32);

  const eDps = Math.max(1, enemyAtk * (1 - pEffDef) * (enemySpd / Math.max(8, stats.spd)));
  const effectiveHp =
    stats.maxHp *
    (1 + stats.regenPct * 3) *
    (stats.reviveFull ? 1.45 : 1.0) *
    (1 + stats.invincibleTurns * 0.14);

  const ttkPlayer = enemyHp / Math.max(1, pDps); // player turns to kill
  const ttkEnemy = effectiveHp / eDps; // enemy turns to kill player
  const ratio = ttkEnemy / Math.max(0.25, ttkPlayer);

  let winRate = 0.99;
  if (ratio < 0.5) winRate = 0.22;
  else if (ratio < 0.9) winRate = 0.5;
  else if (ratio < 1.35) winRate = 0.78;
  else if (ratio < 1.9) winRate = 0.92;

  const baseSec = Math.max(4.5, Math.min(24, 4.2 + ttkPlayer * 1.45));
  const secPerBattle = baseSec / Math.max(1, stats.offlineSpeedMult);
  return { winRate, secPerBattle };
}

export function applyExpAndLevelUp(state: GameState, gainedExp: number): number {
  state.exp += gainedExp;
  let levelsGained = 0;
  while (state.exp >= getRequiredExp(state.level) && state.level < 300) {
    state.exp -= getRequiredExp(state.level);
    state.level += 1;
    levelsGained += 1;
  }
  return levelsGained;
}

export function grantDropsFromPool(
  state: GameState,
  rng: ReturnType<typeof createRng>,
  itemLevel: number,
  dropRate: number,
  pool: { relics: RelicId[]; parts: RelicPartId[]; abilities: CopyAbilityId[] },
  extraRolls: number,
  rollMult = 1,
  now = Date.now(),
): {
  items: EquipmentItem[];
  relics: RelicId[];
  parts: RelicPartId[];
  abilities: CopyAbilityId[];
} {
  const items: EquipmentItem[] = [];
  const relics: RelicId[] = [];
  const parts: RelicPartId[] = [];
  const abilities: CopyAbilityId[] = [];

  const totalSlots = 1 + extraRolls;
  for (let i = 0; i < totalSlots; i++) {
    const equipChance = Math.min(0.92, (0.28 + dropRate * 0.08) * rollMult);
    if (rng.chance(equipChance)) {
      state.itemSeq += 1;
      items.push(
        generateEquipment(rng, state.itemSeq, itemLevel, dropRate, {
          now,
          originArea: state.currentArea,
        }),
      );
    }
  }

  // Copy Ability unlocks
  for (const abId of pool.abilities) {
    if (!state.abilities[abId]?.unlocked) {
      // Ultra sword is strictly unlocked by Magolor boss clear, not random mob drop
      if (abId === 'ultra_sword') continue;
      if (rng.chance(Math.min(0.32, 0.045 * dropRate * rollMult))) {
        state.abilities[abId] = { unlocked: true, level: 1 };
        registerAbilitySeen(state, abId);
        abilities.push(abId);
      }
    }
  }

  // Relics
  if (pool.relics.length > 0 && rng.chance(Math.min(0.28, 0.022 * dropRate * rollMult))) {
    const unowned = pool.relics.filter((id) => !state.relicsOwned.includes(id));
    if (unowned.length > 0) {
      const picked = rng.pick(unowned);
      state.relicsOwned.push(picked);
      registerRelicSeen(state, picked);
      relics.push(picked);
    }
  }

  // Dragoon / Hydra parts
  if (pool.parts.length > 0 && rng.chance(Math.min(0.34, 0.032 * dropRate * rollMult))) {
    const unownedParts = pool.parts.filter((pid) => (state.relicParts[pid] ?? 0) === 0);
    const chosen = unownedParts.length > 0 ? rng.pick(unownedParts) : rng.pick(pool.parts);
    state.relicParts[chosen] = (state.relicParts[chosen] ?? 0) + 1;
    if (!state.compendium.parts.includes(chosen)) {
      state.compendium.parts.push(chosen);
    }
    parts.push(chosen);
  }

  return { items, relics, parts, abilities };
}

/**
 * Fast batched offline simulation (executes < 5ms even for 24h capped sessions).
 */
export function resolveOfflineProgress(
  state: GameState,
  now: number = Date.now(),
  options?: { forcedElapsedMs?: number; maxInventorySize?: number },
): OfflineReport {
  const stats = computePlayerStats(state);
  const timeResult =
    options?.forcedElapsedMs !== undefined
      ? {
          rawElapsedMs: Math.max(0, Math.min(options.forcedElapsedMs, 24 * 60 * 60 * 1000)),
          effectiveElapsedMs: Math.max(
            0,
            Math.min(options.forcedElapsedMs, stats.offlineCapMs, 24 * 60 * 60 * 1000),
          ),
          wasClockReversed: options.forcedElapsedMs < 0,
          wasCapped: options.forcedElapsedMs > stats.offlineCapMs,
        }
      : computeElapsedOfflineMs(state.lastSavedAt, now, stats.offlineCapMs);

  const report: OfflineReport = {
    rawElapsedMs: timeResult.rawElapsedMs,
    effectiveElapsedMs: timeResult.effectiveElapsedMs,
    wasCapped: timeResult.wasCapped,
    wasClockReversed: timeResult.wasClockReversed,
    areaId: state.currentArea,
    infiniteFloor: state.infiniteFloor,
    battles: 0,
    wins: 0,
    expGained: 0,
    starsGained: 0,
    shardsGained: 0,
    orbsGained: 0,
    levelsGained: 0,
    keptItems: [],
    autoSoldCount: 0,
    autoSoldStars: 0,
    autoSoldShards: 0,
    relicsFound: [],
    partsFound: [],
    abilitiesFound: [],
    halberdUnlocked: false,
  };

  if (timeResult.effectiveElapsedMs < 1000) {
    state.lastSavedAt = now;
    return report;
  }

  const rng = createRng((state.seed ^ (now >>> 0) ^ state.stats.totalBattles) >>> 0);
  const isInfinite = state.currentArea === 'infinite';
  const area = isInfinite ? null : AREA_MAP[state.currentArea as 1 | 2 | 3 | 4 | 5 | 6 | 7];
  const infEnemy = isInfinite ? getInfiniteEnemy(state.infiniteFloor, 0) : null;

  const est = estimateWinRateAndDuration(
    state,
    area ? area.baseHp : infEnemy!.hp,
    area ? area.baseAtk : infEnemy!.atk,
    area ? area.baseDef : infEnemy!.def,
    area ? area.baseSpd : infEnemy!.spd,
  );

  const elapsedSec = timeResult.effectiveElapsedMs / 1000;
  // Cap total simulated battles sensibly for smooth economy; scale reward multiplier if Warp Star doubled speed
  const totalBattles = Math.max(1, Math.min(24000, Math.floor(elapsedSec / est.secPerBattle)));
  const wins = Math.max(1, Math.floor(totalBattles * est.winRate));

  const expPerWin = (area ? area.baseExp : infEnemy!.exp) * stats.expMult;
  const starsPerWin = (area ? area.baseStars : infEnemy!.stars) * stats.starMult;
  const shardsPerWin = (area ? area.baseShards : infEnemy!.shards) * (0.85 + stats.dropRate * 0.22);

  // Batch rewards for speed & stability
  const expGained = Math.round(expPerWin * wins);
  const starsGained = Math.round(starsPerWin * wins);
  const shardsGained = Math.round(shardsPerWin * wins);
  const orbChance = isInfinite ? 0.004 : Math.max(0.0005, (state.currentArea as number) * 0.00045);
  const orbsGained = Math.floor(wins * orbChance * stats.dropRate + (rng.next() < 0.35 && wins >= 120 ? 1 : 0));

  const levelsGained = applyExpAndLevelUp(state, expGained);
  state.stars += starsGained;
  state.upgradeShards += shardsGained;
  state.rerollOrbs += orbsGained;
  state.stats.totalBattles += totalBattles;
  state.stats.totalKills += wins;
  state.totalPlayMs += timeResult.effectiveElapsedMs;

  // Register area enemies in compendium
  if (area) {
    for (const eid of area.enemyIds) {
      registerEnemySeen(state, eid);
    }
  }

  // Generate representative loot drops (capped at 60 rolled items per offline report, extra converted to stars/shards)
  const itemLevel = area ? area.itemLevel : infEnemy!.itemLevel;
  const expectedEquipDrops = Math.max(
    1,
    Math.floor(wins * (0.045 + stats.dropRate * 0.015) * (1 + stats.extraDropSlots * 0.35)),
  );
  const actualRollCount = Math.min(48, expectedEquipDrops);
  const overflowCount = Math.max(0, expectedEquipDrops - actualRollCount);
  const maxInv = options?.maxInventorySize ?? 80;

  const tempItems: EquipmentItem[] = [];
  for (let i = 0; i < actualRollCount; i++) {
    state.itemSeq += 1;
    tempItems.push(
      generateEquipment(rng, state.itemSeq, itemLevel, stats.dropRate, {
        now,
        originArea: state.currentArea,
      }),
    );
  }

  // Sort best first so kept items stay awesome when inventory approaches capacity
  tempItems.sort((a, b) => b.score - a.score);
  for (const item of tempItems) {
    state.stats.totalDrops += 1;
    if (shouldAutoSell(item, state.settings.autoSellBelow) || state.inventory.length >= maxInv) {
      const sv = getSellValue(item);
      state.stars += sv.stars;
      state.upgradeShards += sv.shards;
      state.stats.totalSold += 1;
      report.autoSoldCount += 1;
      report.autoSoldStars += sv.stars;
      report.autoSoldShards += sv.shards;
    } else {
      state.inventory.push(item);
      report.keptItems.push(item);
    }
  }

  if (overflowCount > 0) {
    const bonusStars = Math.round(overflowCount * (35 + itemLevel * 5));
    const bonusShards = Math.round(overflowCount * (2 + itemLevel * 0.25));
    state.stars += bonusStars;
    state.upgradeShards += bonusShards;
    state.stats.totalSold += overflowCount;
    report.autoSoldCount += overflowCount;
    report.autoSoldStars += bonusStars;
    report.autoSoldShards += bonusShards;
  }

  // Copy Abilities, Relics, Parts from offline wins
  const hours = timeResult.effectiveElapsedMs / (60 * 60 * 1000);
  const pool = area
    ? area.dropPool
    : {
        relics: [
          'maxim_tomato',
          'warp_star',
          'invincible_candy',
          'energy_drink',
          'star_rod',
          'galaxia',
          'dedede_hammer',
          'master_crown',
        ] as RelicId[],
        parts: [
          'dragoon_a',
          'dragoon_b',
          'dragoon_c',
          'hydra_a',
          'hydra_b',
          'hydra_c',
        ] as RelicPartId[],
        abilities: [
          'hammer',
          'fire',
          'cutter',
          'beam',
          'bomb',
          'plasma',
          'ice',
          'tornado',
          'stone',
          'mirror',
          'crash',
          'cook',
          'mike',
          'ufo',
          'sleep',
        ] as CopyAbilityId[],
      };

  // Copy abilities unlock smoothly during exploration
  for (const abId of pool.abilities) {
    if (abId === 'ultra_sword') continue;
    if (!state.abilities[abId]?.unlocked) {
      const chance = Math.min(0.85, (isInfinite ? 0.14 : 0.22) * hours * Math.max(1, stats.dropRate * 0.6));
      if (rng.chance(chance)) {
        state.abilities[abId] = { unlocked: true, level: 1 };
        registerAbilitySeen(state, abId);
        report.abilitiesFound.push(abId);
      }
    }
  }

  // Relic chance scales cleanly with offline hours & drop rate
  const relicRolls = Math.max(1, Math.min(4, Math.round(hours / 4)));
  for (let i = 0; i < relicRolls; i++) {
    const unowned = pool.relics.filter((rid) => !state.relicsOwned.includes(rid));
    if (unowned.length > 0 && rng.chance(Math.min(0.42, 0.055 * stats.dropRate * (1 + stats.extraDropSlots * 0.25)))) {
      const picked = rng.pick(unowned);
      state.relicsOwned.push(picked);
      registerRelicSeen(state, picked);
      report.relicsFound.push(picked);
    }
  }

  // Dragoon / Hydra part chance scales with area & offline hours
  const partRolls = pool.parts.length > 0 ? Math.max(1, Math.min(4, Math.round(hours / 4))) : 0;
  for (let i = 0; i < partRolls; i++) {
    const partBaseChance = isInfinite ? 0.09 : 0.048;
    if (rng.chance(Math.min(0.36, partBaseChance * stats.dropRate * (1 + stats.extraDropSlots * 0.3)))) {
      const missing = pool.parts.filter((pid) => (state.relicParts[pid] ?? 0) === 0);
      const picked = missing.length > 0 ? rng.pick(missing) : rng.pick(pool.parts);
      state.relicParts[picked] = (state.relicParts[picked] ?? 0) + 1;
      if (!state.compendium.parts.includes(picked)) {
        state.compendium.parts.push(picked);
      }
      report.partsFound.push(picked);
    }
  }

  report.battles = totalBattles;
  report.wins = wins;
  report.expGained = expGained;
  report.starsGained = starsGained;
  report.shardsGained = shardsGained;
  report.orbsGained = orbsGained;
  report.levelsGained = levelsGained;
  report.halberdUnlocked = checkAndUnlockHalberd(state);
  checkAchievements(state);

  state.seed = rng.getState();
  state.lastSavedAt = now;

  const summaryBits: string[] = [];
  if (report.abilitiesFound.length > 0) {
    summaryBits.push(`能力「${report.abilitiesFound.map((id) => COPY_ABILITY_MAP[id].name).join('・')}」`);
  }
  if (report.partsFound.length > 0) {
    summaryBits.push(`パーツ「${report.partsFound.map((id) => RELIC_PARTS[id].name).join('・')}」`);
  }
  if (report.halberdUnlocked) {
    summaryBits.push('戦艦ハルバード解放！');
  }
  state.lastExploreLog = [
    `放置リザルト: ${wins}体撃破 / EXP+${expGained} / ★+${starsGained}${summaryBits.length ? ` / ${summaryBits.join(', ')}` : ''}`,
    ...state.lastExploreLog.slice(0, 7),
  ];

  return report;
}

export type RealtimeExploreOutcome = {
  enemyId: string;
  enemyName: string;
  enemySpriteKey: string;
  isRareEnemy: boolean;
  isMiniBoss: boolean;
  idleAnim: EnemyIdleAnim;
  won: boolean;
  exp: number;
  stars: number;
  shards: number;
  rerollOrbsGained: number;
  droppedItem: EquipmentItem | null;
  autoSold: boolean;
  relicFound: RelicId | null;
  partFound: RelicPartId | null;
  abilityFound: CopyAbilityId | null;
  levelsGained: number;
  halberdUnlocked: boolean;
  battleResult: BattleResult;
};

export function runSingleExploreEncounter(
  state: GameState,
  now: number = Date.now(),
  options?: { forceEnemyId?: string },
): RealtimeExploreOutcome {
  const rng = createRng((state.seed ^ (now >>> 0) ^ (state.stats.totalBattles + 17)) >>> 0);
  const stats = computePlayerStats(state);
  const isInfinite = state.currentArea === 'infinite';

  let enemyId = '';
  let enemyName = '';
  let enemySpriteKey = '';
  let isRareEnemy = false;
  let isMiniBoss = false;
  let idleAnim: EnemyIdleAnim = 'breathe';
  let exp = 0;
  let stars = 0;
  let shards = 0;
  let itemLevel = 1;
  let areaNumForRarity = 7;
  let pool: { relics: RelicId[]; parts: RelicPartId[]; abilities: CopyAbilityId[] };
  let enemyInput: ReturnType<typeof enemyTemplateToBattleInput>;

  const forceRareGordo =
    options?.forceEnemyId === 'gordo' || (!options?.forceEnemyId && rng.chance(0.08));

  if (isInfinite) {
    const e = getInfiniteEnemy(state.infiniteFloor, rng.rangeInt(0, 2));
    const gordoTpl = ENEMY_MAP.gordo;
    if (forceRareGordo && gordoTpl) {
      registerEnemySeen(state, gordoTpl.id);
      enemyId = gordoTpl.id;
      enemyName = `レア！${gordoTpl.name}・幻影 (B${state.infiniteFloor}F)`;
      enemySpriteKey = gordoTpl.spriteKey;
      isRareEnemy = true;
      isMiniBoss = false;
      idleAnim = gordoTpl.idleAnim ?? 'float';
      exp = Math.round(e.exp * 2.2 * stats.expMult);
      stars = Math.round(e.stars * 2.5 * stats.starMult);
      shards = Math.round(e.shards * 3 * (0.9 + stats.dropRate * 0.15));
      itemLevel = e.itemLevel;
      enemyInput = enemyTemplateToBattleInput(gordoTpl, {
        hp: 5 + (state.infiniteFloor % 3),
        atk: Math.max(1, Math.round(e.atk * 0.85)),
        def: e.def,
        spd: e.spd,
        displayName: enemyName,
      });
    } else {
      const baseTpl = ENEMY_MAP[e.enemyId];
      if (baseTpl) registerEnemySeen(state, baseTpl.id);
      enemyId = e.enemyId;
      enemyName = e.name;
      enemySpriteKey = e.spriteKey;
      isRareEnemy = Boolean(e.isRare);
      isMiniBoss = Boolean(e.isMiniBoss);
      idleAnim = e.idleAnim ?? 'breathe';
      exp = Math.round(e.exp * stats.expMult);
      stars = Math.round(e.stars * stats.starMult);
      shards = Math.round(e.shards * (0.9 + stats.dropRate * 0.15));
      itemLevel = e.itemLevel;
      enemyInput = {
        bossId: null,
        enemyId: e.enemyId,
        name: e.name,
        spriteKey: e.spriteKey,
        hp: Math.max(1, Math.round(e.hp)),
        atk: Math.max(1, Math.round(e.atk)),
        def: Math.max(0, Math.round(e.def)),
        spd: Math.max(1, Math.round(e.spd)),
        critRate: e.isMiniBoss ? 0.12 : 0.06,
        statusSkill: e.statusSkill,
        statusChance: e.statusChance,
        isMiniBoss: e.isMiniBoss,
        isRareEnemy: e.isRare,
        idleAnim: e.idleAnim,
        aiKind: e.aiKind ?? 'normal',
        fixedDamageTaken: e.fixedDamageTaken,
        enrageThreshold: e.enrageThreshold,
        chargeMoveName: e.chargeMoveName,
      };
    }
    areaNumForRarity = 7;
    pool = {
      relics: ['maxim_tomato', 'warp_star', 'invincible_candy', 'energy_drink', 'star_rod', 'galaxia', 'dedede_hammer', 'master_crown'],
      parts: ['dragoon_a', 'dragoon_b', 'dragoon_c', 'hydra_a', 'hydra_b', 'hydra_c'],
      abilities: [],
    };
  } else {
    const areaNum = state.currentArea as 1 | 2 | 3 | 4 | 5 | 6 | 7;
    const area = AREA_MAP[areaNum];
    areaNumForRarity = areaNum;
    const normalCandidates = area.enemyIds.filter((id) => id !== 'gordo');
    const chosenId = options?.forceEnemyId
      ? options.forceEnemyId
      : forceRareGordo
        ? 'gordo'
        : rng.pick(normalCandidates.length > 0 ? normalCandidates : area.enemyIds);
    const tpl = ENEMY_MAP[chosenId] ?? ENEMY_MAP[area.enemyIds[0]];
    registerEnemySeen(state, tpl.id);
    const isGordo = tpl.id === 'gordo';
    enemyId = tpl.id;
    enemyName = isGordo ? `レア！${tpl.name}` : tpl.name;
    enemySpriteKey = tpl.spriteKey;
    isRareEnemy = Boolean(tpl.isRare || isGordo);
    isMiniBoss = Boolean(tpl.isMiniBoss);
    idleAnim = tpl.idleAnim ?? 'breathe';
    exp = Math.round(area.baseExp * (isGordo ? 2.2 : 1) * stats.expMult);
    stars = Math.round(area.baseStars * (isGordo ? 2.5 : 1) * stats.starMult);
    shards = Math.round(area.baseShards * (isGordo ? 3 : 1) * (0.9 + stats.dropRate * 0.15));
    itemLevel = area.itemLevel;
    pool = area.dropPool;
    enemyInput = enemyTemplateToBattleInput(tpl, {
      hp: isGordo ? 5 + rng.rangeInt(0, 2) : area.baseHp * tpl.hpMult,
      atk: area.baseAtk * tpl.atkMult,
      def: area.baseDef * tpl.defMult,
      spd: Math.round((area.baseSpd + tpl.spd) * 0.5),
      displayName: enemyName,
    });
  }

  const battleResult = simulateBattle(state, enemyInput, rng, { recordEvents: true });
  const won = battleResult.won;
  state.stats.totalBattles += 1;

  if (!won) {
    const loseExp = Math.round(exp * 0.25);
    const loseStars = Math.round(stars * 0.2);
    state.stars += loseStars;
    const levelsGained = applyExpAndLevelUp(state, loseExp);
    state.seed = rng.getState();
    state.lastSavedAt = now;
    return {
      enemyId,
      enemyName,
      enemySpriteKey,
      isRareEnemy,
      isMiniBoss,
      idleAnim,
      won: false,
      exp: loseExp,
      stars: loseStars,
      shards: 0,
      rerollOrbsGained: 0,
      droppedItem: null,
      autoSold: false,
      relicFound: null,
      partFound: null,
      abilityFound: null,
      levelsGained,
      halberdUnlocked: false,
      battleResult,
    };
  }

  state.stats.totalKills += 1;
  state.stars += stars;
  state.upgradeShards += shards;
  const levelsGained = applyExpAndLevelUp(state, exp);

  let rerollOrbsGained = 0;
  if (isRareEnemy) {
    state.rerollOrbs += 1;
    rerollOrbsGained += 1;
  } else if (rng.chance(0.01 * stats.dropRate)) {
    state.rerollOrbs += 1;
    rerollOrbsGained += 1;
  }

  const drops = grantDropsFromPool(
    state,
    rng,
    itemLevel,
    stats.dropRate,
    pool,
    stats.extraDropSlots,
    isRareEnemy ? 1.0 : 0.55,
    now,
  );

  // Guaranteed high-rarity gear drop on rare Gordo defeat!
  if (isRareEnemy) {
    const minRarity: Rarity =
      areaNumForRarity >= 6 ? 'legendary' : areaNumForRarity >= 4 ? 'epic' : 'rare';
    state.itemSeq += 1;
    const rareItem = generateEquipment(rng, state.itemSeq, itemLevel + 2, stats.dropRate * 1.4, {
      minRarity,
      isBoss: true,
      now,
      originArea: state.currentArea,
    });
    drops.items.unshift(rareItem);
  }

  let droppedItem: EquipmentItem | null = null;
  let autoSold = false;
  if (drops.items.length > 0) {
    const first = drops.items[0];
    state.stats.totalDrops += drops.items.length;
    for (const item of drops.items) {
      if (
        (!isRareEnemy || item !== first) &&
        (shouldAutoSell(item, state.settings.autoSellBelow) || state.inventory.length >= 80)
      ) {
        const sv = getSellValue(item);
        state.stars += sv.stars;
        state.upgradeShards += sv.shards;
        state.stats.totalSold += 1;
        if (item === first) autoSold = true;
      } else if (state.inventory.length < 80) {
        state.inventory.push(item);
      } else {
        const sv = getSellValue(item);
        state.stars += sv.stars;
        state.upgradeShards += sv.shards;
        state.stats.totalSold += 1;
        if (item === first) autoSold = true;
      }
    }
    droppedItem = first;
  }

  const halberdUnlocked = checkAndUnlockHalberd(state);
  checkAchievements(state);
  state.seed = rng.getState();
  state.lastSavedAt = now;

  return {
    enemyId,
    enemyName,
    enemySpriteKey,
    isRareEnemy,
    isMiniBoss,
    idleAnim,
    won: true,
    exp,
    stars,
    shards,
    rerollOrbsGained,
    droppedItem,
    autoSold,
    relicFound: drops.relics[0] ?? null,
    partFound: drops.parts[0] ?? null,
    abilityFound: drops.abilities[0] ?? null,
    levelsGained,
    halberdUnlocked,
    battleResult,
  };
}
