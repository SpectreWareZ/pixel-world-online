'use strict';
const $=id=>document.getElementById(id), clamp=(a,b,c)=>Math.max(b,Math.min(a,c)),rnd=(x,y=0)=>{let n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}, dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),T=16,W=192,H=96, slot=new URLSearchParams(location.search).get('slot')||'', key=/^[a-f0-9-]{36}$/.test(slot)?'lunaria.save.'+slot:'pwo.v1';
const fresh=()=>({x:552,y:808,name:'Luna',skin:0,hair:0,style:0,lv:1,hp:80,xp:0,gold:35,inv:{blade:1,cloth:1,potion:3},weapon:'blade',armor:'cloth',charm:'',quest:0,kills:0,boss:0,found:[],cool:{},time:0,quiet:false,reduced:false,custom:false});
let p=fresh(),saveOK=true;try{let old=JSON.parse(localStorage.getItem(key));if(old&&old.inv&&Number.isFinite(old.x)&&old.hp>0)p={...p,...old}}catch{saveOK=false}
let now=0,camX,camY,view,ctx,vw,vh,zoom,modal='',keys={},stick=[0,0],moving=0,dir=1,face=1,jump=0,swing=0,hurt=0,lock=0,fish=0,hold=false,shake=0,fx=[],objects=[],mobs=[],notice=0,saveTimer=0,step=0;
const items={blade:['ดาบนักเดินทาง','weapon',6],axe:['ขวานเหล็ก','weapon',13],sun:['ดาบอรุณ','weapon',21],moon:['ดาบจันทรา','weapon',33],cloth:['เสื้อเดินป่า','armor',0],coat:['เกราะคราม','armor',4],ruby:['เกราะทับทิม','armor',8],leaf:['จี้ใบไม้','charm',25],star:['จี้ดวงดาว','charm',55],potion:['ยาฟื้นพลัง'],wood:['ไม้'],ore:['แร่เหล็ก'],herb:['สมุนไพร'],fish:['ปลาสีเงิน'],gem:['ผลึกแสง'],core:['หัวใจมังกร']};
const recipes={potion:{herb:2},axe:{wood:3,ore:2},coat:{wood:4,ore:4},leaf:{fish:2,herb:2},sun:{ore:5,gem:3,wood:3},ruby:{ore:6,gem:4},moon:{core:1,gem:5,ore:6}};
const count=id=>p.inv[id]||0,add=(id,n=1)=>p.inv[id]=count(id)+n, maxHP=()=>80+(p.lv-1)*12+(items[p.charm]?.[2]||0),atk=()=>items[p.weapon][2]+p.lv*2,need=()=>p.lv*35,def=()=>items[p.armor][2];
const river=y=>Math.round(45+3*Math.sin((y-47)/7)),lake=(x,y)=>((x-66)/14)**2+((y-69)/10)**2,road=x=>Math.round(50+2*Math.sin((x-34)/11)), cave=(x,y)=>x>83&&x<120&&y<35,zone=(x,y)=>x>=120?(x<149?'สวนซากุระ':y<39?'ป่าดาวตก':y>60?'อ่าวมุก':'หมู่บ้านอรุณ'):x>=7&&x<=15&&y>=9&&y<=16?'สวนลับแสงจันทร์':cave(x,y)?'ถ้ำจันทรา':x>83&&y>60?'หุบเขามังกร':x>81?'นครแสงดาว':lake(x,y)<1.95?'ทะเลสาบเงิน':x<22||y<34?'ป่ามรกต':x<44&&y<62?'หมู่บ้านใบสน':'ทุ่งแสงหิ่งห้อย';
function tile(x,y){if(x<1||y<1||x>=W-1||y>=H-1)return 'wall';if(x>=120){
 const stream=Math.abs(x-151-Math.round(3*Math.sin(y/8))),bay=((x-180)/16)**2+((y-80)/14)**2;
 const lane=Math.abs(y-road(x))<=1||Math.abs(y-22)<=1||Math.abs(y-75)<=1;
 if(stream<=2)return lane?'bridge':'water';
 if(bay<1)return 'water';if(bay<1.34)return 'sand';
 if(lane||Math.abs(x-134)<=1||Math.abs(x-170)<=1&&y<65)return 'path';
 return x>=162&&x<=180&&y>39&&y<59?'city':'grass';
}if(x>=6&&x<=16&&y>=8&&y<=17){if((x===6||x===16||y===8||y===17)&&!(y===17&&x===11))return 'wall';return 'grass'}let r=road(x),dx=Math.abs(x-river(y));if(dx<=2)return Math.abs(y-r)<=1?'bridge':'water';if(lake(x,y)<1)return 'water';if(cave(x,y)&&(x===84&&Math.abs(y-22)>2||y===34&&Math.abs(x-98)>2))return 'wall';if(Math.abs(y-r)<=1||Math.abs(x-34)<=1||Math.abs(x-98)<=1||Math.abs(x-65)<=1&&y>=44&&y<62||Math.abs(y-22)<=1&&x>32||Math.abs(y-75)<=1&&x<41||x>=26&&x<=30&&y>=47&&y<=50||x>=38&&x<=40&&y>=47&&y<=52)return 'path';return cave(x,y)?'cave':x>83&&y>60?'ash':x>81?'city':lake(x,y)<1.19?'sand':'grass'}
const grid=Array.from({length:H},(_,y)=>Array.from({length:W},(_,x)=>tile(x,y))),cell=(x,y)=>grid[y]?.[x]||'wall',at=(x,y)=>cell(Math.floor(x/16),Math.floor(y/16));
const buckets=new Map(),bucket=(x,y)=>Math.floor(x/128)+100*Math.floor(y/128);
function put(kind,x,y,w=0,h=0,id=''){let o={kind,x:x*16+8,y:y*16+8,w,h,id:id||kind+'_'+x+'_'+y,seed:rnd(x,y)};objects.push(o);let b=bucket(o.x,o.y);if(!buckets.has(b))buckets.set(b,[]);buckets.get(b).push(o);return o}
function near(x,y,r=70){let a=[];for(let i=Math.floor((x-r)/128);i<=Math.floor((x+r)/128);i++)for(let j=Math.floor((y-r)/128);j<=Math.floor((y+r)/128);j++){let b=buckets.get(i+j*100);if(b)a.push(...b)}return a}
const active=o=>!(p.cool[o.id]>p.time),solid=(x,y)=>['wall','water'].includes(at(x,y));
function free(x,y,r=4){if(solid(x-r,y-2)||solid(x+r,y-2)||solid(x-r,y+2)||solid(x+r,y+2))return false;return !near(x,y).some(o=>o.w&&Math.abs(o.x-x)<o.w+r&&y>o.y-o.h-2&&y<o.y+4&&active(o))}
function monster(x,y,type=0){let hp=[23,48,75,380][type];mobs.push({x:x*16+8,y:y*16+8,home:{x:x*16+8,y:y*16+8},kind:'mob',type,hp,max:hp,cd:0,dead:0,flash:0,wind:0,seed:rnd(x,y)})}
function world(){
for(const [x,y] of [[165,45],[175,45],[165,57],[176,57],[129,46]])put('house',x,y,44,39,x%2?'blue':'red');
for(const x of [130,138,166,174])for(const y of [48,54]){put('lamp',x,y,3,4);put('garden',x+1,y)}
for(const [x,y] of [[137,25],[172,19],[161,78],[182,53]])put('chest',x,y,6,6);
for(let y=14;y<=80;y+=6)for(const x of [131,137])if(cell(x,y)==='grass'&&Math.abs(y-50)>6&&y!==26)put('tree',x,y,6,6);

for(let [x,y,id] of [[28,46,'red'],[40,46,'blue'],[25,58,'blue'],[40,59,'red'],[31,37,'red'],[89,46,'blue'],[105,46,'red'],[91,56,'red'],[105,56,'blue'],[60,59,'blue']])put('house',x,y,44,39,id);
for(let [x,y,id] of [[32,49,'มีนา'],[39,48,'พ่อค้า'],[65,58,'ชาวประมง'],[96,48,'ช่างตีเหล็ก'],[97,32,'ผู้พิทักษ์']])put('npc',x,y,5,5,id);
for(let [x,y] of [[31,52],[37,48],[43,51],[25,49],[36,57],[93,52],[101,52],[96,36],[100,36]])put('lamp',x,y,3,4);
for(let [x,y] of [[25,53],[36,54],[22,46],[36,42],[25,39],[104,50],[85,54]])for(let i=0;i<5;i++)put('fence',x+i,y,8,3);
for(let [x,y] of [[27,54],[38,55],[24,47],[30,43],[41,48],[31,55],[90,49],[104,53]])put('garden',x,y);
for(let [x,y] of [[24,48],[37,53],[31,46],[41,52],[30,58],[37,40],[29,39],[47,57],[49,48],[22,52],[42,56],[25,42],[35,39],[29,57]])put('tree',x,y,6,6);
for(let [k,x,y] of [['sign',36,51],['sign',63,53],['sign',96,52],['ore',30,52],['ore',41,53],['herb',32,52],['herb',36,48],['herb',30,48],['chest',11,13],['chest',76,81],['chest',111,12],['chest',14,78],['chest',53,44],['chest',110,86]])put(k,x,y,k==='herb'?0:6,6);
for(let i=7;i<=15;i+=2){put('garden',i,10);if(i!==11)put('tree',i,16,6,6)}put('lamp',10,13,3,4);put('lamp',12,13,3,4);for(let x=3;x<W-2;x++)for(let y=3;y<H-2;y++){
let g=cell(x,y),n=rnd(x,y),dark=g==="cave"||g==="ash";if(x>=6&&x<=16&&y>=8&&y<=19||!["grass","cave","ash","city"].includes(g)||x>22&&x<44&&y>39&&y<59||x>90&&x<106&&y>69&&y<82||near(x*16+8,y*16+8).some(o=>Math.abs(o.x-x*16-8)<o.w+13&&Math.abs(o.y-y*16-8)<o.h+13))continue;
let k=n<.025?'ore':n<.049?'herb':n<(dark?.16:g==='city'?.10:x<22||y<34?.32:.147)?dark?'rock':'tree':'';if(k)put(k,x,y,k==='herb'?0:6,6);
}
for(let [x,y] of [[21,48],[19,50],[18,46],[52,50],[55,52],[56,49],[33,32],[34,30],[31,66],[39,65],[72,46],[62,54]])if(free(x*16+8,y*16+8))monster(x,y);
for(let i=0;i<150;i++){let x=4+Math.floor(rnd(i,92)*112),y=4+Math.floor(rnd(i,91)*88);if(free(x*16+8,y*16+8)&&!(x>22&&x<50&&y>34&&y<62)&&!(x>81&&y>=35&&y<=60)&&!(x>90&&Math.abs(y-75)<9))monster(x,y,cave(x,y)||x>83?2:y<33||x<22?1:0)}
for(let x=123;x<190;x+=6)for(let y of [22,75])if(free(x*16+8,y*16+8))monster(x,y,y===22?1:2);
monster(98,75,3);mobs.at(-1).dead=p.nextBoss||0;
}
function save(){try{localStorage.setItem(key,JSON.stringify(p));saveOK=true}catch{saveOK=false}saveTimer=0}
function say(t){$('toast').textContent=t;$('toast').hidden=false;notice=2.7}
function sound(f,d=.09,type='square'){if(p.quiet||!audio)return;let a=audio.createOscillator(),v=audio.createGain();a.type=type;a.frequency.value=f;a.frequency.exponentialRampToValueAtTime(f*1.45,audio.currentTime+d);v.gain.setValueAtTime(.032,audio.currentTime);v.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d);a.connect(v).connect(audio.destination);a.start();a.stop(audio.currentTime+d)}
function pop(a,text,color='#fff5b6'){fx.push({x:a.x,y:a.y-24,text,color,life:.9})}
function earn(n){p.xp+=n;while(p.xp>=need()){p.xp-=need();p.lv++;p.hp=maxHP();sound(760,.32);say('เลเวล '+p.lv+' • ฟื้นพลังเต็มแล้ว')}hud()}
function leap(){if(!jump&&!modal&&!fish&&p.time>=(p.landAt||0)){jump=.55;p.landAt=p.time+.82;sound(310)}}
let engine, queuedAttack=false;
let charged=false,moonUntil=0,aim=0;
function moonStrike(){
 if(modal||fish||lock||charged)return;
 if(p.time<(p.moonReady||0))return say('จันทร์เสี้ยว • รอ '+Math.ceil(p.moonReady-p.time)+' วิ');
 charged=true;strike();
}
function strike(){
 if(modal||lock>0)return;
 if(fish){interact();return}
 queuedAttack=true;
}
const browser={
 clear_at:(x,y)=>+free(x,y), visible:(x,y)=>+!solid(x,y),
 player_frame(x,y,speed,facing,direction){
  p.x=x;p.y=y;moving=speed;
  if(speed){step+=speed/60;dir=direction;if(facing)face=facing}
 },
 enemy_frame(id,x,y,hp,wind,flash,dead){Object.assign(mobs[id],{x,y,hp,wind,flash,dead})},
 begin_swing(){lock=.36;swing=.26;sound(132,.08,'sawtooth')},
 damage_player(hit){
  p.hp-=hit;hurt=.8;fish=0;shake=.14;pop(p,'−'+hit,'#ff9082');sound(89);
  if(p.hp<=0)die();hud();
 },
 damage_enemy(id,damage,killed){
  const m=mobs[id];aim=Math.round(Math.atan2(m.y-p.y,m.x-p.x)*4/Math.PI)*Math.PI/4;face=m.x>=p.x?1:-1;pop(m,'−'+damage);shake=.09;sound(235);
  if(!killed)return;
  p.kills++;p.gold+=[6,10,14,90][m.type];
  const boss=m.type===3;
  if(boss){p.boss++;p.nextBoss=m.dead;add('core');add('gem',3);if(p.quest===4)p.quest=5}
  else if(m.type||Math.random()<.32)add('gem');
  const xp=[13,21,32,135][m.type];earn(xp);
  say(boss?'มังกรล้มแล้ว • ได้หัวใจมังกร + ผลึกแสง 3':'ชนะ! +'+xp+' EXP');save();
 }
};
function simulate(){
 const dx=stick[0]+Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft));
 const dy=stick[1]+Number(!!(keys.KeyS||keys.ArrowDown))-Number(!!(keys.KeyW||keys.ArrowUp));
 const run=keys.ShiftLeft||keys.ShiftRight||Math.hypot(...stick)>.78;
 const flags=(run?1:0)|(fish?2:0)|((queuedAttack||hold)&&!lock?4:0)|(jump?8:0)|(hurt?16:0);
 queuedAttack=false;
 if(dx||dy)aim=Math.round(Math.atan2(dy,dx)*4/Math.PI)*Math.PI/4;
 const burst=charged&&!!(flags&4);
 if(burst){charged=false;p.moonReady=p.time+6;moonUntil=p.time+.3;sound(745,.24,'triangle');pop(p,'จันทร์เสี้ยว','#a6faff')}
 engine.fixed_step(p.x,p.y,dx,dy,flags,p.time,atk()*(burst?3:1),def());
}
function die(){p.hp=maxHP();p.x=552;p.y=808;p.gold=Math.max(0,p.gold-5);fish=jump=0;hurt=2;locate();say('กลับหมู่บ้าน • ค่ารักษาไม่เกิน 5 เหรียญ');save();hud()}
function tick(dt){if(modal)return;p.time+=dt;for(let id in p.cool)if(p.cool[id]<=p.time){let obj=objects.find(o=>o.id===id);if(obj&&dist(p,obj)<16)p.cool[id]=p.time+1;else delete p.cool[id]}saveTimer+=dt;if(saveTimer>5)save();lock=Math.max(0,lock-dt);hurt=Math.max(0,hurt-dt);swing=Math.max(0,swing-dt);jump=Math.max(0,jump-dt);shake=Math.max(0,shake-dt);if(fish){fish+=dt;if(fish>3.1){fish=0;say('ปลาหลุดไปแล้ว')}}
simulate();for(let f of fx)f.life-=dt;fx=fx.filter(f=>f.life>0)}

