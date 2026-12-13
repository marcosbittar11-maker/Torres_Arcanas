import {createDuel} from './src/bot.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {fresh} from './src/engine.mjs'
import {lcg,scriptedPlayer} from './tools/strategy.mjs'

function replay(rank,seed){
 const b=createDuel(fresh(),lcg(seed))
 b.rank=rank
 const play=scriptedPlayer(b)
 while(b.result===null){
  play()
  b.step(1/40)
  b.fx=[]
 }
 const sum=key=>b.troops.reduce((total,t)=>total+t[key],0)
 const state={result:b.result,score:b.score,time:b.time,mana:b.players.map(p=>p.mana),
  hp:b.towers.map(t=>t.hp),count:b.troops.length,x:sum('x'),y:sum('y'),troopHp:sum('hp')}
 return createHash('sha256').update(JSON.stringify(state)).digest('hex')
}
const file=new URL('./golden.json',import.meta.url),actual={}
for(let rank=0;rank<6;rank++)for(const seed of [100,101])actual[rank+'/'+seed]=replay(rank,seed)
if(process.argv[2]==='--update'){
 writeFileSync(file,JSON.stringify(actual,null,2)+'\n')
 console.log('Gravados 12 replays em golden.json')
}else{
 assert.deepEqual(actual,JSON.parse(readFileSync(file,'utf8')))
 console.log('OK · golden idêntico em 12 partidas (6 níveis × 2 sementes)')
}
