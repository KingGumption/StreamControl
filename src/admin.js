const express = require('express');
const { registerCreditsFeed, creditsToken } = require('./polaroid/credits-feed');
const { streamEvents } = require('./sse');
const access = require('./moderator-access');
const {sections:workspaceSections,landing}=require('./workspace-access');
const workspacePage=require('./workspace-page');
const {gameLauncher,issueDeviceToken,validDeviceToken,revokeDeviceToken}=require('./game-launcher');
const {arcadeGames}=require('./arcade-games');
const metrics = require('./performance');
const path = require('node:path');
const { getLiveConfig, saveConfig } = require('./config');
const {
  DEFAULT_PERMISSION_PRESETS,
  sanitizeCommandPermissions,
} = require('./permissions');
const {
  archiveQuizValidationEvents,
  getAuditLog,
  upsertOverride,
  deleteOverride,
  addAuditLog,
  listOverrides,
  listSongRequests,
  getSongRequest,
  deleteSongRequest,
  getLastAcceptedSongRequest,
} = require('./db');
const { getConnectionStatuses } = require('./connection-status');
const { spotifyAuth } = require('./spotify-auth');
const { spotifyApi } = require('./spotify-api');
const { overlayEvents } = require('./overlay-events');
const { musicOverlay } = require('./music-overlay');
const { resolveTwitchAvatar } = require('./avatar-resolver');
const { hillGame } = require('./hill-game');
const { quizGame } = require('./quiz-game');
const { quizTestSessions } = require('./quiz-test-sessions');
const { polaroidRuntime } = require('./polaroid/runtime');
const analyticsService = require('./analytics-service');
const { appConfig } = require('./app-config');
const { createAdminAuth } = require('./admin-auth');
const {
  getRuntimeSettings,
  getSongOverlayStyle, setSongOverlayStyle, subscribeSongOverlayStyle,
  setAllowExplicitTracks,
  getDuplicateSongCooldownMinutes, setDuplicateSongCooldownMinutes,
  setSongRequestsEnabled,
  getHillGameTimings,
  setHillGameTimings,
  getHillGameRoundCount,
  setHillGameConfiguration,
} = require('./runtime-settings');

const quizAnalyticsBaseline = archiveQuizValidationEvents();
const app = express();
const router = express.Router();
const adminAuth = createAdminAuth(appConfig);
app.disable('x-powered-by');

const ROLE_OPTIONS = {
  twitch: ['broadcaster', 'moderator', 'vip', 'subscriber', 'follower', 'everyone'],
  youtube: ['broadcaster', 'moderator', 'member', 'subscriber', 'viewer', 'everyone'],
  tiktok: ['broadcaster', 'moderator', 'subscriber', 'fan-club', 'follower', 'everyone'],
};

app.use(/^\/admin\/content-coach\/analysis\/group\/[^/]+$/,express.json({limit:'1mb'}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  if (appConfig.mode === 'cloud') res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  if (req.path === '/admin' || req.path.startsWith('/admin/')) {
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
  }
  next();
});
app.get('/health', (req, res) => res.json({ ok: true, mode: appConfig.mode }));
registerCreditsFeed(app,{capturesDir:polaroidRuntime.capturesDir,token:creditsToken(appConfig.bridge.token,process.env.POLAROID_CREDITS_TOKEN)});
app.use((req, res, next) => {
  if (appConfig.mode !== 'local') return next();
  const host = req.hostname || req.headers.host || '';
  if (!['127.0.0.1', 'localhost', '::1', '[::1]'].includes(host)) {
    res.status(403).send('Forbidden');
    return;
  }
  next();
});
app.get('/admin/login', adminAuth.loginPage);
app.post('/admin/login', adminAuth.requireSameOrigin, (req,res,next) => adminAuth.login(req,res).catch(next));
app.post('/admin/logout', adminAuth.requireAuthentication, adminAuth.requireSameOrigin, adminAuth.logout);
app.use('/admin', adminAuth.requireAuthentication, adminAuth.requireSameOrigin, (req,res,next)=>{
  if(req.path==='/dashboard' && req.method==='GET' && req.identity.role==='games' && !req.identity.sections.includes('home'))return res.redirect(landing(req.identity));
  return adminAuth.requireCapability(req,res,next);
});


