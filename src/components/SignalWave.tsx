import type { ReactElement } from 'react';

const BARS = [0.2, 0.45, 0.7, 0.35, 0.9, 0.55, 0.3, 0.8, 0.4, 0.65, 0.25, 0.5];

/** Typographic stand-in for LocalFlow. No invented interface. */
export function SignalWave(): ReactElement {
  return (
    <div className="relative flex h-full w-full flex-col justify-between bg-[var(--ink)] p-6 text-[var(--bg)] sm:p-10">
      <p className="font-mono text-[13px] text-[var(--accent)]">Whisper, on device</p>
      <div className="flex h-24 items-center justify-center gap-1.5 sm:h-32" aria-hidden="true">
        {BARS.map((scale, index) => (
          <span
            key={index}
            className="wave-bar block w-1.5 rounded-full bg-[var(--bg)] sm:w-2"
            style={{ height: `${Math.round(scale * 100)}%`, animationDelay: `${index * 0.08}s` }}
          />
        ))}
      </div>
      <div>
        <p className="max-w-[12ch] font-serif text-[clamp(2.2rem,4vw,3.6rem)] leading-[0.88] tracking-[-0.03em]">
          Nothing leaves the machine.
        </p>
        <p className="mt-3 text-[18px] text-[var(--bg)]">Private build, demo on request</p>
      </div>
    </div>
  );
}
