import { BookOpen } from 'lucide-react';
import { parseExplanation } from '../utils/dataset';

interface ExplanationViewProps {
  explanation: string;
  compact?: boolean;
}

export function ExplanationView({ explanation, compact = false }: ExplanationViewProps) {
  const blocks = parseExplanation(explanation);

  if (blocks.length === 0) {
    return (
      <div
        className={`rounded-xl border border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/60 ${
          compact ? 'p-4' : 'p-5'
        }`}
      >
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>No explanation provided for this question in the JSON file.</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-slate-50/90 dark:border-slate-800 dark:bg-slate-900/70 ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-600 dark:text-slate-300">
        <BookOpen className="h-3.5 w-3.5 shrink-0 text-blue-700 dark:text-blue-400" aria-hidden="true" />
        <span>Explanation</span>
      </div>

      <div className="space-y-3 text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
        {blocks.map((block, index) => {
          if (block.type === 'heading') {
            return (
              <p
                key={index}
                className="pt-1 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                {block.text}
              </p>
            );
          }

          if (block.type === 'paragraph') {
            return (
              <p key={index} className="max-w-[70ch]">
                {block.text}
              </p>
            );
          }

          if (block.items && block.items.length > 0) {
            return (
              <ul key={index} className="space-y-1.5">
                {block.items.map((item, itemIdx) => (
                  <li
                    key={itemIdx}
                    className={`flex items-baseline gap-2.5 text-[14.5px] leading-relaxed ${
                      item.nested ? 'pl-5 text-slate-600 dark:text-slate-300' : ''
                    }`}
                  >
                    <span className="shrink-0 font-mono text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
                      {item.marker}
                    </span>
                    <span className="max-w-[68ch]">{item.text}</span>
                  </li>
                ))}
              </ul>
            );
          }

          return null;
        })}
      </div>
    </div>
  );
}