app.get(['/games','/games/full','/games/corner'],(req,res)=>res.sendFile(path.join(__dirname,'..','public','games-overlay.html')));
app.get('/games/state',(req,res)=>res.json(gameLauncher.overlayState()));
app.get('/games/events',(req,res)=>streamEvents(req,res,{name:'game-selection',subscribe:fn=>gameLauncher.subscribeOverlay(fn),initial:()=>gameLauncher.overlayState()}));
app.get('/word-vault',(_,res)=>res.sendFile(path.join(__dirname,'../public/word-vault.html')));
app.get('/arcade-corner',(_,res)=>res.sendFile(path.join(__dirname,'../public/arcade-corner.html')));
app.get('/audience-games',(_,res)=>res.sendFile(path.join(__dirname,'../public/audience-games.html')));
app.get('/audience-games/events',(req,res)=>streamEvents(req,res,{name:'audience-state',initial:()=>gameLauncher.audience.snapshot(),subscribe:fn=>gameLauncher.audience.subscribe(()=>fn(gameLauncher.audience.snapshot()))}));
app.get('/chat-games',(req,res)=>res.sendFile(path.join(__dirname,'..','public','chat-games.html')));
app.get('/chat-games/state',(req,res)=>res.json({ok:true,game:arcadeGames.getState()}));
app.get('/chat-games/events',(req,res)=>streamEvents(req,res,{name:'arcade-state',subscribe:fn=>arcadeGames.subscribe(fn),initial:()=>arcadeGames.getState()}));
app.post('/api/games/action',adminAuth.requireSameOrigin,(req,res)=>{
  const token=String(req.get('authorization')||'').replace(/^Bearer /,'');
  if(!validDeviceToken(token))return res.status(401).json({ok:false,error:'Game device token required.'});
  try{res.json({ok:true,...quickGameState(gameLauncher.action(req.body.action,req.body.game,{role:'device',id:'stream-deck'}))});}catch(e){res.status(409).json({ok:false,error:e.message});}
});
router.get('/games/quick',(req,res)=>workspacePage(res,'games-quick.html'));
function gameUser({username,role}) { return {username,role}; }
function quickGameState(s,canOperate=false) {
  // This dock operates games; it does not need contestant profiles, personal IDs,
  // the full roster, or arbitrary extra fields from persisted configuration.
  const pick=(object,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(object||{},k)).map(k=>[k,object[k]]));
  const catalog=s.catalog.map(g=>pick(g,['id','name','help','variant','supportsCorner']));
  const presets={};
  for(const {id,supportsCorner} of catalog) {
    const keys=id==='quiz'?['questionCount','answerSeconds','lobbySeconds']:id==='hill'?['category']:id==='boss'?['opponent','seconds','difficulty','roomSeconds','criticalSeconds','rallySeconds']:['heist','rival'].includes(id)?['seconds']:['rounds','seconds'];
    if(supportsCorner)keys.push('layout');
    if(Object.hasOwn(s.presets,id)) presets[id]=pick(s.presets[id],keys);
  }
  const audience=s.audience?{...s.audience}:null;
  if(audience) delete audience.voterRows;
  if(audience&&!canOperate)delete audience.defenceCandidates;
  return {active:s.active,layout:s.layout,audience,catalog,presets,hillCategories:s.hillCategories,
    quiz:pick(s.quiz,['phase','round','players','lobbyEndsAt','acceptUntil','nextQuestionAt','lobbyNotice']),
    hill:pick(s.hill,['phase','round','endsAt']),arcade:pick(s.arcade,['phase','round','endsAt','players','campaign'])};
}
router.get('/games/state',(req,res)=>res.json({ok:true,...quickGameState(gameLauncher.state(),req.identity.role==='owner'||access.controls(req.identity)),user:gameUser(req.identity),controlEnabled:access.controls(req.identity)}));
router.post('/games/action',(req,res)=>{try{res.json({ok:true,...quickGameState(gameLauncher.action(req.body.action,req.body.game,req.identity,req.body.values))});}catch(e){res.status(409).json({ok:false,error:e.message});}});
router.post('/games/preset',(req,res)=>{try{res.json({ok:true,preset:gameLauncher.savePreset(req.body.game,req.body.values||{})});}catch(e){res.status(400).json({ok:false,error:e.message});}});
router.post('/games/device-token',(req,res)=>res.json({ok:true,token:issueDeviceToken()}));
router.post('/games/device-token/revoke',(req,res)=>{revokeDeviceToken();res.json({ok:true});});
router.get('/games/session', (req,res) => res.json({ok:true,sections:req.identity.sections,songControls:req.identity.songControls,user:gameUser(req.identity),handoff:{enabled:access.controls(req.identity)}}));
router.get('/games/connections', (req,res) => {
  const connections = getConnectionStatuses();
  res.json({ok:true,connections:Object.fromEntries(['streamerbot','tikfinity','connector'].filter(key=>connections[key]).map(key=>[key,{connected:connections[key].state==='connected',state:connections[key].state}]))});
});
router.get('/moderators', (req,res) => workspacePage(res,'admin-moderators.html'));
// Workspace-wide operational summary. Never return source details, timestamps,
// Spotify identity/scopes, or private bridge metadata through this endpoint.
router.get('/workspace/connections', async (_req,res) => {
  const services=getConnectionStatuses();
  const connections=Object.fromEntries(['spotify','streamerbot','tikfinity','connector'].map(key=>{
    const value=services[key]?.state;
    return [key,{state:['connected','connecting','disconnected'].includes(value)?value:'unknown'}];
  }));
  const hub=require('./bridge-hub').bridgeHub;
  connections.spotifyApp={state:appConfig.mode==='local'?await require('./spotify-desktop').status():hub.connected?(hub.spotifyAppState||'unknown'):'unknown'};
  res.set('Cache-Control','no-store').json({ok:true,connections});
});
router.get('/workspace',(req,res)=>{const target=landing(req.identity);if(target!=='/admin/workspace')return res.redirect(target);return workspacePage(res,'workspace-empty.html');});
router.post('/moderators/:id/sections',(req,res)=>{
  try {access.setSections(req.params.id,req.body.sections,req.body.gameControl,req.body.songControls);res.json({ok:true});}
  catch(error){res.status(400).json({error:error.message});}
});
router.get('/moderators/state', (req,res) => res.json({ok:true,accounts:access.list(),sections:Object.entries(workspaceSections).map(([id,{label}])=>({id,label})),handoff:access.handoff(),audit:getAuditLog(100).filter(row=>['game-control','games-handoff'].includes(row.action)).slice(0,30)}));
router.post('/moderators/create', async (req,res) => {
  try { const user=await access.create(req.body.username,req.body.password); addAuditLog({action:'moderator-created',source:req.identity.id,details:user.username}); res.json({ok:true,user}); }
  catch(error){res.status(400).json({ok:false,error:error.code==='SQLITE_CONSTRAINT_UNIQUE'?'Username already exists.':error.message});}
});
router.post('/moderators/:id/revoke', (req,res) => {access.revoke(req.params.id);addAuditLog({action:'moderator-revoked',source:req.identity.id,details:req.params.id});res.json({ok:true});});
router.post('/moderators/handoff', (req,res) => {
  try {const handoff=access.setHandoff(req.body.enabled,req.body.minutes);addAuditLog({action:'games-handoff',source:req.identity.id,newValue:handoff});res.json({ok:true,handoff});}
  catch(error){res.status(400).json({ok:false,error:error.message});}
});
router.get('/performance', (req,res) => res.json({ok:true,...metrics.snapshot(),polaroid:polaroidRuntime.getPublicState()}));
router.use((req,res,next) => {
  if(req.method!=='POST' || !/^\/(quiz\/(open|next|stop)|king-of-the-hill\/(start|stop|next|settings|timings))$/.test(req.path)) return next();
  const game=req.path.startsWith('/quiz/')?quizGame:hillGame;
  const supplied=req.get('x-game-version');
  if((req.identity.role==='games' && !supplied) || (supplied && supplied!==game.getState().controlVersion)) return res.status(409).json({ok:false,error:'The game changed. Refresh and try again.',message:'The game changed. Refresh and try again.'});
  res.on('finish',()=>{if(res.statusCode<400)addAuditLog({action:'game-control',source:req.identity.id,details:JSON.stringify({username:req.identity.username,path:req.path})});});
  next();
});

