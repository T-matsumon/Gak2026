import { useMemo, useState } from 'react';
import { previewSmartDismantle } from '../engine/actions.ts';
import { RARITY_META, SLOT_LABEL_JA } from '../engine/data/items.ts';
import { RELIC_MAP } from '../engine/data/relics.ts';
import type {
  ComputedStats,
  EquipSlot,
  EquipmentItem,
  GameState,
  Rarity,
  SmartDismantleFilter,
} from '../engine/types.ts';
import { fmtNum, fmtPct } from '../utils/format.ts';
import { RelicSvg, SlotIconSvg } from './art/ItemRelicSvgs.tsx';
import { ItemDetailModal } from './ItemDetailModal.tsx';
import { SmartDismantleModal } from './SmartDismantleModal.tsx';

type GearTabProps = {
  state: GameState;
  stats: ComputedStats;
  onEquipItem: (itemId: string) => void;
  onEnhanceItem: (itemId: string, steps: number) => void;
  onRerollItem: (itemId: string, lockedAffixId?: string) => void;
  onToggleLock: (itemId: string) => void;
  onSellItem: (itemId: string) => void;
  onSmartDismantle: (filter: SmartDismantleFilter) => void;
  onChangeAutoSell: (value: Rarity | 'none') => void;
  onEquipRelic: (slotIndex: 0 | 1, relicId: GameState['equipped']['relics'][0]) => void;
};

