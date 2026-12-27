import type { CompanionId, CopyAbilityId } from '../../engine/types.ts';
import { COPY_ABILITY_MAP } from '../../engine/data/copyAbilities.ts';

function AbilityHat({ abilityId, color, accent }: { abilityId: CopyAbilityId; color: string; accent: string }) {
  switch (abilityId) {
    case 'sword':
    case 'ultra_sword':
      return (
        <g>
          <path
            d="M28,36 Q32,12 68,18 Q54,32 72,38 Q48,38 28,36 Z"
            fill={abilityId === 'ultra_sword' ? '#facc15' : '#22c55e'}
            stroke="#14532d"
            strokeWidth="2.5"
          />
          <circle cx="71" cy="37" r="4" fill={accent} stroke="#92400e" strokeWidth="1.5" />
          {/* Held Sword */}
          <path
            d={abilityId === 'ultra_sword' ? 'M76,58 L98,10 L102,16 L84,64 Z' : 'M74,56 L92,26 L95,30 L80,60 Z'}
            fill={abilityId === 'ultra_sword' ? '#fef08a' : '#e0f2fe'}
            stroke={abilityId === 'ultra_sword' ? '#ea580c' : '#0284c7'}
            strokeWidth="2.2"
          />
          <rect x="70" y="54" width="14" height="5" rx="2" fill="#f59e0b" transform="rotate(-28 77 56)" />
        </g>
      );
    case 'hammer':
      return (
        <g>
          <rect x="26" y="30" width="44" height="8" rx="4" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" />
          <path d="M24,33 Q12,35 16,44" fill="none" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
          <rect x="72" y="20" width="22" height="16" rx="4" fill="#92400e" stroke="#451a03" strokeWidth="2.4" />
          <circle cx="73" cy="28" r="5" fill="#facc15" />
          <circle cx="93" cy="28" r="5" fill="#facc15" />
          <line x1="83" y1="36" x2="77" y2="62" stroke="#b45309" strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    case 'fire':
      return (
        <g>
          <path d="M28,36 Q32,12 42,24 Q48,4 56,22 Q68,12 68,36 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" />
          <path d="M36,36 Q40,22 48,29 Q52,16 60,36 Z" fill="#fde047" />
        </g>
      );
    case 'ice':
      return (
        <g>
          <polygon points="30,36 36,12 44,28 50,8 56,28 64,14 68,36" fill="#7dd3fc" stroke="#0369a1" strokeWidth="2.2" />
          <circle cx="50" cy="26" r="4" fill="#ffffff" />
        </g>
      );
    case 'beam':
    case 'mirror':
      return (
        <g>
          <path d="M28,36 Q32,14 54,18 L66,10 L62,36 Z" fill={color} stroke="#334155" strokeWidth="2" />
          <circle cx="67" cy="10" r="5" fill={accent} stroke="#334155" strokeWidth="1.5" />
        </g>
      );
    case 'sleep':
      return (
        <g>
          <path d="M26,38 Q30,14 58,20 Q72,22 76,34 Q54,32 26,38 Z" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="2.2" />
          <circle cx="78" cy="35" r="5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.6" />
          <text x="68" y="18" fontSize="11" fontWeight="bold" fill="#fde047">Zzz</text>
        </g>
      );
    case 'ufo':
      return (
        <g>
          <ellipse cx="48" cy="26" rx="26" ry="7" fill="#0ea5e9" stroke="#0c4a6e" strokeWidth="2" />
          <path d="M36,26 Q48,8 60,26 Z" fill="#bae6fd" stroke="#0c4a6e" strokeWidth="2" />
          <circle cx="34" cy="26" r="2.5" fill="#fef08a" />
          <circle cx="48" cy="28" r="2.5" fill="#f43f5e" />
          <circle cx="62" cy="26" r="2.5" fill="#fef08a" />
        </g>
      );
    case 'cook':
      return (
        <g>
          <rect x="34" y="22" width="28" height="16" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="37" cy="18" r="9" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="48" cy="15" r="10" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="59" cy="18" r="9" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
        </g>
      );
    default:
      return (
        <g>
          <path d="M26,38 Q48,10 70,38 Z" fill={color} stroke="#1e293b" strokeWidth="2" />
          <polygon points="48,14 51,22 59,22 53,27 55,34 48,29 41,34 43,27 37,22 45,22" fill={accent} />
        </g>
      );
  }
}

export function HeroSvg({
  abilityId = 'sword',
  awakened = false,
  className = 'w-20 h-20',
}: {
  abilityId?: CopyAbilityId;
  awakened?: boolean;
  className?: string;
}) {
  const ab = COPY_ABILITY_MAP[abilityId];
  return (
    <svg viewBox="0 0 108 96" className={className} role="img" aria-label="主人公">
      {awakened || abilityId === 'ultra_sword' ? (
        <circle cx="48" cy="52" r="39" fill={awakened ? '#a855f7' : '#facc15'} opacity="0.22" />
      ) : null}
      {/* Shadow */}
      <ellipse cx="48" cy="84" rx="28" ry="7" fill="rgba(15,23,42,0.18)" />
      {/* Feet */}
      <ellipse cx="34" cy="76" rx="13" ry="8" fill="#db2777" stroke="#831843" strokeWidth="2.4" />
      <ellipse cx="62" cy="76" rx="13" ry="8" fill="#db2777" stroke="#831843" strokeWidth="2.4" />
      {/* Arms */}
      <ellipse cx="20" cy="52" rx="10" ry="8" fill="#f9a8d4" stroke="#be185d" strokeWidth="2.4" />
      <ellipse cx="75" cy="50" rx="10" ry="8" fill="#f9a8d4" stroke="#be185d" strokeWidth="2.4" />
      {/* Starry body */}
      <circle cx="48" cy="54" r="26" fill="#f9a8d4" stroke="#be185d" strokeWidth="2.8" />
      <ellipse cx="38" cy="41" rx="9" ry="5" fill="#fce7f3" opacity="0.7" />
      {/* Cheeks */}
      <ellipse cx="31" cy="57" rx="5.5" ry="3.2" fill="#f43f5e" opacity="0.7" />
      <ellipse cx="65" cy="57" rx="5.5" ry="3.2" fill="#f43f5e" opacity="0.7" />
      {/* Eyes */}
      <ellipse cx="41" cy="49" rx="3.4" ry="7" fill="#1e293b" />
      <ellipse cx="55" cy="49" rx="3.4" ry="7" fill="#1e293b" />
      <ellipse cx="40.5" cy="45.8" rx="1.6" ry="2.8" fill="#ffffff" />
      <ellipse cx="54.5" cy="45.8" rx="1.6" ry="2.8" fill="#ffffff" />
      {/* Smile */}
      <path d="M44,58 Q48,64 52,58 Z" fill="#be123c" />
      {/* Copy Ability Hat */}
      <AbilityHat abilityId={abilityId} color={ab.iconColor} accent={ab.accentColor} />
    </svg>
  );
}

export function CompanionSvg({ id, className = 'w-14 h-14' }: { id: CompanionId; className?: string }) {
  switch (id) {
    case 'bandana_waddle_dee':
      return (
        <svg viewBox="0 0 80 80" className={className} role="img" aria-label="バンダナワドルディ">
          <ellipse cx="40" cy="70" rx="22" ry="5" fill="rgba(15,23,42,0.16)" />
          <ellipse cx="28" cy="64" rx="10" ry="6" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
          <ellipse cx="52" cy="64" rx="10" ry="6" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
          <circle cx="40" cy="44" r="22" fill="#fb923c" stroke="#9a3412" strokeWidth="2.4" />
          <ellipse cx="40" cy="47" rx="15" ry="12" fill="#fef3c7" />
          <ellipse cx="33" cy="44" rx="2.6" ry="5.2" fill="#1e293b" />
          <ellipse cx="47" cy="44" rx="2.6" ry="5.2" fill="#1e293b" />
          <circle cx="32.5" cy="41.8" r="1.2" fill="#fff" />
          <circle cx="46.5" cy="41.8" r="1.2" fill="#fff" />
          {/* Blue Bandana */}
          <path d="M18,32 Q40,22 62,32 L60,39 Q40,31 20,39 Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2" />
          <path d="M18,35 L8,44 L14,48 L22,40 Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.6" />
          {/* Spear */}
          <line x1="65" y1="62" x2="65" y2="18" stroke="#92400e" strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="65,8 59,20 71,20" fill="#e2e8f0" stroke="#475569" strokeWidth="1.8" />
        </svg>
      );
    case 'kirby':
      return (
        <svg viewBox="0 0 80 80" className={className} role="img" aria-label="カービィ">
          <ellipse cx="40" cy="70" rx="22" ry="5" fill="rgba(15,23,42,0.16)" />
          <ellipse cx="28" cy="63" rx="11" ry="7" fill="#e11d48" stroke="#881337" strokeWidth="2.2" />
          <ellipse cx="52" cy="63" rx="11" ry="7" fill="#e11d48" stroke="#881337" strokeWidth="2.2" />
          <ellipse cx="16" cy="44" rx="8" ry="6.5" fill="#f9a8d4" stroke="#be185d" strokeWidth="2.2" />
          <ellipse cx="64" cy="42" rx="8" ry="6.5" fill="#f9a8d4" stroke="#be185d" strokeWidth="2.2" />
          <circle cx="40" cy="44" r="22" fill="#f9a8d4" stroke="#be185d" strokeWidth="2.4" />
          <ellipse cx="26" cy="47" rx="4.5" ry="2.5" fill="#f43f5e" opacity="0.7" />
          <ellipse cx="54" cy="47" rx="4.5" ry="2.5" fill="#f43f5e" opacity="0.7" />
          <ellipse cx="34" cy="40" rx="2.8" ry="6" fill="#1e293b" />
          <ellipse cx="46" cy="40" rx="2.8" ry="6" fill="#1e293b" />
          <circle cx="33.5" cy="37" r="1.4" fill="#fff" />
          <circle cx="45.5" cy="37" r="1.4" fill="#fff" />
          <path d="M36,50 Q40,56 44,50 Z" fill="#be123c" />
          {/* Little gold warp star beside */}
          <polygon points="66,18 68,23 73,23 69,26 70,31 66,28 62,31 63,26 59,23 64,23" fill="#facc15" stroke="#b45309" strokeWidth="1.2" />
        </svg>
      );
    case 'king_dedede':
      return (
        <svg viewBox="0 0 80 80" className={className} role="img" aria-label="デデデ大王">
          <ellipse cx="40" cy="72" rx="26" ry="5" fill="rgba(15,23,42,0.2)" />
          <ellipse cx="28" cy="66" rx="10" ry="6" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
          <ellipse cx="52" cy="66" rx="10" ry="6" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
          <circle cx="40" cy="46" r="23" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2.4" />
          <ellipse cx="40" cy="50" rx="14" ry="15" fill="#fef08a" stroke="#ca8a04" strokeWidth="2" />
          <circle cx="40" cy="32" r="15" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2.2" />
          <path d="M32,34 Q40,42 48,34 Q40,28 32,34 Z" fill="#f59e0b" stroke="#92400e" strokeWidth="1.8" />
          <circle cx="34" cy="28" r="2.6" fill="#fff" />
          <circle cx="46" cy="28" r="2.6" fill="#fff" />
          <circle cx="34.5" cy="28" r="1.4" fill="#0f172a" />
          <circle cx="46.5" cy="28" r="1.4" fill="#0f172a" />
          <ellipse cx="40" cy="14" rx="12" ry="7" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" />
          <circle cx="40" cy="7" r="4" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.4" />
          <rect x="60" y="24" width="14" height="12" rx="3" fill="#92400e" stroke="#451a03" strokeWidth="2" />
          <line x1="67" y1="36" x2="64" y2="62" stroke="#78350f" strokeWidth="4" />
        </svg>
      );
    case 'meta_knight':
      return (
        <svg viewBox="0 0 80 80" className={className} role="img" aria-label="メタナイト">
          <ellipse cx="40" cy="72" rx="24" ry="5" fill="rgba(15,23,42,0.22)" />
          <path d="M12,48 Q20,24 40,24 Q60,24 68,48 L60,64 L20,64 Z" fill="#312e81" stroke="#0f172a" strokeWidth="2.4" />
          <circle cx="40" cy="44" r="19" fill="#1e1b4b" stroke="#020617" strokeWidth="2.2" />
          <path d="M23,36 Q40,28 57,36 L55,54 Q40,62 25,54 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
          <path d="M27,44 Q33,40 38,45 Q32,48 27,44 Z" fill="#facc15" />
          <path d="M53,44 Q47,40 42,45 Q48,48 53,44 Z" fill="#facc15" />
          <ellipse cx="20" cy="36" rx="8" ry="6" fill="#64748b" stroke="#334155" strokeWidth="2" />
          <ellipse cx="60" cy="36" rx="8" ry="6" fill="#64748b" stroke="#334155" strokeWidth="2" />
          {/* Galaxia */}
          <polygon points="64,46 76,12 72,48" fill="#facc15" stroke="#b45309" strokeWidth="1.8" />
        </svg>
      );
    case 'animal_friends':
      return (
        <svg viewBox="0 0 80 80" className={className} role="img" aria-label="リック＆カイン＆クー">
          <ellipse cx="40" cy="70" rx="28" ry="5" fill="rgba(15,23,42,0.16)" />
          {/* Coo (owl) */}
          <circle cx="58" cy="30" r="13" fill="#6366f1" stroke="#312e81" strokeWidth="2" />
          <circle cx="54" cy="28" r="2.6" fill="#fff" />
          <circle cx="62" cy="28" r="2.6" fill="#fff" />
          <circle cx="54" cy="28" r="1.3" fill="#0f172a" />
          <circle cx="62" cy="28" r="1.3" fill="#0f172a" />
          <polygon points="58,31 55,36 61,36" fill="#f59e0b" />
          {/* Kine (fish) */}
          <ellipse cx="24" cy="34" rx="14" ry="11" fill="#38bdf8" stroke="#0369a1" strokeWidth="2" />
          <polygon points="10,34 3,27 3,41" fill="#0ea5e9" stroke="#0369a1" strokeWidth="1.6" />
          <circle cx="29" cy="32" r="2.2" fill="#0f172a" />
          <ellipse cx="33" cy="37" rx="4" ry="2.2" fill="#f9a8d4" />
          {/* Rick (hamster) */}
          <circle cx="40" cy="54" r="16" fill="#fbbf24" stroke="#b45309" strokeWidth="2.2" />
          <circle cx="29" cy="40" r="5" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
          <circle cx="51" cy="40" r="5" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
          <ellipse cx="40" cy="59" rx="10" ry="7" fill="#fef3c7" />
          <circle cx="34" cy="51" r="2.2" fill="#0f172a" />
          <circle cx="46" cy="51" r="2.2" fill="#0f172a" />
        </svg>
      );
    case 'magolor':
      return (
        <svg viewBox="0 0 80 80" className={className} role="img" aria-label="マホロア">
          <ellipse cx="40" cy="72" rx="22" ry="5" fill="rgba(15,23,42,0.2)" />
          <path d="M18,64 Q24,36 40,34 Q56,36 62,64 Z" fill="#4f46e5" stroke="#1e1b4b" strokeWidth="2.2" />
          <path d="M22,64 Q40,56 58,64" fill="none" stroke="#facc15" strokeWidth="3" />
          <circle cx="40" cy="34" r="18" fill="#6366f1" stroke="#1e1b4b" strokeWidth="2.2" />
          <circle cx="40" cy="36" r="13" fill="#0f172a" />
          <ellipse cx="34" cy="36" rx="3.2" ry="4.5" fill="#facc15" />
          <ellipse cx="46" cy="36" rx="3.2" ry="4.5" fill="#facc15" />
          <polygon points="30,18 35,28 40,14 45,28 50,18 47,29 33,29" fill="#facc15" stroke="#92400e" strokeWidth="1.4" />
          {/* Floating white hands */}
          <ellipse cx="14" cy="48" rx="6" ry="5" fill="#f8fafc" stroke="#64748b" strokeWidth="1.6" />
          <ellipse cx="66" cy="48" rx="6" ry="5" fill="#f8fafc" stroke="#64748b" strokeWidth="1.6" />
        </svg>
      );
  }
}
