export type RunnerSupport = 'javascript' | 'python' | 'unsupported';

export interface CodeRunResult {
  stdout: string;
  stderr: string;
  timedOut: boolean;
  unsupportedMessage?: string;
}

export function getRunnerSupport(language: string): RunnerSupport {
  const lang = language.trim().toLowerCase();
  if (lang === 'javascript' || lang === 'js') return 'javascript';
  if (lang === 'python' || lang === 'py') return 'python';
  return 'unsupported';
}

export function getUnsupportedLanguageMessage(language: string): string {
  const label = language ? language.charAt(0).toUpperCase() + language.slice(1) : 'This language';
  return `${label} cannot run directly inside the browser sandbox yet. You can still inspect every step in the Dry Run table above, or copy the fixed code to run it locally.`;
}

export function runJavaScriptInWorker(
  code: string,
  stdin: string,
  timeoutMs = 2500
): Promise<CodeRunResult> {
  return new Promise((resolve) => {
    const workerSource = `
      self.onmessage = function(e) {
        const { code, stdin } = e.data;
        const logs = [];
        const errors = [];
        const stdinLines = String(stdin || '').split('\\n');
        let stdinIdx = 0;
        const formatVal = (v) => {
          if (typeof v === 'string') return v;
          try { return JSON.stringify(v); } catch { return String(v); }
        };
        const console = {
          log: (...args) => logs.push(args.map(formatVal).join(' ')),
          info: (...args) => logs.push(args.map(formatVal).join(' ')),
          warn: (...args) => logs.push(args.map(formatVal).join(' ')),
          error: (...args) => errors.push(args.map(formatVal).join(' ')),
        };
        const prompt = () => {
          if (stdinIdx < stdinLines.length) return stdinLines[stdinIdx++];
          return '';
        };
        try {
          const fn = new Function('console', 'prompt', '"use strict";\\n' + code);
          const result = fn(console, prompt);
          if (result !== undefined && logs.length === 0) {
            logs.push(formatVal(result));
          }
          self.postMessage({ stdout: logs.join('\\n'), stderr: errors.join('\\n'), timedOut: false });
        } catch (err) {
          self.postMessage({
            stdout: logs.join('\\n'),
            stderr: err && err.message ? err.name + ': ' + err.message : String(err),
            timedOut: false
          });
        }
      };
    `;

    const blob = new Blob([workerSource], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        stdout: '',
        stderr: `Execution stopped after ${timeoutMs}ms to prevent an infinite loop.`,
        timedOut: true,
      });
    }, timeoutMs);

    worker.onmessage = (e) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(e.data as CodeRunResult);
    };

    worker.onerror = (e) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        stdout: '',
        stderr: e.message || 'Runtime error in JavaScript sandbox.',
        timedOut: false,
      });
    };

    worker.postMessage({ code, stdin });
  });
}

// Lazy Pyodide loader (singleton promise)
let pyodidePromise: Promise<any> | null = null;

async function getPyodideInstance(): Promise<any> {
  if (pyodidePromise) return pyodidePromise;

  pyodidePromise = new Promise((resolve, reject) => {
    const win = window as unknown as Record<string, any>;
    const init = async () => {
      try {
        const pyodide = await win.loadPyodide({
          indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.2/full/',
        });
        resolve(pyodide);
      } catch (err) {
        pyodidePromise = null;
        reject(err);
      }
    };

    if (typeof win.loadPyodide === 'function') {
      void init();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.js';
    script.async = true;
    script.onload = () => void init();
    script.onerror = () => {
      pyodidePromise = null;
      reject(new Error('Could not load the Python browser runtime. Check your network connection and try again.'));
    };
    document.head.appendChild(script);
  });

  return pyodidePromise;
}

export async function runPythonInPyodide(
  code: string,
  stdin: string,
  timeoutMs = 5000
): Promise<CodeRunResult> {
  try {
    const pyodide = await getPyodideInstance();
    const stdoutLines: string[] = [];
    const stderrLines: string[] = [];

    pyodide.setStdout({ batched: (msg: string) => stdoutLines.push(msg) });
    pyodide.setStderr({ batched: (msg: string) => stderrLines.push(msg) });

    const stdinEscaped = JSON.stringify(stdin || '');
    const wrappedCode = `
import builtins, io, sys
_stdin_lines = ${stdinEscaped}.splitlines()
_stdin_idx = 0
def _clario_input(prompt_text=""):
    global _stdin_idx
    if prompt_text:
        print(prompt_text, end="")
    if _stdin_idx < len(_stdin_lines):
        val = _stdin_lines[_stdin_idx]
        _stdin_idx += 1
        return val
    return ""
builtins.input = _clario_input
`;

    await pyodide.runPythonAsync(wrappedCode);

    const execPromise = pyodide.runPythonAsync(code);
    const timeoutPromise = new Promise<never>((_, reject) => {
      window.setTimeout(() => reject(new Error(`Execution timed out after ${timeoutMs}ms.`)), timeoutMs);
    });

    await Promise.race([execPromise, timeoutPromise]);

    return {
      stdout: stdoutLines.join('\n'),
      stderr: stderrLines.join('\n'),
      timedOut: false,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      stdout: '',
      stderr: message,
      timedOut: /timed out/i.test(message),
    };
  }
}

export async function executeCodeInSandbox(
  language: string,
  code: string,
  stdin: string
): Promise<CodeRunResult> {
  const support = getRunnerSupport(language);
  if (support === 'javascript') {
    return runJavaScriptInWorker(code, stdin);
  }
  if (support === 'python') {
    return runPythonInPyodide(code, stdin);
  }
  return {
    stdout: '',
    stderr: '',
    timedOut: false,
    unsupportedMessage: getUnsupportedLanguageMessage(language),
  };
}
