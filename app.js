(()=>{
 const key='jp-workspace.theme.v1',root=document.documentElement,button=document.getElementById('theme-toggle'),label=document.getElementById('theme-label');
 let preference='';
 try{const saved=localStorage.getItem(key);if(saved==='dark'||saved==='light')preference=saved;}catch{}
 const media=globalThis.window?.matchMedia?window.matchMedia('(prefers-color-scheme: dark)'):null;
 function apply(theme){
  root.dataset.theme=theme;root.style.colorScheme=theme;
  const dark=theme==='dark';button.setAttribute('aria-pressed',String(dark));button.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');button.title=dark?'Switch to light mode':'Switch to dark mode';label.textContent=dark?'Light mode':'Dark mode';
 }
 apply(preference||(media?.matches?'dark':'light'));
 button.addEventListener('click',()=>{preference=root.dataset.theme==='dark'?'light':'dark';apply(preference);try{localStorage.setItem(key,preference);}catch{}});
 if(media?.addEventListener)media.addEventListener('change',event=>{if(!preference)apply(event.matches?'dark':'light')});
})();


const paths={chat:'M21 11a8 8 0 0 1-8 8H6l-4 3 1-6a8 8 0 1 1 18-5Z M7 8h9 M7 12h6',clipboard:'M8 4H5v18h14V4h-3 M8 2h8v5H8z',reset:'M3 10a9 9 0 1 1 1 8 M3 4v6h6',file:'M5 2h10l5 5v15H5z M14 2v6h6 M9 12h7 M9 16h7',lock:'M5 10h14v12H5z M8 10V6a4 4 0 0 1 8 0v4',copy:'M8 8h13v13H8z M16 8V3H3v13h5',arrow:'M4 12h15 M13 6l6 6-6 6',info:'M12 11v6 M12 7v.1 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0'};
document.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[el.dataset.icon]+'"/></svg>'});

