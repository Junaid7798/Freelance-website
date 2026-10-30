import type { ReactElement } from 'react';
import type { ConversionChoice, FidelityStatus } from '@/lib/templates/conversion';
import type { ConversionPreview } from './useStudioPreviewController';
import './template-conversion.css';

const STATUS_LABEL: Record<FidelityStatus, string> = { exact: 'Exact', approximated: 'Approximated', missing: 'Missing' };

interface ChoiceProps {
  conversion: ConversionPreview; compareCurrent: boolean; disabled: boolean;
  onChoice: (choice: ConversionChoice) => void; onCompare: (compare: boolean) => void;
}

/** The compact controls that sit with Apply and Cancel: which layout rule to use and a Converted / Current switch. */
export function ConversionChoiceControls({ conversion, compareCurrent, disabled, onChoice, onCompare }: ChoiceProps): ReactElement {
  const { use, keep } = conversion.results;
  return <section className="studio-conversion-controls" aria-label="Conversion options">
    <fieldset disabled={disabled}><legend>Choose a layout</legend>
      <label><input type="radio" name="studio-conversion-choice" checked={conversion.choice === 'use'} disabled={!use.ok} onChange={() => onChoice('use')} />Use template layout</label>
      <label><input type="radio" name="studio-conversion-choice" checked={conversion.choice === 'keep'} disabled={!keep.ok} onChange={() => onChoice('keep')} />Keep my layout</label>
    </fieldset>
    {!keep.ok && use.ok && <p className="studio-hint">{keep.reason}</p>}
    <div className="studio-conversion-toggle" role="group" aria-label="Preview version">
      <button type="button" aria-pressed={!compareCurrent} onClick={() => onCompare(false)}>Converted</button>
      <button type="button" aria-pressed={compareCurrent} onClick={() => onCompare(true)}>Current</button>
    </div>
  </section>;
}

/** What the conversion keeps, approximates or cannot do, listed beside the preview. Visual match is never promised. */
export function ConversionReport({ conversion }: { conversion: ConversionPreview }): ReactElement {
  const result = conversion.results[conversion.choice];
  if (!result.ok) return <section className="studio-conversion-report" aria-label="Conversion report"><h3>{`${conversion.name} cannot be applied`}</h3><p role="status">{result.reason}</p><p className="studio-hint">Your page stays as it is.</p></section>;
  const { fidelity } = result;
  const moved = result.choice === 'use' ? ` ${result.reassigned} block${result.reassigned === 1 ? '' : 's'} move into ${result.sections} editable section${result.sections === 1 ? '' : 's'}.` : '';
  return <section className="studio-conversion-report" aria-label="Conversion report">
    <h3>{`How close is ${conversion.name}?`}</h3>
    <p className="studio-hint">{fidelity.exact} exact, {fidelity.approximated} approximated, {fidelity.missing} missing. Your content, order, pictures and product details stay the same.{moved} Nothing changes until you apply, and Undo returns the page exactly as it was.</p>
    <ul>{fidelity.items.map(item => <li key={item.feature} data-status={item.status}>
      <span className="studio-conversion-status">{STATUS_LABEL[item.status]}</span>
      <strong>{item.feature}</strong>
      <span>{item.note}</span>
    </li>)}</ul>
    <p className="studio-hint">Check the preview at phone and wide sizes. The report describes settings, not how the page looks.</p>
  </section>;
}
