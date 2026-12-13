import {cards} from './cards.mjs'

export const profileKey='torres-arcanas-v2'
export const legacyKey='torres-arcanas-v1'
const deckSize=8
const nonNegative=value=>Number.isFinite(value)&&value>=0

export function fresh(){
 return {version:2,trophies:0,wins:0,played:0,muted:false,
  deck:Array.from({length:deckSize},(_,i)=>i),lanes:[1,1],used:cards.map(()=>1)}
}

function validDeck(deck){
 if(!Array.isArray(deck)||deck.length!==deckSize)return false
 const seen=new Set()
 for(const id of deck){
  if(!Number.isInteger(id)||id<0||id>=cards.length||seen.has(id))return false
  seen.add(id)
 }
 return true
}

export function migrate(raw){
 const p=fresh()
 if(typeof raw==='string'){
  try{raw=JSON.parse(raw)}catch{return p}
 }
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return p
 if(raw.version!==undefined&&raw.version!==1&&raw.version!==2)return p
 for(const key of ['trophies','wins','played']){
  if(nonNegative(raw[key])&&Number.isInteger(raw[key]))p[key]=raw[key]
 }
 if(typeof raw.muted==='boolean')p.muted=raw.muted
 if(validDeck(raw.deck))p.deck=raw.deck.slice()
 for(const key of ['used','lanes']){
  const weights=raw[key]
  if(Array.isArray(weights))p[key]=p[key].map((value,i)=>nonNegative(weights[i])?weights[i]:value)
 }
 return p
}