function parseTranscript(raw) {
 const entries=[], names=[]; let current=null, ignored=0, hasCampaignHeader=false, subject='', leadingCount=0;
 const lines=raw.replace(/\r\n?/g,'\n').split('\n').map(s=>s.trim()).filter(Boolean);
 const timePattern=/^\d{1,2}:\d{2}(?::\d{2})?\s*[ap]m$/i;
 const headerName=s=>s.trim().replace(/^\*\*(.*?)\*\*$/,'$1').replace(/^__(.*?)__$/,'$1').trim();
 const isSystem=name=>/^(system message|system|.*\bcampaign)$/i.test(name);
 const isName=name=>isSystem(name)||names.includes(name)||/^[\p{Lu}\p{Lt}][\p{L}'’.-]*(?:\s+[\p{Lu}\p{Lt}][\p{L}'’.-]*){0,5}$/u.test(name);
 for(let i=0;i<lines.length;i++){
  const line=lines[i];
  // The interaction title can appear once above the campaign header.
  if(i===0 && /\bcampaign(?:\s*\d{1,2}:\d{2}\s*[ap]m)?$/i.test(headerName(lines[1]||''))){subject=line;continue;}
  const combined=line.match(/^(.+?)\s*(\d{1,2}:\d{2}(?::\d{2})?\s*[ap]m)\s*$/i);
  let name='',time='';
  if(combined && isName(headerName(combined[1]))){name=headerName(combined[1]);time=combined[2];}
  else if(timePattern.test(lines[i+1]||'') && isName(headerName(line))){name=headerName(line);time=lines[++i];}
  if(name){const system=isSystem(name);if(/\bcampaign$/i.test(name)&&!names.length)hasCampaignHeader=true;current={name,time,system};if(!system&&!names.includes(name))names.push(name);continue;}
  const notice=line.match(/^(.*?)The customer may have been disconnected(.*)$/i);
  if(notice){const name=notice[1].trim();if(names.includes(name))current={name,time:'',system:false};entries.push({name:'System',time:'',system:true,text:'The customer may have been disconnected'+notice[2]});continue;}
  if(/^Chat terminated by (?:the )?(?:agent|customer)\.?$/i.test(line)){entries.push({name:'System',time:current?.time||'',system:true,text:line});continue;}
  if(!current){entries.push({name:'',time:'',system:false,unattributed:true,text:line});leadingCount++;continue;}entries.push({...current,text:line});
 }
 return {entries,names,ignored,hasCampaignHeader,subject,leadingCount};
}
function detectTranscriptRoles(parsed){
 const names=parsed.names,normalize=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const lead=parsed.entries.filter(e=>e.unattributed).map(e=>e.text).join(' '),normalizedLead=normalize(lead);
 const selfMatch=normalizedLead.match(/\bmy name is (.+)/);
 const selves=selfMatch?names.filter(n=>selfMatch[1]===normalize(n)||selfMatch[1].startsWith(normalize(n)+' ')):[];
 const addressed=lead.match(/^(?:hi|hello|hey)\s+([^,.!\n]+)[,.!]/i);
 const recipients=addressed?names.filter(n=>normalize(n)===normalize(addressed[1])||normalize(n).split(' ')[0]===normalize(addressed[1])):[];
 if(names.length===2&&selves.length===1&&recipients.length===1&&selves[0]!==recipients[0])return {customer:selves[0],agent:recipients[0],openingSpeaker:selves[0],reason:'opening greeting'};
 const greetingAgents=[...new Set(parsed.entries.filter(e=>!e.system&&!e.unattributed&&/\bthank you for contacting\b|\bbefore i can access your account\b/i.test(e.text)).map(e=>e.name))];
 if(names.length===2&&greetingAgents.length===1){const agent=greetingAgents[0];return {agent,customer:names.find(n=>n!==agent),openingSpeaker:selves.length===1?selves[0]:'',reason:'agent introduction'};}
 if(parsed.hasCampaignHeader&&names.length===2)return {customer:names[0],agent:names[1],openingSpeaker:'',reason:'full chat header'};
 return {customer:'',agent:'',openingSpeaker:selves.length===1?selves[0]:'',reason:''};
}
function formatTranscript(parsed,options){
 const opening=parsed.hasCampaignHeader?parsed.entries.find(e=>!e.system):null;
 const concern=opening?.name===options.customer && (!parsed.subject||opening.text.toLowerCase()===parsed.subject.toLowerCase())?opening:null;
 const lines=parsed.entries.filter(e=>!e.system||(options.system&&/^Chat terminated by (?:the )?(?:agent|customer)\.?$/i.test(e.text))).map(e=>{
  const speaker=e.unattributed?(options.openingSpeaker||''):e.name;
  const role=e.system?'System':e===concern?'Customer Concern':speaker&&speaker===options.customer?'Customer':speaker&&speaker===options.agent?(options.label||'Advice'):speaker||'Unassigned';
  return `${options.timestamps&&e.time?'['+e.time+'] ':''}${role}: ${e.text}`;
 });
 if(parsed.hasCampaignHeader&&parsed.subject&&!concern)lines.unshift('Customer Concern: '+parsed.subject);
 return lines.join('\n');
}

