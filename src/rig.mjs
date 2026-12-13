// Trilhas locais [tempo normalizado, graus, dx, dy, escalaX, escalaY].
// No ataque -1 → 0 prepara, 0 é o quadro de impacto e 0 → 1 recupera.
const sway=(a,b)=>[[0,a],[.5,b],[1,a]]
const breathe=[[0,0],[.5,-1,0,-2],[1,0]]
const launch=[[0,0,0,-64,.76,1.08],[.6,0,0,0,1.16,.79],[.81,0,0,-3,.96,1.07],[1,0]]
const spawn={root:launch,head:[[0,-12],[.62,12,0,4],[1,0]],arm:[[0,60],[.65,-22],[1,0]]}
const hit={root:[[0,0],[.34,-8,-5,1],[1,0]],head:[[0,0],[.4,-11],[1,0]]}
const death={root:[[0,0],[.24,-20,-5,-7],[.77,-91,-8,1],[1,-86,-9,6,.98,.9]],
 head:[[0,0],[.6,18],[1,21]],arm:[[0,0],[.6,68],[1,38]],leg:[[0,0],[.75,-24],[1,-15]]}
const idle={chest:breathe,head:sway(2,-3),arm:sway(3,-4),backArm:sway(-3,4),weapon:sway(-3,2)}
function walk(angle,lift){
 const step=(sign)=>[[0,sign*angle],[.25,0,0,sign>0?-lift:0],[.5,-sign*angle],[.75,0,0,sign<0?-lift:0],[1,sign*angle]]
 return {leg:step(1),backLeg:step(-1),hips:[[0,0],[.25,0,0,-lift*.55],[.5,0],[.75,0,0,-lift*.55],[1,0]],
  chest:sway(4,10),head:[[0,-2],[.25,-5,0,-2],[.5,-2],[.75,-5,0,-2],[1,-2]],
  arm:sway(-angle*.54,angle*.54),backArm:sway(angle*.54,-angle*.54),weapon:sway(3,-4)}
}
const strike=(wind,impact,settle=impact*.7)=>[[-1,0],[-.29,wind],[0,impact],[.28,settle],[1,0]]
const slash={chest:strike(-14,14),head:strike(6,-6),arm:strike(58,-39,-27),weapon:strike(-98,65,58)}
const punch={chest:strike(-18,17),head:strike(12,-8),arm:[[-1,0],[-.3,36,-5,2],[0,-73,13,-2],[.35,-57,9],[1,0]],backArm:strike(-26,24)}
const bow={chest:strike(-6,4),head:strike(4,-3),backArm:strike(-5,-8),weapon:strike(10,1),
 arm:[[-1,0],[-.32,0,0,-3,.52,1],[-.12,0,0,-3,.52,1],[0,-8,0,-4,.45,1],[.48,-5,0,0,.8,1],[1,0]]}
const cast={chest:strike(-13,9),arm:strike(18,-30),backArm:strike(-49,-28),weapon:strike(47,60)}
const spin={chest:strike(-19,15),arm:strike(-18,-39),weapon:[[-1,0],[-.42,-68],[0,145],[.42,332],[1,360]]}
const flap={arm:[[0,42],[.43,-42,0,0,.94,.7],[1,42]],backArm:[[0,-42],[.43,42,0,0,.94,.7],[1,-42]],
 chest:[[0,-4,0,4],[.54,6,0,-7],[1,-4,0,4]]}
const dive={chest:[[-1,0],[-.26,-28,-8,-6],[0,29,14,11],[.3,17,8,4],[1,0]],arm:strike(52,-37),backArm:strike(-52,37)}
const skeleton={hips:'root',leg:'hips',backLeg:'hips',tail:'hips',chest:'hips',cape:'chest',head:'chest',
 arm:'chest',backArm:'chest',ear:'head',backEar:'head',hat:'head',weapon:'arm'}
