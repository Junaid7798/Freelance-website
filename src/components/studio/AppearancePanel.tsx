import type { ReactElement } from 'react';
import type { CreatorProfile, ThemeConfig } from '@/lib/types';
import type { AppearanceSnapshot } from '@/lib/studio/themeHistory';
import type { AppearanceEntry } from '@/lib/studio/studioTypes';
import type { PreviewEditRequest } from '@/lib/studio/previewEditing';
import type { TemplateId } from '@/lib/templates/catalog';
import { fixThemeContrast, themeContrastIssues, themeContrastWarnings } from '@/lib/studio/contrast';
import { appearanceScope } from '@/lib/studio/appearanceScope';
import { canResetToTemplateLook, resetToTemplateLook } from '@/lib/studio/themeReset';
import { currentTemplate } from '@/lib/studio/quickStyle';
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
  canUndoTheme: boolean; undoTheme: () => void; canRedoTheme?: boolean; redoTheme?: () => void; onNotice?: (message: string) => void; entry: AppearanceEntry; onEntryChange: (entry: AppearanceEntry) => void;
  tryingTemplateId: TemplateId | null; onTryTemplate: (id: TemplateId, trigger?: HTMLButtonElement) => void;
  appearanceLocked: boolean; disabled?: boolean; editRequest?: PreviewEditRequest | null;
  beginAppearanceEdit: () => void; endAppearanceEdit: () => void;
}

export function AppearancePanel({ profile, applyTheme, canUndoTheme, undoTheme, canRedoTheme = false, redoTheme, onNotice, entry, onEntryChange, tryingTemplateId, onTryTemplate, appearanceLocked, disabled = false, editRequest, beginAppearanceEdit, endAppearanceEdit }: AppearancePanelProps): ReactElement {
  const theme = profile.themeConfig;
  const scope = appearanceScope(theme, { blocks: profile.blocks, avatarUrl: profile.avatarUrl });
  const contrast = { linkButtons: scope.buttons };
  const warnings = themeContrastWarnings(theme, contrast);
  const canFix = themeContrastIssues(theme, contrast).some(issue => issue.fixable);
  const controlsLocked = appearanceLocked || disabled;
  const canReset = canResetToTemplateLook(theme) && currentTemplate(theme).customized;
  // These buttons disappear once they have done their job; keep keyboard focus on a stable element instead of dropping it.
  const keepFocus = (): void => { window.requestAnimationFrame(() => document.getElementById('studio-appearance-status')?.focus({ preventScroll: true })); };
  const fixReadability = (): void => {
    const { theme: next, fixed } = fixThemeContrast(theme, contrast);
    if (!fixed.length) return;
    applyTheme(next);
    keepFocus();
    onNotice?.(`Made ${fixed.join(', ').toLowerCase()} easier to read. Your content is unchanged. Undo is available.`);
  };
  const resetLook = (): void => {
    const next = resetToTemplateLook(theme);
    if (!next) return;
    applyTheme(next);
    keepFocus();
    onNotice?.("Restored this template's look. Your content and pictures are unchanged. Undo is available.");
  };
  return <Section title="Appearance" description="A starting point, a few choices, your own style." action={(canUndoTheme || canRedoTheme || canReset) && <div className="studio-history-actions">
    {canUndoTheme && <button type="button" disabled={controlsLocked} onClick={() => { undoTheme(); keepFocus(); }}>Undo change</button>}
    {canRedoTheme && redoTheme && <button type="button" disabled={controlsLocked} onClick={() => { redoTheme(); keepFocus(); }}>Redo</button>}
    {canReset && <button type="button" disabled={controlsLocked} onClick={resetLook}>{"Reset to this template's look"}</button>}
  </div>}>
    <div className="studio-appearance-panel"><nav className="studio-appearance-entries" aria-label="Appearance sections">{ENTRIES.map(item => <button key={item.id} type="button" aria-pressed={entry === item.id} disabled={controlsLocked && item.id !== 'templates'} onClick={() => onEntryChange(item.id)}>{item.label}</button>)}</nav>
      {appearanceLocked && <p className="studio-trial-lock" role="status">A template is being tried in the preview. Apply it or cancel before changing other appearance settings.</p>}
      {entry === 'templates' && <TemplateRestylePanel profile={profile} tryingTemplateId={tryingTemplateId} onTryTemplate={onTryTemplate} disabled={disabled} />}
      {entry !== 'templates' && <fieldset className="studio-appearance-fields" disabled={controlsLocked}>
        {entry === 'quick-style' && <QuickStylePanel theme={theme} content={{ blocks: profile.blocks, avatarUrl: profile.avatarUrl }} onChangeTemplate={() => onEntryChange('templates')} onChange={patch => applyTheme({ ...theme, ...patch })} />}
        {entry === 'more-options' && <MoreAppearanceOptions profile={profile} applyTheme={applyTheme} beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit} editRequest={editRequest} />}
      </fieldset>}
      <div id="studio-appearance-status" tabIndex={-1} className={`studio-contrast-status${warnings.length ? ' has-warning' : ''}`} role="status"><strong>Readability</strong>{warnings.length ? warnings.map(warning => <p key={warning}>{warning}</p>) : <p>Text contrast looks good for the current colors.</p>}
        {canFix && <button type="button" className="studio-fix-contrast" disabled={controlsLocked} onClick={fixReadability}>Fix automatically</button>}
        {['image', 'blur', 'gradient'].includes(theme.bgStyle || '') && <p>Check text against every part of your background. An image overlay can improve readability.</p>}
      </div>
    </div>
  </Section>;
}
