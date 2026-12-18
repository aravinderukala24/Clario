import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Play, Search, Terminal } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

gsap.registerPlugin(ScrollTrigger);

interface StageDef {
  id: string;
  stepLabel: string;
  title: string;
  summary: string;
  icon: typeof Search;
}

const STAGES: StageDef[] = [
  {
    id: 'paste',
    stepLabel: '01',
    title: 'Paste',
    summary: 'Drop in messy snippets or upload a screenshot of your error.',
    icon: Terminal,
  },
  {
    id: 'analyze',
    stepLabel: '02',
    title: 'Analyze',
    summary: 'Clario spots the exact broken line and translates the jargon.',
    icon: Search,
  },
  {
    id: 'understand',
    stepLabel: '03',
    title: 'Understand',
    summary: 'Watch every variable change row by row in a guided dry run.',
    icon: AlertTriangle,
  },
  {
    id: 'practice',
    stepLabel: '04',
    title: 'Practice',
    summary: 'Edit the fixed code and run it right inside your browser.',
    icon: Play,
  },
];

const STAGE_CODE = [
  'function average(nums) {',
  '  let total = 0;',
  '  for (let i = 0; i <= nums.length; i++) {',
  '    total += nums[i];',
  '  }',
  '  return total / nums.length;',
  '}',
  'console.log(average([10, 20, 30]));',
];

const FIXED_STAGE_CODE = [
  'function average(nums) {',
  '  let total = 0;',
  '  for (let i = 0; i < nums.length; i++) {',
  '    total += nums[i];',
  '  }',
  '  return total / nums.length;',
  '}',
  'console.log(average([10, 20, 30]));',
];

const DRY_RUN_ROWS = [
  { step: 1, line: 2, vars: 'total = 0', note: 'Start sum at zero' },
  { step: 2, line: 4, vars: 'i = 0, total = 10', note: 'Add nums[0] (10)' },
  { step: 3, line: 4, vars: 'i = 1, total = 30', note: 'Add nums[1] (20)' },
  { step: 4, line: 4, vars: 'i = 2, total = 60', note: 'Add nums[2] (30)' },
];

