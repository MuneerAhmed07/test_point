import { useMemo } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, Moon, Play, Sun } from 'lucide-react';
import type { NormalizedDataset, OptionKey, RawCategory } from '../types/quiz';

interface SubcategoriesViewProps {
  dataset: NormalizedDataset;
  category: RawCategory;
  answers: Record<string, OptionKey>;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onBackToCategories: () => void;
  onSelectSubcategory: (subcategoryId: string | 'all' | 'uncategorized') => void;
}

interface SubcategoryCardData {
  id: string | 'uncategorized';
  name: string;
  description: string;
  questionCount: number;
  answered: number;
  correct: number;
  progress: number;
}

export function SubcategoriesView({
  dataset,
  category,
  answers,
  darkMode,
  onToggleDarkMode,
  onBackToCategories,
  onSelectSubcategory,
}: SubcategoriesViewProps) {
  const categoryQuestions = useMemo(
    () => dataset.questions.filter((q) => q.categoryId === category.id),
    [dataset.questions, category.id],
  );

  const subcategoryCards = useMemo<SubcategoryCardData[]>(() => {
    const cards: SubcategoryCardData[] = [];
    const grouped = new Map<string, typeof categoryQuestions>();
    const uncategorized: typeof categoryQuestions = [];

    for (const q of categoryQuestions) {
      if (q.subcategoryId) {
        const list = grouped.get(q.subcategoryId) ?? [];
        list.push(q);
        grouped.set(q.subcategoryId, list);
      } else {
        uncategorized.push(q);
      }
    }

    const subMap = new Map(dataset.subcategories.map((sub) => [sub.id, sub]));

    for (const [subId, questions] of grouped.entries()) {
      const subMeta = subMap.get(subId);
      let answered = 0;
      let correct = 0;
      for (const q of questions) {
        const choice = answers[q.id];
        if (choice) {
          answered += 1;
          if (choice === q.correctOption) correct += 1;
        }
      }
      cards.push({
        id: subId,
        name: subMeta?.name ?? questions[0]?.subcategoryName ?? 'Practice Set',
        description:
          subMeta?.description?.trim() ||
          `Practice all ${questions.length} questions in this set with instant feedback and explanations.`,
        questionCount: questions.length,
        answered,
        correct,
        progress: questions.length > 0 ? Math.round((answered / questions.length) * 100) : 0,
      });
    }

    if (uncategorized.length > 0) {
      let answered = 0;
      let correct = 0;
      for (const q of uncategorized) {
        const choice = answers[q.id];
        if (choice) {
          answered += 1;
          if (choice === q.correctOption) correct += 1;
        }
      }
      cards.push({
        id: 'uncategorized',
        name: `${category.name} General MCQs`,
        description: 'Questions in this category without a specific subcategory.',
        questionCount: uncategorized.length,
        answered,
        correct,
        progress:
          uncategorized.length > 0 ? Math.round((answered / uncategorized.length) * 100) : 0,
      });
    }

    return cards;
  }, [categoryQuestions, dataset.subcategories, answers, category.name]);

  const categoryAnswered = useMemo(
    () => categoryQuestions.filter((q) => Boolean(answers[q.id])).length,
    [categoryQuestions, answers],
  );

  return (
    <div className="animate-panel-enter mx-auto max-w-6xl space-y-8">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={onBackToCategories}
            className="inline-flex items-center gap-1.5 font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Categories
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span className="font-semibold text-slate-900 dark:text-white">{category.name}</span>
        </div>

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          {darkMode ? (
            <Sun className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </nav>

      {/* Category Header */}
      <section className="flex flex-col gap-5 border-b border-slate-200/90 pb-7 md:flex-row md:items-end md:justify-between dark:border-slate-800">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
            {subcategoryCards.length}{' '}
            {subcategoryCards.length === 1 ? 'subcategory' : 'subcategories'}
            <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">
              ·
            </span>
            {categoryQuestions.length} MCQs available
            {categoryAnswered > 0 && (
              <>
                <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">
                  ·
                </span>
                {categoryAnswered} answered
              </>
            )}
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold tracking-[-0.02em] text-slate-900 sm:text-4xl dark:text-white">
            {category.name}
          </h1>
          {category.description && (
            <p className="mt-2.5 text-[15.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              {category.description}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelectSubcategory('all')}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          Start All {category.name} ({categoryQuestions.length})
        </button>
      </section>

      {/* Subcategories List */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Select a Subcategory
        </h2>

        <div className="grid gap-5 md:grid-cols-2">
          {subcategoryCards.map((sub, index) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => onSelectSubcategory(sub.id)}
              className="group flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left transition-colors hover:border-blue-400 sm:p-7 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-blue-600"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs font-medium text-slate-400 tabular-nums dark:text-slate-500">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="font-mono text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
                    {sub.questionCount} {sub.questionCount === 1 ? 'question' : 'questions'}
                  </span>
                </div>

                <h3 className="font-display mt-3 text-xl font-bold tracking-tight text-slate-900 transition-colors group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-400">
                  {sub.name}
                </h3>

                <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {sub.description}
                </p>
              </div>

              <div className="mt-7 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800/80">
                {sub.answered > 0 && (
                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-blue-700 dark:bg-blue-500"
                        style={{ width: `${sub.progress}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {sub.answered}/{sub.questionCount} answered · {sub.correct} correct
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between text-sm font-semibold text-blue-700 dark:text-blue-400">
                  <span>{sub.answered > 0 ? 'Continue practice' : 'Start practice'}</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
