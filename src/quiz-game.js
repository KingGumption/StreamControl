const portraits = require('./voter-portraits');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');
const { controlVersion } = require('./game-control');
const { addEngagementEvent, getQuizWinCount } = require('./db');
const { resolveTwitchAvatar } = require('./avatar-resolver');
const { loadQuestionHistory, saveQuestionHistory } = require('./quiz-question-history');
const QUESTIONS = require('./quiz-questions.json');
const CATEGORY_LABELS = { logos: 'Franchise logos', characters: 'Game characters', posters: 'Movie posters', actors: 'Guess the actor', descriptions: 'Game descriptions', locations: 'Game locations', horror: 'Horror trivia', items: 'Weapons and items', villains: 'Game villains', movies: 'Guess the movie', 'film-roles': 'Actors and roles', tv: 'TV and animation', 'game-lore': 'Gaming trivia', general: 'General knowledge' };
function shuffle(items) { const result = [...items]; for (let i = result.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [result[i], result[j]] = [result[j], result[i]]; } return result; }
function shuffleOptions(q) { const options = shuffle(q.options.map((text,i) => ({text,correct:i===q.answer}))); return {...q,options:options.map(o=>o.text),answer:options.findIndex(o=>o.correct)}; }
class QuizGame {
  constructor({ recordEvent = () => {}, now = Date.now, schedule = setTimeout, cancel = clearTimeout, questions = QUESTIONS, resolveAvatar = null, getWins = () => 0, loadHistory = null, saveHistory = () => {}, passBank = null, audioStore = null } = {}) {
    Object.assign(this, { recordEvent, now, schedule, cancel, questions, resolveAvatar, getWins, loadHistory, saveHistory, passBank, audioStore });
    this.audio = audioStore?.load() || {muted:false,volume:0.35};
    this.history = [];
    this.events = new EventEmitter(); this.events.setMaxListeners(100);
    this.revision = 0;
    const counts = new Map();
    for (const q of questions) { const id = q.category || 'general'; counts.set(id,(counts.get(id)||0)+1); }
    this.catalogue = [...counts].map(([id,count]) => ({id,label:CATEGORY_LABELS[id] || id,count}));
    this.phase = 'idle'; this.players = new Map(); this.round = 0; this.count = 10;
  }
  track(eventType, player, metadata = {}) {
    const question=this.deck?.[this.round-1];
    this.recordEvent({ tool: 'elimination_quiz', eventType, correlationId: this.id, platform: player?.platform || 'admin', userId: player?.id, username: player?.username, metadata: { round: this.round, category: question?.category, questionId:question?.id || question?.text, difficulty:question?.difficulty, suddenDeath: this.round>this.count, ...metadata } });
  }
  open({ questionCount = 10, answerSeconds = 20, categories } = {}) {
    if (['lobby', 'question', 'reveal'].includes(this.phase)) throw new Error('Stop the current quiz before opening another lobby.');
    if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > Math.min(15,this.questions.length)) throw new Error(`Question count must be 1–${Math.min(15,this.questions.length)}.`);
    if (!Number.isInteger(answerSeconds) || answerSeconds < 5 || answerSeconds > 120) throw new Error('Answer time must be 5–120 seconds.');
    const known = [...new Set(this.questions.map(q => q.category || 'general'))];
    const selected = categories === undefined ? known : categories;
    if (!Array.isArray(selected) || !selected.length || selected.some(c => !known.includes(c))) throw new Error('Select at least one valid quiz category.');
    const pool = this.questions.filter(q => selected.includes(q.category || 'general'));
    if (pool.length < questionCount) throw new Error(`Selected categories have ${pool.length} questions. Reduce the question count or select more categories.`);
    const knownIds = new Set(this.questions.map(q=>q.id || q.text));
    this.history = [...new Set((this.loadHistory?.() || this.history).filter(id=>knownIds.has(id)))];
    const recency = new Map(this.history.map((id,i)=>[id,i]));
    this.historyRank = q => recency.get(q.id || q.text) ?? -1;
    const available = shuffle(pool), chosen = [];
    const min = Math.min(...pool.map(q=>q.difficulty)), max = Math.max(...pool.map(q=>q.difficulty));
    for(let i=0;i<questionCount;i++) {
      const target = questionCount === 1 ? min : min + i*(max-min)/(questionCount-1);
      let best = 0;
      for(let j=1;j<available.length;j++) {
        const rank = this.historyRank(available[j]) - this.historyRank(available[best]);
        if(rank<0 || (rank===0 && Math.abs(available[j].difficulty-target)<Math.abs(available[best].difficulty-target))) best=j;
      }
      chosen.push(available.splice(best,1)[0]);
    }
    chosen.sort((a,b)=>Number(this.historyRank(a)>=0)-Number(this.historyRank(b)>=0)||a.difficulty-b.difficulty);
    this.selectedCategories = [...new Set(selected)]; this.questionPool = pool;
    this.reserve = shuffle(available).sort((a,b)=>this.historyRank(a)-this.historyRank(b)||b.difficulty-a.difficulty);
    this.id = crypto.randomUUID(); this.count = questionCount; this.answerSeconds = answerSeconds;
    this.deck = chosen.map(shuffleOptions);
    this.lobbyEndsAt=null; this.speedChampion = null; this.submissionSequence = 0; this.acceptUntil = null; this.nextQuestionAt = null; this.roundResult = null; this.outcome = null; this.players.clear(); this.round = 0; this.phase = 'lobby'; this.deadline = null; this.track('lobby_opened'); return this.getState();
  }
  launch({lobbySeconds=30,...options}={}) {
    if(!Number.isInteger(lobbySeconds)||lobbySeconds<5||lobbySeconds>300)throw Error('Joining time must be 5–300 seconds.');
    this.lobbyNotice=null;this.open(options);this.lobbySeconds=lobbySeconds;this.lobbyEndsAt=this.now()+lobbySeconds*1000;
    this.timer=this.schedule(()=>{if(this.phase!=='lobby')return;if(!this.players.size){this.stop();this.lobbyNotice='Quiz cancelled: nobody joined.';this.publish();return;}this.next();},lobbySeconds*1000);this.timer?.unref?.();this.publish();return this.getState();
  }
  next() {
    if (this.phase === 'question') { this.resolve(); return this.getState(); }
    if (!['lobby', 'reveal'].includes(this.phase)) throw new Error('Open a lobby first.');
    if (!this.players.size) throw new Error('At least one player must join first.');
    if (this.phase === 'lobby') this.track('game_started', null, { players: this.players.size, questionCount: this.count, answerSeconds:this.answerSeconds, categories:this.selectedCategories });
    this.cancel(this.timer); this.nextQuestionAt = null;
    if (this.round >= this.count) this.deck.push(this.suddenDeathQuestion());
    this.lobbyEndsAt=null; this.roundResult = null; this.round++; this.phase = 'question'; this.players.forEach(p => { p.answer = null; p.passed = false; p.responseMs = null; p.answerOrder = null; });
    const shown = this.deck[this.round-1];
    const questionId = shown.id || shown.text;
    this.history = this.history.filter(id=>id!==questionId); this.history.push(questionId);
    this.saveHistory([...this.history]);
    this.questionStartedAt = this.now();
    this.deadline = this.questionStartedAt + this.answerSeconds * 1000;
    this.acceptUntil = this.deadline + 2000;
    this.track('question_started', null, { questionText:shown.text, questionImage:shown.image || null, options:shown.options, players:this.survivors().length, answerSeconds:this.answerSeconds });
    this.timer = this.schedule(() => this.resolve(), this.answerSeconds * 1000 + 2000); this.timer?.unref?.();
    return this.getState();
  }
  resolve() {
    if (this.phase !== 'question') return;
    this.cancel(this.timer); this.deadline = null; this.acceptUntil = null;
    const q = this.deck[this.round - 1];
    const answerCounts = [0, 0, 0, 0], eliminated = [], milestones = [], passedPlayers = [];
    const podium = this.survivors().filter(p => !p.passed && p.answer === q.answer)
      .sort((a,b) => a.answerOrder - b.answerOrder).slice(0,3).map((p,i) => {
        const points = 3-i; p.speedPoints += points; if(i===0)p.firstPlaces++;
        p.speedResponseTotal += p.responseMs;
        return {username:p.username,platform:p.platform,profileImageUrl:p.profileImageUrl,points,rank:i+1,responseMs:p.responseMs};
      });
    let missed = 0, passed = 0, winnerRunEnded = false;
    const lastPlayer = this.survivors().length === 1;
    for (const p of this.players.values()) if (p.alive) {
      if (p.passed) {
        passed++;
        passedPlayers.push({username:p.username,platform:p.platform,profileImageUrl:p.profileImageUrl});
        this.track('pass_result',p); continue;
      }
      if (p.answer === null) missed++;
      else answerCounts[p.answer]++;
      const correct = p.answer === q.answer;
      if (correct) {
        p.correctAnswers++;
        if(p.correctAnswers%5===0) milestones.push({username:p.username,platform:p.platform,profileImageUrl:p.profileImageUrl,correctAnswers:p.correctAnswers});
      }
      this.track('answer_result', p, { correct, missed: p.answer === null });
      if (!correct && lastPlayer) {
        winnerRunEnded = true;
        this.track('winner_run_completed', p, { missed: p.answer === null });
      } else if (!correct) {
        p.alive = false;
        eliminated.push({ username: p.username, platform: p.platform, profileImageUrl: p.profileImageUrl, correctAnswers: p.correctAnswers, answer: p.answer });
        this.track('player_eliminated', p);
      }
    }
    const voterRows = answerCounts.map((_,i) => [...this.players.values()].filter(p=>p.answer===i)
      .sort((a,b)=>a.answerOrder-b.answerOrder).slice(-portraits.limit).map(portraits.portrait));
    this.roundResult = { voterRows, answerCounts, missed, passed, passedPlayers, podium, eliminated, winnerRunEnded, milestones };
    this.track('round_completed', null, { survivors: this.survivors().length, answerCounts, correctAnswer:q.answer, missed, eliminated: eliminated.length });
    this.phase = this.survivors().length === 0 || winnerRunEnded ? 'completed' : 'reveal';
    if (this.phase === 'reveal') {
      const revealMs = 3500 + Math.ceil(eliminated.length / 4) * 3200 + 1500;
      this.nextQuestionAt = this.now() + revealMs;
      this.timer = this.schedule(() => { if (this.phase === 'reveal') this.next(); }, revealMs);
      this.timer?.unref?.();
    }
    if (this.phase === 'completed') {
      this.outcome = this.survivors().length ? 'victory' : 'defeat';
      this.survivors().forEach(p => {
        p.totalWins++;
        this.track('player_won', p, { correctAnswers: p.correctAnswers, totalWins: p.totalWins });
      });
      const ranked = [...this.players.values()].filter(p=>p.speedPoints>0).sort((a,b)=>
        b.speedPoints-a.speedPoints || b.firstPlaces-a.firstPlaces || a.speedResponseTotal-b.speedResponseTotal || a.joinOrder-b.joinOrder);
      const champion = ranked[0];
      this.speedChampion = champion ? {username:champion.username,platform:champion.platform,profileImageUrl:champion.profileImageUrl,speedPoints:champion.speedPoints} : null;
      const rewarded = new Set([...this.survivors(), ...(champion ? [champion] : [])]);
      for(const p of rewarded) {
        p.savedBonus = this.passBank ? this.passBank.award(this.id,p.platform,p.id) : 1;
        this.track('bonus_pass_awarded',p,{savedBonus:p.savedBonus,winner:p.alive,speedChampion:p===champion});
      }
      this.track('game_completed', null, { winners: this.survivors().length, players: this.players.size, outcome: this.outcome });
    }
  }
  stop() { this.lobbyEndsAt=null; this.cancel(this.timer); this.nextQuestionAt = null; if (['lobby','question','reveal'].includes(this.phase)) this.track('game_stopped'); this.phase = 'idle'; this.deadline = null; this.acceptUntil = null; return this.getState(); }
  survivors() { return [...this.players.values()].filter(p => p.alive); }
  handleChatEvent(event) {
    const match = String(event.text || '').trim().match(/^(?:!(join)|(pass|[1-4])|!quiz\s+(join|[a-d1-4]))$/i);
    if (!match || !['lobby', 'question', 'reveal'].includes(this.phase)) return false;
    const platform = String(event.platform || '').toLowerCase(), id = String(event.user?.id || '');
    if (!['twitch','youtube','tiktok'].includes(platform) || !id) return true;
    const key = `${platform}:${id}`, value = (match[1] || match[2] || match[3]).toLowerCase();
    if (value === 'join') {
      if (this.phase === 'lobby' && !this.players.has(key)) {
        const p = { platform, id, username: event.user.displayName || event.user.username || id, profileImageUrl: safeProfileImage(event.user.profileImageUrl), correctAnswers: 0, totalWins: this.getWins(platform, id), alive: true, answer: null, passed:false, freePass:1, bonusPass:this.passBank?.balance(platform,id) || 0, speedPoints:0, firstPlaces:0, speedResponseTotal:0, joinOrder:this.players.size };
        this.players.set(key, p); this.track('player_joined', p);
        if (!p.profileImageUrl && platform === 'twitch' && this.resolveAvatar) {
          Promise.resolve().then(() => this.resolveAvatar(event.user.username || p.username)).then(url => { p.profileImageUrl = safeProfileImage(url); this.publish(); }).catch(() => {});
        }
      }
      return true;
    }
    if (this.phase === 'question' && this.now() >= this.acceptUntil) this.resolve();
    const p = this.players.get(key);
    if (this.phase !== 'question' || !p?.alive || p.answer !== null || p.passed) return true;
    if(value === 'pass') {
      if(p.freePass) p.freePass=0;
      else if(p.bonusPass && (!this.passBank || this.passBank.spend(platform,id))) p.bonusPass=0;
      else return true;
      p.passed=true; this.track('pass_used',p,{remaining:p.freePass+p.bonusPass}); return true;
    }
    if(!p.profileImageUrl)p.profileImageUrl=safeProfileImage(event.user.profileImageUrl);
    p.responseMs=Math.max(0,this.now()-this.questionStartedAt); p.answerOrder=++this.submissionSequence;
    p.answer = /[1-4]/.test(value) ? Number(value) - 1 : value.charCodeAt(0) - 97;
    this.track('answer_submitted', p, { responseMs:p.responseMs,inGrace:this.now()>=this.deadline }); return true;
  }
  suddenDeathQuestion() {
    if (!this.reserve.length) {
      this.reserve = shuffle(this.questionPool).sort((a,b)=>b.difficulty-a.difficulty);
      const last = this.deck[this.deck.length-1];
      if (this.reserve.length > 1 && (this.reserve[0].id || this.reserve[0].text) === (last.id || last.text)) this.reserve.push(this.reserve.shift());
    }
    return shuffleOptions(this.reserve.shift());
  }
  setAudio({muted,volume}) {
    if(typeof muted!=='boolean' || typeof volume!=='number' || !Number.isFinite(volume) || volume<0 || volume>1) throw Error('Choose mute and a volume between 0 and 1.');
    this.audioStore?.save({muted,volume}); this.audio={muted,volume}; this.publish(); return this.getState();
  }
  getCatalog() {
    return this.catalogue;
  }
  getState() {
    const q = this.round ? this.deck?.[this.round - 1] : null;
    const state = { lobbyNotice:this.lobbyNotice||null,lobbyEndsAt:this.lobbyEndsAt||null, audio:this.audio, graceMs:2000, acceptUntil:this.acceptUntil || null, speedChampion:this.phase==='completed'?this.speedChampion:null, revision: this.revision, answerSeconds: this.answerSeconds, answered: this.phase === 'question' ? this.survivors().filter(p=>p.answer!==null || p.passed).length : null, categories: this.getCatalog(), selectedCategories: this.selectedCategories || this.getCatalog().map(c=>c.id), nextQuestionAt: this.nextQuestionAt || null, suddenDeath: this.round > this.count, solo: this.players.size === 1, roster: [...this.players.values()].map(({username, platform, profileImageUrl, freePass, bonusPass, alive}) => ({username, platform, profileImageUrl, passes:freePass+bonusPass,alive})), gameId: this.id || null, outcome: this.phase === 'completed' ? this.outcome : null, roundResult: ['reveal', 'completed'].includes(this.phase) ? this.roundResult : null, phase: this.phase, round: this.round, questionCount: this.count, maxQuestions: Math.min(15,this.questions.length), deadline: this.deadline, players: this.players.size, survivors: this.survivors().length,
      question: q && this.phase !== 'idle' ? { text: q.text, options: q.options, difficulty: q.difficulty, category: q.category || 'general', ...(q.image ? { image: { url: `/assets/quiz-media/${q.image.file}`, crop: q.image.crop || [0,0,1,1], aspect: q.image.aspect } } : {}), ...(['reveal','completed'].includes(this.phase) ? { answer: q.answer } : {}) } : null,
      winners: this.phase === 'completed' ? this.survivors().map(({ username, platform, profileImageUrl, correctAnswers, totalWins }) => ({ username, platform, profileImageUrl, correctAnswers, totalWins })) : [] };
    state.controlVersion = controlVersion(state);
    return state;
  }
  subscribe(listener) { this.events.on('state',listener); return () => this.events.off('state',listener); }
  publish() {
    this.revision++;
    if (!this.events.listenerCount('state') || this.publishTimer) return;
    this.publishTimer = setTimeout(() => { this.publishTimer = null; this.events.emit('state',this.getState()); },30);
    this.publishTimer.unref?.();
  }
}
for (const name of ['open','next','resolve','stop','handleChatEvent']) {
  const original = QuizGame.prototype[name];
  QuizGame.prototype[name] = function (...args) { const result = original.apply(this,args); if (result !== false) this.publish(); return result; };
}
function safeProfileImage(value) {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''; } catch { return ''; }
}
module.exports = { QuizGame, quizGame: new QuizGame({ recordEvent: addEngagementEvent, resolveAvatar: resolveTwitchAvatar, getWins: getQuizWinCount, loadHistory: loadQuestionHistory, saveHistory: saveQuestionHistory, passBank: require('./quiz-pass-bank'), audioStore:{load:()=>require('./db').getConfigValue('quiz_audio',{muted:false,volume:0.35}),save:value=>require('./db').setConfigValue('quiz_audio',value)} }) };
