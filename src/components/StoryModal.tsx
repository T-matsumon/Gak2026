import { useState } from 'react';
import type { StoryEpisode, StorySpeakerId } from '../engine/types.ts';
import { EnemyOrBossSvg } from './art/BossSvgs.tsx';
import { CompanionSvg, HeroSvg } from './art/CharacterSvgs.tsx';
import { GameSprite } from './art/GameSprite.tsx';

type StoryModalProps = {
  episode: StoryEpisode;
  onFinish: () => void;
};

function renderSpeakerPortrait(speaker: StorySpeakerId, name: string) {
  switch (speaker) {
    case 'hero':
      return (
        <GameSprite
          assetKey="hero"
          alt={name}
          className="w-20 h-20"
          fallback={<HeroSvg className="w-20 h-20" />}
        />
      );
    case 'bandana_waddle_dee':
    case 'kirby':
    case 'king_dedede':
    case 'meta_knight':
    case 'animal_friends':
    case 'magolor':
      return (
        <GameSprite
          assetKey={`companion_${speaker}`}
          alt={name}
          className="w-20 h-20"
          fallback={<CompanionSvg id={speaker} className="w-20 h-20" />}
        />
      );
    case 'whispy_woods':
    case 'kracko':
    case 'dyna_blade':
    case 'marx':
      return (
        <GameSprite
          assetKey={`boss_${speaker}`}
          enemyId={speaker}
          alt={name}
          className="w-20 h-20"
          fallback={<EnemyOrBossSvg spriteKey={`boss_${speaker}`} className="w-20 h-20" />}
        />
      );
  }
}

export function StoryModal({ episode, onFinish }: StoryModalProps) {
  const [lineIdx, setLineIdx] = useState(0);
  const line = episode.lines[Math.min(lineIdx, episode.lines.length - 1)];
  const isLast = lineIdx >= episode.lines.length - 1;
  const isRight = line.side === 'right';

  const handleNext = () => {
    if (isLast) {
      onFinish();
    } else {
      setLineIdx((i) => i + 1);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
      <div className="w-full max-w-[400px] rounded-3xl overflow-hidden border-2 border-amber-300 bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 text-white shadow-2xl anim-slide-up">
        {/* Top bar */}
        <div className="px-4 py-2.5 bg-black/40 border-b border-white/15 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-amber-300 truncate">{episode.subtitle}</div>
            <h3 className="text-sm font-black text-white truncate">{episode.title}</h3>
          </div>
          <button
            id="btn-skip-story"
            type="button"
            onClick={onFinish}
            className="pop-btn shrink-0 px-3 py-1.5 rounded-xl bg-white/15 border border-white/30 text-white text-[11px] font-black"
          >
            スキップ ⏭
          </button>
        </div>

        {/* Portrait & Speech */}
        <div className="p-4 space-y-3">
          <div className={`flex items-end gap-3 ${isRight ? 'flex-row-reverse' : 'flex-row'}`}>
            <div className="shrink-0 w-24 h-24 rounded-2xl bg-gradient-to-b from-sky-200/20 to-indigo-400/15 border-2 border-amber-200/50 flex items-center justify-center shadow-inner anim-float">
              {renderSpeakerPortrait(line.speaker, line.name)}
            </div>
            <div className="flex-1 min-w-0">
              <div className={`mb-1.5 flex ${isRight ? 'justify-end' : 'justify-start'}`}>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-300 text-amber-950 text-[10px] font-black shadow">
                  {line.name}
                </span>
              </div>
              <div className="min-h-[82px] p-3 rounded-2xl bg-white/95 text-slate-900 border-2 border-amber-200 shadow-lg text-xs font-bold leading-relaxed flex items-center">
                {line.text}
              </div>
            </div>
          </div>

          {/* Progress Dots */}
          <div className="flex items-center justify-center gap-1.5 pt-1">
            {episode.lines.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === lineIdx ? 'w-5 bg-amber-300' : idx < lineIdx ? 'w-2 bg-sky-400' : 'w-2 bg-white/25'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Safe-area Footer */}
        <div
          className="px-4 pt-2 border-t border-white/15 bg-black/30 flex items-center justify-between gap-2"
          style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}
        >
          <span className="text-[10px] font-bold text-slate-300">
            {lineIdx + 1} / {episode.lines.length}
          </span>
          <button
            id="btn-story-next"
            type="button"
            onClick={handleNext}
            className="pop-btn min-h-[42px] px-6 rounded-2xl bg-gradient-to-r from-amber-300 to-orange-400 border-2 border-yellow-100 text-amber-950 text-xs font-black shadow"
          >
            {isLast ? '冒険へ！' : '次へ ▶'}
          </button>
        </div>
      </div>
    </div>
  );
}
