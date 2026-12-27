import { useState } from 'react';
import { getCompendiumProgress } from '../engine/compendium.ts';
import { ACHIEVEMENTS } from '../engine/data/achievements.ts';
import { BOSSES, ENEMIES, NORMAL_BOSS_ORDER, TRUE_BOSS_ORDER } from '../engine/data/areas.ts';
import { COMPANIONS } from '../engine/data/companions.ts';
import { COPY_ABILITIES } from '../engine/data/copyAbilities.ts';
import { RELICS } from '../engine/data/relics.ts';
import { STORY_EPISODES } from '../engine/data/stories.ts';
import { exportSaveString } from '../engine/save.ts';
import type { GameSettings, GameState, Rarity, StoryId } from '../engine/types.ts';

type CompendiumTabProps = {
  state: GameState;
  offlineReady: boolean;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onImportSave: (text: string) => { ok: boolean; message: string };
  onResetGame: () => void;
  onReplayStory: (storyId: StoryId) => void;
};

export function CompendiumTab({
  state,
  offlineReady,
  onUpdateSettings,
  onImportSave,
  onResetGame,
  onReplayStory,
}: CompendiumTabProps) {
  const [sub, setSub] = useState<'compendium' | 'story' | 'achievements' | 'settings'>('compendium');
  const [saveText, setSaveText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const prog = getCompendiumProgress(state);
  const trackedBossIds = [...NORMAL_BOSS_ORDER, ...TRUE_BOSS_ORDER];

  const handleExportCopy = async () => {
    const str = exportSaveString(state);
    setSaveText(str);
    try {
      await navigator.clipboard.writeText(str);
      setNotice('セーブ文字列をクリップボードにコピーしました！');
    } catch {
      setNotice('下に表示された文字列を全選択してコピーしてください。');
    }
  };

  const handleImport = () => {
    const res = onImportSave(saveText);
    setNotice(res.message);
    if (res.ok) {
      setSaveText('');
    }
  };

  return (
    <div className="p-3 pb-24 space-y-3">
      <div className="grid grid-cols-4 gap-1 bg-amber-100/80 p-1 rounded-2xl border border-amber-200">
        {(
          [
            ['compendium', `図鑑${prog.percent}%`],
            ['story', 'ストーリー'],
            ['achievements', `実績${state.achievements.length}`],
            ['settings', '設定・保存'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSub(id)}
            className={`pop-btn py-1.5 rounded-xl text-[10px] font-black ${
              sub === id ? 'bg-white text-emerald-700 shadow-sm border border-emerald-200' : 'text-amber-900/70'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {sub === 'compendium' ? (
        <div className="space-y-3">
          <div className="pop-card p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-black text-slate-800">
              <span>図鑑コンプリート率</span>
              <span>
                {prog.owned} / {prog.total} ({prog.percent}%)
              </span>
            </div>
            <div className="relative h-3 rounded-full bg-amber-100 overflow-hidden border border-amber-200">
              <div
                className="h-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 transition-all"
                style={{ width: `${Math.min(100, prog.percent)}%` }}
              />
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-rose-500"
                style={{ left: '80%' }}
                title="80%: 戦艦ハルバード解放ライン"
              />
            </div>
            <div className="text-[10px] font-bold text-slate-600">
              赤線（80%）達成で「戦艦ハルバード」解放！
              {state.halberdUnlocked ? '（達成済）' : ''}
            </div>
          </div>

          <div className="pop-card p-3 space-y-2 text-[10px]">
            <h4 className="text-xs font-black text-slate-800">
              モンスター ({prog.categories.enemies.owned}/{prog.categories.enemies.total})
            </h4>
            <div className="flex flex-wrap gap-1">
              {ENEMIES.map((e) => {
                const seen = state.compendium.enemies.includes(e.id);
                return (
                  <span
                    key={e.id}
                    className={`px-2 py-0.5 rounded-full font-bold border ${
                      seen ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-slate-100 border-slate-200 text-slate-400'
                    }`}
                  >
                    {seen ? e.name : '？？？'}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="pop-card p-3 space-y-2 text-[10px]">
            <h4 className="text-xs font-black text-slate-800">
              ボス・裏ボス ({prog.categories.bosses.owned}/{prog.categories.bosses.total})
            </h4>
            <div className="flex flex-wrap gap-1">
              {trackedBossIds.map((bid) => {
                const b = BOSSES.find((x) => x.id === bid)!;
                const seen = state.compendium.bosses.includes(bid);
                return (
                  <span
                    key={bid}
                    className={`px-2 py-0.5 rounded-full font-bold border ${
                      seen ? 'bg-rose-50 border-rose-300 text-rose-800' : 'bg-slate-100 border-slate-200 text-slate-400'
                    }`}
                  >
                    {seen ? b.name : '？？？'}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="pop-card p-3 space-y-2 text-[10px]">
            <h4 className="text-xs font-black text-slate-800">
              コピー能力 ({prog.categories.abilities.owned}/{prog.categories.abilities.total})
            </h4>
            <div className="flex flex-wrap gap-1">
              {COPY_ABILITIES.map((a) => {
                const seen = state.compendium.abilities.includes(a.id);
                return (
                  <span
                    key={a.id}
                    className={`px-2 py-0.5 rounded-full font-bold border ${
                      seen ? 'bg-pink-50 border-pink-300 text-pink-800' : 'bg-slate-100 border-slate-200 text-slate-400'
                    }`}
                  >
                    {seen ? a.name : '？？？'}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="pop-card p-3 space-y-2 text-[10px]">
            <h4 className="text-xs font-black text-slate-800">
              お供 ({prog.categories.companions.owned}/{prog.categories.companions.total}) / 遺物 ({prog.categories.relics.owned}/{prog.categories.relics.total})
            </h4>
            <div className="flex flex-wrap gap-1">
              {COMPANIONS.map((c) => {
                const seen = state.compendium.companions.includes(c.id);
                return (
                  <span
                    key={c.id}
                    className={`px-2 py-0.5 rounded-full font-bold border ${
                      seen ? 'bg-sky-50 border-sky-300 text-sky-800' : 'bg-slate-100 border-slate-200 text-slate-400'
                    }`}
                  >
                    {seen ? c.shortName : '？？？'}
                  </span>
                );
              })}
              {RELICS.map((r) => {
                const seen = state.compendium.relics.includes(r.id);
                return (
                  <span
                    key={r.id}
                    className={`px-2 py-0.5 rounded-full font-bold border ${
                      seen ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-slate-100 border-slate-200 text-slate-400'
                    }`}
                  >
                    {seen ? r.name : '？？？'}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {sub === 'story' ? (
        <div className="space-y-2">
          <div className="pop-card-sky p-3 flex items-center justify-between text-xs">
            <div>
              <h3 className="font-black text-sky-950">ストーリー回想</h3>
              <div className="text-[10px] font-bold text-sky-700">
                解放済: {state.seenStories.length} / {STORY_EPISODES.length} 話
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-white border border-sky-200 text-[10px] font-black text-sky-800">
              {Math.round((state.seenStories.length / Math.max(1, STORY_EPISODES.length)) * 100)}%
            </span>
          </div>
          {STORY_EPISODES.map((ep) => {
            const seen = state.seenStories.includes(ep.id);
            return (
              <div
                key={ep.id}
                className={`pop-card p-2.5 flex items-center justify-between gap-2 ${
                  seen ? 'bg-white border-amber-300' : 'bg-slate-50 border-slate-200 opacity-70'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[9px] font-black text-amber-700">{ep.triggerLabel}</div>
                  <div className="text-xs font-black text-slate-800 truncate">
                    {seen ? ep.title : '？？？'}
                  </div>
                  <div className="text-[10px] font-bold text-slate-500 truncate">
                    {seen ? ep.subtitle : '冒険を進めると解放'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!seen}
                  onClick={() => onReplayStory(ep.id)}
                  className="pop-btn shrink-0 px-3 py-1.5 rounded-xl bg-amber-400 border border-amber-600/30 text-amber-950 text-[11px] font-black"
                >
                  再生 ▶
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      {sub === 'achievements' ? (
        <div className="space-y-2">
          {ACHIEVEMENTS.map((ach) => {
            const done = state.achievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`pop-card p-2.5 flex items-center justify-between gap-2 ${
                  done ? 'border-amber-400 bg-amber-50/80' : 'opacity-65 bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-800">
                    {done ? '★ ' : '・'}
                    {ach.name}
                  </div>
                  <div className="text-[10px] font-bold text-slate-600">{ach.description}</div>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded-full bg-white border border-amber-200 text-[9px] font-black text-amber-800">
                  {ach.buffText}
                </span>
              </div>
            );
          })}
        </div>
      ) : null}

      {sub === 'settings' ? (
        <div className="space-y-3 text-xs">
          {/* Save backup export / import */}
          <div className="pop-card p-3 space-y-2">
            <h3 className="text-xs font-black text-slate-800">セーブデータ二重保護（コピー / 復元）</h3>
            <p className="text-[10px] font-bold text-slate-600">
              自動保存は30秒ごと＋操作直後に実行中。機内モードでも安心できるよう、メモアプリ等に文字列バックアップを取っておけます。
            </p>
            <div className="flex gap-2">
              <button
                id="btn-export-save"
                type="button"
                onClick={handleExportCopy}
                className="pop-btn flex-1 py-2 rounded-xl bg-sky-500 text-white font-black text-[11px]"
              >
                セーブ文字列を書き出し・コピー
              </button>
              <button
                id="btn-import-save"
                type="button"
                onClick={handleImport}
                className="pop-btn px-3 py-2 rounded-xl bg-emerald-500 text-white font-black text-[11px]"
              >
                復元
              </button>
            </div>
            <textarea
              id="textarea-save-data"
              value={saveText}
              onChange={(e) => setSaveText(e.target.value)}
              placeholder="HS1:... のセーブ文字列をここに貼り付けて「復元」"
              rows={3}
              className="w-full p-2 rounded-xl border border-slate-300 bg-slate-50 font-mono text-[10px] text-slate-700"
            />
            {notice ? (
              <div className="p-2 rounded-xl bg-amber-50 border border-amber-300 text-[10px] font-black text-amber-900">
                {notice}
              </div>
            ) : null}
          </div>

          {/* Sound & Game settings */}
          <div className="pop-card p-3 space-y-2.5">
            <h3 className="text-xs font-black text-slate-800">サウンド・快適設定</h3>
            <div className="flex items-center justify-between">
              <span className="font-bold">サウンド全体</span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ soundEnabled: !state.settings.soundEnabled })}
                className={`pop-btn px-3 py-1 rounded-xl font-black border ${
                  state.settings.soundEnabled
                    ? 'bg-emerald-500 text-white border-emerald-600'
                    : 'bg-slate-200 text-slate-600 border-slate-300'
                }`}
              >
                {state.settings.soundEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-bold">BGM再生</span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ bgmEnabled: !state.settings.bgmEnabled })}
                className={`pop-btn px-3 py-1 rounded-xl font-black border ${
                  state.settings.bgmEnabled
                    ? 'bg-sky-500 text-white border-sky-600'
                    : 'bg-slate-200 text-slate-600 border-slate-300'
                }`}
              >
                {state.settings.bgmEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <label className="block font-bold">
              BGM音量: {Math.round(state.settings.bgmVolume * 100)}%
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={state.settings.bgmVolume}
                onChange={(e) => onUpdateSettings({ bgmVolume: Number(e.target.value) })}
                className="w-full accent-sky-500"
              />
            </label>
            <label className="block font-bold">
              SE音量: {Math.round(state.settings.seVolume * 100)}%
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={state.settings.seVolume}
                onChange={(e) => onUpdateSettings({ seVolume: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold">既読ストーリーを自動スキップ</span>
              <button
                id="btn-toggle-autoskip-story"
                type="button"
                onClick={() =>
                  onUpdateSettings({ autoSkipSeenStories: !state.settings.autoSkipSeenStories })
                }
                className={`pop-btn px-3 py-1 rounded-xl font-black border shrink-0 ${
                  state.settings.autoSkipSeenStories
                    ? 'bg-amber-400 text-amber-950 border-amber-500'
                    : 'bg-slate-200 text-slate-600 border-slate-300'
                }`}
              >
                {state.settings.autoSkipSeenStories ? 'ON' : 'OFF'}
              </button>
            </div>
            <label className="flex items-center justify-between font-bold">
              <span>放置・獲得装備の自動分解</span>
              <select
                value={state.settings.autoSellBelow}
                onChange={(e) => onUpdateSettings({ autoSellBelow: e.target.value as Rarity | 'none' })}
                className="px-2 py-1 rounded-xl border border-slate-300 bg-white font-bold"
              >
                <option value="none">売らない</option>
                <option value="uncommon">Common以下</option>
                <option value="rare">Uncommon以下</option>
                <option value="epic">Rare以下</option>
                <option value="legendary">Epic以下</option>
              </select>
            </label>
          </div>

          {/* Offline status & asset replacement info */}
          <div className="pop-card-sky p-3 space-y-1 text-[10px] font-bold text-sky-900">
            <div>オフラインキャッシュ状態: {offlineReady ? '準備完了（機内モードOK）' : '読み込み中 / 未登録'}</div>
            <div>最終保存時刻（UTC）: {new Date(state.lastSavedAt).toISOString()}</div>
            <div>画像差し替え: public/assets/ に指定名PNGを置くと自動反映されます（未配置時はSVG表示）。</div>
          </div>

          {/* Reset */}
          <div className="pop-card p-3 space-y-2 border-rose-200">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="pop-btn w-full py-2 rounded-xl bg-rose-50 border border-rose-300 text-rose-700 font-black"
              >
                セーブデータを初期化する
              </button>
            ) : (
              <div className="space-y-2">
                <div className="text-[11px] font-black text-rose-700">
                  本当に初期化しますか？（戻せません）
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="pop-btn flex-1 py-2 rounded-xl bg-slate-200 text-slate-700 font-black"
                  >
                    やめる
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetGame();
                    }}
                    className="pop-btn flex-1 py-2 rounded-xl bg-rose-600 text-white font-black"
                  >
                    初期化する
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
