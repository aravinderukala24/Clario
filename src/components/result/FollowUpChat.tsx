import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, MessageSquareText, Send } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import type { AnalysisResult, ChatMessage, SkillLevel } from '../../types/clario';

interface FollowUpChatProps {
  originalCode: string;
  analysisResult: AnalysisResult;
  messages: ChatMessage[];
  skillLevel: SkillLevel;
  onSaveMessages: (nextMessages: ChatMessage[]) => Promise<void>;
}

const DEFAULT_CHIPS = [
  'Explain this step by step',
  'Why is this line written like this?',
  'What if the input changes?',
  'Explain in simple words',
];

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-black/10 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[0.85em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function parseTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isMarkdownSeparatorRow(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(trimmed);
}

function renderTextAndTables(block: string, keyPrefix: string): React.ReactNode[] {
  const lines = block.split('\n');
  const nodes: React.ReactNode[] = [];
  let textBuffer: string[] = [];
  let i = 0;

  const flushText = () => {
    if (textBuffer.length === 0) return;
    const joined = textBuffer.join('\n');
    textBuffer = [];
    if (joined.trim().length === 0 && nodes.length > 0) return;
    nodes.push(
      <div key={`${keyPrefix}-txt-${nodes.length}`} className="whitespace-pre-wrap break-words">
        {renderInlineFormatting(joined)}
      </div>
    );
  };

  while (i < lines.length) {
    const current = lines[i];
    const next = lines[i + 1];
    if (
      current.trim().startsWith('|') &&
      next !== undefined &&
      isMarkdownSeparatorRow(next)
    ) {
      flushText();
      const headers = parseTableCells(current);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseTableCells(lines[i]));
        i += 1;
      }

      nodes.push(
        <div
          key={`${keyPrefix}-tbl-${nodes.length}`}
          className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800"
        >
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead className="bg-slate-100/80 dark:bg-slate-900/70">
              <tr>
                {headers.map((header, hIdx) => (
                  <th
                    key={hIdx}
                    className="px-3 py-2 font-semibold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 whitespace-nowrap"
                  >
                    {renderInlineFormatting(header)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3 py-2 text-slate-700 dark:text-slate-200 align-top"
                    >
                      {renderInlineFormatting(row[cIdx] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    textBuffer.push(current);
    i += 1;
  }

  flushText();
  return nodes;
}

function FormattedMessage({ content }: { content: string }) {
  // Split cleanly on fenced code blocks without using dangerouslySetInnerHTML
  const segments = content.split(/(```[\s\S]*?```)/g);
  return (
    <div className="space-y-2.5 text-sm leading-relaxed min-w-0">
      {segments.map((seg, i) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const codeBody = firstNewline !== -1 ? inner.slice(firstNewline + 1) : inner;
          return (
            <pre
              key={i}
              className="rounded-xl bg-slate-950 text-slate-100 border border-slate-800 p-3.5 font-mono text-xs overflow-x-auto"
            >
              <code>{codeBody.trim()}</code>
            </pre>
          );
        }

        return <React.Fragment key={i}>{renderTextAndTables(seg, `seg-${i}`)}</React.Fragment>;
      })}
    </div>
  );
}

export function FollowUpChat({
  originalCode,
  analysisResult,
  messages,
  skillLevel,
  onSaveMessages,
}: FollowUpChatProps) {
  const { reducedMotion } = useTheme();
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [pendingMessages, setPendingMessages] = useState<ChatMessage[] | null>(null);
  const [chatError, setChatError] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const chips =
    analysisResult.suggestedFollowups && analysisResult.suggestedFollowups.length > 0
      ? analysisResult.suggestedFollowups
      : DEFAULT_CHIPS;

  // Reset optimistic state when switching to a different code explanation
  useEffect(() => {
    setPendingMessages(null);
    setStreaming(false);
    setStreamingText('');
    setChatError('');
  }, [originalCode, analysisResult.title]);

  // Clear optimistic buffer once Firestore snapshot catches up
  useEffect(() => {
    if (!pendingMessages) return;
    const lastPending = pendingMessages[pendingMessages.length - 1];
    if (lastPending && messages.some((m) => m.id === lastPending.id)) {
      setPendingMessages(null);
    }
  }, [messages, pendingMessages]);

  const displayMessages = useMemo(
    () => (pendingMessages && pendingMessages.length >= messages.length ? pendingMessages : messages),
    [messages, pendingMessages]
  );

  // Smoothly auto-scroll ONLY the conversation area to the latest message or streamed chunk
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      const container = scrollContainerRef.current;
      if (!container) return;
      container.scrollTo({
        top: container.scrollHeight,
        behavior: reducedMotion || streaming ? 'auto' : 'smooth',
      });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [displayMessages.length, streaming, streamingText, reducedMotion]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || streaming) return;

    setChatError('');
    setInput('');

    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}_u`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    const withUser = [...displayMessages, userMsg];
    setPendingMessages(withUser);
    setStreaming(true);
    setStreamingText('');

    try {
      await onSaveMessages(withUser);

      const response = await fetch('/api/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalCode,
          analysisResult,
          history: displayMessages,
          message: trimmed,
          skillLevel,
        }),
      });

      if (!response.ok || !response.body) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Could not reach Clario tutor right now.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() ?? '';

        for (const chunk of lines) {
          const dataLine = chunk.split('\n').find((l) => l.startsWith('data: '));
          if (!dataLine) continue;
          const jsonStr = dataLine.slice(6);
          try {
            const parsed = JSON.parse(jsonStr);
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.text) {
              accumulated += parsed.text;
              setStreamingText(accumulated);
            }
          } catch (e) {
            if (e instanceof Error && !e.message.includes('JSON')) {
              throw e;
            }
          }
        }
      }

      const assistantMsg: ChatMessage = {
        id: `msg_${Date.now()}_a`,
        role: 'assistant',
        content: accumulated || 'Let me know if you want to explore any line further!',
        createdAt: new Date().toISOString(),
      };

      const withAssistant = [...withUser, assistantMsg];
      setPendingMessages(withAssistant);
      setStreamingText('');
      await onSaveMessages(withAssistant);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to send follow-up question.');
    } finally {
      setStreaming(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <section
      aria-label="Ask a doubt about this code"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1324] flex flex-col h-[480px] sm:h-[540px] overflow-hidden"
    >
      {/* A. Stationary Header */}
      <div className="shrink-0 px-5 pt-5 pb-4 sm:px-6 sm:pt-6 border-b border-slate-200/80 dark:border-slate-800/80 space-y-3.5">
        <div className="flex items-center gap-2.5">
          <MessageSquareText className="h-5 w-5 text-indigo-500 dark:text-cyan-400 shrink-0" />
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Ask a Doubt About This Code
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Confused about any line or output? Ask below and Clario will clarify.
            </p>
          </div>
        </div>

        {/* Suggested Question Buttons */}
        <div className="flex flex-wrap gap-2">
          {chips.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={streaming}
              onClick={() => void sendQuestion(chip)}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070913] hover:border-indigo-500/50 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {/* B. Scrollable Conversation Area (only vertically scrollable container) */}
      <div
        ref={scrollContainerRef}
        role="log"
        aria-live="polite"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-6 py-4 space-y-4"
      >
        {displayMessages.length === 0 && !streaming ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Ask anything about the code or output above
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md">
              Select a quick question above or type your doubt below.
            </p>
          </div>
        ) : (
          <>
            {displayMessages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`min-w-0 rounded-xl p-4 ${
                  msg.role === 'user'
                    ? 'ml-auto max-w-[85%] bg-indigo-600 text-white'
                    : 'mr-auto max-w-[92%] border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070913] text-slate-800 dark:text-slate-100'
                }`}
              >
                <div className="text-[11px] font-semibold opacity-75 mb-1">
                  {msg.role === 'user' ? 'You' : 'Clario'}
                </div>
                <FormattedMessage content={msg.content} />
              </motion.div>
            ))}

            {streaming && (
              <div className="min-w-0 mr-auto max-w-[92%] rounded-xl border border-indigo-500/30 bg-slate-50 dark:bg-[#070913] p-4 text-slate-800 dark:text-slate-100">
                <div className="text-[11px] font-semibold text-cyan-500 mb-1">Clario</div>
                {streamingText ? (
                  <FormattedMessage content={streamingText} />
                ) : (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Thinking...</span>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* C. Stationary Bottom Input Area */}
      <div className="shrink-0 border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0E1324] px-5 py-3.5 sm:px-6 sm:py-4 space-y-2.5">
        {chatError && (
          <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-300">
            {chatError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your doubt about this code..."
            aria-label="Ask a doubt about this code"
            disabled={streaming}
            className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070913] px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={streaming || !input.trim()}
            aria-label="Send follow-up question"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Ask</span>
          </button>
        </form>
      </div>
    </section>
  );
}
