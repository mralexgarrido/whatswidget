import { useEffect, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { DEFAULT_CONFIG } from '../constants';
import { Config } from '../types';
import { parseConfigFromSnippet } from '../utils/widgetUtils';

type ImportModalProps = {
  onImport: (config: Config) => void;
  onClose: () => void;
};

export function ImportModal({ onImport, onClose }: ImportModalProps) {
  const [snippet, setSnippet] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const handleLoad = () => {
    const result = parseConfigFromSnippet(snippet, DEFAULT_CONFIG);
    if (result.ok === false) {
      setError(result.error);
      return;
    }
    setError(null);
    onImport(result.config);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-xs sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-snippet-title"
        className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2
            id="import-snippet-title"
            className="text-lg font-semibold text-slate-900"
          >
            Load an Existing Widget
          </h2>
          <button
            type="button"
            aria-label="Close import dialog"
            onClick={onClose}
            className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          <p className="text-sm leading-relaxed text-slate-600">
            Already installed WhatsWidget on your website? Paste your previous{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
              &lt;script&gt;
            </code>{' '}
            snippet below to restore your phone number, hours, quick replies,
            and colors so you can update them without starting over.
          </p>

          <div>
            <label
              htmlFor="import-snippet-input"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Existing WhatsWidget embed code
            </label>
            <textarea
              id="import-snippet-input"
              value={snippet}
              onChange={(e) => {
                setSnippet(e.target.value);
                if (error) setError(null);
              }}
              rows={7}
              placeholder="<script> ... </script>"
              className="w-full resize-none rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleLoad}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            <Upload size={16} aria-hidden="true" />
            Load Settings
          </button>
        </div>
      </div>
    </div>
  );
}
