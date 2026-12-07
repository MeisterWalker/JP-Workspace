import {createHash} from 'node:crypto';
import {ACCESS_COOKIE,REFRESH_COOKIE,checkSameOrigin,enforceRateLimit,extractClientNetworkInfo,getSessionContext,getSupabaseConfig,parseCookies,sendRateLimited,supabaseRequest} from './_supabase.mjs';

const BOT_UA_RE=/bot|crawler|spider|slurp|headless|lighthouse|pingdom|uptime|curl|wget|python|node-fetch|postman|insomnia|ahrefs|semrush|bingpreview|facebookexternalhit|whatsapp|telegrambot|discordbot|slackbot|vercel-screenshot|playwright|puppeteer|selenium/i;

function getBrowserFamily(ua){
 const s=String(ua||'').toLowerCase();
 if(s.includes('edg/'))return 'edge';
 if(s.includes('opr/')||s.includes('opera'))return 'opera';
 if(s.includes('firefox/'))return 'firefox';
 if(s.includes('chrome/')||s.includes('crios/'))return 'chrome';
 if(s.includes('safari/'))return 'safari';
 return 'other';
}

const TOOLS=['chat-formatter','pif-quote','pay-off','payroll-deposits'];
const HEARTBEAT_TOOLS=[...TOOLS,'workspace'];
export const TRACKABLE_TOOLS=Object.freeze(new Set([
 'chat-formatter','chat-ai-summary','chat-transcript-to-note','auto-epic-note-detect','pif-quote','pay-off','pending-pif',
 'payroll-deposits','bank-lookup','bank-directory','brand-directory','grammar-checker',
 'reply-copilot','companion-note-sample','scratchpad-epic-note','military-phonetics',
 'address-guide','us-address-guide','state-lookup','agent-drill','phone-scripts','custom-notes',
 'five9-worksheet','epic-notes','skip-payment','take-payment','reschedule-payment',
 'ach-reinstatement','rescind','rescind-payment','loan-transfer','loan-transfers',
 'loan-origination','loan-originations','top-up','follow-up','companion-script',
 'custom-scripts-drawer',
]));
export const TRACKABLE_SECTIONS=Object.freeze(new Set([
 'home','about','bank','bank-directory','formatter','grammar','phonetics','address-guide',
 'state-lookup','drill','testimonials','notes','faqs','scripts','custom-notes','payoff',
 'quote','brands','payroll','worksheet','updates','profile','admin',
]));
const ID=/^[a-zA-Z0-9_-]{16,80}$/;
const NOTE_ID=/^note-[a-z0-9-]{2,64}$/;
const SHORT_KEY=/^[a-z0-9_-]{2,32}$/;

function parseIdleSeconds(val){
 const n=Number(val);
 if(!Number.isFinite(n)||n<0)return 0;
 return Math.min(86400,Math.floor(n));
}

