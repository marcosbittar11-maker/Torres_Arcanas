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

async function check(browser,width,height){
 const size=width+'x'+height,touch=width<1000
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(8000)
 const press=selector=>touch?page.tap(selector):page.click(selector)
 const url='http://localhost/index.html'
 await page.route('**/*',route=>route.request().url()===url
  ?route.fulfill({path:join(__dirname,'index.html'),contentType:'text/html'}):route.abort())
 const legacy=JSON.stringify({trophies:90,wins:3,played:3,muted:true,deck:[0,1,2,3,4,5,6,7]})
 await page.addInitScript(value=>{
  if(!localStorage.getItem('torres-arcanas-v1'))localStorage.setItem('torres-arcanas-v1',value)
 },legacy)
 await page.goto(url)
 await page.waitForSelector('.health')
 await page.evaluate(()=>document.fonts.ready)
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

async function main(){
 const browser=await chromium.launch({executablePath})
 try{
  console.log('Chromium',browser.version(),'· capturas em',tmpdir())
  for(const [w,h] of [[390,844],[844,390],[720,920],[1440,900]])await check(browser,w,h)
 }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
