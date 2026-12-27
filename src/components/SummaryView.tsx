import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Flag,
  MinusCircle,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import type { NormalizedQuestion, OptionKey, ReviewFilter } from '../types/quiz';
import { calculateCategoryBreakdown } from '../utils/dataset';
import { ExplanationView } from './ExplanationView';

interface SummaryViewProps {
  questions: NormalizedQuestion[];
  answers: Record<string, OptionKey>;
  flagged: Record<string, boolean>;
  scopeLabel: string;
  onRetakeAll: () => void;
  onPracticeMissed: () => void;
  onJumpToQuestion: (index: number) => void;
  onBackToQuiz: () => void;
}

export function SummaryView({
  questions,
  answers,
  flagged,
  scopeLabel,
  onRetakeAll,
  onPracticeMissed,
  onJumpToQuestion,
  onBackToQuiz,
}: SummaryViewProps) {
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const summary = useMemo(() => {
    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;
    let flaggedCount = 0;

    for (const q of questions) {
      if (flagged[q.id]) flaggedCount += 1;
      const choice = answers[q.id];
      if (!choice) unanswered += 1;
      else if (choice === q.correctOption) correct += 1;
      else incorrect += 1;
    }

    const total = questions.length;
    const answered = correct + incorrect;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    const answeredAccuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;

    return {
      total,
      answered,
      correct,
      incorrect,
      unanswered,
      flaggedCount,
      accuracy,
      answeredAccuracy,
    };
  }, [questions, answers, flagged]);

  const categories = useMemo(
    () => calculateCategoryBreakdown(questions, answers),
    [questions, answers],
  );

  const reviewItems = useMemo(() => {
    return questions
      .map((question, originalIndex) => {
        const selected = answers[question.id];
        const status: 'correct' | 'incorrect' | 'unanswered' = !selected
          ? 'unanswered'
          : selected === question.correctOption
            ? 'correct'
            : 'incorrect';
        return {
          question,
          originalIndex,
          selected,
          status,
          isFlagged: Boolean(flagged[question.id]),
        };
      })
      .filter((item) => {
        if (filter === 'all') return true;
        if (filter === 'flagged') return item.isFlagged;
        return item.status === filter;
      });
  }, [questions, answers, flagged, filter]);

  const performanceMessage =
    summary.accuracy >= 85
      ? 'Strong mastery across this set.'
      : summary.accuracy >= 60
        ? 'Solid progress — review the missed questions below to close the gap.'
        : summary.answered === 0
          ? 'No answers submitted yet. Head back to the quiz to begin.'
          : 'Good starting baseline — focus on the explanations for missed items.';

  const hasMissedOrSkipped = summary.incorrect + summary.unanswered > 0;

  return (
    <div className="animate-panel-enter space-y-8">
      {/* Score Overview Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Score Summary · {scopeLabel}
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-5xl dark:text-white">
                {summary.correct}
                <span className="text-2xl font-medium text-slate-400 sm:text-3xl dark:text-slate-500">
                  {' '}
                  / {summary.total}
                </span>
              </h1>
              <span className="font-mono text-2xl font-semibold text-blue-700 tabular-nums dark:text-blue-400">
                {summary.accuracy}%
              </span>
            </div>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {performanceMessage}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToQuiz}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Quiz
            </button>

            {hasMissedOrSkipped && summary.answered > 0 && (
              <button
                type="button"
                onClick={onPracticeMissed}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 transition-colors hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-950"
              >
                <Target className="h-4 w-4" aria-hidden="true" />
                Practice Missed ({summary.incorrect + summary.unanswered})
              </button>
            )}

            <button
              type="button"
              onClick={onRetakeAll}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Retake Quiz
            </button>
          </div>
        </div>

        {/* Hairline Key Metric Strip */}
        <div className="mt-8 grid grid-cols-2 gap-6 border-t border-slate-100 pt-6 sm:grid-cols-4 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Correct
            </div>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
              {summary.correct}
            </p>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-400">
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Incorrect
            </div>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
              {summary.incorrect}
            </p>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Unanswered
            </div>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
              {summary.unanswered}
            </p>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              Flagged
            </div>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
              {summary.flaggedCount}
            </p>
          </div>
        </div>
      </section>

      {/* Category Breakdown */}
      {categories.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-950">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Breakdown by Category
            </h2>
            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
              Accuracy among answered: {summary.answeredAccuracy}%
            </p>
          </div>

          <div className="space-y-5">
            {categories.map((cat) => (
              <div key={cat.categoryId}>
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-900 dark:text-white">
                    {cat.categoryName}
                  </span>
                  <span className="font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
                    {cat.correct}/{cat.total} correct · {cat.accuracy}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-700 dark:bg-blue-500"
                    style={{ width: `${cat.accuracy}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  <span>{cat.correct} correct</span>
                  <span aria-hidden="true">·</span>
                  <span>{cat.incorrect} incorrect</span>
                  <span aria-hidden="true">·</span>
                  <span>{cat.unanswered} unanswered</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Detailed Answer Review */}
      <section className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-col gap-4 border-b border-slate-200 p-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Answer Review
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Inspect every question, compare your selection, and read the explanation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
            {(
              [
                { id: 'all', label: `All (${summary.total})` },
                { id: 'incorrect', label: `Incorrect (${summary.incorrect})` },
                { id: 'correct', label: `Correct (${summary.correct})` },
                { id: 'unanswered', label: `Skipped (${summary.unanswered})` },
                { id: 'flagged', label: `Flagged (${summary.flaggedCount})` },
              ] as Array<{ id: ReviewFilter; label: string }>
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors tabular-nums ${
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

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {reviewItems.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No questions match the selected filter.
            </div>
          ) : (
            reviewItems.map(({ question, originalIndex, selected, status, isFlagged }) => {
              const isExpanded = expandedId === question.id;
              const selectedText = selected
                ? question.options.find((opt) => opt.key === selected)?.text
                : null;
              const correctText = question.options.find(
                (opt) => opt.key === question.correctOption,
              )?.text;

              return (
                <article key={question.id} className="px-5 py-5 sm:px-8">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                          Q{originalIndex + 1}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {question.categoryName}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        {status === 'correct' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Correct
                          </span>
                        )}
                        {status === 'incorrect' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-400">
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Incorrect
                          </span>
                        )}
                        {status === 'unanswered' && (
                          <span className="inline-flex items-center gap-1 font-medium text-slate-500 dark:text-slate-400">
                            <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Skipped
                          </span>
                        )}
                        {isFlagged && (
                          <>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                              <Flag className="h-3 w-3 fill-current" aria-hidden="true" />
                              Flagged
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-2 max-w-[72ch] text-[15.5px] font-medium leading-snug text-slate-900 dark:text-white">
                        {question.title}
                      </h3>

                      <div className="mt-2.5 flex flex-col gap-1 text-sm text-slate-600 dark:text-slate-300">
                        <p>
                          <span className="text-slate-500 dark:text-slate-400">Your answer: </span>
                          {selected ? (
                            <span
                              className={`font-medium ${
                                status === 'correct'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-rose-700 dark:text-rose-400'
                              }`}
                            >
                              {selected}. {selectedText}
                            </span>
                          ) : (
                            <span className="text-slate-500 dark:text-slate-400">Not answered</span>
                          )}
                        </p>
                        {status !== 'correct' && (
                          <p>
                            <span className="text-slate-500 dark:text-slate-400">
                              Correct answer:{' '}
                            </span>
                            <span className="font-medium text-emerald-700 dark:text-emerald-400">
                              {question.correctOption}. {correctText}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : question.id)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        {isExpanded ? 'Hide note' : 'Explanation'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onJumpToQuestion(originalIndex)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/60"
                      >
                        Open
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4">
                      <ExplanationView explanation={question.explanation} compact />
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
