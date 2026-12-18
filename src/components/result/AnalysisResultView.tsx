import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, Check, Copy, Terminal } from 'lucide-react';
import type { ChatMessage, DoubtRecord } from '../../types/clario';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../Toast';
import { FollowUpChat } from './FollowUpChat';

interface AnalysisResultViewProps {
  doubt: DoubtRecord;
  onNewDoubt: () => void;
  onSaveMessages: (messages: ChatMessage[]) => Promise<void>;
}

export function AnalysisResultView({
  doubt,
  onNewDoubt,
  onSaveMessages,
}: AnalysisResultViewProps) {
  const { reducedMotion } = useTheme();
  const { pushToast } = useToast();
  const { result, originalCode } = doubt;

  const [highlightedLine, setHighlightedLine] = useState<number | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const codeLines = useMemo(() => originalCode.split('\n'), [originalCode]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(originalCode);
      setCopiedCode(true);
      pushToast('Code copied to clipboard.', 'success');
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      pushToast('Could not copy automatically. Please select and copy the code.', 'error');
    }
  };

  return (
    <div className="px-4 sm:px-8 py-6 max-w-[1440px] mx-auto space-y-6">
      {/* Top Result Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span className="font-mono font-semibold text-indigo-600 dark:text-cyan-400 uppercase">
              {result.language}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {result.title}
          </h1>
        </div>

        <button
          type="button"
          onClick={onNewDoubt}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1324] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-500/50 cursor-pointer self-start sm:self-auto"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Explain New Code</span>
        </button>
      </div>

      {/* Split Screen: Code Left, Explanation + Expected Output Right */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Sticky Code Viewer */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 overflow-hidden shadow-lg">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <span className="font-mono text-xs text-slate-400 uppercase">
                {result.language}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:border-slate-700 text-slate-300 px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCode ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="p-4 font-mono text-xs sm:text-sm leading-6 overflow-x-auto max-h-[560px] overflow-y-auto">
              {codeLines.map((lineText, idx) => {
                const lineNum = idx + 1;
                const isHighlighted = highlightedLine === lineNum;

                return (
                  <div
                    key={lineNum}
                    className={`flex items-start gap-3 px-2.5 py-0.5 rounded-md transition-colors ${
                      isHighlighted
                        ? 'bg-cyan-500/20 text-cyan-100 ring-1 ring-cyan-400/60'
                        : 'text-slate-200'
                    }`}
                  >
                    <span className="w-6 text-right select-none text-slate-500 shrink-0 tabular-nums">
                      {lineNum}
                    </span>
                    <span className="whitespace-pre">{lineText || ' '}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Explanation Column */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="lg:col-span-7 space-y-6"
        >
          {/* Overview */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1324] p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-indigo-500" />
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                What This Code Does
              </h2>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {result.whyItOccurs}
            </p>
          </section>

          {/* Expected Output */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1324] p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-cyan-500" />
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Expected Output
              </h2>
            </div>
            <pre className="rounded-xl bg-slate-950 border border-slate-800 p-4 font-mono text-xs sm:text-sm text-emerald-300 overflow-x-auto whitespace-pre-wrap">
              <code>{result.expectedOutput || 'No visible console output.'}</code>
            </pre>
          </section>

          {/* Line-by-Line Explanation */}
          {result.lineByLine.length > 0 && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1324] p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Line-by-Line Explanation
              </h2>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {result.lineByLine.map((item, idx) => {
                  const isActive = highlightedLine === item.line;
                  return (
                    <div
                      key={`${item.line}-${idx}`}
                      onMouseEnter={() => setHighlightedLine(item.line)}
                      onMouseLeave={() => setHighlightedLine(null)}
                      onClick={() =>
                        setHighlightedLine((prev) => (prev === item.line ? null : item.line))
                      }
                      className={`py-3 first:pt-2 last:pb-2 px-2.5 -mx-2.5 rounded-xl transition-colors cursor-pointer space-y-1.5 ${
                        isActive
                          ? 'bg-indigo-50 dark:bg-indigo-950/35'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-900/40'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <span className="text-indigo-600 dark:text-cyan-400 font-semibold tabular-nums shrink-0">
                          L{item.line}
                        </span>
                        <code className="text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded overflow-x-auto">
                          {item.code}
                        </code>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed pl-6">
                        {item.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </motion.div>
      </div>

      {/* Ask Doubts Section */}
      <FollowUpChat
        originalCode={originalCode}
        analysisResult={result}
        messages={doubt.messages || []}
        skillLevel={doubt.skillLevel}
        onSaveMessages={onSaveMessages}
      />
    </div>
  );
}
