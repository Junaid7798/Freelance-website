import type { ReactElement } from 'react';
import type { CreatorProfile, ThemeConfig } from '@/lib/types';
import type { AppearanceSnapshot } from '@/lib/studio/themeHistory';
import type { AppearanceEntry } from '@/lib/studio/studioTypes';
import type { PreviewEditRequest } from '@/lib/studio/previewEditing';
import type { TemplateId } from '@/lib/templates/catalog';
import { fixThemeContrast, themeContrastIssues, themeContrastWarnings, type ContrastKey } from '@/lib/studio/contrast';
import { appearanceScope } from '@/lib/studio/appearanceScope';
import { hasProductBlocks } from '@/lib/studio/layoutOptions';
import { canResetToTemplateLook, resetToTemplateLook } from '@/lib/studio/themeReset';
import { currentTemplate } from '@/lib/studio/quickStyle';
import { canConvertProfile } from '@/lib/templates/conversion';
import { Section } from './Fields';
import { TemplateRestylePanel } from './TemplateRestylePanel';
import { StyleTemplateCard } from './StyleTemplateCard';
import { QuickStyle } from './QuickStyle';
import { InspectorPanel } from './inspector/InspectorPanel';
import { ReadabilityAction, type ReadabilityTarget } from './inspector/ReadabilityAction';
import { CustomLayoutControls } from './CustomLayoutControls';
import { ShopDisplayControls } from './ShopDisplayControls';
import './appearance.css';
import './section-editor.css';

/** Readability lines that name a colour with no tile of its own, or one the person may prefer to pick by hand, say where to change it. */
const READABILITY_TARGETS: Partial<Record<ContrastKey, ReadabilityTarget>> = {
  socialIconColor: { label: 'Change icon colour', section: 'buttons', options: { control: 'buttons-icon-color' } },
  buttonTextColor: { label: 'Open button colour', section: 'colour', options: { role: 'buttonColor' } },
};

function issueLine(key: ContrastKey, message: string, disabled: boolean): ReactElement {
  const target = READABILITY_TARGETS[key];
  return <p key={key}>{message}{target && <> <ReadabilityAction target={target} disabled={disabled} /></>}</p>;
}

interface AppearancePanelProps {
  onLayoutChange?: (next: CreatorProfile, label?: string) => boolean | void; commerceEnabled?: boolean; builderLayout?: boolean; undoLabel?: string; redoLabel?: string;
  profile: CreatorProfile; applyTheme: (next: ThemeConfig) => void; applyAppearance: (next: AppearanceSnapshot) => void;
  canUndoTheme: boolean; undoTheme: () => void; canRedoTheme?: boolean; redoTheme?: () => void; onNotice?: (message: string) => void; entry: AppearanceEntry; onEntryChange: (entry: AppearanceEntry) => void;
  tryingTemplateId: TemplateId | null; onTryTemplate: (id: TemplateId, trigger?: HTMLButtonElement) => void;
  onConvertTemplate?: (id: TemplateId, trigger?: HTMLButtonElement) => void;
  tryingVisualDesignRevision?: import('@/lib/visualDesigns/registry').VisualDesignRevision | null;
  tryingVisualDesignLayout?: import('@/lib/themeTypes').ContentLayout | null;
  onTryVisualDesign?: (revision: import('@/lib/visualDesigns/registry').VisualDesignRevision, layout: import('@/lib/themeTypes').ContentLayout, trigger?: HTMLButtonElement) => void;
  appearanceLocked: boolean; disabled?: boolean; editRequest?: PreviewEditRequest | null;
  beginAppearanceEdit: () => void; endAppearanceEdit: () => void;
}

