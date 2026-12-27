import { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine.ts';
import { COMPANION_MAP } from '../engine/data/companions.ts';
import { COPY_ABILITY_MAP } from '../engine/data/copyAbilities.ts';
import { RARITY_META } from '../engine/data/items.ts';
import { RELIC_MAP, RELIC_PARTS } from '../engine/data/relics.ts';
import type { BattleResult, GameState } from '../engine/types.ts';
import { fmtNum } from '../utils/format.ts';
import { EnemyOrBossSvg } from './art/BossSvgs.tsx';
import { HeroSvg } from './art/CharacterSvgs.tsx';
import { GameSprite } from './art/GameSprite.tsx';
import { HalberdSvg } from './art/ItemRelicSvgs.tsx';
import { StageBackdrop } from './art/StageBackdrop.tsx';

type BattleModalProps = {
  result: BattleResult;
  state: GameState;
  speed: 1 | 2 | 4;
  onChangeSpeed: (s: 1 | 2 | 4) => void;
  onClose: () => void;
  contextLabel?: string;
};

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
  const phase2 = result.events.slice(0, cursor + 1).some((e) => e.kind === 'phase2');
  const beamActive = currentEvt?.kind === 'halberd_cannon';
  const reviveActive = currentEvt?.kind === 'revive';
  const playerPct = currentEvt ? Math.max(0, Math.min(100, (currentEvt.playerHp / Math.max(1, currentEvt.playerMaxHp)) * 100)) : 100;
  const enemyPct = currentEvt ? Math.max(0, Math.min(100, (currentEvt.enemyHp / Math.max(1, currentEvt.enemyMaxHp)) * 100)) : 100;

  useEffect(() => {
    soundEngine.startBgm(result.isTrueBoss ? 'true_boss' : 'boss');
    return () => {
      soundEngine.startBgm('explore');
    };
  }, [result.isTrueBoss]);

  useEffect(() => {
    if (finished) {
      soundEngine.playSe(result.won ? 'victory' : 'defeat');
      return;
    }
    const interval = speed === 4 ? 120 : speed === 2 ? 260 : 480;
    const timer = window.setTimeout(() => {
      setCursor((prev) => {
        const next = Math.min(result.events.length - 1, prev + 1);
        const evt = result.events[next];
        if (evt) {
          if (evt.kind === 'halberd_cannon') soundEngine.playSe('halberd');
          else if (evt.kind === 'revive' || evt.kind === 'heal') soundEngine.playSe('heal');
          else if (evt.kind === 'player_skill' || evt.kind === 'phase2') soundEngine.playSe('skill');
          else if (evt.kind === 'status') soundEngine.playSe('status');
          else if (evt.isCrit) soundEngine.playSe('crit');
          else if (evt.damage) soundEngine.playSe('hit');
        }
        return next;
      });
    }, interval);
    return () => window.clearTimeout(timer);
  }, [cursor, finished, result.events, result.won, speed]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [cursor]);

  const visibleLogs = useMemo(
    () => result.events.slice(Math.max(0, cursor - 28), cursor + 1),
    [result.events, cursor],
  );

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
          <div className="text-sm font-black text-white truncate">{result.enemyName}</div>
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
      <div className="relative h-56 shrink-0 overflow-hidden border-b border-white/20">
        <StageBackdrop
          areaId={state.currentArea}
          mode={result.isTrueBoss ? 'true_boss' : 'boss'}
        />

        {/* HP Bars */}
        <div className="absolute top-2.5 inset-x-3 grid grid-cols-2 gap-3 z-10 text-[10px] font-black">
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
          </div>
          <div>
            <div className="flex justify-between text-rose-200 mb-0.5">
              <span className="truncate">{result.enemyName}</span>
              <span>{Math.ceil(enemyPct)}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-900/80 border border-rose-400/70 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-200"
                style={{ width: `${enemyPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Halberd Twin Cannon Beam */}
        {beamActive ? (
          <div className="absolute top-20 left-8 right-12 z-20 pointer-events-none">
            <div className="flex items-center gap-2">
              <HalberdSvg className="w-20 h-11 shrink-0" />
              <div className="flex-1 space-y-1.5 anim-beam origin-left">
                <div className="h-2.5 rounded-full bg-gradient-to-r from-yellow-200 via-amber-400 to-rose-500 shadow-[0_0_16px_rgba(250,204,21,0.9)]" />
                <div className="h-2.5 rounded-full bg-gradient-to-r from-cyan-100 via-sky-400 to-indigo-400 shadow-[0_0_14px_rgba(56,189,248,0.9)]" />
              </div>
            </div>
          </div>
        ) : null}

        {/* Revive / Phase2 Banner */}
        {reviveActive ? (
          <div className="absolute inset-x-6 top-16 z-30 text-center py-2 rounded-2xl bg-gradient-to-r from-red-500 to-amber-400 text-white font-black text-xs shadow-lg anim-banner">
            マキシムトマト奇跡の全回復復活！
          </div>
        ) : currentEvt?.kind === 'phase2' ? (
          <div className="absolute inset-x-6 top-16 z-30 text-center py-2 rounded-2xl bg-gradient-to-r from-purple-600 to-rose-600 border border-amber-300 text-amber-100 font-black text-xs shadow-lg anim-banner">
            {currentEvt.text}
          </div>
        ) : null}

        {/* Combatants */}
        <div className="absolute inset-x-4 bottom-3 flex items-end justify-between z-10">
          <div
            key={`p-${cursor}`}
            className={
              currentEvt?.isPlayerSide && currentEvt.damage
                ? 'anim-lunge-right'
                : !currentEvt?.isPlayerSide && currentEvt?.damage
                  ? 'anim-hit'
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

          <div className="relative">
            {currentEvt?.damage ? (
              <div
                key={`pop-${cursor}`}
                className={`absolute -top-6 left-1/2 z-20 px-2 py-0.5 rounded-full text-sm font-black whitespace-nowrap anim-dmg ${
                  currentEvt.isPlayerSide
                    ? currentEvt.isCrit
                      ? 'bg-amber-300 text-amber-950'
                      : 'bg-white text-slate-900'
                    : 'bg-rose-600 text-white'
                }`}
              >
                {currentEvt.isPlayerSide ? `-${fmtNum(currentEvt.damage)}` : `被${fmtNum(currentEvt.damage)}`}
              </div>
            ) : null}
            <div
              key={`e-${cursor}`}
              className={currentEvt?.isPlayerSide && currentEvt.damage ? 'anim-hit' : 'anim-float'}
            >
              <GameSprite
                assetKey={result.enemySpriteKey}
                alt={result.enemyName}
                className="w-28 h-28"
                fallback={
                  <EnemyOrBossSvg
                    spriteKey={result.enemySpriteKey}
                    phase2={phase2}
                    className="w-28 h-28"
                  />
                }
              />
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
                敗北…（{result.turns}ターン / 与ダメ{' '}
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
                evt.kind === 'halberd_cannon'
                  ? 'text-yellow-300'
                  : evt.kind === 'revive'
                    ? 'text-amber-300'
                    : evt.kind === 'phase2'
                      ? 'text-fuchsia-300'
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
