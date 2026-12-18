import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';

const LANGUAGES = [
  { name: 'Python', code: 'py' },
  { name: 'JavaScript', code: 'js' },
  { name: 'TypeScript', code: 'ts' },
  { name: 'Java', code: 'java' },
  { name: 'C++', code: 'cpp' },
  { name: 'C', code: 'c' },
  { name: 'Go', code: 'go' },
  { name: 'Rust', code: 'rs' },
  { name: 'SQL', code: 'sql' },
  { name: 'HTML', code: 'html' },
];

const STATS = [
  { target: 10, suffix: '+', label: 'Languages analyzed' },
  { target: 7, suffix: '', label: 'Guided breakdown sections' },
  { target: 3, suffix: '', label: 'Skill levels tailored to you' },
  { target: 2, suffix: '', label: 'In-browser live sandboxes' },
];

function CountUpNumber({ target, suffix }: { target: number; suffix: string }) {
  const { reducedMotion } = useTheme();
  const [val, setVal] = useState(reducedMotion ? target : 0);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (reducedMotion) {
      setVal(target);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const duration = 900;
        const step = (now: number) => {
          const p = Math.min(1, (now - start) / duration);
          setVal(Math.round(p * target));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target, reducedMotion]);

  return (
    <div ref={ref} className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tabular-nums">
      {val}
      {suffix}
    </div>
  );
}

export function LanguagesMarquee() {
  const repeated = [...LANGUAGES, ...LANGUAGES];

  return (
    <section id="languages" className="py-20 px-6 border-t border-slate-200/80 dark:border-slate-800/70 overflow-hidden">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-sm font-medium text-indigo-600 dark:text-cyan-400 mb-2">
            Multi-language support
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Works across the languages you learn in class and on the job
          </h2>
        </div>

        {/* Marquee */}
        <div className="relative overflow-hidden py-4 mb-14">
          <div className="clario-marquee-track gap-4">
            {repeated.map((lang, idx) => (
              <div
                key={`${lang.name}-${idx}`}
                className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1324] px-5 py-3 shrink-0"
              >
                <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                  .{lang.code}
                </span>
                <span className="text-sm font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap">
                  {lang.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Count-up numbers */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-t border-slate-200 dark:border-slate-800/80 pt-10">
          {STATS.map((stat) => (
            <div key={stat.label} className="text-center sm:text-left">
              <CountUpNumber target={stat.target} suffix={stat.suffix} />
              <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
