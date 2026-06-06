"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAudioQueue } from "@/hooks/useAudioQueue";
import { useConversations } from "@/hooks/useConversations";
import { useCouncilStream } from "@/hooks/useCouncilStream";
import { useVoiceRecorder } from "@/hooks/useVoiceRecorder";
import { isSpeakingAgent } from "@/lib/innerboard/agents";
import { deriveAgentStates } from "@/lib/innerboard/agentState";
import { turnsToChatHistory } from "@/lib/innerboard/chatHistory";
import { DEFAULT_QUESTION, type Scenario } from "@/lib/innerboard/scenarios";
import { synthesizeSpeech } from "@/lib/innerboard/ttsClient";
import type {
  AgentId,
  AudioStatus,
  ChatTurn,
  CouncilStatus,
  DebateMessage,
} from "@/lib/innerboard/types";

import { Stage } from "./Stage";
import { Console } from "./Console";

type View = "stage" | "console";

export function CabinetApp() {
  const {
    messages,
    securityEvents,
    summary,
    phase,
    streaming,
    mode,
    start: startStream,
    reset: resetStream,
  } = useCouncilStream();

  const [view, setView] = useState<View>("stage");
  const [question, setQuestion] = useState(DEFAULT_QUESTION);
  const [audioStatuses, setAudioStatuses] = useState<
    Record<string, AudioStatus>
  >({});
  const [currentSpeakerId, setCurrentSpeakerId] = useState<AgentId | null>(
    null,
  );
  const [ttsFailed, setTtsFailed] = useState<Set<string>>(new Set());

  // Persisted multi-conversation history (ChatGPT-style previous chats).
  const {
    conversations,
    activeId,
    activeConversation,
    newConversation,
    selectConversation,
    deleteConversation,
    appendTurn,
  } = useConversations();

  // The question driving the current (live) run; empty before anything is asked.
  const [askedQuestion, setAskedQuestion] = useState("");

  // Refs let us snapshot the live run when archiving it into a conversation.
  const messagesRef = useRef<DebateMessage[]>(messages);
  const summaryRef = useRef(summary);
  const askedRef = useRef(askedQuestion);
  const activeIdRef = useRef(activeId);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  useEffect(() => {
    summaryRef.current = summary;
  }, [summary]);
  useEffect(() => {
    askedRef.current = askedQuestion;
  }, [askedQuestion]);
  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  const archiveLiveTurn = useCallback(() => {
    const q = askedRef.current;
    const msgs = messagesRef.current;
    if (!q || msgs.length === 0) return;
    appendTurn(activeIdRef.current, {
      id: `turn_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      question: q,
      messages: msgs,
      summary: summaryRef.current,
      pending: false,
    });
    setAskedQuestion("");
    askedRef.current = "";
  }, [appendTurn]);

  // Only the advisor agents speak out loud; the rest are background.
  const speakingMessages = useMemo(
    () => messages.filter((m) => isSpeakingAgent(m.agentId)),
    [messages],
  );

  const fetchAudio = useCallback(async (message: DebateMessage) => {
    const result = await synthesizeSpeech(message.agentId, message.text);
    if (result.ok) return result.audioUrl;
    if (result.reason !== "aborted") {
      setTtsFailed((prev) => {
        const next = new Set(prev);
        next.add(message.id);
        return next;
      });
    }
    return null;
  }, []);

  const handleSpeakerChange = useCallback((agentId: AgentId | null) => {
    setCurrentSpeakerId(agentId);
  }, []);

  const handleStatusChange = useCallback(
    (messageId: string, status: AudioStatus) => {
      setAudioStatuses((prev) => ({ ...prev, [messageId]: status }));
    },
    [],
  );

  const queue = useAudioQueue(speakingMessages, {
    autoPlay: true,
    live: streaming,
    fetchAudio,
    onSpeakerChange: handleSpeakerChange,
    onMessageStatusChange: handleStatusChange,
  });

  const queueRef = useRef(queue);
  useEffect(() => {
    queueRef.current = queue;
  });

  const startRun = useCallback(
    (q: string) => {
      // Prior turns (saved + any live turn about to be archived) become GraphN
      // chat_history so continuing a conversation carries context.
      const priorTurns: ChatTurn[] = [
        ...(activeConversation?.turns ?? []),
      ];
      const liveQ = askedRef.current;
      const liveMsgs = messagesRef.current;
      if (liveQ && liveMsgs.length > 0) {
        priorTurns.push({
          id: "live",
          question: liveQ,
          messages: liveMsgs,
          summary: summaryRef.current,
          pending: false,
        });
      }
      const chatHistory = turnsToChatHistory(priorTurns);

      // Fold any prior live turn into the active conversation first so the chat
      // thread persists when the user continues the conversation.
      archiveLiveTurn();
      setAskedQuestion(q);
      askedRef.current = q;
      queueRef.current.stop();
      setAudioStatuses({});
      setCurrentSpeakerId(null);
      setTtsFailed(new Set());
      void startStream(q, chatHistory ? { chatHistory } : undefined);
    },
    [activeConversation, archiveLiveTurn, startStream],
  );

  // When a run completes, persist its turn into the active conversation so it
  // survives reloads and shows up in the conversation list.
  useEffect(() => {
    if (phase !== "complete") return;
    archiveLiveTurn();
  }, [phase, archiveLiveTurn]);

  // Voice question: speaking to the council auto-starts a turn.
  const handleVoiceAsk = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setQuestion("");
      void startRun(trimmed);
    },
    [startRun],
  );

  const speech = useVoiceRecorder(handleVoiceAsk);

  const handleStart = useCallback(() => {
    if (!question.trim()) return;
    const q = question.trim();
    setQuestion("");
    void startRun(q);
  }, [question, startRun]);

  const handleScenario = useCallback(
    (scenario: Scenario) => {
      setQuestion("");
      void startRun(scenario.question);
    },
    [startRun],
  );

  const clearLiveRun = useCallback(() => {
    queueRef.current.stop();
    resetStream();
    setAudioStatuses({});
    setCurrentSpeakerId(null);
    setTtsFailed(new Set());
    setAskedQuestion("");
    askedRef.current = "";
    setQuestion("");
  }, [resetStream]);

  const handleNewConversation = useCallback(() => {
    archiveLiveTurn();
    clearLiveRun();
    newConversation();
  }, [archiveLiveTurn, clearLiveRun, newConversation]);

  const handleSelectConversation = useCallback(
    (id: string) => {
      if (id === activeIdRef.current) return;
      archiveLiveTurn();
      clearLiveRun();
      selectConversation(id);
    },
    [archiveLiveTurn, clearLiveRun, selectConversation],
  );

  const handleDeleteConversation = useCallback(
    (id: string) => {
      if (id === activeIdRef.current) clearLiveRun();
      deleteConversation(id);
    },
    [clearLiveRun, deleteConversation],
  );

  const busy = phase === "thinking" && !currentSpeakerId;

  const status: CouncilStatus =
    busy || speech.processing
      ? "thinking"
      : currentSpeakerId
        ? "speaking"
        : speech.listening
          ? "listening"
          : phase === "complete"
            ? "complete"
            : "idle";

  const agentStates = useMemo(
    () =>
      deriveAgentStates({
        phase,
        messages,
        audioStatuses,
        currentSpeakerId,
        securityEvents,
      }),
    [phase, messages, audioStatuses, currentSpeakerId, securityEvents],
  );

  const displayStatuses = useMemo(() => {
    const merged: Record<string, AudioStatus> = {};
    // Background (non-speaking) messages aren't voiced — mark them done so the
    // Console shows them as settled rather than perpetually queued.
    for (const m of messages) {
      if (!isSpeakingAgent(m.agentId)) merged[m.id] = "done";
    }
    Object.assign(merged, audioStatuses);
    ttsFailed.forEach((id) => {
      if (merged[id] === "done" || merged[id] === "playing") {
        merged[id] = "error";
      }
    });
    return merged;
  }, [messages, audioStatuses, ttsFailed]);

  const currentMessage = queue.currentMessage;
  const currentVoiceFallback = currentMessage
    ? ttsFailed.has(currentMessage.id)
    : false;
  const hasBlocked = securityEvents.some((e) => e.severity === "blocked");
  const realtime = (mode ?? "").startsWith("live");

  // Active conversation's saved turns + the current live (streaming) turn.
  const turns = useMemo<ChatTurn[]>(() => {
    const list = [...(activeConversation?.turns ?? [])];
    if (askedQuestion) {
      list.push({
        id: "current",
        question: askedQuestion,
        messages,
        summary,
        pending: streaming || phase === "thinking" || phase === "active",
      });
    }
    return list;
  }, [activeConversation, askedQuestion, messages, summary, streaming, phase]);

  if (view === "stage") {
    return (
      <Stage
        agentStates={agentStates}
        currentSpeakerId={currentSpeakerId}
        currentMessage={currentMessage}
        isPlaying={queue.isPlaying}
        status={status}
        busy={busy}
        listening={speech.listening}
        processing={speech.processing}
        micSupported={speech.supported}
        micError={speech.error}
        onToggleMic={speech.toggle}
        hasBlocked={hasBlocked}
        securityCount={securityEvents.length}
        realtime={realtime}
        onOpenConsole={() => setView("console")}
      />
    );
  }

  return (
    <Console
      status={status}
      onBackToStage={() => setView("stage")}
      question={question}
      onQuestionChange={setQuestion}
      onSend={handleStart}
      onNewConversation={handleNewConversation}
      onScenario={handleScenario}
      conversations={conversations}
      activeConversationId={activeId}
      onSelectConversation={handleSelectConversation}
      onDeleteConversation={handleDeleteConversation}
      busy={busy}
      speechSupported={speech.supported}
      listening={speech.listening}
      onToggleListening={speech.toggle}
      speakerId={currentSpeakerId}
      isPlaying={queue.isPlaying}
      voiceFallback={currentVoiceFallback}
      queueActive={queue.isActive}
      queuePaused={queue.isPaused}
      onPause={queue.pause}
      onResume={queue.resume}
      onSkip={queue.skip}
      onStop={queue.stop}
      turns={turns}
      messages={messages}
      audioStatuses={displayStatuses}
      currentMessageId={currentMessage?.id ?? null}
      securityEvents={securityEvents}
      phaseReady={phase !== "idle"}
    />
  );
}
