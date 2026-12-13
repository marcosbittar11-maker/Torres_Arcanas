import {lcg,scriptedPlayer} from './tools/strategy.mjs'
import {Battle,fresh} from "./src/engine.mjs"
for(let i=0;i<=5;i++){
 let wins=[0,0,0],times=0,ai=0,user=0,notes=[]
 let n=+process.argv[2]||6
 for(let s=0;s<3;s++)for(let k=0;k<n;k++){
 const b=new Battle(fresh(),lcg(k+100));b.rank=i
 const play=scriptedPlayer(b,s)
 while(b.result===null){
  user+=play()
  let m=b.mana[0];b.step(1/30);b.fx=[]
  ai+=Math.max(0,m-b.mana[0])
 }
 wins[s]+=b.result===1;times+=b.time
 if(s===2)notes.push(b.score.join('-'))
 }
 console.log(i,wins,Math.round(times/(3*n)),Math.round(ai/(3*n)),Math.round(user/(3*n)),notes.join(' '))
}
