import { canEnterArena, createArenaRun, getCurrentArenaBossId, useArenaTomato } from './arena.ts';
import { bossDefToEnemyInput, simulateBattle } from './battle.ts';
import {
  checkAchievements,
  checkAndUnlockHalberd,
  registerAbilitySeen,
  registerBossDefeated,
  registerCompanionSeen,
  registerRelicSeen,
} from './compendium.ts';
import { BOSS_MAP, getInfiniteGuardianBoss } from './data/areas.ts';
import { COPY_ABILITY_MAP, MAX_ABILITY_LEVEL, getAbilityUpgradeCost } from './data/copyAbilities.ts';
import { MAX_ENHANCE, RARITY_META, getEnhanceCost, getRerollCost } from './data/items.ts';
import { RELIC_MAP } from './data/relics.ts';
import { generateEquipment, getSellValue, rarityRank, rerollItemAffixes, shouldAutoSell } from './loot.ts';
import { applyExpAndLevelUp } from './offline.ts';
import { createRng } from './rng.ts';
import { computeItemScore, computePlayerStats, getSmithDiscountMult } from './stats.ts';
import type {
  AreaId,
  ArenaMode,
  BattleResult,
  BossId,
  CompanionId,
  CopyAbilityId,
  EquipmentItem,
  GameState,
  Rarity,
  RelicId,
  SmartDismantleFilter,
  StoryId,
} from './types.ts';

export function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

export function equipItem(state: GameState, itemId: string): { ok: boolean; message: string } {
  const idx = state.inventory.findIndex((i) => i.id === itemId);
  if (idx === -1) return { ok: false, message: '装備が見つかりません。' };
  const item = state.inventory[idx];
  const prev = state.equipped[item.slot];
  state.equipped[item.slot] = item;
  state.inventory.splice(idx, 1);
  if (prev) {
    state.inventory.push(prev);
  }
  return { ok: true, message: `「${item.name}」を装備しました。` };
}

function findItemById(state: GameState, itemId: string): EquipmentItem | null {
  if (state.equipped.weapon?.id === itemId) return state.equipped.weapon;
  if (state.equipped.armor?.id === itemId) return state.equipped.armor;
  if (state.equipped.accessory?.id === itemId) return state.equipped.accessory;
  return state.inventory.find((i) => i.id === itemId) ?? null;
}

export function toggleItemLock(state: GameState, itemId: string): boolean {
  const item = findItemById(state, itemId);
  if (!item) return false;
  item.locked = !item.locked;
  return item.locked;
}

export function sellItem(state: GameState, itemId: string): { ok: boolean; stars: number; shards: number; message: string } {
  const idx = state.inventory.findIndex((i) => i.id === itemId);
  if (idx === -1) return { ok: false, stars: 0, shards: 0, message: 'インベントリの装備のみ分解できます。' };
  const item = state.inventory[idx];
  if (item.locked) return { ok: false, stars: 0, shards: 0, message: 'ロック中の装備は分解できません。' };
  const sv = getSellValue(item);
  state.inventory.splice(idx, 1);
  state.stars += sv.stars;
  state.upgradeShards += sv.shards;
  state.stats.totalSold += 1;
  return { ok: true, ...sv, message: `分解完了：★+${sv.stars} / かけら+${sv.shards}` };
}

export function bulkSellInventory(state: GameState): { count: number; stars: number; shards: number } {
  const threshold = state.settings.autoSellBelow;
  if (threshold === 'none') return { count: 0, stars: 0, shards: 0 };
  let count = 0;
  let stars = 0;
  let shards = 0;
  const keep: EquipmentItem[] = [];
  for (const item of state.inventory) {
    if (shouldAutoSell(item, threshold)) {
      const sv = getSellValue(item);
      stars += sv.stars;
      shards += sv.shards;
      count += 1;
    } else {
      keep.push(item);
    }
  }
  state.inventory = keep;
  state.stars += stars;
  state.upgradeShards += shards;
  state.stats.totalSold += count;
  return { count, stars, shards };
}

