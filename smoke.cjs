const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {tmpdir}=require('node:os')
const {join}=require('node:path')
const {accessSync,constants,statSync}=require('node:fs')

const executablePath=[process.env.CHROMIUM_PATH,'/opt/pw-browsers/chromium','/usr/bin/chromium'].find(path=>{
 if(!path)return false
 try{accessSync(path,constants.X_OK);return statSync(path).isFile()}catch{return false}
})

async function layout(page,size,stage){
 const path=join(tmpdir(),'torres-'+size+'-'+stage+'.png')
 await page.screenshot({path})
 const overlap=await page.evaluate(()=>{
  const bars=[...document.querySelectorAll('.health')]
  const errors=[]
  for(const id of ['hud','timer']){
   const a=document.getElementById(id).getBoundingClientRect()
   bars.forEach((bar,i)=>{
    const b=bar.getBoundingClientRect()
    if(b.left<a.right&&a.left<b.right&&b.top<a.bottom&&a.top<b.bottom)errors.push([i,id])
   })
  }
  return {count:bars.length,errors}
 })
 assert.deepEqual(overlap,{count:6,errors:[]},path)
}

const url='http://localhost/index.html'
async function open(browser,width,height,renderer,mode){
 const touch=width<1000
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.setDefaultTimeout(20000)
 await page.route('**/*',route=>route.request().url().startsWith(url+'?')
  ?route.fulfill({path:join(__dirname,'index.html'),contentType:'text/html'}):route.abort())
 const legacy=JSON.stringify({trophies:90,wins:3,played:3,muted:true,deck:[0,1,2,3,4,5,6,7]})
 await page.addInitScript(value=>{
  if(!localStorage.getItem('torres-arcanas-v1'))localStorage.setItem('torres-arcanas-v1',value)
 },legacy)
 await page.goto(url+'?'+mode+(renderer==='canvas'?'&renderer=canvas':''))
 await page.waitForFunction(()=>window.arcanaDebug)
 await page.evaluate(()=>document.fonts.ready)
 const meta=await page.evaluate(()=>({renderer:arcanaDebug.renderer,parts:arcanaDebug.parts,missing:arcanaDebug.missing}))
 assert.equal(meta.renderer,renderer)
 if(mode==='stress'&&renderer==='webgl')console.log('GPU ·',await page.evaluate(()=>{
  const canvas=document.querySelector('#board canvas'),gl=canvas.getContext('webgl')||canvas.getContext('webgl2')
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  return gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
 }))
 assert(meta.parts>=53)
 assert.deepEqual(meta.missing,[])
 return {page,errors,legacy}
}

async function check(browser,width,height,renderer){
 const size=renderer+'-'+width+'x'+height,touch=width<1000
 const {page,errors,legacy}=await open(browser,width,height,renderer,'debug')
 const press=selector=>touch?page.tap(selector):page.click(selector)
 await page.waitForSelector('.health')
 const stored=await page.evaluate(()=>[localStorage.getItem('torres-arcanas-v1'),JSON.parse(localStorage.getItem('torres-arcanas-v2'))])
 assert.equal(stored[0],legacy)
 assert.equal(stored[1].version,2)
 assert.equal(stored[1].trophies,90)
 await layout(page,size,'inicio')
 if(width!==720){
  await press('#guide')
  assert.equal(await page.textContent('#title'),'Como jogar')
  await press('#ok')
  await press('#deck')
  await press('#change')
  await press('#collection .card:nth-child(3)')
  await press('#close')
  await page.reload()
  await page.waitForSelector('.health')
  assert.equal(await page.textContent('#hand .card:first-child .name'),'Granito')
  await press('#fight')
  await page.waitForSelector('#fight',{state:'hidden'})
  const mana=Number(await page.textContent('#amount'))
  await press('#hand .card:first-child')
  const x=width*.36,y=height*.49
  if(touch)await page.touchscreen.tap(x,y)
  else await page.mouse.click(x,y)
  assert(Number(await page.textContent('#amount'))<mana,'Mana não caiu em '+size)
  await press('#settings')
  await page.waitForSelector('#resume')
  const time=await page.textContent('#time')
  await page.waitForTimeout(1250)
  assert.equal(await page.textContent('#time'),time)
  await press('#resume')
  await page.waitForFunction(t=>document.getElementById('time').textContent!==t,time)
  await page.waitForFunction(()=>arcanaDebug.actors().some(a=>a.clip==='walk'&&a.phase>0&&a.parts===6))
  await layout(page,size,'partida')
  await press('#settings')
  await press('#giveup')
  await press('#confirm')
  assert.equal(await page.textContent('#title'),'Derrota')
  await press('#back')
  await page.waitForSelector('#fight')
 }
 assert.deepEqual(errors,[],size)
 await page.close()
 console.log('OK ·',size,width===720?'layout':'layout, menu, migração v1/v2, persistência, mana, pausa, retomada e desistência')
}

