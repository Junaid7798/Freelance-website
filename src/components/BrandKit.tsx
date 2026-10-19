'use client';

import { ReactElement } from 'react';
import { ThemeConfig } from '@/lib/types';
import { ThemeCustomizer } from './ThemeCustomizer';

export function BrandKit({ themeConfig, onThemeChange }: { themeConfig: ThemeConfig; onThemeChange: (updates: Partial<ThemeConfig>) => void }): ReactElement {
  return <ThemeCustomizer themeConfig={themeConfig} onThemeChange={onThemeChange} />;
}
