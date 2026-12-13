let game;
const $ = id => document.getElementById(id);
let viewKey = '', stageTimer = null, animationRunning = false;
let lobbyRosterKey = '', lobbyCards = new Map();
function ensurePresentation() {
  if ($('quizEnergy')) return;
  if ($('quizMachine')) {
    const mast=node('header','machine-mast');
    const title=$('overlayRoot').querySelector('h1');
    title.replaceChildren(node('span','','Elimination'),node('strong','','Quiz'));
    const lights=node('div','machine-lights'); lights.id='machineLights';
    lights.setAttribute('aria-label','Question progress');
    mast.append(title,lights);
    $('overlayRoot').prepend(mast);
    const backglass=node('div','lobby-lettering');
    backglass.append(node('span','','Elimination'),node('strong','','Quiz'));
    backglass.setAttribute('aria-hidden','true');
    $('question').before(backglass);
  }
  const energy = node('div', 'quiz-energy'); energy.id = 'quizEnergy';
  const track = node('div', 'quiz-time-track');
  const fill = node('div', 'quiz-time-fill'); fill.id = 'quizTimeFill';
  track.append(fill);
  const progress = node('div', 'quiz-answer-progress'); progress.id = 'quizAnswerProgress';
  energy.append(track, progress); $('status').after(energy);
  const lobby = node('div', 'quiz-lobby-players'); lobby.id = 'quizLobbyPlayers';
  $('counts').after(lobby);
  const moment = node('div', 'quiz-moment'); moment.id = 'quizMoment';
  $('result').after(moment);
}
function updateEnergy(g) {
  if (!$('quizEnergy')) return;
  const active = g.phase === 'question';
  $('quizEnergy').hidden = !active;
  if (!active) return;
  const remaining = Math.max(0, (g.deadline - Date.now()) / 1000);
  const ratio = Math.max(0, Math.min(1, remaining / (g.answerSeconds || 20)));
  $('quizTimeFill').style.transform = `scaleX(${Number.isFinite(ratio)?ratio:0})`;
  $('quizEnergy').className = 'quiz-energy' + (remaining <= 5 ? ' urgent' : remaining <= 10 ? ' warning' : '');
  const answered = Number.isInteger(g.answered) ? Math.min(g.survivors, Math.max(0,g.answered)) : 0;
  $('quizAnswerProgress').textContent = answered === g.survivors && g.survivors > 0 ? `All ${answered} answers locked in` : `${answered} / ${g.survivors} answers locked in`;
}
function updateLobby(g) {
  const holder = $('quizLobbyPlayers');
  if ($('quizMachine')) {
    const mast=$('machineLights')?.parentElement;
    if(g.phase==='question' && mast && holder.parentElement!==mast)mast.insertBefore(holder,$('machineLights'));
    else if(g.phase!=='question' && holder.parentElement!==$('questionPanel'))$('counts').after(holder);
  }
  holder.hidden = !['lobby','question'].includes(g.phase);
  if (holder.hidden) { lobbyRosterKey = ''; lobbyCards.clear(); holder.replaceChildren(); return; }
  const available = (g.roster || []).filter(p=>g.phase==='lobby'||p.alive!==false);
  const players = available.slice(-8);
  const key = JSON.stringify([g.gameId,players,g.players]);
  if (key === lobbyRosterKey) return;
  const activeKeys = new Set(), cards = [];
  players.forEach(p=>{
    const id = JSON.stringify([g.gameId,p.platform,p.username,p.profileImageUrl,p.passes]);activeKeys.add(id);
    let card = lobbyCards.get(id);
    if(!card){card=node('div','lobby-player');card.append(portrait(p),node('span','player-label',p.username),node('small','pass-balance',`${p.passes ?? 1} pass${(p.passes ?? 1)===1?'':'es'}`));lobbyCards.set(id,card);}
    cards.push(card);
  });
  for(const id of lobbyCards.keys())if(!activeKeys.has(id))lobbyCards.delete(id);
  if(available.length>players.length)cards.push(node('div','lobby-more',`+${available.length-players.length} more`));
  if(!g.players)cards.push(node('p','lobby-first','Be the first to join'));
  holder.replaceChildren(...cards);lobbyRosterKey=key;
}
function showMoment(g) {
  const holder=$('quizMoment');holder.replaceChildren();holder.hidden=true;
  const milestones=g.roundResult?.milestones||[];
  if(milestones.length){
    holder.hidden=false;holder.className='quiz-moment streak-moment';
    const score=milestones[0].correctAnswers;
    holder.append(node('strong','',`${score} correct answers!`),node('span','',milestones.length===1?milestones[0].username:`${milestones.slice(0,2).map(p=>p.username).join(' · ')}${milestones.length>2?` +${milestones.length-2} more`:''}`));
  }else if(g.phase==='question'&&g.suddenDeath&&g.round===g.questionCount+1){
    holder.hidden=false;holder.className='quiz-moment sudden-moment';
    holder.append(node('strong','','SUDDEN DEATH'),node('span','','Keep your streak alive'));
  }else if(g.phase==='question'&&g.survivors===1){
    holder.hidden=false;holder.className='quiz-moment survivor-moment';
    holder.append(node('strong','','The crown is yours'),node('span','','How far can you go? Keep answering.'));
  }
}
function node(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}
function portrait(player) {
  player = { ...player, profileImageUrl: player.profileImageUrl || game?.roster?.find(p => p.username === player.username && p.platform === player.platform)?.profileImageUrl };
  const wrapper = node('span', 'player-portrait');
  wrapper.append(node('span', 'avatar-fallback', Array.from(player.username || '?')[0]));
  try {
    const url = new URL(player.profileImageUrl);
    if (url.protocol === 'https:') {
      const image = node('img', 'avatar-image');
      image.alt = `${player.username}'s profile picture`;
      image.referrerPolicy = 'no-referrer';
      image.src = url.href;
      image.onerror = () => image.remove();
      wrapper.append(image);
    }
  } catch { /* Show initials when a platform does not supply an avatar. */ }
  return wrapper;
}
function roundLabel(g) {
  return g.suddenDeath ? `Sudden death ${g.round - g.questionCount}` : `Question ${g.round} of ${g.questionCount}`;
}
function updateStatus(g) {
  let label = g.phase === 'lobby' ? 'Join the quiz' : g.phase === 'question' ? roundLabel(g) : g.phase === 'reveal' ? 'Answer revealed' : g.phase === 'completed' ? (g.winners.length ? 'Quiz complete - victory' : 'Quiz complete - defeat') : 'Waiting for a quiz';
  const deadline = g.phase === 'question' ? g.deadline : g.phase === 'reveal' ? g.nextQuestionAt : g.phase === 'lobby' ? g.lobbyEndsAt : null;
  if (g.phase === 'question' && Date.now() >= g.deadline) label = 'Accepting final answers…';
  globalThis.QuizAudio?.tick(g);
  if (g.phase === 'reveal' && deadline) label = 'Next question in';
  if(g.phase==='lobby'&&g.lobbyEndsAt)label='Join now — starts in';
  const parts = [node('span', 'status-label', label)];
  if (deadline) parts.push(node('span', 'quiz-countdown', `${String(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))).padStart(2, '0')}s`));
  $('status').replaceChildren(...parts);
  updateEnergy(g);
}
function renderMedia(q) {
  const holder = $('questionMedia');
  if (!holder) return;
  holder.replaceChildren(); holder.hidden = !q?.image;
  $('questionPanel').className = game.phase === 'lobby' ? 'panel quiz-lobby' : q?.image ? 'panel has-media' : 'panel';
  if (!q?.image) return;
  const frame = node('div', 'question-image-frame' + (q.category === 'logos' ? ' logo-clue' : ''));
  frame.style.aspectRatio = String(q.image.aspect || 1);
  frame.style.maxWidth = `${240 * (q.image.aspect || 1)}px`;
  const image = node('img', 'question-image');
  image.alt = 'Quiz picture clue'; image.src = q.image.url;
  const [x,y,w,h] = q.image.crop || [0,0,1,1];
  Object.assign(image.style,{width:`${100/w}%`,height:`${100/h}%`,left:`${-100*x/w}%`,top:`${-100*y/h}%`});
  image.onerror = () => { frame.replaceChildren(node('span', 'picture-error', 'Picture unavailable')); };
  frame.append(image);holder.append(frame);
}
function updateCategories(g) {
  const holder = $('categoryChoices');
  if (!holder || !g.categories) return;
  if (!holder.children.length) {
    for(const category of g.categories) {
      const label = node('label','');
      const input = node('input',''); input.type = 'checkbox'; input.value = category.id;
      input.checked = (g.selectedCategories || g.categories.map(c=>c.id)).includes(category.id);
      input.onchange = () => { updateControls(game); const maximum = Number($('questionCount').max); if(Number($('questionCount').value)>maximum) $('questionCount').value=maximum; };
      label.append(input, node('span','',`${category.label} (${category.count})`));holder.append(label);
    }
  }
  const selected = Array.from(holder.querySelectorAll('input:checked'),input=>input.value);
  const count = g.categories.filter(c=>selected.includes(c.id)).reduce((n,c)=>n+c.count,0);
  $('questionCount').max = Math.max(1,Math.min(g.maxQuestions,count));
  $('categoryHelp').textContent = count ? `${count} questions selected. Sudden death uses unseen questions first, then reshuffles this selection.` : 'Select at least one category.';
  $('categorySettings').disabled = ['lobby','question','reveal'].includes(g.phase);
  if(!count) $('open').disabled = true;
}
function updateControls(g) {
  if (!$('open')) return;
  $('open').disabled = ['lobby','question','reveal'].includes(g.phase);
  $('next').disabled = animationRunning || !['lobby','question'].includes(g.phase);
  $('next').textContent = g.phase === 'question' ? 'Close answers & reveal' : g.phase === 'lobby' ? 'Lock entries & start' : 'Next question starts automatically';
  $('questionCount').max = g.maxQuestions;
  updateCategories(g);
}
function showOutcome(g) {
  animationRunning = false;
  updateControls(g);
  const stage = $('quizStage');
  stage.replaceChildren();
  stage.hidden = g.phase !== 'completed';
  $('questionPanel').hidden = !stage.hidden;
  if (stage.hidden) return;
  const won = g.winners.length > 0;
  stage.className = 'quiz-stage ' + (won ? 'victory' : 'defeat');
  stage.append(node('div', 'outcome-symbol', won ? '\u265b' : '\u00d7'));
  stage.append(node('h2', 'outcome-title', won ? (g.winners.length === 1 ? 'WINNER!' : 'WINNERS!') : 'DEFEAT'));
  stage.append(node('p', 'outcome-copy', won ? (g.winners.length === 1 ? `Last player standing. Run ended on question ${g.round}.` : 'You survived the final question together.') : 'Everyone was eliminated this round. No one takes the crown.'));
  if(won){
    const confetti=node('div','quiz-confetti');
    for(let i=0;i<24;i++){const piece=node('i','');piece.style.setProperty('--x',`${(i*37)%100}%`);piece.style.setProperty('--delay',`${(i%6)*.09}s`);piece.style.setProperty('--drift',`${(i%2?1:-1)*(15+i%5*9)}px`);confetti.append(piece);}
    stage.append(confetti);
  }
  const winners = node('div', 'winner-list');
  g.winners.forEach(p => {
    const card = node('div', 'winner-name');
    card.append(portrait(p), node('strong', '', p.username), node('small', '', p.platform));
    const stats = node('div', 'winner-stats');
    stats.append(node('span', '', `${p.correctAnswers || 0} correct answers`), node('span', '', `${p.totalWins || 0} total wins`));
    card.append(stats);
    winners.append(card);
  });
  stage.append(winners);
  if(g.speedChampion) {
    const champion=node('div','speed-champion'); champion.append(node('h3','','SPEED CHAMPION'),portrait(g.speedChampion),node('strong','',g.speedChampion.username),node('p','',g.speedChampion.speedPoints+' speed points · Bonus pass saved (maximum 1)'));stage.append(champion);
  }
  globalThis.QuizAudio?.outcome(g);
}
function showEliminations(g) {
  const players = g.roundResult?.eliminated || [];
  if (!players.length) { showOutcome(g); return; }
  const stage = $('quizStage');
  animationRunning = true;
  updateControls(g);
  stage.hidden = false;
  $('questionPanel').hidden = true;
  stage.className = 'quiz-stage elimination';
  let offset = 0;
  function batch() {
    stage.replaceChildren();
    stage.append(node('div', 'stage-label', `ROUND ${g.round} RESULTS`));
    stage.append(node('h2', '', `${players.length} eliminated`));
    stage.append(node('p', '', `${offset + 1}-${Math.min(offset + 4, players.length)} of ${players.length} players`));
    const grid = node('div', 'eliminated-grid');
    players.slice(offset, offset + 4).forEach((p, i) => {
      const card = node('div', 'eliminated-player');
      card.style.setProperty('--delay', `${i * 70}ms`);
      card.append(portrait(p), node('strong', '', p.username), node('small', '', p.platform), node('span', '', p.answer === null ? 'No answer' : `Answer ${p.answer + 1} - incorrect`));
      grid.append(card);
    });
    stage.append(grid);
    offset += 4;
    stageTimer = setTimeout(() => offset < players.length ? batch() : showOutcome(g), 3200);
  }
  batch();
}
function render(g) {
  globalThis.QuizAudio?.observe(g);
  game = g;
  ensurePresentation();
  if ($('overlayRoot')) { $('overlayRoot').hidden = g.phase === 'idle'; $('overlayRoot').dataset.phase = g.roundResult ? 'reveal' : g.phase; }
  updateStatus(g);
  const lamps=$('machineLights');
  if(lamps){
    const count=Math.max(1,g.questionCount||1);
    if(lamps.children.length!==count)lamps.replaceChildren(...Array.from({length:count},()=>node('i','')));
    [...lamps.children].forEach((lamp,i)=>lamp.classList.toggle('lit',i<g.round));
    lamps.setAttribute('aria-label',g.phase==='lobby'?count+' questions':roundLabel(g));
  }
  $('questionPanel').className = g.phase === 'lobby' ? 'panel quiz-lobby' : g.question?.image ? 'panel has-media' : 'panel';
  $('counts').textContent = g.phase === 'lobby' ? `${g.players} ${g.players === 1 ? 'player' : 'players'} joined` : `${g.players} joined - ${g.survivors} remaining`;
  updateLobby(g);
  if(globalThis.BroadcastFX)setTimeout(()=>globalThis.BroadcastFX.observe(g,'quiz'),0);
  const key = `${g.gameId}:${g.phase}:${g.round}`;
  if (key !== viewKey) {
    viewKey = key;
    clearTimeout(stageTimer);
    animationRunning = false;
    $('questionPanel').hidden = false;
    $('quizStage').hidden = true;
    $('quizStage').replaceChildren();
    $('question').textContent = g.phase === 'lobby' ? '!join' : g.question?.text || 'Waiting for the next quiz';
    renderMedia(g.question);
    showMoment(g);
    $('options').replaceChildren();
    (g.question?.options || []).forEach((text, i) => {
      const correct = g.question.answer === i;
      const option = node('div', 'option' + (correct ? ' correct' : g.roundResult ? ' incorrect' : ''));
      if(text.length>37)option.className+=' long-answer';
      const label=node('span','answer-label');label.append(node('b','answer-number',String(i+1)),node('span','answer-text',text));
      option.append(label);
      if (g.roundResult) option.append(node('strong', 'answer-count', `${g.roundResult.answerCounts[i]} ${correct ? 'correct' : 'wrong'}`));
      if(g.roundResult?.voterRows)window.VoterPortraits.show(option,g.roundResult.voterRows[i],g.roundResult.answerCounts[i],4);
      $('options').append(option);
    });
    $('speedPodium')?.remove();
    $('passedSummary')?.remove();
    const oldList = $('eliminationSummary');
    if (oldList) oldList.remove();
    if (g.roundResult) {
      const result = g.roundResult;
      $('result').textContent = result.winnerRunEnded ? "The last survivor's run has ended. The crown is theirs." : `${result.eliminated.length} eliminated this round. ${result.missed} did not answer.`;
      if (result.eliminated.length && $('overlay')) {
        const details = node('details', 'elimination-summary');
        details.id = 'eliminationSummary';
        details.append(node('summary', '', `Eliminated players (${result.eliminated.length})`));
        const list = node('ul', '');
        result.eliminated.forEach(p => list.append(node('li', '', `${p.username} (${p.platform}) - ${p.answer === null ? 'no answer' : `answer ${p.answer + 1}`}`)));
        details.append(list);
        $('result').after(details);
      }
      if (result.passedPlayers?.length) {
        const group = node('section', 'passed-summary'); group.id = 'passedSummary';
        group.append(node('p','compact-passed',`Passed (${result.passedPlayers.length}): ${result.passedPlayers.slice(0,2).map(p=>p.username).join(' · ')}${result.passedPlayers.length>2?' · +'+(result.passedPlayers.length-2)+' more':''}`));
        group.append(node('h3', '', 'Passed'), node('p', '', 'Used a pass to survive this question'));
        const players = node('div', 'passed-players');
        for (const p of result.passedPlayers) {
          const card = node('div', 'passed-player');
          card.append(portrait(p), node('strong', '', p.username));
          players.append(card);
        }
        group.append(players); $('result').after(group);
      }
      const podium=node('div','speed-podium');podium.id='speedPodium';
      if(result.podium?.length) {podium.append(node('strong','','FASTEST CORRECT'));const places=node('div','speed-places');for(const p of result.podium){const card=node('div','speed-place place-'+p.rank);card.append(node('b','',String(p.rank)),portrait(p),node('span','',p.username),node('strong','', '+'+p.points+' pts'));places.append(card);}podium.append(places);$('result').after(podium);}
      animationRunning = true;
      stageTimer = setTimeout(() => showEliminations(g), 3500);
    } else {
      $('result').textContent = g.phase === 'lobby' ? 'Type in chat to enter. Answer 1–4 or type pass to use a lifeline.' : 'Answer 1–4 OR type pass. Your first choice locks.';
    }
  }
  updateControls(g);
}
if (!globalThis.QUIZ_PREVIEW) {
  const events = new EventSource('/quiz/events');
  let lastRevision = -1;
  events.addEventListener('quiz-state', event => {
    const state = JSON.parse(event.data);
    if (state.revision < lastRevision) return;
    lastRevision = state.revision; render(state); if ($('error')) $('error').textContent = '';
  });
  events.onopen = () => { lastRevision = -1; };
  events.onerror = () => { if ($('error')) $('error').textContent = 'Reconnecting to the game…'; };
}
setInterval(() => { if (game) updateStatus(game); }, 250);
// The event stream sends an initial state and recovers on reconnect.
