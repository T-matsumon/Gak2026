import { useEffect, useMemo, useState } from 'react';
import { AREAS, AREA_MAP, BOSS_MAP, ENEMY_MAP } from '../engine/data/areas.ts';
import { COPY_ABILITY_MAP, isAbilityAwakened } from '../engine/data/copyAbilities.ts';
import { RARITY_META } from '../engine/data/items.ts';
import { RELIC_PARTS } from '../engine/data/relics.ts';
import type { RealtimeExploreOutcome } from '../engine/offline.ts';
import type { AreaId, BattleEvent, ComputedStats, GameState } from '../engine/types.ts';
import { fmtNum } from '../utils/format.ts';
import { EnemyOrBossSvg } from './art/BossSvgs.tsx';
import { CompanionSvg, HeroSvg } from './art/CharacterSvgs.tsx';
import { GameSprite } from './art/GameSprite.tsx';
import { HalberdSvg } from './art/ItemRelicSvgs.tsx';
import { StageBackdrop } from './art/StageBackdrop.tsx';
import { StarBurstParticles } from './art/StarBurstParticles.tsx';

type ExploreTabProps = {
  state: GameState;
  stats: ComputedStats;
  lastEncounter: RealtimeExploreOutcome | null;
  onSelectArea: (area: AreaId) => void;
  onGoBoss: () => void;
  onSimulateQuickOffline: () => void;
};

function selectKeyExploreEvents(events: BattleEvent[]): BattleEvent[] {
  if (events.length <= 5) return events;
  const important = events.filter(
    (e, idx) =>
      idx === 0 ||
      idx === events.length - 1 ||
      e.kind === 'transform' ||
      e.kind === 'self_destruct' ||
      e.kind === 'telegraph' ||
      e.kind === 'player_skill' ||
      e.kind === 'victory' ||
      e.kind === 'defeat' ||
      Boolean(e.isCrit) ||
      Boolean(e.isFixedOne),
  );
  if (important.length <= 5) return important;
  const last = important[important.length - 1];
  return [...important.slice(0, 4), last];
}

