import {createDuel} from '../src/bot.mjs'
import assert from 'node:assert/strict'
import {fresh,cards} from '../src/engine.mjs'

function measure(id){
 const profile=fresh(),slot=profile.deck.indexOf(id)
 ;[profile.deck[0],profile.deck[slot]]=[id,profile.deck[0]]
 const b=createDuel(profile,()=>.5)
 b.think=Infinity
 assert(b.deploy(1,0,250,575))
 const unit=b.troops[0],tower=b.towers[0]
 let crossed
 while(tower.hp===tower.max&&unit.hp>0&&b.result===null){
  b.step(1/40)
  b.fx=[]
  if(unit.y<442)crossed??=b.time
 }
 assert(crossed&&tower.hp<tower.max,cards[id].name)
 return {carta:cards[id].name,atéRio:crossed,atéDano:b.time-crossed}
}

const rows=[0,2,6].map(measure)
console.table(rows.map(({carta,atéRio,atéDano})=>({carta,atéRio:atéRio.toFixed(3),atéDano:atéDano.toFixed(3)})))
if(!process.argv.includes('--baseline')){
 assert(rows[0].atéDano>=3,'Lupus abaixo de 3 s')
 assert(rows[1].atéDano>=5.3,'Granito abaixo de 5,3 s')
}
