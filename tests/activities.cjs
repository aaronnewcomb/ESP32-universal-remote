const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
try{
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
p.setDefaultTimeout(4500);
p.on('pageerror',console.error);
await p.goto('file://'+process.cwd()+'/preview.html');
const tap=k=>p.locator('[data-key="'+k+'"]').first().tap();
await tap('manage');
const before=await p.evaluate(()=>localStorage.getItem("room.activities.v1"));
for(const value of ['new','2']){
  await p.tap('.editor button[value="'+value+'"]');
  await p.fill('[name=title]','Discard me');
  await p.tap('.editor form button[type=button]');
  assert.equal(await p.locator('.editor h2').innerText().then(t=>t.toLowerCase()),'manage activities');
  assert.equal(await p.locator('.editor .source').count(),before?6:5);
  assert.equal(await p.evaluate(()=>localStorage.getItem('room.activities.v1')),before);
}
await p.tap('[value=new]');await p.fill('[name=title]','Movie night');await p.selectOption('[name=layout]','1');await p.selectOption('[name=input]','3');await p.selectOption('[name=tv]','1');await p.tap('form .accent');await p.reload();await tap(5);assert.match(await p.innerText('main'),/Select Pioneer DVD/);await tap('settings');await tap('manage');
const prior=await p.evaluate(()=>localStorage.getItem("room.activities.v1"));
for(const value of ['new','2']){
  await p.tap('.editor button[value="'+value+'"]');
  await p.fill('[name=title]','Discard me');
  await p.tap('.editor form button[type=button]');
  assert.equal(await p.locator('.editor h2').innerText().then(t=>t.toLowerCase()),'manage activities');
  assert.equal(await p.locator('.editor .source').count(),prior?6:5);
  assert.equal(await p.evaluate(()=>localStorage.getItem('room.activities.v1')),prior);
}
await p.tap('.editor button[value="5"]');await p.fill('[name=title]','Cinema');await p.tap('form .accent');await p.reload();assert.match(await p.innerText('main'),/Cinema/);console.log('PASS')
}finally{await b.close()}})()
