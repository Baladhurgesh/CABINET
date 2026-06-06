# CABINET

> A secure council inside your head.

CABINET is a voice-first, multi-agent decision council inspired by _Inside Out_.
You ask a life/work question, a council of AI agents debates it in structured
rounds, each agent speaks with a distinct ElevenLabs voice **one at a time**, a
Guardian agent blocks malicious prompt-injection, and a Moderator delivers a
clear final recommendation.

This repo currently contains the **frontend experience, audio/debate
orchestration, and ElevenLabs integration**. The council backend is mocked so
the whole thing is demoable today and easy to swap for the real GraphN endpoint.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4
- ElevenLabs TTS via a server-side API route (no keys in the browser)

## Quick start

```bash
npm install
cp .env.example .env.local   # optional — add ElevenLabs keys for real voices
npm run dev
```

Open http://localhost:3000.

The app works **with zero configuration** — without ElevenLabs keys it falls
back to simulated speech + transcript, so the demo never breaks.

## How to demo

1. The default question is pre-filled. Click **Start Council**.
2. Watch agent cards move through `thinking → queued → speaking → done`.
3. The **current speaker** is highlighted with an animated ring + waveform, and
   audio plays sequentially — never overlapping.
4. The **Debate Timeline** fills with Round 1, Round 2, Guardian, Moderator, and
   Operator messages.
5. The **Final Recommendation** card summarizes consensus, tension,
   recommendation, what you must decide, what to watch out for, and the next
   action.

Try the scenario buttons (Hackathon Scope, Founder Decision, Burnout Check)
for one-click demos.

## ElevenLabs voices

Set these in `.env.local` (server-side only):

- `ELEVENLABS_API_KEY` — your API key.
- `ELEVENLABS_VOICE_<AGENT>` — a voice ID per agent (see `.env.example`).

Voice settings (stability/style/etc.) live in
`src/lib/innerboard/voiceConfig.ts`. The `/api/tts` route streams audio bytes
back to the client; the key never reaches the browser. If a voice is missing or
ElevenLabs fails, the agent continues with transcript + a small "voice
unavailable" notice.

## Wiring up the real backend (GraphN)

`POST /api/council/run` currently returns mock data from
`src/lib/innerboard/mockCouncil.ts`. Replace the body of
`src/app/api/council/run/route.ts` with a call to your orchestrator and return
the same `CouncilRunResponse` shape — the frontend needs no other changes.

## Architecture

```
src/
  app/
    page.tsx                      # renders <CabinetApp/>
    api/tts/route.ts              # ElevenLabs TTS proxy (server-only key)
    api/council/run/route.ts      # council orchestration (mock today)
  components/innerboard/          # all UI (modular, one concern per file)
    CabinetApp.tsx                # top-level orchestration
    CouncilRoom.tsx, AgentCard.tsx, AgentAvatar.tsx
    CurrentSpeaker.tsx, AudioControls.tsx, Waveform.tsx
    DebateTimeline.tsx, DebateMessageCard.tsx
    GuardianLog.tsx, FinalRecommendation.tsx
    QuestionInput.tsx, ScenarioButtons.tsx, Header.tsx, StatusIndicator.tsx
  hooks/
    useAudioQueue.ts              # sequential one-speaker-at-a-time playback
    useCouncilRun.ts              # backend fetch + loading/error state
    useSpeechInput.ts             # optional browser voice input
  lib/innerboard/
    types.ts, agents.ts, scenarios.ts, agentState.ts
    voiceConfig.ts, ttsClient.ts, councilClient.ts, mockCouncil.ts
```

The most important piece is `useAudioQueue` — it guarantees a single speaker at
a time, fetches each voice just-in-time, simulates speech when audio is
unavailable, and supports pause / resume / skip / stop.

## Extending to video avatars

`AgentAvatar.tsx` is intentionally isolated. Swap its emoji medallion for a
video/lip-synced avatar without touching the rest of the UI.

## Scripts

```bash
npm run dev     # dev server
npm run build   # production build
npm run start   # serve the build
npm run lint    # eslint
```
