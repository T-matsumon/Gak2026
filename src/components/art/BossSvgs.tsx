import { ENEMY_MAP } from '../../engine/data/areas.ts';

export function EnemyOrBossSvg({
  spriteKey,
  phase2 = false,
  className = 'w-24 h-24',
}: {
  spriteKey: string;
  phase2?: boolean;
  className?: string;
}) {
  const glow = phase2 ? (
    <circle cx="50" cy="50" r="44" fill="#ef4444" opacity="0.22" />
  ) : null;

  switch (spriteKey) {
    case 'boss_whispy_woods':
      return (
        <svg viewBox="0 0 100 100" className={className} role="img" aria-label="ウィスピーウッズ">
          {glow}
          <ellipse cx="50" cy="88" rx="34" ry="7" fill="rgba(15,23,42,0.22)" />
          <rect x="31" y="34" width="38" height="54" rx="10" fill="#a16207" stroke="#451a03" strokeWidth="3" />
          <circle cx="30" cy="28" r="19" fill="#22c55e" stroke="#14532d" strokeWidth="2.6" />
          <circle cx="50" cy="22" r="22" fill="#4ade80" stroke="#14532d" strokeWidth="2.6" />
          <circle cx="70" cy="28" r="19" fill="#16a34a" stroke="#14532d" strokeWidth="2.6" />
          <circle cx="36" cy="22" r="5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.5" />
          <circle cx="66" cy="26" r="5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.5" />
          <ellipse cx="42" cy="55" rx="3.8" ry="6" fill="#1e293b" />
          <ellipse cx="58" cy="55" rx="3.8" ry="6" fill="#1e293b" />
          <ellipse cx="50" cy="64" rx="6.5" ry="4" fill="#713f12" stroke="#451a03" strokeWidth="2" />
          <ellipse cx="50" cy="75" rx="8" ry="5" fill="#451a03" />
        </svg>
      );
    case 'boss_kracko':
      return (
        <svg viewBox="0 0 100 100" className={className} role="img" aria-label="クラッコ">
          {glow}
          <polygon points="50,8 57,26 78,16 69,36 92,40 72,54 88,72 64,68 58,88 46,72 30,86 32,66 10,66 26,50 8,36 30,34 26,14 44,28" fill="#fef08a" stroke="#ca8a04" strokeWidth="2.5" />
          <circle cx="50" cy="50" r="24" fill="#f8fafc" stroke="#64748b" strokeWidth="2.8" />
          <circle cx="50" cy="50" r="11" fill="#0ea5e9" stroke="#0c4a6e" strokeWidth="2.4" />
          <circle cx="50" cy="50" r="5" fill="#0f172a" />
          <circle cx="47" cy="46" r="2.2" fill="#fff" />
        </svg>
      );
    case 'boss_dyna_blade':
      return (
        <svg viewBox="0 0 100 100" className={className} role="img" aria-label="ダイナブレイド">
          {glow}
          <polygon points="8,42 36,22 44,48 16,60" fill="#94a3b8" stroke="#334155" strokeWidth="2.6" />
          <polygon points="92,42 64,22 56,48 84,60" fill="#94a3b8" stroke="#334155" strokeWidth="2.6" />
          <polygon points="12,50 38,38 30,58" fill="#ef4444" />
          <polygon points="88,50 62,38 70,58" fill="#ef4444" />
          <ellipse cx="50" cy="56" rx="22" ry="20" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="2.6" />
          <circle cx="50" cy="30" r="14" fill="#e2e8f0" stroke="#334155" strokeWidth="2.6" />
          <polygon points="44,30 56,30 50,43" fill="#facc15" stroke="#b45309" strokeWidth="2" />
          <polygon points="40,18 46,8 50,18 54,8 60,18" fill="#ef4444" />
          <circle cx="45" cy="28" r="2.5" fill="#0f172a" />
          <circle cx="55" cy="28" r="2.5" fill="#0f172a" />
        </svg>
      );
    case 'boss_king_dedede':
    case 'boss_masked_dedede': {
      const masked = spriteKey === 'boss_masked_dedede';
      return (
        <svg viewBox="0 0 100 100" className={className} role="img" aria-label={masked ? 'マスクド・デデデ' : 'デデデ大王'}>
          {glow}
          <ellipse cx="50" cy="90" rx="34" ry="6" fill="rgba(15,23,42,0.28)" />
          <circle cx="50" cy="56" r="30" fill={masked ? '#7c2d12' : '#dc2626'} stroke="#450a0a" strokeWidth="3" />
          <ellipse cx="50" cy="61" rx="18" ry="20" fill="#fde047" stroke="#ca8a04" strokeWidth="2.2" />
          <circle cx="50" cy="34" r="19" fill={masked ? '#475569' : '#2563eb'} stroke="#0f172a" strokeWidth="2.8" />
          {masked ? (
            <g>
              <path d="M32,26 L68,26 L64,46 L36,46 Z" fill="#cbd5e1" stroke="#334155" strokeWidth="2.4" />
              <rect x="37" y="31" width="10" height="5" fill="#ef4444" />
              <rect x="53" y="31" width="10" height="5" fill="#ef4444" />
            </g>
          ) : (
            <g>
              <circle cx="43" cy="30" r="3.2" fill="#fff" />
              <circle cx="57" cy="30" r="3.2" fill="#fff" />
              <circle cx="43.5" cy="30" r="1.6" fill="#0f172a" />
              <circle cx="57.5" cy="30" r="1.6" fill="#0f172a" />
            </g>
          )}
          <path d="M40,40 Q50,50 60,40 Q50,33 40,40 Z" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
          <rect x="74" y="20" width="20" height="22" rx="4" fill={masked ? '#334155' : '#92400e'} stroke="#0f172a" strokeWidth="2.4" />
          {masked ? <circle cx="84" cy="31" r="5" fill="#f97316" /> : null}
          <line x1="84" y1="42" x2="76" y2="80" stroke="#78350f" strokeWidth="5.5" />
        </svg>
      );
    }
    case 'boss_meta_knight':
    case 'boss_galacta_knight':
    case 'boss_morpho_knight': {
      const isGalacta = spriteKey === 'boss_galacta_knight';
      const isMorpho = spriteKey === 'boss_morpho_knight';
      const wingColor = isGalacta ? '#f8fafc' : isMorpho ? '#f97316' : '#312e81';
      const maskColor = isGalacta ? '#f472b6' : isMorpho ? '#fef3c7' : '#cbd5e1';
      const eyeColor = isGalacta ? '#f472b6' : isMorpho ? '#ef4444' : '#facc15';
      return (
        <svg viewBox="0 0 100 100" className={className} role="img" aria-label={spriteKey}>
          {glow}
          {/* Wings */}
          <path d="M44,48 Q16,14 6,42 Q20,44 12,62 Q32,58 44,58 Z" fill={wingColor} stroke="#0f172a" strokeWidth="2.4" />
          <path d="M56,48 Q84,14 94,42 Q80,44 88,62 Q68,58 56,58 Z" fill={wingColor} stroke="#0f172a" strokeWidth="2.4" />
          <circle cx="50" cy="52" r="24" fill={isGalacta ? '#be185d' : isMorpho ? '#dc2626' : '#1e1b4b'} stroke="#0f172a" strokeWidth="2.8" />
          <path d="M30,42 Q50,32 70,42 L67,64 Q50,74 33,64 Z" fill={maskColor} stroke="#334155" strokeWidth="2.4" />
          {isGalacta ? (
            <g>
              <polygon points="34,34 26,18 42,28" fill="#fef3c7" stroke="#b45309" strokeWidth="1.8" />
              <polygon points="66,34 74,18 58,28" fill="#fef3c7" stroke="#b45309" strokeWidth="1.8" />
              <path d="M36,52 L64,52 M50,40 L50,66" stroke="#831843" strokeWidth="2.4" />
            </g>
          ) : isMorpho ? (
            <g>
              <polygon points="40,54 60,54 50,42" fill="#f97316" />
              <path d="M36,48 Q44,56 50,48 Q56,56 64,48" stroke="#7f1d1d" strokeWidth="2.2" fill="none" />
            </g>
          ) : (
            <g>
              <path d="M35,50 Q42,46 47,52 Q40,55 35,50 Z" fill={eyeColor} />
              <path d="M65,50 Q58,46 53,52 Q60,55 65,50 Z" fill={eyeColor} />
            </g>
          )}
          <polygon points="74,56 94,14 82,60" fill={isMorpho ? '#fb923c' : '#facc15'} stroke="#92400e" strokeWidth="2" />
        </svg>
      );
    }
    case 'boss_marx':
    case 'boss_marx_soul': {
      const soul = spriteKey === 'boss_marx_soul';
      return (
        <svg viewBox="0 0 100 100" className={className} role="img" aria-label={soul ? 'マルクソウル' : 'マルク'}>
          {glow}
          {/* Iconic psychedelic wings */}
          <path d="M36,48 L6,18 L18,44 L4,58 L32,62 Z" fill={soul ? '#e879f9' : '#facc15'} stroke="#3b0764" strokeWidth="2.4" />
          <path d="M64,48 L94,18 L82,44 L96,58 L68,62 Z" fill={soul ? '#38bdf8' : '#ef4444'} stroke="#3b0764" strokeWidth="2.4" />
          <circle cx="50" cy="52" r="22" fill={soul ? '#c026d3' : '#7e22ce'} stroke="#1e1b4b" strokeWidth="2.8" />
          {/* Jester hat */}
          <path d="M30,38 Q26,14 48,26 Q74,14 70,38 Z" fill={soul ? '#f43f5e' : '#2563eb'} stroke="#1e1b4b" strokeWidth="2" />
          <circle cx="30" cy="20" r="4" fill="#facc15" />
          <circle cx="70" cy="20" r="4" fill="#facc15" />
          <ellipse cx="42" cy="48" rx="4.5" ry="6" fill="#fef08a" stroke="#1e1b4b" strokeWidth="1.6" />
          <ellipse cx="58" cy="48" rx="4.5" ry="6" fill="#fef08a" stroke="#1e1b4b" strokeWidth="1.6" />
          <circle cx="42" cy="48" r="2" fill="#dc2626" />
          <circle cx="58" cy="48" r="2" fill="#dc2626" />
          <path d="M38,60 Q50,74 62,60 Z" fill="#fef2f2" stroke="#7f1d1d" strokeWidth="2" />
        </svg>
      );
    }
    case 'boss_magolor':
      return (
        <svg viewBox="0 0 100 100" className={className} role="img" aria-label="マホロア">
          {glow}
          <polygon points="50,6 58,22 72,14 66,30 34,30 28,14 42,22" fill="#facc15" stroke="#92400e" strokeWidth="2.2" />
          <circle cx="50" cy="18" r="4" fill="#ef4444" />
          <path d="M18,74 Q26,32 50,30 Q74,32 82,74 L68,84 L32,84 Z" fill="#4f46e5" stroke="#1e1b4b" strokeWidth="2.8" />
          <circle cx="50" cy="50" r="20" fill="#0f172a" stroke="#facc15" strokeWidth="2" />
          <ellipse cx="42" cy="49" rx="4.5" ry="6.5" fill="#facc15" />
          <ellipse cx="58" cy="49" rx="4.5" ry="6.5" fill="#facc15" />
          <circle cx="14" cy="58" r="8" fill="#f8fafc" stroke="#6366f1" strokeWidth="2.2" />
          <circle cx="86" cy="58" r="8" fill="#f8fafc" stroke="#6366f1" strokeWidth="2.2" />
        </svg>
      );
    default: {
      // Stylized adorable SVG monster generated from ENEMY_MAP palette
      const tpl = ENEMY_MAP[spriteKey];
      const color = tpl?.color ?? '#fb923c';
      const accent = tpl?.accentColor ?? '#fef3c7';
      return (
        <svg viewBox="0 0 88 88" className={className} role="img" aria-label={tpl?.name ?? spriteKey}>
          <ellipse cx="44" cy="76" rx="24" ry="5.5" fill="rgba(15,23,42,0.18)" />
          <ellipse cx="30" cy="69" rx="10" ry="6.5" fill={accent} stroke="#334155" strokeWidth="2" />
          <ellipse cx="58" cy="69" rx="10" ry="6.5" fill={accent} stroke="#334155" strokeWidth="2" />
          <circle cx="44" cy="46" r="25" fill={color} stroke="#1e293b" strokeWidth="2.6" />
          <ellipse cx="44" cy="50" rx="16" ry="13" fill={accent} opacity="0.88" />
          {spriteKey === 'waddle_doo' ? (
            <g>
              <circle cx="44" cy="46" r="10" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
              <circle cx="44" cy="46" r="5" fill="#0f172a" />
              <circle cx="41" cy="43" r="1.8" fill="#fff" />
            </g>
          ) : spriteKey === 'gordo' ? (
            <g>
              <polygon points="44,8 39,23 49,23" fill="#475569" stroke="#0f172a" strokeWidth="2" />
              <polygon points="44,84 39,69 49,69" fill="#475569" stroke="#0f172a" strokeWidth="2" />
              <polygon points="8,46 23,41 23,51" fill="#475569" stroke="#0f172a" strokeWidth="2" />
              <polygon points="80,46 65,41 65,51" fill="#475569" stroke="#0f172a" strokeWidth="2" />
              <ellipse cx="37" cy="45" rx="3" ry="6" fill="#fff" />
              <ellipse cx="51" cy="45" rx="3" ry="6" fill="#fff" />
              <ellipse cx="37" cy="46" rx="1.6" ry="3.4" fill="#0f172a" />
              <ellipse cx="51" cy="46" rx="1.6" ry="3.4" fill="#0f172a" />
            </g>
          ) : (
            <g>
              <ellipse cx="36" cy="45" rx="3.2" ry="6" fill="#1e293b" />
              <ellipse cx="52" cy="45" rx="3.2" ry="6" fill="#1e293b" />
              <circle cx="35.5" cy="42.2" r="1.4" fill="#fff" />
              <circle cx="51.5" cy="42.2" r="1.4" fill="#fff" />
              <path d="M40,56 Q44,60 48,56" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}
        </svg>
      );
    }
  }
}
