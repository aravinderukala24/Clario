import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  detectLanguage,
  normalizeAnalysisResult,
  parseJsonSafely,
} from './src/utils/codeAnalysis.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const RATE_LIMIT_COOLDOWN_MS = 5 * 60 * 1000;
const modelCooldownUntil = new Map<string, number>();

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function isRateLimitError(err: unknown): boolean {
  const statusCode =
    (err as { statusCode?: number; status?: number })?.statusCode ??
    (err as { status?: number })?.status;
  const rawMsg = err instanceof Error ? err.message : String(err);
  return (
    statusCode === 429 ||
    /RESOURCE_EXHAUSTED|too_many_requests|rate limit|429|quota/i.test(rawMsg)
  );
}

function getOrderedModels(): string[] {
  const now = Date.now();
  const candidates = [PRIMARY_MODEL, FALLBACK_MODEL];
  const available = candidates.filter((m) => (modelCooldownUntil.get(m) ?? 0) <= now);
  return available.length > 0 ? available : [FALLBACK_MODEL];
}

async function runInteractionWithFallback(
  ai: GoogleGenAI,
  buildParams: (model: string) => Parameters<GoogleGenAI['interactions']['create']>[0]
) {
  const models = getOrderedModels();
  let lastErr: unknown;

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    const hasNext = i < models.length - 1;
    try {
      const params = buildParams(model);
      return await ai.interactions.create(
        params,
        hasNext ? { maxRetries: 0 } : undefined
      );
    } catch (err) {
      lastErr = err;
      if (isRateLimitError(err)) {
        modelCooldownUntil.set(model, Date.now() + RATE_LIMIT_COOLDOWN_MS);
        if (hasNext) {
          console.warn(`Model ${model} hit rate limit; falling back to ${models[i + 1]}.`);
          continue;
        }
      }
      throw err;
    }
  }
  throw lastErr;
}

const ANALYSIS_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Short 3-7 word beginner-friendly title summarizing what the code does.' },
    language: { type: 'string', description: 'Lowercase programming language name (e.g. python, javascript, java, cpp).' },
    whyItOccurs: { type: 'string', description: 'Clear, plain-English overview (2-4 short sentences) explaining what this code does overall.' },
    expectedOutput: {
      type: 'string',
      description: 'The expected printed/console output when running the code (with a small note if sample input is assumed, or "No visible console output." if nothing is printed).',
    },
    lineByLine: {
      type: 'array',
      description: 'Ordered line-by-line explanation of the submitted code.',
      items: {
        type: 'object',
        properties: {
          line: { type: 'integer' },
          code: { type: 'string' },
          explanation: { type: 'string', description: '1-2 short, plain-English sentences explaining what this line does.' },
        },
        required: ['line', 'code', 'explanation'],
      },
    },
  },
  required: ['title', 'language', 'whyItOccurs', 'expectedOutput', 'lineByLine'],
};

