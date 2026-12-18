import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { MagneticButton } from '../MagneticButton';
import { useTheme } from '../../contexts/ThemeContext';

interface FinalCtaSectionProps {
  onStart: () => void;
}

const BURST_PARTICLES = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2;
  return {
    id: i,
    x: Math.cos(angle) * 76,
    y: Math.sin(angle) * 44,
    color: i % 3 === 0 ? '#818CF8' : i % 3 === 1 ? '#22D3EE' : '#F59E0B',
  };
});

export function FinalCtaSection({ onStart }: FinalCtaSectionProps) {
  const { reducedMotion } = useTheme();
  const [hovered, setHovered] = useState(false);

  return (
    <section className="relative py-24 px-6 border-t border-slate-200/80 dark:border-slate-800/70 overflow-hidden">
      {/* Aurora glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.18)_0%,rgba(6,182,212,0.1)_40%,transparent_75%)]"
      />

      <div className="relative max-w-4xl mx-auto text-center">
        <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-5 text-balance">
          Stop guessing what your error means.
        </h2>
        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl mx-auto mb-10 leading-relaxed">
          Paste your code or drop a screenshot. Get the exact fix, a plain-English lesson, and a step-by-step dry run in seconds.
        </p>

        <div
          className="relative inline-flex items-center justify-center"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          {!reducedMotion &&
            BURST_PARTICLES.map((p) => (
              <motion.span
                key={p.id}
                aria-hidden="true"
                initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
                animate={
                  hovered
                    ? { opacity: [0, 0.9, 0], x: p.x, y: p.y, scale: [0.6, 1, 0.2] }
                    : { opacity: 0, x: 0, y: 0, scale: 0.4 }
                }
                transition={{ duration: 0.65, ease: 'easeOut' }}
                style={{ backgroundColor: p.color }}
                className="pointer-events-none absolute h-2 w-2 rounded-sm"
              />
            ))}

          <MagneticButton
            type="button"
            onClick={onStart}
            className="relative inline-flex items-center gap-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-4 text-base font-semibold shadow-lg shadow-indigo-600/30 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Start for free</span>
            <ArrowRight className="h-5 w-5" />
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
