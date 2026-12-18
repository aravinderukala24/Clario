import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

const TRACE_CODE = [
  'nums = [4, 7, 2]',
  'best = nums[0]',
  'for x in nums:',
  '    if x > best:',
  '        best = x',
  'print("Max:", best)',
];

const TRACE_STEPS = [
  { step: 1, line: 1, vars: { nums: '[4, 7, 2]', best: '—', x: '—' }, output: '', note: 'Create the list nums with 3 numbers.' },
  { step: 2, line: 2, vars: { nums: '[4, 7, 2]', best: '4', x: '—' }, output: '', note: 'Assume the first number (4) is the largest so far.' },
  { step: 3, line: 3, vars: { nums: '[4, 7, 2]', best: '4', x: '4' }, output: '', note: 'Loop picks first item: x = 4.' },
  { step: 4, line: 4, vars: { nums: '[4, 7, 2]', best: '4', x: '4' }, output: '', note: 'Check if 4 > 4 -> False, skip update.' },
  { step: 5, line: 3, vars: { nums: '[4, 7, 2]', best: '4', x: '7' }, output: '', note: 'Loop picks next item: x = 7.' },
  { step: 6, line: 5, vars: { nums: '[4, 7, 2]', best: '7', x: '7' }, output: '', note: '7 > 4 is True! Update best to 7.' },
  { step: 7, line: 3, vars: { nums: '[4, 7, 2]', best: '7', x: '2' }, output: '', note: 'Loop picks last item: x = 2 (2 > 7 is False).' },
  { step: 8, line: 6, vars: { nums: '[4, 7, 2]', best: '7', x: '2' }, output: 'Max: 7', note: 'Print the final answer: Max: 7.' },
];

export function DryRunShowcase() {
  const { reducedMotion } = useTheme();
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(!reducedMotion);

  useEffect(() => {
    if (!playing || reducedMotion) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % TRACE_STEPS.length);
    }, 1600);
    return () => window.clearInterval(timer);
  }, [playing, reducedMotion]);

  const current = TRACE_STEPS[stepIdx];

  return (
    <section id="dry-run-showcase" className="py-20 lg:py-24 px-6 border-t border-slate-200/80 dark:border-slate-800/70">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-sm font-medium text-cyan-600 dark:text-cyan-400 mb-2">
              Visual execution trace
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              See what your code is thinking on every line
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIdx((p) => (p - 1 + TRACE_STEPS.length) % TRACE_STEPS.length);
              }}
              aria-label="Previous dry run step"
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1324] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/50 transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{playing ? 'Pause' : 'Auto-play'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIdx((p) => (p + 1) % TRACE_STEPS.length);
              }}
              aria-label="Next dry run step"
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1324] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/50 transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIdx(0);
              }}
              aria-label="Reset dry run"
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1324] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/50 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          {/* Code lines with moving pointer */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 p-6 font-mono text-sm leading-7">
            <div className="flex items-center justify-between text-xs text-slate-400 pb-3 mb-3 border-b border-slate-800">
              <span>find_max.py</span>
              <span className="tabular-nums">
                Step {current.step} of {TRACE_STEPS.length}
              </span>
            </div>
            {TRACE_CODE.map((line, i) => {
              const lineNum = i + 1;
              const isCurrent = current.line === lineNum;
              return (
                <div
                  key={lineNum}
                  className={`relative flex items-center gap-3 px-3 py-1 rounded-lg transition-colors duration-200 ${
                    isCurrent
                      ? 'bg-indigo-500/20 text-white ring-1 ring-cyan-400/50'
                      : 'text-slate-400'
                  }`}
                >
                  <span className="w-5 text-xs text-cyan-400 font-bold select-none">
                    {isCurrent ? '->' : ''}
                  </span>
                  <span className="w-4 text-right text-xs text-slate-500 select-none tabular-nums">
                    {lineNum}
                  </span>
                  <span className="whitespace-pre overflow-x-auto">{line}</span>
                </div>
              );
            })}
          </div>

          {/* Animated Variable Memory Boxes + Explanation */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1324] p-6 flex flex-col justify-between gap-6">
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                Variable State
              </div>
              <div className="grid grid-cols-3 gap-3">
                {Object.entries(current.vars).map(([name, value]) => (
                  <div
                    key={name}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070913] p-3.5"
                  >
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mb-1">
                      {name}
                    </div>
                    <motion.div
                      key={`${name}-${value}`}
                      initial={reducedMotion ? false : { opacity: 0.4, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className="font-mono text-sm sm:text-base font-semibold text-indigo-600 dark:text-cyan-300 tabular-nums truncate"
                    >
                      {value}
                    </motion.div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 dark:bg-indigo-500/10 p-4">
                <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-300 mb-1">
                  Line {current.line} explanation
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200">
                  {current.note}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-3.5 font-mono text-xs flex items-center justify-between">
                <span className="text-slate-400">Console Output</span>
                <span className={current.output ? 'text-emerald-400 font-semibold' : 'text-slate-600'}>
                  {current.output || '(waiting for print)'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
