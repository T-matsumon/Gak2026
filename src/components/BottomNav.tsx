export type TabId = 'explore' | 'gear' | 'companions' | 'boss' | 'compendium';

type BottomNavProps = {
  active: TabId;
  onChange: (tab: TabId) => void;
  badges: Partial<Record<TabId, boolean>>;
};

const TABS: readonly { id: TabId; label: string; glyph: string }[] = [
  { id: 'explore', label: '探索', glyph: '★' },
  { id: 'gear', label: '装備・ビルド', glyph: '⚔' },
  { id: 'companions', label: 'お供・能力', glyph: '✦' },
  { id: 'boss', label: 'ボス・格闘王', glyph: '♛' },
  { id: 'compendium', label: '図鑑・設定', glyph: '☰' },
];

export function BottomNav({ active, onChange, badges }: BottomNavProps) {
  return (
    <nav
      className="shrink-0 grid grid-cols-5 gap-1 px-2 pt-1.5 border-t-2 border-amber-200 bg-white/95 backdrop-blur-md z-20"
      style={{ paddingBottom: 'calc(var(--safe-bottom) + 8px)' }}
      aria-label="メインナビゲーション"
    >
      {TABS.map((tab) => {
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`pop-btn relative flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl border-2 ${
              isActive
                ? 'bg-gradient-to-b from-sky-400 to-sky-500 text-white border-sky-600 shadow-sm'
                : 'bg-amber-50/70 text-slate-600 border-transparent'
            }`}
          >
            {badges[tab.id] ? (
              <span className="absolute -top-1 -right-0.5 w-3 h-3 rounded-full bg-rose-500 border-2 border-white" />
            ) : null}
            <span className="text-sm leading-none mb-0.5">{tab.glyph}</span>
            <span className="text-[10px] font-black leading-tight tracking-tight whitespace-nowrap">
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
