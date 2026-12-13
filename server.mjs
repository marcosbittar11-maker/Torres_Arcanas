import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
const game = readFileSync(new URL('./index.html',import.meta.url))
createServer((req,res)=>{
 const path=req.url.split('?')[0]
 if(!['/','/index.html','/Torres-Arcanas.html'].includes(path)){
  res.writeHead(404);res.end();return
 }
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Content-Length',game.byteLength)
 if(path==='/Torres-Arcanas.html')res.setHeader('Content-Disposition','attachment; filename="Torres-Arcanas.html"')
 res.end(game)
}).listen(3000,'0.0.0.0',()=>console.log('Torres Arcanas · 3000'))