export function ExploreTab({
  state,
  stats,
  lastEncounter,
  onSelectArea,
  onGoBoss,
  onSimulateQuickOffline,
}: ExploreTabProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [pulse, setPulse] = useState(0);

  const area = state.currentArea === 'infinite' ? null : AREA_MAP[state.currentArea];
  const isInfinite = area === null;
  const currentBoss = area ? BOSS_MAP[area.bossId] : null;
  const fallbackEnemy = area ? ENEMY_MAP[area.enemyIds[0]] : ENEMY_MAP.waddle_dee;

  const keyEvents = useMemo(
    () => (lastEncounter ? selectKeyExploreEvents(lastEncounter.battleResult.events) : []),
    [lastEncounter],
  );

  useEffect(() => {
    if (!lastEncounter) return;
    setPulse((p) => p + 1);
    setStepIdx(0);
    if (keyEvents.length <= 1) return;
    const stepMs = Math.max(220, Math.min(340, Math.floor(1350 / keyEvents.length)));
    const timers: number[] = [];
    for (let i = 1; i < keyEvents.length; i++) {
      timers.push(window.setTimeout(() => setStepIdx(i), stepMs * i));
    }
    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, [lastEncounter, keyEvents]);

  const currentEvt = keyEvents[Math.min(stepIdx, Math.max(0, keyEvents.length - 1))];
  const enemyId = lastEncounter?.enemyId ?? fallbackEnemy.id;
  const enemySpriteKey = lastEncounter?.enemySpriteKey ?? fallbackEnemy.spriteKey;
  const enemyName =
    lastEncounter?.enemyName ??
    (isInfinite ? `幻影モンスター (B${state.infiniteFloor}F)` : fallbackEnemy.name);
  const enemyVariant = currentEvt?.enemyVariant ?? 'normal';
  const idleAnim = lastEncounter?.idleAnim ?? fallbackEnemy.idleAnim ?? 'breathe';
  const enemyPct = currentEvt
    ? Math.max(0, Math.min(100, (currentEvt.enemyHp / Math.max(1, currentEvt.enemyMaxHp)) * 100))
    : 100;
  const enemyHit = Boolean(currentEvt?.isPlayerSide && currentEvt.damage);
  const showVictoryBurst = Boolean(
    lastEncounter?.won && currentEvt && (currentEvt.kind === 'victory' || stepIdx >= keyEvents.length - 1),
  );
  const nextIntent = currentEvt?.nextEnemyIntent;

  const abDef = COPY_ABILITY_MAP[state.equippedAbility];
  const abState = state.abilities[state.equippedAbility];
  const awakened = isAbilityAwakened(state.equippedAbility, abState?.level ?? 1);

  const expPerHour = Math.round(
    (area ? area.baseExp : 2800 * Math.pow(1.135, state.infiniteFloor - 1)) *
      stats.expMult *
      (3600 / (7.5 / Math.max(1, stats.offlineSpeedMult))),
  );
  const starsPerHour = Math.round(
    (area ? area.baseStars : 2900 * Math.pow(1.135, state.infiniteFloor - 1)) *
      stats.starMult *
      (3600 / (7.5 / Math.max(1, stats.offlineSpeedMult))),
  );

  return (
    <div className="p-3 space-y-3">
      {/* Live Auto-Battle Stage */}
      <div className="relative h-56 rounded-3xl overflow-hidden border-2 border-amber-300 shadow-lg">
        <StageBackdrop areaId={state.currentArea} mode="explore" />

        {/* Stage label pill */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 z-10">
          <div className="px-2.5 py-1 rounded-full bg-white/90 border border-amber-200 shadow-sm min-w-0">
            <div className="text-[11px] font-black text-slate-800 truncate">
              {isInfinite ? `無限ダンジョン B${state.infiniteFloor}F` : `エリア${area!.id}: ${area!.name}`}
            </div>
          </div>
          {stats.offlineSpeedMult > 1 ? (
            <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-400 border border-amber-600/30 text-[10px] font-black text-amber-950 shadow-sm">
              放置 {stats.offlineSpeedMult}倍速!
            </span>
          ) : null}
        </div>

        {/* Halberd flying in background if unlocked */}
        {stats.halberdActive ? (
          <div className="absolute top-10 left-1/3 -translate-x-1/2 opacity-90 anim-float z-10">
            <GameSprite
              assetKey="reward_halberd"
              alt="戦艦ハルバード"
              className="w-20 h-11"
              fallback={<HalberdSvg className="w-20 h-11" />}
            />
          </div>
        ) : null}

        {/* Characters */}
        <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between z-10">
          {/* Player + Companions */}
          <div className="flex items-end -space-x-4">
            <div
              key={`hero-${pulse}-${stepIdx}`}
              className={
                currentEvt?.isPlayerSide && currentEvt.damage
                  ? 'anim-lunge-right'
                  : !currentEvt?.isPlayerSide && currentEvt?.damage
                    ? 'anim-hit-flash'
                    : 'anim-hop'
              }
            >
              <GameSprite
                assetKey="hero"
                alt="主人公"
                className="w-20 h-20"
                fallback={
                  <HeroSvg
                    abilityId={state.equippedAbility}
                    awakened={awakened}
                    className="w-20 h-20"
                  />
                }
              />
            </div>
            {state.equippedCompanions.slice(0, 2).map((cid, idx) => (
              <div
                key={cid}
                className="anim-hop mb-0.5"
                style={{ animationDelay: `${0.3 * (idx + 1)}s` }}
              >
                <GameSprite
                  assetKey={`companion_${cid}`}
                  alt={cid}
                  className="w-12 h-12"
                  fallback={<CompanionSvg id={cid} className="w-12 h-12" />}
                />
              </div>
            ))}
          </div>

          {/* Enemy with HP bar, badges, intent & hit VFX */}
          <div className="relative flex flex-col items-center">
            {/* Rare / Mini-boss / Enraged badges */}
            <div className="flex items-center gap-1 mb-0.5">
              {lastEncounter?.isRareEnemy ? (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-300 border border-amber-700 text-amber-950 text-[8px] font-black shadow">
                  ★ RARE
                </span>
              ) : null}
              {lastEncounter?.isMiniBoss ? (
                <span className="px-1.5 py-0.5 rounded-full bg-purple-600 border border-purple-200 text-white text-[8px] font-black shadow">
                  中ボス
                </span>
              ) : null}
              {enemyVariant === 'enraged' ? (
                <span className="px-1.5 py-0.5 rounded-full bg-red-600 border border-yellow-200 text-yellow-100 text-[8px] font-black animate-pulse shadow">
                  凶暴化!
                </span>
              ) : null}
            </div>

            {/* Enemy HP bar */}
            {lastEncounter ? (
              <div className="w-24 h-2 rounded-full bg-slate-900/80 border border-white/70 overflow-hidden mb-1">
                <div
                  className={`h-full transition-all duration-150 ${
                    lastEncounter.isRareEnemy
                      ? 'bg-gradient-to-r from-amber-300 to-yellow-500'
                      : enemyVariant === 'enraged'
                        ? 'bg-gradient-to-r from-red-600 to-orange-400'
                        : 'bg-gradient-to-r from-rose-500 to-pink-400'
                  }`}
                  style={{ width: `${enemyPct}%` }}
                />
              </div>
            ) : null}

            {/* Floating damage / victory popup */}
            {currentEvt?.damage && currentEvt.isPlayerSide ? (
              <div
                key={`dmg-${pulse}-${stepIdx}`}
                className={`absolute -top-4 left-1/2 z-20 whitespace-nowrap px-2 py-0.5 rounded-full shadow font-black ${
                  currentEvt.isFixedOne
                    ? 'bg-slate-800 text-amber-200 border border-amber-300 text-[10px] anim-dmg'
                    : currentEvt.isCrit
                      ? 'bg-amber-300 text-amber-950 border border-white text-xs anim-crit-pop'
                      : 'bg-white text-slate-900 border border-slate-300 text-[11px] anim-dmg'
                }`}
              >
                {currentEvt.isFixedOne
                  ? '1 (硬い!)'
                  : currentEvt.isCrit
                    ? `CRIT!! -${fmtNum(currentEvt.damage)}`
                    : `-${fmtNum(currentEvt.damage)}`}
              </div>
            ) : lastEncounter && showVictoryBurst ? (
              <div
                key={`win-${pulse}`}
                className="absolute -top-4 left-1/2 z-20 text-[11px] font-black whitespace-nowrap anim-dmg px-2 py-0.5 rounded-full shadow bg-amber-300 text-amber-950 border border-white"
              >
                撃破! +{fmtNum(lastEncounter.stars)}★
              </div>
            ) : currentEvt?.kind === 'self_destruct' ? (
              <div
                key={`sd-${pulse}-${stepIdx}`}
                className="absolute -top-4 left-1/2 z-20 text-[11px] font-black whitespace-nowrap anim-crit-pop px-2 py-0.5 rounded-full shadow bg-red-600 text-yellow-100 border border-amber-300"
              >
                自爆!! -{fmtNum(currentEvt.damage ?? 0)}
              </div>
            ) : null}

            <div className="relative">
              <StarBurstParticles active={showVictoryBurst} size="normal" />
              <div
                key={`enemy-${pulse}-${stepIdx}`}
                className={
                  showVictoryBurst
                    ? 'opacity-0 scale-50 transition-all duration-300'
                    : enemyHit
                      ? 'anim-hit-flash'
                      : idleAnim === 'float'
                        ? 'anim-enemy-float'
                        : 'anim-enemy-breathe'
                }
              >
                <GameSprite
                  assetKey={enemySpriteKey}
                  enemyId={enemyId}
                  variant={enemyVariant}
                  alt={enemyName}
                  className="w-20 h-20"
                  fallback={
                    <EnemyOrBossSvg
                      spriteKey={enemySpriteKey}
                      variant={enemyVariant}
                      idleAnim={idleAnim}
                      className="w-20 h-20"
                    />
                  }
                />
              </div>
            </div>

            <span className="px-2 py-0.5 rounded-full bg-slate-900/80 text-white text-[10px] font-bold">
              {enemyName}
            </span>

            {nextIntent && !showVictoryBurst ? (
              <span
                className={`mt-0.5 px-1.5 py-0.5 rounded-md text-[8px] font-black border max-w-[130px] truncate ${
                  nextIntent.danger === 'critical'
                    ? 'bg-rose-600 text-yellow-100 border-amber-300 animate-pulse'
                    : nextIntent.danger === 'warn'
                      ? 'bg-amber-400 text-amber-950 border-amber-700/40'
                      : 'bg-white/85 text-slate-800 border-slate-300'
                }`}
              >
                {nextIntent.icon} 次:{nextIntent.label}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Efficiency + Quick actions */}
      <div className="grid grid-cols-2 gap-2">
        <div className="pop-card p-2.5">
          <div className="text-[10px] font-bold text-slate-500">推定時給（EXP / ★）</div>
          <div className="text-xs font-black text-emerald-700 mt-0.5">EXP {fmtNum(expPerHour)}/h</div>
          <div className="text-xs font-black text-amber-700">★ {fmtNum(starsPerHour)}/h</div>
        </div>
        <div className="flex flex-col gap-1.5">
          <button
            id="btn-challenge-area-boss"
            type="button"
            onClick={onGoBoss}
            className="pop-btn flex-1 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 border-2 border-rose-700/30 text-white text-xs font-black shadow"
          >
            {currentBoss ? `${currentBoss.name} に挑む！` : `B${state.infiniteFloor}F 番人へ！`}
          </button>
          <button
            type="button"
            onClick={onSimulateQuickOffline}
            className="pop-btn py-1 rounded-xl bg-sky-100 border border-sky-300 text-sky-800 text-[10px] font-black"
          >
            現在の設定で1時間ぶんテスト放置
          </button>
        </div>
      </div>

      {/* Current Ability pill */}
      <div className="pop-card-pink px-3 py-2 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-3 h-3 rounded-full shrink-0 border border-white shadow"
            style={{ backgroundColor: abDef.iconColor }}
          />
          <span className="font-black text-slate-800 truncate">
            {abDef.name} Lv.{abState?.level ?? 1}
            {awakened ? '（覚醒）' : ''}
          </span>
        </div>
        <span className="text-[10px] font-bold text-pink-700 shrink-0">
          上限 {Math.round(stats.offlineCapMs / 3600000)}h 放置OK
        </span>
      </div>

      {/* Area Selector */}
      <div className="pop-card p-3 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black text-slate-800">探索エリア切替</h3>
          <span className="text-[10px] font-bold text-slate-500">
            進行: {state.highestAreaCleared} / 7
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {AREAS.map((a) => {
            const unlocked = a.id <= state.highestAreaCleared + 1;
            const active = state.currentArea === a.id;
            const cleared = state.highestAreaCleared >= a.id;
            return (
              <button
                key={a.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectArea(a.id)}
                className={`pop-btn text-left p-2 rounded-2xl border-2 text-[11px] ${
                  active
                    ? 'bg-sky-50 border-sky-400 shadow-sm'
                    : unlocked
                      ? 'bg-white border-amber-200'
                      : 'bg-slate-100 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-black text-slate-800">
                    {a.id}. {a.name}
                  </span>
                  {cleared ? <span className="text-[9px] text-emerald-600 font-black">済</span> : null}
                </div>
                <div className="text-[9px] text-slate-500 font-bold truncate mt-0.5">
                  {unlocked ? `ボス: ${BOSS_MAP[a.bossId].name}` : a.unlockHint}
                </div>
              </button>
            );
          })}
          <button
            type="button"
            disabled={state.highestAreaCleared < 7}
            onClick={() => onSelectArea('infinite')}
            className={`pop-btn text-left p-2 rounded-2xl border-2 text-[11px] ${
              isInfinite
                ? 'bg-indigo-50 border-indigo-400'
                : state.highestAreaCleared >= 7
                  ? 'bg-white border-indigo-200'
                  : 'bg-slate-100 border-slate-200'
            }`}
          >
            <div className="font-black text-indigo-900">∞ 無限ダンジョン</div>
            <div className="text-[9px] text-indigo-600 font-bold truncate mt-0.5">
              {state.highestAreaCleared >= 7
                ? `現在 B${state.infiniteFloor}F (最高 B${state.highestInfiniteFloor}F)`
                : '本編クリアで解放'}
            </div>
          </button>
        </div>
      </div>

      {/* Live Drop Log */}
      <div className="pop-card p-3 space-y-1.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black text-slate-800">冒険ログ</h3>
          <span className="text-[10px] font-bold text-slate-500">
            総撃破 {fmtNum(state.stats.totalKills)}
          </span>
        </div>
        {lastEncounter?.droppedItem ? (
          <div
            className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-black flex items-center justify-between ${RARITY_META[lastEncounter.droppedItem.rarity].bgClass}`}
          >
            <span className="truncate">
              ドロップ: [{RARITY_META[lastEncounter.droppedItem.rarity].shortLabel}] {lastEncounter.droppedItem.name}
            </span>
            <span className="text-[9px] shrink-0">{lastEncounter.autoSold ? '自動売却' : '入手'}</span>
          </div>
        ) : null}
        {lastEncounter?.partFound ? (
          <div className="px-2.5 py-1 rounded-xl bg-sky-50 border border-sky-200 text-[11px] font-black text-sky-800">
            パーツ発見：{RELIC_PARTS[lastEncounter.partFound].name}！
          </div>
        ) : null}
        <ul className="space-y-1 text-[10px] font-bold text-slate-600">
          {state.lastExploreLog.slice(0, 5).map((line, i) => (
            <li key={`${i}-${line.slice(0, 12)}`} className="truncate">
              • {line}
            </li>
          ))}
        </ul>
      </div>

      {/* End ExploreTab */}
    </div>
  );
}
