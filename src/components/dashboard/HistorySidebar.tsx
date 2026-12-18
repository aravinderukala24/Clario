import { useMemo, useState } from 'react';
import { Plus, Search, Trash2, X } from 'lucide-react';
import type { DoubtRecord } from '../../types/clario';

interface HistorySidebarProps {
  doubts: DoubtRecord[];
  activeDoubtId: string | null;
  loading: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNewDoubt: () => void;
  onSelectDoubt: (doubt: DoubtRecord) => void;
  onDeleteDoubt: (doubtId: string) => Promise<void>;
  onClearAll: () => Promise<void>;
}

function formatDoubtDate(ts: unknown): string {
  if (!ts) return 'Just now';
  try {
    if (typeof (ts as { toDate?: () => Date }).toDate === 'function') {
      return (ts as { toDate: () => Date }).toDate().toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
    }
    if (ts instanceof Date) {
      return ts.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    }
  } catch {
    // ignore
  }
  return 'Saved';
}

export function HistorySidebar({
  doubts,
  activeDoubtId,
  loading,
  mobileOpen,
  onCloseMobile,
  onNewDoubt,
  onSelectDoubt,
  onDeleteDoubt,
  onClearAll,
}: HistorySidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [langFilter, setLangFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const availableLanguages = useMemo(() => {
    const set = new Set<string>();
    doubts.forEach((d) => {
      if (d.language) set.add(d.language.toLowerCase());
    });
    return Array.from(set).sort();
  }, [doubts]);

  const filteredDoubts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return doubts.filter((d) => {
      const matchesLang = langFilter === 'all' || d.language.toLowerCase() === langFilter;
      if (!matchesLang) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.language.toLowerCase().includes(q) ||
        d.originalCode.toLowerCase().includes(q) ||
        d.userDoubt.toLowerCase().includes(q)
      );
    });
  }, [doubts, searchQuery, langFilter]);

  const handleConfirmDelete = async (id: string) => {
    setDeleting(true);
    try {
      await onDeleteDoubt(id);
      setConfirmDeleteId(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmClearAll = async () => {
    setDeleting(true);
    try {
      await onClearAll();
      setConfirmClearAll(false);
    } finally {
      setDeleting(false);
    }
  };

  const content = (
    <div className="flex h-full flex-col bg-white dark:bg-[#0B1020] border-r border-slate-200 dark:border-slate-800/80 w-72 shrink-0">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800/80 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            History
          </h2>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close history sidebar"
            className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onNewDoubt();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white py-2.5 px-3 text-sm font-semibold transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>New Explanation</span>
        </button>

        <div className="space-y-2">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search explanations..."
              aria-label="Search saved explanations"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070913] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {availableLanguages.length > 0 && (
            <select
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value)}
              aria-label="Filter doubts by language"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070913] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All languages ({doubts.length})</option>
              {availableLanguages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang.toUpperCase()}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* History List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        {loading ? (
          <div className="space-y-2 p-1">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
            ))}
          </div>
        ) : filteredDoubts.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {doubts.length === 0 ? 'No explanations saved yet' : 'No matching explanations'}
            </p>
            <p className="text-[11px] text-slate-500">
              {doubts.length === 0
                ? 'Paste your first code snippet to see its explanation here.'
                : 'Try clearing your search or language filter.'}
            </p>
          </div>
        ) : (
          filteredDoubts.map((item) => {
            const isActive = item.id === activeDoubtId;
            return (
              <div
                key={item.id}
                className={`group relative rounded-xl border p-2.5 transition-colors ${
                  isActive
                    ? 'border-indigo-500/50 bg-indigo-50 dark:bg-indigo-950/35'
                    : 'border-transparent hover:border-slate-200 dark:hover:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectDoubt(item);
                      onCloseMobile();
                    }}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.title}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-medium text-indigo-600 dark:text-cyan-400 uppercase">
                        {item.language}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDoubtDate(item.updatedAt || item.createdAt)}</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="opacity-70 group-hover:opacity-100 rounded-md p-1 text-slate-400 hover:text-red-500 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {confirmDeleteId === item.id && (
                  <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-red-600 dark:text-red-400 font-medium">Delete this explanation?</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => void handleConfirmDelete(item.id)}
                        className="px-2 py-0.5 rounded bg-red-600 text-white font-medium cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Clear All History Footer */}
      {doubts.length > 0 && (
        <div className="p-3 border-t border-slate-200 dark:border-slate-800/80">
          {!confirmClearAll ? (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-red-500 hover:border-red-500/40 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear all history</span>
            </button>
          ) : (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-2.5 text-xs space-y-2">
              <p className="font-medium text-red-700 dark:text-red-300">
                Permanently delete all {doubts.length} saved explanations?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmClearAll(false)}
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 py-1.5 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleConfirmClearAll()}
                  className="flex-1 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold py-1.5 cursor-pointer"
                >
                  {deleting ? 'Clearing...' : 'Clear all'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block h-full">{content}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/60"
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full">{content}</aside>
        </div>
      )}
    </>
  );
}