const defaultBrandPhones={
 'Minto Money':'(844) 456-4686',
 'Birch Lending':'(833) 742-4724',
 'Three Sticks Lending':'(844) 328-1024',
 'Willow Lake Lending':'(855) 857-5253',
 'Deer Creek Lending':'(877) 522-3337',
 'Desert Ridge Lending':'(877) 380-3778',
 'Rise Up Lending':'(855) 609-7473',
 'River Valley':'(833) 987-4837',
};
const payoffBrands=Object.keys(defaultBrandPhones);
function localDateValue(now=new Date()){return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;}
function responseDate(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return '';
 const [year,month,day]=value.split('-').map(Number),d=new Date(year,month-1,day);
 if(d.getFullYear()!==year||d.getMonth()!==month-1||d.getDate()!==day)return '';
 return `${String(month).padStart(2,'0')}/${String(day).padStart(2,'0')}/${String(year).slice(-2)}`;
}
function responseAmount(value){
 const text=String(value).trim().replace(/^\$\s*/,'');
 if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(text))return '';
 const amount=Number(text.replaceAll(',',''));
 if(!Number.isFinite(amount)||amount<=0||!Number.isSafeInteger(Math.round(amount*100)))return '';
 return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(amount);
}
function responsePhone(value){const digits=String(value).replace(/\D/g,'');return /^(?:1)?\d{10}$/.test(digits);}
function makeQuote({amount,date,today=localDateValue()}){
 const money=responseAmount(amount),formattedDate=responseDate(date);
 if(!money||!formattedDate)return '';
 const sameDay=date===today;
 return `Your payoff amount as of ${formattedDate} is ${money}. The payoff amount quoted is only good for ${sameDay?'today':formattedDate} since the interest accumulates daily. Would you like to have your payoff scheduled ${sameDay?'today':'for '+formattedDate}?`;
}
function makePayoff({brand,name,amount,paymentDate,authorizationDate,lastFour,phone,today=localDateValue()}){
 const money=responseAmount(amount),payment=responseDate(paymentDate),authorization=responseDate(authorizationDate),customer=String(name).trim().replace(/\s+/g,' ');
 if(!payoffBrands.includes(brand)||!customer||!money||!payment||!authorization||!/^\d{4}$/.test(lastFour)||!responsePhone(phone))return null;
 const question='Alright, will you be using your checking account information on file to make the payment?';
 const consent=`${authorizationDate===today?'Today I am':'I am'} scheduling your request to pay this loan in full. You, ${customer}, have agreed to make a payment to ${brand} in the amount of ${money} on ${payment} via your bank account on file ending in ${lastFour}. You are authorizing this transaction on ${authorization}. Please say (Yes) if you agree to this payment.`;
 const followup=`Please note that processing may take up to 3 business days. Once this payment has been posted successfully, this account will be paid in full and you will receive an email notification. If you have any additional questions, please contact our Customer Care Team at ${String(phone).trim()}.`;
 return {question,consent,followup,full:[question,consent,followup].join('\n\n')};
}

