import {rigs} from './rig.mjs'
import {gallery,crowd,diagnostics} from './gallery.mjs'
import {pose,puppet,fall} from './puppet.mjs'
import {cards,dist} from './engine.mjs'
const blue=0x1ea5ff,red=0xff353b
const tau=Math.PI*2
// O relógio e as distâncias são da batalha. Pausa e lentidão afetam a pose sem alterar a unidade.
function animate(spr,u,b){
 const {rig}=spr,now=b.time
 const dx=u.x-(spr.lastX??u.x),dy=u.y-(spr.lastY??u.y)
 spr.lastX=u.x;spr.lastY=u.y
 spr.phase??=(u.uid*.31)%1
 if(u.walk)spr.phase=(spr.phase+Math.sqrt(dx*dx+dy*dy)/rig.stride)%1
 if(u.flash>(spr.flash||0))spr.hurtAt=now
 spr.flash=u.flash
 if(u.hits>(spr.hits||0)){
  spr.attackAt=now
  spr.duration=spr.clip==='attack'?rig.recover:rig.recover*.65
 }
 spr.hits=u.hits
 let clip='idle',t=((u.fly?now*3.5:now*.63)+u.uid*.11)%1
 if(u.wait>0){clip='spawn';t=1-u.wait/b.config.spawnDelay}
 else if(now-spr.attackAt<spr.duration){
  clip='attack';t=(now-spr.attackAt)/spr.duration
 }else if(u.target?.hp>0&&u.cool>0&&u.cool<rig.wind&&dist(u,u.target)<=u.range+u.target.rad+5){
  clip='attack';t=-u.cool/rig.wind
 }else if(u.walk){clip='walk';t=spr.phase}
 // O recuo é aditivo para não suprimir um disparo simultâneo.
 pose(spr,clip,t,now,spr.hurtAt==null?1:(now-spr.hurtAt)/.22)
}
// Cada arco de Graphics usa 100 segmentos no WebGL. Para barras de poucos pixels,
// dois retângulos com cantos chanfrados evitam 400 vértices por preenchimento.
function health(g,x,y,w,h,r){
 const d=Math.min(w/2,r)
 g.fillRect(x+d,y,w-2*d,h).fillRect(x,y+d,w,h-2*d)
}
export function launch(state){
 const params=new URLSearchParams(location.search)
 const root=document.querySelector('#game'),barRoot=document.querySelector('#bars')
 const map=document.querySelector('#map')
 let W,H,D,S,X,Y,L,T
 function resize(){
  W=root.clientWidth;H=root.clientHeight;D=Math.min(2,devicePixelRatio||1)
  let compact=W/H<1.14
  root.classList.toggle('compact',compact)
  const width=compact?Math.min(W*1.68,Math.max(W*1.35,H*1.24)):W
  map.style.width=width+'px';map.style.left=(W-width)/2+'px'
  S=Math.min(H,W/(compact?.77:1.64));X=width*.568;Y=H*.716;T=(H*.852-Y)/2;L=(W-X)/2
  if(compact)S=Math.min(S,1.5*W)
 }
 resize()
 const px=x=>(L+x*X/1000)*D,py=y=>(T+y*Y/1000)*D
 const local=()=>state.b.players[state.localPlayer]
 const color=team=>team===local().team?blue:red
 state.point=(x,y)=>state.b.adjustDrop(local().team,local().deck[state.selected],(x-L)/X*1000,(y-T)/Y*1000)
 class Field extends Phaser.Scene{
  preload(){
   const keys=Object.keys(ART).filter(k=>/^t\d/.test(k))
   for(const c of cards)if(c.art.sprite)keys.push(c.art.sprite)
   for(const rig of Object.values(rigs))for(const {key} of rig.parts)if(ART[key])keys.push(key)
   for(const k of keys)this.load.image(k,ART[k])
  }
  create(){
   this.below=this.add.graphics().setDepth(-2)
   this.above=this.add.graphics().setDepth(9999)
   this.sprites=new Map();this.fallen=[]
   this.ghost=this.add.image(0,0,'__DEFAULT').setDepth(9998).setAlpha(.7).setVisible(false)
   const refresh=()=>{
    resize();this.scale.resize(Math.round(W*D),Math.round(H*D))
    Object.assign(this.game.canvas.style,{width:W+'px',height:H+'px'})
   }
   new ResizeObserver(refresh).observe(root);refresh()
   if(params.has('stress')){root.classList.add('stress');this.crowd=crowd(state.b)}
   if(['stress','rigs','debug'].some(k=>params.has(k)))diagnostics(this,Object.values(rigs).flatMap(r=>r.parts.map(p=>p.key)))
   if(params.has('rigs'))this.review=gallery(this,root)
   state.loaded=true
  }
  update(now,delta){
   if(this.review)return this.review(now)
   const dt=Math.min(.12,delta/1000)
   if(!this.crowd)state.tick(dt)
   let b=this.crowd?this.crowd(dt):state.b,lo=this.below.clear(),hi=this.above.clear(),s=S*D/1000
   if(this.last!==b){
    this.last=b;this.eventsFX=[];barRoot.replaceChildren()
    for(let sprite of this.sprites.values())sprite.destroy()
    this.sprites.clear()
    for(const body of this.fallen)body.destroy()
    this.fallen.length=0
    for(let t of b.towers){
     let bar=t.bar=document.createElement('div')
     bar.className='health'+(t.team===local().team?' ally':'')+(t.king?' king':'')
     bar.innerHTML='<i></i><b></b>'
     barRoot.append(bar)
    }
   }
   for(const e of b.fx.splice(0)){
    state.event(e);this.eventsFX.push({...e,start:b.time})
   }
   // Points of light drifting in the foliage and ripples in the current.
   let clock=now*.001
   for(let i=0;i<55;i++){
    const q=clock*(.7+(i%5)*.13)+i*29.2
    let x=(i%2?1:-1)*(460+Math.abs(Math.sin(i*34))*440)+500+Math.cos(q)*19,y=510+Math.sin(i*42)*485+Math.sin(q)*29
    const size=(i%3+1)*s*2
    if(Math.sin(q)>0)lo.fillStyle(0xfcff8a,.64*Math.sin(q)).fillEllipse(px(x),py(y),size,size,8)
    const stream=(i*137+clock*36)%1900-450
    if(Math.abs(stream-250)>88&&Math.abs(stream-750)>88)lo.fillStyle(0xcfffff,Math.max(0,.59*Math.sin(q*2))).fillEllipse(px(stream),py(500+Math.sin(i*25)*33),s*(4+i%12),2*s,10)
   }
   this.ghost.setVisible(false)
   if(state.selected!==null&&!state.modal){
    const id=local().deck[state.selected],c=cards[id],pt=state.hover
    if(!c.spell){
     lo.fillStyle(0xff1b28,.17).fillRect(px(0),py(0),px(1000)-px(0),py(442))
     lo.lineStyle(2*s,0xffbca2,.96)
     for(let i=0;i<1000;i+=25)lo.lineBetween(px(i),py(442),px(i+14),py(442))
     lo.fillStyle(0x52bcff,.11).fillRect(px(0),py(558),px(1000)-px(0),py(1000)-py(558))
    }
    if(pt&&pt.x>=0&&pt.x<=1000&&pt.y>=0&&pt.y<=1000){
     const good=b.valid(local().team,id,pt.x,pt.y),col=good?c.fx.aim??0x20ccff:0xff1d38
     if(good&&!c.spell){
      const unit=this.ghost.setTexture(c.art.sprite).setVisible(true)
      const gh=s*(c.art.ghost??c.art.height)
      unit.setDisplaySize(gh*unit.width/unit.height,gh).setPosition(px(pt.x),py(pt.y)-gh*.35)
     }
     const rad=c.spell?.radius||49
     hi.fillStyle(col,.23).fillEllipse(px(pt.x),py(pt.y),rad*X*D/500,rad*Y*D/500)
     hi.lineStyle(3*s,good?0xffffff:0xff3845,.95).strokeEllipse(px(pt.x),py(pt.y),rad*X*D/500,rad*Y*D/500)
    }
   }
   const present=new Set()
   for(let u of [...b.towers,...b.troops]){
    let x=px(u.x),y=py(u.y),h=s*(u.tower?(u.king?132:116):u.art.height)
    if(u.hp<=0){
     if(u.bar)u.bar.hidden=true
     lo.fillStyle(0x493127,.43).fillEllipse(x,y,h*.85,h*.39)
     for(let i=0;i<14;i++)lo.fillStyle(i%2?0x716258:0x908579,1).fillRoundedRect(x+Math.cos(i*78)*h*.32-10*s,y+Math.sin(i*31)*h*.13,23*s,16*s,4*s)
     continue
    }
    present.add(u.uid)
    let spr=this.sprites.get(u.uid)
    if(!spr){
     spr=u.tower?this.add.image(x,y,'t'+(u.team*2+(u.king?0:1))):
      puppet(this,u.art.rig)??this.add.image(x,y,u.art.sprite)
     this.sprites.set(u.uid,spr)
    }
    let walk=u.walk?Math.sin(b.time*14+u.uid):0,attack=u.swing?Math.sin(u.swing/b.config.swingTime*Math.PI):0
    const spawn=u.wait>0?u.wait/b.config.spawnDelay:0
    let w=spr.rig?h*(u.fly?1.5:1):h*spr.width/spr.height
    if(u.tower){
     w*=1.08
     const by=y+(u.king&&!u.team?.62:-.625)*h
     const style=u.bar.style
     style.left=x/D+'px';style.top=by/D+'px'
     if(u.bar.hp!==u.hp){
      u.bar.hp=u.hp;u.bar.firstChild.style.width=(100*u.hp/u.max)+'%';u.bar.lastChild.textContent=u.hp
     }
     lo.fillStyle(0x253019,.38).fillEllipse(x+h*.04,y+.424*h,w*1.17,h*.27)
     lo.fillStyle(0x1e1415,.32).fillEllipse(x,y+.428*h,w*1.02,h*.18)
     y+=h*attack*.025
    }else{
     lo.fillStyle(0x11162c,.35).fillEllipse(x,y+h*.28,w*.83,h*.37,18)
     lo.lineStyle(3*s,color(u.team),.95).strokeEllipse(x,y+h*.26,w*.8,h*.33,20)
     if(spr.rig){
      animate(spr,u,b)
      const feet=y+h*(u.fly?-.22:.3)
      spr.setPosition(x,feet).setScale(u.dir*h/100,h/100)
      y=feet-h*(u.fly?.48:.54)
     }else{
      y-=h*(u.fly?.6+Math.sin(b.time*11+u.uid)*.13:.18+Math.abs(walk)*.09)
      if(attack&&u.target){x+=(px(u.target.x)-x)*attack*.105;y+=(py(u.target.y)-y)*attack*.105}
      spr.setFlipX(u.dir<0).setRotation(walk*.08+attack*u.dir*.22)
     }
     let bw=(u.fly?38:54)*s,barY=y-h*.59
     health(hi.fillStyle(0x14172c),x-bw/2-2*s,barY-2*s,bw+4*s,10*s,2*s)
     health(hi.fillStyle(color(u.team)),x-bw/2,barY,bw*u.hp/u.max,6*s,s)
     if(u.slow>0)hi.lineStyle(3*s,0xb6ffff,.9).strokeEllipse(x,y+h*.41,w*.93,h*.35)
    }
    spr.setDepth(u.y+(u.fly?1200:0))
    if(!spr.rig)spr.setPosition(x,y).setAlpha(spawn?.6:1)
     .setDisplaySize(w*(1-spawn*.4+attack*.06),h*(1-spawn*.35-attack*.055))
    if(u.flash>0){spr.setAlpha(.69);hi.fillStyle(0xfff5bb,u.flash*5).fillCircle(x,y,s*16)}
   }
   for(let [id,sprite] of this.sprites)if(!present.has(id)){
    this.sprites.delete(id)
    if(sprite.rig){
     sprite.age=0;sprite.diedAt=b.time
     this.fallen.push(sprite)
    }else sprite.destroy()
   }
   this.fallen=this.fallen.filter(body=>{
    if(!state.modal||state.phase==='end')body.age+=delta/1000
    if(body.age>=fall){body.destroy();return false}
    pose(body,'death',body.age/fall,body.diedAt+body.age)
    return true
   })
   this.eventsFX=this.eventsFX.filter(e=>{
    const age=b.time-e.start
    const card=cards[e.id],fx=card?.fx
    const length=e.type==='shot'?e.delay:({meteor:card?.spell?.delay,heal:3.1,collapse:1,slash:.19,plus:.62,spawn:.48,boom:.63}[e.type]||.37)
    const f=age/length
    if(f>=1||e.x==null)return false
    let x=px(e.x),y=py(e.y),g=hi,col=color(e.team)
    if(e.type==='shot'||e.type==='meteor'){
     const fire=e.type==='meteor',r=(fx?.shot??9)*s
     col=fx?.color??col
     for(let i=6;i>=0;i--){
      const t=Math.max(0,f-i*.04)
      const xx=fire?x+(1-t)*140*s:x+(px(e.target.x)-x)*t
      const yy=fire?y-(1-t)*570*s:y+(py(e.target.y)-y)*t-Math.sin(t*Math.PI)*30*s
      g.fillStyle(col,.7-i*.1).fillCircle(xx,yy,r*(1.4-i*.14))
      if(!i)g.fillStyle(0xffffce).fillCircle(xx,yy,r*.65)
     }
     return true
    }
    const rad=e.radius??{collapse:115,slash:31,spawn:49,vanish:30,plus:20}[e.type]
    if(e.type==='heal')col=fx.color
    else if(e.type==='plus'||e.type===fx?.burst)col=fx.impact??fx.color
    else col={collapse:0xff9e3b,slash:0xfffee1}[e.type]??col
    if(e.type==='heal'){
     lo.fillStyle(col,.2).fillEllipse(x,y,rad*X*D/500,rad*Y*D/500)
     lo.lineStyle(4*s,col,.7).strokeEllipse(x,y,rad*X*D/500,rad*Y*D/500)
    }else if(e.type==='plus'){
     g.fillStyle(col,1-f).fillRect(x-4*s,y-f*60*s,8*s,25*s).fillRect(x-12*s,y+(8-f*60)*s,25*s,8*s)
    }else if(e.type==='slash'){
     g.lineStyle(7*s,0xffffff,1-f).lineBetween(x-22*s,y+24*s,x+29*s*f,y-31*s*f)
    }else{
     g.fillStyle(col,.4*(1-f)).fillCircle(x,y,s*rad*f)
     g.lineStyle((1-f)*10*s,col,1-f).strokeCircle(x,y,s*rad*f)
    }
    for(let i=0;i<11;i++){
     let angle=tau*i/11,r=s*rad*(e.type==='heal'?.75:f)*(1+Math.cos(i*57)*.3)
     g.fillStyle(i%3===0?0xfffac9:col,1-f).fillCircle(x+r*Math.cos(angle),y+r*Math.sin(angle)-f*26*s,s*(1-f)*(3+i%5))
    }
    return true
   })
  }
 }
 new Phaser.Game({type:params.get('renderer')==='canvas'?Phaser.CANVAS:Phaser.AUTO,width:W,height:H,parent:'board',transparent:true,banner:false,antialiasGL:false,
  scene:Field,audio:{noAudio:true},input:{mouse:false,touch:false,keyboard:false},fps:{target:60}})
}
