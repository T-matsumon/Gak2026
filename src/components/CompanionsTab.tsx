import { useState } from 'react';
import { canCraftRelic } from '../engine/actions.ts';
import { COMPANIONS } from '../engine/data/companions.ts';
import {
  COPY_ABILITIES,
  MAX_ABILITY_LEVEL,
  getAbilityUpgradeCost,
  isAbilityAwakened,
} from '../engine/data/copyAbilities.ts';
import { HALBERD_INFO, RELICS, RELIC_PARTS } from '../engine/data/relics.ts';
import { getCompendiumProgress } from '../engine/compendium.ts';
import type { CompanionId, CopyAbilityId, GameState, RelicPartId } from '../engine/types.ts';
import { fmtNum } from '../utils/format.ts';
import { CompanionSvg, HeroSvg } from './art/CharacterSvgs.tsx';
import { GameSprite } from './art/GameSprite.tsx';
import { HalberdSvg, RelicPartSvg, RelicSvg } from './art/ItemRelicSvgs.tsx';

type CompanionsTabProps = {
  state: GameState;
  onEquipAbility: (id: CopyAbilityId) => void;
  onUpgradeAbility: (id: CopyAbilityId) => void;
  onToggleCompanion: (id: CompanionId) => void;
  onCraftRelic: (id: 'dragoon' | 'hydra') => void;
};