async function review(browser,renderer){
 const width=1608,height=1163
 const {page,errors}=await open(browser,width,height,renderer,'rigs')
 assert.equal(await page.evaluate(()=>window.rigs?.count),36)
 const path=name=>join(tmpdir(),'torres-'+renderer+'-'+name+'.png')
 const seek=async ms=>page.evaluate(t=>new Promise(resolve=>{
  rigs.seek(t)
  requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))
 }),ms)
 for(const ms of [340,500,750]){
  await seek(ms)
  await page.screenshot({path:path('rigs-'+ms)})
 }
 // A mesma célula de Lupus em quatro instantes exatos do relógio da galeria.
 const shots=[]
 for(let i=0;i<4;i++){
  await seek(i*120)
  const clip={x:171,y:266,width:234,height:174}
  const png=await page.screenshot({clip,path:path('walk-'+i)})
  shots.push(png.toString('base64'))
 }
 const changes=await page.evaluate(async shots=>{
  const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true})
  const counts=[]
  let last
  for(const shot of shots){
   const png=Uint8Array.from(atob(shot),c=>c.charCodeAt(0))
   const image=await createImageBitmap(new Blob([png],{type:'image/png'}))
   c.width=image.width;c.height=image.height;ctx.drawImage(image,0,0);image.close()
   const pixels=ctx.getImageData(0,0,c.width,c.height).data
   if(last){
    let n=0
    for(let i=0;i<pixels.length;i+=4)if(Math.abs(pixels[i]-last[i])+Math.abs(pixels[i+1]-last[i+1])+Math.abs(pixels[i+2]-last[i+2])>30)n++
    counts.push(n)
   }
   last=pixels
  }
  return counts
 },shots)
 assert(changes.every(n=>n>300),'Quadros iguais ou vazios')
 assert.deepEqual(errors,[])
 console.log('OK ·',renderer,'· galeria, 4 quadros a 120 ms, pixels alterados',changes)
 await page.close()
}

async function benchmark(browser,renderer){
 const {page,errors}=await open(browser,1280,720,renderer,'stress')
 const cdp=await page.context().newCDPSession(page)
 await page.waitForFunction(()=>arcanaDebug.actors().length===60)
 await page.screenshot({path:join(tmpdir(),'torres-'+renderer+'-stress.png')})
 for(const rate of [1,4]){
  await cdp.send('Emulation.setCPUThrottlingRate',{rate})
  const sample=await page.evaluate(()=>arcanaDebug.measure())
  assert.equal(sample.troops,60)
  console.log(renderer,rate+'× CPU ·',sample.frames,'quadros · Phaser',sample.work.toFixed(2),'ms · intervalo',sample.interval.toFixed(2),'ms')
  if(renderer==='canvas'&&rate===1)assert(sample.work<=16,'Custo do quadro Canvas acima de 16 ms')
 }
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:1})
 assert.deepEqual(errors,[])
 await page.close()
}

async function main(){
 const browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader','--disable-frame-rate-limit','--disable-gpu-vsync']})
 try{
  console.log('Chromium',browser.version(),'· capturas em',tmpdir())
  for(const mode of ['canvas','webgl']){
   await review(browser,mode)
   await benchmark(browser,mode)
   for(const [w,h] of [[390,844],[844,390],[720,920],[1440,900]])await check(browser,w,h,mode)
  }
 }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
