(() => {
  'use strict';
  const get=id=>document.getElementById(id);
  const make=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
  const settings={quiz:['/admin/quiz','Quiz settings'],hill:['/admin/king-of-the-hill','Hill settings']};
  const copy={
    word:['Word puzzle · Corner play',"Crack the vault in six tries. Earlier solves score more points. Send a five-letter word. The most popular guess gets tested. Launch once. A clue appears after three misses."],
    heist:['Crew vote',"Bank 500 in three stops. Vote 1 for 100 or 2 for a 50/50 shot at 300. Banked loot stays safe. Runs automatically."],
    rival:['Seasonal challenge',"Follow the jewel under three moving cups. Vote 1, 2 or 3 for its final position. Win two rounds to beat the rival. Runs automatically."],
    quiz:['Elimination',"Survive the scholar’s elimination trial and claim a place on the winners board. Send !join in the lobby, then 1–4 or pass. Let the lobby count down. Answers stay hidden until the reveal."],
    hill:['Head to head',"Choose a topic and crown the last contender standing. Vote by number. The winner faces the next challenger. Launch once. The champion appears after the final duel."],
    escape:['Co-operative',"Find enough keys to escape the haunted house before the last room. Read the clue and vote 1 or 2 for the safer route. The majority leads the party. Watch the key counter."],
    higher:['Card game · Corner play',"Read the raven’s deck and finish top of the leaderboard. Type 1 for higher or 2 for lower. Each correct call earns a point. Ace is low. Equal ranks are redrawn automatically."],
    split:['Minority vote · Corner play',"Outguess the crowd to earn a point on the smaller side. Vote 1 or 2. Ties and unanimous votes score nothing. Let chat bluff. Votes stay hidden until the reveal."],
    boss:['Co-operative',"Campaign or single battle. Chat chooses rooms, collects loot and earns upgrades on the way to the Hollow Regent. Type 1, 2 or 3."],
    number:['Guessing game · Corner play',"Beat the detective to the secret number and get your name on the reveal. Send one number inside the range each round. The range shrinks after a miss. A correct guess ends the hunt."],
    snacks:['Head to head',"Settle the snack rivalry between Britain and the world. Type 1 for Britain or 2 for the world. Win the most rounds. Launch and let the matchups roll. The scoreboard keeps the tally."]
  };
  const route=id=>'/admin/games/quick?game='+encodeURIComponent(id);
  const art={heist:'map',rival:'bridge',quiz:'scholar',hill:'summit',escape:'door',higher:'dealer',split:'duel',boss:'sky',number:'dial',snacks:'shop',word:'vault'};
  function label(tile,game,current,writable){
    tile.card.dataset.current=String(current);tile.badge.hidden=!current;
    tile.open.textContent=!writable?'View settings':current?'Open game controls':'Prepare game';
    tile.open.setAttribute('aria-label',(!writable?'View settings for ':current?'Open game controls for ':'Prepare ')+game);
  }
  let tiles=new Map(), signature='',busy=false;
  function rebuild(catalog){
    const cards=[];tiles=new Map();
    for(const game of catalog){
      const card=make('article','','game-card'),type=make('div',game.variant||copy[game.id]?.[0]||'Chat game','game-type'),badge=make('span','On overlay','on-air');
      badge.hidden=true;type.append(badge);
      const actions=make('div','','game-actions'),open=make('a','Prepare game','prepare');
      open.href=route(game.id);open.setAttribute('aria-label','Prepare '+game.name);actions.append(open);
      const extra=settings[game.id];
      if(extra){const a=make('a',extra[1],'game-settings');a.href=extra[0];actions.append(a);}
      const head=make('div','','game-card-head'),titles=make('div');
      titles.append(type,make('h3',game.name));
      head.append(titles);
      if(art[game.id]){
        const image=make('img','','game-thumbnail');image.loading='lazy';image.alt='';image.src='/assets/story/ink/'+art[game.id]+'.webp';head.append(image);
      }
      card.append(head,make('p',copy[game.id]?.[1]||game.help||'','game-description'),actions);
      tiles.set(game.id,{card,open,badge,name:game.name});cards.push(card);
    }
    get('games').replaceChildren(...cards);get('catalogCount').textContent=catalog.length+' games';
  }
  async function load(){
    if(document.hidden||busy)return;
    busy=true;get('retryCatalog').disabled=true;
    try{
      const r=await fetch('/admin/games/state',{cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(r.status===401){location.assign('/admin/login?returnTo=%2Fadmin%2Fgames');return;}
      if(!r.ok)throw Error();const state=await r.json();
      if(!Array.isArray(state.catalog))throw Error();
      const sig=JSON.stringify(state.catalog);if(signature!==sig){rebuild(state.catalog);signature=sig;}
      const active=state.catalog.find(g=>g.id===state.active);
      get('airStatus').textContent=active?active.name+(state.layout==='compact'?' is in the gameplay corner':' is on the overlay'):'No game on the overlay';
      const writable=state.user?.role==='owner'||state.controlEnabled===true;
      get('libraryHint').textContent=writable?'Choose a game to review its settings. Nothing goes on air until you launch it.':'View game settings and check the current overlay. Your account cannot launch or change games right now.';
      get('activeLink').hidden=!active;
      if(active){get('activeLink').href=route(active.id);get('activeLink').textContent=writable?'Open current game controls':'View current game settings';}
      get('overlayLink').hidden=state.user?.role!=='owner';
      for(const game of state.catalog)label(tiles.get(game.id),game.name,game.id===active?.id,writable);
      get('gamesStatus').textContent=state.catalog.length?'':'No games available.';
      get('gamesStatus').hidden=Boolean(state.catalog.length);get('retryCatalog').hidden=true;
    }catch{get('gamesStatus').hidden=false;get('gamesStatus').textContent=tiles.size?'Could not refresh the overlay status. Retry to check which game is on the overlay.':'Could not load the game library.';get('airStatus').textContent='Status unavailable';get('activeLink').hidden=true;get('libraryHint').textContent='Choose a game to review its settings.';for(const t of tiles.values())label(t,t.name,false,false);get('retryCatalog').hidden=false;}
    finally{busy=false;get('retryCatalog').disabled=false;}
  }
  get('retryCatalog').addEventListener('click',load);document.addEventListener('visibilitychange',load);setInterval(load,15000);load();
})();
