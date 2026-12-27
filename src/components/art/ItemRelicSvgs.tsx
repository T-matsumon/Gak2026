import type { EquipSlot, RelicId, RelicPartId, TomatoSlot } from '../../engine/types.ts';

export function SlotIconSvg({ slot, className = 'w-6 h-6', color = '#0284c7' }: { slot: EquipSlot; className?: string; color?: string }) {
  if (slot === 'weapon') {
    return (
      <svg viewBox="0 0 36 36" className={className}>
        <path d="M8,28 L27,9 L29,7 L27,13 L12,28 Z" fill="#e0f2fe" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
        <line x1="7" y1="21" x2="15" y2="29" stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="7" cy="29" r="2.6" fill="#f59e0b" />
      </svg>
    );
  }
  if (slot === 'armor') {
    return (
      <svg viewBox="0 0 36 36" className={className}>
        <path d="M18,4 L30,9 L28,22 Q24,30 18,33 Q12,30 8,22 L6,9 Z" fill="#fef3c7" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="18,11 20,16 25,16 21,19 22,24 18,21 14,24 15,19 11,16 16,16" fill={color} opacity="0.8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" className={className}>
      <circle cx="18" cy="21" r="10" fill="none" stroke="#f59e0b" strokeWidth="3.4" />
      <polygon points="18,4 23,11 18,16 13,11" fill={color} stroke="#1e293b" strokeWidth="1.6" />
    </svg>
  );
}

export function RelicSvg({ id, className = 'w-11 h-11' }: { id: RelicId; className?: string }) {
  switch (id) {
    case 'maxim_tomato':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <circle cx="24" cy="26" r="16" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.4" />
          <ellipse cx="18" cy="19" rx="5" ry="3" fill="#fca5a5" />
          <path d="M24,10 L20,16 L24,13 L28,16 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.4" />
          <text x="24" y="32" textAnchor="middle" fontSize="15" fontWeight="900" fill="#fef08a">M</text>
        </svg>
      );
    case 'warp_star':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <polygon points="24,4 29.5,17 44,18.5 33,28 36,42 24,35 12,42 15,28 4,18.5 18.5,17" fill="#facc15" stroke="#b45309" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="24,11 27,20 36,21 29,26 31,34 24,30 17,34 19,26 12,21 21,20" fill="#fef9c3" />
        </svg>
      );
    case 'invincible_candy':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <rect x="21" y="26" width="6" height="17" rx="3" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.6" />
          <circle cx="24" cy="18" r="13" fill="#f472b6" stroke="#831843" strokeWidth="2.2" />
          <path d="M16,18 A8,8 0 1,1 32,18" fill="none" stroke="#fef08a" strokeWidth="3.5" />
          <path d="M19,18 A5,5 0 1,0 29,18" fill="none" stroke="#38bdf8" strokeWidth="3" />
        </svg>
      );
    case 'energy_drink':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <rect x="17" y="13" width="14" height="27" rx="5" fill="#22c55e" stroke="#14532d" strokeWidth="2.2" />
          <rect x="20" y="6" width="8" height="7" rx="2" fill="#e2e8f0" stroke="#475569" strokeWidth="1.8" />
          <polygon points="25,18 19,27 24,27 22,35 29,25 24,25" fill="#fef08a" />
        </svg>
      );
    case 'star_rod':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <line x1="12" y1="38" x2="31" y2="17" stroke="#f472b6" strokeWidth="5.5" strokeLinecap="round" />
          <polygon points="34,6 37,13 44,14 39,19 40,26 34,22 28,26 29,19 24,14 31,13" fill="#facc15" stroke="#b45309" strokeWidth="2" />
        </svg>
      );
    case 'galaxia':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <polygon points="10,38 38,8 40,14 16,40" fill="#facc15" stroke="#92400e" strokeWidth="2.2" />
          <circle cx="15" cy="33" r="6" fill="#f59e0b" stroke="#78350f" strokeWidth="2" />
          <circle cx="15" cy="33" r="2.2" fill="#ef4444" />
        </svg>
      );
    case 'dedede_hammer':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <line x1="12" y1="40" x2="29" y2="20" stroke="#92400e" strokeWidth="5" strokeLinecap="round" />
          <rect x="20" y="7" width="21" height="15" rx="4" fill="#b45309" stroke="#451a03" strokeWidth="2.2" transform="rotate(-35 30 14)" />
          <circle cx="24" cy="18" r="3" fill="#facc15" />
          <circle cx="37" cy="11" r="3" fill="#facc15" />
        </svg>
      );
    case 'master_crown':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <polygon points="8,36 11,14 20,24 24,8 28,24 37,14 40,36" fill="#facc15" stroke="#78350f" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="4.5" fill="#a855f7" stroke="#3b0764" strokeWidth="1.6" />
          <circle cx="14" cy="29" r="2.6" fill="#ef4444" />
          <circle cx="34" cy="29" r="2.6" fill="#38bdf8" />
        </svg>
      );
    case 'dragoon':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <path d="M4,24 L20,10 L18,22 L44,24 L18,26 L20,38 Z" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="24,18 44,24 24,30 28,24" fill="#facc15" stroke="#92400e" strokeWidth="1.4" />
        </svg>
      );
    case 'hydra':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <polygon points="6,24 18,10 38,14 44,24 38,34 18,38" fill="#1e293b" stroke="#f97316" strokeWidth="2.4" />
          <circle cx="26" cy="24" r="7" fill="#ef4444" stroke="#fef08a" strokeWidth="2" />
          <polygon points="6,24 15,18 15,30" fill="#f97316" />
        </svg>
      );
  }
}