export function enhanceItem(
  state: GameState,
  itemId: string,
  steps = 1,
): { ok: boolean; gained: number; message: string } {
  const item = findItemById(state, itemId);
  if (!item) return { ok: false, gained: 0, message: '装備が見つかりません。' };
  const discount = getSmithDiscountMult(state);
  let gained = 0;
  for (let i = 0; i < steps; i++) {
    if (item.enhance >= MAX_ENHANCE) break;
    const cost = getEnhanceCost(item.enhance, item.rarity, discount);
    if (state.stars < cost.stars || state.upgradeShards < cost.shards) break;
    state.stars -= cost.stars;
    state.upgradeShards -= cost.shards;
    item.enhance += 1;
    gained += 1;
    state.stats.totalEnhances += 1;
  }
  if (gained === 0) {
    if (item.enhance >= MAX_ENHANCE) {
      return { ok: false, gained: 0, message: `最大強化値 (+${MAX_ENHANCE}) に達しています。` };
    }
    return { ok: false, gained: 0, message: 'スターまたは強化のかけらが足りません。' };
  }
  item.score = computeItemScore(item);
  state.stats.maxEnhanceReached = Math.max(state.stats.maxEnhanceReached, item.enhance);
  checkAchievements(state);
  return { ok: true, gained, message: `「${item.name}」を +${item.enhance} に強化しました！` };
}

export function rerollItem(
  state: GameState,
  itemId: string,
  lockedAffixId?: string,
): { ok: boolean; message: string } {
  const item = findItemById(state, itemId);
  if (!item) return { ok: false, message: '装備が見つかりません。' };
  const stats = computePlayerStats(state);
  const discount = getSmithDiscountMult(state);
  const lockOne = Boolean(lockedAffixId);
  const cost = getRerollCost(item.rarity, item.level, stats.rerollCostMult, discount, lockOne);
  if (state.stars < cost.stars || state.upgradeShards < cost.shards || state.rerollOrbs < cost.orbs) {
    return { ok: false, message: '再抽選に必要なコスト（スター/かけら/オーブ）が足りません。' };
  }
  state.stars -= cost.stars;
  state.upgradeShards -= cost.shards;
  state.rerollOrbs -= cost.orbs;
  state.itemSeq += 1;
  state.stats.totalRerolls += 1;
  const rng = createRng((state.seed ^ state.stats.totalRerolls ^ item.level) >>> 0);
  const updated = rerollItemAffixes(rng, item, lockedAffixId, state.itemSeq);
  state.seed = rng.getState();

  if (state.equipped.weapon?.id === itemId) state.equipped.weapon = updated;
  else if (state.equipped.armor?.id === itemId) state.equipped.armor = updated;
  else if (state.equipped.accessory?.id === itemId) state.equipped.accessory = updated;
  else {
    const idx = state.inventory.findIndex((i) => i.id === itemId);
    if (idx !== -1) state.inventory[idx] = updated;
  }
  return { ok: true, message: `「${updated.name}」のオプションを再抽選しました！` };
}

export function equipCopyAbility(state: GameState, id: CopyAbilityId): { ok: boolean; message: string } {
  if (!state.abilities[id]?.unlocked) {
    return { ok: false, message: 'まだ解放されていないコピー能力です。' };
  }
  state.equippedAbility = id;
  return { ok: true, message: `「${COPY_ABILITY_MAP[id].name}」をセットしました！` };
}

export function upgradeCopyAbility(state: GameState, id: CopyAbilityId): { ok: boolean; message: string } {
  const ab = state.abilities[id];
  const def = COPY_ABILITY_MAP[id];
  if (!ab?.unlocked) return { ok: false, message: '未解放の能力です。' };
  if (ab.level >= MAX_ABILITY_LEVEL) return { ok: false, message: 'すでに最大Lv20です！' };
  const cost = getAbilityUpgradeCost(ab.level, def.isSupreme);
  if (state.stars < cost.stars || state.upgradeShards < cost.shards) {
    return { ok: false, message: 'スターまたは強化のかけらが足りません。' };
  }
  state.stars -= cost.stars;
  state.upgradeShards -= cost.shards;
  ab.level += 1;
  checkAchievements(state);
  const awakenedMsg = id === 'sleep' && ab.level === MAX_ABILITY_LEVEL ? ' 【ディープスリープ覚醒！】' : '';
  return { ok: true, message: `${def.name} が Lv${ab.level} に成長！${awakenedMsg}` };
}

