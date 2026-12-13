(() => {
  // Keep portraits separate from the painted canvas. An unavailable photo can fall
  // back to the user's initial without delaying a vote or tainting the board.
  function show(host, voters, total, limit = 6) {
    const row = host.querySelector(':scope > .voter-row');
    if (!voters?.length) { row?.remove(); return; }
    const visible = voters.slice(-limit);
    const key = JSON.stringify([visible,total]);
    if (row?.dataset.key === key) return row;
    const strip = row || document.createElement('div');
    strip.className = 'voter-row';
    strip.dataset.key = key;
    strip.setAttribute('aria-hidden','true');
    const faces = visible.map(({initial,photo}) => {
      const face = document.createElement('div');
      face.className = 'voter-face';
      face.textContent = initial || '?';
      if (photo?.startsWith('https://')) {
        const image = document.createElement('img');
        image.alt = '';
        image.referrerPolicy = 'no-referrer';
        image.onerror = () => image.remove();
        image.src = photo;
        face.append(image);
      }
      return face;
    });
    if (total > visible.length) {
      const extra = document.createElement('div');
      extra.className = 'voter-face overflow';
      extra.textContent = '+'+(total-visible.length);
      faces.push(extra);
    }
    strip.replaceChildren(...faces);
    if (!row) host.append(strip);
    return strip;
  }

  function arcade(root,g) {
    let layer = root.querySelector('.arcade-voters');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'arcade-voters';
      root.append(layer);
    }
    const groups = g.voterRows || [];
    const active = new Set();
    groups.forEach((voters,i) => {
      if (!voters?.length) return;
      const number = g.id === 'number';
      const slot = layer.querySelector('[data-slot="'+i+'"]') || document.createElement('div');
      slot.dataset.slot = i;
      if (number) {
        slot.style.left = 533+(i-1)%10*54+'px';
        slot.style.top = 134+Math.floor((i-1)/10)*44+'px';
      } else {
        slot.style.left = (i+.5)*1080/g.options.length+'px';
        slot.style.top = '549px';
      }
      show(slot,voters,number?1:g.voteTotals?.[i],number?1:6);
      if (!slot.parentElement) layer.append(slot);
      active.add(slot);
    });
    for (const slot of Array.from(layer.children)) if (!active.has(slot)) slot.remove();
  }
  window.VoterPortraits = {show,arcade};
})();
