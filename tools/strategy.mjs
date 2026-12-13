import {cards} from '../src/engine.mjs'

export function lcg(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

// As estratégias e o bot compartilham o RNG, inclusive no sorteio anterior à estratégia 2.
export function scriptedPlayer(b,strategy=2){
 let next=2
 return ()=>{
  if(b.time<next)return 0
  const deck=b.players[1].deck,mana=b.players[1].mana
  let slot=deck.findIndex((id,j)=>j<4&&mana>=cards[id].cost)
  let x=strategy===0?250:b.rnd()<.5?250:750,y=578
  if(strategy===2){
   x=250
   const mobs=b.troops.filter(t=>t.team===0&&t.y>430).sort((a,b)=>b.y-a.y)
   let id
   if(mobs.length){
    x=mobs[0].x
    y=Math.max(578,mobs[0].y-8)
    id=mobs.length>2?3:mobs[0].fly?1:0
   }else{
    id=b.troops.some(t=>t.team===1&&t.id===2)?1:2
    if(mana<7&&deck.slice(0,4).includes(2)&&id===2)slot=-1
   }
   const j=deck.indexOf(id)
   if(j<4&&mana>=cards[id].cost&&slot>=0)slot=j
  }
  if(slot<0)return 0
  const id=deck[slot]
  if(id===7){
   const target=b.troops.find(t=>t.team===1&&t.hp<t.max)
   if(target)x=target.x
   y=target?.y||400
  }else if(id===3&&!(strategy===2&&y>578))y=b.towers[0].y
  next=b.time+2
  return b.deploy(1,slot,x,y)?cards[id].cost:0
 }
}