export function AppearancePanel({ profile, applyTheme, canUndoTheme, undoTheme, canRedoTheme = false, redoTheme, onNotice, entry, onEntryChange, tryingTemplateId, onTryTemplate, onConvertTemplate, tryingVisualDesignRevision = null, tryingVisualDesignLayout = null, onTryVisualDesign, appearanceLocked, disabled = false, editRequest, beginAppearanceEdit, endAppearanceEdit, onLayoutChange, commerceEnabled = false, builderLayout = false, undoLabel = 'Undo change', redoLabel = 'Redo' }: AppearancePanelProps): ReactElement {
  const theme = profile.themeConfig;
  const scope = appearanceScope(theme, { blocks: profile.blocks, avatarUrl: profile.avatarUrl, pageLayout: profile.pageLayout });
  const contrast = { linkButtons: scope.buttons };
  const warnings = themeContrastWarnings(theme, contrast);
  const issues = themeContrastIssues(theme, contrast);
  const canFix = issues.some(issue => issue.fixable);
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
  // The card lives in the Colour section, straight under the role row, so a warning sits next to the colours it is about.
  const readability = <div id="studio-appearance-status" tabIndex={-1} className={`studio-contrast-status${warnings.length ? ' has-warning' : ''}`} role="status"><strong>Readability</strong>{issues.map(issue => issueLine(issue.key, issue.message, controlsLocked))}
    {!issues.length && (warnings.length ? warnings.map(warning => <p key={warning}>{warning}</p>) : <p>Text contrast looks good.</p>)}
    {canFix && <button type="button" className="studio-fix-contrast" disabled={controlsLocked} onClick={fixReadability}>Fix for me</button>}
    {['image', 'blur', 'gradient', 'mesh'].includes(theme.bgStyle || '') && <p>Check text against every part of your background. An image overlay can improve readability.</p>}
  </div>;
  const resetLook = (): void => {
    const next = resetToTemplateLook(theme);
    if (!next) return;
    applyTheme(next);
    keepFocus();
    onNotice?.("Restored this template's look. Your content and pictures are unchanged. Undo is available.");
  };
  return <Section title="Design" description="Pick a starting point, then change anything: colour, type, background, layout, links and icons." action={(canUndoTheme || canRedoTheme) && <div className="studio-history-actions">
    {canUndoTheme && <button type="button" disabled={controlsLocked} onClick={() => { undoTheme(); keepFocus(); }}>{undoLabel}</button>}
    {canRedoTheme && redoTheme && <button type="button" disabled={controlsLocked} onClick={() => { redoTheme(); keepFocus(); }}>{redoLabel}</button>}
  </div>}>
    <div className="studio-appearance-panel">
      {appearanceLocked && <p className="studio-trial-lock" role="status">A template is being tried in the preview. Apply it or cancel before changing other appearance settings.</p>}
      {entry === 'templates' && <>
        {!appearanceLocked && <p className="studio-style-back"><button type="button" onClick={() => onEntryChange('styles')}>Back to styles</button></p>}
        <TemplateRestylePanel profile={profile} tryingTemplateId={tryingTemplateId} onTryTemplate={onTryTemplate} tryingVisualDesignRevision={tryingVisualDesignRevision} tryingVisualDesignLayout={tryingVisualDesignLayout} onTryVisualDesign={onTryVisualDesign} disabled={disabled} commerceEnabled={commerceEnabled}
          onConvert={onConvertTemplate && canConvertProfile(profile, { layoutWrites: commerceEnabled, builderLayout }) ? onConvertTemplate : undefined} />
      </>}
      {entry !== 'templates' && <fieldset className="studio-appearance-fields" disabled={controlsLocked}>
        <InspectorPanel profile={profile} applyTheme={applyTheme} beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit} editRequest={editRequest} onNotice={onNotice}
          readabilitySlot={readability} onUndo={canUndoTheme ? undoTheme : undefined}
          styleSlot={<>
            <StyleTemplateCard theme={theme} onChangeTemplate={() => onEntryChange('templates')} onResetLook={canReset ? resetLook : undefined} />
            <QuickStyle theme={theme} applyTheme={applyTheme} disabled={controlsLocked} />
          </>}
          layoutControls={commerceEnabled ? <>
            {onLayoutChange ? <CustomLayoutControls profile={profile} onChange={onLayoutChange} builderLayout={builderLayout} onNotice={onNotice} /> : null}
            {hasProductBlocks(profile.blocks) && <ShopDisplayControls theme={theme} applyTheme={applyTheme} />}
          </> : undefined} />
      </fieldset>}
    </div>
  </Section>;
}
