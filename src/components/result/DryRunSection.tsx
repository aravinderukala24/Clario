import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Info, Pause, Play, RotateCcw } from 'lucide-react';
import type { DryRunStep } from '../../types/clario';
import { useTheme } from '../../contexts/ThemeContext';

interface DryRunSectionProps {
  dryRunOriginal: DryRunStep[];
  dryRunFixed: DryRunStep[];
  sampleInputNote: string;
  hasError: boolean;
  onActiveLineChange: (mode: 'original' | 'fixed', line: number | null) => void;
}

export function DryRunSection({
  dryRunOriginal,
  dryRunFixed,
  sampleInputNote,
  hasError,
  onActiveLineChange,
}: DryRunSectionProps) {
  const { reducedMotion } = useTheme();
  const [mode, setMode] = useState<'original' | 'fixed'>(
    hasError && dryRunOriginal.length > 0 ? 'original' : 'fixed'
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const steps = mode === 'original' ? dryRunOriginal : dryRunFixed;
  const activeStep = steps[stepIndex] ?? null;

  useEffect(() => {
    setStepIndex(0);
    setPlaying(false);
  }, [mode, dryRunOriginal, dryRunFixed]);

  useEffect(() => {
    onActiveLineChange(mode, activeStep?.line ?? null);
  }, [mode, activeStep?.line, onActiveLineChange]);

  useEffect(() => {
    if (!playing || steps.length <= 1 || reducedMotion) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev + 1 >= steps.length) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1500);
    return () => window.clearInterval(timer);
  }, [playing, steps.length, reducedMotion]);

  if (dryRunOriginal.length === 0 && dryRunFixed.length === 0) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1324] p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Step-by-Step Dry Run
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Step through each line to watch variables change in memory.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#070913] self-start" role="tablist">
          {dryRunOriginal.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'original'}
              onClick={() => setMode('original')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'original'
                  ? 'bg-white dark:bg-[#161E35] text-red-600 dark:text-red-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Original code
            </button>
          )}
          {dryRunFixed.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'fixed'}
              onClick={() => setMode('fixed')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'fixed'
                  ? 'bg-white dark:bg-[#161E35] text-emerald-600 dark:text-emerald-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Fixed code
            </button>
          )}
        </div>
      </div>

      {sampleInputNote && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
          <span>{sampleInputNote}</span>
        </div>
      )}

      {/* Stepper controls & animated current variables */}
      {steps.length > 0 && activeStep && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070913] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-mono font-semibold text-indigo-600 dark:text-cyan-400 tabular-nums">
              Step {activeStep.step} / {steps.length} · Line {activeStep.line}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex((p) => Math.max(0, p - 1));
                }}
                disabled={stepIndex === 0}
                aria-label="Previous dry run step"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1324] px-2.5 py-1.5 text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                disabled={steps.length <= 1}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{playing ? 'Pause' : 'Auto-play'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex((p) => Math.min(steps.length - 1, p + 1));
                }}
                disabled={stepIndex >= steps.length - 1}
                aria-label="Next dry run step"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1324] px-2.5 py-1.5 text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex(0);
                }}
                aria-label="Reset dry run to step 1"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E1324] px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {Object.keys(activeStep.variables).length > 0 && (
            <div className="flex flex-wrap gap-2.5">
              {Object.entries(activeStep.variables).map(([name, value]) => (
                <motion.div
                  key={`${name}-${value}`}
                  initial={reducedMotion ? false : { scale: 0.96, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.18 }}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1324] px-3 py-2 font-mono text-xs"
                >
                  <span className="text-slate-500 dark:text-slate-400">{name} = </span>
                  <span className="font-semibold text-indigo-600 dark:text-cyan-300">{value}</span>
                </motion.div>
              ))}
            </div>
          )}

          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            {activeStep.note}
          </p>
        </div>
      )}

      {/* Dry Run Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300">
            <tr>
              <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Step</th>
              <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Line executed</th>
              <th className="px-3.5 py-2.5 font-semibold">Variable values</th>
              <th className="px-3.5 py-2.5 font-semibold">Output / what happens</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {steps.map((row, idx) => {
              const isSelected = idx === stepIndex;
              const varsStr = Object.entries(row.variables)
                .map(([k, v]) => `${k}=${v}`)
                .join(', ');
              return (
                <tr
                  key={`${row.step}-${idx}`}
                  onClick={() => {
                    setPlaying(false);
                    setStepIndex(idx);
                  }}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-indigo-500/10 dark:bg-indigo-500/15'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                  }`}
                >
                  <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-700 dark:text-slate-200">
                    {row.step}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono tabular-nums text-indigo-600 dark:text-cyan-400">
                    Line {row.line}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-slate-700 dark:text-slate-300">
                    {varsStr || '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-700 dark:text-slate-200">
                    {row.output && (
                      <span className="font-mono text-emerald-600 dark:text-emerald-300 mr-2">
                        [{row.output}]
                      </span>
                    )}
                    <span>{row.note}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
