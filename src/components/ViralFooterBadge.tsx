'use client';

import React from 'react';
import Link from 'next/link';

interface ViralFooterBadgeProps {
  username: string;
  archetypeId?: string;
  isFreezeMode?: boolean;
}

export function ViralFooterBadge({ username, archetypeId = 'bento' }: ViralFooterBadgeProps) {
  return (
    <div className="pt-6 pb-2 flex justify-center items-center">
      <Link
        href={`/?ref=${encodeURIComponent(username)}&archetype=${encodeURIComponent(archetypeId)}`}
        className="text-[11px] text-zinc-500 hover:text-zinc-300 transition-colors tracking-tight flex items-center gap-1.5"
      >
        <span>Made with</span>
        <span className="font-medium text-zinc-400">Flought</span>
      </Link>
    </div>
  );
}
