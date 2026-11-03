import { ReactElement, useEffect, useRef, useState } from 'react';
import { ArrowSquareOut } from '@phosphor-icons/react/dist/csr/ArrowSquareOut';
import { DownloadSimple } from '@phosphor-icons/react/dist/csr/DownloadSimple';
import { CreatorProfile, PixelConfig, SeoConfig } from '@/lib/types';
import { exportLeadsToCsv } from '@/lib/leads';
import { normalizeHandle } from '@/lib/handles';
import { isTimezone } from '@/lib/studio/scheduling';
import { displayTimezone, timezoneOptions } from '@/lib/studio/timezones';
import { hasProductBlocks } from '@/lib/studio/layoutOptions';
import { Field, Section, Select, TextArea, Toggle } from './Fields';
import { HandleAvailability, HandleField } from './HandleField';
import { ImageUpload } from './ImageUpload';
import { GiftCodeField } from './GiftCodeField';
import { PlanCheckout } from './PlanCheckout';
import { useGuestMode } from './guestMode';
import { ProductDisclosureSettings } from './product/ProductDisclosureSettings';
import Link from 'next/link';
import { revealUnderStickyBars } from './editorReveal';

export function SettingsPanel({ profile, onChange, savedUsername, published = false, disabled, onSaveHandle, onHandleAvailabilityChange, requestedCheckout = null, commerceEnabled = false, focusPlan = false, onPlanFocused }: {
  profile: CreatorProfile; onChange: (profile: CreatorProfile) => void; savedUsername: string; published?: boolean; disabled: boolean;
  onSaveHandle: () => Promise<boolean>; onHandleAvailabilityChange?: (state: { availability: HandleAvailability; validationError: string | null }) => void;
  requestedCheckout?: string | null;
  commerceEnabled?: boolean;
  /** Set when the toolbar's plan chip sent you here: scroll to the Plan card and move focus to it. */
  focusPlan?: boolean; onPlanFocused?: () => void;
}): ReactElement {
  const guest = useGuestMode();
  const [exportState, setExportState] = useState('');
  const [exporting, setExporting] = useState(false);
  const planAnchor = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!focusPlan) return;
    const heading = planAnchor.current?.nextElementSibling?.querySelector('h2');
    // A frame later: opening Settings queued its own scroll-to-top first, and the Plan card has to land after it.
    if (heading instanceof HTMLElement) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); window.requestAnimationFrame(() => revealUnderStickyBars(heading.closest('section'), { always: true })); }
    onPlanFocused?.();
  }, [focusPlan, onPlanFocused]);
  const timezone = profile.timezone ?? 'UTC';
  // A legacy alias such as Asia/Calcutta shows under its listed name; the saved value changes only when the person picks a zone.
  const shownTimezone = displayTimezone(timezone);
  const handle = normalizeHandle(profile.username);
  const seo = profile.seoConfig || {};
  const pixels = profile.pixelConfig || {};
  const updateSeo = (patch: Partial<SeoConfig>): void => onChange({ ...profile, seoConfig: { ...seo, ...patch } });
  const updatePixels = (patch: Partial<PixelConfig>): void => onChange({ ...profile, pixelConfig: { ...pixels, ...patch } });
  const exportLeads = async (): Promise<void> => {
    setExporting(true); setExportState('');
    try { const count = await exportLeadsToCsv(profile.username); setExportState(count ? `Downloaded ${count} subscriber${count === 1 ? '' : 's'}.` : 'No subscribers yet. Add a newsletter signup to your page.'); }
    catch (error) { setExportState(error instanceof Error ? error.message : 'Could not export subscribers. Try again.'); }
    finally { setExporting(false); }
  };
  return <>
    <Section title="Your account" description="Keep your saved pages with you across devices.">
      <Link className="studio-action-link" href="/account" target="_blank" rel="noopener">Manage your account<ArrowSquareOut size={16} aria-hidden="true" /></Link>
      <p className="studio-hint">Connect pages from this browser before switching devices. Unsaved changes remain in this browser until you save.</p>
    </Section>
    <span ref={planAnchor} id="studio-plan-anchor" />
    {!guest && <PlanCheckout profileId={profile.id} requested={requestedCheckout} disabled={disabled} planGrant={profile.planGrant} planStatus={profile.planStatus} />}
    {!guest && <GiftCodeField savedUsername={savedUsername} disabled={disabled} />}
    {commerceEnabled && (hasProductBlocks(profile.blocks) || Boolean(profile.commerce?.disclosureText)) && <ProductDisclosureSettings profile={profile} onChange={onChange} />}
    <Section title="Profile address" description="Choose the link you will share everywhere.">
      <HandleField username={profile.username} profileId={profile.id} savedUsername={savedUsername} disabled={disabled} published={published}
        onChange={username => onChange({ ...profile, username })} onSaveHandle={onSaveHandle} onAvailabilityChange={onHandleAvailabilityChange} />
      <p className="studio-hint">Changing your address moves your live page right away. Other draft edits stay private until you publish.</p>
      <Select label="Timezone" value={shownTimezone} options={timezoneOptions(shownTimezone)} onChange={value => onChange({ ...profile, timezone: value })} />
      <p className="studio-hint">Used for opening hours and scheduled content.</p>
      {!isTimezone(timezone) && <p className="studio-error" role="alert">This saved timezone is not recognised. Choose one from the list.</p>}
    </Section>
    <Section title="Search & sharing" description="Custom search text, a share image, and tracking IDs are part of Pro. Without Pro, your page still saves and publishes without those changes.">
      <Field label="Search title" value={seo.metaTitle || ''} maxLength={60} placeholder={`${profile.displayName || 'Your name'} — Flought`} onChange={metaTitle => updateSeo({ metaTitle })} />
      <TextArea label="Search description" value={seo.metaDescription || ''} maxLength={155} onChange={metaDescription => updateSeo({ metaDescription })} />
      <ImageUpload label="Share image" value={seo.ogImageUrl || ''} onChange={ogImageUrl => updateSeo({ ogImageUrl })} />
      <div className="studio-share-preview"><strong>{seo.metaTitle || profile.displayName || 'Your page title'}</strong><p>{seo.metaDescription || profile.bio || 'Your description will appear here.'}</p><small>/{handle || 'yourname'}</small></div>
      <Toggle label="Add campaign tags to outbound links" checked={seo.appendUtmParams !== false} onChange={appendUtmParams => updateSeo({ appendUtmParams })} />
      <p className="studio-hint">Adds utm_source=flought, utm_medium=bio and your handle as the campaign.</p>
    </Section>
    <Section title="Audience" description="Subscribers collected through your newsletter blocks. CSV export works on every plan.">
      <button type="button" disabled={exporting || !handle} onClick={() => void exportLeads()}><DownloadSimple size={17} />{exporting ? 'Exporting…' : 'Export subscribers as CSV'}</button>
      {exportState && <p role="status" className="studio-hint">{exportState}</p>}
    </Section>
    <Section title="Analytics connections" description="Optional measurement on your public page.">
      <details className="studio-disclosure"><summary>Manage tracking IDs</summary>
        <Field label="Meta Pixel ID" value={pixels.metaPixelId || ''} placeholder="1234567890" onChange={metaPixelId => updatePixels({ metaPixelId })} />
        <Field label="TikTok Pixel ID" value={pixels.tiktokPixelId || ''} placeholder="ABCDEFGHIJ1234567890" onChange={tiktokPixelId => updatePixels({ tiktokPixelId })} />
        <Field label="Google Analytics 4 measurement ID" value={pixels.ga4MeasurementId || ''} placeholder="G-XXXXXXXXXX" onChange={ga4MeasurementId => updatePixels({ ga4MeasurementId })} />
        <p className="studio-hint">Configured trackers load on your public page. Preview visits do not send audience events.</p>
      </details>
    </Section>
  </>;
}
