export type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

export interface RawCategory {
  id: string;
  name: string;
  description?: string | null;
  is_active?: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export interface RawSubcategory {
  id: string;
  category_id: string;
  name: string;
  description?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface RawQuestion {
  id: string;
  category_id?: string | null;
  subcategory_id?: string | null;
  question_title: string;
  option_a?: string | null;
  option_b?: string | null;
  option_c?: string | null;
  option_d?: string | null;
  option_e?: string | null;
  correct_option: string;
  explanation?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface RawQuizDataset {
  exported_at?: string;
  platform?: string;
  version?: number;
  categories?: RawCategory[];
  subcategories?: RawSubcategory[];
  questions: RawQuestion[];
}

export interface QuizOption {
  key: OptionKey;
  text: string;
}

export interface NormalizedQuestion {
  id: string;
  categoryId: string;
  categoryName: string;
  subcategoryId: string | null;
  subcategoryName: string | null;
  title: string;
  options: QuizOption[];
  correctOption: OptionKey;
  explanation: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NormalizedDataset {
  fingerprint: string;
  platform: string;
  version: number | null;
  exportedAt: string | null;
  sourceLabel: string;
  categories: RawCategory[];
  subcategories: RawSubcategory[];
  questions: NormalizedQuestion[];
}

export type QuizMode = 'practice' | 'exam';
export type AppView = 'categories' | 'subcategories' | 'quiz' | 'summary' | 'import';
export type ReviewFilter = 'all' | 'correct' | 'incorrect' | 'unanswered' | 'flagged';

export interface CategoryBreakdown {
  categoryId: string;
  categoryName: string;
  total: number;
  answered: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  accuracy: number;
}

export interface ExplanationBlock {
  type: 'heading' | 'paragraph' | 'ordered' | 'unordered';
  text?: string;
  items?: Array<{ marker: string; text: string; nested?: boolean }>;
}
