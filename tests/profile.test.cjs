const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const fixture = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
const block = (id, type, metadata = {}) => ({ id, type, title: `Title ${id}`, isActive: true, sortOrder: Number(id) || 0, metadata });
const render = (component, props) => renderToStaticMarkup(React.createElement(component, props));
const icons = new Proxy({}, { get: (_, name) => (props) => React.createElement('svg', { 'data-icon': name, 'aria-label': props['aria-label'] }) });
const mocks = { './profile.css': {}, '@phosphor-icons/react': icons };

test('all layouts preserve every supported block and repeated contact/location blocks', () => {
  const profile = { ...fixture, blocks: [
    { ...block('1', 'link'), destinationUrl: 'https://example.com/shop' },
    block('2', 'bento_card'), block('3', 'lead_capture'), block('4', 'header_text'),
    block('5', 'audio_track', { audioUrl: 'https://example.com/song.mp3' }),
    block('6', 'media_embed', { embedType: 'youtube', embedId: 'dQw4w9WgXcQ' }),
    block('7', 'social_strip'), block('8', 'store_hours', { operatingHours: [{ days: 'Daily', open: '09:00', close: '17:00' }] }),
    block('9', 'tour_date', { date: '2026-11-01', venue: 'Venue', ticketStatus: 'on_sale' }),
    block('10', 'whatsapp_chat', { phone: '+1 234 567 890' }), block('11', 'whatsapp_chat', { phone: '+1 234 567 891' }),
    block('12', 'map_location', { address: 'First location' }), block('13', 'map_location', { address: 'Second location' }),
  ] };
  for (const name of ['Bento', 'Editorial', 'Sonic', 'Local']) {
    const component = loadTs(`src/components/archetypes/${name}Archetype.tsx`, mocks)[`${name}Archetype`];
    const html = render(component, { profile });
    for (const item of profile.blocks.filter((item) => item.type !== 'social_strip')) assert.ok(html.includes(item.title), `${name}: ${item.type}`);
    assert.match(html, /type="email"/);
    assert.match(html, /<audio[^>]*controls/);
    assert.match(html, /song\.mp3/);
    assert.match(html, /youtube-nocookie\.com\/embed/);
    assert.match(html, /wa\.me\/1234567890/);
    assert.match(html, /wa\.me\/1234567891/);
    assert.match(html, /query=First\+location/);
    assert.match(html, /query=Second\+location/);
    assert.match(html, /example\.com\/shop\?utm_source=flought/);
  }
});

test('theme controls affect every layout and hidden title/bio remain hidden', () => {
  const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', mocks);
  const themeConfig = { bgStyle: 'image', bgColor: '#ffffff', bgImageUrl: 'https://example.com/photo.jpg', bgPosition: 'top',
    titleColor: '#18181b', bioColor: '#3f3f46', headerLayout: 'banner', avatarSize: 'large', avatarShape: 'square',
    profileLayout: 'left-aligned', density: 'compact', contentWidth: 'wide', textSize: 'large', showTitle: false, showBio: false,
    buttonShape: 'pill', buttonStyle: 'fill', buttonColor: '#abcdef', buttonTextColor: '#123456', buttonBorderColor: '#654321',
    socialPosition: 'below', socialIconStyle: 'pill', socialIconColor: '#112233', visualEffect: 'glow', animateEntrance: true };
  for (const layout of ['bento', 'editorial', 'sonic', 'local']) {
    const html = render(ProfilePage, { profile: { ...fixture, themeConfig }, layout });
    for (const value of ['profile-header-banner', 'profile-avatar-large', 'profile-avatar-square', 'profile-alignment-left-aligned',
      'profile-density-compact', 'profile-width-wide', 'profile-text-large', 'profile-effect-glow', 'profile-entrance', 'profile-bottom-socials',
      'profile-socials-pill', 'background-position:top', 'border-radius:999px', 'background-color:#abcdef', 'color:#123456', 'border-color:#654321']) assert.ok(html.includes(value), `${layout}: ${value}`);
    assert.doesNotMatch(html, /<h1/);
    assert.doesNotMatch(html, /profile-bio/);
    assert.doesNotMatch(html, /Verified creator/);
  }
});

test('button defaults keep light surfaces and transparent outlines readable', () => {
  const { getButtonInlineStyle } = loadTs('src/lib/themePresets.ts');
  assert.equal(getButtonInlineStyle({ buttonStyle: 'soft-shadow' }).color, '#18181b');
  assert.equal(getButtonInlineStyle({ buttonStyle: 'fill', buttonColor: '#ffffff' }).color, '#18181b');
  assert.equal(getButtonInlineStyle({ buttonStyle: 'outline', bgStyle: 'solid', bgColor: '#ffffff' }).color, '#18181b');
  assert.equal(getButtonInlineStyle({ buttonStyle: 'fill', buttonColor: '#000000' }).color, '#ffffff');
});

