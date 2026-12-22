const iso=d=>d.toISOString().slice(0,10), date=s=>new Date(s+'T00:00:00Z'),
add=(s,n)=>iso(new Date(+date(s)+86400000*n)), dow=s=>(date(s).getUTCDay()+6)%7,
monday=s=>add(s,-dow(s)), month=(s,n=0)=>{let d=date(s.slice(0,7)+'-01');d.setUTCMonth(d.getUTCMonth()+n);return iso(d)},
days=(a,b)=>Array.from({length:Math.round((date(b)-date(a))/86400000)+1},(_,i)=>add(a,i)),
localDay=(zone,d=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone}).format(d),
defaults={name:'there',initials:'IT',place:'Sydney',state:'NSW',zone:'Australia/Sydney',target:50,start:'',week:[0,1,2,3,4],hol:true,bank:false,annual:true,sick:true,off:{},theme:'light',motion:'Full',indy:true,alarm:'',scene:0}
const cache={}
function holidays(y){
 if(cache[y])return cache[y]
 const h={},key=m=>y+'-'+m,mon=(m,n=0)=>add(key(m+'-01'),(7-dow(key(m+'-01')))%7+n*7)
 // Gregorian Easter, Meeus/Jones/Butcher
 const f=Math.floor,a=y%19,b=f(y/100),c=y%100,d=f(b/4),e=b%4,g=f((b-f((b+8)/25)+1)/3),j=(19*a+b-d-g+15)%30,l=(32+2*e+2*f(c/4)-j-c%4)%7,r=j+l-7*f((a+11*j+22*l)/451)+114
 const easter=iso(new Date(Date.UTC(y,f(r/31)-1,r%31+1)))
 ;['Good Friday','Easter Saturday','Easter Sunday','Easter Monday'].forEach((n,i)=>h[add(easter,i-2)]=n)
 h[key('01-01')]="New Year’s Day"
 if(dow(key('01-01'))>4)h[mon('01')]='New Year’s Day (observed)'
 const aus=key('01-26')
 h[dow(aus)>4?add(aus,7-dow(aus)):aus]='Australia Day'
 h[key('04-25')]='ANZAC Day'
 if(y===2026||y===2027)h[key(y===2026?'04-27':'04-26')]='ANZAC Day (additional)'
 h[mon('06',1)]='King’s Birthday';h[mon('10')]='Labour Day';h[mon('08')]='Bank Holiday'
 for(const [v,t] of [[25,'Christmas Day'],[26,'Boxing Day']]){
 const k=key('12-'+v);h[k]=t;if(dow(k)>4)h[add(k,2)]=t+' (observed)'
 }
 return cache[y]=h
}
function blocked(s,p){
 const h=holidays(+s.slice(0,4))[s]
 if(h&&(h==='Bank Holiday'?p.bank:p.hol))return ['holiday',h]
 if(p.off[s])return ['off',p.off[s]]
 if(!p.week.includes(dow(s)))return ['off','Off']
 if(p.start&&s<p.start)return ['off','Before tracking']
 return null
}
function stats(a,b,p,records,today){
 let x={total:0,eligible:0,office:0,home:0,annual:0,sick:0,holiday:0,missing:[],left:[],planned:[],empty:0,freq:Array(7).fill(0)}
 for(const s of days(a,b)){
 x.total++
 const stop=blocked(s,p)
 if(stop){if(stop[0]==='holiday')x.holiday++;continue}
 const t=records[s]?.type
 if(t==='annual'||t==='sick'){x[t]++;if(!p[t])x.eligible++;continue}
 x.eligible++
 if(!t)x.empty++
 if(t&&s<=today){x[t]++;if(t==='office')x.freq[dow(s)]++}
 else if(s<today)x.missing.push(s)
 else {x.left.push(s);if(t==='office')x.planned.push(s)}
 }
 x.actual=x.office+x.home?100*x.office/(x.office+x.home):null
 x.need=Math.ceil(x.eligible*p.target/100)
 x.more=Math.max(0,x.need-x.office)
 return x
}
if(typeof module!=='undefined')module.exports={stats,defaults,add,days,month,localDay,blocked}

