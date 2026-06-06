export type Scenario = {
  id: string;
  label: string;
  emoji: string;
  question: string;
};

export const DEFAULT_QUESTION =
  "Should I resign in 90 days to spend six months building an AI startup, or am I mistaking avoidance regret for a life-breaking risk?";

export const SCENARIOS: Scenario[] = [
  {
    id: "scope",
    label: "Hackathon Scope",
    emoji: "🎯",
    question:
      "Should I focus on video avatars or Guardian security for this hackathon demo?",
  },
  {
    id: "founder",
    label: "Founder Decision",
    emoji: "🚀",
    question:
      "I'm 38 and I've held the same job title for 10 years. My career is stalled, my health is quietly declining, my dating life has flatlined, and the people I care about are drifting. The one thing that's working is my bank account — $128k liquid, 23 months of runway. Three times in the last five years I've said no to a bigger swing and watched those opportunities turn into companies worth hundreds of millions. I'm thinking of resigning in 90 days to spend six months building an AI startup. Is this the move right move?",
  },
  {
    id: "burnout",
    label: "Burnout Check",
    emoji: "🌙",
    question:
      "I want to build aggressively this weekend, but I am worried about burning out. What should I do?",
  },
];
