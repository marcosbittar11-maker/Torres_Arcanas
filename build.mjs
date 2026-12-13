import {readFileSync as read,readdirSync,writeFileSync} from 'node:fs'
import {build} from 'esbuild'
const data=(f,mime)=>'data:'+mime+';base64,'+read(f).toString('base64')
const art=Object.fromEntries(readdirSync('assets').map(f=>[f.split('.')[0],data('assets/'+f,'image/webp')]))
const css=read('src/style.css','utf8').replace('FONT1',data('node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2','font/woff2')).replace('FONT2',data('node_modules/@fontsource/nunito/files/nunito-latin-800-normal.woff2','font/woff2'))
const js=(await build({entryPoints:['src/app.mjs'],bundle:true,write:false,minify:true})).outputFiles[0].text
let html=read('src/page.html','utf8')
for(const [key,str] of Object.entries({CSS:css,PHASER:read('node_modules/phaser/dist/phaser.min.js','utf8'),JS:js,ART:JSON.stringify(art)})){
 html=html.replace('/*'+key+'*/',()=>str.replaceAll('</script','<\\/script'))
}
const licenses=['phaser/LICENSE.md','@fontsource/lilita-one/LICENSE','@fontsource/nunito/LICENSE'].map(f=>read('node_modules/'+f,'utf8')).join('\n')
html=html.replace('</head>',()=>'<link rel="icon" href="'+art.crown+'"><script type="text/plain" id="licenses">'+licenses+'</script></head>')
writeFileSync('index.html',html)