router.get('/dashboard',(_,res)=>workspacePage(res,'home.html'));
router.get('/dashboard/state',(req,res)=>{
  const settings=getRuntimeSettings(), theme=require('./db').getConfigValue('graphics_settings',{}).theme||null;
  const requests=listSongRequests(5).map(r=>({platform:r.platform,username:r.username,track:r.track_name||(req.identity.role==='owner'?r.query:'Unmatched request'),artist:r.artists,status:r.status,
    at:/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(r.timestamp)?r.timestamp.replace(' ','T')+'Z':r.timestamp}));
  const statuses=getConnectionStatuses();
  const connections=Object.fromEntries(['spotify','streamerbot','tikfinity','connector'].flatMap(k=>statuses[k]?[[k,{state:statuses[k].state,detail:statuses[k].detail}]]:[]));
  if(req.identity.role!=='owner'){
    const has=k=>req.identity.sections.includes(k);
    return res.json({connections:Object.fromEntries(Object.entries(connections).map(([k,v])=>[k,{state:v.state}])),requests:has('songs')?requests:[],theme:has('graphics')?theme:null,songRequestsEnabled:has('songs')?settings.songRequestsEnabled:null,game:has('games')?gameLauncher.active():null});
  }
  res.set('Cache-Control','no-store').json({connections,requests,theme,songRequestsEnabled:settings.songRequestsEnabled,
    queueEnabled:appConfig.spotify.queueEnabled,duplicateSongCooldownMinutes:settings.duplicateSongCooldownMinutes??null,game:gameLauncher.active()});
});
router.get('/status', (req, res) => {
  res.json({ ok: true, message: 'admin online', connections: getConnectionStatuses() });
});

router.get('/connections', (req, res) => {
  if(req.identity.role!=='owner')return res.json({ok:true,connections:Object.fromEntries(Object.entries(getConnectionStatuses()).map(([k,v])=>[k,{state:v.state}]))});
  res.json({ ok: true, connections: getConnectionStatuses() });
});

router.get('/requests', (req, res) => {
  const requests=listSongRequests(50);
  res.json({ok:true, requests:req.identity.role==='owner'?requests:
    requests.map(({timestamp,platform,username,track_name,artists,status})=>({timestamp,platform,username,track_name,artists,status}))});
});

const contentCoach = require('./content-coach-store');
const tikTokContent = require('./content-tiktok').createTikTokConnection();
const youTubeContent = require('./content-youtube').createYouTubeConnection();
const instagramContent = require('./content-instagram').createInstagramConnection();
const contentAutomation = require('./content-automation').createAutomation({connections:{youtube:youTubeContent,instagram:instagramContent,tiktok:tikTokContent}});
const {sessionTokenFromCookieHeader}=require('./admin-auth');
router.use('/content-coach', (req,res,next) => {res.setHeader('Cache-Control','no-store');next();});
router.get('/content-coach', (req,res) => workspacePage(res,'admin-content-coach.html'));
router.get('/content-coach/data', (req,res) => res.json({ok:true,...contentCoach.report()}));
router.get('/content-coach/analysis', (req,res) => res.json({ok:true,...contentAutomation.report()}));
router.post('/content-coach/analysis/run', async (req,res) => {
  try {res.json({ok:true,...await contentAutomation.run()});}
  catch(error){res.status(503).json({ok:false,error:error.message});}
});
router.post('/content-coach/analysis/group/:id', async (req,res) => {
  try {res.json({ok:true,...await contentAutomation.analyzeGroup(req.params.id,req.body?.videoEvidence)});}
  catch(error){res.status(400).json({ok:false,error:error.message});}
});
router.post('/content-coach/analysis/group/:id/remove', (req,res) => {
  const {platform,url}=req.body || {};
  if(!contentAutomation.removeFromGroup(req.params.id,platform,url))
    return res.status(400).json({ok:false,error:'This post is not in the selected group.'});
  res.json({ok:true});
});
router.post('/content-coach/analysis/group/:id/track', (req,res) => {
  try {res.json({ok:true,trial:contentAutomation.trackSuggestion(req.params.id,req.body?.actionIndex)});}
  catch(error){res.status(400).json({ok:false,error:error.message});}
});
router.post('/content-coach/analysis/trial/:id', (req,res) => {
  try {res.json({ok:true,trial:contentAutomation.updateTrial(req.params.id,req.body||{})});}
  catch(error){res.status(400).json({ok:false,error:error.message});}
});
router.post('/content-coach/analysis/group/:id/research', async (req,res) => {
  try {res.json({ok:true,...await contentAutomation.researchGroup(req.params.id)});}
  catch(error){res.status(400).json({ok:false,error:error.message});}
});
router.post('/content-coach/analysis/state', (req,res) => {
  try {
    const {platform,url,state}=req.body || {};
    if(!['youtube','instagram','tiktok'].includes(platform)||typeof url!=='string'||url.length>1500||!contentAutomation.setAdviceState(platform,url,state))
      return res.status(400).json({ok:false,error:'Analysis not found or state invalid.'});
    res.json({ok:true});
  }catch(error){res.status(400).json({ok:false,error:error.message});}
});
function providerStatus(user,status){
  if(user.role==='owner')return status;
  const {configured,connected,account}=status;
  return {configured,connected,account:account?{displayName:account.displayName,lastSyncAt:account.lastSyncAt}:null};
}
router.get('/content-coach/tiktok/status', (req,res) => res.json({ok:true,...providerStatus(req.identity,tikTokContent.status())}));
router.get('/content-coach/tiktok/connect', (req,res) => {
  try {res.redirect(tikTokContent.begin(sessionTokenFromCookieHeader(req.get('cookie'))));}
  catch(e){res.status(400).send(e.message);}
});
router.get('/content-coach/tiktok/callback', async (req,res) => {
  try {if(req.query.error)throw Error('TikTok authorisation was declined.');await tikTokContent.callback({state:String(req.query.state||''),code:String(req.query.code||''),sessionCookie:sessionTokenFromCookieHeader(req.get('cookie'))});addAuditLog({action:'content-tiktok-connected',source:req.identity.id});res.redirect('/admin/content-coach#sources');}
  catch(e){res.status(400).send(e.message);}
});
router.post('/content-coach/tiktok/sync', async (req,res) => {
  try {const result=await tikTokContent.sync();addAuditLog({action:'content-tiktok-sync',source:req.identity.id,details:result.posts});res.json({ok:true,...result});}
  catch(e){res.status(503).json({ok:false,error:e.message});}
});
router.post('/content-coach/tiktok/disconnect', async (req,res) => {
  try {await tikTokContent.disconnect();addAuditLog({action:'content-tiktok-disconnected',source:req.identity.id});res.json({ok:true,...tikTokContent.status()});}
  catch(e){res.status(503).json({ok:false,error:e.message});}
});