export function toggleCompanion(state: GameState, id: CompanionId): { ok: boolean; message: string } {
  if (!state.companions[id]) {
    return { ok: false, message: 'まだ解放されていないお供です。' };
  }
  const idx = state.equippedCompanions.indexOf(id);
  if (idx !== -1) {
    state.equippedCompanions.splice(idx, 1);
    return { ok: true, message: 'お供を外しました。' };
  }
  if (state.equippedCompanions.length >= 2) {
    state.equippedCompanions.shift();
  }
  state.equippedCompanions.push(id);
  return { ok: true, message: 'お供を編成しました！（最大2体）' };
}

export function equipRelicSlot(
  state: GameState,
  slotIndex: 0 | 1,
  relicId: RelicId | null,
): { ok: boolean; message: string } {
  if (relicId && !state.relicsOwned.includes(relicId)) {
    return { ok: false, message: '所持していない遺物です。' };
  }
  if (relicId) {
    // Prevent duplicate relic in both slots
    const other: 0 | 1 = slotIndex === 0 ? 1 : 0;
    if (state.equipped.relics[other] === relicId) {
      state.equipped.relics[other] = null;
    }
  }
  state.equipped.relics[slotIndex] = relicId;
  return {
    ok: true,
    message: relicId ? `「${RELIC_MAP[relicId].name}」を遺物枠${slotIndex + 1}に装備しました。` : '遺物を外しました。',
  };
}

export function canCraftRelic(state: GameState, relicId: 'dragoon' | 'hydra'): boolean {
  if (state.relicsOwned.includes(relicId)) return false;
  const parts = RELIC_MAP[relicId].parts ?? [];
  return parts.every((pid) => (state.relicParts[pid] ?? 0) >= 1);
}

export function craftLegendRelic(
  state: GameState,
  relicId: 'dragoon' | 'hydra',
): { ok: boolean; message: string } {
  if (state.relicsOwned.includes(relicId)) {
    return { ok: false, message: `${RELIC_MAP[relicId].name}はすでに完成しています！` };
  }
  if (!canCraftRelic(state, relicId)) {
    return { ok: false, message: 'パーツA/B/Cが揃っていません。' };
  }
  const parts = RELIC_MAP[relicId].parts ?? [];
  for (const pid of parts) {
    state.relicParts[pid] = Math.max(0, (state.relicParts[pid] ?? 0) - 1);
  }
  state.relicsOwned.push(relicId);
  registerRelicSeen(state, relicId);
  checkAndUnlockHalberd(state);
  checkAchievements(state);
  return {
    ok: true,
    message: `伝説のマシン「${RELIC_MAP[relicId].name}」を合成・完成させました！`,
  };
}

export function setCurrentArea(state: GameState, areaId: AreaId): { ok: boolean; message: string } {
  if (areaId === 'infinite') {
    if (state.highestAreaCleared < 7) {
      return { ok: false, message: '本編（エリア7マホロア）クリアで解放されます。' };
    }
    state.currentArea = 'infinite';
    return { ok: true, message: `無限ダンジョン B${state.infiniteFloor}F に突入！` };
  }
  if (areaId > state.highestAreaCleared + 1) {
    return { ok: false, message: `エリア${areaId - 1}のボスを倒すと解放されます。` };
  }
  state.currentArea = areaId;
  return { ok: true, message: `探索先をエリア${areaId}に変更しました。` };
}

