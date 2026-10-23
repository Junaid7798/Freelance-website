const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { parseMediaUrl } = loadTs('src/lib/mediaUrl.ts');

test('existing supported providers normalize pasted URLs without a fetch', () => {
  const examples = [
    ['https://www.youtube.com/watch?v=AbCdEf12345&t=5', 'youtube', 'AbCdEf12345'],
    ['https://youtu.be/AbCdEf12345?si=share', 'youtube', 'AbCdEf12345'],
    ['https://youtube.com/shorts/AbCdEf12345', 'youtube', 'AbCdEf12345'],
    ['https://youtube-nocookie.com/embed/AbCdEf12345', 'youtube', 'AbCdEf12345'],
    ['https://open.spotify.com/episode/ABC123?si=share', 'spotify', 'episode/ABC123'],
    ['https://open.spotify.com/intl-en/track/ABC123', 'spotify', 'track/ABC123'],
    ['https://open.spotify.com/embed/show/ABC123', 'spotify', 'show/ABC123'],
    ['https://music.apple.com/us/album/a-small-record/123456789', 'apple_music', 'us/album/a-small-record/123456789'],
    ['https://soundcloud.com/creator/a-small-record?si=share', 'soundcloud', 'https://soundcloud.com/creator/a-small-record'],
  ];
  for (const [url, type, id] of examples) {
    const parsed = parseMediaUrl(url);
    assert.equal(parsed.embedType, type);
    assert.equal(parsed.embedId, id);
    assert.equal(parsed.url, url);
  }
});

test('unsafe, unsupported and provider lookalike URLs never become embeds', () => {
  for (const url of ['', 'not a URL', 'javascript:alert(1)', 'https://user:password@youtube.com/watch?v=AbCdEf12345',
    'https://youtube.com.evil.test/watch?v=AbCdEf12345', 'https://youtube.com@evil.test/watch?v=AbCdEf12345',
    'https://vimeo.com/12345678', 'https://youtube.com/watch?v=bad', 'https://open.spotify.com/unknown/abc',
    'https://soundcloud.com/creator', 'https://music.apple.com/us/browse']) assert.equal(parseMediaUrl(url), null);
});
