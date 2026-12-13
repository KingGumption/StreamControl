// Keep only recent public portraits per choice. Never send chat IDs or full user objects.
const limit = 6;
function safeImage(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password && url.href.length <= 2048) return url.href;
  } catch {}
  return '';
}
function portrait(user) {
  const initial = Array.from(String(user.displayName || user.username || '').trim())[0] || '?';
  return {initial: initial.toUpperCase(), photo: safeImage(user.profileImageUrl)};
}
function remember(game, choice, event) {
  const rows = game.portraits;
  const row = rows.get(choice) || [];
  rows.set(choice, row);
  const entry = portrait(event.user);
  row.push(entry);
  if (row.length > limit) row.shift();
  if (!entry.photo && event.platform === 'twitch' && game.resolveAvatar) {
    Promise.resolve().then(() => game.resolveAvatar(event.user.username)).then(url => {
      if (rows !== game.portraits || !row.includes(entry)) return;
      entry.photo = safeImage(url);
      if (entry.photo) game.publish();
    }).catch(() => {});
  }
}
function rowsFor(game, choices) {
  return choices.map(key => (game.portraits?.get(key) || []).map(entry => ({...entry})));
}
function arcadeRows(game) {
  if (!game.votes || game.phase === 'idle') return [];
  const hidden = game.id === 'split' || game.id === 'number';
  if (hidden && game.phase === 'question') return [];
  const groups = [];
  for (const [id,choice] of game.votes) {
    const row = groups[choice] ||= [];
    row.push(game.players.get(id));
    if (row.length > limit) row.shift();
  }
  return groups.map(row => row.map(portrait));
}
function arcadeTotals(game) {
  if (!game.votes || game.phase === 'idle' || (game.phase === 'question' && ['number','split'].includes(game.id))) return [];
  const counts = [];
  for (const index of game.votes.values()) counts[index] = (counts[index] || 0) + 1;
  return counts;
}
module.exports = {remember,rowsFor,arcadeRows,arcadeTotals,portrait,limit};