const $=id=>document.getElementById(id);let parsed={entries:[],names:[],ignored:0},timer,manualRoles=false,manualOpening=false,detectedRoles={};
const demo=`DCL Chat Campaign8:16 am
System Message8:16 am
Your expected wait time to be serviced by an agent is 4 minutes
Sample Customer8:22 am
Billing question
Sample Agent8:23 am
Hi, thank you for contacting us. How may I help you today?
Sample Customer8:25 am
Can I change my payment date?
I have a question about next week.
Sample Agent8:25 am
I can review the available options on your account.
Sample Customer8:26 am
Thank you.
Sample AgentThe customer may have been disconnected so your messages will not be received by the customer.
Bye
Sample Agent8:28 am
Chat terminated by the agent`;
function message(text){$('warning').hidden=!text;$('warning').textContent=text;}
function update(source=false){
 if(source){
  parsed=parseTranscript($('raw').value);detectedRoles=detectTranscriptRoles(parsed);
  const oldCustomer=$('customer').value,oldAgent=$('agent').value,oldOpening=$('opening-speaker').value;
  if(!parsed.names.includes(oldCustomer)||!parsed.names.includes(oldAgent))manualRoles=false;
  for(const key of ['customer','agent','opening-speaker']){
   const old=key==='customer'?oldCustomer:key==='agent'?oldAgent:oldOpening;
   $(key).replaceChildren();$(key).add(new Option(parsed.names.length?'Choose speaker':'Detected after paste',''));
   parsed.names.forEach(name=>$(key).add(new Option(name,name)));
   $(key).value=key==='opening-speaker'?(manualOpening&&parsed.names.includes(old)?old:detectedRoles.openingSpeaker||''):(manualRoles?old:detectedRoles[key]||'');
  }
  $('opening-field').hidden=!parsed.leadingCount;$('speaker-checks').hidden=!parsed.names.length&&!parsed.leadingCount;
 }
 const conflict=!!$('customer').value&&$('customer').value===$('agent').value;
 const missingRoles=parsed.names.length>1?(!$('customer').value||!$('agent').value):(!$('customer').value&&!$('agent').value);
 const missingOpening=parsed.leadingCount&&!$('opening-speaker').value;
 const output=formatTranscript(parsed,{customer:$('customer').value,agent:$('agent').value,openingSpeaker:$('opening-speaker').value,label:$('label').value,system:$('system').checked,timestamps:$('timestamps').checked});
 $('output').value=output;$('output').hidden=!output;$('empty').hidden=!!output;$('empty').style.display=output?'none':'block';$('hint').hidden=!!$('raw').value;$('rawcount').textContent=$('raw').value.length.toLocaleString()+' characters';$('outcount').textContent=(output?output.split('\n').length:0)+' lines / '+output.length.toLocaleString()+' characters';$('copy').disabled=!output||conflict||missingRoles||!!missingOpening;$('clear').disabled=!$('raw').value;$('ready').textContent=!output?'AWAITING INPUT':conflict||missingRoles||missingOpening?'CONFIRM SPEAKERS':'READY TO COPY';$('copylabel').textContent='Copy transcript';
 $('role-status').textContent=!parsed.names.length?'':manualRoles?'Using your speaker selections.':detectedRoles.reason?'Speakers detected from the '+detectedRoles.reason+'. Check the selections before copying.':'Select the customer or agent. The first speaker is not assumed to be the customer.';
 message(conflict?'Choose a different person for each role.':$('raw').value&&!parsed.names.length?'Opening text is preserved, but no speaker headers were found. Include at least one named speaker and timestamp.':$('raw').value&&missingRoles?'The roles are unclear in this partial chat. Select the customer or agent above before copying.':missingOpening?'Opening messages have no speaker header. Choose who sent them above; no timestamp will be invented.':parsed.leadingCount?'Opening messages were preserved without timestamps because none were copied.':parsed.names.length>2?'Additional speakers keep their names in the output. Review before copying.':'');
}
$('raw').addEventListener('input',()=>update(true));
for(const key of ['label','timestamps','system'])$(key).addEventListener('change',()=>update());
for(const key of ['customer','agent'])$(key).addEventListener('change',()=>{manualRoles=true;const other=key==='customer'?'agent':'customer';if(parsed.names.length===2)$(other).value=parsed.names.find(n=>n!==$(key).value)||'';else if($(key).value===$(other).value)$(other).value='';update()});
$('opening-speaker').addEventListener('change',()=>{manualOpening=true;update()});
$('example').onclick=()=>{manualRoles=false;manualOpening=false;$('raw').value=demo;update(true)};
$('clear').onclick=()=>{manualRoles=false;manualOpening=false;$('raw').value='';update(true);$('raw').focus()};
$('paste').onclick=async()=>{try{manualRoles=false;manualOpening=false;$('raw').value=await navigator.clipboard.readText();update(true)}catch{message('Click the original conversation box and paste using Ctrl+V.');$('raw').focus()}};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('output').value)}catch{$('output').focus();$('output').select();if(!document.execCommand('copy')){message('The output is selected. Press Ctrl+C to copy.');return;}}$('copylabel').textContent='Copied to clipboard';clearTimeout(timer);timer=setTimeout(()=>$('copylabel').textContent='Copy transcript',2200)};
function view(mode){
 const tools=mode===true,payoff=mode==='payoff',home=mode==='home';
 $('page-heading').hidden=home;
 $('homeview').hidden=!home;$('toolview').hidden=!tools;$('formatview').hidden=tools||payoff||home;$('payoffview').hidden=!payoff;
 $('home-nav').classList.toggle('active',home);$('all').classList.toggle('active',tools);$('formatter').classList.toggle('active',!tools&&!payoff&&!home);$('payoff-nav').classList.toggle('active',payoff);$('example').hidden=tools||payoff||home;
 const title=home?'JP Workspace':tools?'All tools':payoff?'Payoff responses':'Chat formatter';$('crumb').textContent=home?'Home':title;$('title').textContent=title;document.title=home?'JP Workspace':'JP Workspace | '+title;
 $('description').textContent=home?'Chat records and payoff responses, in one place.':tools?'Work tools by John Paul Lacaron.':payoff?'Prepare payoff quotes and payment authorizations for your brand.':'Paste a Five9 conversation. Copy a clean record into EpicLoan.';
}
$('all').onclick=()=>view(true);$('formatter').onclick=$('opentool').onclick=$('home-formatter').onclick=()=>view(false);$('brand').onclick=e=>{e.preventDefault();view('home')};$('home-nav').onclick=()=>view('home');update(true);
$('payoff-nav').onclick=$('openpayoff').onclick=()=>view('payoff');
$('home-payoff').onclick=()=>view('payoff');
$('home-quote').onclick=()=>{responseMode(false);view('payoff')};$('home-pay').onclick=()=>{responseMode(true);view('payoff')};

