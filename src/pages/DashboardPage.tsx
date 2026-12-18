import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Moon, Sun } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../components/Toast';
import type { ChatMessage, DoubtRecord } from '../types/clario';
import {
  clearAllDoubts,
  createDoubtId,
  deleteDoubtById,
  saveNewDoubt,
  subscribeToDoubts,
  updateDoubtMessages,
} from '../lib/doubtsService';
import { HistorySidebar } from '../components/dashboard/HistorySidebar';
import { NewDoubtPanel } from '../components/dashboard/NewDoubtPanel';
import { AnalysisResultView } from '../components/result/AnalysisResultView';

export default function DashboardPage() {
  const { user, profile, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [doubts, setDoubts] = useState<DoubtRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [activeDoubtId, setActiveDoubtId] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');

  useEffect(() => {
    if (!user) return;
    setLoadingHistory(true);
    const unsubscribe = subscribeToDoubts(
      user.uid,
      (items) => {
        setDoubts(items);
        setLoadingHistory(false);
      },
      (err) => {
        console.error('History subscription error:', err);
        setLoadingHistory(false);
        pushToast('Unable to load saved explanations. Check your connection.', 'error');
      }
    );
    return unsubscribe;
  }, [user, pushToast]);

  const activeDoubt = doubts.find((d) => d.id === activeDoubtId) ?? null;

  const handleSignOut = async () => {
    try {
      await logout();
      pushToast('Signed out.', 'info');
      navigate('/', { replace: true });
    } catch {
      pushToast('Error signing out. Please try again.', 'error');
    }
  };

  const handleAnalyze = async (payload: {
    code: string;
    language: string;
  }) => {
    if (!user) return;
    setAnalyzeError('');

    if (!payload.code.trim()) {
      setAnalyzeError('Please paste a code snippet before clicking Explain Code.');
      return;
    }

    setAnalyzing(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: payload.code,
          language: payload.language,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.result) {
        throw new Error(data.error || 'Could not explain code. Please try again.');
      }

      const doubtId = createDoubtId();

      await saveNewDoubt({
        uid: user.uid,
        doubtId,
        language: data.result.language || payload.language,
        skillLevel: 'beginner',
        inputType: 'code',
        originalCode: payload.code,
        imageUrl: '',
        userDoubt: '',
        result: data.result,
      });

      setActiveDoubtId(doubtId);
      pushToast('Explanation ready!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error while explaining code.';
      setAnalyzeError(msg);
      pushToast(msg, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDeleteDoubt = async (doubtId: string) => {
    if (!user) return;
    await deleteDoubtById(user.uid, doubtId);
    if (activeDoubtId === doubtId) {
      setActiveDoubtId(null);
    }
    pushToast('Explanation deleted from history.', 'info');
  };

  const handleClearAll = async () => {
    if (!user || doubts.length === 0) return;
    await clearAllDoubts(
      user.uid,
      doubts.map((d) => d.id)
    );
    setActiveDoubtId(null);
    pushToast('All history cleared.', 'info');
  };

  const handleSaveMessages = async (messages: ChatMessage[]) => {
    if (!user || !activeDoubt) return;
    await updateDoubtMessages(user.uid, activeDoubt.id, messages);
  };

  const displayName =
    profile?.displayName ||
    user?.displayName ||
    user?.email?.split('@')[0] ||
    'Learner';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#070913] text-slate-900 dark:text-slate-100">
      {/* Workspace App Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#0B1020]/95 px-4 sm:px-6 py-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open history sidebar"
              className="lg:hidden rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link
              to="/"
              className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap"
            >
              Clario
            </Link>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-slate-600 dark:text-slate-400 truncate max-w-[180px]">
              {displayName}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-slate-600 dark:text-slate-300 hover:border-indigo-500/40 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-red-500/40 hover:text-red-500 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 flex min-h-0">
        <HistorySidebar
          doubts={doubts}
          activeDoubtId={activeDoubtId}
          loading={loadingHistory}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onNewDoubt={() => {
            setActiveDoubtId(null);
            setAnalyzeError('');
          }}
          onSelectDoubt={(d) => {
            setActiveDoubtId(d.id);
            setAnalyzeError('');
          }}
          onDeleteDoubt={handleDeleteDoubt}
          onClearAll={handleClearAll}
        />

        <main className="flex-1 min-w-0 overflow-y-auto">
          {activeDoubt ? (
            <AnalysisResultView
              doubt={activeDoubt}
              onNewDoubt={() => {
                setActiveDoubtId(null);
                setAnalyzeError('');
              }}
              onSaveMessages={handleSaveMessages}
            />
          ) : (
            <NewDoubtPanel
              userName={displayName}
              lastDoubt={doubts[0] ?? null}
              analyzing={analyzing}
              errorMessage={analyzeError}
              onResumeLast={() => {
                if (doubts[0]) setActiveDoubtId(doubts[0].id);
              }}
              onAnalyze={handleAnalyze}
            />
          )}
        </main>
      </div>
    </div>
  );
}
