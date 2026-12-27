import { COPY_ABILITY_MAP } from '../engine/data/copyAbilities.ts';
import { RARITY_META } from '../engine/data/items.ts';
import { HALBERD_INFO, RELIC_MAP, RELIC_PARTS } from '../engine/data/relics.ts';
import { formatDurationJa } from '../engine/time.ts';
import type { OfflineReport, Rarity } from '../engine/types.ts';
import { fmtNum } from '../utils/format.ts';

type OfflineResultModalProps = {
  report: OfflineReport;
  autoSellBelow: Rarity | 'none';
  onChangeAutoSell: (value: Rarity | 'none') => void;
  onBulkSellNow: () => void;
  onClose: () => void;
};

export function OfflineResultModal({
  report,
  autoSellBelow,
  onChangeAutoSell,
  onBulkSellNow,
  onClose,
}: OfflineResultModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-[390px] max-h-[88dvh] flex flex-col pop-card overflow-hidden anim-slide-up">
        <div className="bg-gradient-to-r from-sky-400 via-sky-500 to-cyan-400 px-4 py-3 text-white">
          <div className="text-[11px] font-bold opacity-90">おかえりなさい！</div>
          <h2 className="text-lg font-black leading-tight">
            放置探索リザルト（{formatDurationJa(report.effectiveElapsedMs)}）
          </h2>
          {report.wasClockReversed ? (
            <div className="text-[10px] mt-1 bg-rose-500/80 rounded-lg px-2 py-0.5 font-bold">
              時刻の逆行を検出したため経過時間を0秒扱いにしました
            </div>
          ) : report.wasCapped ? (
            <div className="text-[10px] mt-1 bg-amber-500/80 rounded-lg px-2 py-0.5 font-bold">
              放置上限（最大24時間以内）で計算されました
            </div>
          ) : null}
        </div>

        <div className="p-3.5 safe-scroll space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-[10px] text-amber-700 font-bold">撃破 / 戦闘</div>
              <div className="text-base font-black text-slate-800">
                {fmtNum(report.wins)} <span className="text-[10px] font-bold text-slate-500">/ {fmtNum(report.battles)}</span>
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-[10px] text-emerald-700 font-bold">獲得経験値</div>
              <div className="text-base font-black text-emerald-800">
                +{fmtNum(report.expGained)}
                {report.levelsGained > 0 ? (
                  <span className="ml-1 text-[10px] text-rose-600">Lv+{report.levelsGained}!</span>
                ) : null}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-yellow-50 border border-yellow-200">
              <div className="text-[10px] text-yellow-700 font-bold">獲得スター</div>
              <div className="text-base font-black text-amber-700">★+{fmtNum(report.starsGained)}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200">
              <div className="text-[10px] text-sky-700 font-bold">強化かけら / オーブ</div>
              <div className="text-base font-black text-sky-800">
                +{fmtNum(report.shardsGained)} <span className="text-[11px]">/ +{report.orbsGained}</span>
              </div>
            </div>
          </div>

          {report.halberdUnlocked ? (
            <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-100 to-yellow-200 border-2 border-amber-400 font-black text-amber-900">
              究極報酬「{HALBERD_INFO.name}」が解放されました！
            </div>
          ) : null}

          {report.abilitiesFound.length > 0 || report.relicsFound.length > 0 || report.partsFound.length > 0 ? (
            <div className="p-2.5 rounded-xl bg-pink-50 border border-pink-200 space-y-1">
              <div className="text-[11px] font-black text-pink-700">特別な発見！</div>
              {report.abilitiesFound.map((id) => (
                <div key={id} className="font-bold text-slate-700">
                  ・コピー能力「{COPY_ABILITY_MAP[id].name}」解放！
                </div>
              ))}
              {report.relicsFound.map((id) => (
                <div key={id} className="font-bold text-amber-700">
                  ・遺物「{RELIC_MAP[id].name}」獲得！
                </div>
              ))}
              {report.partsFound.map((id, i) => (
                <div key={`${id}-${i}`} className="font-bold text-sky-700">
                  ・パーツ「{RELIC_PARTS[id].name}」獲得！
                </div>
              ))}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-black text-slate-700">
                入手装備（{report.keptItems.length}件保持）
              </span>
              {report.autoSoldCount > 0 ? (
                <span className="text-[10px] font-bold text-slate-500">
                  自動売却 {report.autoSoldCount}件（★+{fmtNum(report.autoSoldStars)}）
                </span>
              ) : null}
            </div>
            {report.keptItems.length === 0 ? (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center text-slate-500 font-bold">
                新しく保持された装備はありません
              </div>
            ) : (
              <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
                {report.keptItems.slice(0, 12).map((item) => {
                  const rm = RARITY_META[item.rarity];
                  return (
                    <div
                      key={item.id}
                      className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 ${rm.bgClass}`}
                    >
                      <span className="font-extrabold truncate">
                        [{rm.shortLabel}] {item.name}
                      </span>
                      <span className="text-[10px] font-black shrink-0">スコア {item.score}</span>
                    </div>
                  );
                })}
                {report.keptItems.length > 12 ? (
                  <div className="text-center text-[10px] text-slate-500 font-bold">
                    ほか {report.keptItems.length - 12} 件をインベントリに追加しました
                  </div>
                ) : null}
              </div>
            )}
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <label className="text-[10px] font-black text-slate-600">
              自動売却ライン
              <select
                value={autoSellBelow}
                onChange={(e) => onChangeAutoSell(e.target.value as Rarity | 'none')}
                className="ml-2 px-2 py-1 rounded-lg border border-slate-300 bg-white font-bold text-slate-700"
              >
                <option value="none">売らない</option>
                <option value="uncommon">Common以下</option>
                <option value="rare">Uncommon以下</option>
                <option value="epic">Rare以下</option>
                <option value="legendary">Epic以下</option>
              </select>
            </label>
            <button
              type="button"
              onClick={onBulkSellNow}
              className="pop-btn px-2.5 py-1.5 rounded-xl bg-amber-100 border border-amber-300 text-amber-800 text-[10px] font-black"
            >
              今すぐ売却
            </button>
          </div>
        </div>

        <div className="p-3 border-t border-amber-100 bg-amber-50/60">
          <button
            type="button"
            onClick={onClose}
            className="pop-btn w-full py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 border-2 border-amber-600/30 text-amber-950 font-black text-sm shadow"
          >
            まとめて受け取る！
          </button>
        </div>
      </div>
    </div>
  );
}