function buildSystemInstruction(): string {
  return [
    'You are Clario, a friendly coding teacher who explains code clearly for beginners.',
    'Only explain what the provided code does and what output it produces—do not rewrite, refactor, or suggest code changes.',
    'Write whyItOccurs as a clear 2-4 sentence plain-English summary of the overall code.',
    'Write expectedOutput showing the exact output produced when this code runs (if it needs input, assume a small example input and state it briefly).',
    'Explain every meaningful line in lineByLine using simple everyday words and short sentences.',
    'Always return valid JSON matching the requested schema.',
  ].join('\n');
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const statusCode = (err as { statusCode?: number; status?: number })?.statusCode ?? (err as { status?: number })?.status;
  const rawMsg = err instanceof Error ? err.message : String(err);
  if (rawMsg === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 503,
      message: 'AI service is not configured yet. Please ensure GEMINI_API_KEY is available in Settings > Secrets.',
    };
  }
  if (statusCode === 429 || /RESOURCE_EXHAUSTED|too_many_requests|rate limit|429|quota/i.test(rawMsg)) {
    return {
      status: 429,
      message: 'Free-tier AI quota is temporarily exhausted. Please wait a moment and try again, or add a billing-enabled API key in Settings > Secrets.',
    };
  }
  if (statusCode === 401 || statusCode === 403 || /API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(rawMsg)) {
    return {
      status: 403,
      message: 'The AI API key could not be authenticated. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: 'Something went wrong while explaining your code. Please try again.',
  };
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const { code = '', language = 'auto' } = req.body ?? {};

      const hasCode = typeof code === 'string' && code.trim().length > 0;
      if (!hasCode) {
        res.status(400).json({ error: 'Please paste some code before clicking Explain Code.' });
        return;
      }

      if (code.length > 30000) {
        res.status(400).json({ error: 'Code snippet is too long (maximum 30,000 characters).' });
        return;
      }

      const ai = getGeminiClient();
      const detectedLang =
        language && language !== 'auto'
          ? String(language).toLowerCase()
          : detectLanguage(code);

      const systemInstruction = buildSystemInstruction();
      const promptText = `Explain the following ${detectedLang} code (numbered lines for clarity):\n\n${code
        .split('\n')
        .map((line: string, idx: number) => `${idx + 1}: ${line}`)
        .join('\n')}`;

      let parsedResult: unknown = null;
      let lastParseError: unknown = null;

      // Validate and safely parse JSON; retry once if malformed
      for (let attempt = 0; attempt < 2; attempt++) {
        const interaction = (await runInteractionWithFallback(ai, (model) => ({
          model,
          input: promptText,
          system_instruction:
            attempt === 0
              ? systemInstruction
              : `${systemInstruction}\nIMPORTANT: Your previous response had invalid JSON. Return ONLY valid JSON matching the schema.`,
          ...(model === PRIMARY_MODEL
            ? { generation_config: { thinking_level: 'low' as const } }
            : {}),
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: ANALYSIS_JSON_SCHEMA,
          },
          store: false,
        }))) as { output_text?: string };

        const rawOutput = interaction.output_text ?? '';
        try {
          parsedResult = parseJsonSafely(rawOutput);
          break;
        } catch (err) {
          lastParseError = err;
        }
      }

      if (!parsedResult) {
        console.error('Failed to parse AI explanation JSON after retry:', lastParseError);
        res.status(502).json({ error: 'Clario received an incomplete response. Please try again.' });
        return;
      }

      const normalized = normalizeAnalysisResult(parsedResult, detectedLang);
      res.json({ result: normalized });
    } catch (err) {
      console.error('Analyze endpoint error:', err);
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/followup', async (req: Request, res: Response) => {
    try {
      const {
        originalCode = '',
        analysisResult,
        history = [],
        message = '',
      } = req.body ?? {};

      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Please enter a question.' });
        return;
      }

      const ai = getGeminiClient();
      const contextSummary = [
        `Code:\n\`\`\`${analysisResult?.language ?? ''}\n${String(originalCode).slice(0, 8000)}\n\`\`\``,
        `Explanation Summary: ${analysisResult?.whyItOccurs ?? ''}`,
        analysisResult?.expectedOutput
          ? `Expected Output:\n${String(analysisResult.expectedOutput).slice(0, 1500)}`
          : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const priorHistory = Array.isArray(history)
        ? history
            .slice(-12)
            .map((m: { role?: string; content?: string }) => `${m.role === 'user' ? 'Student' : 'Clario'}: ${String(m.content ?? '').slice(0, 2000)}`)
            .join('\n\n')
        : '';

      const fullPrompt = `${contextSummary}\n\n${
        priorHistory ? `Earlier conversation:\n${priorHistory}\n\n` : ''
      }Student's question: ${message.trim()}`;

      const systemInstruction = [
        'You are Clario, a warm, patient coding tutor for beginners.',
        'Answer the student’s doubt clearly using simple words and short sentences.',
        'Focus only on explaining the code and its output unless the student specifically asks otherwise.',
      ].join('\n');

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      const stream = (await runInteractionWithFallback(ai, (model) => ({
        model,
        input: fullPrompt,
        system_instruction: systemInstruction,
        ...(model === PRIMARY_MODEL
          ? { generation_config: { thinking_level: 'low' as const } }
          : {}),
        stream: true,
        store: false,
      }))) as AsyncIterable<{
        event_type?: string;
        delta?: { type?: string; text?: string };
      }>;

      for await (const event of stream) {
        if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
        }
      }
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      console.error('Followup endpoint error:', err);
      const mapped = mapGeminiError(err);
      if (!res.headersSent) {
        res.status(mapped.status).json({ error: mapped.message });
      } else {
        res.write(`data: ${JSON.stringify({ error: mapped.message })}\n\n`);
        res.end();
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Clario server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start Clario server:', err);
  process.exit(1);
});