for (const [platform, connection] of [['youtube', youTubeContent], ['instagram', instagramContent]]) {
  router.get(`/content-coach/${platform}/status`, (req,res) => res.json({ok:true,...providerStatus(req.identity,connection.status())}));
  router.get(`/content-coach/${platform}/connect`, (req,res) => {
    try {res.redirect(connection.begin(sessionTokenFromCookieHeader(req.get('cookie'))));}
    catch(error){res.status(400).send(error.message);}
  });
  router.get(`/content-coach/${platform}/callback`, async (req,res) => {
    try {
      if (req.query.error) throw Error(`${platform} authorisation was declined.`);
      await connection.callback({state:String(req.query.state||''),code:String(req.query.code||''),sessionCookie:sessionTokenFromCookieHeader(req.get('cookie'))});
      addAuditLog({action:`content-${platform}-connected`,source:req.identity.id});
      res.redirect('/admin/content-coach#sources');
    } catch(error){res.status(400).send(error.message);}
  });
  router.post(`/content-coach/${platform}/sync`, async (req,res) => {
    try {const result=await connection.sync();addAuditLog({action:`content-${platform}-sync`,source:req.identity.id,details:result.posts});res.json({ok:true,...result});}
    catch(error){res.status(503).json({ok:false,error:error.message});}
  });
  router.post(`/content-coach/${platform}/disconnect`, async (req,res) => {
    try {await connection.disconnect();addAuditLog({action:`content-${platform}-disconnected`,source:req.identity.id});res.json({ok:true,...connection.status()});}
    catch(error){res.status(503).json({ok:false,error:error.message});}
  });
}
 
router.post('/content-coach/instagram/bootstrap', async (req,res) => {
  try {
    await instagramContent.bootstrap();
    const result = await instagramContent.sync();
    addAuditLog({action:'content-instagram-connected',source:req.identity.id,details:'developer token'});
    res.json({ok:true,...result});
  } catch(error){res.status(503).json({ok:false,error:error.message});}
});

router.get('/content-coach/export', (req,res) => {res.attachment('content-coach-backup.json');res.json(contentCoach.read());});
router.post('/content-coach/validate', (req,res) => {
  try {if(!Array.isArray(req.body?.rows)||!req.body.rows.length||req.body.rows.length>100)throw Error('Import 1–100 observations at a time.');req.body.rows.forEach((r,i)=>{try{require('./content-coach').normalize(r);}catch(e){throw Error(`Row ${i+1}: ${e.message}`);}});res.json({ok:true});}
  catch(error){res.status(400).json({ok:false,error:error.message});}
});
router.post('/content-coach/data', (req,res) => {
  try {contentCoach.save(req.body);addAuditLog({action:'content-coach-update',source:req.identity.id,details:req.body.type});res.json({ok:true,...contentCoach.report()});}
  catch(error){res.status(error.status||400).json({ok:false,error:error.message});}
});

const growthNotes = require('./analytics-growth-store');
router.get('/analytics/growth-notes', (req,res) => res.json({ok:true,...growthNotes.read()}));
router.post('/analytics/growth-notes', (req,res) => {
  try {const notes=growthNotes.save(req.body);addAuditLog({action:'analytics-growth-note',source:req.identity.id,details:req.body.type});res.json({ok:true,...notes});}
  catch(error){res.status(error.status||400).json({ok:false,error:error.message});}
});

