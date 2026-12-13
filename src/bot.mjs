import {Battle,cards,level,clamp,dist,lane,bridge,FIELD,BANK} from './engine.mjs'

export const localPlayer=1

// O duelo sorteia o baralho e o atraso inicial antes da primeira decisão.
export function createDuel(profile,random=Math.random,config={}){
 const shuffled=cards.map((_,i)=>i)
 for(let i=shuffled.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1))
  ;[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]
 }
 const players=[{team:0,deck:shuffled},{team:1,deck:profile.deck}]
 const battle=new Battle(config,players,random)
 battle.rank=level(profile.trophies)
 battle.think=6-battle.rank*.91+random()
 battle.controllers.push(b=>{if(b.think<=0)bot(b,0,profile)})
 battle.onPlay(({player,id,x})=>{
  if(player!==localPlayer)return
  if(!cards[id].spell)profile.lanes=profile.lanes.map((v,i)=>v*.86+(i===lane(x)?1:0))
  profile.used=profile.used.map((v,i)=>v*.94+(i===id?1:0))
 })
 return battle
}

const counters=[
 [2,0,4,1,-2,2,1,1], [0,0,2,0,4,0,2,0],
 [0,2,0,1,-2,2,1,0], [1,4,0,0,4,2,0,1],
 [4,-1,5,-1,0,-4,4,0], [0,0,1,-1,6,1,0,0],
 [2,2,1,1,-3,2,1,0]
]

function bot(b,player,p){
 const {team,deck,mana}=b.players[player]
 const skill=b.rank/5,r=b.rnd,m=mana
 // As jogadas mais recentes recebem mais peso.
 const weights=p.used,total=weights.reduce((a,b)=>a+b,0)||1
 const adaptation=.3+skill*.7
 const adapt=id=>weights.reduce((s,w,i)=>s+w*counters[id][i],0)*1.8*adaptation/total
 b.think=.35+(1-skill)*.55
 const enemy=b.troops.filter(t=>t.team!==team),own=b.troops.filter(t=>t.team===team)
 const danger=enemy.filter(t=>t.y<FIELD-BANK+57)
 const urgency=danger.some(t=>t.y<BANK+18)
 const bias=(p.lanes[1]-p.lanes[0])/(p.lanes[0]+p.lanes[1]||1)
 let options=[]
 for(let slot=0;slot<4;slot++){
  const id=deck[slot],c=cards[id]
  if(c.cost>m)continue
  const offer=(value,x,y)=>{
   x=clamp(x,25,975);y=clamp(y,25,c.spell?FIELD-25:BANK-8)
   const pos=b.adjustDrop(team,id,x,y)
   x=pos.x;y=pos.y
   if(b.valid(team,id,x,y))options.push({slot,x,y,value:value+r()*(12-11*skill)})
  }
  if(c.spell?.dmg){
   for(let target of [...enemy,...b.towers.filter(t=>t.team!==team&&t.hp)]){
    const hits=enemy.filter(u=>dist(u,target)<116)
    const damage=hits.reduce((s,t)=>s+Math.min(c.spell.dmg,t.hp),0)
    const tower=b.towers.find(t=>t.team!==team&&t.hp&&dist(t,target)<140)
    if(damage>230||tower&&(tower.hp<=c.spell.towerDmg||m>b.config.mana.max-1||b.overtime))
     offer(damage/95+(tower?2:0)+(tower?.hp<=c.spell.towerDmg?28:0)+(urgency&&target.y<FIELD/2-10?4:0),target.x,target.y-(target.walk?24:0))
   }
  }else if(c.spell?.heal){
   for(let u of own){
    let recovery=own.filter(t=>dist(u,t)<115).reduce((sum,t)=>sum+Math.min(c.spell.heal*c.spell.pulses,t.max-t.hp),0)
    if(recovery>=150)offer(recovery/63+1,u.x,u.y+(u.walk?60:0))
   }
  }else for(let l=0;l<2;l++){
   const threat=danger.filter(t=>lane(t.x)===l).sort((a,b)=>a.y-b.y),push=own.filter(t=>lane(t.x)===l)
   const tower=b.towers.find(t=>t.team!==team&&t.k===l),bx=bridge(l),sign=l?1:-1
   const packed=threat.length>2,fly=threat.some(t=>t.fly),tank=threat.some(t=>t.targets.only==='towers')

   let value=1.5+(1-tower.hp/tower.max)*2+adapt(id)
   let x=bx+(r()-.5)*84,y=BANK-52+r()*42
   if(threat.length){
    const lead=threat[0]
    value+=3+Math.min(4,threat.length)+Math.max(0,(BANK+68-lead.y)/70)
    if(c.targets.only==='towers')value-=9
    if(fly)value+=c.targets.air?4:-8
    if(packed&&c.attack.splash&&(!fly||c.targets.air))value+=4
    if(tank&&c.bot.antiTank)value+=3
    if(c.fly&&threat.some(u=>u.attack.splash&&u.targets.air))value-=5
    x=lead.x+(r()-.5)*76;y=lead.y-(c.range>100?150:54)
    if(push.length>=threat.length+2)value-=4
   }else{
    value-=bias*sign*adaptation*3
    if(!push.length&&c.targets.only==='towers'&&m>6)value+=3
    if(push.some(u=>u.hp>500)&&c.range>100)value+=4
    if(push.length>3)value-=3
    if(c.targets.only==='towers'&&m<8&&skill>.35){
     const king=b.towers.find(t=>t.team===team&&t.king)
     x=king.x+sign*(king.rad+45)
     y=Math.max(25,king.y-60)
    }
    if(skill>=.6&&m>=8&&!push.length&&c.bot.opener)value+=2
    if(skill>=.6&&push.some(t=>t.targets.only==='towers')&&c.range>=100)value+=3
   }
   offer(value,x,y)
  }
 }
 if(!options.length)return
 options.sort((a,b)=>b.value-a.value)
 const best=options[0]
 if(skill>=.6&&!danger.length&&m>=3&&own.some(u=>u.targets.only==='towers'&&u.y<FIELD-BANK+2)&&cards[deck[best.slot]].bot.support){
  b.deploy(player,best.slot,best.x,best.y);b.think=1.7;return
 }
 if(!urgency&&m<4+skill*1.5&&!danger.length&&best.value<9&&b.timeLeft>15)return
 if(b.deploy(player,best.slot,best.x,best.y)){
  b.think=([10.45,8.85,7.95,6.75,4.2,1.2][b.rank]+r()*(2.2-skill))*(urgency?.9-.25*skill:1)*(b.manaMultiplier>1?.58:1)
 }
}
