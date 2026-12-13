'use strict';
const Cradlefolk = (() => {
 const paths={
   'Vaginal birth':['Recovery & comfort','What changes or discomforts do you want to discuss with your care team?','A quiet morning','Could someone handle breakfast or take a visitor shift?'],
   'C-section':['Recovery after surgery','Keep your discharge instructions handy. What would you like to ask about your incision or activity at your next visit?','An easier evening','Who can bring a meal or help with laundry?'],
   'NICU':['Between visits','Keep questions for the NICU team and your own care team in separate notes.','Time for you','Could someone help with a ride or bring a meal between visits?'],
   'Recovery after complications':['Your follow-up plan','Which instructions or follow-up appointments would you like your clinician to clarify?','A little support','Who could come to an appointment and take notes?'],
   'Adjusting to parenthood':['Finding a rhythm','What helped you feel close to your baby today? A familiar song or a few quiet minutes together can be enough.','Returning to work','Write down one thing that would make the first week back easier.'],
   'New family or adoption':['Getting to know each other','What did you notice about your child today? Write a memory you would like to keep.','Time together','Which routines would you like to share with a trusted person?'],
   'Just my wellbeing':['A moment for yourself','What would make today a little more manageable? You can leave this blank.','Feeling supported','Who would you like to hear from this week?']
 };
 const logs={Feed:['feed','peach'],Diaper:['diaper','green'],Sleep:['moon','lilac'],Pump:['pump','gold'],Growth:['growth','blue']};
 const asks={'An hour to rest':['moon','Could you come over for an hour so I can rest? Let’s agree in person before you take over.'],'Dinner at the door':['meal','Could you drop off dinner and text me? Please skip the doorbell.'],'Someone to talk to':['chat','Could we have a short, friendly call this evening?'],'A load of laundry':['today','Could you help with a load of laundry?'],'Help with errands':['work','Could you pick up a few groceries?'],'Time with the older kids':['star','Could you spend a little time with the older kids?']};
 const pad=n=>String(n).padStart(2,'0');
 function zoned(input){
   const t=new Date(input);
   if(!Cradlefolk.zone)return t;
   const fields=new Intl.DateTimeFormat('sv-SE',{timeZone:Cradlefolk.zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(t);
   const x=Object.fromEntries(fields.map(a=>[a.type,a.value]));
   return new Date(+x.year,+x.month-1,+x.day,+x.hour,+x.minute);
 }
 function day(offset=0,from){const d=from===undefined?zoned(Date.now()):new Date(from);d.setDate(d.getDate()+offset);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`}
 function stamp(input=new Date()){const date=zoned(input);return day(0,date)+'T'+pad(date.getHours())+':'+pad(date.getMinutes())}
 function personal(path){return {path,checks:[],notes:[],questions:[],pumps:[],care:[],share:null,hidden:false}}
 function create(example=true){
   const now=Date.now(),ago=m=>stamp(now-m*60000),date=day();
   const seed={
    sample:example,active:'a',baby:'Olive',born:day(-23),parentB:true,babyVisible:true,doula:true,people:{
     a:{name:'Maya',title:'Mother',color:'peach'},b:{name:'Leo',title:'Father',color:'blue'},h:{name:'Nina',title:'Family helper',color:'gold'},d:{name:'Elena',title:'Doula',color:'lilac'}},
    personal:{a:personal('Vaginal birth'),b:personal('Adjusting to parenthood')},
    visits:'Please text before coming over. Quiet drop-offs are welcome.',visibleTo:[],requests:[],ideas:[],memories:[],
    events:[{id:10,title:'Home visit with Elena',date,time:'15:00',kind:'Doula visit',notes:'Plan a quiet evening together.',client:0},
    {id:11,title:'Dinner drop-off',date,time:'18:00',kind:'Family',notes:'Nina will leave it by the door.'},
    {id:12,title:'Our evening walk',date,time:'19:30',kind:'Together',notes:'A little time for two.'},
    {id:13,title:'Postpartum appointment',date:day(2),time:'11:15',kind:'Appointment',notes:'Bring questions.'}],
    tasks:[{id:15,title:'Refill the changing station',owner:'b',done:false},{id:16,title:'Pick up groceries',owner:'a',done:false},{id:17,title:'Start a load of laundry',owner:'b',done:true}],
    activity:[{id:20,type:'Feed',time:ago(37),value:'Bottle · 75 ml',author:'b'},{id:21,type:'Diaper',time:ago(76),value:'Wet',author:'a'},
     {id:22,type:'Sleep',time:ago(150),value:'1 hr 10 min',author:'b'}],
    sleeping:null,shifts:[{id:40,date,start:'21:00',end:'01:00',owner:'b',status:'agreed',by:'a'}],
    clients:[{name:'Maya & Leo',phase:'Postpartum',notes:[],plan:[],invoices:[],messages:[{by:'d',text:'I have a little time at our next visit to help plan your evening. What would make the biggest difference?',time:ago(110)}],package:'Four home visits'},
      {name:'Ren & Jules',phase:'Planning ahead',notes:[],plan:[],invoices:[],messages:[],package:'First visit'}],
    hours:'Weekdays, 9 am to 5 pm',id:100
   };
   if(!example){
     for(const list of ['activity','events','shifts','tasks'])seed[list]=[];
     seed.doula=false;seed.parentB=false;seed.born='';seed.baby='Baby';seed.visits='Please ask before visiting.';seed.clients[0].messages=[];seed.clients[0].package='';
     delete seed.people.h;
   }
   return seed;
 }
 function isParent(id){return id==='a'||id==='b'}
 function allowed(s,id){return !!s.people[id]&&(id!=='b'||s.parentB)}
 function family(s){return [s.people.a.name,...(s.parentB?[s.people.b.name]:[])].join(' & ')}
 function viewers(s,id){
   if(!allowed(s,id))return [];
   return s.requests.filter(r=>r.by===id||r.to===id&&r.state!=='withdrawn').map(r=>{
     if(r.by===id)return {...r};
     const {shift,previous,...visible}=r;
     if(['missed','completed'].includes(r.state))visible.state='closed';
     return visible;
   });
 }
 function pending(r){return ['open','agreed'].includes(r.state)}
 function setRequest(s,id,action,who=s.active){
   const r=s.requests.find(x=>x.id===id);
   if(!r||!allowed(s,who))return false;
   const choices=who===r.to?{open:{accept:'agreed',decline:'declined'},agreed:{cancel:'canceled'}}:who===r.by?{open:{withdraw:'withdrawn',expiry:'expired'},agreed:{withdraw:'withdrawn',received:'completed',missed:'missed'}}:{};
   const next=choices[r.state]?.[action];if(!next)return false;
   r.state=next;return true;
 }
 function addRequest(s,item){
   if(!allowed(s,item.to)||item.to===s.active||!isParent(s.active)||item.to==='d'||!item.title.trim())return false;
   if(item.previous){
     const prior=s.requests.find(x=>x.id===item.previous);
     if(!prior||prior.by!==s.active||prior.to===item.to||prior.shift!==item.shift||
       !['declined','expired','canceled','missed','withdrawn'].includes(prior.state)||
       s.requests.some(x=>x.previous===prior.id))return false;
   }
   if(item.shift){
     const shift=s.shifts.find(x=>x.id===item.shift);
     if(!shift||!['declined','canceled'].includes(shift.status)||isParent(item.to)||shift.owner===s.active||
       (!item.previous&&s.requests.some(x=>x.shift===item.shift)))return false;
   }
   const r={...item,by:s.active,id:++s.id,state:'open'};
   s.requests.unshift(r);return r;
 }
 function setShift(s,id,action){
   const item=s.shifts.find(x=>x.id===id);
   if(!item||!isParent(s.active))return false;
   if(action==='cancel'&&['proposed','agreed'].includes(item.status)){item.status='canceled';return true}
   if(s.active!==item.owner)return false;
   const next={proposed:{agree:'agreed',decline:'declined'},agreed:{start:'active'},active:{finish:'finished'}}[item.status]?.[action];
   if(!next||(next==='active'&&s.shifts.some(x=>x.status==='active')))return false;
   item.status=next;return true;
 }
 function disconnect(s,key){
   if(key==='d'){
     s.doula=false;s.events=s.events.filter(e=>e.kind!=='Doula visit'||e.client!==0);
     s.ideas=s.ideas.filter(idea=>idea.by!=='d');return;
   }
   if(!s.people[key]||isParent(key))return;
   s.requests.forEach(r=>{if(r.to===key&&pending(r))r.state='withdrawn'});
   s.visibleTo=s.visibleTo.filter(k=>k!==key);
   s.ideas=s.ideas.filter(idea=>idea.by!==key);
   delete s.people[key];
 }
 function checkin(s,item,share){
   if(!isParent(s.active))return;
   const p=s.personal[s.active];
   const entry={...item,id:++s.id,time:stamp()};p.checks.unshift(entry);
   p.share=share&&s.parentB?{mood:item.mood,need:item.need,day:day()}:null;
 }
 function myLogs(s,key){return [...s.activity,...s.personal[key].pumps].sort((a,b)=>b.time.localeCompare(a.time)||b.id-a.id)}
 return {create,personal,paths,asks,logs,day,stamp,family,isParent,allowed,viewers,pending,setRequest,addRequest,setShift,disconnect,checkin,myLogs};
})();
if(typeof module!=='undefined')module.exports=Cradlefolk;
