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
module.exports = { frameStyle };