function grantBossVictoryRewards(
  state: GameState,
  bossId: BossId,
  rng: ReturnType<typeof createRng>,
  now: number,
  options?: { isInfiniteFloor?: number },
): NonNullable<BattleResult['rewards']> {
  const infFloor = bossId === 'infinite_guardian' ? options?.isInfiniteFloor : undefined;
  const boss = infFloor !== undefined ? getInfiniteGuardianBoss(infFloor) : BOSS_MAP[bossId];
  const stats = computePlayerStats(state);

  const exp = Math.round(boss.expReward * stats.expMult);
  const stars = Math.round(boss.starReward * stats.starMult);
  const shards = Math.round(boss.shardReward * (0.9 + stats.dropRate * 0.15));
  const rerollOrbs = boss.gimmick.isTrueBoss ? 3 : 1;

  state.stars += stars;
  state.upgradeShards += shards;
  state.rerollOrbs += rerollOrbs;
  const leveledUp = applyExpAndLevelUp(state, exp);

  state.bossDefeats[bossId] = (state.bossDefeats[bossId] ?? 0) + 1;
  registerBossDefeated(state, bossId);

  const companions: CompanionId[] = [];
  const abilities: CopyAbilityId[] = [];
  const relics: RelicId[] = [];
  const parts: NonNullable<BattleResult['rewards']>['parts'] = [];
  const items: EquipmentItem[] = [];

  if (typeof boss.areaId === 'number') {
    if (boss.areaId > state.highestAreaCleared) {
      state.highestAreaCleared = boss.areaId;
    }
    // Companion unlocks tied to story bosses
    if (boss.id === 'whispy_woods' && !state.companions.kirby) {
      state.companions.kirby = true;
      registerCompanionSeen(state, 'kirby');
      companions.push('kirby');
    }
    if (boss.id === 'king_dedede') {
      if (!state.companions.king_dedede) {
        state.companions.king_dedede = true;
        registerCompanionSeen(state, 'king_dedede');
        companions.push('king_dedede');
      }
      if (!state.companions.animal_friends) {
        state.companions.animal_friends = true;
        registerCompanionSeen(state, 'animal_friends');
        companions.push('animal_friends');
      }
    }
    if (boss.id === 'meta_knight' && !state.companions.meta_knight) {
      state.companions.meta_knight = true;
      registerCompanionSeen(state, 'meta_knight');
      companions.push('meta_knight');
    }
    if (boss.id === 'magolor') {
      if (!state.companions.magolor) {
        state.companions.magolor = true;
        registerCompanionSeen(state, 'magolor');
        companions.push('magolor');
      }
      if (!state.abilities.ultra_sword?.unlocked) {
        state.abilities.ultra_sword = { unlocked: true, level: 1 };
        registerAbilitySeen(state, 'ultra_sword');
        abilities.push('ultra_sword');
      }
    }
  }

  // Boss equipment drops (guaranteed Rare+ or Epic+ for late bosses)
  const itemLevel = infFloor !== undefined
    ? 46 + Math.floor(infFloor * 1.2)
    : typeof boss.areaId === 'number'
      ? Math.max(2, boss.areaId * 6)
      : 48;
  const minRarity = boss.gimmick.isTrueBoss ? 'epic' : boss.order >= 5 ? 'rare' : 'uncommon';
  const dropCount = 1 + stats.extraDropSlots;
  for (let i = 0; i < dropCount; i++) {
    state.itemSeq += 1;
    const item = generateEquipment(rng, state.itemSeq, itemLevel, stats.dropRate * 1.25, {
      isBoss: true,
      minRarity,
      now,
      originArea: typeof boss.areaId === 'number' ? boss.areaId : 'infinite',
    });
    state.stats.totalDrops += 1;
    if (state.inventory.length < 80) {
      state.inventory.push(item);
    } else {
      const sv = getSellValue(item);
      state.stars += sv.stars;
      state.upgradeShards += sv.shards;
    }
    items.push(item);
  }

  // Relic drop
  const missingRelics = boss.uniqueRelicDrops.filter((rid) => !state.relicsOwned.includes(rid));
  if (missingRelics.length > 0 && rng.chance(boss.gimmick.isTrueBoss ? 0.55 : 0.42)) {
    const rid = rng.pick(missingRelics);
    state.relicsOwned.push(rid);
    registerRelicSeen(state, rid);
    relics.push(rid);
  }

  // Part drop
  if (boss.partDrops.length > 0 && rng.chance(boss.gimmick.isTrueBoss ? 0.65 : 0.45)) {
    const missingParts = boss.partDrops.filter((pid) => (state.relicParts[pid] ?? 0) === 0);
    const pid = missingParts.length > 0 ? rng.pick(missingParts) : rng.pick(boss.partDrops);
    state.relicParts[pid] = (state.relicParts[pid] ?? 0) + 1;
    if (!state.compendium.parts.includes(pid)) {
      state.compendium.parts.push(pid);
    }
    parts.push(pid);
  }

  const halberdUnlocked = checkAndUnlockHalberd(state);
  checkAchievements(state);

  return {
    exp,
    stars,
    shards,
    rerollOrbs,
    items,
    relics,
    parts,
    abilities,
    companions,
    halberdUnlocked,
    leveledUp,
  };
}

