import { useMemo, useState } from 'react';
import { previewSmartDismantle } from '../engine/actions.ts';
import { RARITY_META } from '../engine/data/items.ts';
import {
  RARITY_ORDER,
  type AreaId,
  type GameState,
  type Rarity,
  type SmartDismantleFilter,
} from '../engine/types.ts';
import { fmtNum } from '../utils/format.ts';

type SmartDismantleModalProps = {
  state: GameState;
  onExecute: (filter: SmartDismantleFilter) => void;
  onClose: () => void;
};

function defaultMaxRarityFromSetting(setting: Rarity | 'none'): Rarity | 'none' {
  if (setting === 'none') return 'none';
  const idx = RARITY_ORDER.indexOf(setting);
  if (idx <= 0) return 'none';
  return RARITY_ORDER[idx - 1];
}

export function SmartDismantleModal({ state, onExecute, onClose }: SmartDismantleModalProps) {
  const [lowerScore, setLowerScore] = useState(true);
  const [maxRarity, setMaxRarity] = useState<Rarity | 'none'>(() =>
    defaultMaxRarityFromSetting(state.settings.autoSellBelow),
  );
  const [olderThanArea, setOlderThanArea] = useState<AreaId | 'none'>(() =>
    state.currentArea === 1 ? 'none' : state.currentArea,
  );
  const [confirming, setConfirming] = useState(false);

  const filter: SmartDismantleFilter = useMemo(
    () => ({
      lowerScoreThanEquipped: lowerScore,
      maxRarity,
      olderThanArea,
    }),
    [lowerScore, maxRarity, olderThanArea],
  );

  const preview = useMemo(() => previewSmartDismantle(state, filter), [state, filter]);

  const updateFilter = (fn: () => void) => {
    setConfirming(false);
    fn();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-2">
      <div className="w-full max-w-[400px] max-h-[86dvh] flex flex-col pop-card overflow-hidden anim-slide-up">
        {/* Header */}
        <div className="shrink-0 px-4 py-3 bg-gradient-to-r from-amber-300 via-orange-200 to-rose-200 border-b-2 border-orange-300 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
              <ellipse cx="20" cy="34" rx="14" ry="3.5" fill="rgba(15,23,42,0.2)" />
              <path d="M8,18 H32 V27 Q32,33 20,33 Q8,33 8,27 Z" fill="#475569" stroke="#0f172a" strokeWidth="2.2" />
              <rect x="6" y="15" width="28" height="4.5" rx="2" fill="#94a3b8" stroke="#0f172a" strokeWidth="2" />
              <ellipse cx="20" cy="15" rx="11" ry="2.6" fill="#f97316" />
              <path d="M15,11 Q17,7 15,4" fill="none" stroke="#fff7ed" strokeWidth="2" strokeLinecap="round" />
              <path d="M21,11 Q23,6 21,3" fill="none" stroke="#fff7ed" strokeWidth="2" strokeLinecap="round" />
              <path d="M26,12 Q28,8 26,5" fill="none" stroke="#fff7ed" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <div className="min-w-0">
              <div className="text-[10px] font-black text-rose-800">賢い一括分解</div>
              <h3 className="text-sm font-black text-slate-900 truncate">
                コックカワサキの鍋で一括煮込み
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pop-btn shrink-0 w-8 h-8 rounded-full bg-white/90 border border-orange-300 text-slate-700 font-black"
          >
            ✕
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 min-h-0 p-3.5 safe-scroll space-y-3 text-xs">
          <p className="text-[11px] font-bold text-slate-600 leading-relaxed">
            選んだ条件のどれかに当てはまる不要装備をまとめて煮込んで素材にします。
            <span className="text-amber-700 font-black">ロック中・装備中のアイテムは絶対に除外</span>されます。
          </p>

          {/* Condition A */}
          <label className="flex items-start gap-2.5 p-2.5 rounded-2xl bg-sky-50 border-2 border-sky-200 cursor-pointer">
            <input
              type="checkbox"
              checked={lowerScore}
              onChange={(e) => updateFilter(() => setLowerScore(e.target.checked))}
              className="mt-0.5 w-4 h-4 accent-sky-600 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-black text-slate-800">a) 装備中より総合スコアが低い装備</div>
              <div className="text-[10px] font-bold text-sky-700">
                序盤に拾った弱いSSR/UR装備もスッキリ整理できます
              </div>
            </div>
          </label>

          {/* Condition B */}
          <div className="p-2.5 rounded-2xl bg-amber-50 border-2 border-amber-200 space-y-1.5">
            <div className="font-black text-slate-800">b) 指定レアリティ以下を一括分解</div>
            <select
              value={maxRarity}
              onChange={(e) => updateFilter(() => setMaxRarity(e.target.value as Rarity | 'none'))}
              className="w-full px-3 py-2 rounded-xl border-2 border-amber-300 bg-white font-black text-slate-800 text-xs"
              aria-label="指定レアリティ以下"
            >
              <option value="none">指定しない（OFF）</option>
              {RARITY_ORDER.map((r) => (
                <option key={r} value={r}>
                  {RARITY_META[r].shortLabel}（{RARITY_META[r].label}）以下
                </option>
              ))}
            </select>
          </div>

          {/* Condition C */}
          <div className="p-2.5 rounded-2xl bg-emerald-50 border-2 border-emerald-200 space-y-1.5">
            <div className="font-black text-slate-800">c) 選択エリアより古いエリア産の弱い装備</div>
            <select
              value={String(olderThanArea)}
              onChange={(e) => {
                const v = e.target.value;
                updateFilter(() =>
                  setOlderThanArea(v === 'none' ? 'none' : v === 'infinite' ? 'infinite' : (Number(v) as AreaId)),
                );
              }}
              className="w-full px-3 py-2 rounded-xl border-2 border-emerald-300 bg-white font-black text-slate-800 text-xs"
              aria-label="基準エリア"
            >
              <option value="none">指定しない（OFF）</option>
              <option value="2">エリア2 より古い（エリア1産）</option>
              <option value="3">エリア3 より古い（エリア1〜2産）</option>
              <option value="4">エリア4 より古い（エリア1〜3産）</option>
              <option value="5">エリア5 より古い（エリア1〜4産）</option>
              <option value="6">エリア6 より古い（エリア1〜5産）</option>
              <option value="7">エリア7 より古い（エリア1〜6産）</option>
              <option value="infinite">無限ダンジョンより古い（通常エリア産）</option>
            </select>
            <div className="text-[10px] font-bold text-emerald-700">
              ※ 装備中よりスコアが低い（未装備枠は同部位最高値未満）装備のみ対象
            </div>
          </div>

          {/* Live Preview */}
          <div className="rounded-2xl p-3 bg-gradient-to-br from-orange-50 to-amber-100 border-2 border-orange-300 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-black text-slate-800">煮込み対象プレビュー</span>
              <span className="px-2 py-0.5 rounded-full bg-orange-500 text-white text-[11px] font-black">
                対象 {preview.count} 件
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="p-2 rounded-xl bg-white/90 border border-amber-200">
                <div className="text-[10px] font-bold text-amber-700">獲得スター</div>
                <div className="text-sm font-black text-amber-900">★ +{fmtNum(preview.stars)}</div>
              </div>
              <div className="p-2 rounded-xl bg-white/90 border border-sky-200">
                <div className="text-[10px] font-bold text-sky-700">強化のかけら</div>
                <div className="text-sm font-black text-sky-900">+{fmtNum(preview.shards)}</div>
              </div>
            </div>
            {preview.count > 0 ? (
              <div className="flex flex-wrap gap-1">
                {RARITY_ORDER.filter((r) => (preview.byRarity[r] ?? 0) > 0).map((r) => (
                  <span
                    key={r}
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${RARITY_META[r].bgClass}`}
                  >
                    {RARITY_META[r].shortLabel}: {preview.byRarity[r]}件
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-[11px] font-bold text-slate-500 text-center">
                現在の条件に一致する分解対象はありません
              </div>
            )}
          </div>

          {/* Explicit Confirmation Message */}
          {confirming && preview.count > 0 ? (
            <div className="p-3 rounded-2xl bg-rose-50 border-2 border-rose-400 text-rose-900 font-black text-[11px] leading-relaxed">
              対象{preview.count}件を分解して素材（★+{fmtNum(preview.stars)} / かけら+{fmtNum(preview.shards)}）を獲得します。よろしいですか？
            </div>
          ) : null}
        </div>

        {/* Sticky Footer */}
        <div
          className="shrink-0 p-3 border-t-2 border-orange-200 bg-orange-50/95 flex items-center gap-2"
          style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}
        >
          {!confirming ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="pop-btn min-h-[44px] px-4 rounded-2xl bg-white border-2 border-slate-300 text-slate-700 text-xs font-black"
              >
                閉じる
              </button>
              <button
                type="button"
                disabled={preview.count === 0}
                onClick={() => setConfirming(true)}
                className="pop-btn min-h-[44px] flex-1 rounded-2xl bg-gradient-to-r from-orange-500 to-rose-500 border-2 border-rose-700/30 text-white text-xs font-black shadow"
              >
                🍲 対象{preview.count}件を確認して煮込む
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="pop-btn min-h-[44px] px-4 rounded-2xl bg-slate-200 border-2 border-slate-300 text-slate-700 text-xs font-black"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={() => {
                  onExecute(filter);
                  setConfirming(false);
                  onClose();
                }}
                className="pop-btn min-h-[44px] flex-1 rounded-2xl bg-gradient-to-r from-rose-600 to-orange-500 border-2 border-rose-800/40 text-white text-sm font-black shadow"
              >
                実行する！（分解）
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
