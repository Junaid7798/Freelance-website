import type { ReactElement } from 'react';

export function PrivateBuildCard(): ReactElement {
  return (
    <div className="flex aspect-[16/10] min-h-[220px] flex-col justify-between border border-[var(--rule-strong)] bg-[var(--surface)] p-6 sm:p-8">
      <span className="font-mono text-[15px] text-[var(--accent-text)]">Whisper, on device</span>
      <p className="max-w-[10ch] font-display text-[clamp(2rem,4vw,3.4rem)] font-semibold leading-[0.9] tracking-[-0.045em] text-[var(--ink)]">
        Nothing leaves the machine.
      </p>
      <p className="text-[18px] text-[var(--ink)]">Private build, demo on request</p>
    </div>
  );
}
