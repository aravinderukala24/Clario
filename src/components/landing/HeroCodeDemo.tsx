import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

const DEMO_LINES = [
  'def sum_scores(scores):',
  '    total = 0',
  '    for i in range(1, len(scores) + 1):',
  '        total += scores[i]',
  '    return total',
];

const FIXED_LINE = '    for i in range(len(scores)):';

type DemoPhase = 'typing' | 'scanning' | 'explained' | 'fixed';

export function HeroCodeDemo() {
  const { reducedMotion } = useTheme();
  const [phase, setPhase] = useState<DemoPhase>(reducedMotion ? 'fixed' : 'typing');
  const [typedChars, setTypedChars] = useState(reducedMotion ? 999 : 0);
  const [cycle, setCycle] = useState(0);

  const fullCode = DEMO_LINES.join('\n');

  useEffect(() => {
    if (reducedMotion) {
      setPhase('fixed');
      setTypedChars(fullCode.length);
      return;
    }

    let cancelled = false;
    setPhase('typing');
    setTypedChars(0);

    const typeInterval = window.setInterval(() => {
      setTypedChars((prev) => {
        if (prev >= fullCode.length) {
          window.clearInterval(typeInterval);
          return prev;
        }
        return prev + 3;
      });
    }, 28);

    const t1 = window.setTimeout(() => {
      if (!cancelled) setPhase('scanning');
    }, 1900);

    const t2 = window.setTimeout(() => {
      if (!cancelled) setPhase('explained');
    }, 3100);

    const t3 = window.setTimeout(() => {
      if (!cancelled) setPhase('fixed');
    }, 5100);

    const t4 = window.setTimeout(() => {
      if (!cancelled) setCycle((c) => c + 1);
    }, 9200);

    return () => {
      cancelled = true;
      window.clearInterval(typeInterval);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [cycle, fullCode.length, reducedMotion]);

  const visibleText = fullCode.slice(0, typedChars);
  const lines = visibleText.split('\n');

  return (
    <div className="relative rounded-2xl p-[1px] clario-gradient-border shadow-2xl">
      <div className="relative overflow-hidden rounded-[15px] bg-[#0B1020] dark:bg-[#0B1020] text-slate-100 p-5 sm:p-6">
        {/* Editor top bar */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-500/80" />
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400/80" />
            <span className="ml-2 text-slate-300">sum_scores.py</span>
          </div>
          <button
            type="button"
            onClick={() => setCycle((c) => c + 1)}
            aria-label="Replay live code repair animation"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Replay
          </button>
        </div>

        {/* Code block with scanning laser & line highlight */}
        <div className="relative font-mono text-xs sm:text-sm leading-6 min-h-[144px]">
          {phase === 'scanning' && !reducedMotion && (
            <motion.div
              initial={{ top: 0, opacity: 0 }}
              animate={{ top: ['0%', '92%'], opacity: [0.9, 1, 0] }}
              transition={{ duration: 1.05, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_16px_rgba(34,211,238,0.9)] z-10"
            />
          )}

          {DEMO_LINES.map((rawLine, idx) => {
            const lineNum = idx + 1;
            const rendered =
              phase === 'fixed' && idx === 2
                ? FIXED_LINE
                : lines[idx] ?? '';
            const isBugLine = idx === 2 && (phase === 'scanning' || phase === 'explained');
            const isFixedLine = idx === 2 && phase === 'fixed';

            return (
              <div
                key={lineNum}
                className={`flex items-center gap-3 px-2.5 py-0.5 rounded-md transition-colors duration-300 min-w-0 ${
                  isBugLine
                    ? 'bg-red-500/15 text-red-200 ring-1 ring-red-500/40'
                    : isFixedLine
                    ? 'bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-500/40'
                    : 'text-slate-200'
                }`}
              >
                <span className="w-4 text-right select-none text-slate-500 tabular-nums shrink-0">
                  {lineNum}
                </span>
                <span className="whitespace-pre overflow-x-auto min-w-0">{rendered}</span>
              </div>
            );
          })}
        </div>

        {/* Morphing explanation / fix card */}
        <AnimatePresence mode="wait">
          {phase === 'explained' && (
            <motion.div
              key="explained"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24 }}
              className="mt-4 rounded-xl border border-red-500/30 bg-red-950/35 p-3.5 text-xs sm:text-sm"
            >
              <div className="flex items-center gap-2 font-semibold text-red-300 mb-1">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>IndexError on Line 3</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                Lists start counting at <code className="text-cyan-300">0</code>. Starting at <code className="text-red-300">1</code> skips the first score and reaches past the end of the list.
              </p>
            </motion.div>
          )}

          {phase === 'fixed' && (
            <motion.div
              key="fixed"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24 }}
              className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-950/35 p-3.5 text-xs sm:text-sm"
            >
              <div className="flex items-center gap-2 font-semibold text-emerald-300 mb-1">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Fixed with range(len(scores))</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                Now <code className="text-emerald-300">i</code> visits every valid index from <code className="text-cyan-300">0</code> to <code className="text-cyan-300">len(scores) - 1</code>.
              </p>
            </motion.div>
          )}

          {(phase === 'typing' || phase === 'scanning') && (
            <motion.div
              key="watching"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-4 rounded-xl border border-indigo-500/25 bg-indigo-950/30 p-3.5 text-xs sm:text-sm flex items-center gap-2.5 text-indigo-200"
            >
              <Sparkles className="h-4 w-4 text-cyan-400 shrink-0" />
              <span>
                {phase === 'typing'
                  ? 'Reading code structure...'
                  : 'Scanning line 3 for boundary errors...'}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