const biped={parents:skeleton,stride:43,wind:.26,recover:.34,clips:{idle,walk:walk(27,7),attack:slash,spawn,hit,death}}
export const templates={
 biped,
 heavy:{...biped,stride:35,wind:.36,recover:.42,clips:{...biped.clips,walk:walk(21,5),attack:punch}},
 flyer:{parents:{chest:'root',arm:'chest',backArm:'chest'},stride:26,wind:.18,recover:.27,
  clips:{idle:flap,walk:flap,attack:dive,spawn,hit,death:{root:[[0,0],[.25,-22,0,-8],[1,-135,0,67,.58,.58]],arm:strike(0,-22),backArm:strike(0,22)}}}
}
// [osso, origem horizontal e vertical na textura, x, y, altura (negativo = largura), rotação da arte].
// Coordenadas da pose de repouso em centésimos da altura. Pés em (0,0).
function character(key,template,layers,overrides={}){
 const base=templates[template]
 return {...base,template,...overrides,parents:{...base.parents,...overrides.parents},
  clips:{...base.clips,...overrides.clips},
  parts:layers.map(([name,ox,oy,x,y,size,angle=0])=>({name,key:key+'_'+name,ox,oy,x,y,size,angle}))}
}
export const rigs={
 lupus:character('p0','biped',[
  ['cape',.91,.15,-13,-60,-52],['tail',.92,.5,-14,-29,-42],
  ['backLeg',.35,.2,12,-26,34],['backArm',.58,.23,13,-56,36,-30],
  ['leg',.61,.21,-9,-29,37],['chest',.54,.84,0,-38,36],['hips',.5,.24,0,-35,28],
  ['backEar',.5,.88,14,-84,19],['head',.46,.8,4,-59,42],['ear',.59,.86,-6,-82,22],
  ['arm',.35,.22,-16,-56,38,-23],['weapon',.5,.81,5,-39,66,64]
 ]),
 iris:character('p1','biped',[
  ['cape',.85,.16,-9,-57,-47],['tail',.93,.5,-12,-27,-45],
  ['backLeg',.29,.16,10,-28,34],['leg',.52,.18,-10,-28,35,10],
  ['backArm',.12,.44,11,-55,-38,-6],['weapon',.63,.5,38,-56,68],
  ['chest',.61,.9,-1,-37,31],['hips',.52,.24,0,-34,22],
  ['backEar',.42,.85,15,-83,21],['head',.49,.83,2,-56,43],['ear',.6,.85,-11,-82,22],
  ['arm',.14,.44,-11,-52,-37,5]
 ],{parents:{weapon:'backArm'},clips:{attack:bow,walk:{...biped.clips.walk,arm:sway(-7,14),backArm:sway(10,-8)}},string:true}),
 granito:character('p2','heavy',[
  ['backLeg',.4,.18,16,-28,35],['leg',.52,.21,-17,-27,36,8],
  ['backArm',.25,.22,21,-65,54,-8],['chest',.5,.78,0,-37,62],
  ['head',.45,.86,9,-60,47],['arm',.67,.2,-23,-65,56,-4]
 ]),
 bambu:character('p6','biped',[
  ['tail',.92,.55,-12,-28,-46],['backLeg',.53,.17,12,-25,31,-9],['leg',.72,.14,-11,-26,32,10],
  ['backArm',.29,.16,13,-56,34,-13],['chest',.51,.84,0,-38,33],['hips',.5,.25,0,-34,29],
  ['head',.49,.82,4,-54,43],['hat',.61,.73,4,-80,-77,6],
  ['arm',.68,.18,-15,-54,36,-31],['weapon',.4,.5,-1,-35,-103,-11]
 ],{clips:{attack:spin}}),
 nival:character('p5','biped',[
  ['cape',.9,.16,-10,-52,-52],['backLeg',.37,.18,11,-20,25],['leg',.6,.17,-12,-20,25,9],
  ['backArm',.14,.29,11,-51,-33,-7],['weapon',.32,.74,33,-52,-73,-41],
  ['hips',.51,.2,0,-31,-48],['chest',.52,.8,0,-34,32],
  ['arm',.12,.36,-14,-52,-35,-18],['head',.48,.83,3,-54,37],['hat',.54,.79,3,-77,-68,4]
 ],{parents:{weapon:'backArm'},mirror:'arm',clips:{attack:cast}}),
 morcegos:character('p4','flyer',[
  ['backArm',.07,.86,4,-39,-74],['arm',.93,.85,-12,-39,-82],['chest',.44,.64,0,-39,85]
 ])
}
