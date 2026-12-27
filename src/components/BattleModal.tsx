import { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine.ts';
import { COMPANION_MAP } from '../engine/data/companions.ts';
import { COPY_ABILITY_MAP } from '../engine/data/copyAbilities.ts';
import { RARITY_META } from '../engine/data/items.ts';
import { RELIC_MAP, RELIC_PARTS } from '../engine/data/relics.ts';
import type { BattleEvent, BattleResult, GameState } from '../engine/types.ts';
import { fmtNum } from '../utils/format.ts';
import { EnemyOrBossSvg } from './art/BossSvgs.tsx';
import { HeroSvg } from './art/CharacterSvgs.tsx';
import { GameSprite } from './art/GameSprite.tsx';
import { HalberdSvg } from './art/ItemRelicSvgs.tsx';
import { StageBackdrop } from './art/StageBackdrop.tsx';
import { StarBurstParticles } from './art/StarBurstParticles.tsx';

type BattleModalProps = {
  result: BattleResult;
  state: GameState;
  speed: 1 | 2 | 4;
  onChangeSpeed: (s: 1 | 2 | 4) => void;
  onClose: () => void;
  contextLabel?: string;
};

function getPopupContent(evt: BattleEvent): { label: string; className: string } | null {
  if (evt.isDodged || evt.kind === 'dodge') {
    return {
      label: 'MISS!',
      className: 'bg-slate-200 text-slate-900 border border-slate-500 text-xs anim-dmg',
    };
  }
  if (evt.kind === 'buff_strip') {
    return {
      label: evt.damage ? `バフ解除! -${fmtNum(evt.damage)}` : 'バフ解除!',
      className: 'bg-amber-600 text-white border border-yellow-200 text-xs anim-dmg',
    };
  }
  if (evt.kind === 'buff') {
    return {
      label: `ATK+${evt.playerAtkBuffPct ?? 25}%`,
      className: 'bg-sky-400 text-slate-950 border border-white text-xs anim-dmg',
    };
  }
  if (evt.kind === 'black_hole' && evt.damage) {
    return {
      label: `BH -${fmtNum(evt.damage)}`,
      className: 'bg-purple-700 text-yellow-200 border border-fuchsia-300 text-sm anim-crit-pop',
    };
  }
  if (evt.kind === 'self_destruct' && evt.damage) {
    return {
      label: `自爆!! -${fmtNum(evt.damage)}`,
      className: 'bg-red-600 text-yellow-100 border border-amber-300 text-sm anim-crit-pop',
    };
  }
  if (evt.isFixedOne && evt.damage) {
    return {
      label: '1 (硬い!)',
      className: 'bg-slate-700 text-amber-200 border border-amber-300 text-xs anim-dmg',
    };
  }
  if (evt.damage) {
    if (evt.isPlayerSide) {
      if (evt.isWeakness && evt.isCrit) {
        return {
          label: `WEAK!! CRIT!! -${fmtNum(evt.damage)}`,
          className: 'bg-gradient-to-r from-amber-300 to-rose-400 text-slate-950 border-2 border-white text-sm anim-crit-pop shadow-lg',
        };
      }
      if (evt.isWeakness) {
        return {
          label: `WEAK!! -${fmtNum(evt.damage)}`,
          className: 'bg-orange-400 text-slate-950 border border-yellow-100 text-sm anim-crit-pop',
        };
      }
      if (evt.isCrit) {
        return {
          label: `CRIT!! -${fmtNum(evt.damage)}`,
          className: 'bg-amber-300 text-amber-950 border-2 border-white text-base anim-crit-pop shadow-lg',
        };
      }
      return {
        label: `-${fmtNum(evt.damage)}`,
        className: 'bg-white text-slate-900 border border-slate-300 text-sm anim-dmg',
      };
    }
    return {
      label: evt.isCrit ? `痛恨! 被${fmtNum(evt.damage)}` : `被${fmtNum(evt.damage)}`,
      className: evt.isCrit
        ? 'bg-rose-600 text-yellow-100 border-2 border-amber-300 text-sm anim-crit-pop'
        : 'bg-rose-600 text-white text-sm anim-dmg',
    };
  }
  return null;
}

export function BattleModal({
  result,
  state,
  speed,
  onChangeSpeed,
  onClose,
  contextLabel,
}: BattleModalProps) {
  const [cursor, setCursor] = useState(0);
  const logEndRef = useRef<HTMLDivElement | null>(null);
  const finished = cursor >= result.events.length - 1;
  const currentEvt = result.events[Math.min(cursor, result.events.length - 1)];
  const phase2 =
    Boolean(currentEvt?.enemyPhase2) ||
    result.events.slice(0, cursor + 1).some((e) => e.kind === 'phase2');
  const warningActive = currentEvt?.kind === 'warning';
  const beamActive = currentEvt?.kind === 'halberd_cannon';
  const reviveActive = currentEvt?.kind === 'revive';
  const enemyVariant = currentEvt?.enemyVariant ?? 'normal';
  const enemyHit = Boolean(currentEvt?.isPlayerSide && currentEvt.damage);
  const playerHit = Boolean(
    currentEvt &&
      !currentEvt.isPlayerSide &&
      (currentEvt.damage || currentEvt.kind === 'black_hole' || currentEvt.kind === 'self_destruct'),
  );
  const popup = currentEvt ? getPopupContent(currentEvt) : null;
  const nextIntent = currentEvt?.nextEnemyIntent;
  const summonHp = currentEvt?.summonHp ?? 0;
  const summonMaxHp = currentEvt?.summonMaxHp ?? 0;
  const atkBuffPct = currentEvt?.playerAtkBuffPct ?? 0;
  const showDefeatBurst = finished && result.won;
  const timeLimitSec = result.timeLimitSec;
  const elapsedSec = currentEvt?.elapsedSec ?? (finished ? result.elapsedSec : 0);
  const remainingSec =
    timeLimitSec !== undefined ? Math.max(0, timeLimitSec - elapsedSec) : null;
  const remainingTimePct =
    timeLimitSec !== undefined && remainingSec !== null
      ? Math.max(0, Math.min(100, (remainingSec / Math.max(1, timeLimitSec)) * 100))
      : 100;
  const isTimeWarning = remainingSec !== null && remainingSec <= 10 && !result.won;
  const isTimeUpBanner =
    currentEvt?.kind === 'time_up' || (finished && result.diagnostics.timedOut);

  const playerPct = currentEvt
    ? Math.max(0, Math.min(100, (currentEvt.playerHp / Math.max(1, currentEvt.playerMaxHp)) * 100))
    : 100;
  const enemyPct = currentEvt
    ? Math.max(0, Math.min(100, (currentEvt.enemyHp / Math.max(1, currentEvt.enemyMaxHp)) * 100))
    : 100;
  const summonPct = summonMaxHp > 0 ? Math.max(0, Math.min(100, (summonHp / summonMaxHp) * 100)) : 0;

  useEffect(() => {
    soundEngine.startBgm(result.isTrueBoss ? 'true_boss' : 'boss');
    return () => {
      soundEngine.startBgm('explore');
    };
  }, [result.isTrueBoss]);

  useEffect(() => {
    if (cursor === 0 && result.events[0]?.kind === 'warning') {
      soundEngine.playSe('warning');
    }
  }, [cursor, result.events]);

  useEffect(() => {
    if (finished) {
      soundEngine.playSe(result.won ? 'victory' : 'defeat');
      return;
    }
    const interval =
      currentEvt?.kind === 'warning'
        ? speed === 4
          ? 260
          : speed === 2
            ? 550
            : 900
        : speed === 4
          ? 120
          : speed === 2
            ? 260
            : 480;
    const timer = window.setTimeout(() => {
      setCursor((prev) => {
        const next = Math.min(result.events.length - 1, prev + 1);
        const evt = result.events[next];
        if (evt) {
          if (evt.kind === 'warning') soundEngine.playSe('warning');
          else if (evt.kind === 'halberd_cannon') soundEngine.playSe('halberd');
          else if (evt.kind === 'revive' || evt.kind === 'heal') soundEngine.playSe('heal');
          else if (evt.kind === 'dodge') soundEngine.playSe('dodge');
          else if (evt.kind === 'self_destruct' || evt.kind === 'black_hole' || evt.kind === 'time_up') soundEngine.playSe('explode');
          else if (evt.kind === 'buff') soundEngine.playSe('buff');
          else if (evt.kind === 'weakness' || evt.isWeakness) soundEngine.playSe('weakness');
          else if (evt.kind === 'player_skill' || evt.kind === 'phase2') soundEngine.playSe('skill');
          else if (evt.kind === 'status' || evt.kind === 'buff_strip') soundEngine.playSe('status');
          else if (evt.isCrit) soundEngine.playSe('crit');
          else if (evt.damage) soundEngine.playSe('hit');
        }
        return next;
      });
    }, interval);
    return () => window.clearTimeout(timer);
  }, [currentEvt?.kind, cursor, finished, result.events, result.won, speed]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [cursor]);

  const visibleLogs = useMemo(
    () => result.events.slice(Math.max(0, cursor - 28), cursor + 1),
    [result.events, cursor],
  );

  const intentBadgeClass =
    nextIntent?.danger === 'critical'
      ? 'bg-rose-600/95 border-amber-300 text-yellow-100 animate-pulse'
      : nextIntent?.danger === 'warn'
        ? 'bg-amber-500/90 border-yellow-200 text-amber-950'
        : 'bg-slate-900/80 border-indigo-300/60 text-indigo-100';

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col ${
        result.isTrueBoss ? 'true-boss-theme' : 'boss-theme'
      }`}
    >
      {/* Header */}
      <div
        className="shrink-0 px-3 pb-2 flex items-center justify-between gap-2 border-b border-white/15 bg-black/30"
        style={{ paddingTop: 'calc(var(--safe-top) + 10px)' }}
      >
        <div className="min-w-0">
          <div className="text-[10px] font-bold text-amber-300 truncate">
            {contextLabel ?? (result.isTrueBoss ? '真・格闘王への道 決戦' : 'ボスバトル')}
          </div>
          <div className="text-sm font-black text-white truncate flex items-center gap-1.5">
            <span className="truncate">{result.enemyName}</span>
            {phase2 ? (
              <span className="shrink-0 px-1.5 py-0.5 rounded bg-rose-600 text-[9px] text-amber-100 border border-amber-300/70">
                第2形態
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {([1, 2, 4] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChangeSpeed(s)}
              className={`pop-btn px-2 py-1 rounded-lg text-[10px] font-black border ${
                speed === s
                  ? 'bg-amber-400 text-amber-950 border-amber-300'
                  : 'bg-white/10 text-white border-white/25'
              }`}
            >
              {s}x
            </button>
          ))}
          {!finished ? (
            <button
              type="button"
              onClick={() => setCursor(result.events.length - 1)}
              className="pop-btn px-2 py-1 rounded-lg text-[10px] font-black bg-rose-500 text-white border border-rose-300"
            >
              スキップ
            </button>
          ) : null}
        </div>
      </div>

      {/* Stage */}
      <div className="relative h-64 shrink-0 overflow-hidden border-b border-white/20">
        <StageBackdrop
          areaId={state.currentArea}
          mode={result.isTrueBoss ? 'true_boss' : 'boss'}
        />

        {/* HP Bars + Buff & Next Intent */}
        <div className="absolute top-2 inset-x-3 grid grid-cols-2 gap-3 z-10 text-[10px] font-black">
          <div>
            <div className="flex justify-between text-sky-200 mb-0.5">
              <span>主人公</span>
              <span>
                {fmtNum(currentEvt?.playerHp ?? 0)}/{fmtNum(currentEvt?.playerMaxHp ?? 0)}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-900/80 border border-sky-300/60 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-sky-400 transition-all duration-200"
                style={{ width: `${playerPct}%` }}
              />
            </div>
            {atkBuffPct > 0 ? (
              <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-sky-500/90 border border-sky-200 text-[9px] text-white shadow">
                <span>⚔️</span>
                <span>ATK +{atkBuffPct}%</span>
              </div>
            ) : null}
          </div>
          <div>
            <div className="flex justify-between text-rose-200 mb-0.5">
              <span className="truncate">{result.enemyName}</span>
              <span>{Math.ceil(enemyPct)}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-900/80 border border-rose-400/70 overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${
                  phase2
                    ? 'bg-gradient-to-r from-fuchsia-500 via-rose-500 to-amber-400'
                    : 'bg-gradient-to-r from-rose-500 to-orange-400'
                }`}
                style={{ width: `${enemyPct}%` }}
              />
            </div>
            {timeLimitSec !== undefined && remainingSec !== null ? (
              <div
                className={`mt-1 px-2 py-0.5 rounded-lg border text-[9px] font-black shadow ${
                  isTimeWarning || isTimeUpBanner
                    ? 'bg-rose-600/95 border-yellow-200 text-yellow-100 animate-pulse'
                    : 'bg-slate-900/85 border-sky-300/60 text-sky-100'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span>⏱ 残り {remainingSec.toFixed(1)}秒</span>
                  <span className="opacity-80">/ {timeLimitSec}秒</span>
                </div>
                <div className="h-1.5 rounded-full bg-black/50 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      isTimeWarning || isTimeUpBanner
                        ? 'bg-gradient-to-r from-red-500 to-yellow-300'
                        : 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                    }`}
                    style={{ width: `${remainingTimePct}%` }}
                  />
                </div>
              </div>
            ) : null}
            {nextIntent && !finished ? (
              <div
                className={`mt-1 px-2 py-0.5 rounded-lg border text-[9px] font-black flex items-center gap-1 shadow ${intentBadgeClass}`}
              >
                <span className="shrink-0">{nextIntent.icon}</span>
                <span className="truncate">
                  次: {nextIntent.label}
                  {nextIntent.detail ? `（${nextIntent.detail}）` : ''}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Halberd Twin Cannon Beam */}
        {beamActive ? (
          <div className="absolute top-24 left-8 right-12 z-20 pointer-events-none">
            <div className="flex items-center gap-2">
              <HalberdSvg className="w-20 h-11 shrink-0" />
              <div className="flex-1 space-y-1.5 anim-beam origin-left">
                <div className="h-2.5 rounded-full bg-gradient-to-r from-yellow-200 via-amber-400 to-rose-500 shadow-[0_0_16px_rgba(250,204,21,0.9)]" />
                <div className="h-2.5 rounded-full bg-gradient-to-r from-cyan-100 via-sky-400 to-indigo-400 shadow-[0_0_14px_rgba(56,189,248,0.9)]" />
              </div>
            </div>
          </div>
        ) : null}

        {/* Revive / Phase2 / Special Event Banners */}
        {reviveActive ? (
          <div className="absolute inset-x-6 top-16 z-30 pointer-events-none text-center py-2 rounded-2xl bg-gradient-to-r from-red-500 to-amber-400 text-white font-black text-xs shadow-lg anim-banner">
            マキシムトマト奇跡の全回復復活！
          </div>
        ) : currentEvt?.kind === 'phase2' ? (
          <div className="absolute inset-x-6 top-16 z-30 pointer-events-none text-center py-2 rounded-2xl bg-gradient-to-r from-purple-600 to-rose-600 border border-amber-300 text-amber-100 font-black text-xs shadow-lg anim-banner">
            {currentEvt.text}
          </div>
        ) : currentEvt?.kind === 'buff' ? (
          <div className="absolute inset-x-6 top-16 z-30 pointer-events-none text-center py-1.5 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 border border-sky-200 text-white font-black text-xs shadow-lg anim-banner">
            {currentEvt.text}
          </div>
        ) : currentEvt?.kind === 'weakness' ? (
          <div className="absolute inset-x-8 top-16 z-30 pointer-events-none text-center py-1.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-400 border border-white text-slate-950 font-black text-xs shadow-lg anim-banner">
            {currentEvt.text}
          </div>
        ) : isTimeUpBanner ? (
          <div className="absolute inset-x-6 top-20 z-30 pointer-events-none text-center py-2.5 rounded-2xl bg-gradient-to-r from-red-700 via-rose-600 to-red-700 border-2 border-yellow-200 text-yellow-100 font-black text-base tracking-widest shadow-2xl animate-pulse">
            ⏱ TIME UP!!
          </div>
        ) : currentEvt?.kind === 'telegraph' ? (
          <div className="absolute inset-x-6 top-20 z-30 pointer-events-none text-center py-1.5 rounded-2xl bg-amber-500/95 border border-yellow-100 text-amber-950 font-black text-[11px] shadow-lg anim-banner">
            ⚠️ {currentEvt.text}
          </div>
        ) : null}

        {/* WARNING!! & Boss Title Cut-in (non-blocking pointer-events-none) */}
        {warningActive ? (
          <div className="absolute inset-0 z-30 pointer-events-none flex flex-col justify-center gap-2 bg-black/55">
            <div className="w-full py-1.5 text-center font-black tracking-[0.25em] text-sm text-black anim-warning-banner border-y-2 border-black shadow-lg">
              ⚠ WARNING!! ⚠
            </div>
            <div className="mx-3 px-4 py-2 rounded-2xl bg-gradient-to-r from-slate-950/95 via-rose-950/95 to-slate-950/95 border-2 border-amber-300 shadow-2xl flex items-center justify-between gap-2 anim-cutin-slide">
              <div className="min-w-0">
                {result.enemyTitle ? (
                  <div className="text-[10px] font-black text-amber-300 truncate">
                    {result.enemyTitle}
                  </div>
                ) : null}
                <div className="text-lg font-black text-white truncate drop-shadow">
                  {result.enemyName}
                </div>
              </div>
              <div className="shrink-0 -my-3">
                <GameSprite
                  assetKey={result.enemySpriteKey}
                  enemyId={result.enemyId}
                  variant={enemyVariant}
                  alt={result.enemyName}
                  className="w-20 h-20"
                  fallback={
                    <EnemyOrBossSvg
                      spriteKey={result.enemySpriteKey}
                      phase2={phase2}
                      variant={enemyVariant}
                      className="w-20 h-20"
                    />
                  }
                />
              </div>
            </div>
            <div className="w-full py-1 text-center font-black tracking-[0.22em] text-[10px] text-black anim-warning-banner border-y-2 border-black">
              BOSS BATTLE APPROACHING
            </div>
          </div>
        ) : null}

        {/* Combatants */}
        <div className="absolute inset-x-4 bottom-3 flex items-end justify-between z-10">
          <div className="relative">
            {playerHit && popup ? (
              <div
                key={`ppop-${cursor}`}
                className={`absolute -top-6 left-1/2 z-20 px-2 py-0.5 rounded-full font-black whitespace-nowrap ${popup.className}`}
              >
                {popup.label}
              </div>
            ) : null}
            <div
              key={`p-${cursor}`}
              className={
                currentEvt?.isPlayerSide && currentEvt.damage
                  ? 'anim-lunge-right'
                  : playerHit
                    ? 'anim-hit-flash'
                    : 'anim-hop'
              }
            >
              <GameSprite
                assetKey="hero"
                alt="主人公"
                className="w-20 h-20"
                fallback={<HeroSvg abilityId={state.equippedAbility} className="w-20 h-20" />}
              />
            </div>
          </div>

          <div className="relative flex items-end gap-1">
            {/* Summoned Waddle Doo minion */}
            {summonHp > 0 ? (
              <div className="flex flex-col items-center mb-1 z-20">
                <div className="w-12 h-1.5 rounded-full bg-slate-900/90 border border-amber-300/70 overflow-hidden mb-0.5">
                  <div
                    className="h-full bg-amber-400 transition-all duration-200"
                    style={{ width: `${summonPct}%` }}
                  />
                </div>
                <div className="anim-enemy-breathe">
                  <GameSprite
                    assetKey="waddle_doo"
                    enemyId="waddle_doo"
                    alt={currentEvt?.summonName ?? 'ワドルドゥ'}
                    className="w-11 h-11"
                    fallback={<EnemyOrBossSvg spriteKey="waddle_doo" className="w-11 h-11" />}
                  />
                </div>
                <span className="text-[8px] font-black px-1 rounded bg-black/70 text-amber-200">
                  {currentEvt?.summonName ?? 'ワドルドゥ'}
                </span>
              </div>
            ) : null}

            <div className="relative">
              {popup && (currentEvt?.isPlayerSide || currentEvt?.isDodged || currentEvt?.kind === 'buff') ? (
                <div
                  key={`pop-${cursor}`}
                  className={`absolute -top-7 left-1/2 z-20 px-2 py-0.5 rounded-full font-black whitespace-nowrap ${popup.className}`}
                >
                  {popup.label}
                </div>
              ) : null}
              <StarBurstParticles active={showDefeatBurst} size="large" />
              <div
                key={`e-${cursor}`}
                className={`${phase2 && !showDefeatBurst ? 'anim-phase2-aura' : ''} ${
                  showDefeatBurst
                    ? 'opacity-0 scale-50 transition-all duration-500'
                    : enemyHit
                      ? 'anim-hit-flash'
                      : result.idleAnim === 'breathe'
                        ? 'anim-enemy-breathe'
                        : 'anim-enemy-float'
                }`}
              >
                <GameSprite
                  assetKey={result.enemySpriteKey}
                  enemyId={result.enemyId}
                  variant={enemyVariant}
                  alt={result.enemyName}
                  className="w-28 h-28"
                  fallback={
                    <EnemyOrBossSvg
                      spriteKey={result.enemySpriteKey}
                      phase2={phase2}
                      variant={enemyVariant}
                      className="w-28 h-28"
                    />
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Body: Combat Log + Finish Result / Hints */}
      <div className="flex-1 safe-scroll p-3 space-y-3">
        {finished ? (
          result.won ? (
            <div className="rounded-2xl p-3.5 bg-gradient-to-br from-amber-500/25 to-emerald-500/20 border-2 border-amber-300 space-y-2 anim-slide-up">
              <div className="text-base font-black text-amber-200">
                勝利！（{result.turns}ターン）
              </div>
              {result.rewards ? (
                <div className="text-xs space-y-1 font-bold text-white/95">
                  <div>
                    EXP +{fmtNum(result.rewards.exp)}
                    {result.rewards.leveledUp > 0 ? ` (Lv+${result.rewards.leveledUp}!)` : ''} / ★+
                    {fmtNum(result.rewards.stars)} / かけら+{fmtNum(result.rewards.shards)} / オーブ+
                    {result.rewards.rerollOrbs}
                  </div>
                  {result.rewards.companions.map((cid) => (
                    <div key={cid} className="text-pink-200">
                      ★ 新しいお供「{COMPANION_MAP[cid].name}」が加入！
                    </div>
                  ))}
                  {result.rewards.abilities.map((aid) => (
                    <div key={aid} className="text-amber-200">
                      ★ 上位能力「{COPY_ABILITY_MAP[aid].name}」を解放！
                    </div>
                  ))}
                  {result.rewards.relics.map((rid) => (
                    <div key={rid} className="text-yellow-200">
                      ★ 遺物「{RELIC_MAP[rid].name}」を入手！
                    </div>
                  ))}
                  {result.rewards.parts.map((pid, idx) => (
                    <div key={`${pid}-${idx}`} className="text-sky-200">
                      ★ パーツ「{RELIC_PARTS[pid].name}」を入手！
                    </div>
                  ))}
                  {result.rewards.halberdUnlocked ? (
                    <div className="text-amber-300 font-black">
                      ★★★ 究極報酬「戦艦ハルバード」解放！！ ★★★
                    </div>
                  ) : null}
                  {result.rewards.items.map((item) => (
                    <div key={item.id} className="text-sky-100">
                      ・[{RARITY_META[item.rarity].shortLabel}] {item.name}（スコア {item.score}）
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="rounded-2xl p-3.5 bg-rose-950/70 border-2 border-rose-400 space-y-2 anim-slide-up">
              <div className="text-base font-black text-rose-200">
                {result.diagnostics.timedOut ? '時間切れ敗北（TIME UP!!）' : '敗北…'}（
                {result.turns}ターン / {result.elapsedSec.toFixed(1)}秒 / 与ダメ{' '}
                {Math.round(result.diagnostics.damageRatio * 100)}%）
              </div>
              <div className="space-y-1.5">
                <div className="text-[11px] font-black text-amber-300">敗因ヒント解析</div>
                {result.diagnostics.hints.map((hint, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-xl bg-black/40 border border-amber-300/40 text-xs font-bold text-amber-50 leading-relaxed"
                  >
                    {idx + 1}. {hint}
                  </div>
                ))}
              </div>
            </div>
          )
        ) : null}

        <div className="rounded-2xl bg-black/35 border border-white/15 p-2.5 space-y-1 text-[11px]">
          <div className="text-[10px] font-black text-slate-300 mb-1">戦闘ログ</div>
          {visibleLogs.map((evt, idx) => (
            <div
              key={`${evt.turn}-${idx}`}
              className={`font-bold leading-snug ${
                evt.kind === 'warning'
                  ? 'text-yellow-300 tracking-wide'
                  : evt.kind === 'halberd_cannon'
                    ? 'text-yellow-300'
                    : evt.kind === 'revive'
                      ? 'text-amber-300'
                      : evt.kind === 'phase2'
                        ? 'text-fuchsia-300'
                        : evt.kind === 'telegraph'
                          ? 'text-amber-300'
                          : evt.kind === 'black_hole' || evt.kind === 'self_destruct' || evt.kind === 'time_up'
                            ? 'text-rose-400'
                            : evt.kind === 'buff'
                              ? 'text-sky-300'
                              : evt.kind === 'buff_strip'
                                ? 'text-orange-300'
                                : evt.kind === 'dodge'
                                  ? 'text-slate-300'
                                  : evt.kind === 'weakness' || evt.isWeakness
                                    ? 'text-orange-200'
                                    : evt.kind === 'summon'
                                      ? 'text-yellow-200'
                                      : evt.isPlayerSide
                                        ? 'text-sky-100'
                                        : 'text-rose-200'
              }`}
            >
              [T{evt.turn}] {evt.text}
            </div>
          ))}
          <div ref={logEndRef} />
        </div>
      </div>

      {/* Footer */}
      <div
        className="shrink-0 p-3 bg-black/40 border-t border-white/15"
        style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}
      >
        <button
          type="button"
          onClick={onClose}
          className="pop-btn w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 text-amber-950 font-black text-sm shadow"
        >
          {finished ? '閉じる' : 'バトルを閉じる（結果は確定済）'}
        </button>
      </div>
    </div>
  );
}