export function challengeAreaBoss(
  state: GameState,
  bossId: BossId,
  now: number = Date.now(),
): BattleResult {
  const rng = createRng((state.seed ^ (now >>> 0) ^ (state.stats.totalBattles + 97)) >>> 0);
  const boss =
    bossId === 'infinite_guardian'
      ? getInfiniteGuardianBoss(state.infiniteFloor)
      : BOSS_MAP[bossId];

  const result = simulateBattle(state, bossDefToEnemyInput(boss), rng);
  state.stats.totalBattles += 1;

  if (result.won) {
    state.stats.totalKills += 1;
    const isInf = bossId === 'infinite_guardian';
    if (isInf) {
      if (state.infiniteFloor > state.highestInfiniteFloor) {
        state.highestInfiniteFloor = state.infiniteFloor;
      }
      state.infiniteFloor += 1;
    }
    result.rewards = grantBossVictoryRewards(
      state,
      bossId,
      rng,
      now,
      isInf ? { isInfiniteFloor: state.infiniteFloor - 1 } : undefined,
    );
    const itemTag = result.rewards.items[0] ? ` / [${RARITY_META[result.rewards.items[0].rarity].shortLabel}]${result.rewards.items[0].name}` : '';
    state.lastExploreLog = [
      `ボス撃破！${boss.name}（EXP+${result.rewards.exp}${itemTag}）`,
      ...state.lastExploreLog.slice(0, 7),
    ];
  } else {
    state.lastExploreLog = [
      `${boss.name} に敗北… ヒントを確認して再挑戦！`,
      ...state.lastExploreLog.slice(0, 7),
    ];
  }

  state.seed = rng.getState();
  state.lastSavedAt = now;
  return result;
}

export function startArena(
  state: GameState,
  mode: ArenaMode,
  now: number = Date.now(),
): { ok: boolean; message: string } {
  if (!canEnterArena(state, mode)) {
    return {
      ok: false,
      message:
        mode === 'arena'
          ? '本編（エリア7マホロア）クリアで「格闘王への道」が解放されます。'
          : '「格闘王への道」クリアで「真・格闘王への道」が解放されます。',
    };
  }
  state.arena = createArenaRun(state, mode, now);
  return {
    ok: true,
    message:
      mode === 'arena'
        ? '「格闘王への道」開幕！全7ボス連戦に挑戦！'
        : '「真・格闘王への道」開幕！裏ボス4連戦に挑戦！',
  };
}

export function fightCurrentArenaBoss(
  state: GameState,
  now: number = Date.now(),
): { result: BattleResult; clearedAll: boolean; failed: boolean } | null {
  const arena = state.arena;
  const bossId = getCurrentArenaBossId(arena);
  if (!arena || !arena.active || !bossId) return null;

  const rng = createRng((state.seed ^ (now >>> 0) ^ (arena.currentIndex + 33)) >>> 0);
  const boss = BOSS_MAP[bossId];
  const result = simulateBattle(state, bossDefToEnemyInput(boss), rng, {
    startingPlayerHp: arena.currentHp,
  });

  state.stats.totalBattles += 1;

  if (!result.won) {
    arena.active = false;
    state.arena = null;
    state.seed = rng.getState();
    state.lastSavedAt = now;
    return { result, clearedAll: false, failed: true };
  }

  state.stats.totalKills += 1;
  arena.currentHp = Math.max(1, result.remainingPlayerHp);
  arena.wins += 1;
  result.rewards = grantBossVictoryRewards(state, bossId, rng, now);

  if (arena.currentIndex + 1 >= arena.bossOrder.length) {
    // Arena completely cleared!
    if (arena.mode === 'arena') {
      state.arenaClearCount += 1;
      state.stars += 12000;
      state.upgradeShards += 350;
      state.rerollOrbs += 5;
    } else {
      state.trueArenaClearCount += 1;
      state.stars += 60000;
      state.upgradeShards += 1200;
      state.rerollOrbs += 12;
      // Grant a guaranteed high-tier Mythic reward on True Arena clear
      const stats = computePlayerStats(state);
      state.itemSeq += 1;
      const mythic = generateEquipment(rng, state.itemSeq, 52, stats.dropRate, {
        forcedRarity: 'mythic',
        isBoss: true,
        now,
        originArea: 'infinite',
      });
      if (state.inventory.length < 80) state.inventory.push(mythic);
      result.rewards.items.push(mythic);
    }
    const halberdJustUnlocked = checkAndUnlockHalberd(state);
    result.rewards.halberdUnlocked = result.rewards.halberdUnlocked || halberdJustUnlocked;
    checkAchievements(state);
    state.arena = null;
    state.seed = rng.getState();
    state.lastSavedAt = now;
    return { result, clearedAll: true, failed: false };
  }

  // Enter Rest Room before next boss
  arena.currentIndex += 1;
  arena.inRest = true;
  state.seed = rng.getState();
  state.lastSavedAt = now;
  return { result, clearedAll: false, failed: false };
}

