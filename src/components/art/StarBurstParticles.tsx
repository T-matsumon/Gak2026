import type { CSSProperties } from 'react';

const STARS = Array.from({ length: 12 }, (_, idx) => {
  const angle = (idx / 12) * Math.PI * 2;
  const dist = idx % 2 === 0 ? 58 : 42;
  return {
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist),
    size: idx % 3 === 0 ? 18 : idx % 2 === 0 ? 14 : 11,
    color: idx % 3 === 0 ? '#fde047' : idx % 3 === 1 ? '#fb923c' : '#f472b6',
    rot: (idx * 35) % 360,
    delay: (idx % 4) * 28,
  };
});

export function StarBurstParticles({
  active,
  size = 'normal',
}: {
  active: boolean;
  size?: 'normal' | 'large';
}) {
  if (!active) return null;
  const mult = size === 'large' ? 1.35 : 1;

  return (
    <div
      className="pointer-events-none absolute inset-0 flex items-center justify-center z-30"
      aria-hidden="true"
    >
      {STARS.map((s, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          width={Math.round(s.size * mult)}
          height={Math.round(s.size * mult)}
          className="absolute anim-star-burst"
          style={
            {
              '--sb-x': `${Math.round(s.dx * mult)}px`,
              '--sb-y': `${Math.round(s.dy * mult)}px`,
              '--sb-rot': `${s.rot}deg`,
              animationDelay: `${s.delay}ms`,
            } as CSSProperties
          }
        >
          <polygon
            points="12,1 15,8.5 23,9.2 17,14.5 18.8,22.5 12,18.2 5.2,22.5 7,14.5 1,9.2 9,8.5"
            fill={s.color}
            stroke="#78350f"
            strokeWidth="1.2"
          />
        </svg>
      ))}
    </div>
  );
}
