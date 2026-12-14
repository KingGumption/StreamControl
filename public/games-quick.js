const $=id=>document.getElementById(id);let state, ready=false, busy=false, refreshVersion=0;
async function api(path,body){const r=await fetch('/admin/'+path,body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(r.status===401){location.assign('/admin/login?returnTo='+encodeURIComponent(location.pathname+location.search));throw Error('Please sign in.');}const d=await r.json();if(!r.ok)throw Error(d.error||'Request failed');return d;}
function canControl(){return state&&(state.user.role==='owner'||state.controlEnabled);}
async function run(fn,confirmation='Saved.') {
  if(busy) return;
  busy=true;
  refreshVersion++;
  buttons();
  try {
    await fn();
    $('message').textContent=confirmation;
  } catch(error) {
    $('message').textContent=error.message;
  } finally {
    try { await refresh(); } catch(error) { offline(error); }
    busy=false;
    buttons();
  }
}
function buttons() {
  const enabled=canControl() && !busy;
  const selection=$('presetGame').value;
  const game=state?.catalog.find(item=>item.id===selection);
  $('presetGame').disabled=!state || busy;
  document.querySelectorAll('#fields input,#fields select').forEach(input=>input.disabled=!enabled);
  $('takeAir').disabled=!enabled || !game || Boolean(state?.active);
  $('takeCorner').hidden=!game?.supportsCorner;
  $('takeCorner').disabled=!game?.supportsCorner||$('takeAir').disabled;
  $('takeAir').textContent=game?.supportsCorner?'Launch full board':selection==='quiz'?'Open quiz lobby':game?'Launch '+game.name:'Launch game';
  const activeName=state?.catalog.find(item=>item.id===state.active)?.name;
  const hint=game && activeName && state.active!==selection?'Take '+activeName+' off the overlay before launching '+game.name+'.':'';
  $('launchHint').textContent=hint;
  $('launchHint').hidden=!hint;
  const restart=selection==='boss'&&$('preset').elements.opponent?.value==='new-campaign';
  $('savePreset').disabled=!enabled || !game || restart;
  if($('resetWarning')){
    $('resetWarning').hidden=!restart;
    if(!restart || state.active)$('confirmReset').checked=false;
    if(restart){
      $('takeAir').textContent='Reset and start Chapter 1';
      if(!$('confirmReset').checked)$('takeAir').disabled=true;
    }
  }
  const live=state?.active;
  const phase=state?.audience?.phase || (live==='quiz'?state.quiz.phase:live==='hill'?state.hill.phase:state?.arcade.phase);
  const lobby=live==='quiz' && phase==='lobby';
  $('start').hidden=!lobby;
  $('start').disabled=!enabled || !lobby || !state.quiz.players;
  $('start').textContent='Start first question';
  $('stop').hidden=!live;
  $('stop').disabled=!enabled || !live;
  $('stop').textContent=phase==='completed'?'Clear results from overlay':'Take game off overlay';
  const nextLabel=live==='hill'?{topic:'Close topic vote',battle:'Close battle vote',champion:'Start next game'}[phase]:
    live==='quiz'?{question:'Close answers and reveal',reveal:'Start next question'}[phase]:
    {question:'Reveal round result',reveal:'Start next round'}[phase];
  $('next').hidden=Boolean(state?.audience) || !live || !nextLabel;
  $('next').disabled=!enabled || !live || !nextLabel;
  if(nextLabel) $('next').textContent=nextLabel;
  audienceControls(enabled);
  const room=$('roomControls'),arc=state?.arcade;
  room.replaceChildren();
  if(live==='boss'&&arc?.phase==='question'&&arc.campaign?.scene==='map'){
    [...arc.campaign.rooms.map(r=>r.name+' · '+r.reward),'Boss gate'].forEach((name,i)=>{
      const b=document.createElement('button');b.type='button';b.textContent=name;
      b.disabled=!enabled||arc.campaign.locked[i];
      b.onclick=()=>run(()=>api('games/action',{game:'boss',action:'room',values:{room:i,round:arc.round}}),'Room selected.');
      room.append(b);
    });
  }
  for(const id of ['mods','createToken','revokeToken']) $(id).disabled=busy || state?.user.role!=='owner';
}
let controlSignature='';
function audienceControls(enabled){
  const game=state?.audience, holder=$('audienceControls');
  const signature=JSON.stringify([state?.active,game?.turn,game?.actions,game?.defenceCandidates,Boolean(enabled)]);
  if(signature===controlSignature)return;
  controlSignature=signature;holder.replaceChildren();
  if(!game)return;
  const gameId=state.active;
  const issue=(id,values={})=>run(()=>api('games/action',{action:id,game:gameId,values:{...values,turn:game.turn}}),'Game updated.');
  const group=document.createElement('div');group.className='actions';
  for(const {id,label} of game.actions){
    const button=document.createElement('button');button.type='button';button.textContent=label;
    button.disabled=!enabled;button.onclick=()=>issue(id);group.append(button);
  }
  holder.append(group);
  if(game.phase==='defence'&&game.defenceCandidates?.length){
    const heading=document.createElement('h3');heading.textContent='Choose a defence to show on stream';holder.append(heading);
    for(const candidate of game.defenceCandidates){
      const button=document.createElement('button');button.type='button';button.disabled=!enabled;
      button.textContent=candidate.text;button.onclick=()=>issue('select-defence',{defenceId:candidate.id});holder.append(button);
    }
  }
}
function offline(error) {
  state=null;
  $('status').textContent='Game controls unavailable. Reconnecting…';
  $('message').textContent=error.message;
  buttons();
}
function field(name,title,value,min,max) {
  const label=document.createElement('label');
  label.textContent=title;
  const input=document.createElement('input');
  Object.assign(input,{name,type:'number',min,max,value,required:true});
  const range=document.createElement('small');
  range.textContent=min+'–'+max;
  label.append(input,range);
  return label;
}

function fields() {
  const id=$('presetGame').value, preset=state.presets[id]||{}, holder=$('fields');
  holder.replaceChildren();
  const advice={
    quiz:'Open the lobby and let chat join with !join. Questions run automatically. The survivor keeps playing until a miss.',
    hill:'Vote 1 or 2. The winner stays on. Stop after the crown to prevent another tournament.',
    boss:'Chat votes 1, 2 or 3. Block a heavy hit to stun the boss and power up your next attack.',
    higher:'Ace is low. Each correct call is worth one point. Watch the leaders between draws.',
    split:'Only the smaller side earns a point. Ballots stay hidden until the reveal.',
    number:'One guess per viewer per round. The range narrows until someone finds the number or time runs out.',
    escape:'Read the room clue aloud. Chat chooses the route and earns a key for each safe room.',
    snacks:'Chat picks Britain or the world. The team with the most round wins takes the title.',
    rival:'Follow the jewel. Chat votes 1, 2 or 3 for the final cup. Win two rounds to beat the rival. Runs automatically.',
    word:'Chat sends five-letter words. The leading word goes on the board. Faster solves earn more points.',
    heist:'Bank 500 in three stops. Chat picks 1 for 100 or 2 for a 50/50 shot at 300. Runs automatically.'
  };
  if(advice[id]){const help=document.createElement('p');help.textContent=advice[id];help.style.gridColumn='1 / -1';holder.append(help)}
  if(!id)return;
  if(id==='word'){
    holder.append(field('rounds','Vaults to crack',preset.rounds??3,1,10),
      field('seconds','Seconds per guess vote',preset.seconds??25,10,60));
  }else if(id==='quiz'){
    holder.append(
      field('questionCount','Questions',preset.questionCount??10,1,15),
      field('answerSeconds','Seconds to answer',preset.answerSeconds??20,5,120),
      field('lobbySeconds','Seconds to join',preset.lobbySeconds??30,5,300)
    );
  }else if(id==='hill'){
    const label=document.createElement('label'), select=document.createElement('select');
    label.textContent='Topic category';
    select.name='category';
    select.add(new Option('All topics','all'));
    for(const category of state.hillCategories)select.add(new Option(category[0].toUpperCase()+category.slice(1),category));
    select.value=preset.category||'all';
    label.append(select);
    holder.append(label);
  }else if(id==='heist'||id==='rival'){
    holder.append(field('seconds','Seconds for chat to respond',preset.seconds??20,10,60));
  }else if(id==='boss'){
    const picks=document.createElement('fieldset');
    picks.style.gridColumn='1 / -1';
    const title=document.createElement('legend');title.textContent='Choose your boss';picks.append(title);
    for(const [key,name] of [['campaign','Campaign · Start / resume'],['new-campaign','Start new campaign'],['pumpkin','Pumpkin King'],['frost','Frost Wyrm'],['golem','Candy Golem'],['regent','Hollow Regent'],['random','Surprise me']]){
      if(key==='new-campaign'&&state.user.role!=='owner')continue;
      const label=document.createElement('label'),input=document.createElement('input');
      input.type='radio';input.value=key;input.name='opponent';input.checked=key===(preset.opponent||'campaign');
      input.style.width='auto';label.style.cssText='display:inline-flex;align-items:center;gap:6px;margin:8px;cursor:pointer';
      label.append(input,name);picks.append(label);
    }
    const warning=document.createElement('div');
    warning.id='resetWarning';warning.hidden=true;
    const confirm=document.createElement('input');
    confirm.type='checkbox';confirm.id='confirmReset';confirm.style.width='auto';
    const label=document.createElement('label');
    label.append(confirm,' Replace my saved campaign. Clear rooms, items, blessings and scores. Keep any earned crown.');
    warning.append(label);picks.append(warning);
    picks.addEventListener('change',buttons);
    holder.append(picks);
    const note=document.createElement('p');
    const mode=document.createElement('select');mode.name='difficulty';
    for(const name of ['Normal','Story','Nightmare','Endless'])mode.add(new Option(name,name.toLowerCase()));
    mode.value=preset.difficulty||'normal';
    const modes=document.createElement('label');modes.append('Difficulty · new runs',mode);
    holder.append(modes);
    note.style.gridColumn='1 / -1';
    note.textContent='Resume keeps your difficulty. Nightmare and Endless reset on defeat. Vote for a room with 1 or 2, or 3 for the boss.';
    const timing=document.createElement('details');
    timing.style.gridColumn='1 / -1';
    const summary=document.createElement('summary');summary.textContent='Vote timers · seconds';
    timing.append(summary,field('roomSeconds','Rooms and blessings',preset.roomSeconds??15,10,60),
      field('seconds','Combat',preset.seconds??18,10,60),field('criticalSeconds','Danger and ultimate',preset.criticalSeconds??25,10,60),
      field('rallySeconds','Last stand',preset.rallySeconds??10,7,60));
    holder.append(timing,note);
  }else{
    holder.append(
      field('rounds','Rounds',preset.rounds??(id==='number'?7:5),3,10),
      field('seconds','Seconds per round',preset.seconds??20,10,60)
    );
  }
}
function overlays(){if(state?.user.role!=='owner'){ $('links').replaceChildren();return; }const params=new URLSearchParams();if($('theme').value)params.set('theme',$('theme').value);params.set('volume',$('overlayVolume').value);params.set('music',$('bossMusic').value);if($('overlayMuted').checked)params.set('muted','1');const suffix='?'+params.toString();$('links').replaceChildren(...[['Full board','/games/full'],['Gameplay corner','/games/corner'],['All Games (combined)','/games'],['Polaroid','/polaroid'],['Songs','/overlay']].map(([name,path])=>{const a=document.createElement('a');a.textContent=name;a.href=path+suffix;a.target='_blank';return a;}));}
async function refresh(){
 const version=++refreshVersion;
 const latest=await api('games/state');
 if(version!==refreshVersion) return;
 state=latest;
 $('owner').hidden=state.user.role!=='owner';
 $('device').hidden=$('overlaySetup').hidden=state.user.role!=='owner';
 $('mods').checked=state.controlEnabled;
 if(!ready){
   const requested=new URLSearchParams(location.search).get('game');
   for(const game of state.catalog) $('presetGame').add(new Option(game.name,game.id));
   $('presetGame').value=state.catalog.some(game=>game.id===requested)?requested:state.active||'';
   ready=true;
   fields();
   overlays();
 }
 renderLive();
 buttons();
}
function renderLive(){
  const section=$('live');
  const setup=$('preset');
  if(state.active && section.nextElementSibling!==setup) setup.before(section);
  else if(!state.active && section.previousElementSibling!==$('message')) $('message').after(section);
  if(!state.active){
    $('liveHeading').textContent='Live controls';
    $('status').textContent=(state.quiz.lobbyNotice || 'No game on the overlay')+(!canControl()?' · View only':'');
    return;
  }
  const id=state.active;
  const placement=state.layout==='compact'?' · Gameplay corner':'';
  if(state.audience){
    const g=state.audience; $('liveHeading').textContent=g.title+placement;
    const seconds=g.endsAt?Math.max(0,Math.ceil((g.endsAt-Date.now())/1000))+'s remaining':'';
    if(id==='word'){
      const lead=g.candidates?.[0];
      $('status').textContent=['Vault '+g.round+' / '+g.rounds,
        g.phase==='guessing'?'Try '+(g.rows.length+1)+' / '+g.attemptLimit:(g.solved?'Cracked':'Sealed'),
        lead?'Leading guess: '+lead.word+' ('+lead.votes+')':null,
        'Crew score: '+g.score,seconds,canControl()?'':'View only'].filter(Boolean).join(' · ');
    }else{
      $('status').textContent=[g.prompt,g.consequence||g.result,g.quick&&g.phase==='challenge'?g.submitted+' votes locked':g.options?.map((v,i)=>(i+1)+'. '+v+' ('+(g.votes[i]||0)+')').join(' / '),g.pot!=null?'Crew pot: '+g.pot:null,g.sack!=null?g.rivalName+': '+g.sack+' · Chat: '+g.recovered:null,g.counterStatus,seconds,canControl()?'':'View only'].filter(Boolean).join(' · ');
    }
    return;
  }
  const g=id==='quiz'?state.quiz:id==='hill'?state.hill:state.arcade;
  const labels={lobby:'Lobby open',question:id==='quiz'?'Accepting answers':'Round in progress',reveal:'Showing results',completed:'Final results',topic:'Choosing a topic',battle:'Battle vote open',champion:'Champion on screen'};
  const parts=[labels[g.phase] || 'On the overlay'];
  if(id==='boss'&&g.campaign){
   parts.push(g.campaign.mode,g.campaign.single?'Single battle':'Chapter '+g.campaign.stage+' / 4',g.campaign.scene==='map'?'Let chat vote or choose a room below':g.campaign.scene);
  }
  if(g.round>0 && !['topic','lobby'].includes(g.phase)) parts.push((id==='quiz'?'Question ':'Round ')+g.round);
  if(Number.isInteger(g.players)) parts.push(g.players+' '+(g.players===1?'player':'players'));
  const deadline=id==='quiz'?{lobby:g.lobbyEndsAt,question:g.acceptUntil,reveal:g.nextQuestionAt}[g.phase]:
    g.phase==='completed'?null:id==='hill'?Date.parse(g.endsAt):g.endsAt;
  if(deadline) parts.push(Math.max(0,Math.ceil((deadline-Date.now())/1000))+'s remaining');
  if(g.phase==='lobby' && !g.players) parts.push('Waiting for a player to join');
  if(!canControl()) parts.push('View only');
  $('liveHeading').textContent=state.catalog.find(game=>game.id===id).name+placement;
  $('status').textContent=parts.join(' · ');
}
$('mods').onchange=()=>run(()=>api('moderators/handoff',{enabled:$('mods').checked}));for(const action of ['start','next','stop'])$(action).onclick=()=>{run(()=>api('games/action',{action,game:state.active}),{start:'Quiz started.',next:'Game advanced.',stop:'Game stopped.'}[action]);};
$('presetGame').onchange=()=>{
  const url=new URL(location.href);
  if($('presetGame').value) url.searchParams.set('game',$('presetGame').value);
  else url.searchParams.delete('game');
  history.replaceState(null,'',url);
  fields();
  buttons();
  $('message').textContent='';
};
$('preset').onsubmit=event=>{
  event.preventDefault();
  const game=$('presetGame').value;
  if(busy || !canControl() || !game || !event.target.reportValidity()) return;
  const values=Object.fromEntries(new FormData(event.target));
  if(game==='boss'&&values.opponent==='new-campaign'){
    if(state.active||state.user.role!=='owner'||event.submitter!==$('takeAir')||!$('confirmReset').checked)return;
    values.confirmReset=true;
    $('preset').elements.opponent.value='campaign';
    return run(()=>api('games/action',{action:'launch',game,values}),'New campaign started at Chapter 1.');
  }
  if(event.submitter===$('savePreset')){
    run(()=>api('games/preset',{game,values}),'Default settings saved.');
  }else if(!state.active){
    const selected=state.catalog.find(item=>item.id===game);
    const corner=event.submitter===$('takeCorner');
    if(corner&&!selected.supportsCorner)return;
    if(selected.supportsCorner)values.layout=corner?'compact':'full';
    const message=game==='quiz'?'Quiz lobby opened.':selected.name+' launched'+(corner?' in the gameplay corner':'')+'.';
    run(()=>api('games/action',{action:'launch',game,values}),message);
  }
};
$('theme').onchange=overlays;$('overlayMuted').onchange=overlays;$('overlayVolume').oninput=overlays;$('bossMusic').oninput=overlays;
$('createToken').onclick=()=>run(async()=>{$('token').textContent=(await api('games/device-token',{})).token;});$('revokeToken').onclick=()=>run(async()=>{await api('games/device-token/revoke',{});$('token').textContent='Key revoked.';});
refresh().catch(offline);
setInterval(()=>{if(!busy)refresh().catch(offline);},1500);
