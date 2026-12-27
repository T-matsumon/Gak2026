import { ENEMY_MAP } from '../../engine/data/areas.ts';
import type { EnemyIdleAnim } from '../../engine/types.ts';
import { PixelArtSvg } from './PixelArtRenderer.tsx';
import { PIXEL_BOSS_SPRITES } from './PixelBossSprites.ts';
import { PIXEL_ENEMY_SPRITES } from './PixelEnemySprites.ts';

export function EnemyOrBossSvg({
  spriteKey,
  phase2 = false,
  variant = 'normal',
  className = 'w-24 h-24',
}: {
  spriteKey: string;
  phase2?: boolean;
  variant?: 'normal' | 'enraged';
  idleAnim?: EnemyIdleAnim;
  className?: string;
}) {
  const bossSprite = PIXEL_BOSS_SPRITES[spriteKey];
  if (bossSprite) {
    return (
      <PixelArtSvg
        sprite={bossSprite}
        label={spriteKey}
        phase2={phase2}
        className={className}
      />
    );
  }

  const enemyKey =
    variant === 'enraged' && spriteKey === 'scarfy'
      ? 'scarfy_enraged'
      : spriteKey;
  const enemySprite =
    PIXEL_ENEMY_SPRITES[enemyKey] ?? PIXEL_ENEMY_SPRITES.waddle_dee;
  const label = ENEMY_MAP[spriteKey]?.name ?? spriteKey;

  return (
    <PixelArtSvg
      sprite={enemySprite}
      label={variant === 'enraged' ? `凶暴${label}` : label}
      phase2={phase2}
      className={className}
    />
  );
}
