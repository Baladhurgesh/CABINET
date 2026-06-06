import { isSpeakingAgent } from "./agents";
import type { ChatTurn, CouncilSummary } from "./types";

type ChatMessage = { role: "user" | "assistant"; content: string };

function summaryText(summary: CouncilSummary | string | null): string | undefined {
  if (!summary) return undefined;
  if (typeof summary === "string") return summary.trim() || undefined;
  return (
    summary.recommendation?.trim() ||
    summary.consensus?.trim() ||
    undefined
  );
}

/** Serialize prior CABINET turns into GraphN's chat_history JSON string. */
export function turnsToChatHistory(turns: ChatTurn[]): string | undefined {
  if (turns.length === 0) return undefined;

  const messages: ChatMessage[] = [];
  for (const turn of turns) {
    messages.push({ role: "user", content: turn.question });

    const spoken = turn.messages.filter((m) => isSpeakingAgent(m.agentId));
    const parts: string[] = [];
    if (spoken.length > 0) {
      parts.push(
        spoken.map((m) => `${m.agentId}: ${m.text}`).join("\n"),
      );
    }
    const recap = summaryText(turn.summary);
    if (recap) parts.push(`Council recommendation: ${recap}`);
    if (parts.length > 0) {
      messages.push({ role: "assistant", content: parts.join("\n\n") });
    }
  }

  return JSON.stringify(messages);
}
