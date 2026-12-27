import { COPY_ABILITIES } from './data/copyAbilities.ts';
import { createInitialPrestigeUpgrades } from './data/prestige.ts';
import { getInferredSeenStories } from './data/stories.ts';
import type { CopyAbilityId, CopyAbilityState, GameState } from './types.ts';

export const SAVE_VERSION = 1;
export const SAVE_STORAGE_KEY = 'hoshi_no_hakusura_save_v1';
export const SAVE_BACKUP_KEY = 'hoshi_no_hakusura_backup_v1';
const EXPORT_PREFIX = 'HS1:';

export function createInitialAbilities(): Record<CopyAbilityId, CopyAbilityState> {
  const map = {} as Record<CopyAbilityId, CopyAbilityState>;
  for (const ab of COPY_ABILITIES) {
    map[ab.id] = {
      unlocked: ab.id === 'sword',
      level: 1,
    };
  }
  return map;
}

export function createInitialState(seed = 20261227, now: number = Date.now()): GameState {
  return {
    version: SAVE_VERSION,
    seed: seed >>> 0,
    createdAt: now,
    lastSavedAt: now,
    totalPlayMs: 0,
    level: 1,
    exp: 0,
    stars: 120,
    upgradeShards: 15,
    rerollOrbs: 2,
    starFragments: 0,
    prestigeCount: 0,
    prestigeUpgrades: createInitialPrestigeUpgrades(),
    currentArea: 1,
    highestAreaCleared: 0,
    infiniteFloor: 1,
    highestInfiniteFloor: 0,
    bossDefeats: {},
    arenaClearCount: 0,
    trueArenaClearCount: 0,
    equipped: {
      weapon: null,
      armor: null,
      accessory: null,
      relics: [null, null],
    },
    inventory: [],
    abilities: createInitialAbilities(),
    equippedAbility: 'sword',
    companions: {
      bandana_waddle_dee: true,
      kirby: false,
      king_dedede: false,
      meta_knight: false,
      animal_friends: false,
      magolor: false,
    },
    equippedCompanions: ['bandana_waddle_dee'],
    relicsOwned: [],
    relicParts: {
      dragoon_a: 0,
      dragoon_b: 0,
      dragoon_c: 0,
      hydra_a: 0,
      hydra_b: 0,
      hydra_c: 0,
    },
    halberdUnlocked: false,
    arena: null,
    compendium: {
      enemies: [],
      bosses: [],
      abilities: ['sword'],
      companions: ['bandana_waddle_dee'],
      relics: [],
      parts: [],
    },
    achievements: [],
    settings: {
      autoSellBelow: 'common',
      soundEnabled: true,
      bgmEnabled: true,
      bgmVolume: 0.35,
      seVolume: 0.55,
      battleSpeed: 2,
      autoSkipSeenStories: false,
    },
    stats: {
      totalBattles: 0,
      totalKills: 0,
      totalDrops: 0,
      totalSold: 0,
      totalEnhances: 0,
      totalRerolls: 0,
      maxEnhanceReached: 0,
    },
    itemSeq: 1,
    lastExploreLog: ['プププランドでの冒険が始まった！'],
    seenStories: [],
  };
}

function fnv1aHex(str: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function exportSaveString(state: GameState): string {
  const payload = JSON.stringify(state);
  const encoded = utf8ToBase64(payload);
  const checksum = fnv1aHex(encoded);
  return `${EXPORT_PREFIX}${checksum}:${encoded}`;
}

function sanitizeLoadedState(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<GameState>;
  if (typeof obj.level !== 'number' || !Number.isFinite(obj.level)) return null;
  if (typeof obj.lastSavedAt !== 'number' || !Number.isFinite(obj.lastSavedAt)) return null;
  if (!obj.equipped || !obj.abilities || !obj.companions || !obj.compendium) return null;

  const base = createInitialState(
    typeof obj.seed === 'number' && Number.isFinite(obj.seed) ? obj.seed : 20261227,
    typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) ? obj.createdAt : Date.now(),
  );
  const rawRelics = Array.isArray(obj.equipped.relics) ? obj.equipped.relics : [null, null];
  return {
    ...base,
    ...obj,
    version: SAVE_VERSION,
    equipped: {
      weapon: obj.equipped.weapon ?? null,
      armor: obj.equipped.armor ?? null,
      accessory: obj.equipped.accessory ?? null,
      relics: [rawRelics[0] ?? null, rawRelics[1] ?? null],
    },
    inventory: Array.isArray(obj.inventory) ? obj.inventory : [],
    bossDefeats: obj.bossDefeats && typeof obj.bossDefeats === 'object' ? obj.bossDefeats : {},
    relicsOwned: Array.isArray(obj.relicsOwned) ? obj.relicsOwned : [],
    equippedCompanions: Array.isArray(obj.equippedCompanions)
      ? obj.equippedCompanions.slice(0, 2)
      : [...base.equippedCompanions],
    achievements: Array.isArray(obj.achievements) ? obj.achievements : [],
    lastExploreLog: Array.isArray(obj.lastExploreLog) ? obj.lastExploreLog : [...base.lastExploreLog],
    prestigeUpgrades: {
      ...base.prestigeUpgrades,
      ...(obj.prestigeUpgrades ?? {}),
    },
    abilities: {
      ...base.abilities,
      ...(obj.abilities ?? {}),
    },
    companions: {
      ...base.companions,
      ...(obj.companions ?? {}),
    },
    relicParts: {
      ...base.relicParts,
      ...(obj.relicParts ?? {}),
    },
    compendium: {
      enemies: Array.isArray(obj.compendium.enemies) ? obj.compendium.enemies : [],
      bosses: Array.isArray(obj.compendium.bosses) ? obj.compendium.bosses : [],
      abilities: Array.isArray(obj.compendium.abilities) ? obj.compendium.abilities : [...base.compendium.abilities],
      companions: Array.isArray(obj.compendium.companions) ? obj.compendium.companions : [...base.compendium.companions],
      relics: Array.isArray(obj.compendium.relics) ? obj.compendium.relics : [],
      parts: Array.isArray(obj.compendium.parts) ? obj.compendium.parts : [],
    },
    settings: {
      ...base.settings,
      ...(obj.settings ?? {}),
      autoSkipSeenStories:
        typeof obj.settings?.autoSkipSeenStories === 'boolean'
          ? obj.settings.autoSkipSeenStories
          : false,
    },
    stats: {
      ...base.stats,
      ...(obj.stats ?? {}),
    },
    seenStories: Array.isArray(obj.seenStories)
      ? obj.seenStories
      : getInferredSeenStories(obj),
  };
}

