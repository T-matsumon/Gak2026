import { getRequiredExp } from '../engine/stats.ts';
import type { ComputedStats, GameState } from '../engine/types.ts';
import { fmtNum } from '../utils/format.ts';

type TopBarProps = {
  state: GameState;
  stats: ComputedStats;
  offlineReady: boolean;
  onToggleSound: () => void;
};

export function TopBar({ state, stats, offlineReady, onToggleSound }: TopBarProps) {
  const reqExp = getRequiredExp(state.level);
  const expPct = Math.min(100, Math.max(0, (state.exp / Math.max(1, reqExp)) * 100));

  return (
    <header
      className="shrink-0 px-3 pb-2 border-b-2 border-amber-200/80 bg-white/85 backdrop-blur-md z-20"
      style={{ paddingTop: 'calc(var(--safe-top) + 8px)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="shrink-0 w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 border-2 border-amber-600/30 flex flex-col items-center justify-center shadow-sm">
            <span className="text-[9px] font-black text-amber-950 leading-none">Lv</span>
            <span className="text-sm font-black text-amber-950 leading-none">{state.level}</span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black text-slate-800 truncate">星のハクスラ</span>
              <span
                className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${
                  offlineReady
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                    : 'bg-sky-50 text-sky-700 border-sky-200'
                }`}
              >
                {offlineReady ? 'オフラインOK' : '準備中'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <div className="w-24 h-2 rounded-full bg-amber-100 overflow-hidden border border-amber-200">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${expPct}%` }}
                />
              </div>
              <span className="text-[10px] font-extrabold text-amber-700">
                戦力 {fmtNum(stats.powerScore)}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label="サウンド切替"
          className={`pop-btn shrink-0 px-2.5 py-1.5 rounded-xl border-2 text-[11px] font-black ${
            state.settings.soundEnabled
              ? 'bg-amber-50 border-amber-300 text-amber-800'
              : 'bg-slate-100 border-slate-300 text-slate-500'
          }`}
        >
          {state.settings.soundEnabled ? '♪ ON' : '♪ OFF'}
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1.5 mt-2 text-[10px] font-extrabold">
        <div className="px-2 py-1 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
          <span className="text-amber-600">★</span>
          <span className="text-slate-800 truncate">{fmtNum(state.stars)}</span>
        </div>
        <div className="px-2 py-1 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-between">
          <span className="text-sky-600">かけら</span>
          <span className="text-slate-800 truncate">{fmtNum(state.upgradeShards)}</span>
        </div>
        <div className="px-2 py-1 rounded-xl bg-pink-50 border border-pink-200 flex items-center justify-between">
          <span className="text-pink-600">オーブ</span>
          <span className="text-slate-800 truncate">{state.rerollOrbs}</span>
        </div>
        <div className="px-2 py-1 rounded-xl bg-violet-50 border border-violet-200 flex items-center justify-between">
          <span className="text-violet-600">星欠片</span>
          <span className="text-slate-800 truncate">{fmtNum(state.starFragments)}</span>
        </div>
      </div>
    </header>
  );
}
