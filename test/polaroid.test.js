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
    const photo = await sharp(rendered).extract({ left: 500, top: 500, width: 100, height: 100 }).raw().toBuffer();
    // Check the full square near its edges, away from foreground ornaments.
    for (const [left, top] of [[640,172],[112,700],[1144,700],[640,1204]]) {
      const corner = await sharp(rendered).extract({ left, top, width: 8, height: 8 }).raw().toBuffer();
      assert.deepEqual([...corner.subarray(0, 3)], [...photo.subarray(0, 3)]);
    }
    if (originalPhoto) assert.deepEqual(photo, originalPhoto);
    originalPhoto = photo;
    borders.push((await sharp(rendered).extract({ left: 8, top: 600, width: 1, height: 1 }).raw().toBuffer()).toString('hex'));
  }
  assert.equal(new Set(borders).size, 4);
});

test('decorative frame overlaps the photo while the aperture stays transparent', async () => {
  const path = require('node:path');
  const art = await sharp(path.join(__dirname, '../public/polaroid-frames/christmas.png')).ensureAlpha().raw().toBuffer();
  const offset = (x,y) => (y*1280+x)*4;
  assert.equal(art[offset(640,700)+3], 0);
  let point;
  for (let y=160;y<350&&!point;y++) for(let x=100;x<300;x++) {
    const i=offset(x,y);
    if(art[i+3]===255 && art[i]>120 && art[i+1]>80) { point={x,y,i};break; }
  }
  assert.ok(point, 'foreground ornament overlaps the original photo area');
  const input=await sharp({create:{width:1080,height:1080,channels:3,background:'#ff00ff'}}).png().toBuffer();
  const result=await renderPolaroid(input,'Viewer',{frameTheme:'christmas'});
  const pixel=await sharp(result).extract({left:point.x,top:point.y,width:1,height:1}).raw().toBuffer();
  for(let c=0;c<3;c++) assert.ok(Math.abs(pixel[c]-art[point.i+c])<35,'frame is composited over photo');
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
