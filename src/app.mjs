import {createDuel,localPlayer} from './bot.mjs'
import {level,cards,arenas,fresh,award} from './engine.mjs'
import {launch} from './view.mjs'
const $=id=>document.getElementById(id)
const key='torres-arcanas-v1'
let p=fresh(),saved=true
try{
 const stored=JSON.parse(localStorage.getItem(key))
 if(stored&&stored.deck?.slice().sort().join()==='0,1,2,3,4,5,6,7')p={...p,...stored}
}catch{saved=false}
function save(){try{localStorage.setItem(key,JSON.stringify(p));saved=true}catch{saved=false}}
save()
let audio,lastNote=0
function unlock(){
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)()
  if(audio.state==='suspended')audio.resume()
 }catch{}
}
function note(freq,duration=.13,vol=.05,end=freq,type='sine',delay=0){
 if(!audio||p.muted)return
 const t=audio.currentTime+delay,osc=audio.createOscillator(),gain=audio.createGain()
 osc.type=type;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration)
 gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
 osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+duration+.01)
}
function tune(notes){notes.forEach((f,i)=>{note(f,.37,.08,f,'triangle',i*.13);note(f*2,.23,.026,f*2,'sine',i*.13)})}
function event(e){
 if(e.type==='overtime'){toast('Prorrogação! A próxima torre decide.',2200);tune([293,371,440]);return}
 if(e.type==='collapse'){note(175,.78,.19,25,'triangle');tune(e.team===state.b.players[localPlayer].team?[330,262,196]:[392,494,587]);return}
 if(e.type==='boom'||e.type==='quake'){note(145,.6,.2,24,'triangle');note(80,.52,.12,35,'sawtooth');return}
 if(e.type==='heal'){tune([523,659,784]);return}
 if(e.type==='spawn'){note(220,.23,.07,520);return}
 if(!audio||audio.currentTime-lastNote<.085)return
 if(['shot','slash','spin','meteor','frost'].includes(e.type)){
  lastNote=audio.currentTime;note(e.type==='shot'?760:254,.14,.037,69,'triangle')
 }
}
const state={localPlayer,phase:'ready',modal:'',selected:null,hover:null,b:createDuel(p),tick,event}
let cache='',clock=0,notice,drag
const art=(k,alt='')=>'<img src="'+ART[k]+'" alt="'+alt+'">'
document.querySelectorAll('[data-art]').forEach(el=>el.src=ART[el.dataset.art])
$('map').style.backgroundImage='url('+ART.map+')'
const icons={
 sound:'<path d="M2 9h4l6-5v16l-6-5H2z" fill="white"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
 silent:'<path d="M2 9h4l6-5v16l-6-5H2z" fill="white"/><path d="m16 9 6 6m0-6-6 6"/>',
 settings:'<path fill="white" stroke="none" fill-rule="evenodd" d="M10 1h4l.7 2.7 2.2 1.2 2.7-.7 2.2 3.7-2 2.1v4l2 2.1-2.2 3.7-2.7-.7-2.2 1.2L14 23h-4l-.7-2.7-2.2-1.2-2.7.7-2.2-3.7 2-2.1v-4l-2-2.1 2.2-3.7 2.7.7 2.2-1.2z M12 7.8a4.2 4.2 0 1 0 .01 0"/>',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="5"/>'
}
const svg=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+icons[k]+'</svg>'
function buttons(){
 $('sound').innerHTML=svg(p.muted?'silent':'sound')
 $('sound').setAttribute('aria-label',p.muted?'Ligar som':'Silenciar')
 $('settings').innerHTML=svg(state.phase==='play'?'pause':'settings')
 $('settings').setAttribute('aria-label',state.phase==='play'?'Pausar':'Opções')
}
function player(name,av,trophies,k){
 return '<img class="portrait" src="'+ART['a'+av]+'" alt=""><div class="identity">'+name+'<small>'+art('cup','Troféus')+trophies+'</small></div><div class="score">'+art('crown','Coroas')+'<span id="score'+k+'">0</span></div>'
}
function updateProfile(){
 let l=level(p.trophies),[start,loc,bot,av,title,hue]=arenas[l],cap=arenas[l+1]?.[0]
 $('rank').textContent='Arena '+(l+1)
 $('location').textContent=loc
 $('advance').style.width=(cap?100*(p.trophies-start)/(cap-start):100)+'%'
 $('points').textContent=p.trophies+(cap?' / '+cap:'')
 $('arena').setAttribute('aria-label','Arenas e troféus, '+loc)
 $('map').style.filter='hue-rotate('+hue+'deg)'
 const team=state.b.players[localPlayer].team
 $('rival').innerHTML=player(bot,av,p.trophies+l*6,1-team)
 $('rival').title='Bot • '+title
 $('human').innerHTML=player('Você',0,p.trophies,team)
 buttons()
}
function toast(msg,ms=1450){
 clearTimeout(notice);$('notice').textContent=msg;$('notice').classList.add('show')
 notice=setTimeout(()=>$('notice').classList.remove('show'),ms)
}
function card(id,i,tag='button'){
 const c=cards[id]
 return '<'+tag+' class="card" data-slot="'+i+'" aria-label="'+c.name+', '+c.cost+' de mana"><span class="face">'+art(c.art.portrait)+'<span class="name">'+c.name+'</span></span><span class="cost">'+c.cost+'</span></'+tag+'>'
}
function hud(){
 const b=state.b,{deck:d,mana}=b.players[localPlayer],key=d.join(',')
 if(key!==cache){
  $('hand').innerHTML=d.slice(0,4).map((id,i)=>card(id,i)).join('')
  $('future').innerHTML=card(d[4],4,'div');cache=key
 }
 const time=Math.ceil(b.timeLeft),str=Math.floor(time/60)+':'+String(time%60).padStart(2,'0')
 if($('time').textContent!==str)$('time').textContent=str
 $('time').style.color=b.overtime||time<=15?'#ff9075':''
 const mult=b.manaMultiplier
 $('double').hidden=!b.overtime&&mult===1
 if(!$('double').hidden)$('double').textContent=b.overtime?'PRORROGAÇÃO':mult+'× MANA'
 $('fill').style.width=mana*100/b.config.mana.max+'%'
 if(+$('amount').textContent!==Math.floor(mana))$('amount').textContent=Math.floor(mana)
 for(let i=0;i<4;i++){
  const el=$('hand').children[i]
  el.classList.toggle('selected',i===state.selected);el.classList.toggle('poor',mana<cards[d[i]].cost)
 }
 for(let i=0;i<2;i++)if(+$('score'+i).textContent!==b.score[i])$('score'+i).textContent=b.score[i]
 $('game').classList.toggle('aiming',state.selected!==null)
}
function tick(dt){
 if(state.phase!=='play'||state.modal)return
 const b=state.b
 clock+=dt
 while(clock>=1/40){b.step(1/40);clock-=1/40}
 hud()
 if(b.result!==null)finish()
}
function reset(){
 close();state.b=createDuel(p);state.phase='ready';state.selected=null;state.hover=null;clock=0
 $('game').className='ready'+($('game').classList.contains('compact')?' compact':'')
 $('notice').classList.remove('show')
 updateProfile();hud()
}
function begin(){
 if(state.phase!=='ready')return
 state.phase='play';$('game').classList.remove('ready')
 buttons();tune([330,494,659])
 if(state.selected===null)toast('Escolha uma carta e toque na arena',1600)
}
function choose(i){
 if(state.modal||state.phase==='end')return
 const b=state.b,id=b.players[localPlayer].deck[i]
 if(b.players[localPlayer].mana<cards[id].cost){toast('Mana insuficiente',800);note(165,.16,.06,85);return}
 state.hover=null;state.selected=state.selected===i?null:i
 $('notice').classList.remove('show')
 if(state.selected!==null&&state.phase==='ready'&&!drag){
  toast(cards[id].spell?'Mire o feitiço na arena':'Toque no seu lado para começar',1400)
 }
 note(490+i*50,.14,.07,690);hud()
}
function place(point){
 if(state.selected===null||state.modal||state.phase==='end')return
 const b=state.b,id=b.players[localPlayer].deck[state.selected]
 if(!b.valid(b.players[localPlayer].team,id,point.x,point.y)){
  toast(cards[id].spell?'Mire dentro da arena':point.y<558?'Posicione as tropas do seu lado':'Escolha um espaço livre',900);return
 }
 begin()
 $('notice').classList.remove('show')
 if(b.deploy(localPlayer,state.selected,point.x,point.y)){
  state.selected=null;state.hover=null;$('notice').classList.remove('show');hud()
 }
}
function open(name,title,html){
 state.modal=name;drag=null;state.hover=null
 $('overlay').hidden=false;$('title').textContent=title;$('body').innerHTML=html;$('body').scrollTop=0
 $('close').focus({preventScroll:true})
}
function close(){state.modal='';$('overlay').hidden=true}
function dismiss(){if(state.modal==='end'){reset();return}if(state.modal==='quit'){options();return}close()}
function action(id,label,cls='blue'){return '<button id="'+id+'" class="'+cls+'">'+label+'</button>'}
function options(){
 const play=state.phase==='play'
 open('options',play?'Batalha pausada':'Opções',action('resume',play?'Continuar':'Voltar','gold')+action('mute',p.muted?'Ligar som':'Silenciar')+action('manual','Como jogar')+(play?action('giveup','Desistir','blue warning'):'')+'<p class="saveNote">'+(saved?'Progresso salvo neste navegador.':'Armazenamento indisponível. O progresso dura apenas esta sessão.')+'</p>')
 $('resume').onclick=close
 $('mute').onclick=()=>{mute();options()}
 $('manual').onclick=guide
 if(play)$('giveup').onclick=()=>{
  open('quit','Desistir da batalha?','<p>Esta partida contará como derrota.</p>'+action('resume','Continuar','gold')+action('confirm','Desistir','blue warning'))
  $('resume').onclick=close;$('confirm').onclick=()=>{state.b.result=1-state.b.players[localPlayer].team;finish(true)}
 }
}
function guide(){
 const rows=[
  ['crown','Derrube a torre central','Ela vale a vitória imediata. Cada torre lateral vale uma coroa. Você defende o lado azul, na parte de baixo.'],
  ['deck','Jogue suas cartas','Arraste uma carta ou selecione e toque no campo. Use as teclas 1 a 4 para selecionar e Esc para cancelar ou pausar.'],
  ['swords','Planeje o ataque','Solte tropas no seu lado e feitiços em qualquer ponto da arena. Experimente Granito na frente e Íris logo atrás.'],
  ['mana','Gerencie a mana','A mana recarrega até 10 e dobra no último minuto. A carta “Próxima” ocupa o espaço da carta usada.'],
  ['watch','Vença em 3 minutos','Mais coroas vencem. Em empate, a próxima torre decide em até 45 s. Depois, vence quem tiver mais vida total nas torres.']
 ]
 open('guide','Como jogar',rows.map(([i,h,d])=>'<div class="help">'+art(i)+'<p><b>'+h+'</b>'+d+'</p></div>').join('')+action('ok','Entendi','gold'))
 $('ok').onclick=close
}
function ladder(){
 const l=level(p.trophies)
 open('arena','Caminho das arenas','<div class="price">'+art('cup')+p.trophies+' troféus · '+p.wins+' vitórias</div><p>Ganhe 30 por vitória e perca até 12 por derrota. Sua arena fica protegida. A cada nível, o bot reage mais rápido e se adapta melhor.</p>'+arenas.map(([start,name,bot,av,rank],i)=>'<div class="level '+(i===l?'here':'')+'">'+art('a'+av)+'<span>'+(i+1)+'. '+name+'<small>'+bot+' · '+rank+'</small></span><div class="price">'+art('cup')+start+'</div></div>').join(''))
}
function deck(){
 const edit=state.phase==='ready',order=p.deck.slice()
 let sel=0,swap=false
 open('deck','Baralho','<p>'+(edit?'As quatro primeiras cartas formam sua mão inicial.':'Consulte as habilidades. A batalha está pausada.')+'</p><div id="collection"></div><div id="detail"></div>'+(edit?action('change','Trocar posição'):''))
 function display(){
  $('collection').innerHTML=order.map((id,i)=>card(id,i)).join('')
  $('collection').children[sel].classList.add('selected')
  let c=cards[order[sel]]
  $('detail').innerHTML='<h2>'+c.name+' · '+c.role+'</h2>'+(c.hp?'<div class="stats"><span>Vida '+c.hp+'</span><span>Dano '+c.dmg+'</span><span>Intervalo '+c.rate.toLocaleString('pt-BR')+' s</span></div>':'')+'<p>'+c.desc+'</p>'
  if(edit)$('change').textContent=swap?'Cancelar troca':'Trocar posição'
 }
 $('collection').onclick=e=>{
  const t=e.target.closest('.card')
  if(!t)return
  let i=+t.dataset.slot
  if(swap){
   ;[order[i],order[sel]]=[order[sel],order[i]]
   swap=false;p.deck=order.slice();save();state.b.players[localPlayer].deck=p.deck.slice();state.selected=null;hud()
  }
  sel=i;display()
 }
 if(edit)$('change').onclick=()=>{swap=!swap;display();if(swap)$('detail').innerHTML='<h2>'+cards[order[sel]].name+'</h2><p>Selecione a carta com a qual deseja trocar de posição.</p>'}
 display()
}
function finish(quit=false){
 if(state.phase==='end')return
 const b=state.b,team=b.players[localPlayer].team,old=p.trophies,win=b.result===team,tie=b.result===2
 state.phase='end';state.selected=null;award(p,b.result);save()
 const diff=p.trophies-old,l=level(p.trophies)
 tune(win?[392,494,587,784,988]:tie?[494,494]:[330,294,247,165])
 open('end',win?'Vitória!':tie?'Empate':'Derrota','<div class="result">'+art('a0')+'<span>'+b.score[team]+'</span>'+art('crown')+'<span>'+b.score[1-team]+'</span>'+art('a'+arenas[b.rank][3])+'</div><div class="price">'+art('cup')+(diff>0?'+':'')+diff+' troféus</div><p>'+(quit?'Você desistiu da partida.':b.score.includes(3)?'A torre central caiu!':b.score[1-team]===b.score[team]?'Desempate pela vida total das torres.':'A disputa terminou por coroas.')+'</p><br><h2>'+(l>b.rank?'Nova arena! ':'')+arenas[l][1]+'</h2><p>'+p.trophies+' troféus · '+p.wins+' vitórias</p>'+action('retry','Jogar de novo','gold')+action('back','Voltar à arena'))
 $('retry').onclick=()=>{reset();begin()};$('back').onclick=reset
}
function mute(){p.muted=!p.muted;save();buttons();note(660)}
$('sound').onclick=mute;$('settings').onclick=options;$('deck').onclick=deck;$('guide').onclick=guide;$('arena').onclick=ladder
$('fight').onclick=begin;$('close').onclick=dismiss
$('overlay').onclick=e=>{if(e.target===$('overlay'))dismiss()}
document.addEventListener('pointerdown',e=>{
 unlock()
 if(e.target.closest('button:not(.card)'))note(420,.09,.04,570)
 if(e.button!==0||state.modal)return
 let target=e.target.closest('#hand .card')
 if(target){
  const i=+target.dataset.slot
  if(state.selected!==i){choose(i);if(state.selected!==i)return;drag={id:e.pointerId,fromCard:true}}
  else drag={id:e.pointerId,fromCard:true,cancel:true}
 }else if(e.target.closest('#board')&&state.selected!==null)drag={id:e.pointerId}
})
document.addEventListener('pointermove',e=>{
 if(state.selected!==null&&state.point){
  state.hover=state.point(e.clientX,e.clientY)
  if(drag&&state.hover.y<950)$('notice').classList.remove('show')
 }
})
document.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return
 let d=drag;drag=null
 const pt=state.point(e.clientX,e.clientY)
 if(d.fromCard&&($('hud').contains(document.elementFromPoint(e.clientX,e.clientY))||pt.y>1000)){
  if(d.cancel)choose(state.selected)
  return
 }
 place(pt)
})
document.addEventListener('pointercancel',()=>{drag=null;state.hover=null})
document.addEventListener('contextmenu',e=>{e.preventDefault();state.selected=null;hud()})
document.addEventListener('keydown',e=>{
 if(e.repeat)return
 unlock()
 if(e.key==='Escape'){
  if(state.modal)dismiss()
  else if(state.selected!==null){state.selected=null;hud()}
  else options()
 }else if(!state.modal){
  if('1234'.includes(e.key)&&e.key.length===1)choose(+e.key-1)
  if(e.code==='Space'){e.preventDefault();state.phase==='ready'?begin():options()}
 }
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.phase==='play'&&!state.modal)options()})
updateProfile();hud();launch(state)