for (const section of ['activity','summary']) {
  router.get('/analytics/'+section, async (req,res) => {
    try {res.json(await analyticsService.request(req.query,section==='activity'));}
    catch(error){res.status(503).json({ok:false,error:error.message});}
  });
}

function photoStatus(user){
  const s=polaroidRuntime.getPublicState();
  if(user.role==='owner')return s;
  const {obsConnected,streamerBotConnected,discordConfigured,twitchChatConfigured,avatarResolverConfigured,queueLength,processing,deliveryQueueLength,overlayUrl}=s;
  const lastCapture=s.lastCapture?{imageUrl:s.lastCapture.imageUrl,createdAt:s.lastCapture.createdAt}:null;
  return {obsConnected,streamerBotConnected,discordConfigured,twitchChatConfigured,avatarResolverConfigured,queueLength,processing,deliveryQueueLength,overlayUrl,lastCapture};
}
router.get('/polaroid/status', (req, res) => {
  res.json({ ok: true, ...photoStatus(req.identity) });
});

router.get('/polaroid/latest', (req, res) => {
  res.json({ ok: true, ...(photoStatus(req.identity).lastCapture || {}) });
});

router.post('/polaroid/redeem', async (req, res) => {
  try {
    const deliverToDiscord = req.body.deliverToDiscord !== false;
    if(req.identity?.role!=='owner')return res.status(403).json({ok:false,error:'Owner only.'});
    const photo = await polaroidRuntime.enqueueOwnerTest(req.body.redeemerName || req.body.userName || req.body.username,req.body.profileImageUrl || req.body.avatarUrl || '',deliverToDiscord);
    res.status(201).json({ ok: true, ...photo, deliverToDiscord });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

router.post('/overlay/preview', (req, res) => {
  if (!getRuntimeSettings().songRequestsEnabled) return res.status(409).json({ok:false,message:'Turn on Song Requests before sending a live overlay test.'});
  const last = getLastAcceptedSongRequest();
  const payload = overlayEvents.publishSongAdded({
    requestId: last?.id,
    platform: last?.platform || 'twitch',
    username: last?.username || 'PiggyFan',
    profileImageUrl: last?.user_profile_image_url || '',
    status: 'preview',
    track: last ? {
      name: last.track_name || 'Dancing in the Pigpen',
      artists: String(last.artists || 'The Oinkestra').split(',').map((artist) => artist.trim()).filter(Boolean),
      albumName: last.album_name || '',
      albumArtUrl: last.album_art_url || '',
    } : {
      name: 'Dancing in the Pigpen',
      artists: ['The Oinkestra'],
      albumName: '',
      albumArtUrl: '',
    },
  });
  res.json({ ok: true, preview: payload });
});

router.delete('/requests/:id', async (req, res) => {
  const request = getSongRequest(req.params.id);
  if (!request) {
    res.status(404).json({ ok: false, message: 'Song request not found' });
    return;
  }

  const wasAdded = (request.playlist_added == null ? ['accepted', 'partial'].includes(request.status) : Boolean(request.playlist_added)) && Boolean(request.spotify_uri);
  try {
    if (wasAdded) await spotifyApi.removeTrackFromPlaylist(request.spotify_uri);
  } catch (error) {
    addAuditLog({
      action: 'song-request-remove-failed',
      platform: request.platform,
      command: 'song',
      previousValue: request,
      newValue: { removed: false, errorCode: error.code || 'spotify-error' },
      source: 'admin-page',
      details: 'Could not remove song request from Spotify playlist',
    });
    res.status(502).json({
      ok: false,
      message: error.code === 'spotify-not-connected' || error.name === 'SpotifyAuthError'
        ? 'Reconnect Spotify before removing this request.'
        : 'Spotify could not remove this song from the request playlist.',
    });
    return;
  }

  const deleted = deleteSongRequest(request.id);
  addAuditLog({
    action: 'song-request-remove',
    platform: request.platform,
    command: 'song',
    previousValue: request,
    newValue: {
      removed: deleted,
      playlistRemoved: wasAdded,
      queueRemoved: false,
    },
    source: 'admin-page',
    details: wasAdded
      ? 'Removed request from playlist and history; Spotify does not support removing an arbitrary queued item'
      : 'Removed request from local history',
  });

  res.json({
    ok: deleted,
    playlistRemoved: wasAdded,
    queueRemoved: false,
    warning: wasAdded
      ? 'Removed from the playlist and request history. Spotify does not support removing an arbitrary item from the live queue.'
      : null,
  });
});

async function streamPlaybackLive(){
  try{
    let output;
    if(appConfig.mode==='local'){
      await polaroidRuntime.ensureObsConnected();
      output=await polaroidRuntime.obs.call('GetStreamStatus');
    }else output=await require('./bridge-hub').bridgeHub.requestObs('GetStreamStatus');
    return output?.outputActive===true && output.outputReconnecting!==true;
  }catch{return false;}
}
async function requireLivePlayback(){
  if(!await streamPlaybackLive())throw Object.assign(new Error('Playback is available only while OBS is live.'),{code:'stream-offline'});
}
router.get('/spotify/launch-status',async(req,res)=>res.set('Cache-Control','no-store').json({live:await streamPlaybackLive()}));
let launchingSpotify=false;
async function startStreamPlayback(offlineTest=false,skipIfRunning=false){
  const checkLive=offlineTest?async()=>{}:requireLivePlayback;
  if(launchingSpotify)throw Object.assign(new Error('Spotify is already starting on the stream PC.'),{code:'starting'});
  launchingSpotify=true;
  try{
    await checkLive();
    const desktop=appConfig.mode==='local'?await require('./spotify-desktop').launch(skipIfRunning):await require('./bridge-hub').bridgeHub.launchSpotify(offlineTest,skipIfRunning);
    if(desktop.alreadyRunning)return null;
    const selected=await spotifyApi.randomPlaylistTrack();
    await checkLive();
    await spotifyApi.playStreamTrack(desktop.deviceName,selected,checkLive);
    return selected.name;
  }finally{launchingSpotify=false;}
}
function playbackFailure(error,res){
    if(['starting','stream-offline'].includes(error.code))return res.status(409).json({error:error.message});
    const messages={'queue-permission-missing':'Reconnect the Spotify account with playback permissions.',
      'queue-forbidden':'Spotify refused playback. Check Premium and playback permissions.',
      'rate-limited':'Spotify is rate limiting requests. Try again later.',
      'spotify-not-connected':'Connect the stream Spotify account first.'};
    const safe=['playlist-empty','playlist-missing','stream-device-missing'].includes(error.code)?error.message:null;
    res.status(503).json({error:safe||messages[error.code]||'Could not start the stream playlist. Check the PC connector, Spotify installation and account connection.'});
}
router.post('/spotify/launch',async(req,res)=>{
  try{res.json({track:await startStreamPlayback(req.body?.offlineTest===true)});}
  catch(error){playbackFailure(error,res);}
});
router.get('/spotify/connect', (req, res) => {
  try {
    res.redirect(spotifyAuth.createAuthorizationUrl());
  } catch (error) {
    res.status(400).send('Spotify is not configured. Check the local .env file.');
  }
});

router.post('/spotify/disconnect', (req, res) => {
  spotifyAuth.disconnect();
  addAuditLog({
    action: 'spotify-disconnect',
    source: 'admin-page',
    previousValue: { connected: true },
    newValue: { connected: false },
    details: 'Spotify authorization removed',
  });
  res.json({ ok: true });
});

router.get('/config', (req, res) => {
  const config = req.identity.role==='owner'?getLiveConfig():{permissions:{},overrides:[]};
  res.json({
    config,
    presets: DEFAULT_PERMISSION_PRESETS,
    roles: ROLE_OPTIONS,
    settings: getRuntimeSettings(),
  });
});

router.post('/settings/duplicate-song-cooldown', (req,res) => {
  const previous = getDuplicateSongCooldownMinutes();
  let minutes;
  try { minutes = setDuplicateSongCooldownMinutes(req.body?.duplicateSongCooldownMinutes); }
  catch(error) {
    if (!(error instanceof RangeError)) throw error;
    return res.status(400).json({ok:false,message:error.message});
  }
  addAuditLog({action:'duplicate-song-cooldown-setting',platform:'spotify',command:'song',
    source:'admin-page',previousValue:previous,newValue:minutes,
    details:minutes ? 'Repeat track cooldown: '+minutes+' minutes' : 'Repeat track cooldown disabled'});
  res.json({ok:true,duplicateSongCooldownMinutes:minutes});
});

router.post('/settings/song-overlay', (req,res) => {
  try { res.json({ok:true,style:setSongOverlayStyle(req.body.style)}); }
  catch(error) { res.status(400).json({ok:false,message:error.message}); }
});
router.post('/settings/explicit-tracks', (req, res) => {
  if (typeof req.body?.allowExplicitTracks !== 'boolean') {
    res.status(400).json({ ok: false, message: 'allowExplicitTracks must be true or false' });
    return;
  }

  const previous = getRuntimeSettings();
  setAllowExplicitTracks(req.body.allowExplicitTracks);
  const settings = getRuntimeSettings();
  addAuditLog({
    action: 'explicit-tracks-setting',
    platform: 'spotify',
    command: 'song',
    previousValue: previous,
    newValue: settings,
    source: req.identity.username,
    details: settings.allowExplicitTracks
      ? 'Explicit Spotify tracks allowed'
      : 'Only non-explicit Spotify tracks allowed',
  });
  res.json({ ok: true, settings });
});

let requestsChanging=false;
router.post('/settings/song-requests', async (req, res) => {
  if (typeof req.body?.songRequestsEnabled !== 'boolean') {
    res.status(400).json({ ok: false, message: 'songRequestsEnabled must be true or false' });
    return;
  }

  const previous = getRuntimeSettings();
  if(requestsChanging||launchingSpotify)return res.status(409).json({ok:false,message:'Spotify is starting. Try again in a moment.'});
  if(previous.songRequestsEnabled===req.body.songRequestsEnabled)return res.json({ok:true,settings:previous});
  requestsChanging=true;
  try{
    let track,playbackWarning;
    if(req.body.songRequestsEnabled){
      const owner=req.identity.role==='owner';
      try{track=await startStreamPlayback(owner,true);}
      catch(error){
        if(['starting','stream-offline'].includes(error.code))return playbackFailure(error,res);
        playbackWarning='Song requests are open. Automatic Spotify playback could not be confirmed.';
      }
      if(!owner && !await streamPlaybackLive())return playbackFailure(Object.assign(new Error('Song requests can only be opened while OBS is live.'),{code:'stream-offline'}),res);
    }
    setSongRequestsEnabled(req.body.songRequestsEnabled);
    const settings = getRuntimeSettings();
    addAuditLog({
      action: 'song-requests-setting',
      platform: 'all',
      command: 'song',
      previousValue: previous,
      newValue: settings,
      source: req.identity.username,
      details: settings.songRequestsEnabled ? 'Song requests opened' : 'Song requests closed',
    });
    res.json({ ok: true, settings,track,playbackWarning });
  }finally{requestsChanging=false;}
});

router.get('/quiz/test/catalog', (req, res) => res.json({ ok: true, game: quizTestSessions.catalog() }));
router.post('/quiz/test', (req, res) => {
  try { res.json(quizTestSessions.create(req.body)); }
  catch (error) { res.status(400).json({ ok: false, error: error.message }); }
});
router.get('/quiz/test/:id', (req, res) => {
  try { res.json(quizTestSessions.get(req.params.id)); }
  catch (error) { res.status(404).json({ ok: false, error: error.message }); }
});
router.post('/quiz/test/:id/:action', (req, res) => {
  try { res.json(req.params.action === 'stop' ? quizTestSessions.stop(req.params.id) : quizTestSessions.action(req.params.id, req.params.action, req.body)); }
  catch (error) { res.status(400).json({ ok: false, error: error.message }); }
});

router.get('/quiz/preview', (req, res) => workspacePage(res,'quiz-preview.html'));
router.get('/quiz/analytics-baseline', (req, res) => res.json({ ok: true, ...quizAnalyticsBaseline }));
router.get('/games', (req, res) => workspacePage(res,'admin-games.html'));
router.get('/quiz', (req, res) => workspacePage(res,'admin-quiz.html'));
router.post('/quiz/audio', (req,res) => { try { res.json({ok:true,game:quizGame.setAudio(req.body)}); } catch(error) {res.status(400).json({ok:false,error:error.message});} });
router.get('/quiz/state', (req, res) => res.json({ ok: true, game: quizGame.getState() }));
for (const action of ['open', 'next', 'stop']) {
  router.post(`/quiz/${action}`, (req, res) => {
    try { if(action==='open'&&gameLauncher.active())throw Error('A game is already running. Stop it first.');res.json({ ok: true, game: quizGame[action](req.body) }); }
    catch (error) { res.status(400).json({ ok: false, error: error.message }); }
  });
}
app.get('/quiz', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'quiz.html')));
app.get('/quiz/events', (req,res) => streamEvents(req,res,{name:'quiz-state',subscribe:fn=>quizGame.subscribe(fn),initial:()=>quizGame.getState()}));
app.get('/quiz/state', (req, res) => res.json({ ok: true, game: quizGame.getState() }));

router.get('/king-of-the-hill/state', (req, res) => {
  res.json({ ok: true, game: hillGame.getState() });
});

router.post('/king-of-the-hill/start', (req, res) => {
  if(hillGame.running)return res.json({ok:true,game:hillGame.getState()});
  try {
    const {hill}=gameLauncher.action('launch','hill',req.identity);
    res.json({ok:true,game:hill});
  }catch(error){res.status(409).json({ok:false,error:error.message});}
});

router.post('/king-of-the-hill/stop', (req, res) => {
  res.json({ ok: true, game: hillGame.stop() });
});

router.post('/king-of-the-hill/next', (req, res) => {
  if (!hillGame.running) {
    res.status(409).json({ ok: false, message: 'The game is not running' });
    return;
  }
  res.json({ ok: true, game: hillGame.finishPhase() });
});

router.post('/king-of-the-hill/timings', (req, res) => {
  const previous = getHillGameTimings();
  let timings;
  try {
    timings = setHillGameTimings(req.body);
  } catch (error) {
    res.status(400).json({ ok: false, message: error.message });
    return;
  }
  const game = hillGame.setTimings(timings);
  addAuditLog({
    action: 'hill-game-timings',
    platform: 'all',
    previousValue: previous,
    newValue: timings,
    source: 'admin-page',
    details: 'King of the Hill timings updated',
  });
  res.json({ ok: true, timings, game });
});

router.post('/king-of-the-hill/settings', (req, res) => {
  const previous = {
    timings: getHillGameTimings(),
    roundCount: getHillGameRoundCount(),
  };
  let configuration;
  try {
    configuration = setHillGameConfiguration(req.body);
  } catch (error) {
    res.status(400).json({ ok: false, message: error.message });
    return;
  }
  hillGame.setTimings(configuration.timings);
  const game = hillGame.setRoundCount(configuration.roundCount);
  addAuditLog({
    action: 'hill-game-settings',
    platform: 'all',
    previousValue: previous,
    newValue: configuration,
    source: 'admin-page',
    details: 'King of the Hill timings and round count updated',
  });
  res.json({ ok: true, ...configuration, game });
});

router.post('/save', (req, res) => {
  const payload = req.body || {};
  const newConfig = payload.config || {};
  const previous = getLiveConfig();
  const next = {
    commands: sanitizeCommandPermissions(newConfig.commands || previous.commands || {}),
    presets: newConfig.presets || DEFAULT_PERMISSION_PRESETS,
    overrides: Array.isArray(newConfig.overrides) ? newConfig.overrides : previous.overrides || [],
  };

  saveConfig(next);
  addAuditLog({
    action: 'permissions-save',
    platform: 'all',
    command: null,
    previousValue: previous,
    newValue: next,
    source: 'admin-page',
    details: 'Permission configuration updated',
  });

  res.json({ ok: true, message: 'Permissions updated', config: next });
});

router.post('/override', (req, res) => {
  const payload = req.body || {};
  const result = upsertOverride({
    platform: payload.platform,
    username: payload.username,
    command: payload.command,
    access: payload.access,
  });

  const previousOverrides = listOverrides();
  addAuditLog({
    action: 'user-override',
    platform: payload.platform,
    command: payload.command,
    previousValue: previousOverrides,
    newValue: result,
    source: 'admin-page',
    details: `User override ${payload.access} for ${payload.username}`,
  });

  res.json({ ok: true, override: result, config: getLiveConfig() });
});

router.post('/override/remove', (req, res) => {
  const payload = req.body || {};
  const deleted = deleteOverride({
    platform: payload.platform,
    username: payload.username,
    command: payload.command,
  });

  addAuditLog({
    action: 'user-override-remove',
    platform: payload.platform,
    command: payload.command,
    previousValue: { platform: payload.platform, username: payload.username, command: payload.command },
    newValue: { removed: deleted },
    source: 'admin-page',
    details: 'User override removed',
  });

  res.json({ ok: true, deleted });
});

router.get(['/', '/ui', '/stream-engagement'], (req, res) => {
  workspacePage(res,'admin.html');
});

router.get('/analytics', (req, res) => {
  workspacePage(res,'admin-analytics.html');
});

router.get('/polaroid', (req, res) => {
  workspacePage(res,'admin-polaroid.html');
});

router.get('/king-of-the-hill', (req, res) => {
  workspacePage(res,'admin-hill.html');
});

require('./graphics').install(app,router);
app.use('/admin', router);
app.use('/assets', (req,res,next) => {
  let assetPath;
  try { assetPath=decodeURIComponent(req.path); } catch { return res.sendStatus(400); }
  // Match the decoded filename the static handler will resolve. HTML pages have
  // explicit routes with their own access policy and must never be served here.
  const parts=assetPath.split(/[\\/]/).filter(Boolean);
  if (/\.html?$/i.test(assetPath) || parts.some(part=>part.startsWith('.')) || parts[0]?.toLowerCase()==='polaroid') return res.sendStatus(404);
  next();
});
app.use('/assets', express.static(path.join(__dirname, '..', 'public'),{index:false,redirect:false,dotfiles:'deny'}));
app.get('/tiktok02ShwsPpXcAq9IX8pYJ1VS0XrJtQrT4l.txt', (req, res) => {
  res.type('text/plain').sendFile(path.join(__dirname, '..', 'public', 'tiktok02ShwsPpXcAq9IX8pYJ1VS0XrJtQrT4l.txt'));
});
app.get('/overlay', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'overlay.html'));
});
app.get('/polaroid', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'polaroid', 'overlay.html'));
});
const overlayFiles=['overlay.css','overlay.js','audio/wow.mp3'];
for(const asset of overlayFiles) app.get('/polaroid/assets/'+asset,(_,res)=>res.sendFile(path.join(__dirname,'../public/polaroid',asset)));
router.get('/polaroid/control.js',(_,res)=>res.sendFile(path.join(__dirname,'polaroid/admin-control.client.js')));
app.get('/polaroid/captures/:filename',(req,res)=>{
  const filename=req.params.filename;
  // Captures share their storage directory with a private credits ledger.
  // Only serve JPEG names generated by the capture runtime (including owner-test previews).
  if(!/^(?:test_)?\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z_[a-zA-Z0-9_-]{1,40}\.jpg$/.test(filename))return res.sendStatus(404);
  res.set('Cache-Control','no-store').sendFile(filename,{root:polaroidRuntime.capturesDir},err=>{if(err && !res.headersSent)res.sendStatus(err.status===404?404:500);});
});
app.get('/polaroid/events', (req,res) => streamEvents(req,res,{name:'polaroid',subscribe:fn=>polaroidRuntime.subscribe(fn)}));
app.get('/king-of-the-hill', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'king-of-the-hill.html'));
});
app.get('/king-of-the-hill/state', (req, res) => {
  res.json({ ok: true, game: hillGame.getState() });
});
app.get('/king-of-the-hill/events', (req,res) => streamEvents(req,res,{name:'hill-state',subscribe:fn=>hillGame.subscribe(fn),initial:()=>hillGame.getState()}));
app.get('/king-of-the-hill/art/:group/:entry.svg', (req, res) => {
  const svg = hillGame.artwork(req.params.group, req.params.entry);
  if (!svg) {
    res.status(404).end();
    return;
  }
  res.type('image/svg+xml').set('Cache-Control', 'public, max-age=86400').send(svg);
});
app.get('/overlay/style/events', (req,res) => streamEvents(req,res,{name:'song-style',subscribe:subscribeSongOverlayStyle,initial:()=>({style:getSongOverlayStyle()})}));
app.get('/overlay/music/events', (req,res) => streamEvents(req,res,{name:'music-state',subscribe:fn=>musicOverlay.subscribe(fn),initial:()=>musicOverlay.state()}));
app.get('/overlay/events', (req,res) => streamEvents(req,res,{name:'song-added',subscribe:fn=>overlayEvents.subscribe(payload=>{
  if (getRuntimeSettings().songRequestsEnabled) fn({...payload,queueEnabled:appConfig.spotify.queueEnabled});
})}));
app.get('/overlay/avatar/twitch/:username', async (req, res) => {
  const avatarUrl = await resolveTwitchAvatar(req.params.username);
  if (!avatarUrl) {
    res.status(404).end();
    return;
  }
  res.set('Cache-Control', 'public, max-age=21600');
  res.redirect(302, avatarUrl);
});
app.get('/callback', async (req, res) => {
  try {
    await spotifyAuth.handleCallback({
      code: req.query.code,
      state: req.query.state,
      error: req.query.error,
    });
    addAuditLog({
      action: 'spotify-connect',
      source: 'spotify-oauth',
      previousValue: { connected: false },
      newValue: { connected: true },
      details: 'Spotify authorization completed',
    });
    res.redirect('/admin?spotify=connected');
  } catch (error) {
    spotifyAuth.handleConnectionFailure(error);
    res.redirect('/admin?spotify=error');
  }
});
app.get('/', (_,res)=>res.set('Cache-Control','no-store').redirect('/admin/dashboard'));
app.get('/terms', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'terms.html')));
app.get('/privacy', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'privacy.html')));

function startAdminServer(port = appConfig.port, host = appConfig.bindHost) {
  app.set('trust proxy', appConfig.mode === 'cloud' ? 1 : false);
  return app.listen(port, host, () => {
    console.log(`Admin page available at ${appConfig.publicBaseUrl}/admin`);
  });
}

module.exports = {
  app,
  startAdminServer,
  ROLE_OPTIONS,
  contentAutomation,
};
