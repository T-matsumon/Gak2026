import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  craftLegendRelic,
  equipRelicSlot,
  fightCurrentArenaBoss,
  proceedArenaNextBoss,
  restEatTomato,
  startArena,
} from '../src/engine/actions.ts';
import { createArenaRun, useArenaTomato } from '../src/engine/arena.ts';
import { bossDefToEnemyInput, simulateBattle } from '../src/engine/battle.ts';
import {
  checkAndUnlockHalberd,
  getCompendiumProgress,
  registerAbilitySeen,
  registerBossDefeated,
  registerCompanionSeen,
  registerEnemySeen,
  registerRelicSeen,
} from '../src/engine/compendium.ts';
import { BOSSES, BOSS_MAP, ENEMIES } from '../src/engine/data/areas.ts';
import { COMPANIONS } from '../src/engine/data/companions.ts';
import { COPY_ABILITIES } from '../src/engine/data/copyAbilities.ts';
import { getRerollCost } from '../src/engine/data/items.ts';
import { RELICS } from '../src/engine/data/relics.ts';
import { resolveOfflineProgress } from '../src/engine/offline.ts';
import { createRng } from '../src/engine/rng.ts';
import { createInitialState, exportSaveString, importSaveString } from '../src/engine/save.ts';
import { computePlayerStats, getOfflineCapMs } from '../src/engine/stats.ts';
import { BASE_OFFLINE_CAP_MS, HOUR_MS, MAX_RAW_OFFLINE_MS, computeElapsedOfflineMs } from '../src/engine/time.ts';

test('offline time guards against clock reversal and clamps to 24h max', () => {
  const now = 1_800_000_000_000;
  const reversed = computeElapsedOfflineMs(now + 60_000, now, MAX_RAW_OFFLINE_MS);
  assert.equal(reversed.rawElapsedMs, 0);
  assert.equal(reversed.effectiveElapsedMs, 0);
  assert.equal(reversed.wasClockReversed, true);

  const wayTooLong = computeElapsedOfflineMs(now - 50 * HOUR_MS, now, MAX_RAW_OFFLINE_MS);
  assert.equal(wayTooLong.rawElapsedMs, MAX_RAW_OFFLINE_MS);
  assert.equal(wayTooLong.effectiveElapsedMs, MAX_RAW_OFFLINE_MS);
  assert.equal(wayTooLong.wasCapped, true);

  const state = createInitialState(1, now);
  assert.equal(getOfflineCapMs(state), BASE_OFFLINE_CAP_MS);
  state.prestigeUpgrades.warp_clock = 6;
  assert.equal(getOfflineCapMs(state), MAX_RAW_OFFLINE_MS);
  state.prestigeUpgrades.warp_clock = 99;
  assert.equal(getOfflineCapMs(state), MAX_RAW_OFFLINE_MS);
});

test('save export/import roundtrips Japanese strings safely and rejects tampering', () => {
  const state = createInitialState(42, 1_700_000_000_000);
  state.level = 17;
  state.stars = 98765;
  state.lastExploreLog = ['ウィスピーウッズを撃破！伝説の装備を入手！'];
  state.equipped.weapon = {
    id: 'it_test_1',
    name: '剛力のスターブレード・覇王',
    baseId: 'star_blade',
    slot: 'weapon',
    rarity: 'legendary',
    level: 15,
    enhance: 5,
    baseStats: { atk: 120 },
    affixes: [{ id: 'a1', label: '剛力の', stat: 'atk', value: 0.15, kind: 'prefix', isPercent: true }],
    locked: true,
    score: 500,
    createdAt: 1_700_000_000_000,
  };

  const exported = exportSaveString(state);
  assert.ok(exported.startsWith('HS1:'));

  const imported = importSaveString(exported);
  assert.equal(imported.ok, true);
  assert.equal(imported.state?.level, 17);
  assert.equal(imported.state?.equipped.weapon?.name, '剛力のスターブレード・覇王');
  assert.equal(imported.state?.lastExploreLog[0], 'ウィスピーウッズを撃破！伝説の装備を入手！');

  const tampered = exported.slice(0, -4) + 'AAAA';
  const bad = importSaveString(tampered);
  assert.equal(bad.ok, false);
  assert.ok(bad.error && bad.error.includes('チェックサム'));
});

test('Sleep Lv20 awakens massive stat boost compared to Lv19', () => {
  const s19 = createInitialState(10);
  s19.abilities.sleep = { unlocked: true, level: 19 };
  s19.equippedAbility = 'sleep';
  const stats19 = computePlayerStats(s19);

  const s20 = createInitialState(10);
  s20.abilities.sleep = { unlocked: true, level: 20 };
  s20.equippedAbility = 'sleep';
  const stats20 = computePlayerStats(s20);

  assert.ok(stats20.atk > stats19.atk * 1.45, `Expected Sleep Lv20 atk boost: ${stats19.atk} -> ${stats20.atk}`);
  assert.ok(stats20.maxHp > stats19.maxHp * 1.35);
  assert.ok(stats20.regenPct > stats19.regenPct);
});

test('Kirby multiplies copy ability effects by 1.5x and Magolor halves reroll cost', () => {
  const base = createInitialState(7);
  base.abilities.hammer = { unlocked: true, level: 10 };
  base.equippedAbility = 'hammer';
  base.equippedCompanions = [];
  const withoutKirby = computePlayerStats(base);

  base.companions.kirby = true;
  base.equippedCompanions = ['kirby'];
  const withKirby = computePlayerStats(base);
  assert.equal(withKirby.copyPowerMult, 1.5);
  assert.ok(withKirby.atk > withoutKirby.atk);

  base.companions.magolor = true;
  base.equippedCompanions = ['magolor'];
  const withMagolor = computePlayerStats(base);
  assert.equal(withMagolor.rerollCostMult, 0.5);
  const fullCost = getRerollCost('epic', 20, 1, 1, false);
  const halfCost = getRerollCost('epic', 20, withMagolor.rerollCostMult, 1, false);
  assert.ok(halfCost.stars <= Math.ceil(fullCost.stars * 0.51));
});

