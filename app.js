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

function payrollDate(value){
 let year,month,day,m=value.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4}|\d{2})$/);
 if(m){month=Number(m[1]);day=Number(m[2]);year=Number(m[3]);if(m[3].length===2)year+=2000;}
 else {m=value.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return null;year=Number(m[1]);month=Number(m[2]);day=Number(m[3]);}
 const date=new Date(Date.UTC(year,month-1,day));
 if(date.getUTCFullYear()!==year||date.getUTCMonth()!==month-1||date.getUTCDate()!==day)return null;
 return {time:date.getTime(),text:`${String(month).padStart(2,'0')}/${String(day).padStart(2,'0')}/${year}`};
}
function payrollMoney(value){
 let text=value.trim(),negative=false;
 if(text.startsWith('(')!==text.endsWith(')'))return null;
 if(text.startsWith('(')){negative=true;text=text.slice(1,-1).trim();}
 text=text.replace(/\$/g,'').replace(/\s/g,'');
 if(!/^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}$/.test(text))return null;
 const sign=text.startsWith('-')||negative?-1:1;
 const [whole,fraction]=text.replace(/^[+-]/,'').replaceAll(',','').split('.');
 const cents=Number(whole)*100+Number(fraction);
 return Number.isSafeInteger(cents)?cents*sign:null;
}
function parsePayrollStatement(raw){
 const clean=s=>s.replace(/\u00a0/g,' ').replace(/\\([*_.])/g,'$1').trim();
 const lines=raw.replace(/\r\n?/g,'\n').split('\n').map(clean).filter(s=>s&&!/^```/.test(s));
 const blocks=[];let current=null;const heading=[];
 for(const line of lines){
  const m=line.match(/^\s*\|?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[\/-]\d{1,2}[\/-](?:\d{4}|\d{2}))(?=\s|\||$)(.*)$/);
  if(m){current={date:m[1],lines:[],index:blocks.length};blocks.push(current);if(m[2].trim())current.lines.push(m[2].trim());}
  else if(current)current.lines.push(line);else heading.push(line);
 }
 const amountOnly=/\bamount\b/i.test(heading.join(' '))&&!/running\s*(?:total|balance)|\bbalance\b/i.test(heading.join(' '));
 const moneyToken='(?:\\(\\s*)?[+-]?\\s*\\$?\\s*(?:\\d{1,3}(?:,\\d{3})+|\\d+)\\.\\d{2}\\s*\\)?';
 const tail=new RegExp('^(.*?)('+moneyToken+')\\s+('+moneyToken+')\\s*$');
 const records=[],unreadable=[];let withdrawals=0;
 for(const block of blocks){
  const cells=block.lines.flatMap(s=>s.split(/[\t|]/)).map(s=>s.trim()).filter(Boolean);
  let at=cells.findIndex(s=>payrollMoney(s)!==null),amount=null,description='';
  if(at>=0){
   const money=cells.slice(at).filter(s=>payrollMoney(s)!==null);
   if(money.length>=2||amountOnly){amount=payrollMoney(cells[at]);description=cells.slice(0,at).join(' ');}
  }
  if(amount===null){
   const inline=block.lines.join(' ').replace(/\|/g,' ').match(tail);
   if(inline){amount=payrollMoney(inline[2]);description=inline[1].trim();}
  }
  description=description.replace(/^(?:py|dp|oi|cc|ka|ld|lc|kc)(?:\s*,\s*(?:py|dp|oi|cc|ka|ld|lc|kc))*\s+/i,'').replace(/\*\*/g,'').trim();
  const date=payrollDate(block.date);
  if(!date||amount===null||!description){unreadable.push({date:block.date,text:block.lines.join(' '),reason:!date?'Invalid or incomplete transaction date':amount===null?'Amount and running total could not be separated':'Transaction description is missing'});continue;}
  if(amount<=0){withdrawals++;continue;}
  records.push({date:date.text,time:date.time,cents:amount,description,index:block.index});
 }
 return {records,unreadable,withdrawals,totalRows:blocks.length};
}
function findPayrollDeposits(parsed,keyword){
 const normalized=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
 const term=normalized(keyword);if(!term)return {rows:[],matched:0,unreadableMatches:0,skippedRows:[],couldAffectRecent:false};
 const all=parsed.records.filter(r=>normalized(r.description).includes(term)).sort((a,b)=>b.time-a.time||a.index-b.index);
 const rows=all.slice(0,4),skippedRows=parsed.unreadable.filter(r=>normalized(r.text).includes(term));
 const couldAffectRecent=skippedRows.some(row=>{const date=payrollDate(row.date);return rows.length<4||!date||date.time>=rows[rows.length-1].time;});
 return {rows,matched:all.length,unreadableMatches:skippedRows.length,skippedRows,couldAffectRecent};
}
function formatPayrollDeposits(rows){return rows.map(r=>`${r.date} - ${new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(r.cents/100)}`).join('\n');}
function payrollAverage(rows){
 if(!rows.length)return null;
 const sum=rows.reduce((total,row)=>total+BigInt(row.cents),0n),count=BigInt(rows.length);
 return Number((sum+count/2n)/count);
}
function formatPayrollSummary(rows,includeAverage=true){
 const deposits=formatPayrollDeposits(rows),average=payrollAverage(rows);
 if(!deposits||average===null||!includeAverage)return deposits;
 return deposits+'\n\nAverage per paycheck: '+new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(average/100);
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
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('output').value)}catch{$('output').focus();$('output').select();if(!document.execCommand('copy')){message('The output is selected. Press Ctrl+C to copy.');return;}}globalThis.JPUsage?.trackCopy('chat-formatter',$('output').value);$('copylabel').textContent='Copied to clipboard';clearTimeout(timer);timer=setTimeout(()=>$('copylabel').textContent='Copy transcript',2200)};
function view(mode){
 const tools=mode===true,payoff=mode==='payoff',home=mode==='home',payroll=mode==='payroll';
 $('page-heading').hidden=home;
 $('homeview').hidden=!home;$('toolview').hidden=!tools;$('formatview').hidden=tools||payoff||home||payroll;$('payoffview').hidden=!payoff;$('payrollview').hidden=!payroll;
 $('home-nav').classList.toggle('active',home);$('all').classList.toggle('active',tools);$('formatter').classList.toggle('active',!tools&&!payoff&&!home&&!payroll);$('payoff-nav').classList.toggle('active',payoff);$('payroll-nav').classList.toggle('active',payroll);$('example').hidden=tools||payoff||home||payroll;
 const title=home?'JP Workspace':tools?'All tools':payoff?'Payoff responses':payroll?'Payroll Deposit Finder':'Chat formatter';$('crumb').textContent=home?'Home':title;$('title').textContent=title;document.title=home?'JP Workspace':'JP Workspace | '+title;
 $('description').textContent=home?'Chat records, payoff responses, and deposit tools in one place.':tools?'Work tools by John Paul Lacaron.':payoff?'Prepare payoff quotes and payment authorizations for your brand.':payroll?'Find the four most recent matching deposits in a DecisionLogic transaction table.':'Paste a Five9 conversation. Copy a clean record into EpicLoan.';
 globalThis.JPUsage?.setTool(home||tools?null:payroll?'payroll-deposits':payoff?($('pay-view').hidden?'pif-quote':'pay-off'):'chat-formatter');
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
function responseMode(pay){$('quote-view').hidden=pay;$('pay-view').hidden=!pay;$('quote-tab').classList.toggle('selected',!pay);$('pay-tab').classList.toggle('selected',pay);$('quote-tab').setAttribute('aria-pressed',String(!pay));$('pay-tab').setAttribute('aria-pressed',String(pay));if(!$('payoffview').hidden)globalThis.JPUsage?.setTool(pay?'pay-off':'pif-quote');}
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
 const usageText=id==='copy-quote'?text:generatedPayoff.full;
 const label=$(id).textContent;
 try{await navigator.clipboard.writeText(text)}catch{
  const prior=output.value;output.value=text;output.focus();output.select();
  if(!document.execCommand('copy')){(id==='copy-quote'?$('quote-status'):$('pay-status')).textContent='The response is selected. Press Ctrl+C to copy.';return;}
  output.value=prior;
 }
 globalThis.JPUsage?.trackCopy(id==='copy-quote'?'pif-quote':'pay-off',usageText);
 $(id).textContent='Copied';setTimeout(()=>$(id).textContent=label,1800);
}
for(const [id,section] of [['copy-quote','full'],['copy-payoff','full'],['copy-question','question'],['copy-consent','consent'],['copy-followup','followup']])$(id).onclick=()=>copyResponse(id,section);
phoneNote();updateResponses();

let payrollParsed={records:[],unreadable:[],withdrawals:0,totalRows:0};
const payrollExample=`Date\tType Code\tDescription\tAmount\tRunning Total
10/11/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,140.25\t$1,500.00
11/08/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,250.50\t$1,600.00
11/09/26\tka,ld\tSAMPLE LOGISTICS - REPAYMENT\t($100.00)\t$1,500.00
09/13/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,100.00\t$1,400.00
10/25/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,180.75\t$1,540.00
09/27/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,120.00\t$1,460.00
11/09/26\tlc,dp\tUNRELATED TRANSFER\t$200.00\t$1,700.00`;
function updatePayroll(reparse=false){
 if(reparse)payrollParsed=parsePayrollStatement($('payroll-raw').value);
 const keyword=$('payroll-keyword').value.trim(),found=findPayrollDeposits(payrollParsed,keyword),rows=found.rows;
 const output=formatPayrollSummary(rows);$('payroll-output').value=output;$('payroll-copy').disabled=!output;$('payroll-copy').textContent='Copy results';
 $('payroll-clear').disabled=!$('payroll-raw').value&&!keyword;$('payroll-source-count').textContent=payrollParsed.totalRows+' transactions / '+payrollParsed.records.length+' positive deposits';
 $('payroll-match-count').textContent=rows.length+' shown / '+found.matched+' matching deposits';
 $('payroll-status').textContent=!$('payroll-raw').value?'Paste the full transaction table to start.':!keyword?'Enter all or part of the payroll name.':!payrollParsed.totalRows?'No transaction dates recognized. Paste the table text, including dates and amounts.':!found.matched?(found.unreadableMatches?'No readable matching deposits. Review the skipped rows below.':'No positive deposits match this keyword.'):found.couldAffectRecent?'Showing '+rows.length+' readable matching deposit'+(rows.length===1?'':'s')+'. Review skipped rows below; a recent deposit may be missing.':rows.length<4?'Only '+rows.length+' matching deposit'+(rows.length===1?' was':'s were')+' found. Paste older transactions to find up to four.':'Showing the four most recent matching deposits.';
 if(rows.length)$('payroll-status').textContent+=' Average based on the '+rows.length+' deposit'+(rows.length===1?'':'s')+' shown.';
 $('payroll-warning').hidden=!payrollParsed.unreadable.length;
 $('payroll-warning').textContent=found.unreadableMatches?found.unreadableMatches+' matching row(s) were skipped. '+(found.couldAffectRecent?'Results include only readable deposits and may omit a recent deposit.':'The skipped rows are older than the four deposits shown. ')+(rows.length?' You can copy the displayed deposits and their average.':'')+' Review the skipped rows below.':payrollParsed.unreadable.length+' transaction row(s) could not be read. Check the pasted table if transactions appear to be missing.';
 $('payroll-skipped').hidden=!found.skippedRows.length;$('payroll-skipped-body').replaceChildren();
 for(const row of found.skippedRows){const item=document.createElement('div'),title=document.createElement('strong'),text=document.createElement('p');title.textContent=row.date+' / '+row.reason;text.textContent=row.text;item.appendChild(title);item.appendChild(text);$('payroll-skipped-body').appendChild(item);}
 $('payroll-review').hidden=!rows.length;$('payroll-review-body').replaceChildren();
 for(const row of rows){const tr=document.createElement('tr');for(const value of [row.date,new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(row.cents/100),row.description]){const td=document.createElement('td');td.textContent=value;tr.appendChild(td);}$('payroll-review-body').appendChild(tr);}
}
$('payroll-raw').addEventListener('input',()=>updatePayroll(true));$('payroll-keyword').addEventListener('input',()=>updatePayroll());
$('payroll-clear').onclick=()=>{$('payroll-raw').value='';$('payroll-keyword').value='';updatePayroll(true);$('payroll-raw').focus()};
$('payroll-example').onclick=()=>{$('payroll-raw').value=payrollExample;$('payroll-keyword').value='logistics';updatePayroll(true)};
$('payroll-paste').onclick=async()=>{try{$('payroll-raw').value=await navigator.clipboard.readText();updatePayroll(true)}catch{$('payroll-status').textContent='Click the statement box and paste using Ctrl+V.';$('payroll-raw').focus()}};
$('payroll-copy').onclick=async()=>{const value=$('payroll-output').value;if($('payroll-copy').disabled||!value)return;try{await navigator.clipboard.writeText(value)}catch{$('payroll-output').focus();$('payroll-output').select();if(!document.execCommand('copy')){$('payroll-status').textContent='Results are selected. Press Ctrl+C to copy.';return;}}globalThis.JPUsage?.trackCopy('payroll-deposits',value);$('payroll-copy').textContent='Copied';setTimeout(()=>$('payroll-copy').textContent='Copy results',1800)};
updatePayroll(true);

(()=>{
 const tools=['chat-formatter','pif-quote','pay-off','payroll-deposits'];
 let currentTool=null,busy=false,snapshot=null,queue=[],stopped=false,again=false;
 const seen=new Map();
 const uuid=()=>globalThis.crypto?.randomUUID?crypto.randomUUID():Date.now().toString(36)+'_'+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);
 let clientId;const tabId=uuid();
 try{clientId=localStorage.getItem('jp-workspace.presence-id.v1');if(!/^[a-zA-Z0-9_-]{16,80}$/.test(clientId||'')){clientId=uuid();localStorage.setItem('jp-workspace.presence-id.v1',clientId);}}catch{clientId=uuid();}
 const available=globalThis.location&&['http:','https:'].includes(location.protocol);
 function number(value){return Number.isSafeInteger(value)&&value>=0?value.toLocaleString():'—';}
 function status(text){$('usage-status').textContent=text;}
 function paint(data){
  snapshot=data;$('usage-online').textContent=number(data.onlineNow);$('usage-total').textContent=number(data.totalUses);
  for(const tool of tools){$('online-'+tool).textContent=number(data.tools?.[tool]?.online);$('uses-'+tool).textContent=number(data.tools?.[tool]?.uses);}
  $('tool-online').textContent=currentTool?number(data.tools?.[currentTool]?.online):'—';$('tool-uses').textContent=currentTool?number(data.tools?.[currentTool]?.uses):'—';
  status('Live counts update about every 30 seconds. Online is an estimate of visible tool tabs, not a count of unique people.');
 }
 async function request(body){
  const response=await fetch('/api/usage',{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(10000)});
  const data=await response.json();
  if(!response.ok){if(data.configured===false)status('Usage counter is not connected yet.');else status('Live counts are temporarily unavailable. The tools still work.');return null;}
  if(!data.configured||!data.tools)throw Error('stats');paint(data);return data;
 }
 function payload(action,tool){return {action,tool,clientId,tabId};}
 async function tick(){
  if(!available||stopped||document.visibilityState==='hidden')return;
  if(busy){again=true;return;}
  busy=true;
  try{
   if(queue.length){const result=await request(queue[0]);if(result){queue.shift();if(queue.length)again=true;}}
   if(currentTool)await request(payload('heartbeat',currentTool));else await request();
  }catch{status('Live counts are temporarily unavailable. The tools still work.');}finally{busy=false;if(again){again=false;tick();}}
 }
 function leave(){
  if(!available||!currentTool)return;
  const body=JSON.stringify(payload('leave',currentTool));
  try{if(navigator.sendBeacon){navigator.sendBeacon('/api/usage',new Blob([body],{type:'application/json'}));}else fetch('/api/usage',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});}catch{}
 }
 async function fingerprint(text){
  if(globalThis.crypto?.subtle&&globalThis.TextEncoder){const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');}
  let hash=2166136261;for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619);}return String(hash>>>0)+':'+text.length;
 }
 globalThis.JPUsage={
  setTool(tool){
   const next=tools.includes(tool)?tool:null;
   if(next!==currentTool){leave();currentTool=next;}
   $('tool-activity').hidden=!currentTool;
   if(snapshot)paint(snapshot);if(available)tick();
  },
  async trackCopy(tool,text){
   if(!available||!tools.includes(tool)||!text)return;
   let signature;try{signature=await fingerprint(text);}catch{return;}
   const key=tool+':'+signature,now=Date.now();
   if(seen.has(key)&&now-seen.get(key)<300000)return;
   seen.set(key,now);if(seen.size>200)seen.delete(seen.keys().next().value);
   const event={...payload('use',tool),eventId:uuid()};queue.push(event);if(queue.length>20)queue.shift();tick();
  }
 };
 if(!available){status('Live counters are available on the hosted website.');return;}
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')leave();else tick();});
 window.addEventListener('pagehide',()=>{leave();stopped=true;});window.addEventListener('pageshow',()=>{stopped=false;tick();});
 setInterval(tick,30000);tick();
})();

function navigateWorkspace(mode,section){
 const hashes={home:'#home',formatter:'#chat-formatter',payoff:'#payoff-responses',payroll:'#payroll-deposits',tools:'#tools',quote:'#pif-quote',pay:'#pay-off'};
 const hash=hashes[section||mode]||hashes.home;
 if(globalThis.location&&globalThis.history&&location.hash!==hash)history.pushState(null,'',hash);
 view(mode==='formatter'?false:mode==='tools'?true:mode);
 if(section==='quote')responseMode(false);if(section==='pay')responseMode(true);
 if(globalThis.window?.scrollTo)window.scrollTo({top:0,behavior:'auto'});
}
function restoreWorkspaceRoute(){
 const hash=globalThis.location?.hash||'#home';
 const mode=hash==='#chat-formatter'?false:hash==='#tools'?true:hash==='#payroll-deposits'?'payroll':['#payoff-responses','#pif-quote','#pay-off'].includes(hash)?'payoff':'home';
 view(mode);if(hash==='#pif-quote')responseMode(false);if(hash==='#pay-off')responseMode(true);
}
$('home-nav').onclick=()=>navigateWorkspace('home');
$('brand').onclick=e=>{e.preventDefault();navigateWorkspace('home')};
$('formatter').onclick=$('opentool').onclick=$('home-formatter').onclick=()=>navigateWorkspace('formatter');
$('all').onclick=()=>navigateWorkspace('tools');
$('payoff-nav').onclick=$('openpayoff').onclick=$('home-payoff').onclick=()=>navigateWorkspace('payoff');
$('home-quote').onclick=()=>navigateWorkspace('payoff','quote');$('home-pay').onclick=()=>navigateWorkspace('payoff','pay');
$('quote-tab').onclick=()=>navigateWorkspace('payoff','quote');$('pay-tab').onclick=()=>navigateWorkspace('payoff','pay');
$('payroll-nav').onclick=$('home-payroll').onclick=$('openpayroll').onclick=()=>navigateWorkspace('payroll');
if(globalThis.window?.addEventListener){window.addEventListener('popstate',restoreWorkspaceRoute);window.addEventListener('hashchange',restoreWorkspaceRoute);}
restoreWorkspaceRoute();
