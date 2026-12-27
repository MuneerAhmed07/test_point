import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronRight,
  LayoutGrid,
  Moon,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import { CategoriesView } from './components/CategoriesView';
import { Header } from './components/Header';
import { ImportView } from './components/ImportView';
import { PaginationSidebar } from './components/PaginationSidebar';
import { QuestionStage } from './components/QuestionStage';
import { SubcategoriesView } from './components/SubcategoriesView';
import { SummaryView } from './components/SummaryView';
import type {
  AppView,
  NormalizedDataset,
  OptionKey,
  QuizMode,
} from './types/quiz';
import {
  DEFAULT_DATASET_URL,
  formatExportDate,
  parseAndNormalizeDataset,
} from './utils/dataset';

const THEME_STORAGE_KEY = 'prepmaster-theme';
const PROGRESS_PREFIX = 'prepmaster-progress-';

interface StoredProgress {
  answers: Record<string, OptionKey>;
  flagged: Record<string, boolean>;
}

function readStoredProgress(fingerprint: string): StoredProgress | null {
  try {
    const raw = window.localStorage.getItem(`${PROGRESS_PREFIX}${fingerprint}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      answers: parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {},
      flagged: parsed.flagged && typeof parsed.flagged === 'object' ? parsed.flagged : {},
    };
  } catch {
    return null;
  }
}

function writeStoredProgress(fingerprint: string, progress: StoredProgress): void {
  try {
    window.localStorage.setItem(`${PROGRESS_PREFIX}${fingerprint}`, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [dataset, setDataset] = useState<NormalizedDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<AppView>('categories');
  const [mode, setMode] = useState<QuizMode>('practice');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<string>('all');
  const [missedOnlyIds, setMissedOnlyIds] = useState<string[] | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  const applyDataset = useCallback((nextDataset: NormalizedDataset, restoreSaved: boolean) => {
    setDataset(nextDataset);
    setSelectedCategoryId('all');
    setSelectedSubcategoryId('all');
    setMissedOnlyIds(null);
    setCurrentIndex(0);
    setSubmitted(false);
    setActiveView('categories');

    if (restoreSaved) {
      const saved = readStoredProgress(nextDataset.fingerprint);
      if (saved) {
        setAnswers(saved.answers);
        setFlagged(saved.flagged);
        return;
      }
    }

    setAnswers({});
    setFlagged({});
  }, []);

  const loadDefaultDataset = useCallback(async (restoreSaved = true) => {
    setLoading(true);
    setLoadError(null);
    try {
      const resolvedUrl = new URL(DEFAULT_DATASET_URL, document.baseURI).toString();
      const response = await fetch(resolvedUrl, { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} loading ${DEFAULT_DATASET_URL}`);
      }
      const contentType = response.headers.get('content-type') ?? '';
      if (contentType.includes('text/html')) {
        throw new Error('Server returned HTML instead of prepmaster-backup.json');
      }
      const json: unknown = await response.json();
      const result = parseAndNormalizeDataset(json, 'prepmaster-backup.json');
      if (result.error || !result.dataset) {
        throw new Error(result.error ?? 'Failed to parse JSON dataset.');
      }
      applyDataset(result.dataset, restoreSaved);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? `Could not load the default JSON file (${err.message}). You can upload a JSON file directly.`
          : 'Could not load the default JSON file. You can upload a JSON file directly.',
      );
    } finally {
      setLoading(false);
    }
  }, [applyDataset]);

  useEffect(() => {
    void loadDefaultDataset(true);
  }, [loadDefaultDataset]);

  // Persist local progress safely whenever answers or flags change
  useEffect(() => {
    if (!dataset) return;
    writeStoredProgress(dataset.fingerprint, { answers, flagged });
  }, [dataset, answers, flagged]);

  // Available subcategories inside the selected category
  const availableSubcategories = useMemo(() => {
    if (!dataset || selectedCategoryId === 'all') return [];
    const usedIds = new Set(
      dataset.questions
        .filter((q) => q.categoryId === selectedCategoryId && q.subcategoryId)
        .map((q) => q.subcategoryId as string),
    );
    return dataset.subcategories.filter((sub) => usedIds.has(sub.id));
  }, [dataset, selectedCategoryId]);

  // Filtered active question pool
  const activeQuestions = useMemo(() => {
    if (!dataset) return [];
    if (missedOnlyIds) {
      const idSet = new Set(missedOnlyIds);
      return dataset.questions.filter((q) => idSet.has(q.id));
    }
    return dataset.questions.filter((q) => {
      if (selectedCategoryId !== 'all' && q.categoryId !== selectedCategoryId) {
        return false;
      }
      if (selectedSubcategoryId === 'uncategorized') {
        return !q.subcategoryId;
      }
      if (selectedSubcategoryId !== 'all' && q.subcategoryId !== selectedSubcategoryId) {
        return false;
      }
      return true;
    });
  }, [dataset, selectedCategoryId, selectedSubcategoryId, missedOnlyIds]);

  const activeCategory = useMemo(() => {
    if (!dataset || selectedCategoryId === 'all') return null;
    return dataset.categories.find((c) => c.id === selectedCategoryId) ?? null;
  }, [dataset, selectedCategoryId]);

  const safeIndex =
    activeQuestions.length > 0 ? Math.min(currentIndex, activeQuestions.length - 1) : 0;
  const currentQuestion = activeQuestions[safeIndex] ?? null;

  const scopeLabel = useMemo(() => {
    if (!dataset) return 'All Questions';
    if (missedOnlyIds) return 'Missed Questions Practice';
    if (selectedCategoryId === 'all') return 'All Categories';
    const cat = dataset.categories.find((c) => c.id === selectedCategoryId);
    if (selectedSubcategoryId === 'uncategorized') {
      return `${cat?.name ?? 'Category'} · General MCQs`;
    }
    if (selectedSubcategoryId !== 'all') {
      const sub = dataset.subcategories.find((s) => s.id === selectedSubcategoryId);
      if (sub) return `${cat?.name ?? 'Category'} · ${sub.name}`;
    }
    return cat?.name ?? 'Selected Category';
  }, [dataset, selectedCategoryId, selectedSubcategoryId, missedOnlyIds]);

  const handleOpenCategory = (categoryId: string) => {
    setMissedOnlyIds(null);
    setSelectedCategoryId(categoryId);
    setSelectedSubcategoryId('all');
    setCurrentIndex(0);
    setSubmitted(false);
    setActiveView('subcategories');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSubcategory = (subcategoryId: string | 'all' | 'uncategorized') => {
    setMissedOnlyIds(null);
    setSelectedSubcategoryId(subcategoryId);
    setCurrentIndex(0);
    setSubmitted(false);
    setActiveView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSubcategory = (subcategoryId: string) => {
    setMissedOnlyIds(null);
    setSelectedSubcategoryId(subcategoryId);
    setCurrentIndex(0);
    setSubmitted(false);
  };

  const handleSelectOption = useCallback(
    (option: OptionKey) => {
      if (!currentQuestion || submitted) return;
      if (mode === 'practice' && answers[currentQuestion.id]) return;
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: option }));
    },
    [currentQuestion, submitted, mode, answers],
  );

  const handleClearAnswer = useCallback(() => {
    if (!currentQuestion || submitted) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
  }, [currentQuestion, submitted]);

  const handleToggleFlag = useCallback(() => {
    if (!currentQuestion) return;
    setFlagged((prev) => ({ ...prev, [currentQuestion.id]: !prev[currentQuestion.id] }));
  }, [currentQuestion]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => Math.min(Math.max(0, activeQuestions.length - 1), prev + 1));
  }, [activeQuestions.length]);

  const handleFinishQuiz = () => {
    setSubmitted(true);
    setActiveView('summary');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetActiveSet = () => {
    const ids = new Set(activeQuestions.map((q) => q.id));
    setAnswers((prev) => {
      const next = { ...prev };
      for (const id of ids) delete next[id];
      return next;
    });
    setFlagged((prev) => {
      const next = { ...prev };
      for (const id of ids) delete next[id];
      return next;
    });
    setSubmitted(false);
    setCurrentIndex(0);
    setActiveView('quiz');
  };

  const handlePracticeMissed = () => {
    const missed = activeQuestions
      .filter((q) => {
        const chosen = answers[q.id];
        return !chosen || chosen !== q.correctOption;
      })
      .map((q) => q.id);

    if (missed.length === 0) return;
    setAnswers((prev) => {
      const next = { ...prev };
      for (const id of missed) delete next[id];
      return next;
    });
    setMissedOnlyIds(missed);
    setSubmitted(false);
    setCurrentIndex(0);
    setActiveView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Keyboard shortcuts when inside Quiz view
  useEffect(() => {
    if (activeView !== 'quiz' || !currentQuestion) return;

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const key = event.key.toLowerCase();
      if (key === 'arrowleft') {
        event.preventDefault();
        handlePrev();
        return;
      }
      if (key === 'arrowright') {
        event.preventDefault();
        handleNext();
        return;
      }
      if (key === 'f') {
        event.preventDefault();
        handleToggleFlag();
        return;
      }

      const keyMap: Record<string, OptionKey> = {
        a: 'A',
        b: 'B',
        c: 'C',
        d: 'D',
        e: 'E',
        '1': 'A',
        '2': 'B',
        '3': 'C',
        '4': 'D',
        '5': 'E',
      };
      const optionKey = keyMap[key];
      if (optionKey && currentQuestion.options.some((opt) => opt.key === optionKey)) {
        event.preventDefault();
        handleSelectOption(optionKey);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, currentQuestion, handlePrev, handleNext, handleSelectOption, handleToggleFlag]);

  const brandName = dataset?.platform || 'PrepMaster';
  const primaryLabel =
    activeView === 'categories'
      ? activeCategory
        ? `Resume ${activeCategory.name}`
        : 'View Summary'
      : activeView === 'subcategories'
        ? activeCategory
          ? `Start ${activeCategory.name}`
          : 'Categories'
        : activeView === 'quiz'
          ? submitted
            ? 'View Summary'
            : 'Finish Quiz'
          : activeCategory
            ? 'Back to Quiz'
            : 'Categories';

  const handlePrimaryAction = () => {
    if (activeView === 'categories') {
      if (activeCategory) {
        setActiveView('quiz');
      } else {
        setActiveView('summary');
      }
    } else if (activeView === 'subcategories') {
      handleOpenSubcategory('all');
    } else if (activeView === 'quiz') {
      handleFinishQuiz();
    } else if (activeCategory) {
      setActiveView('quiz');
    } else {
      setActiveView('categories');
    }
  };

  const formattedDate = formatExportDate(dataset?.exportedAt ?? null);

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <Header
        brandName={brandName}
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onPrimaryAction={handlePrimaryAction}
        primaryLabel={primaryLabel}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Loading State */}
        {loading && (
          <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-950">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Loading question bank from JSON...
            </p>
          </div>
        )}

        {/* Load Error State */}
        {!loading && loadError && !dataset && (
          <div className="mx-auto max-w-2xl space-y-6">
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="space-y-2">
                <p className="font-semibold">Unable to load default JSON file</p>
                <p>{loadError}</p>
                <button
                  type="button"
                  onClick={() => void loadDefaultDataset(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Active App Content */}
        {!loading && dataset && (
          <>
            {activeView === 'categories' && (
              <CategoriesView
                dataset={dataset}
                answers={answers}
                darkMode={darkMode}
                onToggleDarkMode={() => setDarkMode((prev) => !prev)}
                onSelectCategory={handleOpenCategory}
                onOpenImport={() => {
                  setActiveView('import');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activeView === 'subcategories' && (
              activeCategory ? (
                <SubcategoriesView
                  dataset={dataset}
                  category={activeCategory}
                  answers={answers}
                  darkMode={darkMode}
                  onToggleDarkMode={() => setDarkMode((prev) => !prev)}
                  onBackToCategories={() => {
                    setActiveView('categories');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onSelectSubcategory={handleOpenSubcategory}
                />
              ) : (
                <CategoriesView
                  dataset={dataset}
                  answers={answers}
                  darkMode={darkMode}
                  onToggleDarkMode={() => setDarkMode((prev) => !prev)}
                  onSelectCategory={handleOpenCategory}
                  onOpenImport={() => {
                    setActiveView('import');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )
            )}

            {activeView === 'import' && (
              <div className="mx-auto max-w-5xl">
                <ImportView
                  currentDataset={dataset}
                  onLoadDataset={(next) => {
                    applyDataset(next, false);
                  }}
                  onReloadBuiltIn={() => loadDefaultDataset(false)}
                  reloadingBuiltIn={loading}
                />
              </div>
            )}

            {activeView === 'summary' && (
              <div className="mx-auto max-w-5xl">
                <SummaryView
                  questions={activeQuestions}
                  answers={answers}
                  flagged={flagged}
                  scopeLabel={scopeLabel}
                  onRetakeAll={handleResetActiveSet}
                  onPracticeMissed={handlePracticeMissed}
                  onJumpToQuestion={(index) => {
                    const target = activeQuestions[index];
                    if (selectedCategoryId === 'all' && target) {
                      const catQuestions = dataset.questions.filter(
                        (q) =>
                          q.categoryId === target.categoryId &&
                          (target.subcategoryId
                            ? q.subcategoryId === target.subcategoryId
                            : !q.subcategoryId),
                      );
                      const localIndex = Math.max(
                        0,
                        catQuestions.findIndex((q) => q.id === target.id),
                      );
                      setSelectedCategoryId(target.categoryId);
                      setSelectedSubcategoryId(target.subcategoryId ?? 'uncategorized');
                      setCurrentIndex(localIndex);
                    } else {
                      setCurrentIndex(index);
                    }
                    setActiveView('quiz');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onBackToQuiz={() => {
                    setActiveView(activeCategory ? 'quiz' : 'categories');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              </div>
            )}

            {activeView === 'quiz' && (
              <div className="space-y-5">
                {/* Breadcrumb back to Categories -> Subcategories */}
                <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveView('categories');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="font-medium transition-colors hover:text-slate-900 dark:hover:text-white"
                  >
                    Categories
                  </button>
                  {activeCategory && (
                    <>
                      <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => {
                          setActiveView('subcategories');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="font-medium transition-colors hover:text-slate-900 dark:hover:text-white"
                      >
                        {activeCategory.name}
                      </button>
                    </>
                  )}
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {missedOnlyIds
                      ? 'Missed Questions'
                      : selectedCategoryId === 'all'
                        ? 'All Questions'
                        : selectedSubcategoryId === 'uncategorized'
                          ? 'General MCQs'
                          : selectedSubcategoryId === 'all'
                            ? `All ${activeCategory?.name ?? ''} MCQs`
                            : dataset.subcategories.find((s) => s.id === selectedSubcategoryId)?.name ??
                              'Practice Set'}
                  </span>
                </nav>

                {/* Compact Workspace Toolbar */}
                <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
                  {/* Left: Isolated Category Scope & Subcategory Filter */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-display text-base font-semibold text-slate-900 dark:text-white">
                        {activeCategory?.name ?? 'All Questions'}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        · {activeQuestions.length}{' '}
                        {activeQuestions.length === 1 ? 'MCQ' : 'MCQs'}
                      </span>
                    </div>

                    {availableSubcategories.length > 1 && !missedOnlyIds && (
                      <select
                        aria-label="Filter by subcategory"
                        value={selectedSubcategoryId}
                        onChange={(event) => handleSelectSubcategory(event.target.value)}
                        className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <option value="all">All subcategories</option>
                        {availableSubcategories.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.name}
                          </option>
                        ))}
                      </select>
                    )}

                    {missedOnlyIds && (
                      <button
                        type="button"
                        onClick={() => {
                          setMissedOnlyIds(null);
                          setCurrentIndex(0);
                        }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-medium text-blue-800 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                      >
                        Missed only ({missedOnlyIds.length})
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {/* Right: Mode Toggle, Theme & Mobile Navigator Trigger */}
                  <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
                    <div
                      className="flex items-center gap-1 rounded-lg bg-slate-200/60 p-1 dark:bg-slate-900"
                      role="group"
                      aria-label="Quiz mode"
                    >
                      <button
                        type="button"
                        aria-pressed={mode === 'practice'}
                        onClick={() => setMode('practice')}
                        className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                          mode === 'practice'
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        Practice
                      </button>
                      <button
                        type="button"
                        aria-pressed={mode === 'exam'}
                        onClick={() => setMode('exam')}
                        className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                          mode === 'exam'
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        Exam Mode
                      </button>
                    </div>

                    <div className="flex items-center gap-2">

                      <button
                        type="button"
                        onClick={() => setDarkMode((prev) => !prev)}
                        aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white"
                      >
                        {darkMode ? (
                          <Sun className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Moon className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setMobileSidebarOpen(true)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 lg:hidden dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
                      >
                        <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                        Questions
                      </button>
                    </div>
                  </div>
                </div>

                {/* Main Split Layout: Question Stage + Pagination Sidebar */}
                <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1">
                    {currentQuestion ? (
                      <QuestionStage
                        question={currentQuestion}
                        questionNumber={safeIndex + 1}
                        totalQuestions={activeQuestions.length}
                        selectedOption={answers[currentQuestion.id]}
                        isFlagged={Boolean(flagged[currentQuestion.id])}
                        mode={mode}
                        submitted={submitted}
                        onSelectOption={handleSelectOption}
                        onClearAnswer={handleClearAnswer}
                        onToggleFlag={handleToggleFlag}
                        onPrev={handlePrev}
                        onNext={handleNext}
                        onFinish={handleFinishQuiz}
                      />
                    ) : (
                      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-950">
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                          No questions available for the selected filter.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveView('categories')}
                          className="mt-3 text-sm font-medium text-blue-700 hover:underline dark:text-blue-400"
                        >
                          Back to categories
                        </button>
                      </div>
                    )}
                  </div>

                  <PaginationSidebar
                    questions={activeQuestions}
                    currentIndex={safeIndex}
                    answers={answers}
                    flagged={flagged}
                    mode={mode}
                    submitted={submitted}
                    onSelectIndex={(index) => {
                      setCurrentIndex(index);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onFinishQuiz={handleFinishQuiz}
                    onResetSession={handleResetActiveSet}
                    onOpenImport={() => setActiveView('import')}
                    mobileOpen={mobileSidebarOpen}
                    onCloseMobile={() => setMobileSidebarOpen(false)}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200/80 py-5 dark:border-slate-800/80">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:px-6 lg:px-8 dark:text-slate-400">
          <span>
            {brandName} · Static JSON-driven MCQ practice
          </span>
          {dataset && (
            <span className="tabular-nums">
              {dataset.questions.length} questions · {dataset.categories.length} categories
              {formattedDate ? ` · Exported ${formattedDate}` : ''}
            </span>
          )}
        </div>
      </footer>
    </div>
  );
}