export function restEatTomato(state: GameState, slotIndex: number) {
  if (!state.arena || !state.arena.inRest) {
    return { ok: false, healed: 0, newSlot: 'empty' as const, message: '休憩所ではありません。' };
  }
  return useArenaTomato(state.arena, slotIndex);
}

export function proceedArenaNextBoss(state: GameState): void {
  if (state.arena) {
    state.arena.inRest = false;
  }
}

export function abandonArena(state: GameState): void {
  state.arena = null;
}

export function areaIdToOrder(areaId: AreaId): number {
  return areaId === 'infinite' ? 8 : areaId;
}

export function inferItemAreaOrder(item: EquipmentItem): number {
  if (item.originArea !== undefined) {
    return areaIdToOrder(item.originArea);
  }
  if (item.level <= 3) return 1;
  if (item.level <= 7) return 2;
  if (item.level <= 13) return 3;
  if (item.level <= 20) return 4;
  if (item.level <= 28) return 5;
  if (item.level <= 37) return 6;
  if (item.level <= 44) return 7;
  return 8;
}

export function previewSmartDismantle(
  state: GameState,
  filter: SmartDismantleFilter,
): {
  targets: EquipmentItem[];
  count: number;
  stars: number;
  shards: number;
  byRarity: Partial<Record<Rarity, number>>;
} {
  const equippedIds = new Set<string>(
    [state.equipped.weapon?.id, state.equipped.armor?.id, state.equipped.accessory?.id].filter(
      (id): id is string => Boolean(id),
    ),
  );

  // Max score per slot among inventory items (used as fallback when slot has no equipped item)
  const maxScoreBySlot: Record<EquipmentItem['slot'], number> = {
    weapon: 0,
    armor: 0,
    accessory: 0,
  };
  for (const item of state.inventory) {
    if (item.score > maxScoreBySlot[item.slot]) {
      maxScoreBySlot[item.slot] = item.score;
    }
  }

  const targetAreaOrder =
    filter.olderThanArea === 'none' ? null : areaIdToOrder(filter.olderThanArea);
  const maxRank = filter.maxRarity === 'none' ? -1 : rarityRank(filter.maxRarity);

  const targets: EquipmentItem[] = [];
  const byRarity: Partial<Record<Rarity, number>> = {};
  let stars = 0;
  let shards = 0;

  for (const item of state.inventory) {
    // Always protect locked and equipped items
    if (item.locked || equippedIds.has(item.id)) continue;

    const equippedForSlot = state.equipped[item.slot];
    const matchLowerScore =
      filter.lowerScoreThanEquipped &&
      equippedForSlot !== null &&
      item.score < equippedForSlot.score;
    const matchRarity = maxRank >= 0 && rarityRank(item.rarity) <= maxRank;
    const matchOlderArea =
      targetAreaOrder !== null &&
      inferItemAreaOrder(item) < targetAreaOrder &&
      (equippedForSlot !== null
        ? item.score < equippedForSlot.score
        : item.score < maxScoreBySlot[item.slot]);

    if (matchLowerScore || matchRarity || matchOlderArea) {
      targets.push(item);
      const sv = getSellValue(item);
      stars += sv.stars;
      shards += sv.shards;
      byRarity[item.rarity] = (byRarity[item.rarity] ?? 0) + 1;
    }
  }

  return { targets, count: targets.length, stars, shards, byRarity };
}

export function executeSmartDismantle(
  state: GameState,
  filter: SmartDismantleFilter,
): { count: number; stars: number; shards: number } {
  const preview = previewSmartDismantle(state, filter);
  if (preview.count === 0) {
    return { count: 0, stars: 0, shards: 0 };
  }
  const removeIds = new Set(preview.targets.map((i) => i.id));
  state.inventory = state.inventory.filter((i) => !removeIds.has(i.id));
  state.stars += preview.stars;
  state.upgradeShards += preview.shards;
  state.stats.totalSold += preview.count;
  return { count: preview.count, stars: preview.stars, shards: preview.shards };
}

export function markStorySeen(state: GameState, storyId: StoryId): void {
  if (!state.seenStories.includes(storyId)) {
    state.seenStories.push(storyId);
  }
}
