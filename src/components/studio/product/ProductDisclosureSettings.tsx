import type { ReactElement } from 'react';
import type { CreatorProfile } from '@/lib/types';
import { pageDisclosure } from '@/lib/commerce/disclosure';
import { Section, TextArea } from '../Fields';

interface Props {
  profile: CreatorProfile;
  onChange: (profile: CreatorProfile) => void;
}

export function ProductDisclosureSettings({ profile, onChange }: Props): ReactElement {
  const update = (disclosureText: string): void => {
    const next = { ...profile };
    if (disclosureText.trim()) next.commerce = { disclosureText };
    else delete next.commerce;
    onChange(next);
  };
  return <Section title="Product disclosure" description="A visible notice appears automatically for affiliate and sponsored products on every plan.">
    <TextArea label="Disclosure text" value={profile.commerce?.disclosureText || ''} maxLength={280} onChange={update} />
    <p className="studio-hint">Leave this blank to use wording that matches your affiliate and sponsored products. Individual product labels remain visible.</p>
    <p className="studio-hint" role="status">{pageDisclosure(profile) || 'The notice appears when your page has a visible affiliate or sponsored product.'}</p>
  </Section>;
}
