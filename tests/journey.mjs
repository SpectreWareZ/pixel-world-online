import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const store=new Map(),elements=new Map(),context=new Proxy({},{get:(t,k)=>t[k]||(()=>{})});
function element(){return {getContext:()=>context,setAttribute(){},append(){},firstChild:{},style:{},classList:{contains(){return false}}}}
const env=vm.createContext({assert,console,location:{search:''},document:{getElementById(k){if(!elements.has(k))elements.set(k,element());return elements.get(k)},createElement:element},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},URLSearchParams,resetInput(){}});
const run=s=>vm.runInContext(s,env);for(const f of ['world.js','art.js','ui.js'])run(read(f));
run(`world();assert.equal(W,192);assert.equal(mobs.at(-1).type,3);assert.equal(objects.filter(o=>o.kind==='chest').length,10);
const seen=new Set(),todo=[[34,50]];for(const [x,y] of todo){let id=y*W+x;if(seen.has(id)||!free(x*16+8,y*16+8))continue;seen.add(id);todo.push([x+1,y],[x-1,y],[x,y+1],[x,y-1])}
for(let [x,y] of [[134,50],[170,50],[170,22],[160,75],[98,75]])assert(seen.has(y*W+x),[x,y].join());
for(let o of objects.filter(o=>['npc','chest'].includes(o.kind)))assert([-1,1,W,-W].some(d=>seen.has(Math.floor(o.y/16)*W+Math.floor(o.x/16)+d)),o.id);
console.log('PASS world:',seen.size,'reachable,',mobs.length,'enemies,',objects.length,'props');`);
env.core=(await WebAssembly.instantiate(fs.readFileSync(new URL('../pixel_world.wasm',import.meta.url)),{browser:run('browser')})).instance.exports;
run(`engine=core;engine.spawn_enemy(0,1,p.x+15,p.y,48,0);moonStrike();tick(1/60);assert.equal(mobs[0].hp,24);lock=0;moonStrike();assert(!charged);p.time+=6;moonStrike();tick(1/60);assert.equal(p.kills,1);console.log('PASS triple hit, cooldown, kill');`);
