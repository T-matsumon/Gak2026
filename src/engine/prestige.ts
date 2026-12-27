import { checkAchievements } from './compendium.ts';
import { PRESTIGE_UPGRADE_MAP, getPrestigeUpgradeCost } from './data/prestige.ts';
import type { GameState, PrestigeUpgradeId } from './types.ts';

export function calculatePrestigeGain(state: GameState): number {
  if (state.highestAreaCleared < 3 && state.level < 18) {
    return 0;
  }
  const areaScore = state.highestAreaCleared * state.highestAreaCleared * 0.72;
  const levelScore = Math.pow(Math.max(0, state.level - 8), 1.08) * 0.35;
  const bossBonus = Object.values(state.bossDefeats).reduce((sum, n) => sum + Math.min(n, 5), 0) * 0.3;
  const arenaBonus = state.arenaClearCount * 10 + state.trueArenaClearCount * 24;
  const infiniteBonus = state.highestInfiniteFloor * 0.9;
  const raw = areaScore + levelScore + bossBonus + arenaBonus + infiniteBonus;
  // Minimum 4 fragments once eligible, scaled nicely with progress
  return Math.max(4, Math.floor(raw));
}

export function canPrestige(state: GameState): boolean {
  return state.highestAreaCleared >= 3 || state.level >= 18;
}

export function performPrestige(state: GameState, now: number = Date.now()): {
  ok: boolean;
  gain: number;
  message: string;
} {
  if (!canPrestige(state)) {
    return {
      ok: false,
      gain: 0,
      message: 'エリア3クリアまたはLv18以上で転生できます。',
    };
  }
  const gain = calculatePrestigeGain(state);
  state.starFragments += gain;
  state.prestigeCount += 1;

  // Reset run progress only; keep equipment, relics, abilities, companions, compendium, achievements, Halberd!
  state.level = 1;
  state.exp = 0;
  state.currentArea = 1;
  state.infiniteFloor = 1;
  state.arena = null;
  // Give a friendly boost of starting stars after prestige so Day-1 feels brisk
  state.stars = Math.max(Math.floor(state.stars * 0.2), 200 * state.prestigeCount);
  state.lastSavedAt = now;
  state.lastExploreLog = [
    `転生第${state.prestigeCount}回！星の欠片 +${gain} を獲得しました！`,
    ...state.lastExploreLog.slice(0, 7),
  ];

  checkAchievements(state);
  return {
    ok: true,
    gain,
    message: `転生完了！星の欠片を ${gain} 個獲得しました。`,
  };
}

export function buyPrestigeUpgrade(
  state: GameState,
  id: PrestigeUpgradeId,
): { ok: boolean; message: string } {
  const def = PRESTIGE_UPGRADE_MAP[id];
  const current = state.prestigeUpgrades[id] ?? 0;
  if (current >= def.maxLevel) {
    return { ok: false, message: `${def.name}はすでに最大レベルです。` };
  }
  const cost = getPrestigeUpgradeCost(id, current);
  if (state.starFragments < cost) {
    return { ok: false, message: `星の欠片が足りません（必要: ${cost}）。` };
  }
  state.starFragments -= cost;
  state.prestigeUpgrades[id] = current + 1;
  return { ok: true, message: `${def.name} を Lv${current + 1} に強化しました！` };
}
