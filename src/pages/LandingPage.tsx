import { lazy, Suspense, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Lenis from 'lenis';
import { motion, useScroll, useSpring } from 'framer-motion';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { MagneticButton } from '../components/MagneticButton';
import { HeroCodeDemo } from '../components/landing/HeroCodeDemo';
import { CursorGlow } from '../components/landing/CursorGlow';
import { ScrollStorySection } from '../components/landing/ScrollStorySection';
import { DryRunShowcase } from '../components/landing/DryRunShowcase';
import { FeatureBentoGrid } from '../components/landing/FeatureBentoGrid';
import { LanguagesMarquee } from '../components/landing/LanguagesMarquee';
import { FinalCtaSection } from '../components/landing/FinalCtaSection';

const HeroWebGLCanvas = lazy(() => import('../components/landing/HeroWebGLCanvas'));

const HEADLINE_WORDS = ['Code', 'confusing?', 'Make', 'it', 'Clario.'];

export default function LandingPage() {
  const navigate = useNavigate();
  const { theme, toggleTheme, reducedMotion } = useTheme();
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return false;
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  });

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });

  useEffect(() => {
    if (!showIntro) return;
    const timer = window.setTimeout(() => setShowIntro(false), 720);
    return () => window.clearTimeout(timer);
  }, [showIntro]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
    });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [reducedMotion]);

  const handleGetStarted = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      navigate('/auth?mode=signup');
    }
  };

  const handleSignIn = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      navigate('/auth?mode=signin');
    }
  };

  const scrollToStory = () => {
    const el = document.getElementById('story-section');
    el?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F8FAFC] dark:bg-[#070913] text-slate-900 dark:text-slate-100 clario-grain">
      <CursorGlow />

      {/* Page-load logo intro reveal */}
      {showIntro && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.35, delay: 0.38 }}
          onAnimationComplete={() => setShowIntro(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#070913] text-white pointer-events-none"
        >
          <motion.div
            initial={{ scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="flex items-center gap-3 font-display text-3xl font-extrabold tracking-tight"
          >
            <span className="font-mono text-cyan-400">{'{'}</span>
            <span>Clario</span>
            <span className="font-mono text-indigo-400">{'}'}</span>
          </motion.div>
        </motion.div>
      )}

      {/* Top Scroll Progress Bar */}
      <motion.div
        style={{ scaleX: smoothProgress }}
        className="fixed top-0 left-0 right-0 h-[2px] origin-left bg-gradient-to-r from-indigo-500 via-cyan-400 to-amber-400 z-50"
      />

      {/* Sticky 3-Zone Top Bar */}
      <header
        className={`sticky top-0 z-40 transition-all duration-200 border-b ${
          scrolled
            ? 'py-3 bg-white/90 dark:bg-[#070913]/90 border-slate-200 dark:border-slate-800/80 shadow-sm'
            : 'py-4 bg-white/75 dark:bg-[#070913]/75 border-transparent'
        }`}
      >
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between gap-8">
          <a
            href="/"
            className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            Clario
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#story-section" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              How it works
            </a>
            <a href="#dry-run-showcase" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Dry Run
            </a>
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#languages" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Languages
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleSignIn}
              className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {user ? 'Open Dashboard' : 'Sign in'}
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <main>
        <section className="relative min-h-[calc(100vh-68px)] flex items-center py-16 lg:py-20 px-6 overflow-hidden">
          <Suspense fallback={null}>
            <HeroWebGLCanvas />
          </Suspense>

          <div className="relative z-10 max-w-6xl mx-auto w-full grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 min-w-0 space-y-6 rounded-2xl bg-[#F8FAFC]/80 dark:bg-[#070913]/75 p-4 sm:p-6 -m-4 sm:-m-6">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-400">
                <span className="whitespace-nowrap">AI Code Explainer</span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">Step-by-Step Dry Runs</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                  className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-cyan-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
                </button>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08] text-balance">
                {HEADLINE_WORDS.map((word, idx) => (
                  <motion.span
                    key={`${word}-${idx}`}
                    initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: reducedMotion ? 0 : 0.08 * idx }}
                    className={`inline-block mr-3 ${
                      word === 'Clario.'
                        ? 'text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-cyan-400 to-indigo-400'
                        : ''
                    }`}
                  >
                    {word}
                  </motion.span>
                ))}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                Turn tangled bugs and cryptic stack traces into plain-English explanations, clean fixes, and interactive line-by-line dry runs you can test right in your browser.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <MagneticButton
                  type="button"
                  onClick={handleGetStarted}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3.5 text-sm font-semibold shadow-lg shadow-indigo-600/25 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>

                <MagneticButton
                  type="button"
                  onClick={scrollToStory}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-[#0E1324]/90 hover:border-indigo-500/50 text-slate-800 dark:text-slate-100 px-6 py-3.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>See how it works</span>
                </MagneticButton>
              </div>
            </div>

            {/* Right Auto-Typing Chaos-to-Clarity Editor */}
            <div className="lg:col-span-6 min-w-0">
              <HeroCodeDemo />
            </div>
          </div>
        </section>

        <ScrollStorySection />
        <DryRunShowcase />
        <FeatureBentoGrid />
        <LanguagesMarquee />
        <FinalCtaSection onStart={handleGetStarted} />
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800/80 py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-slate-900 dark:text-white">Clario</span>
            <span aria-hidden="true">·</span>
            <span>Clarity for every beginner programmer</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Features
            </a>
            <a href="#languages" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Languages
            </a>
            <button
              type="button"
              onClick={handleSignIn}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Sign in
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
