export type Rng = {
  next: () => number;
  rangeInt: (min: number, max: number) => number;
  rangeFloat: (min: number, max: number) => number;
  chance: (prob: number) => boolean;
  pick: <T>(arr: readonly T[]) => T;
  weightedPick: <T>(items: readonly { item: T; weight: number }[]) => T;
  shuffle: <T>(arr: readonly T[]) => T[];
  getState: () => number;
};

export function createRng(initialSeed = Date.now() >>> 0): Rng {
  let state = (initialSeed >>> 0) || 0x9e3779b9;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const rangeInt = (min: number, max: number): number => {
    if (max <= min) return min;
    return min + Math.floor(next() * (max - min + 1));
  };

  const rangeFloat = (min: number, max: number): number => {
    return min + next() * (max - min);
  };

  const chance = (prob: number): boolean => {
    if (prob <= 0) return false;
    if (prob >= 1) return true;
    return next() < prob;
  };

  const pick = <T>(arr: readonly T[]): T => {
    if (arr.length === 0) {
      throw new Error('Cannot pick from empty array');
    }
    return arr[Math.floor(next() * arr.length)];
  };

  const weightedPick = <T>(items: readonly { item: T; weight: number }[]): T => {
    const total = items.reduce((sum, entry) => sum + Math.max(0, entry.weight), 0);
    if (total <= 0) {
      return items[0].item;
    }
    let roll = next() * total;
    for (const entry of items) {
      const w = Math.max(0, entry.weight);
      if (roll < w) return entry.item;
      roll -= w;
    }
    return items[items.length - 1].item;
  };

  const shuffle = <T>(arr: readonly T[]): T[] => {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  };

  return {
    next,
    rangeInt,
    rangeFloat,
    chance,
    pick,
    weightedPick,
    shuffle,
    getState: () => state,
  };
}
