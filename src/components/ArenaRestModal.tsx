import { BOSS_MAP } from '../engine/data/areas.ts';
import type { ArenaState } from '../engine/types.ts';
import { fmtNum } from '../utils/format.ts';
import { TomatoSvg } from './art/ItemRelicSvgs.tsx';

type ArenaRestModalProps = {
  arena: ArenaState;
  onEatTomato: (index: number) => void;
  onNextBoss: () => void;
  onAbandon: () => void;
};

export function ArenaRestModal({
  arena,
  onEatTomato,
  onNextBoss,
  onAbandon,
}: ArenaRestModalProps) {
  const nextBossId = arena.bossOrder[arena.currentIndex];
  const nextBoss = nextBossId ? BOSS_MAP[nextBossId] : null;
  const hpPct = Math.max(0, Math.min(100, (arena.currentHp / Math.max(1, arena.maxHp)) * 100));

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-[390px] pop-card overflow-hidden anim-slide-up">
        <div
          className={`px-4 py-3 text-white ${
            arena.mode === 'true_arena'
              ? 'bg-gradient-to-r from-rose-700 to-purple-800'
              : 'bg-gradient-to-r from-indigo-600 to-sky-600'
          }`}
        >
          <div className="text-[10px] font-bold opacity-90">
            {arena.mode === 'true_arena' ? '真・格闘王への道' : '格闘王への道'} 休憩所
          </div>
          <h2 className="text-base font-black">
            {arena.wins} / {arena.bossOrder.length} 勝利！
          </h2>
        </div>

        <div className="p-4 space-y-3 text-xs">
          <div>
            <div className="flex justify-between font-black text-slate-700 mb-1">
              <span>現在の残りHP</span>
              <span>
                {fmtNum(arena.currentHp)} / {fmtNum(arena.maxHp)}
              </span>
            </div>
            <div className="h-3 rounded-full bg-slate-200 overflow-hidden border border-slate-300">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-green-500 transition-all duration-300"
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-black text-slate-700">
              休憩所のトマト（マキシムトマト使用後は普通のトマトに変化！）
            </div>
            <div className={`grid gap-2 ${arena.tomatoes.length === 5 ? 'grid-cols-5' : 'grid-cols-3'}`}>
              {arena.tomatoes.map((slot, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={slot === 'empty' || arena.currentHp >= arena.maxHp}
                  onClick={() => onEatTomato(idx)}
                  className={`pop-btn p-2 rounded-2xl border-2 flex flex-col items-center ${
                    slot === 'maxim'
                      ? 'bg-amber-50 border-amber-400'
                      : slot === 'normal'
                        ? 'bg-rose-50 border-rose-300'
                        : 'bg-slate-100 border-slate-200 opacity-60'
                  }`}
                >
                  <TomatoSvg slot={slot} className="w-10 h-10" />
                  <span className="text-[9px] font-black mt-0.5 text-slate-700">
                    {slot === 'maxim' ? '全回復' : slot === 'normal' ? '小回復' : '消費済'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {nextBoss ? (
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[10px] font-bold text-slate-500">次の対戦相手</div>
              <div className="text-sm font-black text-slate-800">{nextBoss.name}</div>
              <div className="text-[10px] text-slate-600 font-bold">{nextBoss.gimmick.signatureMove}</div>
            </div>
          ) : null}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onAbandon}
              className="pop-btn px-3 py-2.5 rounded-2xl bg-slate-200 text-slate-700 font-black"
            >
              リタイア
            </button>
            <button
              type="button"
              onClick={onNextBoss}
              className="pop-btn flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-500 text-white font-black shadow"
            >
              次のボスへ挑戦！
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
