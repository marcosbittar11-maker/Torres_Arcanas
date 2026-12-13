import assert from 'node:assert/strict'
import {Battle,award,fresh,level,cards} from './src/engine.mjs'
const steps=(b,n)=>{for(let i=0;i<n;i++){b.step(.025);b.fx=[]}}
const testBattle=()=>{let b=new Battle(fresh(),()=>.5);b.think=Infinity;return b}
let p=fresh()
for(let i=0;i<3;i++)award(p,1)
assert.equal(level(p.trophies),1)
award(p,0);assert.equal(p.trophies,90)
let b=testBattle()
assert.deepEqual(b.towers.map(t=>t.y),[160,160,100,840,840,900])
assert.equal(b.towers[0].range,225)
assert.equal(b.towers[2].range,216)
assert(!b.deploy(1,0,250,240))
assert(b.deploy(1,2,250,970));assert.equal(b.mana[1],1);assert.equal(b.deck[1][2],4)
assert.equal(b.troops[0].speed,cards[2].speed*.75)
assert(!b.deploy(1,1,250,590))
steps(b,1300);assert(b.towers[0].hp<2000)
b=testBattle()
assert(b.deploy(1,3,250,b.towers[0].y));steps(b,22);assert.equal(b.towers[0].hp,1865)
steps(b,7220);assert(b.overtime);steps(b,1810);assert.equal(b.result,1)
b=testBattle();steps(b,9010);assert.equal(b.result,2)
b=testBattle();b.hurt(b.towers[2],3200);steps(b,1);assert.equal(b.result,1);assert.equal(b.score[1],3)
b=testBattle();b.deploy(1,0,200,620);b.deck[1][1]=7;b.hurt(b.troops[0],245)
b.deploy(1,1,200,620);steps(b,6);assert.equal(b.troops[0].hp,505)
for(const team of [0,1])for(let x=0;x<=1000;x+=25){
 const b=testBattle();b.deck[0]=b.deck[1].slice()
 const pos=b.adjustDrop(team,2,x,team?950:50)
 assert(b.deploy(team,2,pos.x,pos.y))
 for(let i=0;i<1600;i++){
  b.step(.025)
  for(const t of b.troops)if(Math.abs(t.y-500)<55)assert(Math.abs(t.x%500-250)<=52)
 }
 assert(b.towers.some(t=>t.team!==team&&t.hp<t.max),`rota ${team}/${x}`)
}
for(let i=0;i<6;i++){
 b=new Battle(fresh());b.rank=i
 steps(b,9010);assert.equal(b.result,0)
}
console.log('OK · Troféus, ciclo, mana, feitiços, 82 rotas, seis níveis, empate, vitória e prorrogação')
