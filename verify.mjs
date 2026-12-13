import {rigs} from './src/rig.mjs'
import {existsSync} from 'node:fs'
import {migrate} from './src/profile.mjs'
import {createDuel} from './src/bot.mjs'
import assert from 'node:assert/strict'
import {award,fresh,level,cards} from './src/engine.mjs'
const steps=(b,n)=>{for(let i=0;i<n;i++){b.step(.025);b.fx=[]}}
const testBattle=()=>{let b=createDuel(fresh(),()=>.5);b.think=Infinity;return b}
let p=fresh()
for(let i=0;i<3;i++)award(p,1)
assert.equal(level(p.trophies),1)
award(p,0);assert.equal(p.trophies,90)
let b=testBattle()
assert.deepEqual(b.towers.map(t=>t.y),[160,160,100,840,840,900])
assert.equal(b.towers[0].range,225)
assert.equal(b.towers[2].range,216)
assert(!b.deploy(1,0,250,240))
assert(b.deploy(1,2,250,970));assert.equal(b.players[1].mana,1);assert.equal(b.players[1].deck[2],4)
assert.equal(b.troops[0].speed,cards[2].speed*.75)
assert(!b.deploy(1,1,250,590))
steps(b,1300);assert(b.towers[0].hp<2000)
b=testBattle()
assert(b.deploy(1,3,250,b.towers[0].y));steps(b,22);assert.equal(b.towers[0].hp,1865)
steps(b,7220);assert(b.overtime);steps(b,1810);assert.equal(b.result,1)
b=testBattle();steps(b,9010);assert.equal(b.result,2)
b=testBattle();b.hurt(b.towers[2],3200);steps(b,1);assert.equal(b.result,1);assert.equal(b.score[1],3)
b=testBattle();b.deploy(1,0,200,620);b.players[1].deck[1]=7;b.hurt(b.troops[0],245)
b.deploy(1,1,200,620);steps(b,6);assert.equal(b.troops[0].hp,505)
for(const team of [0,1])for(let x=0;x<=1000;x+=25){
 const b=testBattle();b.players[0].deck=b.players[1].deck.slice()
 const pos=b.adjustDrop(team,2,x,team?950:50)
 assert(b.deploy(team,2,pos.x,pos.y))
 for(let i=0;i<1600;i++){
  b.step(.025)
  for(const t of b.troops)if(Math.abs(t.y-500)<55)assert(Math.abs(t.x%500-250)<=52)
 }
 assert(b.towers.some(t=>t.team!==team&&t.hp<t.max),`rota ${team}/${x}`)
}
for(let i=0;i<6;i++){
 b=createDuel(fresh());b.rank=i
 steps(b,9010);assert.equal(b.result,0)
}
console.log('OK · Troféus, ciclo, mana, feitiços, 82 rotas, seis níveis, empate, vitória e prorrogação')

const history=fresh(),duel=createDuel(history,()=>.5)
duel.players.push({team:1,deck:history.deck.slice(),mana:5})
assert(duel.deploy(2,0,250,575))
assert.equal(duel.players[2].mana,2)
assert.equal(duel.players[1].mana,6)
assert.equal(duel.players[1].deck[0],0)
assert.equal(history.used[0],1)
assert(duel.deploy(1,0,250,575))
assert.deepEqual(history.lanes,[.86+1,.86])
assert.equal(history.used[0],1.94)
assert(!duel.deploy(1,1,250,100))
assert.equal(history.used[0],1.94)
console.log('OK · mana e baralhos independentes, histórico síncrono do jogador local')

const custom=createDuel(fresh(),()=>.5,{
 duration:3,overtime:1,speedScale:.5,towers:{lateralY:170,kingY:110,lateralRange:222},
 mana:{start:5,max:7,period:2,phases:[{from:1,mult:5},{from:2,mult:2}]}
})
custom.think=Infinity
assert.deepEqual(custom.towers.map(t=>t.y),[170,170,110,830,830,890])
assert.equal(custom.towers[0].range,222)
assert.equal(custom.towers[2].range,216)
assert(custom.deploy(1,0,250,575))
assert.equal(custom.troops[0].speed,cards[0].speed*.5)
for(const [mana,mult] of [[2.25,1],[2.75,2],[3.25,2],[4.5,5]]){
 custom.step(.5)
 assert.equal(custom.manaMultiplier,mult)
 assert.equal(custom.players[1].mana,mana)
}
custom.step(1)
assert.equal(custom.players[0].mana,7)
assert(custom.overtime)
assert.equal(custom.timeLeft,1)
console.log('OK · configuração de torres, velocidade, duração, prorrogação e fases de mana')

const legacy={trophies:270,wins:10,played:14,muted:true,
 deck:[2,1,0,3,4,7,5,6],used:[.1,.2,.3,0,1,2,3,4],lanes:[1.8,.86]}
const migrated=migrate(JSON.stringify(legacy))
assert.deepEqual(migrated,{...legacy,version:2})
assert.deepEqual(migrate(migrated),migrated)
assert.deepEqual(migrate('{bad json'),fresh())
assert.deepEqual(migrate({version:1,trophies:-5,wins:1.5,played:Infinity,muted:'true',
 deck:[0,1,2,3,4,5,6,6],used:[NaN,-1,'3'],lanes:null}),fresh())
for(const bad of [10,1.5,'2',-1,7]){
 const p=migrate({...legacy,deck:[bad,1,0,3,4,5,6,7]})
 assert.deepEqual(p.deck,fresh().deck)
 assert.equal(p.trophies,270)
}
assert.deepEqual(migrate({deck:[1,0]}).deck,fresh().deck)
assert.deepEqual(migrate({used:[0,2]}).used,[0,2,1,1,1,1,1,1])
assert.deepEqual(migrate({used:[...legacy.used,3]}).used,legacy.used)
assert.deepEqual(migrate({lanes:[.2]}).lanes,[.2,1])
assert.deepEqual(migrate({lanes:[.3,.7,5]}).lanes,[.3,.7])
console.log('OK · migração v1/v2, JSON inválido, números, IDs e tamanhos de arrays')

for(const c of cards.filter(c=>c.art.sprite)){
 const rig=rigs[c.art.rig]
 assert(rig,c.name)
 const names=new Set(['root','hips',...rig.parts.map(p=>p.name)])
 for(const part of rig.parts){
  assert(existsSync('assets/'+part.key+'.webp'),part.key)
  const seen=new Set()
  for(let k=part.name;k!=='root';k=rig.parents[k]){
   assert(names.has(k)&&!seen.has(k),part.key)
   seen.add(k)
  }
 }
 for(const key of ['idle','walk','attack','hit','spawn','death']){
  for(const track of Object.values(rig.clips[key])){
   assert(track.every((f,i)=>f.every(Number.isFinite)&&(!i||f[0]>track[i-1][0])),key)
   if(key==='attack')assert(track.some(f=>f[0]===0))
  }
 }
}
console.log('OK · partes, hierarquias e trilhas dos rigs')
