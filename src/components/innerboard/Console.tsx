"use client";

import { useEffect, useState } from "react";
import type { Scenario } from "@/lib/innerboard/scenarios";
import type {
  AgentId,
  AudioStatus,
  ChatTurn,
  Conversation,
  CouncilStatus,
  DebateMessage,
  SecurityEvent,
} from "@/lib/innerboard/types";
import { StatusIndicator } from "./StatusIndicator";
import { AudioControls } from "./AudioControls";
import { DebateTimeline } from "./DebateTimeline";
import { GuardianLog } from "./GuardianLog";
import { ChatThread } from "./ChatThread";
import { ChatComposer } from "./ChatComposer";
import { ConversationSidebar } from "./ConversationSidebar";

export type ConsoleProps = {
  status: CouncilStatus;
  onBackToStage: () => void;

  question: string;
  onQuestionChange: (value: string) => void;
  onSend: () => void;
  onNewConversation: () => void;
  onScenario: (scenario: Scenario) => void;
  busy: boolean;
  speechSupported: boolean;
  listening: boolean;
  onToggleListening: () => void;

  speakerId: AgentId | null;
  isPlaying: boolean;
  voiceFallback: boolean;

  queueActive: boolean;
  queuePaused: boolean;
  onPause: () => void;
  onResume: () => void;
  onSkip: () => void;
  onStop: () => void;

  turns: ChatTurn[];
  messages: DebateMessage[];
  audioStatuses: Record<string, AudioStatus>;
  currentMessageId: string | null;

  conversations: Conversation[];
  activeConversationId: string;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;

  securityEvents: SecurityEvent[];
  phaseReady: boolean;
};

export function Console(props: ConsoleProps) {
  const [sideTab, setSideTab] = useState<"debate" | "security">("debate");
  const [showConversations, setShowConversations] = useState(false);
  const securityCount = props.securityEvents.length;

  // Open the inline sidebar by default on desktop; keep it closed on mobile.
  useEffect(() => {
    setShowConversations(window.matchMedia("(min-width: 768px)").matches);
  }, []);

  return (
    <div className="flex h-screen flex-col bg-black text-white">
      {/* Header */}
      <header className="relative z-[60] flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowConversations((v) => !v)}
            title={showConversations ? "Hide conversations" : "Show conversations"}
            aria-label="Toggle conversations"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-white/70 transition-colors hover:text-white"
          >
            <span aria-hidden>☰</span>
          </button>
          <button
            type="button"
            onClick={props.onBackToStage}
            className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-medium text-white/70 transition-colors hover:text-white"
          >
            ← Stage
          </button>
          <span className="text-sm font-semibold tracking-[0.2em] text-white/70">
            COUNCIL
          </span>
        </div>
        <div className="flex items-center gap-3">
          <AudioControls
            isActive={props.queueActive}
            isPlaying={props.isPlaying}
            isPaused={props.queuePaused}
            onPause={props.onPause}
            onResume={props.onResume}
            onSkip={props.onSkip}
            onStop={props.onStop}
          />
          <StatusIndicator status={props.status} />
        </div>
      </header>

      {/* Body: conversations + chat + debate thread */}
      <div className="relative flex min-h-0 flex-1">
        {/* Mobile backdrop */}
        {showConversations && (
          <button
            type="button"
            aria-label="Close conversations"
            className="fixed inset-0 z-40 bg-black/60 md:hidden"
            onClick={() => setShowConversations(false)}
          />
        )}

        {/* Left: previous conversations — drawer on mobile, inline panel on desktop */}
        <aside
          className={`${
            showConversations ? "flex" : "hidden"
          } fixed bottom-0 left-0 top-14 z-50 w-64 flex-col border-r border-white/10 bg-black md:static md:top-auto md:z-auto md:shrink-0`}
        >
          <ConversationSidebar
            conversations={props.conversations}
            activeId={props.activeConversationId}
            onSelect={(id) => {
              props.onSelectConversation(id);
              if (window.matchMedia("(max-width: 767px)").matches) {
                setShowConversations(false);
              }
            }}
            onNew={() => {
              props.onNewConversation();
              if (window.matchMedia("(max-width: 767px)").matches) {
                setShowConversations(false);
              }
            }}
            onDelete={props.onDeleteConversation}
          />
        </aside>

        {/* Main chat column */}
        <main className="flex min-w-0 flex-1 flex-col">
          <ChatThread
            turns={props.turns}
            audioStatuses={props.audioStatuses}
            currentMessageId={props.currentMessageId}
            isPlaying={props.isPlaying}
            voiceFallback={props.voiceFallback}
          />
          <ChatComposer
            question={props.question}
            onQuestionChange={props.onQuestionChange}
            onSend={props.onSend}
            onNewConversation={props.onNewConversation}
            onScenario={props.onScenario}
            busy={props.busy}
            speechSupported={props.speechSupported}
            listening={props.listening}
            onToggleListening={props.onToggleListening}
            showSuggestions={props.turns.length === 0}
          />
        </main>

        {/* Side thread: debate detail + guardian */}
        <aside className="hidden w-[360px] shrink-0 flex-col border-l border-white/10 lg:flex">
          <div className="flex items-center gap-1 border-b border-white/10 px-3 py-2">
            <SideTab
              active={sideTab === "debate"}
              onClick={() => setSideTab("debate")}
            >
              Debate timeline
            </SideTab>
            <SideTab
              active={sideTab === "security"}
              onClick={() => setSideTab("security")}
              badge={securityCount > 0 ? securityCount : undefined}
            >
              Guardian
            </SideTab>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {sideTab === "debate" ? (
              <DebateTimeline
                messages={props.messages}
                audioStatuses={props.audioStatuses}
                currentMessageId={props.currentMessageId}
                loading={props.busy}
              />
            ) : (
              <GuardianLog events={props.securityEvents} />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function SideTab({
  active,
  onClick,
  badge,
  children,
}: {
  active: boolean;
  onClick: () => void;
  badge?: number;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
        active
          ? "bg-white/10 text-white"
          : "text-white/45 hover:text-white/80"
      }`}
    >
      {children}
      {badge !== undefined && (
        <span className="rounded-full bg-rose-500/20 px-1.5 text-[10px] font-bold text-rose-300">
          {badge}
        </span>
      )}
    </button>
  );
}