function normalizeUsageStats(rawStats,deployVersion='',{includeOnlineUsers=true}={}){
 const stats={...rawStats};
 if(Array.isArray(stats.noteCounts))stats.noteCounts={};
 if(!Array.isArray(stats.onlineUsers))stats.onlineUsers=[];
 stats.onlineUsers=includeOnlineUsers?stats.onlineUsers.map(u=>{
  const item=u&&typeof u==='object'?{...u}:{};
  const rawSec=String(item.section||item.tool||'workspace');
  const m=rawSec.match(/^([a-z0-9_-]{2,32})__idle_(\d+)$/);
  if(m){
   item.section=m[1];
   item.idleSec=parseIdleSeconds(m[2]);
  }else{
   item.section=rawSec;
   item.idleSec=parseIdleSeconds(item.idleSec);
  }
  return item;
 }):[];
 if(deployVersion)stats.deployVersion=deployVersion;
 return stats;
}
const SCRIPT=`
local action=ARGV[1]
local browser=ARGV[2]
local tab=ARGV[3]
local tool=ARGV[4]
local now=tonumber(ARGV[5])
local noteId=ARGV[6] or ''
local userMeta=ARGV[7] or ''
local cutoff=now-90000
local ids={'chat-formatter','pif-quote','pay-off','payroll-deposits'}
local allIds={'chat-formatter','pif-quote','pay-off','payroll-deposits','workspace'}
local rate=redis.call('INCR',KEYS[5])
if rate==1 then redis.call('EXPIRE',KEYS[5],60) end
if rate>900 then return cjson.encode({limited=true}) end
redis.call('HSETNX',KEYS[3],'startedAt',now)
redis.call('ZREMRANGEBYSCORE',KEYS[1],'-inf',cutoff)
if action=='heartbeat' or action=='leave' then
 for _,id in ipairs(allIds) do redis.call('ZREM',KEYS[1],browser..'|'..tab..'|'..id) end
 if action=='heartbeat' then
  local hbTool=(tool~='' and tool) or 'workspace'
  redis.call('ZADD',KEYS[1],now,browser..'|'..tab..'|'..hbTool)
  redis.call('EXPIRE',KEYS[1],180)
  if userMeta~='' then
   redis.call('HSET',KEYS[7],browser,userMeta)
   redis.call('EXPIRE',KEYS[7],180)
  end
 elseif action=='leave' then
  redis.call('HDEL',KEYS[7],browser)
 end
end
if action=='use' then
 local fresh=redis.call('SET',KEYS[4],'1','NX','EX',604800)
 if fresh then redis.call('HINCRBY',KEYS[2],tool,1) end
end
if action=='note-use' and noteId~='' then
 local fresh=redis.call('SET',KEYS[4],'1','NX','EX',604800)
 if fresh then redis.call('HINCRBY',KEYS[6],noteId,1) end
end
local tools={}
local perBrowser={}
local online={}
local total=0
for _,id in ipairs(ids) do
 local uses=tonumber(redis.call('HGET',KEYS[2],id) or '0')
 tools[id]={online=0,uses=uses}
 perBrowser[id]={}
 total=total+uses
end
local rawNotes=redis.call('HGETALL',KEYS[6])
local noteCounts={}
for i=1,#rawNotes,2 do
 local c=tonumber(rawNotes[i+1])
 if c and c>0 then noteCounts[rawNotes[i]]=c end
end
local live=redis.call('ZRANGEBYSCORE',KEYS[1],'('..cutoff,'+inf')
for _,member in ipairs(live) do
 local b,t,id=string.match(member,'^([^|]+)|([^|]+)|([^|]+)$')
 if b then
  if not online[b] or online[b]=='workspace' then online[b]=id end
  if tools[id] then perBrowser[id][b]=true end
 end
end
local count=0
local onlineUsers={}
for b,activeTool in pairs(online) do
 local rawU=redis.call('HGET',KEYS[7],b)
 local isUser=(string.sub(b,1,4)=='usr_')
 local u={clientId=b,name='',role='agent',avatarKey='',section=activeTool,tool=activeTool}
 if rawU then
  local ok,parsed=pcall(cjson.decode,rawU)
  if ok and type(parsed)=='table' then
   u.name=parsed.name or ''
   u.role=parsed.role or u.role
   u.avatarKey=parsed.avatarKey or ''
   u.section=(parsed.section and parsed.section~='' and parsed.section) or activeTool
  end
 end
 if isUser or u.name~='' then
  if u.name=='' then u.name='Signed-in Agent' end
  count=count+1
  table.insert(onlineUsers,u)
 end
end
for _,id in ipairs(ids) do for _ in pairs(perBrowser[id]) do tools[id].online=tools[id].online+1 end end
return cjson.encode({configured=true,onlineNow=count,onlineUsers=onlineUsers,totalUses=total,tools=tools,noteCounts=noteCounts,windowSeconds=90,updatedAt=now,startedAt=tonumber(redis.call('HGET',KEYS[3],'startedAt'))})
`;

