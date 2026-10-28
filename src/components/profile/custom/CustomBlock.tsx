import type { CSSProperties, ReactElement } from 'react';
import type { LayoutSection, ProfileBlock } from '@/lib/types';
import { BlockContent } from '../ProfileBlocks';
import { PreviewEditRegion } from '../PreviewEditRegion';
import type { ProfileProps } from '../types';
import { effectiveSpan, isCustomCard } from './layout';
import { sectionProfile } from './theme';

interface Props extends ProfileProps {
  block: ProfileBlock;
  section: LayoutSection;
  solitary?: boolean;
}

export function CustomBlock({ block, section, solitary, editing, ...props }: Props): ReactElement {
  const fullRow = !isCustomCard(block) || solitary;
  const style = { '--custom-span': effectiveSpan(block, section.mobileColumns), '--custom-wide-span': effectiveSpan(block, section.columns) } as CSSProperties;
  return <div className="custom-block" data-block-id={block.id} data-block-type={block.type} data-full-row={fullRow || undefined} style={style}>
    <PreviewEditRegion editing={editing} target={{ kind: 'block', blockId: block.id }} label={`Edit ${block.title || 'content block'}`}>
      <BlockContent {...props} profile={sectionProfile(props.profile, section)} block={block} />
    </PreviewEditRegion>
  </div>;
}
