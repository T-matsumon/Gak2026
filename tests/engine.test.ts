import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  craftLegendRelic,
  equipRelicSlot,
  executeSmartDismantle,
  fightCurrentArenaBoss,
  inferItemAreaOrder,
  previewSmartDismantle,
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
import { BOSSES, BOSS_MAP, ENEMIES, ENEMY_MAP, enemyTemplateToBattleInput } from '../src/engine/data/areas.ts';
import { COMPANIONS } from '../src/engine/data/companions.ts';
import { COPY_ABILITIES } from '../src/engine/data/copyAbilities.ts';
import { getRerollCost } from '../src/engine/data/items.ts';
import { RELICS } from '../src/engine/data/relics.ts';
import { STORY_EPISODES } from '../src/engine/data/stories.ts';
import { resolveOfflineProgress, runSingleExploreEncounter } from '../src/engine/offline.ts';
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

test('Scarfy transforms below 30% HP and self-destructs next turn', () => {
  const state = createInitialState(33);
  state.level = 1;
  state.equipped.weapon = null;
  const scarfy = enemyTemplateToBattleInput(ENEMY_MAP.scarfy, {
    hp: 150,
    atk: 16,
    def: 2,
    spd: 28,
  });
  // Ensure player hits into <=30% range without one-shotting
  let foundTransform = false;
  let foundExplode = false;
  for (let seed = 1; seed <= 40; seed++) {
    const res = simulateBattle(state, scarfy, createRng(seed), { recordEvents: true });
    if (res.events.some((e) => e.kind === 'transform' && e.enemyVariant === 'enraged')) {
      foundTransform = true;
    }
    if (res.events.some((e) => e.kind === 'self_destruct') && res.diagnostics.scarfyExploded) {
      foundExplode = true;
      break;
    }
  }
  assert.equal(foundTransform, true, 'Expected Scarfy to transform below 30% HP');
  assert.equal(foundExplode, true, 'Expected Scarfy to execute self_destruct');
});

test('Gordo always takes fixed 1 damage per hit and guarantees high-rarity gear + reroll orb', () => {
  const state = createInitialState(77);
  state.level = 50;
  state.prestigeUpgrades.star_power = 20;
  state.currentArea = 4;
  state.highestAreaCleared = 4;
  state.rerollOrbs = 0;

  const outcome = runSingleExploreEncounter(state, 1_700_000_123_456, { forceEnemyId: 'gordo' });
  assert.equal(outcome.isRareEnemy, true);
  assert.equal(outcome.won, true);
  assert.equal(outcome.rerollOrbsGained, 1);
  assert.ok(outcome.droppedItem !== null);
  assert.ok(
    ['epic', 'legendary', 'mythic'].includes(outcome.droppedItem.rarity),
    `Expected Epic+ in Area 4, got ${outcome.droppedItem.rarity}`,
  );
  const dmgEvents = outcome.battleResult.events.filter((e) => e.isPlayerSide && typeof e.damage === 'number');
  assert.ok(dmgEvents.length >= 3);
  assert.ok(dmgEvents.every((e) => e.damage === 1 && e.isFixedOne === true));
});

