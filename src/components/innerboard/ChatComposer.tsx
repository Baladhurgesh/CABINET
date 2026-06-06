"use client";

import { ScenarioButtons } from "./ScenarioButtons";
import type { Scenario } from "@/lib/innerboard/scenarios";

type Props = {
  question: string;
  onQuestionChange: (value: string) => void;
  onSend: () => void;
  onNewConversation: () => void;
  onScenario: (scenario: Scenario) => void;
  busy: boolean;
  speechSupported: boolean;
  listening: boolean;
  onToggleListening: () => void;
  /** Show scenario starter chips (only useful before the first question). */
  showSuggestions: boolean;
};

export function ChatComposer({
  question,
  onQuestionChange,
  onSend,
  onNewConversation,
  onScenario,
  busy,
  speechSupported,
  listening,
  onToggleListening,
  showSuggestions,
}: Props) {
  const canSend = question.trim().length > 0 && !busy;

  return (
    <div className="border-t border-white/10 bg-black/40 px-4 py-3 backdrop-blur-sm sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        {showSuggestions && (
          <div className="mb-3">
            <ScenarioButtons onSelect={onScenario} disabled={busy} />
          </div>
        )}

        <div className="relative flex items-end gap-2 rounded-3xl border border-white/12 bg-white/[0.04] p-2 focus-within:border-indigo-400/50 focus-within:ring-2 focus-within:ring-indigo-400/20">
          {speechSupported && (
            <button
              type="button"
              onClick={onToggleListening}
              title={listening ? "Stop listening" : "Speak your question"}
              aria-pressed={listening}
              className={`mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all ${
                listening
                  ? "border-rose-400/60 bg-rose-500/20 anim-thinking"
                  : "border-white/15 bg-white/5 hover:bg-white/10"
              }`}
            >
              <span aria-hidden>{listening ? "🎙️" : "🎤"}</span>
            </button>
          )}

          <textarea
            value={question}
            onChange={(e) => onQuestionChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (canSend) onSend();
              }
            }}
            rows={1}
            placeholder="Message your council…"
            className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-[15px] leading-relaxed text-white placeholder:text-white/35 focus:outline-none"
          />

          <button
            type="button"
            onClick={onSend}
            disabled={!canSend}
            title="Send"
            className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/25 transition-all hover:from-indigo-400 hover:to-violet-400 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <span aria-hidden className={busy ? "anim-spin-slow" : undefined}>
              {busy ? "🧠" : "↑"}
            </span>
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onNewConversation}
              disabled={busy}
              className="text-xs font-medium text-white/45 transition-colors hover:text-white/80 disabled:opacity-40"
            >
              New conversation
            </button>
          </div>
          <span className="hidden text-[11px] text-white/30 sm:inline">
            Enter to send · Shift+Enter for newline
          </span>
        </div>
      </div>
    </div>
  );
}
