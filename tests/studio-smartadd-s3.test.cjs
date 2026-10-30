const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');

const globals = { __globals: { crypto, structuredClone } };
const smart = loadTs('src/lib/studio/smartAdd.ts', globals);
const { validateProfile } = loadTs('src/lib/validation/profile.ts', globals);
const { createBlankProfile, orderBlocks } = loadTs('src/lib/studio/model.ts', globals);

// Results come from another vm realm, so compare plain JSON copies.
const plain = value => JSON.parse(JSON.stringify(value));
const classify = (text, socials = []) => plain(smart.classifyInput(text, socials));
const draftOf = (text, socials) => {
  const result = classify(text, socials);
  assert.ok(result.draft, `${text} should produce a draft, got ${JSON.stringify(result)}`);
  return result.draft;
};

function validated(blocks) {
  const own = { ...createBlankProfile('smart'), id: 'smart-1', username: 'smart', displayName: 'Smart', blocks: orderBlocks(blocks) };
  return plain(validateProfile(own).blocks);
}

test('empty input is empty and whitespace is trimmed', () => {
  assert.deepEqual(classify(''), { status: 'empty' });
  assert.deepEqual(classify('   \n '), { status: 'empty' });
  assert.equal(draftOf('  https://example.com/a  ').url, 'https://example.com/a');
});

test('media URLs become embeds with the right kind', () => {
  const table = [
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'YouTube video', 'youtube', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ', 'YouTube video', 'youtube', 'dQw4w9WgXcQ'],
    ['youtube.com/shorts/abcdefghijk', 'YouTube video', 'youtube', 'abcdefghijk'],
    ['https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC', 'Spotify embed', 'spotify', 'track/4uLU6hMCjMI75M1A2tKUQC'],
    ['https://music.apple.com/us/album/some-album/12345', 'Apple Music embed', 'apple_music', 'us/album/some-album/12345'],
    ['https://soundcloud.com/artist/track-name', 'SoundCloud embed', 'soundcloud', 'https://soundcloud.com/artist/track-name'],
  ];
  for (const [input, kind, embedType, embedId] of table) {
    const result = classify(input);
    assert.equal(result.status, 'block', input);
    assert.equal(result.draft.type, 'media_embed', input);
    assert.equal(result.draft.kind, kind, input);
    const block = plain(smart.buildSmartBlock(result.draft, 0));
    assert.equal(block.type, 'media_embed');
    assert.equal(block.metadata.embedType, embedType, input);
    assert.equal(block.metadata.embedId, embedId, input);
    assert.ok(block.destinationUrl.startsWith('http'));
  }
});

test('YouTube and Spotify profile URLs are social choices, not embeds', () => {
  assert.equal(classify('https://www.youtube.com/@creator').status, 'social');
  assert.equal(classify('https://open.spotify.com/user/someone').platform, 'spotify');
});

test('wa.me and api.whatsapp.com become WhatsApp chats with the phone and message', () => {
  const chat = draftOf('https://wa.me/923001234567?text=Hello%20there');
  assert.equal(chat.type, 'whatsapp_chat');
  assert.equal(chat.kind, 'WhatsApp chat');
  const block = plain(smart.buildSmartBlock(chat, 0));
  assert.equal(block.metadata.phone, '+923001234567');
  assert.equal(block.metadata.prefilledMessage, 'Hello there');
  assert.equal(block.destinationUrl, undefined);
  const api = plain(smart.buildSmartBlock(draftOf('https://api.whatsapp.com/send?phone=14155550123&text=Hi'), 0));
  assert.equal(api.type, 'whatsapp_chat');
  assert.equal(api.metadata.phone, '+14155550123');
  assert.equal(plain(smart.buildSmartBlock(draftOf('wa.me/+44 7700900123'.replace(' ', '')), 0)).metadata.phone, '+447700900123');
  assert.equal(plain(smart.buildSmartBlock(draftOf('https://wa.me/14155550123'), 0)).metadata.prefilledMessage, undefined);
  // No usable phone number: it is not a chat, and WhatsApp is a social platform instead.
  assert.equal(classify('https://wa.me/message/ABCDEF').status, 'social');
  assert.equal(classify('https://wa.me/12').status, 'social');
  assert.equal(classify('https://wa.me/1234567890123456').status, 'social', 'more than 15 digits is not a phone number');
});

