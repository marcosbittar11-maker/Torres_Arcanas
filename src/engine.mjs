import {cards} from './cards.mjs'
export {cards}
export const defaultConfig={
 duration:180,overtime:45,speedScale:.75,
 towers:{
  lateralY:160,kingY:100,lateralRange:225,kingRange:216,
  lateralHp:2000,kingHp:3200,lateralRad:46,kingRad:64,
  lateralDamage:77,kingDamage:91,lateralRate:.9,kingRate:.95,
  initialCooldown:.5,kingPenalty:250,dropMargin:20,snapMargin:24
 },
 mana:{start:6,max:10,period:2.45,phases:[{from:60,mult:2}]},
 spawnDelay:.45,projectileDelay:.12,projectileSpeed:1250,flashTime:.105,swingTime:.28
}

function matchConfig(config){
 const towers={...defaultConfig.towers,...config.towers}
 const mana={...defaultConfig.mana,...config.mana}
 // Os limiares usam segundos restantes, do maior para o menor.
 mana.phases=mana.phases.map(p=>({...p})).sort((a,b)=>b.from-a.from)
 return {...defaultConfig,...config,towers,mana}
}
export const BANK=442,FIELD=1000
export const arenas=[
 [0,'Vale Verde','Rúbio',1,'Aprendiz',0],
 [90,'Bosque Dourado','Faísca',2,'Escudeiro',-23],
 [210,'Selva de Jade','Jade',3,'Guardião',33],
 [360,'Vale do Ocaso','Leonis',1,'Veterano',-46],
 [540,'Floresta Lunar','Sombra',2,'Estrategista',75],
 [750,'Pico Arcano','Drako',3,'Mestre',150]
]
export function level(trophies){return arenas.filter(a=>a[0]<=trophies).length-1}
export const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const length2d=(dx,dy)=>Math.sqrt(dx*dx+dy*dy)
export const dist=(a,b)=>length2d(a.x-b.x,a.y-b.y)
export const lane=x=>x<500?0:1, bridge=l=>250+500*l
export function fresh(){
 return {trophies:0,wins:0,played:0,muted:false,deck:cards.map((c,i)=>i),lanes:[1,1],used:cards.map(()=>1)}
}
export function award(p,result){
 p.played++
 if(result===1){p.wins++;p.trophies+=30}
 if(result===0)p.trophies=Math.max(arenas[level(p.trophies)][0],p.trophies-12)
}
const copyPoint=({x,y})=>({x,y})
// Team 0 is the opponent. All geometry and combat run in a fixed coordinate space.
export class Battle{
 constructor(config={},players,random=Math.random){
  this.config=matchConfig(config)
  const {towers,mana}=this.config
  players??=[0,1].map(team=>({team,deck:cards.map((_,i)=>i)}))
  this.players=players.map(p=>({team:p.team,deck:p.deck.slice(),mana:p.mana??mana.start}))
  this.controllers=[];this.listeners=[];this.think=Infinity;this.rnd=random
  this.time=0;this.timeLeft=this.config.duration;this.overtime=false;this.result=null
  this.score=[0,0];this.towers=[];this.troops=[];this.fx=[];this.pending=[];this.seq=0
  for(let team=0;team<2;team++)for(let k=0;k<3;k++){
   const king=k===2,hp=king?towers.kingHp:towers.lateralHp,y=king?towers.kingY:towers.lateralY
   this.towers.push({uid:this.seq++,team,k,king,tower:true,x:king?500:bridge(k),y:team?FIELD-y:y,
    hp,max:hp,rad:king?towers.kingRad:towers.lateralRad,dmg:king?towers.kingDamage:towers.lateralDamage,
    range:king?towers.kingRange:towers.lateralRange,rate:king?towers.kingRate:towers.lateralRate,
    cool:towers.initialCooldown,hits:0,targets:{ground:true,air:true},attack:{kind:'projectile'}})
  }
 }
 // Snap a drop on an occupied tower to the nearest clear tile.
 adjustDrop(team,id,x,y){
  if(!cards[id]?.spell && x>=0&&x<=1000&&y>=0&&y<=1000){
   if((team?FIELD-y:y)<=FIELD/2)y=team?Math.max(y,FIELD-BANK):Math.min(y,BANK)
   for(const t of this.towers){
    if(t.team!==team||!t.hp)continue
    const d=dist({x,y},t),r=t.rad+this.config.towers.snapMargin
    if(d<r){
     const dx=d<5?0:(x-t.x)/d,dy=d<5?(team?-1:1):(y-t.y)/d
     x=t.x+dx*r;y=t.y+dy*r
     if(y<0||y>FIELD)y=t.y+(team?-r:r)
    }
   }
  }
  return {x,y}
 }
 valid(team,id,x,y){
  if(!cards[id]||x<0||x>1000||y<0||y>1000)return false
  if(cards[id].spell)return true
  const f=team?1000-y:y
  return f<=BANK && !this.towers.some(t=>t.hp>0&&dist({x,y},t)<t.rad+this.config.towers.dropMargin)
 }
 onPlay(listener){this.listeners.push(listener)}
 deploy(player,slot,x,y){
  const owner=this.players[player]
  if(!owner||!Number.isInteger(slot)||slot<0||slot>3||this.result!==null)return false
  const {team,deck}=owner,id=deck[slot],c=cards[id]
  if(!this.valid(team,id,x,y)||owner.mana<c.cost)return false
  owner.mana-=c.cost
  deck.push(id);deck[slot]=deck.splice(4,1)[0]
  for(const listener of this.listeners)listener({player,team,id,x,y})
  const point={x,y,team,id}
  if(c.spell){
   const {delay,pulses,interval,radius}=c.spell
   this.fx.push({...point,type:c.fx.cast,radius})
   for(let i=0;i<pulses;i++)this.pending.push({...point,delay:delay+i*interval})
  }else{
   this.fx.push({...point,type:'spawn'})
   const n=c.count
   for(let i=0;i<n;i++){
    const pos={x:clamp(x+(n>1?(i%2?1:-1)*c.formation.x:0),15,985),y:clamp(y+(n>1?(i<2?-1:1)*c.formation.y:0),18,982)}
    this.troops.push({...pos,...c,speed:c.speed*this.config.speedScale,team,id,lane:lane(x),uid:this.seq++,max:c.hp,wait:this.config.spawnDelay,slow:0,cool:0,hits:0,dir:team?-1:1})
   }
  }
  return true
 }
 hurt(t,damage,slow){
  if(t.hp<=0)return
  t.hp=Math.max(0,t.hp-damage);t.flash=this.config.flashTime
  if(slow&&!t.tower){t.slow=slow.duration;t.slowScale=slow.scale}
  if(!t.hp){
   if(t.tower){
    this.score[1-t.team]=t.king?3:this.score[1-t.team]+1
    this.fx.push({...copyPoint(t),type:'collapse',team:t.team})
   }else{
    this.fx.push({...copyPoint(t),type:'vanish',team:t.team})
    if(t.onDeath){
     const {radius,dmg,air}=t.onDeath
     this.fx.push({...copyPoint(t),type:t.fx.burst,id:t.id,radius})
     for(let u of this.troops)if(u.team!==t.team&&(air||!u.fly)&&dist(u,t)<=radius)this.hurt(u,dmg)
    }
   }
  }
 }
 resolve(a){
  const card=cards[a.id],spell=card?.spell
  if(spell?.dmg){
   for(let t of [...this.troops,...this.towers])if(t.team!==a.team&&dist(t,a)<=spell.radius+t.rad*.5)
    this.hurt(t,t.tower?spell.towerDmg:spell.dmg)
   this.fx.push({...a,type:card.fx.burst,radius:spell.radius})
  }else if(spell?.heal){
   for(let t of this.troops)if(t.hp>0&&t.team===a.team&&dist(t,a)<=spell.radius){
    t.hp=Math.min(t.max,t.hp+spell.heal)
    this.fx.push({...copyPoint(t),type:'plus',id:a.id})
   }
  }else if(card?.attack.splash){
   const {splash,slow}=card.attack
   for(let u of [...this.troops,...this.towers])if(u.team!==a.team&&dist(u,a.target)<=splash)this.hurt(u,a.damage,slow)
   this.fx.push({...copyPoint(a.target),type:card.fx.burst,id:a.id,radius:splash})
  }else this.hurt(a.target,a.damage)
 }
 target(u){
  const legal=t=>t.hp>0&&t.team!==u.team&&(t.fly?u.targets.air:u.targets.ground)&&(!u.tower||!t.tower)
  const edge=t=>dist(t,u)-t.rad
  if(u.target&&legal(u.target)&&edge(u.target)<=u.range+5)return u.target
  let best=null,score=Infinity
  if(u.targets.only!=='towers')for(let t of this.troops){
   if(!legal(t))continue
   let d=edge(t)
   if(d>(u.tower?u.range:Math.max(165,u.range+28)))continue
   if(!u.fly&&u.range<100&&Math.min(t.y,u.y)<445&&Math.max(t.y,u.y)>555&&Math.abs(u.x-bridge(lane(u.x)))>70)continue
   if(d<score){score=d;best=t}
  }
  if(!u.tower)for(let t of this.towers){
   if(!legal(t))continue
   let d=edge(t)
   if(d<=u.range&&d<score){score=d;best=t}
   else if(!best||best.tower){
    if(!t.king&&t.k!==u.lane&&this.towers[(1-u.team)*3+u.lane].hp>0)continue
    const cost=d+(t.king&&this.towers[(1-u.team)*3+u.lane].hp>0?this.config.towers.kingPenalty:0)
    if(cost<score){score=cost;best=t}
   }
  }
  return best
 }
 move(u,t,dt){
  let x=t.x,y=t.y
  if(!u.fly){
   // Walk to the near bridge entrance before crossing, in either direction.
   const up=t.y<u.y, near=up?565:435,far=1000-near
   if(up?y<555&&u.y>436:y>445&&u.y<564){
    const bx=bridge(lane(u.x))
    if(Math.abs(u.x-bx)>52||Math.abs(u.y-500)<65){
     x=bx+clamp((u.x-bx)*.6,-38,38)
     y=(Math.abs(u.x-bx)>52&&Math.abs(u.y-500)>=60)?near:far
    }
   }
  }
  let dx=x-u.x,dy=y-u.y,dd=Math.max(1,length2d(dx,dy))
  if(!u.fly)for(const b of this.towers){
   if(!b.hp||b===t)continue
   const tx=b.x-u.x,ty=b.y-u.y,d=length2d(tx,ty)
   const along=(tx*dx+ty*dy)/dd,cross=(tx*dy-ty*dx)/dd,radius=b.rad+u.rad*.6
   // Tangent steering prevents a unit deployed behind a tower from pinning.
   if(d<radius+22&&along>0&&along<dd&&Math.abs(cross)<radius){
    const side=Math.sign(cross)|| (u.uid%2?1:-1)
    dx=-side*ty;dy=side*tx;dd=Math.max(1,d);break
   }
  }
  const step=Math.min(dd,dt*u.speed)
  u.x+=step*dx/dd;u.y+=step*dy/dd;u.walk=true
  if(Math.abs(dx)>5)u.dir=Math.sign(dx)
 }
 attack(u,t){
  u.cool=u.rate;u.hits++;u.swing=this.config.swingTime
  if(Math.abs(u.x-t.x)>5)u.dir=Math.sign(t.x-u.x)
  const {firstHitMult,everyNth,kind,splash}=u.attack
  let damage=u.dmg
  if(u.hits===1&&firstHitMult)damage*=firstHitMult
  if(everyNth&&u.hits%everyNth.n===0)damage*=everyNth.mult
  if(kind==='projectile'){
   const delay=this.config.projectileDelay+dist(u,t)/this.config.projectileSpeed
   this.pending.push({target:t,team:u.team,damage,id:u.id,delay})
   this.fx.push({...copyPoint(u),type:'shot',team:u.team,id:u.id,target:t,delay})
  }else if(kind==='spin'){
   this.fx.push({...copyPoint(u),id:u.id,type:u.fx.burst,radius:splash})
   for(let other of [...this.troops,...this.towers])if(!other.fly&&other.team!==u.team&&dist(u,other)<=splash+other.rad)this.hurt(other,damage)
  }else{
   this.hurt(t,damage)
   this.fx.push({...copyPoint(t),type:'slash',team:u.team})
  }
 }
 separate(dt){
  for(const a of this.troops){
   if(!a.hp)continue
   for(const b of this.troops){
    if(b===a||!b.hp||!!a.fly!==!!b.fly)continue
    const d=dist(a,b),gap=(a.rad+b.rad)*(a.team===b.team?1:.73)
    if(d>=gap)continue
    if(!d){a.x+=a.uid%2?1:-1;continue}
    const push=(gap-d)*Math.min(.48,dt*7)/d
    a.x+=(a.x-b.x)*push;a.y+=(a.y-b.y)*push
   }
   if(!a.fly){
    for(const b of this.towers)if(b.hp){
     const d=dist(a,b),r=b.rad+a.rad*.6
     if(d<r){a.x=b.x+(a.x-b.x)*r/(d||1);a.y=b.y+(a.y-b.y)*r/(d||1)}
    }
    if(Math.abs(a.y-500)<59){const bx=bridge(lane(a.x));a.x=clamp(a.x,bx-52,bx+52)}
   }
   a.x=clamp(a.x,14,986);a.y=clamp(a.y,14,986)
  }
 }
 get manaMultiplier(){
  let mult=1
  for(const phase of this.config.mana.phases)if(this.timeLeft<=phase.from)mult=phase.mult
  return mult
 }
 step(dt){
  if(this.result!==null)return
  this.time+=dt;this.timeLeft=Math.max(0,this.timeLeft-dt)
  const {max,period}=this.config.mana,mult=this.manaMultiplier
  for(const player of this.players)player.mana=Math.min(max,player.mana+dt*mult/period)
  this.think-=dt
  for(const controller of this.controllers)controller(this,dt)
  this.pending=this.pending.filter(a=>{a.delay-=dt;if(a.delay>0)return true;this.resolve(a);return false})
  for(let u of [...this.towers,...this.troops]){
   if(!u.hp)continue
   u.walk=false;u.flash=Math.max(0,(u.flash||0)-dt);u.swing=Math.max(0,(u.swing||0)-dt)
   if(u.wait>0){u.wait-=dt;continue}
   if(u.slow>0)u.slow-=dt
   const elapsed=dt*(u.slow>0?u.slowScale:1)
   u.cool-=elapsed
   let t=u.target=this.target(u)
   if(!t)continue
   if(dist(u,t)<=u.range+t.rad+5){
    if(u.cool<=0)this.attack(u,t)
   }else if(!u.tower)this.move(u,t,elapsed)
  }
  this.troops=this.troops.filter(t=>t.hp>0)
  this.separate(dt)
  const [a,b]=this.score
  if(a===3||b===3||((this.overtime||this.timeLeft<=0)&&a!==b))this.result=a===b?2:a>b?0:1
  else if(this.timeLeft<=0){
   if(this.overtime){
    const hp=i=>this.towers.filter(t=>t.team===i).reduce((s,t)=>s+t.hp,0)
    this.result=hp(0)===hp(1)?2:hp(0)>hp(1)?0:1
   }else{this.overtime=true;this.timeLeft=this.config.overtime;this.fx.push({type:'overtime'})}
  }
 }
}
