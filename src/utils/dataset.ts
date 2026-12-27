import type {
  CategoryBreakdown,
  ExplanationBlock,
  NormalizedDataset,
  NormalizedQuestion,
  OptionKey,
  QuizOption,
  RawCategory,
  RawQuestion,
  RawQuizDataset,
  RawSubcategory,
} from '../types/quiz';

export const DEFAULT_DATASET_URL = `${import.meta.env.BASE_URL}assets/aistudio/prepmaster-backup.json`;
const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

function normalizeOptionKey(raw: unknown): OptionKey | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase().replace(/^OPTION[_\s-]*/, '');
  if (OPTION_KEYS.includes(cleaned as OptionKey)) {
    return cleaned as OptionKey;
  }
  return null;
}

function buildFingerprint(source: string, questions: NormalizedQuestion[]): string {
  const sampleIds = questions
    .slice(0, 8)
    .map((q) => q.id)
    .join('|');
  const raw = `${source}::${questions.length}::${sampleIds}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) | 0;
  }
  return `pm-${Math.abs(hash).toString(36)}`;
}

export function parseAndNormalizeDataset(
  input: unknown,
  sourceLabel = 'Uploaded JSON',
): { dataset?: NormalizedDataset; error?: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'The JSON file must be an object containing a "questions" array.' };
  }

  const raw = input as Partial<RawQuizDataset>;

  if (!Array.isArray(raw.questions) || raw.questions.length === 0) {
    return {
      error: 'No questions found. Make sure your JSON includes a non-empty "questions" array.',
    };
  }

  const categories: RawCategory[] = Array.isArray(raw.categories)
    ? raw.categories.filter(
        (c): c is RawCategory =>
          Boolean(c) && typeof c === 'object' && typeof c.id === 'string' && typeof c.name === 'string',
      )
    : [];

  const subcategories: RawSubcategory[] = Array.isArray(raw.subcategories)
    ? raw.subcategories.filter(
        (s): s is RawSubcategory =>
          Boolean(s) &&
          typeof s === 'object' &&
          typeof s.id === 'string' &&
          typeof s.category_id === 'string' &&
          typeof s.name === 'string',
      )
    : [];

  const categoryMap = new Map<string, RawCategory>();
  for (const cat of categories) {
    categoryMap.set(cat.id, cat);
  }

  const subcategoryMap = new Map<string, RawSubcategory>();
  for (const sub of subcategories) {
    subcategoryMap.set(sub.id, sub);
  }

  const normalizedQuestions: NormalizedQuestion[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < raw.questions.length; i += 1) {
    const item = raw.questions[i] as Partial<RawQuestion>;
    if (!item || typeof item !== 'object') continue;

    const title = typeof item.question_title === 'string' ? item.question_title.trim() : '';
    if (!title) continue;

    const options: QuizOption[] = [];
    const optionValues: Record<OptionKey, unknown> = {
      A: item.option_a,
      B: item.option_b,
      C: item.option_c,
      D: item.option_d,
      E: item.option_e,
    };

    for (const key of OPTION_KEYS) {
      const value = optionValues[key];
      if (typeof value === 'string' && value.trim().length > 0) {
        options.push({ key, text: value.trim() });
      }
    }

    if (options.length < 2) continue;

    const correctOption = normalizeOptionKey(item.correct_option);
    if (!correctOption || !options.some((opt) => opt.key === correctOption)) {
      continue;
    }

    const baseId =
      typeof item.id === 'string' && item.id.trim().length > 0 ? item.id.trim() : `q-${i + 1}`;
    let id = baseId;
    if (seenIds.has(id)) {
      id = `${baseId}-${i + 1}`;
    }
    seenIds.add(id);

    const categoryId =
      typeof item.category_id === 'string' && item.category_id.trim().length > 0
        ? item.category_id.trim()
        : 'general';
    const categoryName = categoryMap.get(categoryId)?.name ?? 'General';

    if (!categoryMap.has(categoryId)) {
      const fallbackCat: RawCategory = {
        id: categoryId,
        name: categoryName,
        description: 'Questions loaded from JSON',
        is_active: 1,
      };
      categoryMap.set(categoryId, fallbackCat);
      categories.push(fallbackCat);
    }

    const subcategoryId =
      typeof item.subcategory_id === 'string' && item.subcategory_id.trim().length > 0
        ? item.subcategory_id.trim()
        : null;
    const subcategoryName = subcategoryId ? (subcategoryMap.get(subcategoryId)?.name ?? null) : null;

    normalizedQuestions.push({
      id,
      categoryId,
      categoryName,
      subcategoryId,
      subcategoryName,
      title,
      options,
      correctOption,
      explanation: typeof item.explanation === 'string' ? item.explanation.trim() : '',
      createdAt: item.created_at,
      updatedAt: item.updated_at,
    });
  }

  if (normalizedQuestions.length === 0) {
    return {
      error:
        'Could not find any valid MCQs. Each question requires "question_title", at least two options ("option_a"–"option_e"), and a matching "correct_option" (A–E).',
    };
  }

  const usedCategoryIds = new Set(normalizedQuestions.map((q) => q.categoryId));
  const filteredCategories = categories.filter(
    (c) => usedCategoryIds.has(c.id) && (c.is_active === undefined || Boolean(c.is_active)),
  );
  const finalCategories =
    filteredCategories.length > 0
      ? filteredCategories
      : categories.filter((c) => usedCategoryIds.has(c.id));

  const platform =
    typeof raw.platform === 'string' && raw.platform.trim().length > 0
      ? raw.platform.trim()
      : 'PrepMaster';

  const dataset: NormalizedDataset = {
    fingerprint: buildFingerprint(sourceLabel, normalizedQuestions),
    platform,
    version: typeof raw.version === 'number' ? raw.version : null,
    exportedAt: typeof raw.exported_at === 'string' ? raw.exported_at : null,
    sourceLabel,
    categories: finalCategories,
    subcategories,
    questions: normalizedQuestions,
  };

  return { dataset };
}

export function formatExportDate(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function calculateCategoryBreakdown(
  questions: NormalizedQuestion[],
  answers: Record<string, OptionKey>,
): CategoryBreakdown[] {
  const map = new Map<string, CategoryBreakdown>();

  for (const q of questions) {
    let entry = map.get(q.categoryId);
    if (!entry) {
      entry = {
        categoryId: q.categoryId,
        categoryName: q.categoryName,
        total: 0,
        answered: 0,
        correct: 0,
        incorrect: 0,
        unanswered: 0,
        accuracy: 0,
      };
      map.set(q.categoryId, entry);
    }

    entry.total += 1;
    const selected = answers[q.id];
    if (!selected) {
      entry.unanswered += 1;
    } else {
      entry.answered += 1;
      if (selected === q.correctOption) {
        entry.correct += 1;
      } else {
        entry.incorrect += 1;
      }
    }
  }

  return Array.from(map.values()).map((entry) => ({
    ...entry,
    accuracy: entry.total > 0 ? Math.round((entry.correct / entry.total) * 100) : 0,
  }));
}

export function parseExplanation(raw: string): ExplanationBlock[] {
  if (!raw || !raw.trim()) return [];

  const blocks: ExplanationBlock[] = [];
  const rawParagraphs = raw
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  for (const chunk of rawParagraphs) {
    const lines = chunk
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    let currentList: Array<{ marker: string; text: string; nested?: boolean }> = [];
    let currentListType: 'ordered' | 'unordered' | null = null;

    const flushList = () => {
      if (currentList.length > 0 && currentListType) {
        blocks.push({ type: currentListType, items: currentList });
        currentList = [];
        currentListType = null;
      }
    };

    for (const line of lines) {
      const romanMatch = line.match(/^([ivx]+)\.\s+(.+)$/i);
      const numberMatch = line.match(/^(\d+)\.\s+(.+)$/);
      const bulletMatch = line.match(/^[-•*]\s+(.+)$/);
      const isHeading =
        /^(additional information|note|key points?|summary|important .+):$/i.test(line) ||
        (/^[A-Z][^.!?\n]{2,48}:$/.test(line) && !numberMatch && !romanMatch);

      if (isHeading) {
        flushList();
        blocks.push({ type: 'heading', text: line.replace(/:$/, '') });
      } else if (romanMatch) {
        if (currentListType && currentListType !== 'ordered') flushList();
        currentListType = 'ordered';
        currentList.push({
          marker: `${romanMatch[1].toLowerCase()}.`,
          text: romanMatch[2],
          nested: true,
        });
      } else if (numberMatch) {
        if (currentListType && currentListType !== 'ordered') flushList();
        currentListType = 'ordered';
        currentList.push({
          marker: `${numberMatch[1]}.`,
          text: numberMatch[2],
          nested: false,
        });
      } else if (bulletMatch) {
        if (currentListType && currentListType !== 'unordered') flushList();
        currentListType = 'unordered';
        currentList.push({
          marker: '•',
          text: bulletMatch[1],
          nested: false,
        });
      } else {
        flushList();
        blocks.push({ type: 'paragraph', text: line });
      }
    }

    flushList();
  }

  return blocks;
}

export function buildSampleTemplateJson(): string {
  const sample: RawQuizDataset = {
    exported_at: new Date().toISOString(),
    platform: 'PrepMaster',
    version: 1,
    categories: [
      {
        id: 'cat-sample-1',
        name: 'General Knowledge',
        description: 'Sample category for custom MCQ JSON imports',
        is_active: 1,
      },
    ],
    subcategories: [
      {
        id: 'sub-sample-1',
        category_id: 'cat-sample-1',
        name: 'Sample Practice Set',
        description: 'Replace with your own subcategories and questions',
      },
    ],
    questions: [
      {
        id: 'q-sample-1',
        category_id: 'cat-sample-1',
        subcategory_id: 'sub-sample-1',
        question_title: 'Which protocol secures web traffic with encryption?',
        option_a: 'HTTP',
        option_b: 'HTTPS',
        option_c: 'FTP',
        option_d: 'SMTP',
        option_e: null,
        correct_option: 'B',
        explanation:
          'HTTPS encrypts data in transit using TLS/SSL.\n\n1. HTTP transmits data in plain text.\n2. HTTPS uses port 443 by default.',
      },
    ],
  };
  return JSON.stringify(sample, null, 2);
}
