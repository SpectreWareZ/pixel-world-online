'use strict';
let joystickId=null,attackId=null,lag=0;
function resetInput(){queuedAttack=charged=false;keys={};stick=[0,0];hold=false;joystickId=attackId=null;$('nub').style.transform='none'}
function audioStart(){try{if(!audio)audio=new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}}
const mobileScreen = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
let turned=false;
function fitScreen(){
 turned=mobileScreen && innerHeight>innerWidth;
 document.body.classList.toggle('turned',turned);
 resetInput();
 resize(turned?innerHeight:innerWidth,turned?innerWidth:innerHeight);

 render(0);
}
async function lockLandscape(){
 try {
  if(!document.fullscreenElement && document.fullscreenEnabled) await document.documentElement.requestFullscreen();
  await screen.orientation?.lock?.('landscape');
 } catch { /* The rotated layout remains available outside fullscreen. */ }
}
function controls(){
 if(mobileScreen && screen.orientation?.lock){
  document.addEventListener('pointerup',lockLandscape,{once:true});
 }
 window.addEventListener('resize',fitScreen);
 document.addEventListener('fullscreenchange',fitScreen);
if(p.touch??(matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0))document.body.classList.add('playtouch');
$('money').insertAdjacentHTML('afterbegin',icon('coin'));
$('bar').innerHTML=[['bag','B','กระเป๋า'],['quest','Q','ภารกิจ'],['craft','C','คราฟต์'],['map','M','แผนที่'],['moonStrike','K','จันทร์เสี้ยว ×3'],['heal','H','ดื่มยา'],['settings','Esc','ตั้งค่า']].map(([k,key,label])=>'<button aria-label="'+label+'" title="'+label+' ('+key+')" data-act="'+k+'">'+icon(k==='moonStrike'?'moon':k==='heal'?'potion':k)+'<small>'+key+'</small>'+(k==='heal'?'<b id="qty"></b>':'')+'</button>').join('');
for(let id of ['attack','jump','use'])$(id).innerHTML=icon(id);
document.addEventListener('pointerdown',audioStart,{passive:true});
document.addEventListener('click',e=>{let b=e.target.closest('[data-act]');if(b&&!b.disabled)action(b.dataset.act);else if(e.target===$('veil'))closePanel()});
window.addEventListener('keydown',e=>{let k=e.code;if(e.target.tagName==='INPUT'&&k!=='Escape'){if(k==='Enter')action('confirm');return}if(k==='Escape'){if(!e.repeat)action(modal?'close':'settings');return}if(modal)return;let cmd={KeyB:'bag',KeyI:'bag',KeyQ:'quest',KeyC:'craft',KeyM:'map',KeyK:'moonStrike',KeyH:'heal',KeyP:'character'}[k];if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();if(e.repeat)return;audioStart();keys[k]=true;if(cmd)action(cmd);if(k==='Space')leap();if(k==='KeyE')interact();if(k==='KeyJ'){strike();hold=!fish}});
window.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyJ')hold=false});
let pad=$('joy');function drag(e){if(e.pointerId!==joystickId)return;let r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,s=Math.max(1,Math.hypot(x,y)/34);if(turned)[x,y]=[y,-x];stick=[x/s/34,y/s/34];$('nub').style.transform='translate('+x/s+'px,'+y/s+'px)'}
pad.onpointerdown=e=>{joystickId=e.pointerId;pad.setPointerCapture(joystickId);drag(e)};pad.onpointermove=drag;
function attack(e){attackId=e.pointerId;e.currentTarget.setPointerCapture(attackId);hold=!fish;strike()}
$('attack').onpointerdown=attack;$('jump').onpointerdown=()=>leap();$('use').onclick=()=>interact();
$('game').onpointerdown=e=>{if(modal||!view?.originWorld)return;let [x,y]=view.originWorld,pt={x:x+(turned?e.clientY:e.clientX)/zoom,y:y+(turned?innerWidth-e.clientX:e.clientY)/zoom},o=target(pt);if(o||fish){$('game').setPointerCapture(e.pointerId);interact(o)}else{face=pt.x>p.x?1:-1;attack(e)}};
function release(e){if(e.pointerId===joystickId){stick=[0,0];joystickId=null;$('nub').style.transform='none'}if(e.pointerId===attackId){hold=false;attackId=null}}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);window.addEventListener('blur',resetInput);window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{resetInput();save()});
}
let previous,nextHint=0;
function frame(t){
 const dt=Math.min((t-(previous??t))/1000,.1);previous=t;
 now+=dt;notice-=dt;lag+=dt;
 while(lag>=1/60){tick(1/60);lag-=1/60}
 if(!modal){if(t>=nextHint){hints();nextHint=t+100}render(dt)}
 requestAnimationFrame(frame);
}
async function boot(){
 const response=await fetch('pixel_world.wasm');
 if(!response.ok)throw Error('WASM HTTP '+response.status);
 const result=await WebAssembly.instantiate(await response.arrayBuffer(),{browser});
 engine=result.instance.exports;
 view=document.createElement('canvas');$('game').append(view);
 world();mobs.forEach((m,i)=>engine.spawn_enemy(i,m.type,m.x,m.y,m.hp,m.dead));
 controls();locate();fitScreen();hud();hints();
 if(!saveOK)say('ไม่สามารถบันทึกข้อมูลบนเบราว์เซอร์นี้');
 document.body.dataset.ready='true';requestAnimationFrame(frame);
}
boot().catch(err=>{console.error(err);$('hud').hidden=true;$('game').textContent='โหลดเกมไม่สำเร็จ กรุณารีเฟรชหน้าเว็บอีกครั้ง'});