export function GearTab({
  state,
  stats,
  onEquipItem,
  onEnhanceItem,
  onRerollItem,
  onToggleLock,
  onSellItem,
  onSmartDismantle,
  onChangeAutoSell,
  onEquipRelic,
}: GearTabProps) {
  const [slotFilter, setSlotFilter] = useState<EquipSlot | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pickingRelicSlot, setPickingRelicSlot] = useState<0 | 1 | null>(null);
  const [potOpen, setPotOpen] = useState(false);

  const weakerCount = useMemo(
    () =>
      previewSmartDismantle(state, {
        lowerScoreThanEquipped: true,
        maxRarity: 'none',
        olderThanArea: 'none',
      }).count,
    [state],
  );

  const selectedItem =
    selectedId
      ? state.equipped.weapon?.id === selectedId
        ? state.equipped.weapon
        : state.equipped.armor?.id === selectedId
          ? state.equipped.armor
          : state.equipped.accessory?.id === selectedId
            ? state.equipped.accessory
            : state.inventory.find((i) => i.id === selectedId) ?? null
      : null;

  const isSelectedEquipped = Boolean(
    selectedItem &&
      (state.equipped.weapon?.id === selectedItem.id ||
        state.equipped.armor?.id === selectedItem.id ||
        state.equipped.accessory?.id === selectedItem.id),
  );

  const filtered = state.inventory
    .filter((i) => slotFilter === 'all' || i.slot === slotFilter)
    .sort((a, b) => b.score - a.score);

  const renderSlotCard = (slot: EquipSlot, item: EquipmentItem | null) => {
    const rm = item ? RARITY_META[item.rarity] : null;
    return (
      <button
        key={slot}
        type="button"
        onClick={() => item && setSelectedId(item.id)}
        className={`pop-btn p-2 rounded-2xl border-2 flex items-center gap-2 text-left min-w-0 ${
          rm ? rm.bgClass : 'bg-slate-50 border-dashed border-slate-300'
        }`}
      >
        <div className="w-9 h-9 rounded-xl bg-white/90 border border-slate-200 flex items-center justify-center shrink-0">
          <SlotIconSvg slot={slot} color={rm?.color ?? '#94a3b8'} className="w-6 h-6" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[9px] font-black opacity-75">{SLOT_LABEL_JA[slot]}</div>
          <div className="text-[11px] font-black truncate">
            {item ? `${item.name}${item.enhance > 0 ? ` +${item.enhance}` : ''}` : '未装備'}
          </div>
          {item ? (
            <div className="text-[9px] font-bold opacity-80">スコア {item.score}</div>
          ) : null}
        </div>
      </button>
    );
  };

  return (
    <div className="p-3 pb-24 space-y-3">
      {/* Stat Summary */}
      <div className="pop-card p-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-black text-slate-800">総合ステータス</h3>
          <span className="text-xs font-black text-amber-700">戦力 {fmtNum(stats.powerScore)}</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5 text-[10px]">
          <div className="p-1.5 rounded-xl bg-rose-50 border border-rose-200 text-center">
            <div className="font-bold text-rose-600">HP</div>
            <div className="font-black text-slate-800">{fmtNum(stats.maxHp)}</div>
          </div>
          <div className="p-1.5 rounded-xl bg-amber-50 border border-amber-200 text-center">
            <div className="font-bold text-amber-600">攻撃</div>
            <div className="font-black text-slate-800">{fmtNum(stats.atk)}</div>
          </div>
          <div className="p-1.5 rounded-xl bg-sky-50 border border-sky-200 text-center">
            <div className="font-bold text-sky-600">防御</div>
            <div className="font-black text-slate-800">{fmtNum(stats.def)}</div>
          </div>
          <div className="p-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
            <div className="font-bold text-emerald-600">速度</div>
            <div className="font-black text-slate-800">{fmtNum(stats.spd)}</div>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-1.5 mt-1.5 text-[9px] font-bold text-slate-600 text-center">
          <div>会心 {fmtPct(stats.critRate, 0)}</div>
          <div>貫通 {fmtPct(stats.armorPen, 0)}</div>
          <div>耐性 {fmtPct(stats.statusResist, 0)}</div>
          <div>drop {fmtPct(stats.dropRate, 0)}</div>
        </div>
      </div>

      {/* Equipped 5 slots (Weapon, Armor, Accessory + 2 Relics) */}
      <div className="pop-card p-3 space-y-2">
        <h3 className="text-xs font-black text-slate-800">装備中（武器 / 防具 / アクセ / 遺物2枠）</h3>
        <div className="grid grid-cols-1 gap-1.5">
          {renderSlotCard('weapon', state.equipped.weapon)}
          {renderSlotCard('armor', state.equipped.armor)}
          {renderSlotCard('accessory', state.equipped.accessory)}
        </div>
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          {([0, 1] as const).map((slotIdx) => {
            const rid = state.equipped.relics[slotIdx];
            const def = rid ? RELIC_MAP[rid] : null;
            return (
              <button
                key={slotIdx}
                type="button"
                onClick={() => setPickingRelicSlot(slotIdx)}
                className={`pop-btn p-2 rounded-2xl border-2 flex items-center gap-2 text-left min-w-0 ${
                  def ? 'bg-amber-50 border-amber-400' : 'bg-slate-50 border-dashed border-slate-300'
                }`}
              >
                {def ? (
                  <RelicSvg id={def.id} className="w-8 h-8 shrink-0" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-black text-slate-500 shrink-0">
                    +
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-[9px] font-black text-amber-700">遺物枠 {slotIdx + 1}</div>
                  <div className="text-[11px] font-black text-slate-800 truncate">
                    {def ? def.name : '選択する'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Relic Picker Modal */}
      {pickingRelicSlot !== null ? (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="w-full max-w-[380px] max-h-[80dvh] flex flex-col pop-card overflow-hidden anim-slide-up">
            <div className="shrink-0 px-4 py-3 bg-amber-100 border-b border-amber-200 flex items-center justify-between">
              <span className="font-black text-sm text-amber-950">
                遺物枠 {pickingRelicSlot + 1} を選択
              </span>
              <button
                type="button"
                onClick={() => setPickingRelicSlot(null)}
                className="w-7 h-7 rounded-full bg-white text-slate-600 font-black"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 min-h-0 p-3 safe-scroll space-y-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  onEquipRelic(pickingRelicSlot, null);
                  setPickingRelicSlot(null);
                }}
                className="pop-btn w-full p-2 rounded-xl bg-slate-100 border border-slate-300 font-black text-slate-600"
              >
                外す
              </button>
              {state.relicsOwned.length === 0 ? (
                <div className="p-4 text-center text-slate-500 font-bold">
                  まだ遺物を所持していません。探索やボス撃破で集めよう！
                </div>
              ) : (
                state.relicsOwned.map((rid) => {
                  const def = RELIC_MAP[rid];
                  const active = state.equipped.relics[pickingRelicSlot] === rid;
                  return (
                    <button
                      key={rid}
                      type="button"
                      onClick={() => {
                        onEquipRelic(pickingRelicSlot, rid);
                        setPickingRelicSlot(null);
                      }}
                      className={`pop-btn w-full p-2.5 rounded-2xl border-2 flex items-center gap-2.5 text-left ${
                        active ? 'bg-amber-50 border-amber-400' : 'bg-white border-amber-200'
                      }`}
                    >
                      <RelicSvg id={rid} className="w-10 h-10 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-black text-slate-800">{def.name}</div>
                        <div className="text-[10px] font-bold text-amber-700">{def.shortDesc}</div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Inventory & Chef Kawasaki Pot */}
      <div className="pop-card p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-black text-slate-800">
            所持装備 ({state.inventory.length}/80)
          </h3>
          <div className="flex items-center gap-1.5">
            <select
              value={state.settings.autoSellBelow}
              onChange={(e) => onChangeAutoSell(e.target.value as Rarity | 'none')}
              className="px-2 py-1.5 rounded-xl border border-slate-300 bg-white text-[10px] font-bold text-slate-700"
              aria-label="自動分解レアリティ"
            >
              <option value="none">自動分解OFF</option>
              <option value="uncommon">C以下自動</option>
              <option value="rare">UC以下自動</option>
              <option value="epic">R以下自動</option>
              <option value="legendary">SR以下自動</option>
            </select>
          </div>
        </div>

        <button
          id="btn-open-kawasaki-pot"
          type="button"
          onClick={() => setPotOpen(true)}
          className="pop-btn w-full min-h-[42px] px-3 py-2 rounded-2xl bg-gradient-to-r from-orange-400 via-amber-400 to-rose-400 border-2 border-orange-600/30 text-slate-950 text-xs font-black shadow flex items-center justify-between gap-2"
        >
          <span>🍲 コックカワサキの鍋で一括煮込み</span>
          <span className="shrink-0 px-2 py-0.5 rounded-full bg-white/90 text-rose-700 text-[10px] font-black">
            弱装備 {weakerCount}件
          </span>
        </button>

        <div className="grid grid-cols-4 gap-1 text-[10px] font-black">
          {(['all', 'weapon', 'armor', 'accessory'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setSlotFilter(f)}
              className={`pop-btn py-1.5 rounded-xl border ${
                slotFilter === f
                  ? 'bg-sky-500 text-white border-sky-600'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {f === 'all' ? 'すべて' : SLOT_LABEL_JA[f]}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs font-bold text-slate-500">
            該当する装備がありません
          </div>
        ) : (
          <div className="space-y-1.5">
            {filtered.map((item) => {
              const rm = RARITY_META[item.rarity];
              const curr = state.equipped[item.slot];
              const diff = curr ? item.score - curr.score : item.score;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`pop-btn w-full p-2.5 rounded-2xl border-2 flex items-center justify-between gap-2 text-left ${rm.bgClass}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-white/90 border border-current/15 flex items-center justify-center shrink-0">
                      <SlotIconSvg slot={item.slot} color={rm.color} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-black truncate">
                        {item.locked ? '🔒 ' : ''}[{rm.shortLabel}] {item.name}
                        {item.enhance > 0 ? ` +${item.enhance}` : ''}
                      </div>
                      <div className="text-[9px] font-bold opacity-80">
                        Lv.{item.level} / スコア {item.score}
                        {item.originArea ? ` / ${item.originArea === 'infinite' ? '無限' : `A${item.originArea}`}` : ''}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-[10px] font-black px-2 py-0.5 rounded-full bg-white/80 ${
                      diff > 0 ? 'text-emerald-600' : diff < 0 ? 'text-rose-500' : 'text-slate-500'
                    }`}
                  >
                    {diff > 0 ? `▲+${diff}` : diff < 0 ? `▼${diff}` : '±0'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selectedItem ? (
        <ItemDetailModal
          item={selectedItem}
          state={state}
          stats={stats}
          isEquipped={isSelectedEquipped}
          onEquip={onEquipItem}
          onEnhance={onEnhanceItem}
          onReroll={onRerollItem}
          onToggleLock={onToggleLock}
          onSell={onSellItem}
          onClose={() => setSelectedId(null)}
        />
      ) : null}

      {potOpen ? (
        <SmartDismantleModal
          state={state}
          onExecute={onSmartDismantle}
          onClose={() => setPotOpen(false)}
        />
      ) : null}
    </div>
  );
}
