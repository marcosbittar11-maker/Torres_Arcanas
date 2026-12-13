import {Battle,fresh,cards} from "./src/engine.mjs"
for(let i=0;i<=5;i++){
 let wins=[0,0,0],times=0,ai=0,user=0,notes=[]
 let n=+process.argv[2]||6
 for(let s=0;s<3;s++)for(let k=0;k<n;k++){
 let a=k+100
 const rnd=()=>((a=Math.imul(a,1664525)+1013904223>>>0)/4294967296)
 const b=new Battle(fresh(),rnd);b.rank=i
 let next=2
 while(b.result===null){
  if(b.time>=next){
   let slot=b.deck[1].findIndex((v,j)=>j<4&&b.mana[1]>=cards[v].cost)
   let x=s===0?250:rnd()<.5?250:750
   let y=578
   if(s===2){
    x=250
    let mobs=b.troops.filter(t=>t.team===0&&t.y>430).sort((a,b)=>b.y-a.y)
    let id=0
    if(mobs.length){x=mobs[0].x;y=Math.max(578,mobs[0].y-8);id=mobs.length>2?3:mobs[0].fly?1:0}
    else{
     id=b.troops.some(t=>t.team===1&&t.id===2)?1:2
     if(b.mana[1]<7&&b.deck[1].slice(0,4).includes(2)&&id===2)slot=-1
    }
    let j=b.deck[1].indexOf(id)
    if(j<4&&b.mana[1]>=cards[id].cost&&slot>=0)slot=j
   }
   if(slot>=0){
    let id=b.deck[1][slot]
    const target=b.troops.find(t=>t.team===1&&t.hp<t.max)
    if(b.deploy(1,slot,id===7&&target?target.x:x,id===3?(s===2&&y>578?y:b.towers[0].y):id===7?(target?.y||400):y))user+=cards[id].cost
    next=b.time+2
   }
  }
  let m=b.mana[0];b.step(1/30);b.fx=[]
  ai+=Math.max(0,m-b.mana[0])
 }
 wins[s]+=b.result===1;times+=b.time
 if(s===2)notes.push(b.score.join('-'))
 }
 console.log(i,wins,Math.round(times/(3*n)),Math.round(ai/(3*n)),Math.round(user/(3*n)),notes.join(' '))
}