test('business timezone and overnight hours use the opening day across week boundaries', () => {
  const { isOpenDuring, businessTime, validTimeZone } = loadTs('src/lib/hours.ts');
  const rows = [{ days: 'Friday', open: '22:00', close: '02:00' }];
  assert.equal(isOpenDuring(rows, new Date('2026-10-16T05:00:00Z'), 'America/New_York'), false);
  assert.equal(isOpenDuring(rows, new Date('2026-10-17T05:00:00Z'), 'America/New_York'), true);
  assert.equal(isOpenDuring(rows, new Date('2026-10-17T06:00:00Z'), 'America/New_York'), false);
  assert.equal(isOpenDuring([{ days: 'Saturday', open: '22:00', close: '02:00' }], new Date('2026-10-18T01:00:00Z')), true);
  assert.equal(isOpenDuring([{ days: 'Fri–Mon', open: '09:00', close: '17:00' }], new Date('2026-10-18T12:00:00Z')), true);
  assert.equal(isOpenDuring([{ days: 'Daily', open: '25:00', close: '17:00' }], new Date()), false);
  assert.equal(businessTime(new Date('2026-10-19T04:30:00Z'), 'Asia/Kolkata').label, '10:00');
  assert.equal(validTimeZone('invalid'), 'UTC');
});

function hookHarness(file, suppliedMocks = {}) {
  const values = [];
  let index = 0;
  const hooks = { ...React, useId: () => 'lead-email', useState: (initial) => {
    const key = index++;
    if (!(key in values)) values[key] = initial;
    return [values[key], (next) => { values[key] = typeof next === 'function' ? next(values[key]) : next; }];
  } };
  const component = loadTs(file, { react: hooks, ...mocks, ...suppliedMocks });
  return (name, props) => { index = 0; return component[name](props); };
}

function find(element, type) {
  if (!element || typeof element !== 'object') return undefined;
  if (element.type === type) return element;
  return React.Children.toArray(element.props?.children).map((child) => find(child, type)).find(Boolean);
}

test('failed lead submission retains the email and retry succeeds only after persistence', async () => {
  let attempts = 0;
  const view = hookHarness('src/components/profile/LeadCapture.tsx', { '@/lib/leads': { captureLead: async () => ++attempts === 1 ? { success: false, error: 'Server unavailable' } : { success: true } } });
  const props = { profile: fixture, block: block('lead', 'lead_capture') };
  find(view('LeadCapture', props), 'input').props.onChange({ target: { value: 'visitor@example.com' } });
  await find(view('LeadCapture', props), 'form').props.onSubmit({ preventDefault() {} });
  let html = renderToStaticMarkup(view('LeadCapture', props));
  assert.match(html, /Server unavailable/);
  assert.match(html, /value="visitor@example.com"/);
  assert.doesNotMatch(html, /You are subscribed/);
  await find(view('LeadCapture', props), 'form').props.onSubmit({ preventDefault() {} });
  html = renderToStaticMarkup(view('LeadCapture', props));
  assert.match(html, /You are subscribed/);
  assert.equal(attempts, 2);
});

test('preview prevents links, collection, sharing and third-party embeds', async () => {
  let calls = 0;
  const { ProfileLink } = loadTs('src/components/profile/ProfileLink.tsx', { '@/lib/deepLinks': { getSmartLinkHref: () => 'https://example.com', handleSmartLinkClick: () => calls++ } });
  const link = ProfileLink({ profile: fixture, preview: true, destination: 'https://example.com', linkId: 'test' });
  assert.equal(link.props.href, '#');
  assert.equal(ProfileLink({ profile: fixture, destination: 'https://example.com', linkId: 'test' }).props.target, '_self');
  assert.equal(ProfileLink({ profile: fixture, destination: 'https://example.com', linkId: 'test', target: '_blank' }).props.target, '_blank');
  for (const handler of [link.props.onClick, link.props.onAuxClick]) handler({ preventDefault: () => calls++ });
  assert.equal(calls, 2);
  const view = hookHarness('src/components/profile/LeadCapture.tsx', { '@/lib/leads': { captureLead: async () => { calls++; return { success: true }; } } });
  await find(view('LeadCapture', { profile: fixture, block: block('lead', 'lead_capture'), preview: true }), 'form').props.onSubmit({ preventDefault() {} });
  assert.equal(calls, 2);
  const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', mocks);
  const html = render(ProfilePage, { profile: { ...fixture, blocks: [block('embed', 'media_embed', { embedType: 'youtube', embedId: 'dQw4w9WgXcQ' })] }, layout: 'sonic', preview: true });
  assert.match(html, /aria-label="Copy profile link" disabled|disabled="" aria-label="Copy profile link"/);
  assert.doesNotMatch(html, /<iframe/);
});

