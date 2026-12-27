import { ACHIEVEMENTS } from './data/achievements.ts';
import { BOSSES, ENEMIES, NORMAL_BOSS_ORDER, TRUE_BOSS_ORDER } from './data/areas.ts';
import { COMPANIONS } from './data/companions.ts';
import { COPY_ABILITIES, isAbilityAwakened } from './data/copyAbilities.ts';
import { RELICS } from './data/relics.ts';
import { rarityRank } from './loot.ts';
import type {
  AchievementId,
  BossId,
  CompendiumProgress,
  CompanionId,
  CopyAbilityId,
  EquipmentItem,
  GameState,
  RelicId,
} from './types.ts';

function addUnique<T>(arr: T[], value: T): boolean {
  if (arr.includes(value)) return false;
  arr.push(value);
  return true;
}

export function registerEnemySeen(state: GameState, enemyId: string): boolean {
  return addUnique(state.compendium.enemies, enemyId);
}

export function registerBossDefeated(state: GameState, bossId: BossId): boolean {
  return addUnique(state.compendium.bosses, bossId);
}

export function registerAbilitySeen(state: GameState, id: CopyAbilityId): boolean {
  return addUnique(state.compendium.abilities, id);
}

export function registerCompanionSeen(state: GameState, id: CompanionId): boolean {
  return addUnique(state.compendium.companions, id);
}

export function registerRelicSeen(state: GameState, id: RelicId): boolean {
  return addUnique(state.compendium.relics, id);
}

const TRACKED_BOSSES: BossId[] = [...NORMAL_BOSS_ORDER, ...TRUE_BOSS_ORDER];

export function getCompendiumProgress(state: GameState): CompendiumProgress {
  const enemyTotal = ENEMIES.length;
  const bossTotal = TRACKED_BOSSES.length;
  const abilityTotal = COPY_ABILITIES.length;
  const companionTotal = COMPANIONS.length;
  const relicTotal = RELICS.length;

  const enemyOwned = state.compendium.enemies.filter((id) => ENEMIES.some((e) => e.id === id)).length;
  const bossOwned = state.compendium.bosses.filter((id) => TRACKED_BOSSES.includes(id)).length;
  const abilityOwned = state.compendium.abilities.filter((id) => COPY_ABILITIES.some((a) => a.id === id)).length;
  const companionOwned = state.compendium.companions.filter((id) => COMPANIONS.some((c) => c.id === id)).length;
  const relicOwned = state.compendium.relics.filter((id) => RELICS.some((r) => r.id === id)).length;

  const total = enemyTotal + bossTotal + abilityTotal + companionTotal + relicTotal;
  const owned = enemyOwned + bossOwned + abilityOwned + companionOwned + relicOwned;
  const ratio = total > 0 ? owned / total : 0;

  return {
    owned,
    total,
    ratio,
    percent: Math.round(ratio * 1000) / 10,
    categories: {
      enemies: { owned: enemyOwned, total: enemyTotal },
      bosses: { owned: bossOwned, total: bossTotal },
      abilities: { owned: abilityOwned, total: abilityTotal },
      companions: { owned: companionOwned, total: companionTotal },
      relics: { owned: relicOwned, total: relicTotal },
    },
  };
}

export function checkAndUnlockHalberd(state: GameState): boolean {
  if (state.halberdUnlocked) return false;
  const progress = getCompendiumProgress(state);
  if (progress.ratio >= 0.8 || state.arenaClearCount > 0) {
    state.halberdUnlocked = true;
    return true;
  }
  return false;
}

export function checkAchievements(state: GameState): AchievementId[] {
  const unlocked: AchievementId[] = [];
  const grant = (id: AchievementId, condition: boolean): void => {
    if (condition && !state.achievements.includes(id)) {
      state.achievements.push(id);
      unlocked.push(id);
    }
  };

  const progress = getCompendiumProgress(state);
  const allItems = [
    state.equipped.weapon,
    state.equipped.armor,
    state.equipped.accessory,
    ...state.inventory,
  ].filter((x): x is EquipmentItem => x !== null);

  const highestRarity = allItems.reduce(
    (max, item) => Math.max(max, rarityRank(item.rarity)),
    -1,
  );
  const maxEnh = Math.max(
    state.stats.maxEnhanceReached,
    ...allItems.map((i) => i.enhance),
    0,
  );
  state.stats.maxEnhanceReached = maxEnh;

  const companionCount = COMPANIONS.filter((c) => state.companions[c.id]).length;

  grant('first_boss', (state.bossDefeats.whispy_woods ?? 0) > 0);
  grant('clear_area_3', state.highestAreaCleared >= 3);
  grant('clear_area_5', state.highestAreaCleared >= 5);
  grant('clear_main', state.highestAreaCleared >= 7);
  grant('first_prestige', state.prestigeCount >= 1);
  grant('prestige_3', state.prestigeCount >= 3);
  grant('prestige_6', state.prestigeCount >= 6);
  grant('arena_clear', state.arenaClearCount >= 1);
  grant('true_arena_clear', state.trueArenaClearCount >= 1);
  grant('halberd_unlock', state.halberdUnlocked);
  grant('sleep_awakened', isAbilityAwakened('sleep', state.abilities.sleep?.level ?? 1));
  grant('ultra_sword_unlocked', Boolean(state.abilities.ultra_sword?.unlocked));
  grant('craft_dragoon', state.relicsOwned.includes('dragoon'));
  grant('craft_hydra', state.relicsOwned.includes('hydra'));
  grant('first_epic', highestRarity >= rarityRank('epic'));
  grant('first_legendary', highestRarity >= rarityRank('legendary'));
  grant('first_mythic', highestRarity >= rarityRank('mythic'));
  grant('enhance_10', maxEnh >= 10);
  grant('all_companions', companionCount >= COMPANIONS.length);
  grant('relic_collector', state.relicsOwned.length >= 6);
  grant('infinite_10', state.highestInfiniteFloor >= 10);
  grant('infinite_30', state.highestInfiniteFloor >= 30);
  grant('infinite_50', state.highestInfiniteFloor >= 50);
  grant('compendium_100', progress.owned >= progress.total && progress.total > 0);

  return unlocked;
}

export function getBossTotalCount(): number {
  return BOSSES.length;
}

export function getAchievementTotalCount(): number {
  return ACHIEVEMENTS.length;
}