export function importSaveString(text: string): {
  ok: boolean;
  state: GameState | null;
  error?: string;
} {
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: false, state: null, error: 'セーブ文字列が空です。' };
  }

  try {
    let jsonStr = '';
    if (trimmed.startsWith(EXPORT_PREFIX)) {
      const rest = trimmed.slice(EXPORT_PREFIX.length);
      const colonIdx = rest.indexOf(':');
      if (colonIdx <= 0) {
        return { ok: false, state: null, error: 'セーブ文字列の形式が不正です。' };
      }
      const checksum = rest.slice(0, colonIdx);
      const encoded = rest.slice(colonIdx + 1);
      if (fnv1aHex(encoded) !== checksum) {
        return {
          ok: false,
          state: null,
          error: 'チェックサム不一致：文字列が途中で切れているか破損しています。',
        };
      }
      jsonStr = base64ToUtf8(encoded);
    } else if (trimmed.startsWith('{')) {
      jsonStr = trimmed;
    } else {
      return {
        ok: false,
        state: null,
        error: '未対応のセーブ形式です（HS1: で始まる文字列かJSONを貼り付けてください）。',
      };
    }

    const parsed = JSON.parse(jsonStr);
    const sanitized = sanitizeLoadedState(parsed);
    if (!sanitized) {
      return { ok: false, state: null, error: 'セーブデータの必須項目が不足しています。' };
    }
    return { ok: true, state: sanitized };
  } catch {
    return {
      ok: false,
      state: null,
      error: 'セーブデータの読み込みに失敗しました。文字列を確認してください。',
    };
  }
}

export function saveToLocalStorage(state: GameState): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    const prev = localStorage.getItem(SAVE_STORAGE_KEY);
    const json = JSON.stringify(state);
    localStorage.setItem(SAVE_STORAGE_KEY, json);
    if (prev && prev.length > 20) {
      localStorage.setItem(SAVE_BACKUP_KEY, prev);
    } else {
      localStorage.setItem(SAVE_BACKUP_KEY, json);
    }
    return true;
  } catch {
    return false;
  }
}

export function loadFromLocalStorage(): { state: GameState | null; restoredFromBackup: boolean } {
  try {
    if (typeof localStorage === 'undefined') return { state: null, restoredFromBackup: false };
    const mainRaw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (mainRaw) {
      const parsed = sanitizeLoadedState(JSON.parse(mainRaw));
      if (parsed) return { state: parsed, restoredFromBackup: false };
    }
    const backupRaw = localStorage.getItem(SAVE_BACKUP_KEY);
    if (backupRaw) {
      const parsed = sanitizeLoadedState(JSON.parse(backupRaw));
      if (parsed) return { state: parsed, restoredFromBackup: true };
    }
  } catch {
    // Attempt backup fallback
    try {
      const backupRaw = localStorage.getItem(SAVE_BACKUP_KEY);
      if (backupRaw) {
        const parsed = sanitizeLoadedState(JSON.parse(backupRaw));
        if (parsed) return { state: parsed, restoredFromBackup: true };
      }
    } catch {
      return { state: null, restoredFromBackup: false };
    }
  }
  return { state: null, restoredFromBackup: false };
}
