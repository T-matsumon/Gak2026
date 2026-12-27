import { useEffect, useState } from 'react';
import { AREAS, AREA_MAP, BOSS_MAP, ENEMY_MAP } from '../engine/data/areas.ts';
import { COPY_ABILITY_MAP, isAbilityAwakened } from '../engine/data/copyAbilities.ts';
import { RARITY_META } from '../engine/data/items.ts';
import { RELIC_PARTS } from '../engine/data/relics.ts';
import type { RealtimeExploreOutcome } from '../engine/offline.ts';
import type { AreaId, ComputedStats, GameState } from '../engine/types.ts';
import { fmtNum } from '../utils/format.ts';
import { EnemyOrBossSvg } from './art/BossSvgs.tsx';
import { CompanionSvg, HeroSvg } from './art/CharacterSvgs.tsx';
import { GameSprite } from './art/GameSprite.tsx';
import { HalberdSvg } from './art/ItemRelicSvgs.tsx';
import { StageBackdrop } from './art/StageBackdrop.tsx';

type ExploreTabProps = {
  state: GameState;
  stats: ComputedStats;
  lastEncounter: RealtimeExploreOutcome | null;
  onSelectArea: (area: AreaId) => void;
  onGoBoss: () => void;
  onSimulateQuickOffline: () => void;
};

export function ExploreTab({
  state,
  stats,
  lastEncounter,
  onSelectArea,
  onGoBoss,
  onSimulateQuickOffline,
}: ExploreTabProps) {
  const [pulse, setPulse] = useState(0);
  const area = state.currentArea === 'infinite' ? null : AREA_MAP[state.currentArea];
  const isInfinite = area === null;
  const currentBoss = area ? BOSS_MAP[area.bossId] : null;
  const fallbackEnemy = area ? ENEMY_MAP[area.enemyIds[0]] : ENEMY_MAP.waddle_dee;
  const enemySpriteKey = lastEncounter?.enemySpriteKey ?? fallbackEnemy.spriteKey;
  const enemyName = lastEncounter?.enemyName ?? (isInfinite ? `幻影モンスター (B${state.infiniteFloor}F)` : fallbackEnemy.name);

  useEffect(() => {
    if (lastEncounter) {
      setPulse((p) => p + 1);
    }
  }, [lastEncounter]);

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
      <div className="relative h-52 rounded-3xl overflow-hidden border-2 border-amber-300 shadow-lg">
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
          <div className="absolute top-10 left-1/2 -translate-x-1/2 opacity-90 anim-float z-10">
            <GameSprite
              assetKey="reward_halberd"
              alt="戦艦ハルバード"
              className="w-20 h-11"
              fallback={<HalberdSvg className="w-20 h-11" />}
            />
          </div>
        ) : null}

        {/* Characters */}
        <div className="absolute inset-x-3 bottom-3 flex items-end justify-between z-10">
          {/* Player + Companions */}
          <div className="flex items-end -space-x-4">
            <div key={`hero-${pulse}`} className={pulse > 0 ? 'anim-lunge-right' : 'anim-hop'}>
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

          {/* Enemy */}
          <div className="relative flex flex-col items-center">
            {lastEncounter ? (
              <div
                key={`dmg-${pulse}`}
                className={`absolute -top-6 left-1/2 text-xs font-black whitespace-nowrap anim-dmg px-2 py-0.5 rounded-full shadow ${
                  lastEncounter.won
                    ? 'bg-amber-300 text-amber-950'
                    : 'bg-rose-500 text-white'
                }`}
              >
                {lastEncounter.won ? `撃破! +${fmtNum(lastEncounter.stars)}★` : '苦戦中…'}
              </div>
            ) : null}
            <div key={`enemy-${pulse}`} className={lastEncounter?.won ? 'anim-hit' : 'anim-float'}>
              <GameSprite
                assetKey={enemySpriteKey}
                alt={enemyName}
                className="w-20 h-20"
                fallback={<EnemyOrBossSvg spriteKey={enemySpriteKey} className="w-20 h-20" />}
              />
            </div>
            <span className="px-2 py-0.5 rounded-full bg-slate-900/75 text-white text-[10px] font-bold">
              {enemyName}
            </span>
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