test('preset changes remove incompatible brand-photo fields and image URLs accept ordinary punctuation', () => {
  const { applyThemePreset } = loadTs('src/lib/themePresets.ts');
  const next = applyThemePreset({ bgFromBrand: 'photo', bgImageUrl: 'https://example.com/old.jpg', bgBlur: 30, bgOverlayOpacity: .8, bgGradient: 'old', bgColor: '#123456' }, { id: 'new', config: { bgStyle: 'solid', bgColor: '#09090b' } });
  for (const key of ['bgFromBrand', 'bgImageUrl', 'bgBlur', 'bgOverlayOpacity', 'bgGradient']) assert.equal(next[key], undefined);
  const { SafeImage } = loadTs('src/components/SafeImage.tsx');
  assert.match(render(SafeImage, { src: "https://example.com/creator's(photo).jpg", alt: 'Creator' }), /<img/);
  assert.match(render(SafeImage, { src: '/api/assets/7ceab879-0f44-4997-b569-1ca3fa3fc9fa', alt: 'Creator' }), /<img/);
  assert.doesNotMatch(render(SafeImage, { src: 'javascript:alert(1)', alt: 'Creator' }), /<img/);
});

test('clipboard rejection provides a selectable URL without claiming copy success', async () => {
  const view = hookHarness('src/components/profile/SocialLinks.tsx', { __globals: {
    window: { location: { origin: 'https://flought.example' } }, navigator: { clipboard: { writeText: async () => { throw new Error('Denied'); } } },
  } });
  await find(view('SocialLinks', { profile: fixture }), 'button').props.onClick();
  const html = renderToStaticMarkup(view('SocialLinks', { profile: fixture }));
  assert.match(html, /Copy this profile link/);
  assert.match(html, /value="https:\/\/flought\.example\/alexrivera"/);
  assert.doesNotMatch(html, /Profile link copied/);
});

test('public client renders the authoritative profile without reading browser draft storage', () => {
  const props = { username: fixture.username, flagship: { ...fixture, displayName: 'Shared publication' }, preview: true };
  const { ProfileClientView } = loadTs('src/app/[username]/ProfileClientView.tsx', { ...mocks,
    'next/link': (link) => React.createElement('a', link), '@/components/ArchetypeView': { ArchetypeView: ({ profile }) => React.createElement('div', null, profile.displayName) },
    '@/components/PixelTracker': { PixelTracker: () => { throw new Error('Preview must not track'); } },
    __globals: { localStorage: { getItem() { throw new Error('Public profile must not read a local draft'); } } },
  });
  assert.match(render(ProfileClientView, props), /Shared publication/);
});

test('schedule timers target the next active transition and skip inactive/invalid dates', () => {
  const { getNextScheduleTransition } = loadTs('src/lib/schedule.ts');
  const now = Date.parse('2026-10-19T00:00:00Z');
  const future = '2026-10-20T10:00:00Z';
  assert.equal(getNextScheduleTransition([{ ...block('1', 'link'), scheduleStart: future },
    { ...block('2', 'link'), isActive: false, scheduleStart: '2026-10-19T01:00:00Z' },
    { ...block('3', 'link'), scheduleStart: 'invalid' }], now), Date.parse(future));
  assert.equal(getNextScheduleTransition([], now), undefined);
});

test('Test interactions enables outbound links, media, newsletter and share without persisting data', () => {
  let options;
  const { ProfileLink } = loadTs('src/components/profile/ProfileLink.tsx', { '@/lib/deepLinks': {
    getSmartLinkHref: () => 'https://example.com', handleSmartLinkClick: (_event, _destination, _id, value) => { options = value; },
  } });
  const link = ProfileLink({ profile: fixture, preview: true, interactivePreview: true, destination: 'https://example.com', linkId: 'test' });
  assert.equal(link.props.href, 'https://example.com');
  link.props.onClick({ preventDefault() { throw new Error('Test interactions must navigate'); } });
  assert.equal(options.track, false);
  const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', mocks);
  const html = render(ProfilePage, { profile: { ...fixture, blocks: [block('lead', 'lead_capture'),
    block('audio', 'audio_track', { audioUrl: 'https://example.com/song.mp3' }), block('embed', 'media_embed', { embedType: 'youtube', embedId: 'dQw4w9WgXcQ' })] },
    layout: 'sonic', preview: true, interactivePreview: true });
  assert.match(html, /<audio/);
  assert.match(html, /<iframe/);
  assert.doesNotMatch(html, /type="submit" disabled/);
  assert.doesNotMatch(html, /disabled="" aria-label="Copy profile link"/);
});

test('interactive share copy in preview shows preview-only feedback without clipboard writes', async () => {
  let copied = 0;
  const view = hookHarness('src/components/profile/SocialLinks.tsx', { __globals: { window: { location: { origin: 'https://flought.test' } },
    navigator: { clipboard: { writeText: async () => { copied++; } } } } });
  const props = { profile: { ...fixture, username: 'demo-user' }, preview: true, interactivePreview: true };
  const tree = view('SocialLinks', props);
  const button = find(tree, 'button');
  await button.props.onClick();
  assert.equal(copied, 0);
  assert.match(renderToStaticMarkup(view('SocialLinks', props)), /Preview only — not saved/);
});
