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
  if(actor)actors.push({actor,clip,i,j})
 }))
 function resize(){
  const {width:w,height:h}=scene.scale
  const col=w/(troops.length+.7),row=h/(rows.length+.46),size=Math.min(col*.65,row*.82)
  grid.clear()
  labels.forEach((label,i)=>label.setPosition(col*(1.2+i),row*.23).setScale(size/150))
  names.forEach((label,j)=>label.setPosition(col*.35,row*(.96+j)).setScale(size/155))
  for(const {actor,i,j} of actors){
   const x=col*(1.2+i),y=row*(j+.96)
   grid.fillStyle((i+j)%2?0x19354d:0x203e55).fillRoundedRect(x-col*.49,y-row*.49,col*.98,row*.98,6)
   actor.setPosition(x,y+size*.46).setScale(size/100)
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
   pose(actor,clip,t,time)
  }
 }
}