test('Maxim Tomato revives once, Invincible Candy blocks 3 turns, Halberd fires twin cannon', () => {
  const state = createInitialState(99);
  state.level = 12;
  state.relicsOwned = ['maxim_tomato', 'invincible_candy'];
  equipRelicSlot(state, 0, 'maxim_tomato');
  equipRelicSlot(state, 1, 'invincible_candy');
  state.halberdUnlocked = true;

  const strongEnemy = {
    bossId: 'magolor' as const,
    name: 'テスト強ボス',
    spriteKey: 'boss_magolor',
    hp: 9000,
    atk: 450,
    def: 10,
    spd: 22,
    critRate: 0.1,
    statusSkill: 'freeze' as const,
    statusChance: 0.8,
  };

  const res = simulateBattle(state, strongEnemy, createRng(123), { recordEvents: true });
  assert.ok(res.events.some((e) => e.kind === 'resist' && e.actor === 'むてきキャンディー'));
  assert.ok(res.events.some((e) => e.kind === 'halberd_cannon' && e.actor === '戦艦ハルバード'));
  assert.ok(res.diagnostics.revivedUsed === true);
  assert.ok(res.events.some((e) => e.kind === 'revive'));
});

test('Arena rest room transforms Maxim Tomato into Normal Tomato and then empty', () => {
  const state = createInitialState(5);
  state.highestAreaCleared = 7;
  const arena = createArenaRun(state, 'arena', 1000)!;
  assert.equal(arena.tomatoes.length, 5);
  assert.ok(arena.tomatoes.every((t) => t === 'maxim'));

  arena.currentHp = Math.floor(arena.maxHp * 0.4);
  const firstUse = useArenaTomato(arena, 0);
  assert.equal(firstUse.ok, true);
  assert.equal(arena.currentHp, arena.maxHp);
  assert.equal(arena.tomatoes[0], 'normal');

  arena.currentHp = Math.floor(arena.maxHp * 0.5);
  const secondUse = useArenaTomato(arena, 0);
  assert.equal(secondUse.ok, true);
  assert.equal(arena.tomatoes[0], 'empty');
  assert.equal(arena.currentHp, Math.floor(arena.maxHp * 0.5) + Math.round(arena.maxHp * 0.3));

  const thirdUse = useArenaTomato(arena, 0);
  assert.equal(thirdUse.ok, false);
});

test('Dragoon/Hydra crafting and Battleship Halberd unlock via 80% compendium or Arena clear', () => {
  const state = createInitialState(11);
  state.relicParts.dragoon_a = 1;
  state.relicParts.dragoon_b = 1;
  state.relicParts.dragoon_c = 1;
  const craftRes = craftLegendRelic(state, 'dragoon');
  assert.equal(craftRes.ok, true);
  assert.ok(state.relicsOwned.includes('dragoon'));
  assert.equal(state.relicParts.dragoon_a, 0);

  // Fill compendium past 80%
  for (const e of ENEMIES) registerEnemySeen(state, e.id);
  for (const b of BOSSES) registerBossDefeated(state, b.id);
  for (const a of COPY_ABILITIES) registerAbilitySeen(state, a.id);
  for (const c of COMPANIONS) registerCompanionSeen(state, c.id);
  for (const r of RELICS.slice(0, 6)) registerRelicSeen(state, r.id);
  const prog = getCompendiumProgress(state);
  assert.ok(prog.ratio >= 0.8);
  assert.equal(checkAndUnlockHalberd(state), true);
  assert.equal(state.halberdUnlocked, true);
});

test('Arena flow runs boss fight -> rest room -> next boss cleanly', () => {
  const state = createInitialState(15);
  state.highestAreaCleared = 7;
  state.level = 120;
  state.prestigeUpgrades.star_power = 15;
  state.prestigeUpgrades.star_vitality = 15;
  assert.equal(startArena(state, 'arena').ok, true);
  const step1 = fightCurrentArenaBoss(state);
  assert.ok(step1 && step1.result.won && state.arena?.inRest);
  state.arena!.currentHp = Math.floor(state.arena!.maxHp * 0.5);
  assert.equal(restEatTomato(state, 0).newSlot, 'normal');
  proceedArenaNextBoss(state);
  assert.equal(state.arena?.inRest, false);
  assert.equal(state.arena?.currentIndex, 1);
});

test('Boss defeat produces concrete Japanese diagnostic hints', () => {
  const state = createInitialState(101);
  const res = simulateBattle(state, bossDefToEnemyInput(BOSS_MAP.magolor), createRng(7));
  assert.equal(res.won, false);
  assert.ok(res.diagnostics.hints.length >= 2);
  assert.ok(res.diagnostics.hints.some((h) => h.includes('バリア') || h.includes('火力不足') || h.includes('凍結')));
});

test('12h offline simulation finishes fast and grants meaningful progression', () => {
  const state = createInitialState(2026, 1_700_000_000_000);
  const t0 = performance.now();
  const report = resolveOfflineProgress(state, 1_700_000_000_000 + 12 * HOUR_MS);
  const elapsed = performance.now() - t0;
  assert.ok(elapsed < 200, `Offline sim too slow: ${elapsed}ms`);
  assert.ok(report.wins > 100);
  assert.ok(report.expGained > 0);
  assert.ok(report.levelsGained >= 1);
});
