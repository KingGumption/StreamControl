const sharp = require('sharp');
const { frameStyle } = require('./frame-themes');
const path = require('node:path');
const { AvatarCache } = require('../avatar-cache');
const paperCache = new AvatarCache({ maxEntries: 4, maxBytes: 16 * 1024 * 1024 });

const WIDTH = 1280;
const HEIGHT = 1646;
const PHOTO_LEFT = 96;
const PHOTO_TOP = 156;
const PHOTO_WIDTH = 1080;
const PHOTO_HEIGHT = 1080;

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function fontSizeForCaption(text) {
  if (text.length <= 28) return 66;
  if (text.length <= 38) return 56;
  if (text.length <= 48) return 47;
  return 40;
}

function preparePaper(paper, theme = 'classic') {
  return paperCache.get(theme, () => sharp(path.join(__dirname, '../../public/polaroid-frames', `${theme}.png`)).png().toBuffer());
}
function warmPolaroidRenderer(options = {}) { const style = frameStyle(options); return preparePaper(style.paper, style.theme); }

async function renderPolaroid(input, redeemerName, options = {}, profileImage = null) {
  const caption = `${options.captionPrefix || 'taken by ='} ${redeemerName}`;
  const hasProfileImage = Boolean(profileImage && options.showProfilePicture !== false);
  const fontSize = Math.min(60, Math.max(36, fontSizeForCaption(caption) - (hasProfileImage ? 6 : 0)));
  const { paper, ink, theme } = frameStyle(options);
  const font = escapeXml(options.markerFont || 'Segoe Print');
  const captionX = hasProfileImage ? 705 : 640;
  const longCaption = caption.length > 32;
  const captionLines = longCaption ? caption.match(/.{1,26}/gu) : [caption];
  const captionSize = longCaption ? 38 : fontSize;
  const brandingLabel = String(options.brandingLabel || '').trim();

  const photo = await sharp(input)
    .rotate()
    .resize(PHOTO_WIDTH, PHOTO_HEIGHT, {
      fit: 'cover',
      position: options.photoPosition || 'centre',
    })
    .modulate({ brightness: 1.02, saturation: 0.94 })
    .sharpen({ sigma: 0.45 })
    .toBuffer();

  const background = await preparePaper(paper, theme);

  const captionSvg = Buffer.from(`
    <svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <g>
        ${captionLines.map((line, i) => `<text x="${captionX}" y="${1351 + (i - (captionLines.length - 1) / 2) * 42}" text-anchor="middle" dominant-baseline="middle"
          font-family="${font}, 'Comic Sans MS', cursive" font-size="${captionSize}" font-weight="600"
          letter-spacing="-1.5" fill="${escapeXml(ink)}">${escapeXml(line)}</text>`).join('')}
      </g>
      ${brandingLabel ? `<text x="640" y="1421" text-anchor="middle" font-family="Segoe UI, sans-serif"
        font-size="22" fill="${escapeXml(ink)}">${escapeXml(brandingLabel)}</text>` : ''}
    </svg>
  `);

  let roundProfileImage = null;
  if (hasProfileImage) {
    const avatarSize = 100;
    const mask = Buffer.from(`
      <svg width="${avatarSize}" height="${avatarSize}" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="50" r="48" fill="white"/>
      </svg>
    `);
    roundProfileImage = await sharp(profileImage)
      .rotate()
      .resize(avatarSize, avatarSize, { fit: 'cover', position: 'centre' })
      .composite([{ input: mask, blend: 'dest-in' }])
      .png()
      .toBuffer();
  }

  const composites = [
    { input: photo, left: PHOTO_LEFT, top: PHOTO_TOP },
    { input: background, left: 0, top: 0 },
    { input: captionSvg, left: 0, top: 0 },
  ];
  if (roundProfileImage) {
    composites.push(
      { input: roundProfileImage, left: 150, top: 1296 },
      {
        input: Buffer.from(`
          <svg width="110" height="110" xmlns="http://www.w3.org/2000/svg">
            <circle cx="55" cy="55" r="51" fill="none" stroke="${escapeXml(ink)}" stroke-width="3" opacity="0.9"/>
          </svg>
        `),
        left: 145,
        top: 1291,
      },
    );
  }

  return sharp({ create: { width: WIDTH, height: HEIGHT, channels: 4, background: paper } })
    .composite(composites)
    .jpeg({ quality: Number(options.jpegQuality) || 94, chromaSubsampling: '4:4:4' })
    .toBuffer();
}

module.exports = { renderPolaroid, warmPolaroidRenderer };
