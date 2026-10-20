'use client';

import type { ReactElement } from 'react';
import { CreatorProfile, ArchetypeId } from '@/lib/types';
import { ArchetypeView } from './ArchetypeView';
import { BatteryCharging } from '@phosphor-icons/react/dist/csr/BatteryCharging';
import { WifiHigh } from '@phosphor-icons/react/dist/csr/WifiHigh';

interface PhoneFrameProps {
  profile: CreatorProfile;
  overrideArchetype?: ArchetypeId;
  isFreezeMode?: boolean;
  className?: string;
  preview?: boolean;
  interactivePreview?: boolean;
}

export function PhoneFrame({
  profile,
  overrideArchetype,
  isFreezeMode = false,
  className = '',
  preview = true,
  interactivePreview = false,
}: PhoneFrameProps): ReactElement {
  const activeArchetype = overrideArchetype || profile.archetypeId || 'bento';

  return (
    <div
      className={`relative mx-auto w-full max-w-[370px] h-[720px] rounded-[48px] p-3 bg-[#13161d] border-[6px] border-[#1f232c] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.12)] flex flex-col overflow-hidden transition-all duration-300 motion-reduce:transition-none ${className}`}
    >
      {/* Precision Edge Highlights */}
      <div className="absolute inset-0 rounded-[42px] pointer-events-none border border-[rgba(255,255,255,0.06)]" />

      {/* Screen Area */}
      <div className="relative w-full h-full rounded-[38px] bg-[#0b0d10] overflow-hidden flex flex-col z-10 border border-[rgba(255,255,255,0.06)]">
        {/* Status Bar */}
        <div aria-hidden className="relative z-30 pt-3 px-6 flex items-center justify-between text-[11px] font-medium text-zinc-400 select-none bg-[#0b0d10]/70 backdrop-blur-md border-b border-[rgba(255,255,255,0.03)]">
          <span className="font-semibold tracking-tight text-zinc-300">9:41</span>
          
          {/* Dynamic Island Notch with Subtle Lens Specular */}
          <div className="w-24 h-5 rounded-full bg-[#050608] border border-[rgba(255,255,255,0.1)] flex items-center justify-end pr-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/80 shadow-[0_0_4px_rgba(16,185,129,0.8)]" />
          </div>

          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <WifiHigh size={13} weight="bold" />
            <BatteryCharging size={14} weight="fill" className="text-zinc-300" />
          </div>
        </div>

        {/* Scrollable Bio Page Canvas */}
        <div className="relative flex-1 overflow-y-auto no-scrollbar scroll-smooth motion-reduce:scroll-auto">
          <ArchetypeView profile={profile} archetypeId={activeArchetype} isFreezeMode={isFreezeMode} preview={preview} interactivePreview={interactivePreview} />
        </div>

        {/* iOS Home Bar Indicator */}
        <div className="relative z-30 pb-2 pt-1.5 flex justify-center bg-transparent pointer-events-none">
          <div className="w-32 h-1 rounded-full bg-white/30 backdrop-blur-sm" />
        </div>
      </div>
    </div>
  );
}