export function ScrollStorySection() {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const { reducedMotion } = useTheme();
  const [activeStage, setActiveStage] = useState(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: '+=1600',
        pin: true,
        scrub: 0.4,
        onUpdate: (self) => {
          const idx = Math.min(3, Math.floor(self.progress * 4));
          setActiveStage(idx);
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const codeLines = activeStage === 3 ? FIXED_STAGE_CODE : STAGE_CODE;

  return (
    <section
      id="story-section"
      ref={sectionRef}
      className="relative py-20 lg:py-24 px-6 border-t border-slate-200/80 dark:border-slate-800/70"
    >
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-sm font-medium text-indigo-600 dark:text-cyan-400 mb-2">
              From chaos to clarity
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              Four steps from stuck to confident
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm">
            Scroll through the workflow or select any stage below to preview how Clario transforms confusing bugs into working code.
          </p>
        </div>

        {/* 4 Stage Tabs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8" role="tablist" aria-label="Clario workflow stages">
          {STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const active = activeStage === idx;
            return (
              <button
                key={stage.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveStage(idx)}
                className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                  active
                    ? 'border-indigo-500/60 bg-indigo-50 dark:bg-indigo-950/40 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-[#0E1324]/70 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-cyan-400 tabular-nums">
                    {stage.stepLabel}
                  </span>
                  <Icon
                    className={`h-4 w-4 ${
                      active ? 'text-indigo-600 dark:text-cyan-400' : 'text-slate-400'
                    }`}
                  />
                </div>
                <div className="font-display font-semibold text-base text-slate-900 dark:text-white mb-1">
                  {stage.title}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {stage.summary}
                </p>
              </button>
            );
          })}
        </div>

        {/* Central Morphing Visual */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1020] p-6 sm:p-8 shadow-xl">
          <div className="grid lg:grid-cols-12 gap-8 items-stretch">
            {/* Code Panel */}
            <div className="lg:col-span-7 rounded-xl bg-slate-950 text-slate-100 p-5 font-mono text-xs sm:text-sm leading-6 border border-slate-800">
              <div className="flex items-center justify-between text-xs text-slate-400 pb-3 mb-3 border-b border-slate-800">
                <span>average.js</span>
                <span>
                  {activeStage === 0 && 'Aligning code'}
                  {activeStage === 1 && 'Line 3 flagged'}
                  {activeStage === 2 && 'Tracing variables'}
                  {activeStage === 3 && 'Verified fix'}
                </span>
              </div>
              {codeLines.map((line, i) => {
                const lineNum = i + 1;
                const isBug = activeStage === 1 && lineNum === 3;
                const isTracing = activeStage === 2 && lineNum === 4;
                const isFixed = activeStage === 3 && lineNum === 3;
                const skewOffset =
                  activeStage === 0 && !reducedMotion
                    ? (i % 2 === 0 ? -6 : 6)
                    : 0;

                return (
                  <div
                    key={lineNum}
                    style={{
                      transform: `translateX(${skewOffset}px)`,
                      transition: 'transform 350ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                    className={`flex items-center gap-3 px-2.5 py-0.5 rounded transition-colors ${
                      isBug
                        ? 'bg-red-500/20 text-red-200 ring-1 ring-red-500/40'
                        : isTracing
                        ? 'bg-cyan-500/15 text-cyan-200 ring-1 ring-cyan-500/40'
                        : isFixed
                        ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40'
                        : 'text-slate-200'
                    }`}
                  >
                    <span className="w-4 text-right text-slate-500 select-none tabular-nums">
                      {lineNum}
                    </span>
                    <span className="whitespace-pre overflow-x-auto">{line}</span>
                  </div>
                );
              })}
            </div>

            {/* Right Morphing Stage Panel */}
            <div className="lg:col-span-5 flex flex-col justify-center">
              <AnimatePresence mode="wait">
                {activeStage === 0 && (
                  <motion.div
                    key="stage-0"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-3"
                  >
                    <div className="text-xs font-semibold text-indigo-500 dark:text-cyan-400">
                      Stage 01 · Paste or Snap
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                      Bring code in any state
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      Paste half-written homework, broken functions, or drop a screenshot straight from your IDE. Clario detects the language automatically and cleans up formatting.
                    </p>
                  </motion.div>
                )}

                {activeStage === 1 && (
                  <motion.div
                    key="stage-1"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.22 }}
                    className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 space-y-2.5"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-red-600 dark:text-red-300">
                      <AlertTriangle className="h-4 w-4" />
                      <span>Logic Error · Line 3</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      Why it returns NaN
                    </h3>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      Using <code className="font-mono text-red-500 dark:text-red-300">i &lt;= nums.length</code> makes one extra step after the last item, adding <code className="font-mono">undefined</code> to <code className="font-mono">total</code>.
                    </p>
                  </motion.div>
                )}

                {activeStage === 2 && (
                  <motion.div
                    key="stage-2"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-3"
                  >
                    <div className="text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                      Stage 03 · Live Dry Run Table
                    </div>
                    <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
                          <tr>
                            <th className="px-3 py-2 font-medium">Step</th>
                            <th className="px-3 py-2 font-medium">Variables</th>
                            <th className="px-3 py-2 font-medium">What happens</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono">
                          {DRY_RUN_ROWS.map((r) => (
                            <tr key={r.step} className="text-slate-700 dark:text-slate-300">
                              <td className="px-3 py-2 tabular-nums">{r.step}</td>
                              <td className="px-3 py-2 text-cyan-600 dark:text-cyan-300">{r.vars}</td>
                              <td className="px-3 py-2 font-sans">{r.note}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </motion.div>
                )}

                {activeStage === 3 && (
                  <motion.div
                    key="stage-3"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.22 }}
                    className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 space-y-3"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Executed in Sandbox</span>
                    </div>
                    <div className="rounded-lg bg-slate-950 p-3.5 font-mono text-sm text-emerald-300">
                      &gt; 20
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Edit the code, tweak test inputs, and see live output immediately without leaving the page.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