test('maps links become locations and read q, query or daddr as the address', () => {
  const table = [
    ['https://www.google.com/maps?q=10+Downing+Street,+London', '10 Downing Street, London'],
    ['https://www.google.com/maps/search/?api=1&query=Eiffel%20Tower', 'Eiffel Tower'],
    ['https://maps.google.com/?daddr=1600+Pennsylvania+Ave', '1600 Pennsylvania Ave'],
    ['https://maps.google.co.uk/maps?q=Cafe+Nero', 'Cafe Nero'],
    ['https://maps.apple.com/?q=Apple+Park', 'Apple Park'],
    ['https://www.google.com/maps/place/Union+Square,+San+Francisco/@37.78,-122.40,17z', 'Union Square, San Francisco'],
  ];
  for (const [input, address] of table) {
    const result = classify(input);
    assert.equal(result.status, 'block', input);
    assert.equal(result.draft.type, 'map_location', input);
    assert.equal(result.draft.kind, 'location');
    const block = plain(smart.buildSmartBlock(result.draft, 0));
    assert.equal(block.metadata.address, address, input);
    assert.equal(block.title, address, input);
    assert.equal(block.destinationUrl, input);
  }
  for (const input of ['https://maps.app.goo.gl/AbCdEf123', 'https://goo.gl/maps/xyz123']) {
    const block = plain(smart.buildSmartBlock(draftOf(input), 0));
    assert.equal(block.type, 'map_location', input);
    assert.equal(block.title, 'Location', 'no address falls back to Location');
    assert.equal(block.metadata, undefined);
    assert.equal(block.destinationUrl, input);
  }
});

test('google.com outside /maps is not a location', () => {
  assert.equal(draftOf('https://www.google.com/search?q=cats').type, 'link');
  assert.equal(draftOf('https://docs.google.com/document/d/abc').type, 'link');
  assert.equal(draftOf('https://goo.gl/abc').type, 'link');
});

test('social URLs offer the social choice, including the already-added case', () => {
  const instagram = classify('https://www.instagram.com/someone');
  assert.equal(instagram.status, 'social');
  assert.equal(instagram.platform, 'instagram');
  assert.equal(instagram.label, 'Instagram');
  assert.equal(instagram.duplicate, false);
  assert.equal(instagram.full, false);
  assert.equal(instagram.url, 'https://www.instagram.com/someone');
  assert.equal(instagram.draft.type, 'link');
  assert.equal(instagram.draft.title, 'Instagram');
  const present = [{ platform: 'instagram', url: 'https://instagram.com/old' }];
  assert.equal(classify('https://instagram.com/someone', present).duplicate, true);
  assert.equal(classify('https://x.com/someone', present).duplicate, false);
  const full = Array.from({ length: 25 }, () => ({ platform: 'tiktok', url: 'https://tiktok.com/@a' }));
  assert.equal(classify('https://instagram.com/someone', full).full, true);
  const table = { 'https://twitter.com/a': 'twitter', 'tiktok.com/@a': 'tiktok', 'https://linkedin.com/in/a': 'linkedin', 'https://github.com/a': 'github', 'https://etsy.com/shop/a': 'etsy', 'https://t.me/a': 'telegram' };
  for (const [input, platform] of Object.entries(table)) assert.equal(classify(input).platform, platform, input);
});

test('Vimeo is a link titled Watch on Vimeo with a note', () => {
  const draft = draftOf('https://vimeo.com/76979871');
  assert.equal(draft.type, 'link');
  assert.equal(draft.title, 'Watch on Vimeo');
  assert.equal(draft.note, 'Vimeo plays as a link for now.');
  assert.equal(draftOf('https://player.vimeo.com/video/76979871').title, 'Watch on Vimeo');
});

