// Artwork stays in the paper margins; the photograph and caption remain clear.
const palettes = {
  spooktober: { paper: '#20251d', ink: '#e5edb9', accent: '#b8cb59' },
  vicecity: { paper: '#f9e4e9', ink: '#492c62', accent: '#a373d3' },
  christmas: { paper: '#f3e4c9', ink: '#462e24', accent: '#a92e43' },
};
function frameStyle(options = {}) {
  const theme = Object.hasOwn(palettes, options.frameTheme) ? options.frameTheme : 'classic';
  return { theme, paper: options.paperColour || '#f7f3e8', ink: options.inkColour || '#171717', ...palettes[theme] };
}
function frameArtwork(theme) {
  if (theme === 'classic') return '';
  const { accent } = palettes[theme];
  const border = `<rect x="22" y="22" width="1156" height="1406" rx="8" fill="none" stroke="${accent}" stroke-width="3"/><path d="M90 1180H1110" stroke="${accent}" stroke-width="2"/>`;
  if (theme === 'christmas') {
    const sprig = `<path d="M-38 0Q-15-27 0 0Q15-27 38 0Q15 27 0 0Q-15 27-38 0" fill="#34533b" stroke="#b99a55" stroke-width="1.5"/><g fill="#a92e43"><circle cx="-6" cy="0" r="6"/><circle cx="6" cy="0" r="6"/><circle cy="9" r="6"/></g>`;
    return border + `<path d="M46 36H1154M46 1414H1154" stroke="#bc9550" stroke-width="2"/>` + [160,600,1040].map(x => `<g transform="translate(${x} 32)">${sprig}</g>`).join('') + `<g transform="translate(600 1392)">${sprig}</g>`;
  }
  if (theme === 'spooktober') {
    const web = `<path d="M0 0L100 0M0 0L70 70M0 0L0 100M0 27Q19 19 27 0M0 52Q37 37 52 0M0 80Q57 57 80 0" fill="none" stroke="#b8cb59" stroke-width="2"/>`;
    return border + `<g transform="translate(28 28)">${web}</g><g transform="translate(1172 28) scale(-1 1)">${web}</g><path d="M567 1393l-23-13 7 16-16 4 27 4 20-7 18 7 18-7 20 7 27-4-16-4 7-16-23 13-14-6-8 7-11-7z" fill="#b8cb59"/>`;
  }
  return border + `<defs><linearGradient id="sunset"><stop stop-color="#a373d3"/><stop offset="1" stop-color="#eb9998"/></linearGradient></defs><path d="M60 32H1140M60 1408H1140" stroke="url(#sunset)" stroke-width="12"/><g stroke="#a373d3" stroke-width="2" opacity=".65">${[0,1,2,3].map(i=>`<path d="M${450+i*25} 1370l-20 20M${675+i*25} 1370l-20 20"/>`).join('')}</g><circle cx="600" cy="1380" r="18" fill="url(#sunset)"/><path d="M580 1382H620M580 1388H620" stroke="#f9e4e9" stroke-width="3"/>`;
}
module.exports = { frameStyle, frameArtwork };
