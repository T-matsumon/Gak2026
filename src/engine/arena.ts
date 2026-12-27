import { NORMAL_BOSS_ORDER, TRUE_BOSS_ORDER } from './data/areas.ts';
import { computePlayerStats } from './stats.ts';
import type { ArenaMode, ArenaState, BossId, GameState, TomatoSlot } from './types.ts';

export function canEnterArena(state: GameState, mode: ArenaMode): boolean {
  if (mode === 'arena') {
    return state.highestAreaCleared >= 7;
  }
  return state.arenaClearCount >= 1;
}

export function createArenaRun(
  state: GameState,
  mode: ArenaMode,
  now: number = Date.now(),
): ArenaState | null {
  if (!canEnterArena(state, mode)) {
    return null;
  }
  const stats = computePlayerStats(state);
  const bossOrder: BossId[] =
    mode === 'arena' ? [...NORMAL_BOSS_ORDER] : [...TRUE_BOSS_ORDER];
  // Road to Arena has 5 Maxim Tomatoes; True Arena has 3 Maxim Tomatoes (each degrades to Normal Tomato after use!)
  const tomatoCount = mode === 'arena' ? 5 : 3;
  const tomatoes: TomatoSlot[] = Array.from({ length: tomatoCount }, () => 'maxim');
  return {
    mode,
    active: true,
    bossOrder,
    currentIndex: 0,
    currentHp: stats.maxHp,
    maxHp: stats.maxHp,
    tomatoes,
    inRest: false,
    wins: 0,
    startedAt: now,
  };
}

/**
 * Uses a tomato slot during Arena rest room.
 * Maxim Tomato restores 100% HP and transforms into a Normal Tomato (small 30% heal).
 * Normal Tomato restores 30% HP and becomes empty.
 */
export function useArenaTomato(
  arena: ArenaState,
  slotIndex: number,
): { ok: boolean; healed: number; newSlot: TomatoSlot; message: string } {
  const slot = arena.tomatoes[slotIndex];
  if (!slot || slot === 'empty') {
    return { ok: false, healed: 0, newSlot: 'empty', message: 'そのトマトはすでに食べられています。' };
  }
  if (arena.currentHp >= arena.maxHp) {
    return { ok: false, healed: 0, newSlot: slot, message: 'HPはすでに満タンです！' };
  }

  if (slot === 'maxim') {
    const healed = arena.maxHp - arena.currentHp;
    arena.currentHp = arena.maxHp;
    arena.tomatoes[slotIndex] = 'normal';
    return {
      ok: true,
      healed,
      newSlot: 'normal',
      message: `マキシムトマトで全回復（+${healed}）！普通のトマトに変化しました。`,
    };
  }

  const healAmt = Math.max(1, Math.round(arena.maxHp * 0.3));
  const before = arena.currentHp;
  arena.currentHp = Math.min(arena.maxHp, arena.currentHp + healAmt);
  const healed = arena.currentHp - before;
  arena.tomatoes[slotIndex] = 'empty';
  return {
    ok: true,
    healed,
    newSlot: 'empty',
    message: `普通のトマトで小回復（+${healed}）しました。`,
  };
}

export function getCurrentArenaBossId(arena: ArenaState | null): BossId | null {
  if (!arena || !arena.active) return null;
  return arena.bossOrder[arena.currentIndex] ?? null;
}
