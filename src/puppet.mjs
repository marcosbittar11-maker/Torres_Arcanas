import {rigs} from './rig.mjs'

export const fade=.1,fall=.44
const rad=Math.PI/180
const delays={tail:.14,cape:.1,ear:.075,backEar:.105,hat:.05}
const neutral=[0,0,0,0,1,1]
function ease(x){
 x=Math.max(0,Math.min(1,x))
 return x*x*(3-2*x)
}
function sample(track,t,out){
 if(!track){out.set(neutral);return}
 let i=1
 while(i<track.length-1&&track[i][0]<t)i++
 const a=track[i-1],b=track[i],mix=ease((t-a[0])/(b[0]-a[0]))
 for(let k=1;k<=5;k++){
  const from=a[k]??neutral[k]
  out[k]=from+((b[k]??neutral[k])-from)*mix
 }
}

// A ordem de desenho independe da hierarquia. O percurso pai → filho é montado uma vez.
export function puppet(scene,key){
 const rig=rigs[key]
 if(!rig||rig.parts.some(p=>!scene.textures.exists(p.key)))return
 const group=scene.add.container(),bones={},order=[]
 function attach(part){
  const {name,x,y}=part
  const parentName=rig.parents[name]
  const parent=parentName&&(bones[parentName]||attach(rig.parts.find(p=>p.name===parentName)))
  const node={name,parent,x,y,dx:x-(parent?.x||0),dy:y-(parent?.y||0),angle:part.angle||0,
   delay:delays[name],pose:new Float64Array(neutral),from:new Float64Array(neutral)}
  bones[name]=node;order.push(node)
  return node
 }
 attach({name:'root',x:0,y:0})
 if(rig.parents.hips&&!rig.parts.some(p=>p.name==='hips'))attach({name:'hips',x:0,y:-31})
 for(const p of rig.parts){
  const node=bones[p.name]||attach(p)
  const image=scene.make.image({key:p.key,add:false}).setOrigin(p.ox,p.oy)
  node.image=image
  node.flip=p.name===rig.mirror?-1:1
  node.scale=p.size>0?p.size/image.height:-p.size/image.width
  group.add(image)
 }
 if(rig.string){
  const string=scene.make.graphics({add:false})
  group.addAt(string,group.getIndex(bones.arm.image))
  group.string=string
 }
 group.rig=rig;group.bones=bones;group.order=order
 return group
}

function bowString(group,clip,t){
 const {arm,weapon:w}=group.bones,g=group.string.clear()
 const held=clip==='attack'&&t<0
 // Pontas e mão seguem as mesmas transformações dos ossos.
 const x=w.wx-8*w.cos,y=w.wy-8*w.sin
 const mx=held?arm.wx+25*arm.cos*arm.sx:x,my=held?arm.wy+25*arm.sin*arm.sx:y
 g.lineStyle(1,0xffe59b).beginPath().moveTo(x+32*w.sin,y-32*w.cos)
  .lineTo(mx,my).lineTo(x-32*w.sin,y+32*w.cos).strokePath()
 if(held){
  g.lineStyle(1.7,0x8d461d).lineBetween(mx,my,w.wx+12,w.wy)
  g.fillStyle(0xffcf59).fillTriangle(w.wx+9,w.wy-3,w.wx+17,w.wy,w.wx+9,w.wy+3)
 }
}

export function pose(group,clip,t,time,hitTime=1){
 const {rig,order}=group
 const change=clip!==group.clip
 if(change){
  group.since=group.clip?time:time-fade
  group.clip=clip
 }
 const mix=ease((time-group.since)/fade)
 const dt=time-(group.lastTime??time)
 group.lastTime=time
 const tracks=rig.clips[clip]
 for(const bone of order){
  const {name,parent,pose:p,from,delay}=bone
  if(change){
   from.set(p)
   from[1]%=360
   if(from[1]>180)from[1]-=360
   if(from[1]<-180)from[1]+=360
  }
  sample(tracks[name],t,p)
  if(delay){
   const phase=(time-delay)*6.5
   p[1]+=(name==='tail'?11:name==='cape'?7:4)*Math.sin(phase)
   // A rotação da junta secundária segue a do pai com atraso exponencial.
   if(bone.follow==null||dt<0)bone.follow=parent.rotation
   bone.follow+=(parent.rotation-bone.follow)*(1-Math.exp(-dt/delay))
   p[1]+=(bone.follow-parent.rotation)*.6
  }
  // No primeiro golpe a contribuição anterior se dissipa, mas o impulso entra no próprio quadro.
  if(mix<1){
   const impulse=clip==='attack'&&t>=0
   for(let k=1;k<=5;k++)p[k]+=(from[k]-(impulse?neutral[k]:p[k]))*(1-mix)
  }
  if(hitTime<1&&rig.clips.hit[name]){
   sample(rig.clips.hit[name],hitTime,group.recoil??=new Float64Array(6))
   for(let k=1;k<=3;k++)p[k]+=group.recoil[k]
  }
  const dx=bone.dx+p[2],dy=bone.dy+p[3]
  if(parent){
   bone.wx=parent.wx+dx*parent.sx*parent.cos-dy*parent.sy*parent.sin
   bone.wy=parent.wy+dx*parent.sx*parent.sin+dy*parent.sy*parent.cos
  }else{bone.wx=dx;bone.wy=dy}
  bone.rotation=(parent?.rotation||0)+p[1]
  bone.cos=Math.cos(bone.rotation*rad);bone.sin=Math.sin(bone.rotation*rad)
  bone.sx=(parent?.sx??1)*p[4];bone.sy=(parent?.sy??1)*p[5]
  if(bone.image)bone.image.setPosition(bone.wx,bone.wy).setRotation((bone.rotation+bone.angle)*rad)
   .setScale(bone.flip*bone.scale*bone.sx,bone.scale*bone.sy)
 }
 if(group.string)bowString(group,clip,t)
 group.setAlpha(clip==='death'?1-ease((t-.4)/.6):clip==='spawn'?.45+.55*ease(t*2):1)
}
