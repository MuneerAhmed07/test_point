import type { AppView } from '../types/quiz';

interface HeaderProps {
  brandName: string;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onPrimaryAction: () => void;
  primaryLabel: string;
}

export function Header({
  brandName,
  activeView,
  onNavigate,
  onPrimaryAction,
  primaryLabel,
}: HeaderProps) {
  const navItems: Array<{ id: AppView; label: string; activeMatch: AppView[] }> = [
    { id: 'categories', label: 'Categories', activeMatch: ['categories', 'subcategories', 'quiz'] },
    { id: 'summary', label: 'Summary', activeMatch: ['summary'] },
    { id: 'import', label: 'Load JSON', activeMatch: ['import'] },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-[#0B1120]/95">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('categories')}
          className="font-display shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-slate-900 transition-colors hover:text-blue-700 dark:text-white dark:hover:text-blue-400"
        >
          {brandName}
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="flex items-center gap-3.5 sm:gap-7">
          {navItems.map((item) => {
            const isActive = item.activeMatch.includes(activeView);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative shrink-0 whitespace-nowrap py-1 text-xs font-medium transition-colors sm:text-sm ${
                  isActive
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[20px] h-[2px] bg-blue-700 sm:-bottom-[19px] dark:bg-blue-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden shrink-0 sm:block">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="shrink-0 whitespace-nowrap rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 sm:px-4 sm:text-sm dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {primaryLabel}
          </button>
        </div>
      </div>
    </header>
  );
}
