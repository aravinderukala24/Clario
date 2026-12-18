import React from 'react';
import {
  Bug,
  Camera,
  FolderClock,
  Lightbulb,
  ListChecks,
  MessageSquareText,
  TerminalSquare,
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

interface FeatureItem {
  title: string;
  description: string;
  span: string;
  icon: typeof Bug;
  accent: string;
  preview: React.ReactNode;
}

const FEATURES: FeatureItem[] = [
  {
    title: 'Pinpoint Error Detection',
    description:
      'Spots Syntax, Runtime, Logic, and Style bugs right down to the exact line number.',
    span: 'lg:col-span-2',
    icon: Bug,
    accent: 'text-red-500',
    preview: (
      <div className="mt-4 rounded-xl bg-slate-950/90 border border-slate-800 p-3 font-mono text-xs space-y-1">
        <div className="text-slate-400">1  items = [1, 2, 3]</div>
        <div className="rounded bg-red-500/20 px-2 py-0.5 text-red-300 flex items-center justify-between">
          <span>2  print(items[3])</span>
          <span className="text-[11px] font-sans font-medium">IndexError</span>
        </div>
      </div>
    ),
  },
  {
    title: 'Plain-English Explanations',
    description:
      'Every bug comes with an everyday analogy and zero intimidating jargon.',
    span: 'lg:col-span-1',
    icon: Lightbulb,
    accent: 'text-amber-500',
    preview: (
      <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
        Think of list indexes like house numbers starting at 0, not 1.
      </div>
    ),
  },
  {
    title: 'Step-by-Step Dry Runs',
    description:
      'Compare how your original code breaks versus how the fixed version flows step by step.',
    span: 'lg:col-span-1',
    icon: ListChecks,
    accent: 'text-cyan-500',
    preview: (
      <div className="mt-4 grid grid-cols-3 gap-1.5 font-mono text-[11px] text-center">
        <div className="rounded bg-slate-100 dark:bg-slate-900 py-1.5 text-slate-600 dark:text-slate-300">i = 0</div>
        <div className="rounded bg-cyan-500/15 py-1.5 text-cyan-600 dark:text-cyan-300 font-semibold">i = 1</div>
        <div className="rounded bg-slate-100 dark:bg-slate-900 py-1.5 text-slate-600 dark:text-slate-300">i = 2</div>
      </div>
    ),
  },
  {
    title: 'Try It Yourself Sandbox',
    description:
      'Edit and run Python or JavaScript directly in your browser with infinite-loop protection.',
    span: 'lg:col-span-1',
    icon: TerminalSquare,
    accent: 'text-emerald-500',
    preview: (
      <div className="mt-4 rounded-xl bg-slate-950 border border-slate-800 p-3 font-mono text-xs text-emerald-400">
        $ run fixed.py -&gt; Total: 60
      </div>
    ),
  },
  {
    title: 'Screenshot Reading',
    description:
      'Drag, drop, or paste a screenshot of homework or terminal errors—Clario reads the image directly.',
    span: 'lg:col-span-1',
    icon: Camera,
    accent: 'text-indigo-500',
    preview: (
      <div className="mt-4 rounded-xl border border-dashed border-indigo-500/40 bg-indigo-500/5 p-3 text-xs text-indigo-600 dark:text-indigo-300 text-center">
        Ctrl+V or Drop Image
      </div>
    ),
  },
  {
    title: 'Follow-Up Tutor Chat',
    description:
      'Ask "Explain the loop again" or "Explain in Hindi" with full context of your code and fix.',
    span: 'lg:col-span-2',
    icon: MessageSquareText,
    accent: 'text-cyan-500',
    preview: (
      <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
        <span className="rounded-lg border border-slate-200 dark:border-slate-800 px-2.5 py-1">Explain the loop again</span>
        <span className="rounded-lg border border-slate-200 dark:border-slate-800 px-2.5 py-1">Give a practice problem</span>
        <span className="rounded-lg border border-slate-200 dark:border-slate-800 px-2.5 py-1">Explain in Hindi</span>
      </div>
    ),
  },
  {
    title: 'Saved Doubt History',
    description:
      'Search and revisit every past error, dry run, and follow-up conversation whenever you log back in.',
    span: 'lg:col-span-1',
    icon: FolderClock,
    accent: 'text-indigo-500',
    preview: (
      <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex justify-between"><span>Binary search bounds</span><span>Python</span></div>
        <div className="flex justify-between"><span>Async fetch state</span><span>JS</span></div>
      </div>
    ),
  },
];

function BentoCard({ item }: { item: FeatureItem }) {
  const { reducedMotion } = useTheme();
  const Icon = item.icon;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 6;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * -6;
    e.currentTarget.style.transform = `perspective(900px) rotateX(${y}deg) rotateY(${x}deg)`;
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)' }}
      className={`${item.span} rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0E1324] p-6 flex flex-col justify-between hover:border-indigo-500/40`}
    >
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">{item.title}</h3>
          <Icon className={`h-5 w-5 shrink-0 ${item.accent}`} />
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          {item.description}
        </p>
      </div>
      {item.preview}
    </div>
  );
}

export function FeatureBentoGrid() {
  return (
    <section id="features" className="py-20 lg:py-24 px-6 border-t border-slate-200/80 dark:border-slate-800/70">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-indigo-600 dark:text-cyan-400 mb-2">
            Built for first-time learners
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Everything you need to understand what went wrong
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((item) => (
            <BentoCard key={item.title} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
