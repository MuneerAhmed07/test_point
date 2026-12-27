import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import type { NormalizedQuestion, OptionKey, QuizMode } from '../types/quiz';

interface PaginationSidebarProps {
  questions: NormalizedQuestion[];
  currentIndex: number;
  answers: Record<string, OptionKey>;
  flagged: Record<string, boolean>;
  mode: QuizMode;
  submitted: boolean;
  onSelectIndex: (index: number) => void;
  onFinishQuiz: () => void;
  onResetSession: () => void;
  onOpenImport: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const PAGE_SIZE = 50;
type PaletteFilter = 'all' | 'unanswered' | 'flagged' | 'incorrect';

export function PaginationSidebar({
  questions,
  currentIndex,
  answers,
  flagged,
  mode,
  submitted,
  onSelectIndex,
  onFinishQuiz,
  onResetSession,
  onOpenImport,
  mobileOpen,
  onCloseMobile,
}: PaginationSidebarProps) {
  const [page, setPage] = useState(0);
  const [paletteFilter, setPaletteFilter] = useState<PaletteFilter>('all');

  const revealResults = mode === 'practice' || submitted;

  const stats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    let incorrect = 0;
    let flaggedCount = 0;

    for (const q of questions) {
      const choice = answers[q.id];
      if (flagged[q.id]) flaggedCount += 1;
      if (choice) {
        answered += 1;
        if (choice === q.correctOption) correct += 1;
        else incorrect += 1;
      }
    }

    return {
      total: questions.length,
      answered,
      unanswered: questions.length - answered,
      correct,
      incorrect,
      flaggedCount,
      percent: questions.length > 0 ? Math.round((answered / questions.length) * 100) : 0,
    };
  }, [questions, answers, flagged]);

  const indexedEntries = useMemo(() => {
    return questions
      .map((question, originalIndex) => ({ question, originalIndex }))
      .filter(({ question }) => {
        const choice = answers[question.id];
        if (paletteFilter === 'unanswered') return !choice;
        if (paletteFilter === 'flagged') return Boolean(flagged[question.id]);
        if (paletteFilter === 'incorrect') {
          return revealResults && Boolean(choice) && choice !== question.correctOption;
        }
        return true;
      });
  }, [questions, answers, flagged, paletteFilter, revealResults]);

  // Keep pagination page synced with current question when viewing all items
  useEffect(() => {
    if (paletteFilter === 'all') {
      const expectedPage = Math.floor(currentIndex / PAGE_SIZE);
      setPage(expectedPage);
    } else {
      setPage(0);
    }
  }, [currentIndex, paletteFilter]);

  const totalPages = Math.max(1, Math.ceil(indexedEntries.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleEntries = indexedEntries.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);
  const rangeStart = indexedEntries.length > 0 ? safePage * PAGE_SIZE + 1 : 0;
  const rangeEnd = Math.min((safePage + 1) * PAGE_SIZE, indexedEntries.length);

  // If incorrect filter is selected while switching to unsubmitted exam mode, reset to all
  useEffect(() => {
    if (paletteFilter === 'incorrect' && !revealResults) {
      setPaletteFilter('all');
    }
  }, [paletteFilter, revealResults]);

  const content = (
    <div className="flex h-full flex-col">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Question Navigator
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {stats.answered} of {stats.total} answered · {stats.percent}%
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close question navigator"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Progress Bar & Summary Counts */}
      <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
          role="progressbar"
          aria-valuenow={stats.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Quiz completion progress"
        >
          <div
            className="h-full rounded-full bg-blue-700 transition-transform duration-200 dark:bg-blue-500"
            style={{ width: `${stats.percent}%` }}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 tabular-nums dark:text-slate-300">
          {revealResults ? (
            <>
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                <Check className="h-3 w-3" aria-hidden="true" />
                {stats.correct} Correct
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                ·
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-rose-400">
                <X className="h-3 w-3" aria-hidden="true" />
                {stats.incorrect} Wrong
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                ·
              </span>
              <span>{stats.unanswered} Left</span>
            </>
          ) : (
            <>
              <span className="font-medium text-slate-800 dark:text-slate-100">
                {stats.answered} Answered
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                ·
              </span>
              <span>{stats.unanswered} Unanswered</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                ·
              </span>
              <span>{stats.flaggedCount} Flagged</span>
            </>
          )}
        </div>

        {/* Palette Filter Segmented Buttons */}
        <div className="mt-3.5 flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'unanswered', label: 'Left' },
              { id: 'flagged', label: `Flag (${stats.flaggedCount})` },
              ...(revealResults ? [{ id: 'incorrect' as const, label: 'Wrong' }] : []),
            ] as Array<{ id: PaletteFilter; label: string }>
          ).map((tab) => {
            const active = paletteFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPaletteFilter(tab.id)}
                className={`flex-1 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Question Number Pagination Grid */}
      <div className="subtle-scroll flex-1 overflow-y-auto px-5 py-4">
        {visibleEntries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            No questions match this filter.
            <button
              type="button"
              onClick={() => setPaletteFilter('all')}
              className="mt-2 block w-full font-medium text-blue-700 hover:underline dark:text-blue-400"
            >
              Show all questions
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2" role="navigation" aria-label="Question pages">
            {visibleEntries.map(({ question, originalIndex }) => {
              const isCurrent = originalIndex === currentIndex;
              const choice = answers[question.id];
              const isFlagged = Boolean(flagged[question.id]);
              const isCorrect = Boolean(choice) && choice === question.correctOption;
              const isIncorrect = Boolean(choice) && choice !== question.correctOption;

              let tileClasses =
                'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800';
              let stateLabel = 'Unanswered';

              if (revealResults && isCorrect) {
                tileClasses =
                  'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-950';
                stateLabel = 'Correct';
              } else if (revealResults && isIncorrect) {
                tileClasses =
                  'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950';
                stateLabel = 'Incorrect';
              } else if (!revealResults && choice) {
                tileClasses =
                  'border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-950';
                stateLabel = 'Answered';
              }

              if (isCurrent) {
                tileClasses =
                  'border-slate-900 bg-slate-900 text-white shadow-xs ring-2 ring-blue-600/35 ring-offset-1 dark:border-blue-500 dark:bg-blue-600 dark:text-white dark:ring-blue-400/40 dark:ring-offset-slate-950';
              }

              return (
                <button
                  key={question.id}
                  type="button"
                  onClick={() => {
                    onSelectIndex(originalIndex);
                    onCloseMobile();
                  }}
                  aria-current={isCurrent ? 'page' : undefined}
                  aria-label={`Question ${originalIndex + 1}, ${stateLabel}${
                    isFlagged ? ', flagged for review' : ''
                  }`}
                  className={`relative flex h-10 w-full items-center justify-center rounded-lg border font-mono text-xs font-medium tabular-nums transition-colors ${tileClasses}`}
                >
                  <span>{originalIndex + 1}</span>
                  {isFlagged && (
                    <span
                      aria-hidden="true"
                      className="absolute right-0.5 top-0.5 text-amber-600 dark:text-amber-400"
                    >
                      <Flag className="h-2.5 w-2.5 fill-current" />
                    </span>
                  )}
                  {!isCurrent && revealResults && isCorrect && (
                    <span
                      aria-hidden="true"
                      className="sr-only"
                    >
                      Correct
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Chunked Page Controls for Large JSON Datasets */}
        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              {rangeStart}–{rangeEnd} / {indexedEntries.length}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Compact Dual-Coded Legend */}
        <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-100 pt-4 text-[11px] text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded border border-slate-900 bg-slate-900 dark:border-blue-500 dark:bg-blue-600" />
            <span>Current</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900" />
            <span>Unanswered</span>
          </div>
          {revealResults ? (
            <>
              <div className="flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded border border-emerald-400 bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950" />
                <span>Correct</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded border border-rose-400 bg-rose-100 dark:border-rose-700 dark:bg-rose-950" />
                <span>Incorrect</span>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded border border-blue-400 bg-blue-100 dark:border-blue-700 dark:bg-blue-950" />
              <span>Answered</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Flag className="h-3 w-3 fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-400" />
            <span>Flagged</span>
          </div>
        </div>
      </div>

      {/* Sidebar Actions */}
      <div className="space-y-2 border-t border-slate-200 p-4 dark:border-slate-800">
        <button
          type="button"
          onClick={() => {
            onFinishQuiz();
            onCloseMobile();
          }}
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
        >
          {submitted ? 'View Score Summary' : 'Finish & View Summary'}
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetSession}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenImport();
              onCloseMobile();
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Load JSON
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed-Height Sticky Sidebar */}
      <aside className="hidden lg:sticky lg:top-[84px] lg:block lg:h-[calc(100vh-108px)] lg:w-[300px] lg:shrink-0 lg:overflow-hidden lg:rounded-2xl lg:border lg:border-slate-200 lg:bg-white dark:lg:border-slate-800 dark:lg:bg-slate-950">
        {content}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Question Navigator"
        >
          <button
            type="button"
            aria-label="Close overlay"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[1px]"
          />
          <div className="relative z-10 flex h-full w-full max-w-[320px] flex-col border-l border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-950">
            {content}
          </div>
        </div>
      )}
    </>
  );
}
