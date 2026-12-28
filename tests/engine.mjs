import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
const binary=readFileSync(new URL('../pixel_world.wasm',import.meta.url));
async function arena(){
 const state={x:0,y:0,time:0,hits:[],wounds:[],enemies:[]};
 const {instance:{exports:core}}=await WebAssembly.instantiate(binary,{browser:{
  clear_at:(x,y)=>Number(x<5),visible:()=>1,
  player_frame(x,y){Object.assign(state,{x,y})},
  enemy_frame(id,x,y,hp,wind,flash,dead){state.enemies[id]={x,y,hp,wind,dead}},
  begin_swing(){},damage_enemy(id,hp,killed){state.hits.push([id,hp,killed])},
  damage_player(hit){state.wounds.push(hit)}
 }});
 state.spawn=core.spawn_enemy;
 state.step=(flags=0,dx=0,dy=0,power=8)=>core.fixed_step(state.x,state.y,dx,dy,flags,state.time+=1/60,power,4);
 return state;
}
test('deadzone, fishing, running and wall sliding',async()=>{
 const a=await arena();a.step(0,.1,0);a.step(2,1,0);assert.equal(a.x,0);
 a.step(1,1,0);assert.equal(a.x,2.1);
 for(let i=0;i<60;i++)a.step(1,1,1);
 assert.ok(a.x<5 && a.y>88);
});
test('jump bonus, boss defeat, cooldown and respawn',async()=>{
 const a=await arena();a.spawn(0,3,20,0,380,0);a.step(12);
 assert.equal(a.enemies[0].hp,367);a.step(4,0,0,367);
 assert.deepEqual(a.hits[1],[0,367,1]);a.step(4);assert.equal(a.hits.length,2);
 a.time+=90;a.step(4);assert.equal(a.enemies[0].hp,372);
});
test('enemy windup, armor and jump evasion',async()=>{
 for(const flag of [0,8,16]){const a=await arena();a.spawn(0,1,10,0,48,0);
 for(let i=0;i<30;i++)a.step(flag);assert.deepEqual(a.wounds,flag?[]:[8]);}
});
