import { useId, useState, type ReactElement } from 'react';
import type { CreatorProfile } from '@/lib/types';
import { StudioDialog } from './StudioDialog';
import { previewBuilderLayout, previewFlowLayout } from '@/lib/studio/enableBuilderLayout';

interface Props {
  profile: CreatorProfile;
  /** Server capability. Nothing is offered while it is off, so a conversion can never be one that cannot be saved. */
  builderLayout: boolean;
  /** Applies one history step. Returns false when the Studio refused it (pending details, trial, read-only). */
  onChange: (next: CreatorProfile, label: string) => boolean;
  onNotice?: (message: string) => void;
}

const plural = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`;

/** Explicit, previewed, undoable switch between the responsive flow layout and freeform placement. Never runs on its own. */
export function FreeformLayoutControls({ profile, builderLayout, onChange, onNotice }: Props): ReactElement | null {
  const [open, setOpen] = useState(false);
  const [refusal, setRefusal] = useState('');
  const headingId = useId();
  const layout = profile.pageLayout;
  const toFreeform = builderLayout && layout?.version === 1 && layout.enabled;
  const toFlow = builderLayout && layout?.version === 2;
  if (!toFreeform && !toFlow) return null;
  const forward = toFreeform ? previewBuilderLayout(profile) : null;
  const back = toFlow ? previewFlowLayout(profile) : null;
  const result = forward ?? back;
  const apply = (): void => {
    if (!result?.ok) return;
    if (!onChange(result.profile, toFreeform ? 'Freeform placement' : 'Flow-only layout')) {
      const message = 'Finish or discard pending details first, then try again.';
      setRefusal(message); onNotice?.(message); return;
    }
    setOpen(false);
    onNotice?.(toFreeform
      ? 'Freeform placement is on. Your page looks the same until you place something. Undo is available.'
      : 'Back to a flow-only layout. Your content is unchanged. Undo restores your placements and styling.');
  };
  return <div className="studio-freeform-layout" role="group" aria-labelledby={headingId}>
    <strong id={headingId}>{toFreeform ? 'Freeform placement' : 'Freeform placement is on'}</strong>
    <p className="studio-hint">{toFreeform
      ? 'Position content anywhere in a section, with separate mobile placement. Nothing changes until you apply it.'
      : 'Placed content keeps its position. You can return to a flow-only layout at any time.'}</p>
    <button type="button" aria-haspopup="dialog" onClick={() => { setRefusal(''); setOpen(true); }}>{toFreeform ? 'Switch to freeform placement' : 'Return to flow-only layout'}</button>
    {open && result && (result.ok ? <StudioDialog title="What will change" className="studio-freeform-dialog" onClose={() => setOpen(false)}>
      {forward?.ok && <ul>
        {forward.reordered
          ? <li>{plural(forward.sections, 'section')} and {plural(forward.blocks, 'item')} keep their content. Items are regrouped to follow their sections, so some may move to a different place in the list. Order within each section is kept.</li>
          : <li>{plural(forward.sections, 'section')} and {plural(forward.blocks, 'item')} keep their content, order and look.</li>}
        <li>Everything stays in normal flow until you choose Position on canvas for an item.</li>
        {forward.reassigned > 0 && <li>{plural(forward.reassigned, 'item')} without a valid section will be placed in the first section.</li>}
      </ul>}
      {back?.ok && <ul>
        <li>All of your content, sections and order stay as they are.</li>
        {back.styled > 0 && <li>Appearance styling on {plural(back.styled, 'item')} will be removed, because a flow-only layout cannot keep it.</li>}
        <li>{back.placed === 0 ? 'No item has a saved position.' : `${plural(back.placed, 'saved position')}${back.mobile ? `, including ${plural(back.mobile, 'mobile placement')},` : ''} will be removed and those items return to normal flow.`}</li>
      </ul>}
      <p className="studio-hint">This is one step. Undo restores exactly what you have now.</p>
      {refusal && <p role="alert" className="studio-error">{refusal}</p>}
      <div className="studio-inline-options">
        <button type="button" onClick={apply}>{toFreeform ? 'Apply freeform placement' : 'Apply flow-only layout'}</button>
        <button type="button" data-dialog-initial onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </StudioDialog> : <StudioDialog title={toFreeform ? 'Freeform placement is not available' : 'Flow-only layout is not available'} className="studio-freeform-dialog" onClose={() => setOpen(false)}>
      <p role="status">{result.reason}</p>
      <button type="button" data-dialog-initial onClick={() => setOpen(false)}>Close</button>
    </StudioDialog>)}
  </div>;
}
