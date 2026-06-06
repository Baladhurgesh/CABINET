"use client";

import { SCENARIOS, type Scenario } from "@/lib/innerboard/scenarios";

type Props = {
  onSelect: (scenario: Scenario) => void;
  disabled?: boolean;
};

export function ScenarioButtons({ onSelect, disabled }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {SCENARIOS.map((scenario) => (
          <button
            key={scenario.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(scenario)}
            className="glass rounded-full px-3 py-1.5 text-xs font-medium text-white/75 transition-all hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="mr-1" aria-hidden>
              {scenario.emoji}
            </span>
            {scenario.label}
          </button>
      ))}
    </div>
  );
}
