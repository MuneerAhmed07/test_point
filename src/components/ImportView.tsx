import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileJson,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { NormalizedDataset } from '../types/quiz';
import {
  buildSampleTemplateJson,
  formatExportDate,
  parseAndNormalizeDataset,
} from '../utils/dataset';

interface ImportViewProps {
  currentDataset: NormalizedDataset;
  onLoadDataset: (dataset: NormalizedDataset) => void;
  onReloadBuiltIn: () => Promise<void>;
  reloadingBuiltIn: boolean;
}

export function ImportView({
  currentDataset,
  onLoadDataset,
  onReloadBuiltIn,
  reloadingBuiltIn,
}: ImportViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [rawText, setRawText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const processJsonText = (text: string, sourceLabel: string) => {
    setError(null);
    setSuccessMessage(null);

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      setError('Invalid JSON syntax. Please verify brackets, quotes, and commas.');
      return;
    }

    const result = parseAndNormalizeDataset(parsed, sourceLabel);
    if (result.error || !result.dataset) {
      setError(result.error ?? 'Unable to load this JSON file.');
      return;
    }

    setSuccessMessage(
      `Loaded ${result.dataset.questions.length} questions across ${result.dataset.categories.length} categories from "${sourceLabel}".`,
    );
    onLoadDataset(result.dataset);
  };

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.json') && file.type && !file.type.includes('json')) {
      setError('Please select a valid .json file.');
      return;
    }
    try {
      const content = await file.text();
      processJsonText(content, file.name);
    } catch {
      setError('Could not read the selected file.');
    }
  };

  const handleDownloadTemplate = () => {
    const template = buildSampleTemplateJson();
    const blob = new Blob([template], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'prepmaster-template.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportDate = formatExportDate(currentDataset.exportedAt);

  return (
    <div className="animate-panel-enter space-y-8">
      {/* Intro & Active Dataset Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Load Question Bank JSON
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Everything runs strictly in your browser with no database. Upload or paste any
              PrepMaster-compatible JSON file to render its categories, options, and explanations
              instantly.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Template JSON
            </button>
            <button
              type="button"
              onClick={onReloadBuiltIn}
              disabled={reloadingBuiltIn}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {reloadingBuiltIn ? 'Reloading...' : 'Use Default File'}
            </button>
          </div>
        </div>

        {/* Active Dataset Summary */}
        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-slate-100 pt-5 text-xs text-slate-600 tabular-nums dark:border-slate-800 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-white">
            <FileJson className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            Active: {currentDataset.sourceLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span>{currentDataset.questions.length} MCQs</span>
          <span aria-hidden="true">·</span>
          <span>{currentDataset.categories.length} categories</span>
          {exportDate && (
            <>
              <span aria-hidden="true">·</span>
              <span>Exported {exportDate}</span>
            </>
          )}
        </div>
      </section>

      {/* Feedback Alerts */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{successMessage}</p>
        </div>
      )}

      {/* Upload Dropzone & Paste Panel */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Drag and Drop File Upload */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Upload a .json File
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Supports categories, subcategories, options A–E, correct option, and explanations.
          </p>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              const file = event.dataTransfer.files?.[0];
              if (file) {
                void handleFile(file);
              }
            }}
            className={`mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
              dragging
                ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/50 dark:hover:border-slate-600'
            }`}
          >
            <Upload
              className="h-7 w-7 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <span className="mt-3 text-sm font-medium text-slate-900 dark:text-white">
              Click to browse or drag a JSON file here
            </span>
            <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Processed locally in your browser
            </span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                void handleFile(file);
              }
              event.target.value = '';
            }}
          />
        </section>

        {/* Paste Raw JSON */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Paste JSON Content
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Paste the contents of your backup JSON directly to load and practice.
          </p>

          <textarea
            value={rawText}
            onChange={(event) => setRawText(event.target.value)}
            placeholder='{ "categories": [...], "questions": [...] }'
            spellCheck={false}
            rows={8}
            className="mt-5 w-full flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-slate-900"
          />

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={!rawText.trim()}
              onClick={() => processJsonText(rawText, 'Pasted JSON')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Load Pasted JSON
            </button>
          </div>
        </section>
      </div>

      {/* Expected Schema Reference */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-950">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Expected JSON Structure
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Every question entry supports optional subcategories, option E, and multi-line
          explanations.
        </p>

        <pre className="subtle-scroll mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
{`{
  "platform": "PrepMaster",
  "version": 1,
  "exported_at": "2026-12-27T04:49:55.743Z",
  "categories": [{ "id": "cat-1", "name": "Pak Study", "is_active": 1 }],
  "subcategories": [{ "id": "sub-1", "category_id": "cat-1", "name": "All MCQs" }],
  "questions": [
    {
      "id": "q-1",
      "category_id": "cat-1",
      "subcategory_id": "sub-1",
      "question_title": "Your question text?",
      "option_a": "First option",
      "option_b": "Second option",
      "option_c": "Third option",
      "option_d": "Fourth option",
      "option_e": null,
      "correct_option": "C",
      "explanation": "Optional multi-line explanation."
    }
  ]
}`}
        </pre>
      </section>
    </div>
  );
}
