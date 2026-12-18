import type { AnalysisResult, DryRunStep, ErrorCategory } from '../types/clario';

export const SUPPORTED_LANGUAGES = [
  'auto',
  'python',
  'javascript',
  'typescript',
  'java',
  'cpp',
  'c',
  'go',
  'rust',
  'sql',
  'html',
] as const;

export type SupportedLanguageOption = (typeof SUPPORTED_LANGUAGES)[number];

export interface DiffLine {
  type: 'unchanged' | 'removed' | 'added';
  oldLine?: number;
  newLine?: number;
  content: string;
}

export function detectLanguage(code: string): string {
  const trimmed = code.trim();
  if (!trimmed) return 'python';

  if (/^\s*(import\s+java\.|public\s+class\s+|System\.out\.println)/m.test(trimmed)) {
    return 'java';
  }
  if (/^\s*(#include\s*<|std::cout|int\s+main\s*\()/m.test(trimmed)) {
    return /std::|cout|cin|vector</.test(trimmed) ? 'cpp' : 'c';
  }
  if (/^\s*(package\s+main|func\s+main\s*\(|fmt\.Print)/m.test(trimmed)) {
    return 'go';
  }
  if (/^\s*(fn\s+main\s*\(|println!\s*\(|let\s+mut\s+)/m.test(trimmed)) {
    return 'rust';
  }
  if (/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE\s+TABLE)\b/im.test(trimmed)) {
    return 'sql';
  }
  if (/^\s*<(?:!DOCTYPE|html|div|section|head|body)\b/im.test(trimmed)) {
    return 'html';
  }
  if (
    /^\s*(def\s+\w+\s*\(|elif\b|print\s*\(|from\s+\w+\s+import\b|import\s+(math|sys|os|random|collections)\b)/m.test(
      trimmed
    ) ||
    (/:\s*$/m.test(trimmed) && !/[{};]/.test(trimmed))
  ) {
    return 'python';
  }
  if (
    /\b(interface\s+\w+|type\s+\w+\s*=|:\s*(string|number|boolean|unknown)\b)/.test(trimmed)
  ) {
    return 'typescript';
  }
  if (
    /\b(const|let|var|function|console\.log|=>|document\.|async\s+function)\b/.test(trimmed)
  ) {
    return 'javascript';
  }
  return 'python';
}

export function parseJsonSafely<T = unknown>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const slice = cleaned.slice(firstBrace, lastBrace + 1);
      return JSON.parse(slice) as T;
    }
    throw new Error('Malformed JSON payload from AI model');
  }
}

function normalizeDryRunSteps(steps: unknown): DryRunStep[] {
  if (!Array.isArray(steps)) return [];
  return steps.slice(0, 40).map((item, idx) => {
    const obj = (typeof item === 'object' && item !== null ? item : {}) as Record<string, unknown>;
    const rawVars = obj.variables;
    const variables: Record<string, string> = {};
    if (Array.isArray(rawVars)) {
      for (const entry of rawVars) {
        if (entry && typeof entry === 'object') {
          const rec = entry as Record<string, unknown>;
          const k = String(rec.name ?? '').trim().slice(0, 60);
          if (k) {
            variables[k] =
              typeof rec.value === 'string'
                ? rec.value.slice(0, 120)
                : JSON.stringify(rec.value ?? '').slice(0, 120);
          }
        }
      }
    } else if (rawVars && typeof rawVars === 'object') {
      for (const [k, v] of Object.entries(rawVars as Record<string, unknown>)) {
        variables[String(k).slice(0, 60)] = typeof v === 'string' ? v.slice(0, 120) : JSON.stringify(v ?? '').slice(0, 120);
      }
    }
    return {
      step: typeof obj.step === 'number' && Number.isFinite(obj.step) ? obj.step : idx + 1,
      line: typeof obj.line === 'number' && Number.isFinite(obj.line) ? obj.line : 1,
      variables,
      output: typeof obj.output === 'string' ? obj.output.slice(0, 300) : '',
      note: typeof obj.note === 'string' ? obj.note.slice(0, 300) : '',
    };
  });
}

function normalizeErrorType(val: unknown, hasError: boolean): ErrorCategory {
  if (!hasError) return 'None';
  const s = typeof val === 'string' ? val.trim() : '';
  if (s === 'Syntax' || s === 'Runtime' || s === 'Logic' || s === 'Style' || s === 'None') {
    return s;
  }
  return 'Logic';
}

export function normalizeAnalysisResult(raw: unknown, fallbackLanguage = 'python'): AnalysisResult {
  const obj = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const hasError = typeof obj.hasError === 'boolean' ? obj.hasError : Boolean(obj.errorLines && Array.isArray(obj.errorLines) && obj.errorLines.length > 0);
  const language =
    typeof obj.language === 'string' && obj.language.trim()
      ? obj.language.trim().toLowerCase().slice(0, 48)
      : fallbackLanguage;

  const errorLines = Array.isArray(obj.errorLines)
    ? obj.errorLines
        .filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n > 0)
        .slice(0, 20)
    : [];

  const concepts = Array.isArray(obj.concepts)
    ? obj.concepts.slice(0, 8).map((c) => {
        if (typeof c === 'string') {
          return { name: c.slice(0, 80), summary: '' };
        }
        const rec = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
        return {
          name: typeof rec.name === 'string' ? rec.name.slice(0, 80) : 'Core Concept',
          summary: typeof rec.summary === 'string' ? rec.summary.slice(0, 400) : '',
        };
      })
    : [];

  const changes = Array.isArray(obj.changes)
    ? obj.changes.slice(0, 25).map((ch) => {
        const rec = (ch && typeof ch === 'object' ? ch : {}) as Record<string, unknown>;
        return {
          line: typeof rec.line === 'number' && Number.isFinite(rec.line) ? rec.line : 1,
          before: typeof rec.before === 'string' ? rec.before.slice(0, 300) : '',
          after: typeof rec.after === 'string' ? rec.after.slice(0, 300) : '',
          reason: typeof rec.reason === 'string' ? rec.reason.slice(0, 400) : '',
        };
      })
    : [];

  const lineByLine = Array.isArray(obj.lineByLine)
    ? obj.lineByLine.slice(0, 80).map((item, idx) => {
        const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          line: typeof rec.line === 'number' && Number.isFinite(rec.line) ? rec.line : idx + 1,
          code: typeof rec.code === 'string' ? rec.code.slice(0, 300) : '',
          explanation: typeof rec.explanation === 'string' ? rec.explanation.slice(0, 500) : '',
        };
      })
    : [];

  const suggestedFollowups = Array.isArray(obj.suggestedFollowups)
    ? obj.suggestedFollowups
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 120))
        .slice(0, 6)
    : [
        'Explain this step by step',
        'Why is this line written like this?',
        'What if the input changes?',
        'Explain in simple words',
      ];

  const title =
    typeof obj.title === 'string' && obj.title.trim()
      ? obj.title.trim().slice(0, 150)
      : `${language.toUpperCase()} Code Explanation`;

  return {
    title,
    extractedCode: typeof obj.extractedCode === 'string' ? obj.extractedCode.slice(0, 30000) : undefined,
    language,
    hasError,
    errorType: normalizeErrorType(obj.errorType, hasError),
    errorLines,
    whyItOccurs:
      typeof obj.whyItOccurs === 'string' && obj.whyItOccurs.trim()
        ? obj.whyItOccurs.trim().slice(0, 3000)
        : hasError
        ? 'An issue in the code prevents it from running as intended.'
        : 'No errors were detected in your code. Here are ways to keep it clean and readable.',
    expectedOutput:
      typeof obj.expectedOutput === 'string' ? obj.expectedOutput.trim().slice(0, 3000) : '',
    analogy: typeof obj.analogy === 'string' ? obj.analogy.trim().slice(0, 1000) : '',
    concepts,
    fixedCode: typeof obj.fixedCode === 'string' ? obj.fixedCode.slice(0, 30000) : '',
    changes,
    simplestApproach: typeof obj.simplestApproach === 'string' ? obj.simplestApproach.slice(0, 15000) : '',
    simplestApproachWhy:
      typeof obj.simplestApproachWhy === 'string' ? obj.simplestApproachWhy.slice(0, 1200) : '',
    complexity:
      typeof obj.complexity === 'string' && obj.complexity.trim()
        ? obj.complexity.trim().slice(0, 400)
        : 'Runs linearly in a single pass with minimal extra memory.',
    lineByLine,
    dryRunOriginal: normalizeDryRunSteps(obj.dryRunOriginal),
    dryRunFixed: normalizeDryRunSteps(obj.dryRunFixed),
    sampleInputNote:
      typeof obj.sampleInputNote === 'string' ? obj.sampleInputNote.trim().slice(0, 400) : '',
    suggestedFollowups,
    unreadableImage: Boolean(obj.unreadableImage),
    unreadableReason:
      typeof obj.unreadableReason === 'string' ? obj.unreadableReason.slice(0, 500) : undefined,
  };
}

export function computeLineDiff(originalCode: string, fixedCode: string): DiffLine[] {
  const oldLines = originalCode.split('\n');
  const newLines = fixedCode.split('\n');
  const m = oldLines.length;
  const n = newLines.length;

  // DP LCS matrix for accurate line-by-line before/after diff
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (oldLines[i] === newLines[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const diff: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (oldLines[i] === newLines[j]) {
      diff.push({
        type: 'unchanged',
        oldLine: i + 1,
        newLine: j + 1,
        content: oldLines[i],
      });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      diff.push({
        type: 'removed',
        oldLine: i + 1,
        content: oldLines[i],
      });
      i++;
    } else {
      diff.push({
        type: 'added',
        newLine: j + 1,
        content: newLines[j],
      });
      j++;
    }
  }

  while (i < m) {
    diff.push({ type: 'removed', oldLine: i + 1, content: oldLines[i] });
    i++;
  }
  while (j < n) {
    diff.push({ type: 'added', newLine: j + 1, content: newLines[j] });
    j++;
  }

  return diff;
}

export function isValidFirestoreId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}