test('other URLs become links titled with the humanised host', () => {
  const table = [
    ['https://example.com/pricing', 'Example'], ['https://www.my-portfolio.com/work', 'My Portfolio'], ['https://blog.example.org', 'Example'],
    ['https://example.co.uk/shop', 'Example'], ['http://localhost:3000/x', 'Localhost'], ['https://192.168.1.10/x', '192.168.1.10'],
    ['https://substack.com/@writer', 'Substack'],
  ];
  for (const [input, title] of table) {
    const draft = draftOf(input);
    assert.equal(draft.type, 'link', input);
    assert.equal(draft.kind, 'link');
    assert.equal(draft.title, title, input);
    assert.equal(draft.url, input);
    assert.equal(draft.focusDestination, undefined);
  }
});

test('bare domains get https:// and are classified like the full URL', () => {
  assert.equal(draftOf('example.com').url, 'https://example.com');
  assert.equal(draftOf('www.example.com/path?x=1').url, 'https://www.example.com/path?x=1');
  assert.equal(draftOf('example.com:8080/a').url, 'https://example.com:8080/a');
  assert.equal(draftOf('youtube.com/watch?v=dQw4w9WgXcQ').type, 'media_embed');
  assert.equal(draftOf('wa.me/14155550123').type, 'whatsapp_chat');
  assert.equal(classify('instagram.com/someone').status, 'social');
  assert.equal(draftOf('shop.example.io').title, 'Example');
  // A file name is not a domain.
  for (const text of ['notes.txt', 'report.pdf', 'photo.jpeg']) assert.equal(classify(text).source, 'text', text);
});

test('unsafe, malformed and oversized addresses are rejected with the specified copy', () => {
  const address = "This address can't be added. Use a web link that starts with https://.";
  for (const input of ['javascript:alert(1)', 'JAVASCRIPT:alert(1)', 'data:text/html,<script>alert(1)</script>', 'vbscript:x', 'file:///etc/passwd', 'ftp://example.com/a',
    'mailto:me@example.com', 'https://', 'http://user:pass@example.com', 'https://user@example.com/a', 'blob:https://example.com/x']) {
    assert.deepEqual(classify(input), { status: 'error', message: address, source: 'url' }, input);
  }
  const long = `https://example.com/${'a'.repeat(2100)}`;
  assert.deepEqual(classify(long), { status: 'error', message: 'That link is too long. The limit is 2,048 characters.', source: 'url' });
  assert.equal(classify(`https://example.com/${'a'.repeat(2048 - 'https://example.com/'.length)}`).status, 'block', 'exactly 2,048 is allowed');
  assert.equal(classify(`https://example.com/${'a'.repeat(2049 - 'https://example.com/'.length)}`).status, 'error');
  assert.equal(smart.SMART_ERRORS.address, address);
});

test('email addresses are an error, not a link', () => {
  const email = "Email addresses can't be added as links yet.";
  for (const input of ['me@example.com', 'first.last@sub.example.co.uk', 'a@b']) assert.deepEqual(classify(input), { status: 'error', message: email, source: 'text' }, input);
  assert.equal(classify('https://medium.com/@writer').status, 'block', 'an @ inside a URL is fine');
  assert.equal(classify('https://www.tiktok.com/@someone').status, 'social');
  assert.equal(draftOf('@someone').title, '@someone', 'a lone handle is just a title');
  assert.equal(draftOf('mail me at me@example.com').title, 'mail me at me@example.com', 'text with spaces is a title');
});

