import { useMemo, useState } from 'react';
import { ArrowRight, Moon, Search, Sun, Upload } from 'lucide-react';
import type { NormalizedDataset, OptionKey } from '../types/quiz';
import { formatExportDate } from '../utils/dataset';

interface CategoriesViewProps {
  dataset: NormalizedDataset;
  answers: Record<string, OptionKey>;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onSelectCategory: (categoryId: string) => void;
  onOpenImport: () => void;
}

export function CategoriesView({
  dataset,
  answers,
  darkMode,
  onToggleDarkMode,
  onSelectCategory,
  onOpenImport,
}: CategoriesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const categoryCards = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return dataset.categories
      .map((category, index) => {
        const questions = dataset.questions.filter((q) => q.categoryId === category.id);
        const usedSubIds = new Set(
          questions.map((q) => q.subcategoryId).filter((id): id is string => Boolean(id)),
        );
        const hasUncategorized = questions.some((q) => !q.subcategoryId);
        const subcategoryCount = usedSubIds.size + (hasUncategorized ? 1 : 0);

        let answered = 0;
        let correct = 0;
        for (const q of questions) {
          const choice = answers[q.id];
          if (choice) {
            answered += 1;
            if (choice === q.correctOption) correct += 1;
          }
        }

        const progress = questions.length > 0 ? Math.round((answered / questions.length) * 100) : 0;

        return {
          category,
          index,
          questionCount: questions.length,
          subcategoryCount,
          answered,
          correct,
          progress,
        };
      })
      .filter((item) => {
        if (!query) return true;
        return (
          item.category.name.toLowerCase().includes(query) ||
          (item.category.description ?? '').toLowerCase().includes(query)
        );
      });
  }, [dataset, answers, searchQuery]);

  const totalAnswered = useMemo(() => {
    let count = 0;
    for (const q of dataset.questions) {
      if (answers[q.id]) count += 1;
    }
    return count;
  }, [dataset.questions, answers]);

  const exportDate = formatExportDate(dataset.exportedAt);

  return (
    <div className="animate-panel-enter mx-auto max-w-6xl space-y-10">
      {/* Clean Hero Header */}
      <section className="flex flex-col gap-6 border-b border-slate-200/90 pb-8 md:flex-row md:items-end md:justify-between dark:border-slate-800">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
            {dataset.categories.length}{' '}
            {dataset.categories.length === 1 ? 'category' : 'categories'}
            <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">
              ·
            </span>
            {dataset.questions.length} MCQs
            {exportDate && (
              <>
                <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">
                  ·
                </span>
                Updated {exportDate}
              </>
            )}
          </p>
          <h1 className="font-display mt-2.5 text-3xl font-bold tracking-[-0.02em] text-slate-900 sm:text-4xl dark:text-white">
            Choose a category to practice
          </h1>
          <p className="mt-3 text-[15.5px] leading-relaxed text-slate-600 dark:text-slate-300">
            Browse all subjects loaded from your JSON file, open a subcategory set, and work
            through questions one by one with instant explanations and a score summary.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Load JSON
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {darkMode ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </section>

      {/* Section Heading + Optional Search (shown when 4+ categories) */}
      <section className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              All Categories
            </h2>
            {totalAnswered > 0 && (
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                Overall progress: {totalAnswered} of {dataset.questions.length} answered
              </p>
            )}
          </div>

          {dataset.categories.length >= 4 && (
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search categories..."
                aria-label="Search categories"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-blue-500"
              />
            </div>
          )}
        </div>

        {/* Category Cards Grid */}
        {categoryCards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
            No categories match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {categoryCards.map(({ category, index, questionCount, subcategoryCount, answered, correct, progress }) => (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelectCategory(category.id)}
                className="group flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left transition-colors hover:border-blue-400 hover:bg-white sm:p-7 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-blue-600"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-medium text-slate-400 tabular-nums dark:text-slate-500">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {subcategoryCount}{' '}
                      {subcategoryCount === 1 ? 'subcategory' : 'subcategories'}
                      <span aria-hidden="true" className="mx-1.5 text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      {questionCount} {questionCount === 1 ? 'question' : 'questions'}
                    </span>
                  </div>

                  <h3 className="font-display mt-3 text-2xl font-bold tracking-tight text-slate-900 transition-colors group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-400">
                    {category.name}
                  </h3>

                  <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {category.description?.trim() ||
                      `Explore ${subcategoryCount} ${
                        subcategoryCount === 1 ? 'subcategory' : 'subcategories'
                      } containing ${questionCount} multiple-choice questions.`}
                  </p>
                </div>

                <div className="mt-7 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800/80">
                  {answered > 0 && (
                    <div className="space-y-1.5">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-blue-700 dark:bg-blue-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {answered}/{questionCount} answered · {correct} correct
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-sm font-semibold text-blue-700 dark:text-blue-400">
                    <span>View subcategories</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
