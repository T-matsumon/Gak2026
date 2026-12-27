import { useState } from 'react';
import { canEnterArena } from '../engine/arena.ts';
import {
  BOSS_MAP,
  NORMAL_BOSS_ORDER,
  TRUE_BOSS_ORDER,
  getInfiniteGuardianBoss,
} from '../engine/data/areas.ts';
import { PRESTIGE_UPGRADES, getPrestigeUpgradeCost } from '../engine/data/prestige.ts';
import { calculatePrestigeGain, canPrestige } from '../engine/prestige.ts';
import type { ArenaMode, BossId, ComputedStats, GameState, PrestigeUpgradeId } from '../engine/types.ts';
import { fmtNum } from '../utils/format.ts';
import { EnemyOrBossSvg } from './art/BossSvgs.tsx';
import { GameSprite } from './art/GameSprite.tsx';

type BossTabProps = {
  state: GameState;
  stats: ComputedStats;
  onChallengeBoss: (bossId: BossId) => void;
  onStartArena: (mode: ArenaMode) => void;
  onPrestige: () => void;
  onBuyPrestigeUpgrade: (id: PrestigeUpgradeId) => void;
};

export function BossTab({
  state,
  stats,
  onChallengeBoss,
  onStartArena,
  onPrestige,
  onBuyPrestigeUpgrade,
}: BossTabProps) {
  const [sub, setSub] = useState<'bosses' | 'arena' | 'prestige'>('bosses');
  const prestigeGain = calculatePrestigeGain(state);
  const canDoPrestige = canPrestige(state);
  const infBoss = getInfiniteGuardianBoss(state.infiniteFloor);

  return (
    <div className="p-3 space-y-3">
      <div className="grid grid-cols-3 gap-1.5 bg-amber-100/80 p-1 rounded-2xl border border-amber-200">
        {(
          [
            ['bosses', 'エリアボス'],
            ['arena', '格闘王 / 真'],
            ['prestige', '転生強化'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSub(id)}
            className={`pop-btn py-1.5 rounded-xl text-[10px] font-black ${
              sub === id ? 'bg-white text-rose-600 shadow-sm border border-rose-200' : 'text-amber-900/70'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {sub === 'bosses' ? (
        <div className="space-y-2">
          {NORMAL_BOSS_ORDER.map((bid) => {
            const boss = BOSS_MAP[bid];
            const areaNum = typeof boss.areaId === 'number' ? boss.areaId : 1;
            const unlocked = areaNum <= state.highestAreaCleared + 1;
            const defeated = (state.bossDefeats[bid] ?? 0) > 0;
            const ready = stats.powerScore >= boss.recommendedPower * 0.85;
            return (
              <div
                key={bid}
                className={`pop-card p-2.5 flex items-center gap-2.5 ${
                  !unlocked ? 'opacity-60 bg-slate-50' : ''
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-slate-900/90 border border-indigo-400/50 flex items-center justify-center shrink-0">
                  <GameSprite
                    assetKey={boss.spriteKey}
                    enemyId={boss.id}
                    alt={boss.name}
                    className="w-12 h-12"
                    fallback={<EnemyOrBossSvg spriteKey={boss.spriteKey} className="w-12 h-12" />}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-slate-800 truncate">
                      {areaNum}. {boss.name}
                    </span>
                    {defeated ? (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-black">
                        撃破{state.bossDefeats[bid]}
                      </span>
                    ) : null}
                  </div>
                  <div className="text-[10px] font-bold text-slate-600 truncate">
                    技: {boss.gimmick.signatureMove}
                  </div>
                  <div
                    className={`text-[9px] font-black mt-0.5 ${
                      ready ? 'text-emerald-600' : 'text-rose-500'
                    }`}
                  >
                    推奨戦力 {fmtNum(boss.recommendedPower)}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onChallengeBoss(bid)}
                  className="pop-btn shrink-0 px-3 py-2 rounded-xl bg-gradient-to-b from-rose-500 to-pink-600 text-white text-[11px] font-black"
                >
                  挑戦
                </button>
              </div>
            );
          })}

          {/* Infinite Dungeon Boss */}
          <div className="pop-card p-3 border-2 border-indigo-400 bg-gradient-to-r from-indigo-950 to-slate-900 text-white">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-bold text-sky-300">エンドコンテンツ</div>
                <div className="text-xs font-black truncate">{infBoss.name}</div>
                <div className="text-[10px] font-bold text-indigo-200">
                  推奨戦力 {fmtNum(infBoss.recommendedPower)} / 最高 B{state.highestInfiniteFloor}F
                </div>
              </div>
              <button
                type="button"
                disabled={state.highestAreaCleared < 7}
                onClick={() => onChallengeBoss('infinite_guardian')}
                className="pop-btn shrink-0 px-3 py-2 rounded-xl bg-sky-400 text-slate-950 text-[11px] font-black"
              >
                B{state.infiniteFloor}F挑戦
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {sub === 'arena' ? (
        <div className="space-y-3">
          {/* Road to Arena */}
          <div className="pop-card p-3.5 bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 border-2 border-amber-300 text-white space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-black text-amber-300">全7ボス連戦（HP持ち越し）</div>
                <h3 className="text-base font-black">格闘王への道</h3>
              </div>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-amber-950">
                制覇 {state.arenaClearCount}回
              </span>
            </div>
            <p className="text-[11px] text-indigo-100 font-bold">
              休憩所にマキシムトマト5個（使用後は小回復の普通のトマトへ変化）。クリアで「戦艦ハルバード」解放！
            </p>
            <button
              type="button"
              disabled={!canEnterArena(state, 'arena')}
              onClick={() => onStartArena('arena')}
              className="pop-btn w-full py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 font-black text-xs shadow"
            >
              {canEnterArena(state, 'arena') ? '格闘王への道に挑戦！' : 'エリア7「マホロア」クリアで解放'}
            </button>
          </div>

          {/* True Arena */}
          <div className="pop-card p-3.5 bg-gradient-to-br from-rose-950 via-purple-950 to-slate-950 border-2 border-rose-400 text-white space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-black text-rose-300">裏ボス4連戦（HP持ち越し）</div>
                <h3 className="text-base font-black">真・格闘王への道</h3>
              </div>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-500 text-white">
                制覇 {state.trueArenaClearCount}回
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {TRUE_BOSS_ORDER.map((bid) => {
                const b = BOSS_MAP[bid];
                return (
                  <div
                    key={bid}
                    className="p-2 rounded-xl bg-black/40 border border-rose-400/40 flex items-center gap-2"
                  >
                    <GameSprite
                      assetKey={b.spriteKey}
                      enemyId={b.id}
                      alt={b.name}
                      className="w-9 h-9 shrink-0"
                      fallback={<EnemyOrBossSvg spriteKey={b.spriteKey} className="w-9 h-9 shrink-0" />}
                    />
                    <div className="min-w-0">
                      <div className="text-[10px] font-black truncate">{b.name}</div>
                      <div className="text-[9px] text-rose-200 font-bold">
                        推奨 {fmtNum(b.recommendedPower)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              disabled={!canEnterArena(state, 'true_arena')}
              onClick={() => onStartArena('true_arena')}
              className="pop-btn w-full py-2.5 rounded-2xl bg-gradient-to-r from-rose-500 to-fuchsia-500 text-white font-black text-xs shadow"
            >
              {canEnterArena(state, 'true_arena')
                ? '真・格闘王への道に挑む！'
                : '「格闘王への道」クリアで解放'}
            </button>
          </div>
        </div>
      ) : null}

      {sub === 'prestige' ? (
        <div className="space-y-3">
          <div className="pop-card p-3.5 bg-gradient-to-br from-violet-100 via-pink-50 to-amber-50 border-2 border-violet-300 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold text-violet-700">転生回数: {state.prestigeCount}回</div>
                <h3 className="text-sm font-black text-slate-900">転生（プレステージ）</h3>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold text-violet-600">獲得予定</div>
                <div className="text-lg font-black text-violet-800">+{prestigeGain} 星欠片</div>
              </div>
            </div>
            <div className="text-[10px] font-bold text-slate-600 leading-relaxed">
              リセット：Lv・現在エリア進行度のみ<br />
              保持：装備・遺物・パーツ・コピー能力・お供・図鑑・実績・戦艦ハルバード
            </div>
            <button
              type="button"
              disabled={!canDoPrestige}
              onClick={onPrestige}
              className="pop-btn w-full py-2.5 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-black text-xs shadow"
            >
              {canDoPrestige
                ? `転生して星の欠片 +${prestigeGain} を獲得`
                : 'エリア3クリア または Lv18以上で解放'}
            </button>
          </div>

          <div className="space-y-2">
            {PRESTIGE_UPGRADES.map((u) => {
              const lv = state.prestigeUpgrades[u.id] ?? 0;
              const cost = getPrestigeUpgradeCost(u.id, lv);
              const maxed = lv >= u.maxLevel;
              const affordable = !maxed && state.starFragments >= cost;
              return (
                <div key={u.id} className="pop-card p-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-800">
                      {u.name} <span className="text-violet-600">Lv.{lv}/{u.maxLevel}</span>
                    </div>
                    <div className="text-[10px] font-bold text-slate-600">{u.effectPerLevelText}</div>
                    <div className="text-[9px] text-slate-500 truncate">{u.description}</div>
                  </div>
                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => onBuyPrestigeUpgrade(u.id)}
                    className="pop-btn shrink-0 px-3 py-1.5 rounded-xl bg-violet-500 text-white text-[10px] font-black"
                  >
                    {maxed ? 'MAX' : `強化 (${cost})`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
