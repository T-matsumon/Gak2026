import type { AreaId } from '../../engine/types.ts';
import { AREA_MAP } from '../../engine/data/areas.ts';

export function StageBackdrop({
  areaId,
  mode = 'explore',
}: {
  areaId: AreaId;
  mode?: 'explore' | 'boss' | 'true_boss';
}) {
  if (mode === 'true_boss') {
    return (
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="tbSky" cx="50%" cy="35%" r="75%">
            <stop offset="0%" stopColor="#991b1b" />
            <stop offset="48%" stopColor="#3b0764" />
            <stop offset="100%" stopColor="#020617" />
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill="url(#tbSky)" />
        {[
          [40, 30], [95, 65], [150, 22], [260, 42], [320, 28], [360, 80], [72, 118], [305, 112],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 2 === 0 ? 2.4 : 1.5} fill="#fef08a" className="anim-twinkle" />
        ))}
        <circle cx="200" cy="88" r="56" fill="none" stroke="#fb7185" strokeWidth="1.5" opacity="0.4" />
        <ellipse cx="200" cy="215" rx="230" ry="62" fill="#1e1b4b" stroke="#fb7185" strokeWidth="2" opacity="0.92" />
      </svg>
    );
  }

  if (mode === 'boss') {
    return (
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="bSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e1b4b" />
            <stop offset="65%" stopColor="#312e81" />
            <stop offset="100%" stopColor="#4c1d95" />
          </linearGradient>
        </defs>
        <rect width="400" height="220" fill="url(#bSky)" />
        {[
          [32, 34], [118, 28], [210, 40], [290, 22], [358, 56], [85, 86], [330, 92],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2" fill="#fde047" className="anim-twinkle" />
        ))}
        <ellipse cx="200" cy="216" rx="240" ry="64" fill="#0f172a" stroke="#6366f1" strokeWidth="2" />
      </svg>
    );
  }

  const area = areaId === 'infinite' ? null : AREA_MAP[areaId];
  const isInf = area === null;
  const skyTop = area?.skyTop ?? '#1e1b4b';
  const skyBottom = area?.skyBottom ?? '#38bdf8';
  const ground = area?.groundColor ?? '#4f46e5';

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 400 210" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`sky-${areaId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBottom} />
        </linearGradient>
      </defs>
      <rect width="400" height="210" fill={`url(#sky-${areaId})`} />
      {/* Sun or cosmic ring */}
      {isInf || areaId === 6 || areaId === 7 ? (
        <g>
          <circle cx="200" cy="64" r="36" fill="none" stroke="#facc15" strokeWidth="2" opacity="0.45" />
          {[
            [42, 30], [110, 22], [290, 32], [352, 54], [154, 48], [248, 24],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.2" fill="#fef08a" className="anim-twinkle" />
          ))}
        </g>
      ) : (
        <circle cx="332" cy="42" r="24" fill="#fef08a" opacity="0.85" />
      )}
      {/* Cute fluffy clouds */}
      <g className="anim-cloud" opacity="0.88">
        <ellipse cx="78" cy="46" rx="28" ry="12" fill="#ffffff" />
        <ellipse cx="64" cy="40" rx="16" ry="12" fill="#ffffff" />
        <ellipse cx="92" cy="42" rx="14" ry="10" fill="#ffffff" />
      </g>
      <g className="anim-cloud" opacity="0.72" style={{ animationDelay: '2.4s' }}>
        <ellipse cx="268" cy="58" rx="24" ry="10" fill="#ffffff" />
        <ellipse cx="258" cy="52" rx="13" ry="9" fill="#ffffff" />
      </g>
      {/* Rolling hills */}
      <ellipse cx="72" cy="202" rx="150" ry="62" fill={ground} opacity="0.85" />
      <ellipse cx="322" cy="212" rx="168" ry="70" fill={ground} />
      <rect x="0" y="168" width="400" height="44" fill={ground} opacity="0.45" />
    </svg>
  );
}
