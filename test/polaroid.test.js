const test = require('node:test');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const { parseStreamerBotMessage, safeFilePart, safeRedeemerName } = require('../src/polaroid/events');
const { renderPolaroid } = require('../src/polaroid/renderer');
const { sendToDiscord } = require('../src/polaroid/discord');

const settings = {
  rewardTitle: 'Polaroid',
  rewardId: '',
  customEventName: 'PolaroidRedeem',
};

test('parses matching Polaroid rewards and ignores unrelated rewards', () => {
  const matching = parseStreamerBotMessage({
    event: { source: 'Twitch', type: 'RewardRedemption' },
    data: {
      id: 'event-123',
      user: { id: 'viewer-1', login: 'lovely_viewer', displayName: 'Lovely Viewer', badges: [{ name: 'subscriber' }] },
      reward: { id: 'reward-1', title: 'Polaroid' },
    },
  }, settings);
  assert.deepEqual(matching, {
    redeemerName: 'Lovely Viewer',
    username: 'lovely_viewer',
    profileImageUrl: '',
    userId: 'viewer-1',
    roles: ['subscriber'],
    eventId: 'event-123',
    source: 'Twitch',
  });

  const unrelated = parseStreamerBotMessage({
    event: { source: 'Twitch', type: 'RewardRedemption' },
    data: { userName: 'Viewer', reward: { title: 'Hydrate' } },
  }, settings);
  assert.equal(unrelated, null);
});

test('parses custom Polaroid events and sanitises names', () => {
  const custom = parseStreamerBotMessage({
    event: { source: 'Custom', type: 'Event' },
    data: { eventName: 'PolaroidRedeem', args: { userDisplayName: 'Custom Viewer' } },
  }, settings);
  assert.equal(custom.redeemerName, 'Custom Viewer');
  assert.equal(custom.source, 'Custom');
  assert.equal(safeRedeemerName('  Viewer\nName\u0000  '), 'Viewer Name');
  assert.equal(safeFilePart('Viewer / Name!?'), 'Viewer-Name');
});

test('renders an illustrated Polaroid JPEG with room for the original square photo', async () => {
  const cameraFrame = await sharp({
    create: { width: 640, height: 360, channels: 3, background: '#6d3fd1' },
  }).png().toBuffer();
  const result = await renderPolaroid(cameraFrame, 'Test Viewer', {});
  const metadata = await sharp(result).metadata();
  assert.equal(metadata.format, 'jpeg');
  assert.equal(metadata.width, 1280);
  assert.equal(metadata.height, 1646);
});

test('themes change the paper without changing the photograph', async () => {
  const input = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#556677' } }).png().toBuffer();
  let originalPhoto;
  const borders = [];
  for (const frameTheme of ['classic', 'spooktober', 'vicecity', 'christmas']) {
    const rendered = await renderPolaroid(input, 'Viewer', { frameTheme });
    const photo = await sharp(rendered).extract({ left: 200, top: 200, width: 100, height: 100 }).raw().toBuffer();
    // All four corners of the original 1080-square aperture remain photo,
    // including the bottom corners that a shortened opening would lose.
    for (const [left, top] of [[112,172],[1144,172],[112,1204],[1144,1204]]) {
      const corner = await sharp(rendered).extract({ left, top, width: 8, height: 8 }).raw().toBuffer();
      assert.deepEqual([...corner.subarray(0, 3)], [...photo.subarray(0, 3)]);
    }
    if (originalPhoto) assert.deepEqual(photo, originalPhoto);
    originalPhoto = photo;
    borders.push((await sharp(rendered).extract({ left: 8, top: 600, width: 1, height: 1 }).raw().toBuffer()).toString('hex'));
  }
  assert.equal(new Set(borders).size, 4);
});

test('Discord delivery requests a response and returns its attachment URL', async (context) => {
  const originalFetch = globalThis.fetch;
  context.after(() => { globalThis.fetch = originalFetch; });
  let requestedUrl = '';
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return {
      ok: true,
      json: async () => ({ attachments: [{ url: 'https://cdn.example/photo.jpg' }] }),
    };
  };
  const result = await sendToDiscord(
    'https://discord.com/api/webhooks/example/token',
    Buffer.from('jpeg'),
    'photo.jpg',
    'Test Viewer',
    { enabled: true, message: 'By {redeemer}', username: 'Test' },
  );
  assert.equal(new URL(requestedUrl).searchParams.get('wait'), 'true');
  assert.equal(result.attachmentUrl, 'https://cdn.example/photo.jpg');
});
