import { useState } from 'react';
import {
  MAX_ENHANCE,
  RARITY_META,
  SLOT_LABEL_JA,
  STAT_LABEL_JA,
  getEnhanceCost,
  getRerollCost,
} from '../engine/data/items.ts';
import { getSellValue } from '../engine/loot.ts';
import { getItemEffectiveBaseStats, getSmithDiscountMult } from '../engine/stats.ts';
import type { ComputedStats, EquipmentItem, GameState, StatKey } from '../engine/types.ts';
import { fmtNum, fmtPct } from '../utils/format.ts';
import { SlotIconSvg } from './art/ItemRelicSvgs.tsx';

type ItemDetailModalProps = {
  item: EquipmentItem;
  state: GameState;
  stats: ComputedStats;
  isEquipped: boolean;
  onEquip: (itemId: string) => void;
  onEnhance: (itemId: string, steps: number) => void;
  onReroll: (itemId: string, lockedAffixId?: string) => void;
  onToggleLock: (itemId: string) => void;
  onSell: (itemId: string) => void;
  onClose: () => void;
};

export function ItemDetailModal({
  item,
  state,
  stats,
  isEquipped,
  onEquip,
  onEnhance,
  onReroll,
  onToggleLock,
  onSell,
  onClose,
}: ItemDetailModalProps) {
  const [lockedAffixId, setLockedAffixId] = useState<string | undefined>(undefined);
  const rm = RARITY_META[item.rarity];
  const discount = getSmithDiscountMult(state);
  const enhCost = getEnhanceCost(item.enhance, item.rarity, discount);
  const rerollCost = getRerollCost(item.rarity, item.level, stats.rerollCostMult, discount, Boolean(lockedAffixId));
  const sellVal = getSellValue(item);
  const currentEquipped = state.equipped[item.slot];
  const scoreDiff = currentEquipped && !isEquipped ? item.score - currentEquipped.score : 0;
  const effBase = getItemEffectiveBaseStats(item);

  const canEnhance =
    item.enhance < MAX_ENHANCE &&
    state.stars >= enhCost.stars &&
    state.upgradeShards >= enhCost.shards;
  const canReroll =
    state.stars >= rerollCost.stars &&
    state.upgradeShards >= rerollCost.shards &&
    state.rerollOrbs >= rerollCost.orbs;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-2">
      <div className="w-full max-w-[400px] max-h-[85dvh] flex flex-col pop-card overflow-hidden anim-slide-up">
        {/* Header */}
        <div className={`shrink-0 px-4 py-3 border-b-2 flex items-center justify-between gap-2 ${rm.bgClass}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/90 border border-current/25 flex items-center justify-center shrink-0">
              <SlotIconSvg slot={item.slot} color={rm.color} className="w-7 h-7" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-black opacity-80">
                [{rm.label}] {SLOT_LABEL_JA[item.slot]} / Lv.{item.level}
              </div>
              <h3 className="text-sm font-black truncate">
                {item.name} {item.enhance > 0 ? `+${item.enhance}` : ''}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pop-btn shrink-0 w-8 h-8 rounded-full bg-white/90 border border-slate-300 text-slate-600 font-black"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Details */}
        <div className="flex-1 min-h-0 p-3.5 safe-scroll space-y-3 text-xs">
          <div className="flex items-center justify-between bg-slate-50 rounded-xl p-2.5 border border-slate-200">
            <div>
              <span className="text-[10px] font-bold text-slate-500">装備スコア</span>
              <div className="text-base font-black text-slate-800">
                {item.score}
                {!isEquipped && currentEquipped ? (
                  <span
                    className={`ml-2 text-xs font-black ${
                      scoreDiff >= 0 ? 'text-emerald-600' : 'text-rose-500'
                    }`}
                  >
                    ({scoreDiff >= 0 ? `+${scoreDiff}` : scoreDiff})
                  </span>
                ) : null}
              </div>
            </div>
            {item.originArea ? (
              <span className="px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[10px] font-bold text-sky-700">
                {item.originArea === 'infinite' ? '無限産' : `エリア${item.originArea}産`}
              </span>
            ) : null}
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-black text-slate-500">基礎ステータス</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.entries(effBase) as [StatKey, number][]).map(([k, v]) => {
                const isPct =
                  k !== 'hp' && k !== 'atk' && k !== 'def' && k !== 'spd';
                return (
                  <div
                    key={k}
                    className="px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between font-bold"
                  >
                    <span className="text-amber-800">{STAT_LABEL_JA[k]}</span>
                    <span className="font-black text-slate-800">
                      +{isPct ? fmtPct(v) : Math.round(v)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black text-slate-500">
                ランダムオプション（タップで1枠ロック）
              </span>
              {stats.rerollCostMult < 1 ? (
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 shrink-0">
                  マホロア効果: 半額！
                </span>
              ) : null}
            </div>
            {item.affixes.map((af) => {
              const selected = lockedAffixId === af.id;
              return (
                <button
                  key={af.id}
                  type="button"
                  onClick={() => setLockedAffixId(selected ? undefined : af.id)}
                  className={`pop-btn w-full px-3 py-2 rounded-xl border-2 flex items-center justify-between text-left ${
                    selected
                      ? 'bg-pink-50 border-pink-400 text-pink-900'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}
                >
                  <span className="font-extrabold">
                    {selected ? '【固定】' : ''}
                    {af.label}（{STAT_LABEL_JA[af.stat]}）
                  </span>
                  <span className="font-black text-sky-700">+{fmtPct(af.value)}</span>
                </button>
              );
            })}
          </div>

          {/* Enhance & Reroll Controls */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!canEnhance}
              onClick={() => onEnhance(item.id, 1)}
              className="pop-btn p-2.5 rounded-2xl bg-sky-500 border-2 border-sky-700/30 text-white font-black text-center"
            >
              <div>強化 +1 ({item.enhance}/{MAX_ENHANCE})</div>
              <div className="text-[9px] opacity-90 font-bold">
                ★{fmtNum(enhCost.stars)} / かけら{fmtNum(enhCost.shards)}
              </div>
            </button>
            <button
              type="button"
              disabled={!canEnhance}
              onClick={() => onEnhance(item.id, 5)}
              className="pop-btn p-2.5 rounded-2xl bg-indigo-500 border-2 border-indigo-700/30 text-white font-black text-center"
            >
              <div>まとめて +5</div>
              <div className="text-[9px] opacity-90 font-bold">所持分まで一気に強化</div>
            </button>
          </div>

          <button
            type="button"
            disabled={!canReroll}
            onClick={() => onReroll(item.id, lockedAffixId)}
            className="pop-btn w-full p-2.5 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 border-2 border-rose-700/30 text-white font-black"
          >
            <div>
              オプション再抽選（{lockedAffixId ? '1枠固定・オーブ1個消費' : '全枠リロール'}）
            </div>
            <div className="text-[9px] opacity-90 font-bold">
              ★{fmtNum(rerollCost.stars)} / かけら{fmtNum(rerollCost.shards)}
              {rerollCost.orbs > 0 ? ` / オーブ${rerollCost.orbs}` : ''}
            </div>
          </button>
        </div>

        {/* Sticky Bottom Action Bar: Lock / Dismantle / Equip always reachable */}
        <div
          className="shrink-0 p-3 border-t-2 border-amber-200 bg-amber-50/95 flex items-center gap-2"
          style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}
        >
          <button
            type="button"
            onClick={() => onToggleLock(item.id)}
            className={`pop-btn min-h-[44px] px-3 rounded-2xl border-2 text-xs font-black shrink-0 ${
              item.locked
                ? 'bg-amber-200 border-amber-500 text-amber-950'
                : 'bg-white border-slate-300 text-slate-700'
            }`}
          >
            {item.locked ? '🔒 ロック中' : '🔓 ロック'}
          </button>
          {!isEquipped ? (
            <>
              <button
                type="button"
                disabled={item.locked}
                onClick={() => {
                  onSell(item.id);
                  onClose();
                }}
                className="pop-btn min-h-[44px] px-3 rounded-2xl bg-rose-100 border-2 border-rose-300 text-rose-800 text-xs font-black shrink-0"
              >
                分解 (★{fmtNum(sellVal.stars)})
              </button>
              <button
                type="button"
                onClick={() => {
                  onEquip(item.id);
                  onClose();
                }}
                className="pop-btn min-h-[44px] flex-1 rounded-2xl bg-gradient-to-r from-emerald-400 to-green-500 border-2 border-green-700/30 text-white text-sm font-black shadow"
              >
                装備する！
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="pop-btn min-h-[44px] flex-1 rounded-2xl bg-amber-300 border-2 border-amber-500/40 text-amber-950 text-sm font-black"
            >
              閉じる
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
