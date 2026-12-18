import React, { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  AlertCircle,
  ArrowRight,
  Code2,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import type { DoubtRecord } from '../../types/clario';
import {
  detectLanguage,
  SUPPORTED_LANGUAGES,
  type SupportedLanguageOption,
} from '../../utils/codeAnalysis';

interface NewDoubtPanelProps {
  userName: string;
  lastDoubt: DoubtRecord | null;
  analyzing: boolean;
  errorMessage: string;
  onResumeLast: () => void;
  onAnalyze: (payload: {
    code: string;
    language: string;
  }) => void;
}

const LOADING_MESSAGES = [
  'Reading your code...',
  'Writing plain-English explanation...',
];

export function NewDoubtPanel({
  userName,
  lastDoubt,
  analyzing,
  errorMessage,
  onResumeLast,
  onAnalyze,
}: NewDoubtPanelProps) {
  const { theme } = useTheme();
  const [code, setCode] = useState('');
  const [languageOption, setLanguageOption] = useState<SupportedLanguageOption>('auto');
  const [loadingStep, setLoadingStep] = useState(0);

  const detectedLang = languageOption === 'auto' ? detectLanguage(code) : languageOption;

  useEffect(() => {
    if (!analyzing) {
      setLoadingStep(0);
      return;
    }
    const timer = window.setInterval(() => {
      setLoadingStep((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 1400);
    return () => window.clearInterval(timer);
  }, [analyzing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAnalyze({
      code,
      language: detectedLang,
    });
  };

  return (
    <div className="max-w-4xl mx-auto w-full px-4 sm:px-8 py-8 space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1324] p-5 sm:p-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Welcome back, {userName}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Paste any code snippet below for a simple, line-by-line explanation.
          </p>
        </div>

        {lastDoubt && (
          <button
            type="button"
            onClick={onResumeLast}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/15 text-indigo-700 dark:text-cyan-300 px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>Resume last explanation</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1324] p-5 sm:p-7 space-y-5 shadow-sm"
      >
        {/* Editor Header + Language Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <Code2 className="h-4 w-4 text-indigo-500" />
            <span>Paste your code</span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="language-select" className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Language
            </label>
            <select
              id="language-select"
              value={languageOption}
              onChange={(e) => setLanguageOption(e.target.value as SupportedLanguageOption)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070913] px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang === 'auto'
                    ? `Auto-detect (${code.trim() ? detectedLang : 'ready'})`
                    : lang.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Code Editor */}
        <div className="rounded-xl overflow-hidden border border-slate-300 dark:border-slate-800">
          <Editor
            height="320px"
            language={detectedLang === 'cpp' ? 'cpp' : detectedLang}
            theme={theme === 'dark' ? 'vs-dark' : 'vs'}
            value={code}
            onChange={(val) => setCode(val ?? '')}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              fontFamily: '"JetBrains Mono", monospace',
              lineNumbers: 'on',
              scrollBeyondLastLine: false,
              wordWrap: 'on',
              padding: { top: 14, bottom: 14 },
              ariaLabel: 'Paste your code here',
            }}
          />
        </div>

        {/* Explain Button */}
        <button
          type="submit"
          disabled={analyzing}
          className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white py-3.5 px-6 text-base font-semibold shadow-lg shadow-indigo-600/25 transition-colors cursor-pointer disabled:opacity-75"
        >
          {analyzing ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>{LOADING_MESSAGES[loadingStep]}</span>
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5" />
              <span>Explain Code</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
