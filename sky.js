(()=>{
const c=scene.getContext('2d',{alpha:false}),wide=new Image(),sin=Math.sin;
wide.src='realm.webp';let small,W,bg,t=0,last=0,id,stop=matchMedia('(prefers-reduced-motion: reduce)').matches;
function size(){small=false;W=1672;bg=wide;scene.width=Math.min(W,Math.ceil(scene.clientWidth*1.5));scene.height=Math.min(941,Math.ceil(scene.clientHeight*1.5));c.setTransform(scene.width/W,0,0,scene.height/941,0,0);draw()}
const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
function glow(x,y,r,col,a){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.globalAlpha=a;rect(x-r,y-r,r*2,r*2,g);c.globalAlpha=1}
function star(x,y,a){c.globalAlpha=a;rect(x-5,y,12,2,'#bdbeff');rect(x,y-5,2,12,'#d7eeff');rect(x-1,y-1,4,4,'white');c.globalAlpha=1}
function draw(){if(!bg.naturalWidth)return;c.drawImage(bg,0,0);const L=small?30:0,R=small?655:0;
// Wave the cloak in narrow strips; breathe and twitch ears independently.
for(let x=184;x<334;x+=5){const d=(334-x)/150;c.drawImage(bg,x-L,590,5,96,x-L,590+Math.round(d*6*sin(t*3+x*.038)),5,96)}
for(const [x,y,w,h,d] of [[303,462,115,126,3],[447,596,80,67,2]])c.drawImage(bg,x-L,y,w,h,x-L,y+d*sin(t*2+x),w,h);
c.globalCompositeOperation='screen';glow(small?780:1100,118,230,'#928bff',.24+.13*sin(t*1.25));glow(174-L,356,78,'#ff922d',.35+.1*sin(t*4));
for(let i=0;i<68;i++)star(i*257%W,i*107%311,.36+.35*sin(i+t*(1+i%4)));
let q=t%6.8;if(q<1.3){for(let j=0;j<36;j++){c.globalAlpha=(1-j/36)*.85*sin(q*2.4);rect(W*.43-q*315+j*4,18+q*175-j*2,5,3,'#e7e5ff')}c.globalAlpha=1}
for(let i=0;i<5;i++){let x=(i*387+t*(6+i))%(W+330)-330,y=284+i*31;c.globalAlpha=.12;for(let j=0;j<32;j++){let h=6*Math.max(1,Math.round(3+2*sin(j*.45)+2*sin(j*.21)));rect(x+j*10,y-h,10,h,'#929fff')}}c.globalAlpha=1;
for(const [x,y,w,h] of [[1296,347,42,115],[1359,528,68,151],[1513,496,29,53],[1178,741,24,89]]){for(let i=0;i<w*.7;i++){let yy=(t*(80+i%5*21)+i*79)%h;c.globalAlpha=.18+.24*sin(yy/h*3.14);rect(x-R+(i*17%w),y+yy,3,Math.min(17,h-yy),'#b9f6ff')}glow(x-R+w/2,y+h,w,'#afdfff',.32+.09*sin(5*t))}
for(let i=0;i<48;i++){c.globalAlpha=.38+.37*sin(t*3+i);rect((small?400:563)+i*79%(small?260:580),861+i*31%58,4+i%19,3,'#fff4ef')}
for(let i=0;i<22;i++){let x=(i*151+18*sin(t+i))%W,y=811-(i*163+t*27)%452;glow(x,y,24,'#7afaff',.45);star(x,y,.6+.38*sin(i+3*t))}
c.globalCompositeOperation='source-over';for(let i=0;i<24;i++){const x=(i*313+t*(38+i))%(W+40)-20,y=(i*89+t*(18+i%9)+27*sin(t+i)+60)%960;c.save();c.translate(x,y);c.rotate(.8*sin(i+t*2));c.scale(.45+Math.abs(sin(t+i)),1);rect(-6,-3,12,6,i%3?'#f49aff':'#8874ff');rect(-3,-5,8,3,'#ffd4fe');c.restore()}}
function frame(n){if(n-last>=32){t+=Math.min(.08,(n-last)/1000);last=n;draw()}id=requestAnimationFrame(frame)}
function run(){cancelAnimationFrame(id);pause.textContent=stop?'▶':'Ⅱ';if(!stop&&!document.hidden)id=requestAnimationFrame(frame)}pause.onclick=()=>{stop=!stop;run()};document.addEventListener('visibilitychange',run);window.addEventListener('resize',size);wide.onload=size;size();run();
})();