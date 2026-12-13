import {cards} from './cards.mjs'
import {puppet,pose} from './puppet.mjs'

const rows=['idle','walk','attack','hit','death','spawn']
const troops=cards.filter(c=>c.art.rig)
export function gallery(scene,root){
 root.classList.add('gallery')
 const actors=[]
 const text=(s,color)=>scene.add.text(0,0,s,{fontFamily:'Lilita, sans-serif',fontSize:26,color}).setOrigin(.5)
 const labels=troops.map(c=>text(c.name,'#ffd484')),names=rows.map(s=>text(s,'#9ad9ff'))
 const grid=scene.add.graphics().setDepth(-1)
 rows.forEach((clip,j)=>troops.forEach((c,i)=>{
  const actor=puppet(scene,c.art.rig)
  if(actor){
   actor.clip=clip;actor.since=-Infinity // O relógio da galeria pode retroceder.
   actors.push({actor,clip,i,j})
  }
 }))
 function resize(){
  const {width:w,height:h}=scene.scale
  const col=w/(troops.length+.7),row=h/(rows.length+.46),size=Math.min(col*.56,row*.72)
  grid.clear()
  labels.forEach((label,i)=>label.setPosition(col*(1.2+i),row*.23).setScale(size/150))
  names.forEach((label,j)=>label.setPosition(col*.35,row*(.96+j)).setScale(size/155))
  for(const {actor,i,j} of actors){
   const x=col*(1.2+i),y=row*(j+.96)
   grid.fillStyle((i+j)%2?0x19354d:0x203e55).fillRoundedRect(x-col*.49,y-row*.49,col*.98,row*.98,6)
   const death=rows[j]==='death',spawn=rows[j]==='spawn'
   const scale=death?.64:spawn?.62:rows[j]==='attack'?.88:1
   if(death&&actor.rig.template==='flyer')actor.fallCenter=y
   actor.setPosition(x+size*(death?.17:0),y+size*(death?.23:.46)).setScale(size*scale/100)
  }
 }
 scene.scale.on('resize',resize);resize()
 let frozen
 window.rigs={count:actors.length,seek(ms){frozen=ms}}
 return now=>{
  const time=(frozen??now)*.001
  for(const {actor,clip} of actors){
   let t=time%1
   if(clip==='idle')t=(time/1.6)%1
   if(clip==='walk')t=(time/.72)%1
   if(clip==='attack')t=2*t-1
   if(actor.fallCenter!=null)actor.y=actor.fallCenter+actor.scaleY*(24-64*t)
   pose(actor,clip,t,time)
  }
 }
}

// Campo sintético. Nenhuma unidade de teste entra em Battle ou no perfil.
export function crowd(b){
 const troops60=Array.from({length:60},(_,i)=>{
  const c=troops[(i+Math.floor(i/10))%troops.length],team=i<30?0:1
  return {...c,uid:100+i,max:c.hp,team,dir:team?-1:1,walk:true,
   y:238+Math.floor(i/10)*104,x:60+(i%10)*96}
 })
 const field={config:b.config,towers:b.towers.map(t=>({...t})),troops:troops60,fx:[],time:0}
 return dt=>{
  field.time+=dt
  for(const u of troops60){
   u.x+=u.dir*u.speed*b.config.speedScale*dt
   if(u.x<35||u.x>965)u.dir*=-1
  }
  return field
 }
}

export function diagnostics(scene,keys){
 const {game,sprites}=scene
 const active=()=>[...sprites.values()].filter(s=>s.rig)
 window.arcanaDebug={
  renderer:game.renderer.type===Phaser.WEBGL?'webgl':'canvas',
  missing:keys.filter(k=>!scene.textures.exists(k)),
  parts:keys.length,
  actors:()=>active().map(s=>({clip:s.clip,parts:s.rig.parts.length,phase:s.phase})),
  measure:()=>new Promise(resolve=>{
   let count=-12,start,frame,work=0
   const begin=()=>{frame=performance.now();if(count===0)start=frame}
   const finish=()=>{
    const end=performance.now()
    if(count>=0)work+=end-frame
    if(++count<60)return
    game.events.off('prestep',begin);game.events.off('postrender',finish)
    resolve({troops:active().length,frames:count,work:work/count,interval:(end-start)/count})
   }
   game.events.on('prestep',begin);game.events.on('postrender',finish)
  })
 }
}