export function CompanionsTab({
  state,
  onEquipAbility,
  onUpgradeAbility,
  onToggleCompanion,
  onCraftRelic,
}: CompanionsTabProps) {
  const [sub, setSub] = useState<'abilities' | 'companions' | 'relics'>('abilities');
  const compProg = getCompendiumProgress(state);

  return (
    <div className="p-3 space-y-3">
      {/* Sub-tab switch */}
      <div className="grid grid-cols-3 gap-1.5 bg-amber-100/80 p-1 rounded-2xl border border-amber-200">
        {(
          [
            ['abilities', 'コピー能力 (17)'],
            ['companions', 'お供編成 (2枠)'],
            ['relics', '遺物・合成'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSub(id)}
            className={`pop-btn py-1.5 rounded-xl text-[10px] font-black ${
              sub === id ? 'bg-white text-sky-700 shadow-sm border border-sky-200' : 'text-amber-900/70'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {sub === 'abilities' ? (
        <div className="space-y-2">
          {COPY_ABILITIES.map((ab) => {
            const st = state.abilities[ab.id];
            const unlocked = Boolean(st?.unlocked);
            const lv = st?.level ?? 1;
            const equipped = state.equippedAbility === ab.id;
            const awakened = isAbilityAwakened(ab.id, lv);
            const cost = getAbilityUpgradeCost(lv, ab.isSupreme);
            const canUp = unlocked && lv < MAX_ABILITY_LEVEL && state.stars >= cost.stars && state.upgradeShards >= cost.shards;
            return (
              <div
                key={ab.id}
                className={`pop-card p-2.5 flex items-center gap-2.5 ${
                  equipped
                    ? 'border-sky-400 bg-sky-50/90'
                    : ab.isSupreme
                      ? 'border-amber-400 bg-amber-50/90'
                      : !unlocked
                        ? 'opacity-65 bg-slate-50'
                        : ''
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-white border border-amber-200 flex items-center justify-center shrink-0">
                  <HeroSvg abilityId={ab.id} awakened={awakened} className="w-11 h-11" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-slate-800">{ab.name}</span>
                    {ab.isSupreme ? (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-400 text-amber-950 font-black">上位</span>
                    ) : null}
                    {awakened ? (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-purple-500 text-white font-black">覚醒!</span>
                    ) : null}
                    <span className="text-[10px] font-black text-sky-700 ml-auto">
                      {unlocked ? `Lv.${lv}/${MAX_ABILITY_LEVEL}` : '未解放'}
                    </span>
                  </div>
                  <div className="text-[10px] font-bold text-slate-600 line-clamp-2 mt-0.5">
                    {unlocked ? ab.description : ab.unlockCondition}
                  </div>
                  {ab.isSleeper && unlocked && !awakened ? (
                    <div className="mt-1 h-1.5 rounded-full bg-blue-100 overflow-hidden">
                      <div className="h-full bg-blue-500" style={{ width: `${(lv / MAX_ABILITY_LEVEL) * 100}%` }} />
                    </div>
                  ) : null}
                  {unlocked ? (
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <button
                        type="button"
                        disabled={equipped}
                        onClick={() => onEquipAbility(ab.id)}
                        className={`pop-btn px-2.5 py-1 rounded-xl text-[10px] font-black border ${
                          equipped
                            ? 'bg-emerald-100 border-emerald-300 text-emerald-700'
                            : 'bg-sky-500 border-sky-600 text-white'
                        }`}
                      >
                        {equipped ? '装備中' : 'セット'}
                      </button>
                      <button
                        type="button"
                        disabled={!canUp}
                        onClick={() => onUpgradeAbility(ab.id)}
                        className="pop-btn px-2.5 py-1 rounded-xl text-[10px] font-black bg-amber-400 border border-amber-600/30 text-amber-950"
                      >
                        {lv >= MAX_ABILITY_LEVEL
                          ? 'MAX'
                          : `強化 ★${fmtNum(cost.stars)} / かけら${fmtNum(cost.shards)}`}
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {sub === 'companions' ? (
        <div className="space-y-2">
          <div className="pop-card-sky px-3 py-2 text-[11px] font-black text-sky-900">
            編成中：{state.equippedCompanions.length} / 2 体（タップで入替）
          </div>
          {COMPANIONS.map((c) => {
            const unlocked = state.companions[c.id];
            const equipped = state.equippedCompanions.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onToggleCompanion(c.id)}
                className={`pop-btn w-full pop-card p-3 flex items-center gap-3 text-left ${
                  equipped
                    ? 'border-pink-400 bg-pink-50/90'
                    : !unlocked
                      ? 'opacity-60 bg-slate-50'
                      : ''
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-white border border-amber-200 flex items-center justify-center shrink-0">
                  <GameSprite
                    assetKey={c.spriteKey}
                    alt={c.name}
                    className="w-12 h-12"
                    fallback={<CompanionSvg id={c.id} className="w-12 h-12" />}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-slate-800">{c.name}</span>
                    {equipped ? (
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-pink-500 text-white font-black">
                        編成中
                      </span>
                    ) : !unlocked ? (
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 font-black">
                        未解放
                      </span>
                    ) : null}
                  </div>
                  <div className="text-[10px] font-black text-sky-700">{c.role}</div>
                  <div className="text-[10px] font-bold text-slate-600 mt-0.5">
                    {unlocked ? c.description : `解放条件: ${c.unlockCondition}`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : null}

      {sub === 'relics' ? (
        <div className="space-y-3">
          {/* Ultimate Reward: Halberd */}
          <div
            className={`pop-card p-3 border-2 ${
              state.halberdUnlocked
                ? 'bg-gradient-to-r from-amber-50 to-yellow-100 border-amber-400 anim-glow'
                : 'bg-slate-50 border-slate-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <GameSprite
                assetKey="reward_halberd"
                alt="戦艦ハルバード"
                className="w-20 h-12 shrink-0"
                fallback={<HalberdSvg className="w-20 h-12" />}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900">{HALBERD_INFO.name}</span>
                  <span
                    className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                      state.halberdUnlocked
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {state.halberdUnlocked ? '出撃中！' : `${compProg.percent}% / 80%`}
                  </span>
                </div>
                <div className="text-[10px] font-bold text-slate-600 mt-0.5">
                  {state.halberdUnlocked ? HALBERD_INFO.description : HALBERD_INFO.unlockText}
                </div>
              </div>
            </div>
          </div>

          {/* 3-Part Crafting: Dragoon & Hydra */}
          {(['dragoon', 'hydra'] as const).map((target) => {
            const owned = state.relicsOwned.includes(target);
            const craftable = canCraftRelic(state, target);
            const partIds: RelicPartId[] =
              target === 'dragoon'
                ? ['dragoon_a', 'dragoon_b', 'dragoon_c']
                : ['hydra_a', 'hydra_b', 'hydra_c'];
            return (
              <div key={target} className="pop-card p-3 space-y-2">
                <div className="flex items-center gap-2.5">
                  <RelicSvg id={target} className="w-11 h-11 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-black text-slate-800">
                      {target === 'dragoon' ? 'ドラグーン（超速度・2回行動）' : 'ハイドラ（超火力・貫通＆バリア破壊）'}
                    </div>
                    <div className="text-[10px] font-bold text-slate-500">
                      3つのパーツA/B/Cを集めて合成！
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!craftable}
                    onClick={() => onCraftRelic(target)}
                    className={`pop-btn px-3 py-1.5 rounded-xl text-[11px] font-black shrink-0 ${
                      owned
                        ? 'bg-emerald-100 border border-emerald-300 text-emerald-700'
                        : 'bg-gradient-to-r from-amber-400 to-orange-400 text-amber-950 border border-amber-600/30'
                    }`}
                  >
                    {owned ? '完成済' : '合成！'}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {partIds.map((pid) => {
                    const count = state.relicParts[pid] ?? 0;
                    return (
                      <div
                        key={pid}
                        className={`p-1.5 rounded-xl border flex flex-col items-center ${
                          count > 0 ? 'bg-sky-50 border-sky-300' : 'bg-slate-50 border-slate-200 opacity-60'
                        }`}
                      >
                        <RelicPartSvg id={pid} className="w-7 h-7" />
                        <span className="text-[9px] font-black text-slate-700 mt-0.5 text-center leading-tight">
                          {RELIC_PARTS[pid].letter}パーツ: {count}個
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* All Relics List */}
          <div className="pop-card p-3 space-y-2">
            <h3 className="text-xs font-black text-slate-800">
              遺物コレクション ({state.relicsOwned.length} / {RELICS.length})
            </h3>
            <div className="grid grid-cols-1 gap-1.5">
              {RELICS.map((r) => {
                const owned = state.relicsOwned.includes(r.id);
                return (
                  <div
                    key={r.id}
                    className={`p-2 rounded-2xl border flex items-center gap-2.5 ${
                      owned ? 'bg-amber-50/70 border-amber-300' : 'bg-slate-50 border-slate-200 opacity-60'
                    }`}
                  >
                    <RelicSvg id={r.id} className="w-9 h-9 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-black text-slate-800">
                        {r.name} {owned ? '✓' : ''}
                      </div>
                      <div className="text-[9px] font-bold text-amber-700">{r.shortDesc}</div>
                      <div className="text-[9px] text-slate-500 truncate">{r.source}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
