'use client';

import { ReactElement } from 'react';
import { ThemeConfig } from '@/lib/types';
import { HeaderControls, LinkControls, SocialControls, TypographyControls } from './studio/ThemeControls';
import { BackgroundControls } from './studio/BackgroundControls';

export function ThemeCustomizer({ themeConfig, onThemeChange }: { themeConfig: ThemeConfig; onThemeChange: (updates: Partial<ThemeConfig>) => void }): ReactElement {
  const props = { theme: themeConfig, onChange: onThemeChange };
  return <div className="studio-focused-panel">
    <details><summary>Header</summary><HeaderControls {...props} /></details>
    <details><summary>Background</summary><BackgroundControls {...props} /></details>
    <details><summary>Typography</summary><TypographyControls {...props} /></details>
    <details><summary>Links</summary><LinkControls {...props} /></details>
    <details><summary>Social icons</summary><SocialControls {...props} /></details>
  </div>;
}