const phoneStoreKey='jp-workspace.brand-phones.v2';
const brandPhones={...defaultBrandPhones};let phoneStorageAvailable=true,generatedPayoff=null;
try{const stored=JSON.parse(localStorage.getItem(phoneStoreKey)||'{}');for(const brand of payoffBrands){if(typeof stored?.[brand]==='string'&&responsePhone(stored[brand]))brandPhones[brand]=stored[brand];}}catch{phoneStorageAvailable=false;}
payoffBrands.forEach(brand=>$('pay-brand').add(new Option(brand,brand)));
for(const id of ['quote-date','pay-date','pay-authdate'])$(id).value=localDateValue();
$('pay-phone').value=brandPhones[$('pay-brand').value]||'';
function phoneNote(){
 const known=!!brandPhones[$('pay-brand').value];
 $('phone-note').textContent=!phoneStorageAvailable?'The number is prefilled. Changes can be used for this session, but browser storage is unavailable.':known?'Customer service number prefilled for this brand. Any edits are remembered in this browser.':'Enter the correct number for this brand. Valid numbers are remembered in this browser.';
}
function updateResponses(){
 const amount=$('quote-amount').value,date=$('quote-date').value;
 const quote=makeQuote({amount,date});$('quote-output').value=quote;$('copy-quote').disabled=!quote;$('copy-quote').textContent='Copy quote';
 $('quote-status').textContent=quote?'Ready to copy.':amount&&!responseAmount(amount)?'Enter a positive amount with up to 2 decimal places.':'Enter the amount and select a valid quote date.';
 $('quote-status').classList.toggle('valid',!!quote);$('use-quote').disabled=!responseAmount(amount);
 generatedPayoff=makePayoff({brand:$('pay-brand').value,name:$('pay-name').value,amount:$('pay-amount').value,paymentDate:$('pay-date').value,authorizationDate:$('pay-authdate').value,lastFour:$('pay-lastfour').value,phone:$('pay-phone').value});
 $('pay-output').value=generatedPayoff?.full||'';
 for(const [id,text] of [['copy-payoff','Copy full response'],['copy-question','Copy question'],['copy-consent','Copy authorization'],['copy-followup','Copy follow-up']]){$(id).disabled=!generatedPayoff;$(id).textContent=text;}
 const missing=[];
 if(!$('pay-name').value.trim())missing.push('customer full name');
 if(!responseAmount($('pay-amount').value))missing.push('valid payment amount');
 if(!/^\d{4}$/.test($('pay-lastfour').value))missing.push('exactly 4 bank account digits');
 if(!responseDate($('pay-date').value))missing.push('ACH payment date');
 if(!responseDate($('pay-authdate').value))missing.push('authorization date');
 if(!responsePhone($('pay-phone').value))missing.push('10-digit brand phone number');
 $('pay-status').textContent=generatedPayoff?'Ready to copy. Review the details before sending.':'Enter '+missing.join(', ')+'.';
 $('pay-status').classList.toggle('valid',!!generatedPayoff);
}
function responseMode(pay){$('quote-view').hidden=pay;$('pay-view').hidden=!pay;$('quote-tab').classList.toggle('selected',!pay);$('pay-tab').classList.toggle('selected',pay);$('quote-tab').setAttribute('aria-pressed',String(!pay));$('pay-tab').setAttribute('aria-pressed',String(pay));}
$('quote-tab').onclick=()=>responseMode(false);$('pay-tab').onclick=()=>responseMode(true);
for(const id of ['quote-amount','quote-date','pay-name','pay-amount','pay-date','pay-authdate','pay-lastfour'])$(id).addEventListener('input',updateResponses);
$('pay-brand').addEventListener('change',()=>{$('pay-phone').value=brandPhones[$('pay-brand').value]||'';phoneNote();updateResponses()});
$('pay-phone').addEventListener('input',()=>{
 const phone=$('pay-phone').value.trim();
 if(responsePhone(phone)){
  brandPhones[$('pay-brand').value]=phone;
  try{localStorage.setItem(phoneStoreKey,JSON.stringify(brandPhones));}catch{phoneStorageAvailable=false;}
 }
 phoneNote();updateResponses();
});
$('use-quote').onclick=()=>{if(responseAmount($('quote-amount').value))$('pay-amount').value=$('quote-amount').value;updateResponses()};
$('response-clear').onclick=()=>{for(const id of ['quote-amount','pay-name','pay-amount','pay-lastfour'])$(id).value='';for(const id of ['quote-date','pay-date','pay-authdate'])$(id).value=localDateValue();updateResponses()};
async function copyResponse(id,section){
 const output=id==='copy-quote'?$('quote-output'):$('pay-output');
 const text=id==='copy-quote'?output.value:generatedPayoff?.[section];if(!text)return;
 const label=$(id).textContent;
 try{await navigator.clipboard.writeText(text)}catch{
  const prior=output.value;output.value=text;output.focus();output.select();
  if(!document.execCommand('copy')){(id==='copy-quote'?$('quote-status'):$('pay-status')).textContent='The response is selected. Press Ctrl+C to copy.';return;}
  output.value=prior;
 }
 $(id).textContent='Copied';setTimeout(()=>$(id).textContent=label,1800);
}
for(const [id,section] of [['copy-quote','full'],['copy-payoff','full'],['copy-question','question'],['copy-consent','consent'],['copy-followup','followup']])$(id).onclick=()=>copyResponse(id,section);
phoneNote();updateResponses();

