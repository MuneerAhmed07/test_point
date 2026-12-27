import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { NormalizedQuestion, OptionKey, QuizMode } from '../types/quiz';
import { ExplanationView } from './ExplanationView';

interface QuestionStageProps {
  question: NormalizedQuestion;
  questionNumber: number;
  totalQuestions: number;
  selectedOption: OptionKey | undefined;
  isFlagged: boolean;
  mode: QuizMode;
  submitted: boolean;
  onSelectOption: (option: OptionKey) => void;
  onClearAnswer: () => void;
  onToggleFlag: () => void;
  onPrev: () => void;
  onNext: () => void;
  onFinish: () => void;
}

export function QuestionStage({
  question,
  questionNumber,
  totalQuestions,
  selectedOption,
  isFlagged,
  mode,
  submitted,
  onSelectOption,
  onClearAnswer,
  onToggleFlag,
  onPrev,
  onNext,
  onFinish,
}: QuestionStageProps) {
  const isFirst = questionNumber === 1;
  const isLast = questionNumber === totalQuestions;
  const hasAnswered = Boolean(selectedOption);
  const revealFeedback = (mode === 'practice' && hasAnswered) || submitted;
  const isCorrect = selectedOption === question.correctOption;

  return (
    <section
      key={question.id}
      aria-label={`Question ${questionNumber} of ${totalQuestions}`}
      className="animate-panel-enter flex flex-col rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
    >
      {/* Question Metadata Row (Zero-Pill Unboxed Text) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-8 dark:border-slate-800/80">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
            Question {questionNumber} of {totalQuestions}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {question.categoryName}
          </span>
          {question.subcategoryName && (
            <>
              <span aria-hidden="true">·</span>
              <span>{question.subcategoryName}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {hasAnswered && mode === 'practice' && !submitted && (
            <button
              type="button"
              onClick={onClearAnswer}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </button>
          )}
          <button
            type="button"
            onClick={onToggleFlag}
            aria-pressed={isFlagged}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              isFlagged
                ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Flag
              className={`h-3.5 w-3.5 ${isFlagged ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            {isFlagged ? 'Flagged' : 'Flag'}
          </button>
        </div>
      </div>

      {/* Main Question Body */}
      <div className="px-5 py-6 sm:px-8 sm:py-8">
        <h1 className="font-display max-w-[68ch] text-xl font-semibold leading-snug tracking-[-0.015em] text-slate-900 sm:text-2xl sm:leading-[1.35] dark:text-white">
          {question.title}
        </h1>

        {/* Options List */}
        <div
          className="mt-7 space-y-3"
          role="radiogroup"
          aria-label="Answer options"
        >
          {question.options.map((option) => {
            const isSelected = selectedOption === option.key;
            const isOptionCorrect = option.key === question.correctOption;

            let cardClasses =
              'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-100 dark:hover:border-slate-700 dark:hover:bg-slate-900';
            let keyClasses =
              'border-slate-200 bg-slate-50 text-slate-600 group-hover:border-slate-300 group-hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
            let feedbackBadge: 'correct' | 'incorrect' | 'selected' | null = null;

            if (revealFeedback) {
              if (isOptionCorrect) {
                cardClasses =
                  'border-emerald-400 bg-emerald-50/80 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/45 dark:text-emerald-100';
                keyClasses =
                  'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-slate-950';
                feedbackBadge = 'correct';
              } else if (isSelected && !isOptionCorrect) {
                cardClasses =
                  'border-rose-400 bg-rose-50/80 text-rose-950 dark:border-rose-700 dark:bg-rose-950/45 dark:text-rose-100';
                keyClasses =
                  'border-rose-600 bg-rose-600 text-white dark:border-rose-500 dark:bg-rose-500 dark:text-white';
                feedbackBadge = 'incorrect';
              } else {
                cardClasses =
                  'border-slate-200/80 bg-white text-slate-500 dark:border-slate-800/70 dark:bg-slate-900/20 dark:text-slate-400';
              }
            } else if (isSelected) {
              cardClasses =
                'border-blue-600 bg-blue-50/75 text-blue-950 dark:border-blue-500 dark:bg-blue-950/45 dark:text-blue-100';
              keyClasses =
                'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-500 dark:text-white';
              feedbackBadge = 'selected';
            }

            const locked = submitted || (mode === 'practice' && hasAnswered);

            return (
              <button
                key={option.key}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={submitted}
                onClick={() => {
                  if (!submitted) {
                    onSelectOption(option.key);
                  }
                }}
                className={`group flex min-h-[56px] w-full items-center justify-between gap-4 rounded-xl border px-4 py-3.5 text-left transition-colors sm:px-5 ${cardClasses} ${
                  submitted ? 'cursor-default' : 'cursor-pointer'
                } ${locked && !isSelected && !isOptionCorrect ? 'opacity-80' : ''}`}
              >
                <span className="flex items-center gap-3.5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-semibold transition-colors ${keyClasses}`}
                  >
                    {option.key}
                  </span>
                  <span className="text-[15px] font-medium leading-snug sm:text-[15.5px]">
                    {option.text}
                  </span>
                </span>

                {feedbackBadge === 'correct' && (
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Correct</span>
                  </span>
                )}

                {feedbackBadge === 'incorrect' && (
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Incorrect</span>
                  </span>
                )}

                {feedbackBadge === 'selected' && (
                  <span className="shrink-0 text-xs font-semibold text-blue-700 dark:text-blue-300">
                    Selected
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Result & Explanation (Practice Mode or Submitted) */}
        {revealFeedback && (
          <div className="mt-6 space-y-3" aria-live="polite">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {hasAnswered ? (
                isCorrect ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Correct answer
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-400">
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    Incorrect — correct option is {question.correctOption}
                  </span>
                )
              ) : (
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Unanswered — correct option is {question.correctOption}
                </span>
              )}
            </div>

            <ExplanationView explanation={question.explanation} />
          </div>
        )}
      </div>

      {/* Bottom Previous / Next Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:px-8 dark:border-slate-800">
        <button
          type="button"
          onClick={onPrev}
          disabled={isFirst}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </button>

        <span className="hidden text-xs text-slate-400 sm:inline dark:text-slate-500">
          Keys: A–{question.options[question.options.length - 1]?.key ?? 'D'} to select · ← / → to navigate · F to flag
        </span>

        {isLast ? (
          <button
            type="button"
            onClick={onFinish}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            Finish &amp; Summary
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100"
          >
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