test('Boss gimmicks: Whispy Fire weakness, Kracko summon, Dedede buff strip, Meta Knight courtesy/dodge, Marx/Magolor Black Hole', () => {
  // Whispy Woods: Fire weakness + multi-hit apples
  const fireState = createInitialState(1);
  fireState.level = 10;
  fireState.abilities.fire = { unlocked: true, level: 5 };
  fireState.equippedAbility = 'fire';
  const whispyRes = simulateBattle(fireState, bossDefToEnemyInput(BOSS_MAP.whispy_woods), createRng(10));
  assert.equal(whispyRes.diagnostics.weaknessUsed, true);
  assert.ok(whispyRes.events.some((e) => e.kind === 'weakness'));
  assert.ok(whispyRes.events.some((e) => e.text.includes('りんご落とし')));

  // Kracko: Summons Waddle Doo
  const kState = createInitialState(2);
  kState.level = 10;
  const krackoRes = simulateBattle(kState, bossDefToEnemyInput(BOSS_MAP.kracko), createRng(12));
  assert.ok(krackoRes.events.some((e) => e.kind === 'summon' && e.summonName === 'ワドルドゥ'));

  // Meta Knight: Opening courtesy ATK+25% + evasion dodge
  const mkState = createInitialState(3);
  mkState.level = 15;
  mkState.abilities.sword = { unlocked: true, level: 5 };
  let sawDodge = false;
  let sawCourtesy = false;
  for (let seed = 1; seed <= 10; seed++) {
    const mkRes = simulateBattle(mkState, bossDefToEnemyInput(BOSS_MAP.meta_knight), createRng(seed));
    if (mkRes.events.some((e) => e.kind === 'buff' && e.playerAtkBuffPct === 25)) sawCourtesy = true;
    if (mkRes.events.some((e) => e.kind === 'dodge')) sawDodge = true;
  }
  assert.equal(sawCourtesy, true, 'Expected Meta Knight opening courtesy buff');
  assert.equal(sawDodge, true, 'Expected Meta Knight to dodge some attacks');

  // Dedede: buff_strip + Super Dedede Jump telegraph
  const ddState = createInitialState(4);
  ddState.level = 20;
  const ddRes = simulateBattle(ddState, bossDefToEnemyInput(BOSS_MAP.king_dedede), createRng(21));
  assert.ok(ddRes.events.some((e) => e.kind === 'buff_strip'));

  // Marx & Magolor: Black Hole % damage
  const mState = createInitialState(5);
  mState.level = 55;
  mState.prestigeUpgrades.star_vitality = 20;
  const magRes = simulateBattle(mState, bossDefToEnemyInput(BOSS_MAP.magolor), createRng(31));
  assert.ok(magRes.events.some((e) => e.kind === 'black_hole'), 'Expected Magolor black_hole');
  assert.ok((magRes.diagnostics.blackHoleHits ?? 0) >= 1);
  assert.ok(magRes.events.some((e) => e.kind === 'telegraph'));
});

test('All 11 bosses emit warning, nextEnemyIntent on every event, and Phase 2 below 50% HP', () => {
  const state = createInitialState(55);
  state.level = 95;
  state.prestigeUpgrades.star_power = 20;
  state.prestigeUpgrades.star_vitality = 20;
  const pStats = computePlayerStats(state);

  assert.equal(BOSSES.length, 11);
  for (const boss of BOSSES) {
    const enemy = bossDefToEnemyInput(boss);
    // Ensure every boss survives several hits yet reliably crosses 50% HP within turn cap
    enemy.hp = Math.max(500, pStats.atk * 10);
    enemy.def = 0;
    enemy.atk = Math.max(10, Math.round(pStats.maxHp * 0.04));
    const res = simulateBattle(state, enemy, createRng(99), { recordEvents: true });
    assert.ok(res.events.some((e) => e.kind === 'warning'), `${boss.id} missing warning event`);
    assert.ok(
      res.events.every((e) => Boolean(e.nextEnemyIntent && e.nextEnemyIntent.label)),
      `${boss.id} has event missing nextEnemyIntent`,
    );
    assert.ok(res.events.some((e) => e.kind === 'phase2'), `${boss.id} missing phase2 event`);
  }
});

test('Legacy save with missing newer fields hydrates cleanly via importSaveString', () => {
  const base = createInitialState(123, 1_700_000_000_000);
  const legacyRaw: Record<string, unknown> = {
    level: 8,
    lastSavedAt: 1_700_000_000_000,
    equipped: { weapon: null, armor: null, accessory: null },
    abilities: base.abilities,
    companions: base.companions,
    compendium: { enemies: ['waddle_dee'] },
  };
  const exported = exportSaveString(legacyRaw as unknown as ReturnType<typeof createInitialState>);
  const imported = importSaveString(exported);
  assert.equal(imported.ok, true);
  assert.equal(imported.state?.level, 8);
  assert.deepEqual(imported.state?.equipped.relics, [null, null]);
  assert.deepEqual(imported.state?.inventory, []);
  assert.deepEqual(imported.state?.achievements, []);
  assert.deepEqual(imported.state?.compendium.enemies, ['waddle_dee']);
  assert.deepEqual(imported.state?.compendium.bosses, []);
  assert.ok(Array.isArray(imported.state?.lastExploreLog));
  assert.equal(imported.state?.settings.autoSkipSeenStories, false);
  assert.deepEqual(imported.state?.seenStories, []);
});