test('plain text becomes a titled link with no URL and asks for the destination', () => {
  const result = classify('My latest podcast episode');
  assert.equal(result.status, 'block');
  assert.equal(result.source, 'text');
  assert.equal(result.draft.type, 'link');
  assert.equal(result.draft.title, 'My latest podcast episode');
  assert.equal(result.draft.focusDestination, true);
  assert.equal(result.draft.url, undefined);
  const block = plain(smart.buildSmartBlock(result.draft, 0));
  assert.equal(block.title, 'My latest podcast episode');
  assert.equal(block.destinationUrl, undefined);
  assert.equal(draftOf('See https://example.com for more').title, 'See https://example.com for more');
  assert.equal(draftOf('javascript: alert(1)').type, 'link', 'with a space it is only a title');
  assert.equal(plain(smart.buildSmartBlock(draftOf('javascript: alert(1)'), 0)).destinationUrl, undefined);
  assert.equal(classify('x'.repeat(151)).message, smart.SMART_ERRORS.title);
  assert.equal(classify('x'.repeat(150)).status, 'block');
});

test('the hint follows the classification', () => {
  const hint = text => smart.smartHint(smart.classifyInput(text, []));
  assert.equal(hint(''), 'YouTube, Spotify, WhatsApp, Google Maps and social links are recognised.');
  assert.equal(hint('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'Press Enter to add as YouTube video.');
  assert.equal(hint('example.com'), 'Press Enter to add as link.');
  assert.equal(hint('wa.me/14155550123'), 'Press Enter to add as WhatsApp chat.');
  assert.equal(hint('https://maps.app.goo.gl/x'), 'Press Enter to add as location.');
  assert.equal(hint('Summer dates'), 'Press Enter to add a link titled “Summer dates”.');
  assert.equal(hint('javascript:alert(1)'), 'YouTube, Spotify, WhatsApp, Google Maps and social links are recognised.');
});

test('type options offer Link, Featured card and the detected type, and rebuilt blocks stay valid', () => {
  const youtube = draftOf('https://youtu.be/dQw4w9WgXcQ');
  assert.deepEqual(plain(smart.smartTypeOptions(youtube)), ['link', 'bento_card', 'media_embed']);
  assert.deepEqual(plain(smart.smartTypeOptions(draftOf('example.com'))), ['link', 'bento_card']);
  assert.equal(smart.smartKind(youtube, 'link'), 'link');
  assert.equal(smart.smartKind(youtube, 'bento_card'), 'featured card');
  assert.equal(smart.smartKind(youtube, 'media_embed'), 'YouTube video');
  const asLink = plain(smart.buildSmartBlock(youtube, 0, 'link'));
  assert.equal(asLink.type, 'link');
  assert.equal(asLink.title, 'YouTube');
  assert.equal(asLink.destinationUrl, 'https://youtu.be/dQw4w9WgXcQ');
  assert.equal(asLink.metadata, undefined, 'no embed metadata is left behind');
  assert.equal(plain(smart.buildSmartBlock(draftOf('https://wa.me/14155550123'), 0, 'bento_card')).title, 'WhatsApp');
});

test('every produced block passes validateProfile, whatever the input', () => {
  const inputs = [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC', 'https://music.apple.com/us/album/x/12345',
    'https://soundcloud.com/artist/track', 'https://wa.me/923001234567?text=Hello', 'https://api.whatsapp.com/send?phone=14155550123',
    'https://www.google.com/maps?q=10+Downing+Street', 'https://maps.app.goo.gl/AbCdEf', 'https://vimeo.com/1234',
    'https://example.com/a?b=c#d', 'example.com', 'www.my-site.io', 'Just a title', 'Title with “quotes” & <tags>',
    `https://www.google.com/maps?q=${'a'.repeat(400)}`, `https://wa.me/14155550123?text=${'m'.repeat(500)}`, `https://example.com/${'p'.repeat(2000)}`,
  ];
  const blocks = [];
  for (const input of inputs) {
    const result = smart.classifyInput(input, []);
    assert.equal(result.status, 'block', input.slice(0, 60));
    for (const type of smart.smartTypeOptions(result.draft)) blocks.push(smart.buildSmartBlock(result.draft, 0, type));
  }
  for (const input of ['https://instagram.com/a', 'https://x.com/a', 'https://www.youtube.com/@a']) {
    const result = smart.classifyInput(input, []);
    assert.equal(result.status, 'social');
    blocks.push(smart.buildSmartBlock(result.draft, 0));
  }
  assert.equal(validated(blocks).length, blocks.length);
  assert.ok(blocks.length > 40);
});

test('smart-added blocks keep their embed, phone and address metadata through validation', () => {
  const [video, chat, place] = validated([
    smart.buildSmartBlock(draftOf('https://youtu.be/dQw4w9WgXcQ'), 0),
    smart.buildSmartBlock(draftOf('https://wa.me/14155550123?text=Hi'), 0),
    smart.buildSmartBlock(draftOf('https://www.google.com/maps?q=Eiffel+Tower'), 0),
  ]);
  assert.equal(video.metadata.embedType, 'youtube');
  assert.equal(video.metadata.embedId, 'dQw4w9WgXcQ');
  assert.equal(chat.metadata.phone, '+14155550123');
  assert.equal(chat.metadata.prefilledMessage, 'Hi');
  assert.equal(place.metadata.address, 'Eiffel Tower');
});

test('smart-add makes no network request and builds only through the shared block helpers', () => {
  const source = fs.readFileSync('src/lib/studio/smartAdd.ts', 'utf8');
  assert.doesNotMatch(source, /\bfetch\(|XMLHttpRequest|navigator\.sendBeacon|WebSocket/);
  assert.match(source, /createBlock\(type, order\)/);
  assert.match(source, /normalizeBlockInput\(/);
  const ui = fs.readFileSync('src/components/studio/SmartAdd.tsx', 'utf8');
  assert.doesNotMatch(ui, /\bfetch\(/);
  assert.match(ui, /buildSmartBlock\(/);
});

test('the content panel wires smart-add, the type chips and the one-step add', () => {
  const ui = fs.readFileSync('src/components/studio/SmartAdd.tsx', 'utf8');
  const panel = fs.readFileSync('src/components/studio/ContentPanel.tsx', 'utf8');
  const page = fs.readFileSync('src/app/studio/page.tsx', 'utf8');
  const controls = fs.readFileSync('src/components/studio/useStudioHistoryControls.ts', 'utf8');
  for (const copy of ['Add a link', 'Paste a link, or type a title', 'Add to social icons', 'Add as link', 'Cancel', 'Change type', 'Or start with', 'Added to social icons', 'is already in your social icons.', 'This looks like your']) assert.ok(ui.includes(copy), copy);
  for (const label of ['Section heading', 'Featured card', 'Video or music', 'Event', 'Newsletter signup', 'Location', 'Opening hours', 'WhatsApp chat', 'Audio track', 'Social icons']) assert.ok(ui.includes(`label: '${label}'`), label);
  assert.match(ui, /More types \(\$\{MORE_TYPES\.length\}\)/);
  assert.match(ui, /role="alert"/);
  assert.match(ui, /role="status"/);
  assert.match(ui, /inputMode="url"/);
  assert.match(ui, /limit/, 'the 60-block limit disables the field');
  assert.match(panel, /Paste a link to add it\. Drag the handle to reorder\./);
  assert.match(panel, /\[block, \.\.\.blocks\]/, 'new blocks go to the top');
  assert.match(panel, /commitBlocks\('add', block\.title/);
  assert.match(panel, /studio-field-destination-url/, 'plain text focuses Destination URL');
  assert.match(panel, /Your page is ready for its first link\./);
  assert.match(panel, /Paste one above, or pick a type to start\./);
  // Social icons ride the same history entry and reload the SocialEditor rows.
  assert.match(controls, /if \(next\.socials\) setSocialsBump/);
  assert.match(page, /socialsRevision=\{state\.revision \+ contentHistory\.socialsEpoch \+ controls\.socialsBump\}/);
  assert.match(controls, /const amendContent/);
});
