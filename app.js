const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)]
const icons={
office:'M4 21V3h11v18M15 9h5v12M2 21h20M8 7h3m-3 4h3m-3 4h3m-2 6v-2',
home:'M3 10l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4m8-4v4',
dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
insights:'M4 20v-7m6 7V4m6 16V9m5 11v-6',
history:'M3 11a9 9 0 1 1 2 7M3 4v7h6m3-4v6l3 2',
settings:'M10 2h4l1 3 3-1 3 4-2 3v2l2 3-3 4-3-1-1 3h-4l-1-3-3 1-3-4 2-3v-2L3 8l3-4 3 1zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
moon:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
pin:'M12 22S4 15 4 9a8 8 0 0 1 16 0q0 6-8 13M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
target:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 9-9m-4 1v3h3',
left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',down:'M6 9l6 6 6-6',plus:'M12 5v14M5 12h14',close:'M6 6l12 12M6 18 18 6',
holiday:'M5 22V4q4-3 8 0t8 0v10q-4 3-8 0t-8 0',off:'M3 7h14v7q0 5-5 5H8q-5 0-5-5zM17 8q8 3 0 6M7 2v2m5-2v2M2 22h17',
annual:'M2 12Q12-6 22 12H2m10 0v7q-1 5-5 1',sick:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',check:'M4 12l5 5L20 6'
}
const I=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>`,
B=(a,l,k='',c='',title='')=>`<button type="button" data-a="${a}" class="${c}" ${title?`title="${title}" aria-label="${title}"`:''}>${k?I(k):''}${l}</button>`,
esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;'),
fmt=(s,o={day:'numeric',month:'short',year:'numeric'})=>date(s).toLocaleDateString('en-AU',{timeZone:'UTC',...o}),
mn=s=>fmt(s,{month:'long',year:'numeric'}), pct=n=>n==null?'No attendance recorded':+(n.toFixed(2))+'%',
names={office:'Office',home:'Work from home',annual:'Annual leave',sick:'Sick leave',holiday:'Public holiday',off:'Off',plus:'Unrecorded'},
types=Object.keys(names).slice(0,4),weekdays='Mon Tue Wed Thu Fri Sat Sun'.split(' '),
periods=['This month','This week','Fortnight','This quarter','This year','Last month','Last three months','Last six months','Custom'],
dialog=$('dialog'),main=$('main'),media=matchMedia('(prefers-color-scheme: dark)')
let db,p,R,today,w,m,page='Dashboard',period=0,from,to,undo,demo=false,real,notice,filter={},pending
const data=()=>({version:1,p,R}),calc=(a,b)=>stats(a,b,p,R,today),monthly=s=>calc(month(s),add(month(s,1),-1)),
status=s=>blocked(s,p)||[R[s]?.type||'plus',names[R[s]?.type||'plus']],
warning=(a,b)=>a<'2026-01-01'||b>'2027-12-31'||p.state!=='NSW'?'<p class="warn">Only NSW 2026–27 holidays are verified. Check other dates and add local days off in Settings.</p>':''
function toast(t,u=false){
 clearTimeout(notice);$('aside').innerHTML=esc(t)+(u?B('undo','Undo'):'');$('aside').className='show'
 notice=setTimeout(()=>$('aside').className='',5500)
}
function save(done=()=>{}){
 if(demo)return done()
 if(!db)return toast('Temporary change only. Download a backup.')
 const tx=db.transaction('app','readwrite')
 tx.oncomplete=done
 tx.onabort=()=>toast('Could not save. Download a backup.')
 tx.objectStore('app').put(data(),'personal')
}
function init(v){
 p=structuredClone(v?.p||defaults);R=structuredClone(v?.R||{})
 today=localDay(p.zone);w=monday(today);m=from=month(today);to=add(month(today,1),-1);undo=null;filter={}
 render()
}
const req=indexedDB.open('intoday-pages',1)
req.onupgradeneeded=()=>req.result.createObjectStore('app')
req.onsuccess=()=>{db=req.result;db.transaction('app').objectStore('app').get('personal').onsuccess=e=>init(e.target.result)}
req.onerror=()=>{init();toast('Storage unavailable. Changes are temporary.')}
function render(){
 const dark=p.theme==='dark'||p.theme==='system'&&media.matches
 document.body.className=(dark?'dark ':'')+p.motion
 $('header').innerHTML=`<div class="bar"><button class="brand" data-a="go:Dashboard"><img alt="" src="${p.indy&&motion()?'indy.svg':'icon192.png'}">InToday</button><nav>${['Dashboard','Calendar','Insights','History'].map(n=>B('go:'+n,n,n.toLowerCase(),page===n?'active':'')).join('')}</nav><div class="row">${B('theme','',dark?'sun':'moon','plain','Switch theme')}${B('settings','','settings','plain','Settings')}${B('settings',esc(p.initials),'','avatar','Profile')}</div></div>`
 main.innerHTML=(demo?`<div class="warn">Demo mode · Sample records only ${B('demo','Exit demo')}</div>`:'')+({Dashboard:dashboard,Calendar:calendar,Insights:insights,History:historyPage}[page]())+`<footer>Your personal office tracker. · ${demo?'Demo data':db?'Stored in this browser only':'Temporary storage'} ${B('backup','Back up data')} ${undo?B('undo','Undo last change'):''}</footer>`
 if(page==='History')rows()
 animate()
}
media.onchange=()=>p&&render()
function dashboard(){
 const hr=+new Date().toLocaleString('en-GB',{timeZone:p.zone,hour:'2-digit',hourCycle:'h23'}),x=monthly(today),[k,label]=status(today)
 return `<section class="hero"><img class="photo" alt="" src="scene${p.scene}.webp"><div class="copy">
 <div class="meta">${I('calendar')}${fmt(today,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}<i></i>${esc(p.place)}, ${esc(p.state)}</div>
 <h1>Good ${hr<12?'morning':hr<18?'afternoon':'evening'}, <span>${esc(p.name)}!</span></h1>
 <div class="sub">Your personal office tracker.</div>
 <div class="actions">${blocked(today,p)?B('day:'+today,esc(label),k):B('quick:office','I’m in the Office','office','primary')+B('quick:home','Working from Home','home')+B('day:'+today,'More '+I('down'),'','glass')}</div>
 <div class="status">${types.includes(k)?I('check'):'<b></b>'} Today · ${k==='plus'?'Not recorded yet':esc(label)} ${blocked(today,p)?'· Excluded':B('day:'+today,'','edit','plain','Edit today')}</div></div>
 <div class="scenes">${I('pin')}${p.scene?'Sydney Harbour':'Martin Place, Sydney'} ${B('scene:0','','',p.scene?'':'on','Martin Place')}${B('scene:1','','',p.scene?'on':'','Sydney Harbour')}</div></section>
 ${warning(month(today),today)}<div class="metrics">
 ${metric('Attendance',x.actual==null?'—':pct(x.actual),x.actual==null?pct(p.target)+' target':pct(p.target)+' target','',x)}
 ${metric('Office days',x.office,'of '+x.need+' required','office')}
 ${metric('Work from home',x.home,'days recorded','home')}
 ${metric('Office days needed',x.more,x.more>x.left.length?'Check missing days':x.more?'to reach '+pct(p.target):'Target reached','target')}
 </div>${week()}${calendar()}${insights()}`
}
function ring(n){return `<svg class="ring" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20"/><circle cx="24" cy="24" r="20" pathLength="100" stroke-dasharray="${n||0} 100"/><path d="M15 29l7-7 4 4 7-8m-5 0h5v5"/></svg>`}
function metric(label,n,h,k,x){return `<article>${x?ring(x.actual):`<em class="${k}">${I(k)}</em>`}<div>${label}<strong>${n}</strong><small>${x&&x.actual==null?'No attendance recorded':h}</small></div></article>`}
function controls(id){return `<div class="row">${B(id+':-1','','left','','Previous '+id)}${B(id+':0','Today')}${B(id+':1','','right','','Next '+id)}</div>`}
function week(){
 return `<section class="panel"><div class="heading"><h2>My Week</h2><span>${fmt(w,{day:'numeric',month:'short'})} – ${fmt(add(w,6))}</span>${controls('week')}${B('bulk:week','Edit week','edit','soft')}</div>${warning(w,add(w,6))}<div class="grid week">${days(w,add(w,6)).map((s,i)=>cell(s,i,true)).join('')}</div></section>`
}
function cell(s,i,large=false){
 const [k,l]=status(s),note=R[s]?.note,plan=s>today&&types.includes(k)
 return B('day:'+s,`<div>${large?weekdays[i]+' ':''}<b>${+s.slice(-2)}</b>${s===today?' <u>Today</u>':''}</div><span>${I(k)}<span>${plan?'Planned · ':''}${esc(l)}</span></span>${note?`<small>${esc(note)}</small>`:''}`,'',`cell ${k} ${s===today?'now':''}`,esc(fmt(s)+' '+l+(note?' · '+note:'')))
}
function calendar(){
 let x=monthly(m),end=add(month(m,1),-1)
 return `<section class="panel"><div class="heading"><h2>${mn(m)}</h2><input type="month" aria-label="Select month" id="month" min="1900-01" max="2099-12" value="${m.slice(0,7)}">${controls('month')}${B('bulk:month','Bulk edit','edit','soft')}</div>${warning(m,end)}
 <div class="grid cal">${weekdays.map(d=>`<center>${d}</center>`).join('')+'<div></div>'.repeat(dow(m))+days(m,end).map((s,i)=>cell(s,i)).join('')}</div>
 <div class="mobileHolidays">${days(m,end).filter(s=>status(s)[0]==='holiday').map(s=>`<p>${fmt(s)} · ${esc(status(s)[1])}</p>`).join('')}</div><div class="legend">${Object.keys(names).map(k=>`<span><em class="${k}">${I(k)}</em>${names[k]}</span>`).join('')}</div>
 <p>${x.total} days · ${x.eligible} eligible · ${x.office} office · ${x.home} home · ${x.holiday} holidays · ${x.annual} annual leave · ${x.sick} sick leave · ${x.empty} unrecorded · ${x.left.length} remaining</p>
 <div class="heading"><strong>${pct(x.actual)}</strong>${B('print','Monthly PDF')}${B('forecast','What if?','target','primary')}</div><div id="forecast">${forecast(x)}</div></section>`
}
function forecast(x){
 const project=x.eligible?pct((x.office+x.planned.length)*100/x.eligible):'—'
 return `${p.indy?`<span class="indy" aria-hidden="true"><img alt="" src="${motion()?'indy.svg':'icon192.png'}"></span>`:''}<h3>Your Attendance Forecast</h3><p>${esc(p.name)}, ${!x.eligible?'there are no eligible days.':!x.more?'you’ve reached your '+p.target+'% target!':`you need ${x.more} more office days to reach ${p.target}%. ${x.more>x.left.length?'<b class="warn">Not reachable with remaining days alone.</b>':`You can work from home on ${x.left.length-x.more} of the ${x.left.length} remaining days.`}`}</p>
 <p>${x.office} of ${x.need} required · ${x.planned.length} planned office · ${project} projected if only planned and completed office days count across all eligible days.</p>
 <details><summary>${x.missing.length} missing past records</summary>${x.missing.map(s=>B('day:'+s,fmt(s))).join('')}</details>`
}
function range(){
 let a=month(today),b=add(month(a,1),-1)
 switch(period){
 case 1:a=monday(today);b=add(a,6);break
 case 2:a=monday(today);b=add(a,13);break
 case 3:a=month(a,-((+a.slice(5,7)-1)%3));b=add(month(a,3),-1);break
 case 4:a=a.slice(0,4)+'-01-01';b=add(month(a,12),-1);break
 case 5:b=add(a,-1);a=month(a,-1);break
 case 6:a=month(a,-2);break
 case 7:a=month(a,-5);break
 case 8:return [from,to]
 }
 return [a,b]
}
const opts=(list,v)=>list.map((n,i)=>`<option value="${i}" ${i===v?'selected':''}>${n}</option>`).join('')
function insights(){
 let [a,b]=range(),x=calc(a,b),months=Array.from({length:12},(_,i)=>month(b,i-11)),ms=months.map(monthly)
 let line=ms.map((z,i)=>z.actual==null?'':`<circle cx="${i*40+20}" cy="${104-z.actual}" r="3"/>${i&&ms[i-1].actual!=null?`<path d="M${i*40-20} ${104-ms[i-1].actual}L${i*40+20} ${104-z.actual}"/>`:''}`).join('')
 return `<section class="panel"><div class="heading"><h2>Attendance insights</h2><select aria-label="Period" id="period">${opts(periods,period)}</select>${period===8?`<input type="date" id="from" aria-label="From" value="${from}" max="${to}"><input type="date" id="to" aria-label="To" value="${to}" min="${from}">`:''}</div>
 ${warning(a,b)}<p>${fmt(a)} – ${fmt(b)}</p><div class="summary">${ring(x.actual)}<strong>${pct(x.actual)}</strong> ${x.office} office · ${x.home} home · ${x.eligible} eligible</div>
 <div class="compare"><div style="width:${x.actual||0}%"></div></div>
 <p>${x.office?weekdays[x.freq.indexOf(Math.max(...x.freq))]:'—'} most frequent · ${+(x.office/Math.max(1,Math.ceil((date(b<today?b:today)-date(monday(a))+86400000)/604800000))).toFixed(2)} office days per elapsed week</p>
 ${forecast(x)}<h3>Daily activity</h3><div class="heat">${days(a,b).map(s=>B('day:'+s,'','',status(s)[0],esc(fmt(s)+' '+status(s)[1]))).join('')}</div>
 <h3>12 months to ${mn(b)}</h3>${warning(months[0],b)}<p>Office attendance (%) · Missing months have no point</p>
 <svg class="trend" viewBox="0 0 480 108">${line}</svg>
 <div class="bars">${ms.map((z,i)=>`<div title="${mn(months[i])}"><div style="height:${z.office*3}px"></div><div style="height:${z.home*3}px"></div><small>${fmt(months[i],{month:'short'})}</small></div>`).join('')}</div><p>Office days (blue) and home days (sky)</p>
 <details><summary>Monthly history</summary>${months.map((s,i)=>`<p>${mn(s)} · ${ms[i].office} office · ${ms[i].home} home · ${pct(ms[i].actual)}</p>`).join('')}</details></section>`
}
const options=t=>types.map(k=>`<option value="${k}" ${k===t?'selected':''}>${names[k]}</option>`).join('')
function historyPage(){
 return `<section class="panel"><div class="heading"><h2>History</h2>${['CSV','XLSX','Backup','Restore'].map(k=>B(k.toLowerCase(),k)).join('')}</div>
 <div class="heading" id="filters"><input name="q" placeholder="Search notes or dates" value="${esc(filter.q)}"><select aria-label="Status" name="type"><option value="">All statuses</option>${options(filter.type)}</select>${['after','before'].map((k,i)=>`<label>${i?'To':'From'} <input name="${k}" type="date" value="${esc(filter[k])}"></label>`).join('')}${B('reset','Reset')}</div><div id="rows"></div></section>`
}
const filtered=()=>Object.keys(R).sort().reverse().filter(s=>(!filter.type||R[s].type===filter.type)&&(!filter.after||s>=filter.after)&&(!filter.before||s<=filter.before)&&[s,fmt(s,{weekday:'long'}),R[s].note,names[R[s].type]].join(' ').toLowerCase().includes((filter.q||'').toLowerCase()))
function rows(){
 $('#rows').innerHTML=filtered().map(s=>`<div class="log"><b>${fmt(s,{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</b><span>${names[R[s].type]} ${blocked(s,p)?'· Excluded':s>today?'· Planned':''}</span><span>${esc(R[s].note)}</span><small>Edited ${fmt(localDay(p.zone,new Date(R[s].modified)))}</small>${B('day:'+s,'Edit')}${B('delete:'+s,'Delete')}</div>`).join('')||'<p>No matching records. Use the calendar to record a day.</p>'
}
function show(title,html){
 dialog.innerHTML=`<div class="heading"><h2>${title}</h2>${B('close','','close','plain','Close')}</div>${html}`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function editor(a,b){
 let bulk=a!==b,r=bulk?null:R[a],stop=blocked(a,p)
 if(!bulk&&stop)return show(fmt(a),`<p>${esc(stop[1])} · Excluded from attendance</p>${r?B('delete:'+a,'Clear stored record'):''}${B('settings','Settings')}`)
 show(bulk?'Update selected days':fmt(a,{weekday:'long',day:'numeric',month:'long',year:'numeric'}),`<form id="edit">
 ${bulk?`<div class="choices">${days(a,b).filter(s=>!blocked(s,p)).map(s=>`<label><input type="checkbox" name="day" value="${s}">${fmt(s,{day:'numeric',weekday:'short'})}</label>`).join('')}</div>${B('all','Select all')}`:`<input type="hidden" name="day" value="${a}">`}
 <div class="choices">${types.map(k=>`<label class="${k}"><input required type="radio" name="type" value="${k}" ${k===r?.type?'checked':''}>${I(k)}${names[k]}</label>`).join('')}${bulk?'<label><input type="radio" name="type" value="clear">Clear records</label>':''}</div>
 <label>Notes<textarea maxlength="2000" name="note" placeholder="${bulk?'Blank keeps existing notes':'Optional personal note'}">${esc(r?.note)}</textarea></label>
 <div class="heading"><button class="primary">${a>today?'Save plan':'Save changes'}</button>${r?B('delete:'+a,'Clear record'):''}</div></form>`)
}
function settings(){
 const field=(k,n,t='text',extra='')=>`<label>${n}<input name="${k}" type="${t}" value="${esc(p[k])}" ${extra}></label>`,
 check=(k,n)=>`<label><input type="checkbox" name="${k}" ${p[k]?'checked':''}>${n}</label>`
 show('Settings',`<form id="prefs"><div class="pair">${field('name','Display name','text','maxlength="32" required')}${field('initials','Initials','text','maxlength="3" required')}${field('place','Location','text','required')}${field('state','State · NSW holiday rules','text','required')}${field('zone','Timezone (IANA)','text','required')}${field('target','Target %','number','min="0" max="100" required')}${field('start','Track from','date')}${field('alarm','Daily reminder while open','time')}
 ${['theme','motion'].map((k,i)=>`<label>${i?'Animation':'Theme'}<select name="${k}">${(i?['Full','Subtle','Off']:['light','dark','system']).map(n=>`<option ${p[k]===n?'selected':''}>${n}</option>`).join('')}</select></label>`).join('')}</div>
 <h3>Working days</h3><div class="choices">${weekdays.map((d,i)=>`<label><input name="week" type="checkbox" value="${i}" ${p.week.includes(i)?'checked':''}>${d}</label>`).join('')}</div>
 <div class="pair">${check('hol','Exclude NSW holidays')}${check('bank','Exclude Bank Holiday')}${check('annual','Exclude annual leave')}${check('sick','Exclude sick leave')}${check('indy','Show Indy')}</div>
 <p>Leave settings affect eligible days only. Actual attendance uses office and home records.</p>
 <label>Custom days off · one YYYY-MM-DD and name per line<textarea name="custom" placeholder="2027-01-15 Office closed">${Object.entries(p.off).map(([s,n])=>s+' '+esc(n)).join('\n')}</textarea></label>
 <button class="primary">Save settings</button></form>
 <h3>Local storage</h3><p>Clearing browser data removes your records. Save a backup before changing browsers.</p>
 <div class="heading">${B('backup','Backup JSON')}${B('restore','Restore')}${B('demo',demo?'Exit demo':'Try demo')}${B('erase','Delete all data','','danger')}</div>`)
}
function change(list,t,note){
 undo=structuredClone(data());let prev=monthly(today).more
 for(let s of list)if(t==='clear')delete R[s];else R[s]={type:t,note:note||list.length===1?note:R[s]?.note||'',modified:new Date().toISOString()}
 dialog.close();render()
 const win=prev&&!monthly(today).more
 save(()=>toast(win?'Monthly office target reached!':t==='clear'?'Record cleared':names[t]+' saved',true))
 if(win&&motion())for(let i=0;i<35;i++){
 let d=document.createElement('i');d.className='confetti';document.body.append(d)
 d.animate([{transform:'translate(0,0)'},{transform:`translate(${Math.random()*90-45}vw,${Math.random()*60-45}vh) rotate(360deg)`,opacity:0}],1000).onfinish=()=>d.remove()
 }
}
const validDate=s=>typeof s==='string'&&/^(19|20|21)\d\d-\d\d-\d\d$/.test(s)&&isFinite(date(s))&&iso(date(s))===s
function validate(v){
 let {p,R}=v
 const obj=o=>o&&typeof o==='object'&&!Array.isArray(o)
 if(v.version!==1||!obj(p)||!obj(R)||!obj(p.off)||!Array.isArray(p.week)||!p.week.length||!p.week.every(i=>Number.isInteger(i)&&i>=0&&i<7)||!Number.isInteger(p.target)||p.target<0||p.target>100||!['Full','Subtle','Off'].includes(p.motion)||!['light','dark','system'].includes(p.theme)||![0,1].includes(p.scene)||p.start&&!validDate(p.start)||!Object.keys(defaults).every(k=>typeof defaults[k]===typeof p[k])||!Object.entries(p.off).every(([s,l])=>validDate(s)&&typeof l==='string')||!Object.entries(R).every(([s,r])=>validDate(s)&&types.includes(r.type)&&typeof r.note==='string'&&typeof r.modified==='string'&&isFinite(Date.parse(r.modified))))throw Error('Invalid backup or settings')
 localDay(p.zone)
 return v
}
document.onsubmit=e=>{
 e.preventDefault();let f=new FormData(e.target)
 if(e.target.id==='edit'){
 let list=f.getAll('day');if(!list.length)return alert('Select at least one day.')
 if(list.length>1&&!confirm('Apply this change to '+list.length+' dates?'))return
 change(list,f.get('type'),f.get('note'))
 }else{
 let q={...p,off:{}}
 for(let k in q)if(typeof q[k]==='boolean')q[k]=f.has(k);else if(f.has(k))q[k]=f.get(k)
 q.target=+q.target;q.week=f.getAll('week').map(Number)
 for(let line of f.get('custom').split('\n'))if(line.trim())q.off[line.trim().slice(0,10)]=line.trim().slice(10).trim()||'Day off'
 try{validate({version:1,p:q,R})}catch{return alert('Check timezone, working weekdays and dates (1900–2199).')}
 p=q;today=localDay(p.zone);undo=null;dialog.close();save();render();toast('Settings saved')
 }
}
function scenario(){
 const x=monthly(m)
 show('What if? · '+mn(m),`<p>${pct(x.actual)} actual · ${p.target}% target · ${x.office} of ${x.need} office days</p><p>Select remaining office days. Plans are preselected. All other eligible dates contribute zero office days in this scenario. Your records won’t change.</p><div class="choices">${x.left.map(s=>`<label><input name="what" type="checkbox" ${x.planned.includes(s)?'checked':''}>${fmt(s)}</label>`).join('')}</div><h3 id="projection"></h3>`)
 project()
}
function project(){
 let x=monthly(m),n=x.office+all('[name=what]:checked').length
 $('#projection').textContent=x.eligible?pct(n*100/x.eligible)+' projected · '+Math.max(0,x.need-n)+' more needed':'No eligible days'
}
document.onclick=e=>{
 const action=e.target.closest('[data-a]')?.dataset.a
 if(!action)return
 let [k,v]=action.split(':')
 switch(k){
 case 'go':page=v;render();scrollTo(0,0);return
 case 'settings':return settings()
 case 'close':return dialog.close()
 case 'theme':p.theme=document.body.classList.contains('dark')?'light':'dark';save();break
 case 'scene':p.scene=+v;save();break
 case 'week':w=+v?add(w,7*v):monday(today);break
 case 'month':m=+v?month(m,+v):month(today);break
 case 'day':return editor(v,v)
 case 'bulk':return v==='week'?editor(w,add(w,6)):editor(m,add(month(m,1),-1))
 case 'all':all('[name=day]').forEach(el=>el.checked=true);return
 case 'quick':return change([today],v,R[today]?.note||'')
 case 'delete':return change([v],'clear','')
 case 'undo':if(undo){R=undo.R;undo=null;save();toast('Change undone')}break
 case 'forecast':return scenario()
 case 'reset':filter={};break
 case 'demo':
 dialog.close()
 if(demo){demo=false;init(real)}else{
 real=structuredClone(data());demo=true;let sample={}
 days(month(today,-11),today).forEach((s,i)=>{if(!blocked(s,p))sample[s]={type:i%5<3?'office':'home',note:'Demo',modified:new Date().toISOString()}})
 init({p,R:sample})
 }
 return
 case 'erase':if(confirm('Permanently delete all records and reset settings in this mode?')){dialog.close();init();save()}return
 case 'backup':return download('json',JSON.stringify(data(),null,2))
 case 'restore':{
 let input=document.createElement('input');input.type='file';input.accept='.json'
 input.onchange=async()=>{
 try{
 pending=validate(JSON.parse(await input.files[0].text()))
 let keys=Object.keys(pending.R).sort()
 show('Restore backup?',`<p>${esc(pending.p.name)} · ${pending.p.target}% target · ${keys.length} records</p><p>${keys.length?keys[0]+' – '+keys.at(-1):'Empty history'}</p>${keys.slice(-4).map(s=>`<p>${s} · ${names[pending.R[s].type]}</p>`).join('')}<p>This will replace all current records and settings.</p>${B('confirm','Replace data','','primary')}`)
 }catch{alert('Invalid backup. No data changed.')}
 }
 input.click();return
 }
 case 'confirm':dialog.close();init(pending);save();toast('Backup restored');return
 case 'csv':case 'xlsx':return exportTable(k,[['Date','Weekday','Status','Notes','Modified','Treatment'],...filtered().map(s=>[s,fmt(s,{weekday:'long'}),names[R[s].type],R[s].note,R[s].modified,blocked(s,p)?'Excluded':s>today?'Plan':'Recorded'])])
 case 'print':document.body.classList.add('printing');window.print();document.body.classList.remove('printing');return
 }
 render()
}
document.oninput=e=>{
 let el=e.target
 if(el.closest('#filters')){filter[el.name]=el.value;rows()}
 if(el.name==='what')project()
}
document.onchange=e=>{
 let {id,value}=e.target
 if(id==='month'&&validDate(value+'-01'))m=value+'-01'
 else if(id==='period')period=+value
 else if(id==='from'&&validDate(value)&&value<=to)from=value
 else if(id==='to'&&validDate(value)&&value>=from)to=value
 else return
 render()
}
const motion=()=>p.motion!=='Off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
 if(e.isIntersecting&&motion())e.target.animate([{opacity:.25,transform:'translateY(9px)'},{opacity:1,transform:'none'}],310)
}))
function animate(){
 observer.disconnect()
 if(!motion())return
 all('.panel,.metrics,.trend,.bars').forEach(el=>observer.observe(el))
 if(p.motion==='Full'){
 all('.cell').forEach((el,i)=>el.animate([{transform:'translateY(5px)',opacity:.55},{transform:'none',opacity:1}],{duration:220,delay:i%7*25}))
 all('article strong').forEach(el=>{
 let n=Number(el.textContent);if(!n)return
 const start=performance.now()
 function tick(time){let t=Math.max(0,Math.min(1,(time-start)/350));el.textContent=Math.round(t*n);if(t<1)requestAnimationFrame(tick)}
 requestAnimationFrame(tick)
 })
 }
}
document.onpointermove=e=>{
 if(p?.motion==='Full'&&motion())document.body.style.setProperty('--dx',(e.clientX/innerWidth-.5)*10+'px')
}
window.onscroll=()=>{if(p&&motion())document.body.style.setProperty('--zoom',1.015+Math.min(.06,scrollY/5000))}
let reminded=''
setInterval(()=>{
 if(!p||document.hidden)return
 const d=localDay(p.zone)
 if(d!==today&&!dialog.open){today=d;w=monday(d);m=month(d);render()}
 if(p.alarm&&reminded!==d&&!R[d]&&!blocked(d,p)&&new Date().toLocaleTimeString('en-GB',{timeZone:p.zone,hour:'2-digit',minute:'2-digit'})>=p.alarm){
 reminded=d;toast('Remember to record today’s attendance');if(!dialog.open)editor(d,d)
 }
},30000)

if(/^https?:$/.test(location.protocol)&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>toast('Offline cache unavailable'))