test('Smart dismantle respects lower score, rarity, older area, legacy originArea inference, and locked/equipped guards', () => {
  const state = createInitialState(88);
  const mkItem = (id: string, slot: 'weapon' | 'armor', rarity: 'common' | 'rare' | 'epic' | 'legendary', level: number, score: number, locked = false, originArea?: 1 | 2 | 3 | 4 | 5) => ({
    id,
    name: id,
    baseId: 'test',
    slot,
    rarity,
    level,
    enhance: 0,
    baseStats: { atk: 10 },
    affixes: [],
    locked,
    score,
    createdAt: 1000,
    originArea,
  });

  state.equipped.weapon = mkItem('eq_wep', 'weapon', 'epic', 20, 500, false, 4);
  state.inventory = [
    mkItem('weak_ssr', 'weapon', 'legendary', 5, 220, false, 2),
    mkItem('locked_weak', 'weapon', 'common', 1, 50, true, 1),
    mkItem('strong_new', 'weapon', 'legendary', 25, 800, false, 5),
    mkItem('legacy_old_weak', 'weapon', 'rare', 3, 180, false),
    mkItem('common_armor', 'armor', 'common', 18, 300, false, 4),
  ];

  assert.equal(inferItemAreaOrder(state.inventory[3]), 1);

  // Condition (a): lower score than equipped
  const pA = previewSmartDismantle(state, {
    lowerScoreThanEquipped: true,
    maxRarity: 'none',
    olderThanArea: 'none',
  });
  assert.deepEqual(pA.targets.map((i) => i.id).sort(), ['legacy_old_weak', 'weak_ssr']);

  // Condition (b): max rarity rare
  const pB = previewSmartDismantle(state, {
    lowerScoreThanEquipped: false,
    maxRarity: 'rare',
    olderThanArea: 'none',
  });
  assert.deepEqual(pB.targets.map((i) => i.id).sort(), ['common_armor', 'legacy_old_weak']);

  // Condition (c): older than area 4 (and weaker)
  const pC = previewSmartDismantle(state, {
    lowerScoreThanEquipped: false,
    maxRarity: 'none',
    olderThanArea: 4,
  });
  assert.deepEqual(pC.targets.map((i) => i.id).sort(), ['legacy_old_weak', 'weak_ssr']);

  // Execute (a) + (b) combined: never dismantles locked_weak or strong_new or equipped
  const prevStars = state.stars;
  const res = executeSmartDismantle(state, {
    lowerScoreThanEquipped: true,
    maxRarity: 'common',
    olderThanArea: 'none',
  });
  assert.equal(res.count, 3);
  assert.ok(state.stars > prevStars);
  assert.deepEqual(state.inventory.map((i) => i.id).sort(), ['locked_weak', 'strong_new']);
});

test('Boss battle enforces 60s TIME UP forced defeat and front-loads time-up hint', () => {
  const state = createInitialState(404);
  state.level = 1;
  state.abilities.stone = { unlocked: true, level: 10 };
  state.equippedAbility = 'stone';
  const turtleBoss = {
    ...bossDefToEnemyInput(BOSS_MAP.whispy_woods),
    hp: 9999999,
    atk: 1,
    def: 10,
    spd: 12,
  };
  const res = simulateBattle(state, turtleBoss, createRng(7), { maxTurns: 300, recordEvents: true });
  assert.equal(res.won, false);
  assert.equal(res.timeLimitSec, 60);
  assert.equal(res.elapsedSec, 60);
  assert.equal(res.diagnostics.timedOut, true);
  assert.ok(res.events.some((e) => e.kind === 'time_up'));
  assert.ok(res.diagnostics.hints[0].includes('時間切れ'));
});

test('Story catalog has 23 episodes (3-5 lines each) and legacy saves infer cleared seenStories', () => {
  assert.equal(STORY_EPISODES.length, 23);
  for (const ep of STORY_EPISODES) {
    assert.ok(ep.lines.length >= 3 && ep.lines.length <= 5, `${ep.id} line count=${ep.lines.length}`);
  }
  const base = createInitialState(7, 1_700_000_000_000);
  const legacy: Record<string, unknown> = {
    level: 45,
    lastSavedAt: 1_700_000_000_000,
    highestAreaCleared: 7,
    arenaClearCount: 1,
    equipped: { weapon: null, armor: null, accessory: null },
    abilities: base.abilities,
    companions: base.companions,
    compendium: base.compendium,
  };
  const imported = importSaveString(exportSaveString(legacy as unknown as ReturnType<typeof createInitialState>));
  assert.equal(imported.ok, true);
  assert.equal(imported.state?.seenStories.includes('area1_arrive'), true);
  assert.equal(imported.state?.seenStories.includes('area7_post_boss'), true);
  assert.equal(imported.state?.seenStories.includes('arena_unlock'), true);
  assert.equal(imported.state?.seenStories.includes('true_arena_unlock'), true);
  assert.equal(imported.state?.settings.autoSkipSeenStories, false);
});