export function RelicPartSvg({ id, className = 'w-8 h-8' }: { id: RelicPartId; className?: string }) {
  const isDragoon = id.startsWith('dragoon');
  const letter = id.slice(-1).toUpperCase();
  const fill = isDragoon ? '#38bdf8' : '#f97316';
  const stroke = isDragoon ? '#0c4a6e' : '#7c2d12';
  return (
    <svg viewBox="0 0 36 36" className={className}>
      <polygon points="18,3 31,10 31,26 18,33 5,26 5,10" fill={fill} stroke={stroke} strokeWidth="2.2" />
      <text x="18" y="23" textAnchor="middle" fontSize="14" fontWeight="900" fill="#fff">
        {letter}
      </text>
    </svg>
  );
}

export function HalberdSvg({ className = 'w-20 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 110 56" className={className} role="img" aria-label="戦艦ハルバード">
      <path d="M8,30 L28,16 L88,18 L104,28 L88,38 L24,42 Z" fill="#334155" stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M18,24 L36,12 L52,20 Z" fill="#facc15" stroke="#92400e" strokeWidth="1.8" />
      <path d="M62,18 L78,8 L84,18 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.8" />
      {/* Twin main cannons */}
      <rect x="86" y="21" width="18" height="4.5" rx="2" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.4" />
      <rect x="86" y="29" width="18" height="4.5" rx="2" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.4" />
      <circle cx="42" cy="30" r="4" fill="#38bdf8" />
      <circle cx="56" cy="30" r="4" fill="#38bdf8" />
      <circle cx="70" cy="30" r="4" fill="#38bdf8" />
    </svg>
  );
}

export function TomatoSvg({ slot, className = 'w-12 h-12' }: { slot: TomatoSlot; className?: string }) {
  if (slot === 'empty') {
    return (
      <svg viewBox="0 0 48 48" className={className}>
        <ellipse cx="24" cy="34" rx="14" ry="5" fill="#cbd5e1" opacity="0.6" />
        <text x="24" y="30" textAnchor="middle" fontSize="11" fill="#94a3b8" fontWeight="bold">空</text>
      </svg>
    );
  }
  if (slot === 'maxim') {
    return <RelicSvg id="maxim_tomato" className={className} />;
  }
  return (
    <svg viewBox="0 0 48 48" className={className}>
      <circle cx="24" cy="27" r="13" fill="#f87171" stroke="#b91c1c" strokeWidth="2" />
      <ellipse cx="19" cy="22" rx="4" ry="2.2" fill="#fecaca" />
      <path d="M24,13 L21,18 L24,16 L27,18 Z" fill="#4ade80" stroke="#15803d" strokeWidth="1.2" />
    </svg>
  );
}
