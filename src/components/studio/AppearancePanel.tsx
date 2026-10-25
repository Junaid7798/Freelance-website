import type { ReactElement } from 'react';
import type { CreatorProfile, ThemeConfig } from '@/lib/types';
import type { AppearanceSnapshot } from '@/lib/studio/themeHistory';
import type { AppearanceEntry } from '@/lib/studio/studioTypes';
import type { PreviewEditRequest } from '@/lib/studio/previewEditing';
import type { TemplateId } from '@/lib/templates/catalog';
import type { VisualDesignRevision } from '@/lib/visualDesigns/registry';
import type { ContentLayout } from '@/lib/themeTypes';
import { themeContrastWarnings } from '@/lib/studio/contrast';
import { Section } from './Fields';
import { TemplateRestylePanel } from './TemplateRestylePanel';
import { QuickStylePanel } from './QuickStylePanel';
import { MoreAppearanceOptions } from './MoreAppearanceOptions';
import './appearance.css';

const ENTRIES: readonly { id: AppearanceEntry; label: string }[] = [
  { id: 'templates', label: 'Templates' }, { id: 'quick-style', label: 'Quick style' }, { id: 'more-options', label: 'More options' },
];
interface AppearancePanelProps {
  profile: CreatorProfile; applyTheme: (next: ThemeConfig) => void; applyAppearance: (next: AppearanceSnapshot) => void;
  canUndoTheme: boolean; undoTheme: () => void; entry: AppearanceEntry; onEntryChange: (entry: AppearanceEntry) => void;
  tryingTemplateId: TemplateId | null; onTryTemplate: (id: TemplateId, trigger?: HTMLButtonElement) => void;
  tryingVisualDesignRevision: VisualDesignRevision | null; tryingVisualDesignLayout: ContentLayout | null;
  onTryVisualDesign: (revision: VisualDesignRevision, layout: ContentLayout, trigger?: HTMLButtonElement) => void;
  appearanceLocked: boolean; disabled?: boolean; editRequest?: PreviewEditRequest | null;
  beginAppearanceEdit: () => void; endAppearanceEdit: () => void;
}

export function AppearancePanel({ profile, applyTheme, canUndoTheme, undoTheme, entry, onEntryChange, tryingTemplateId, onTryTemplate, tryingVisualDesignRevision, tryingVisualDesignLayout, onTryVisualDesign, appearanceLocked, disabled = false, editRequest, beginAppearanceEdit, endAppearanceEdit }: AppearancePanelProps): ReactElement {
  const theme = profile.themeConfig;
  const warnings = themeContrastWarnings(theme);
  const controlsLocked = appearanceLocked || disabled;
  return <Section title="Appearance" description="A starting point, a few choices, your own style." action={canUndoTheme && <button type="button" disabled={controlsLocked} onClick={undoTheme}>Undo change</button>}>
    <div className="studio-appearance-panel"><nav className="studio-appearance-entries" aria-label="Appearance sections">{ENTRIES.map(item => <button key={item.id} type="button" aria-pressed={entry === item.id} disabled={controlsLocked && item.id !== 'templates'} onClick={() => onEntryChange(item.id)}>{item.label}</button>)}</nav>
      {appearanceLocked && <p className="studio-trial-lock" role="status">A style preview is active. Apply it or cancel before changing other appearance settings.</p>}
      {entry === 'templates' && <TemplateRestylePanel profile={profile} tryingTemplateId={tryingTemplateId} onTryTemplate={onTryTemplate} tryingVisualDesignRevision={tryingVisualDesignRevision} tryingVisualDesignLayout={tryingVisualDesignLayout} onTryVisualDesign={onTryVisualDesign} disabled={disabled} />}
      {entry !== 'templates' && <fieldset className="studio-appearance-fields" disabled={controlsLocked}>
        {entry === 'quick-style' && <QuickStylePanel theme={theme} onChange={patch => applyTheme({ ...theme, ...patch })} />}
        {entry === 'more-options' && <MoreAppearanceOptions profile={profile} applyTheme={applyTheme} beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit} editRequest={editRequest} />}
      </fieldset>}
      <div className={`studio-contrast-status${warnings.length ? ' has-warning' : ''}`} role="status"><strong>Readability</strong>{warnings.length ? warnings.map(warning => <p key={warning}>{warning}</p>) : <p>Text contrast looks good for the current colors.</p>}
        {['image', 'blur', 'gradient'].includes(theme.bgStyle || '') && <p>Check text against every part of your background. An image overlay can improve readability.</p>}
      </div>
    </div>
  </Section>;
}