function send(res,status,data){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(data));}
async function bodyOf(req){
 if(typeof req.body==='object'&&req.body!==null&&!Buffer.isBuffer(req.body)){if(Buffer.byteLength(JSON.stringify(req.body))>2048)throw Error('large');return req.body;}
 let text=typeof req.body==='string'?req.body:Buffer.isBuffer(req.body)?req.body.toString('utf8'):'';
 if(req.body===undefined){for await(const chunk of req){text+=chunk.toString();if(Buffer.byteLength(text)>2048)throw Error('large');}}
 if(Buffer.byteLength(text)>2048)throw Error('large');return JSON.parse(text);
}
 export default async function handler(req,res){
 if(req.method!=='GET'&&req.method!=='POST'){res.setHeader('Allow','GET, POST');return send(res,405,{error:'Method not allowed'});}
 let action='stats',clientId='',tabId='',tool='',eventId='none',noteId='',userMeta='',cleanName='',cleanRole='agent',cleanAvatar='',cleanSection='';
 if(req.method==='POST'){
  if(!checkSameOrigin(req))return send(res,403,{error:'Origin not allowed'});
  let body;try{body=await bodyOf(req);}catch{return send(res,400,{error:'Invalid request'});}
  const allowed=['action','clientId','tabId','tool','eventId','noteId','userName','userRole','userAvatar','section','idleSec','engaged','registered'];
  if(!body||Array.isArray(body)||Object.keys(body).some(k=>!allowed.includes(k)))return send(res,400,{error:'Invalid request'});
  let userName='',userRole='',userAvatar='',section='',idleSec=0,engaged=false,registered=false;
  ({action,clientId,tabId,tool='',eventId='none',noteId='',userName='',userRole='',userAvatar='',section='',idleSec=0,engaged=false,registered=false}=body);
  if(action==='visit'){
   if(typeof clientId!=='string'||typeof tabId!=='string'||!ID.test(clientId)||!ID.test(tabId))return send(res,400,{error:'Invalid request'});
   const ua=String(req.headers['user-agent']||'').trim();
   const secFetchSite=String(req.headers['sec-fetch-site']||'').toLowerCase();
   const isBot=!ua||ua.length<12||BOT_UA_RE.test(ua)||(secFetchSite&&secFetchSite!=='same-origin'&&secFetchSite!=='none');
   if(!engaged||isBot){
    return send(res,200,{ok:true,counted:false});
   }
   const sbConfigVisit=getSupabaseConfig(process.env);
   if(!sbConfigVisit.configured){
    return send(res,200,{ok:true,counted:false});
   }
   const net=extractClientNetworkInfo(req,process.env);
   if(net.ipHash){
    const rlVisit=await enforceRateLimit(sbConfigVisit,{bucketKey:`usage:post:${net.ipHash}`,windowSec:60,maxRequests:60});
    if(!rlVisit.allowed)return sendRateLimited(res,rlVisit.retryAfterSec,'Too many requests');
   }
   const salt=String(process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY||sbConfigVisit.url||'jpw-visitor-salt');
   const identitySeed=net.rawIp?`${net.rawIp}|${getBrowserFamily(ua)}`:`cid:${clientId}`;
   const visitorHash=createHash('sha256').update(`${salt}|visit|${identitySeed}`).digest('hex').slice(0,32);
   try{
    await supabaseRequest(sbConfigVisit,'/rest/v1/rpc/record_unique_visitor',{
     method:'POST',
     keyType:'secret',
     body:{
      p_visitor_hash:visitorHash,
      p_location:net.location||'',
      p_is_registered:Boolean(registered||clientId.startsWith('usr_')),
     },
    });
    return send(res,200,{ok:true,counted:true});
   }catch{
    return send(res,200,{ok:true,counted:false});
   }
  }
  if(!['heartbeat','leave','use','note-use','page-view'].includes(action)||typeof clientId!=='string'||typeof tabId!=='string'||!ID.test(clientId)||!ID.test(tabId))return send(res,400,{error:'Invalid request'});
  if(action==='note-use'){
   if(typeof noteId!=='string'||!NOTE_ID.test(noteId)||typeof eventId!=='string'||!ID.test(eventId))return send(res,400,{error:'Invalid note event'});
   tool='';
  }else if(action==='page-view'){
   const cleanView=typeof section==='string'?section.trim().toLowerCase():'';
   if(!TRACKABLE_SECTIONS.has(cleanView)||typeof eventId!=='string'||!ID.test(eventId))return send(res,400,{error:'Unknown page section'});
   cleanSection=cleanView;
   tool=`view:${cleanView}`;
   noteId='';
  }else if(action==='heartbeat'){
   if(!tool)tool='workspace';
   if(!HEARTBEAT_TOOLS.includes(tool))return send(res,400,{error:'Unknown tool'});
   noteId='';
   cleanName=typeof userName==='string'?userName.trim().slice(0,48):'';
   cleanRole=userRole==='admin'?'admin':userRole==='agent'?'agent':'guest';
   cleanAvatar=typeof userAvatar==='string'&&SHORT_KEY.test(userAvatar)?userAvatar:'';
   const baseSection=typeof section==='string'&&SHORT_KEY.test(section)?section:tool;
   const safeIdleSec=parseIdleSeconds(idleSec);
   cleanSection=safeIdleSec>0?`${baseSection}__idle_${safeIdleSec}`:baseSection;
   if(cleanName){
    userMeta=JSON.stringify({name:cleanName,role:cleanRole,avatarKey:cleanAvatar,section:cleanSection});
   }
  }else{
   if(action!=='leave'&&!TRACKABLE_TOOLS.has(tool))return send(res,400,{error:'Unknown tool'});
   if(action==='use'&&(typeof eventId!=='string'||!ID.test(eventId)))return send(res,400,{error:'Invalid event'});
   if(action==='leave')tool='';
   noteId='';
  }
 }
 const deployVersion=String(process.env.VERCEL_DEPLOYMENT_ID||process.env.VERCEL_GIT_COMMIT_SHA||'').trim();
 const sbConfig=getSupabaseConfig(process.env);
 const url=process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL||process.env.REDIS_REST_URL,token=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN||process.env.REDIS_REST_TOKEN;
 if(!sbConfig.configured&&(!url||!token))return send(res,503,{configured:false,message:'Usage counter is not connected yet.'});
 let authUser=null;
 let includeOnlineUsers=!sbConfig.configured;
 if(sbConfig.configured){
  const cookies=parseCookies(req);
  if(cookies[ACCESS_COOKIE]||cookies[REFRESH_COOKIE]){
   try{
    const session=await getSessionContext(req,res,{env:process.env,fetchImpl:globalThis.fetch});
    if(session?.authenticated&&session.user){
     authUser=session.user;
     includeOnlineUsers=true;
    }
   }catch{
    authUser=null;
   }
  }
  if(authUser){
   const verifiedId='usr_'+String(authUser.id||'').replace(/[^a-zA-Z0-9_-]/g,'');
   if(action==='heartbeat'){
    if(verifiedId.length>=16&&verifiedId.length<=80)clientId=verifiedId;
    cleanName=String(authUser.publicName||authUser.displayName||'Workspace Agent').trim().slice(0,48);
    cleanRole=authUser.role==='admin'?'admin':'agent';
    cleanAvatar=typeof authUser.avatarKey==='string'&&SHORT_KEY.test(authUser.avatarKey)?authUser.avatarKey:'';
    userMeta=JSON.stringify({name:cleanName,role:cleanRole,avatarKey:cleanAvatar,section:cleanSection});
   }else if(action==='leave'&&verifiedId.length>=16&&verifiedId.length<=80){
    clientId=verifiedId;
   }
  }else if(action==='heartbeat'||action==='leave'){
   // Unauthenticated callers cannot spoof agent names, admin roles, or usr_ presence identities
   cleanName='';
   cleanRole='guest';
   cleanAvatar='';
   userMeta='';
   if(typeof clientId==='string'&&clientId.startsWith('usr_')){
    clientId='anon_'+clientId.slice(4);
   }
  }
 }
 if(sbConfig.configured){
  if(req.method==='POST'){
   const postNet=extractClientNetworkInfo(req,process.env);
   if(postNet.ipHash){
    const rlPost=await enforceRateLimit(sbConfig,{bucketKey:`usage:post:${postNet.ipHash}`,windowSec:60,maxRequests:60});
    if(!rlPost.allowed)return sendRateLimited(res,rlPost.retryAfterSec,'Too many requests');
   }
  }
  try{
   const rpcAction=action==='page-view'?'use':action;
   const sbRes=await supabaseRequest(sbConfig,'/rest/v1/rpc/workspace_usage_sync',{
    method:'POST',
    keyType:'secret',
    body:{
     p_action:rpcAction,
     p_client_id:clientId,
     p_tab_id:tabId,
     p_tool:tool,
     p_note_id:noteId,
     p_event_id:eventId==='none'?'':eventId,
     p_user_name:cleanName,
     p_user_role:cleanRole,
     p_avatar_key:cleanAvatar,
     p_section:cleanSection,
    },
   });
   if(!authUser&&(action==='use'||action==='page-view')&&eventId&&eventId!=='none'&&tool){
    const guestTool=action==='page-view'?`guest-view:${cleanSection}`:`guest:${tool}`;
    await supabaseRequest(sbConfig,'/rest/v1/rpc/workspace_usage_sync',{
     method:'POST',
     keyType:'secret',
     body:{
      p_action:'use',
      p_client_id:clientId,
      p_tab_id:tabId,
      p_tool:guestTool,
      p_note_id:'',
      p_event_id:`${eventId}:g`,
      p_user_name:'',
      p_user_role:'guest',
      p_avatar_key:'',
      p_section:'',
     },
    }).catch(()=>null);
   }
   if(sbRes.ok&&sbRes.data&&typeof sbRes.data==='object'&&sbRes.data.configured){
    return send(res,200,normalizeUsageStats(sbRes.data,deployVersion,{includeOnlineUsers}));
   }
  }catch{
   // Fall through to Upstash Redis if configured
  }
 }
 if(!url||!token)return send(res,503,{configured:true,message:'Live usage is temporarily unavailable.'});
 try{
  const parsed=new URL(url);if(parsed.protocol!=='https:'||!parsed.hostname.endsWith('.upstash.io'))throw Error('config');
  const ip=String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim();
  const rateId=createHash('sha256').update(token+'|'+ip).digest('hex').slice(0,24);
  const prefix=process.env.VERCEL_ENV==='preview'?'jp:{workspace-preview}:usage:v1':'jp:{workspace}:usage:v1';
  const command=['EVAL',SCRIPT,7,prefix+':live',prefix+':counts',prefix+':meta',prefix+':event:'+eventId,prefix+':rate:'+rateId,prefix+':note-counts',prefix+':users',action,clientId,tabId,tool,Date.now(),noteId,userMeta];
  const response=await fetch(parsed.href.replace(/\/$/,''),{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(command),signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error('upstream');const result=await response.json();if(result.error||typeof result.result!=='string')throw Error('upstream');const stats=JSON.parse(result.result);
  if(stats.limited)return send(res,429,{configured:true,error:'Too many requests'});
  return send(res,200,normalizeUsageStats(stats,deployVersion,{includeOnlineUsers}));
 }catch{return send(res,503,{configured:true,message:'Live usage is temporarily unavailable.'});}
}