function navigateWorkspace(mode,section){
 const hashes={home:'#home',formatter:'#chat-formatter',payoff:'#payoff-responses',tools:'#tools',quote:'#pif-quote',pay:'#pay-off'};
 const hash=hashes[section||mode]||hashes.home;
 if(globalThis.location&&globalThis.history&&location.hash!==hash)history.pushState(null,'',hash);
 view(mode==='formatter'?false:mode==='tools'?true:mode);
 if(section==='quote')responseMode(false);if(section==='pay')responseMode(true);
 if(globalThis.window?.scrollTo)window.scrollTo({top:0,behavior:'auto'});
}
function restoreWorkspaceRoute(){
 const hash=globalThis.location?.hash||'#home';
 const mode=hash==='#chat-formatter'?false:hash==='#tools'?true:['#payoff-responses','#pif-quote','#pay-off'].includes(hash)?'payoff':'home';
 view(mode);if(hash==='#pif-quote')responseMode(false);if(hash==='#pay-off')responseMode(true);
}
$('home-nav').onclick=()=>navigateWorkspace('home');
$('brand').onclick=e=>{e.preventDefault();navigateWorkspace('home')};
$('formatter').onclick=$('opentool').onclick=$('home-formatter').onclick=()=>navigateWorkspace('formatter');
$('all').onclick=()=>navigateWorkspace('tools');
$('payoff-nav').onclick=$('openpayoff').onclick=$('home-payoff').onclick=()=>navigateWorkspace('payoff');
$('home-quote').onclick=()=>navigateWorkspace('payoff','quote');$('home-pay').onclick=()=>navigateWorkspace('payoff','pay');
$('quote-tab').onclick=()=>navigateWorkspace('payoff','quote');$('pay-tab').onclick=()=>navigateWorkspace('payoff','pay');
if(globalThis.window?.addEventListener){window.addEventListener('popstate',restoreWorkspaceRoute);window.addEventListener('hashchange',restoreWorkspaceRoute);}
restoreWorkspaceRoute();
