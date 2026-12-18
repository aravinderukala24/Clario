import { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import { AlertCircle, Info, Loader2, Play, RotateCcw, Sparkles, Terminal } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import type { SkillLevel } from '../../types/clario';
import { executeCodeInSandbox, getRunnerSupport } from '../../utils/codeRunner';

interface TryItYourselfProps {
  language: string;
  originalCode: string;
  fixedCode: string;
  skillLevel: SkillLevel;
}

export function TryItYourself({
  language,
  originalCode,
  fixedCode,
  skillLevel,
}: TryItYourselfProps) {
  const { theme } = useTheme();
  const [code, setCode] = useState(fixedCode || originalCode);
  const [stdin, setStdin] = useState('');
  const [running, setRunning] = useState(false);
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [unsupportedMessage, setUnsupportedMessage] = useState('');
  const [friendlyHelp, setFriendlyHelp] = useState('');
  const [explainingErr, setExplainingErr] = useState(false);

  useEffect(() => {
    setCode(fixedCode || originalCode);
    setStdout('');
    setStderr('');
    setUnsupportedMessage('');
    setFriendlyHelp('');
  }, [fixedCode, originalCode]);

  const support = getRunnerSupport(language);

  const handleRun = async () => {
    setRunning(true);
    setStdout('');
    setStderr('');
    setUnsupportedMessage('');
    setFriendlyHelp('');

    try {
      const res = await executeCodeInSandbox(language, code, stdin);
      if (res.unsupportedMessage) {
        setUnsupportedMessage(res.unsupportedMessage);
        return;
      }
      setStdout(res.stdout);
      setStderr(res.stderr);

      if (res.stderr) {
        setExplainingErr(true);
        try {
          const resp = await fetch('/api/explain-runtime-error', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              code,
              language,
              errorMessage: res.stderr,
              skillLevel,
            }),
          });
          if (resp.ok) {
            const data = await resp.json();
            if (data.explanation) setFriendlyHelp(data.explanation);
          }
        } catch {
          // ignore secondary explain failure
        } finally {
          setExplainingErr(false);
        }
      }
    } finally {
      setRunning(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1324] p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Try It Yourself
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            {support === 'python'
              ? 'Runs Python safely right in your browser using Pyodide.'
              : support === 'javascript'
              ? 'Runs JavaScript safely inside an isolated Web Worker with loop timeout.'
              : `In-browser execution supports Python & JavaScript (${language.toUpperCase()} preview mode).`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCode(fixedCode || originalCode);
              setStdout('');
              setStderr('');
              setFriendlyHelp('');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/40 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset to fixed code</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCode(originalCode);
              setStdout('');
              setStderr('');
              setFriendlyHelp('');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/40 cursor-pointer"
          >
            <span>Reset to original</span>
          </button>
          <button
            type="button"
            onClick={handleRun}
            disabled={running}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            <span>{running ? 'Running...' : 'Run'}</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl overflow-hidden border border-slate-300 dark:border-slate-800">
        <Editor
          height="220px"
          language={language === 'cpp' ? 'cpp' : language}
          theme={theme === 'dark' ? 'vs-dark' : 'vs'}
          value={code}
          onChange={(val) => setCode(val ?? '')}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: '"JetBrains Mono", monospace',
            scrollBeyondLastLine: false,
            padding: { top: 12, bottom: 12 },
          }}
        />
      </div>

      <div>
        <label htmlFor="try-stdin" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
          Optional input (stdin — one value per line)
        </label>
        <textarea
          id="try-stdin"
          rows={2}
          value={stdin}
          onChange={(e) => setStdin(e.target.value)}
          placeholder="Optional input values for input() or prompt()..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070913] px-3.5 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {unsupportedMessage && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-200">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
          <span>{unsupportedMessage}</span>
        </div>
      )}

      {(stdout || stderr || running) && (
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs space-y-2">
          <div className="flex items-center gap-2 text-slate-400">
            <Terminal className="h-3.5 w-3.5" />
            <span>Output Console</span>
          </div>
          {running && (
            <div className="text-cyan-300">
              {support === 'python' ? 'Initializing Python sandbox & executing...' : 'Running in sandbox...'}
            </div>
          )}
          {stdout && (
            <pre className="whitespace-pre-wrap text-emerald-300 leading-relaxed">{stdout}</pre>
          )}
          {stderr && (
            <div className="flex items-start gap-2 text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <pre className="whitespace-pre-wrap leading-relaxed">{stderr}</pre>
            </div>
          )}
          {!running && !stdout && !stderr && (
            <div className="text-slate-500">(Program finished with no printed output)</div>
          )}
        </div>
      )}

      {(explainingErr || friendlyHelp) && (
        <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4 text-xs sm:text-sm text-slate-800 dark:text-slate-100 space-y-1">
          <div className="flex items-center gap-2 font-semibold text-indigo-600 dark:text-cyan-300">
            <Sparkles className="h-4 w-4" />
            <span>Clario Error Tip</span>
          </div>
          <p className="leading-relaxed">
            {explainingErr ? 'Translating that error into plain English...' : friendlyHelp}
          </p>
        </div>
      )}
    </section>
  );
}
