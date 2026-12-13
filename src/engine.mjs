const LATERAL_Y=160,KING_Y=100,LATERAL_RANGE=225,SPEED_SCALE=.75
const BANK=442,FIELD=1000
export const cards=[
 {name:'Lupus',cost:3,hp:670,dmg:114,rate:1.05,range:28,speed:83,role:'Espadachim',desc:'O primeiro golpe causa o dobro de dano. Ideal para interceptar invasores.'},
 {name:'Íris',cost:3,hp:312,dmg:77,rate:1,range:202,speed:61,air:true,role:'Arqueira',desc:'Acerta alvos terrestres e aéreos. Cada terceira flecha causa dano duplo.'},
 {name:'Granito',cost:5,hp:1470,dmg:174,rate:1.55,range:32,speed:46,role:'Colosso',desc:'Só ataca torres. Ao cair, causa 145 de dano às tropas terrestres próximas.'},
 {name:'Meteoro',cost:4,radius:121,dmg:370,role:'Feitiço de impacto',desc:'Cai após meio segundo. Causa 370 de dano a tropas e 135 a torres inimigas.'},
 {name:'Morcegos',cost:2,hp:90,dmg:46,rate:0.85,range:24,speed:108,air:true,fly:true,count:4,role:'Enxame voador',desc:'Quatro voadores cruzam o rio sem ponte. Fortes em grupo, frágeis contra ataques em área.'},
 {name:'Nival',cost:4,hp:425,dmg:89,rate:1.38,range:175,speed:57,air:true,role:'Mago de gelo',desc:'Atinge terra e ar em área. Reduz em 40% a velocidade de movimento e ataque de tropas por 1,7 s.'},
 {name:'Bambu',cost:4,hp:830,dmg:128,rate:1.22,range:47,speed:71,role:'Mestre do bastão',desc:'Gira o bastão e acerta todos os inimigos terrestres ao redor de uma vez.'},
 {name:'Seiva',cost:2,radius:138,role:'Feitiço de cura',desc:'Cura até 320 de vida por tropa aliada dentro da área em 4 pulsos. Não afeta torres.'}
]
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
const dist=(a,b)=>length2d(a.x-b.x,a.y-b.y)
const lane=x=>x<500?0:1, bridge=l=>250+500*l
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
 constructor(p,random=Math.random){
  this.profile=p;this.rank=level(p.trophies);this.rnd=random
  this.time=0;this.timeLeft=180;this.overtime=false;this.result=null
  this.score=[0,0];this.mana=[6,6];this.towers=[];this.troops=[];this.fx=[];this.pending=[];this.seq=0
  const shuffled=cards.map((_,i)=>i)
  for(let i=7;i>0;i--){let j=Math.floor(this.rnd()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}
  this.deck=[shuffled,p.deck.slice()]
  this.think=6-this.rank*.91+this.rnd()
  for(let team=0;team<2;team++)for(let k=0;k<3;k++){
   const king=k===2,hp=king?3200:2000,y=king?KING_Y:LATERAL_Y
   this.towers.push({uid:this.seq++,team,k,king,tower:true,x:king?500:bridge(k),y:team?FIELD-y:y,
    hp,max:hp,rad:king?64:46,dmg:king?91:77,range:king?216:LATERAL_RANGE,rate:king?.95:.9,cool:.5,air:true})
  }
 }
 // Snap a drop on an occupied tower to the nearest clear tile.
 adjustDrop(team,id,x,y){
  if(!cards[id]?.radius && x>=0&&x<=1000&&y>=0&&y<=1000){
   if((team?FIELD-y:y)<=FIELD/2)y=team?Math.max(y,FIELD-BANK):Math.min(y,BANK)
   for(const t of this.towers){
    if(t.team!==team||!t.hp)continue
    const d=dist({x,y},t),r=t.rad+24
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
  if(cards[id].radius)return true
  const f=team?1000-y:y
  return f<=BANK && !this.towers.some(t=>t.hp>0&&dist({x,y},t)<t.rad+20)
 }
 deploy(team,slot,x,y){
  const d=this.deck[team],id=d[slot],c=cards[id]
  if(this.result!==null||slot<0||slot>3||!this.valid(team,id,x,y)||this.mana[team]<c.cost)return false
  this.mana[team]-=c.cost;d.push(id);d[slot]=d.splice(4,1)[0]
  if(team===1){
   let p=this.profile
   if(!c.radius)p.lanes=p.lanes.map((v,i)=>v*.86+(i===lane(x)?1:0))
   p.used=p.used.map((v,i)=>v*.94+(i===id?1:0))
  }
  const point={x,y,team,id}
  if(id===3){
   this.fx.push({...point,type:'meteor'})
   this.pending.push({...point,delay:.5})
  }else if(id===7){
   this.fx.push({...point,type:'heal'})
   for(let i=0;i<4;i++)this.pending.push({...point,delay:i*.85})
  }else{
   this.fx.push({...point,type:'spawn'})
   const n=c.count||1
   for(let i=0;i<n;i++){
    const pos={x:clamp(x+(n>1?(i%2?23:-23):0),15,985),y:clamp(y+(n>1?(i<2?-21:21):0),18,982)}
    this.troops.push({...pos,...c,speed:c.speed*SPEED_SCALE,team,id,lane:lane(x),uid:this.seq++,max:c.hp,rad:c.fly?15:id===2?33:23,wait:.45,slow:0,cool:0,hits:0,dir:team?-1:1})
   }
  }
  return true
 }
 hurt(t,damage,slow=false){
  if(t.hp<=0)return
  t.hp=Math.max(0,t.hp-damage);t.flash=.105
  if(slow&&!t.tower)t.slow=1.7
  if(!t.hp){
   if(t.tower){
    this.score[1-t.team]=t.king?3:this.score[1-t.team]+1
    this.fx.push({...copyPoint(t),type:'collapse',team:t.team})
   }else{
    this.fx.push({...copyPoint(t),type:'vanish',team:t.team})
    if(t.id===2){
     this.fx.push({...copyPoint(t),type:'quake'})
     for(let u of this.troops)if(u.team!==t.team&&!u.fly&&dist(u,t)<=115)this.hurt(u,145)
    }
   }
  }
 }
 resolve(a){
  if(a.id===3){
   for(let t of [...this.troops,...this.towers])if(t.team!==a.team&&dist(t,a)<=121+t.rad*.5)this.hurt(t,t.tower?135:370)
   this.fx.push({...a,type:'boom'})
  }else if(a.id===7){
   for(let t of this.troops)if(t.hp>0&&t.team===a.team&&dist(t,a)<=138){t.hp=Math.min(t.max,t.hp+80);this.fx.push({...copyPoint(t),type:'plus'})}
  }else{
   let t=a.target
   if(a.id===5){
    for(let u of [...this.troops,...this.towers])if(u.team!==a.team&&dist(u,t)<=88)this.hurt(u,a.damage,true)
    this.fx.push({...copyPoint(t),type:'frost'})
   }else this.hurt(t,a.damage)
  }
 }
 target(u){
  const legal=t=>t.hp>0&&t.team!==u.team&&(!t.fly||u.air)&&(!u.tower||!t.tower)
  const edge=t=>dist(t,u)-t.rad
  if(u.target&&legal(u.target)&&edge(u.target)<=u.range+5)return u.target
  let best=null,score=Infinity
  if(u.id!==2)for(let t of this.troops){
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
    const cost=d+(t.king&&this.towers[(1-u.team)*3+u.lane].hp>0?250:0)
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
  u.cool=u.rate;u.hits++;u.swing=.28
  if(Math.abs(u.x-t.x)>5)u.dir=Math.sign(t.x-u.x)
  const damage=u.dmg*((u.id===0&&u.hits===1)||(u.id===1&&u.hits%3===0)?2:1)
  if(u.range>=100){
   const delay=.12+dist(u,t)/1250
   this.pending.push({target:t,team:u.team,damage,id:u.id,delay})
   this.fx.push({...copyPoint(u),type:'shot',team:u.team,id:u.id,target:t,delay})
  }else if(u.id===6){
   this.fx.push({...copyPoint(u),type:'spin'})
   for(let other of [...this.troops,...this.towers])if(!other.fly&&other.team!==u.team&&dist(u,other)<=94+other.rad)this.hurt(other,damage)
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
 step(dt){
  if(this.result!==null)return
  this.time+=dt;this.timeLeft=Math.max(0,this.timeLeft-dt)
  for(let i=0;i<2;i++)this.mana[i]=Math.min(10,this.mana[i]+dt*(this.timeLeft<=60?2:1)/2.45)
  this.think-=dt
  if(this.think<=0)this.bot()
  this.pending=this.pending.filter(a=>{a.delay-=dt;if(a.delay>0)return true;this.resolve(a);return false})
  for(let u of [...this.towers,...this.troops]){
   if(!u.hp)continue
   u.walk=false;u.flash=Math.max(0,(u.flash||0)-dt);u.swing=Math.max(0,(u.swing||0)-dt)
   if(u.wait>0){u.wait-=dt;continue}
   if(u.slow>0)u.slow-=dt
   const elapsed=dt*(u.slow>0?.6:1)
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
   }else{this.overtime=true;this.timeLeft=45;this.fx.push({type:'overtime'})}
  }
 }
 bot(){
  const skill=this.rank/5,r=this.rnd,p=this.profile,m=this.mana[0]
  // Recent plays carry more weight. Estimate pressure on each lane and
  // favor counters to the most frequent threats without seeing the hand.
  const weights=p.used,total=weights.reduce((a,b)=>a+b,0)
  const adaptation=.3+skill*.7
  const counters=[
   [2,0,4,1,-2,2,1,1], [0,0,2,0,4,0,2,0],
   [0,2,0,1,-2,2,1,0], [1,4,0,0,4,2,0,1],
   [4,-1,5,-1,0,-4,4,0], [0,0,1,-1,6,1,0,0],
   [2,2,1,1,-3,2,1,0]
  ]
  const adapt=id=>weights.reduce((s,w,i)=>s+w*counters[id][i],0)*1.8*adaptation/total
  this.think=.35+(1-skill)*.55
  const enemy=this.troops.filter(t=>t.team===1),own=this.troops.filter(t=>!t.team)
  const danger=enemy.filter(t=>t.y<FIELD-BANK+57)
  const urgency=danger.some(t=>t.y<BANK+18)
  const bias=(p.lanes[1]-p.lanes[0])/(p.lanes[0]+p.lanes[1])
  let options=[]
  for(let slot=0;slot<4;slot++){
   const id=this.deck[0][slot],c=cards[id]
   if(c.cost>m)continue
   const offer=(value,x,y)=>{
    x=clamp(x,25,975);y=clamp(y,25,c.radius?FIELD-25:BANK-8)
    const pos=this.adjustDrop(0,id,x,y)
    x=pos.x;y=pos.y
    if(this.valid(0,id,x,y))options.push({slot,x,y,value:value+r()*(12-11*skill)})
   }
   if(id===3){
    for(let target of [...enemy,...this.towers.filter(t=>t.team&&t.hp)]){
     const hits=enemy.filter(u=>dist(u,target)<116)
     const damage=hits.reduce((s,t)=>s+Math.min(370,t.hp),0)
     const tower=this.towers.find(t=>t.team&&t.hp&&dist(t,target)<140)
     if(damage>230||tower&&(tower.hp<=135||m>9||this.overtime))
      offer(damage/95+(tower?2:0)+(tower?.hp<=135?28:0)+(urgency&&target.y<FIELD/2-10?4:0),target.x,target.y-(target.walk?24:0))
    }
   }else if(id===7){
    for(let u of own){
     let recovery=own.filter(t=>dist(u,t)<115).reduce((sum,t)=>sum+Math.min(320,t.max-t.hp),0)
     if(recovery>=150)offer(recovery/63+1,u.x,u.y+(u.walk?60:0))
    }
   }else for(let l=0;l<2;l++){
    const threat=danger.filter(t=>lane(t.x)===l).sort((a,b)=>a.y-b.y),push=own.filter(t=>lane(t.x)===l)
    const tower=this.towers[3+l],bx=bridge(l),sign=l?1:-1
    const packed=threat.length>2,fly=threat.some(t=>t.fly),tank=threat.some(t=>t.id===2)
    
    let value=1.5+(1-tower.hp/tower.max)*2+adapt(id)
    let x=bx+(r()-.5)*84,y=BANK-52+r()*42
    if(threat.length){
     const lead=threat[0]
     value+=3+Math.min(4,threat.length)+Math.max(0,(BANK+68-lead.y)/70)
     if(id===2)value-=9
     if(fly)value+=c.air?4:-8
     if(packed&&(id===5||id===6&&!fly))value+=4
     if(tank&&(id===0||id===4))value+=3
     if(id===4&&threat.some(u=>u.id===5))value-=5
     x=lead.x+(r()-.5)*76;y=lead.y-(c.range>100?150:54)
     if(push.length>=threat.length+2)value-=4
    }else{
     value-=bias*sign*adaptation*3
     if(!push.length&&id===2&&m>6)value+=3
     if(push.some(u=>u.hp>500)&&c.range>100)value+=4
     if(push.length>3)value-=3
     if(id===2&&m<8&&skill>.35){
      const king=this.towers[2]
      x=king.x+sign*(king.rad+45)
      y=Math.max(25,king.y-60)
     }
     if(skill>=.6&&m>=8&&!push.length&&[0,2,6].includes(id))value+=2
     if(skill>=.6&&push.some(t=>t.id===2)&&c.range>=100)value+=3
    }
    offer(value,x,y)
   }
  }
  if(!options.length)return
  options.sort((a,b)=>b.value-a.value)
  const best=options[0]
  if(skill>=.6&&!danger.length&&m>=3&&own.some(u=>u.id===2&&u.y<FIELD-BANK+2)&&[1,5].includes(this.deck[0][best.slot])){
   this.deploy(0,best.slot,best.x,best.y);this.think=1.7;return
  }
  if(!urgency&&m<4+skill*1.5&&!danger.length&&best.value<9&&this.timeLeft>15)return
  if(this.deploy(0,best.slot,best.x,best.y)){
   this.think=([10.45,8.85,7.95,6.75,4.2,1.2][this.rank]+r()*(2.2-skill))*(urgency?.9-.25*skill:1)*(this.timeLeft<=60?.58:1)
  }
 }
}
