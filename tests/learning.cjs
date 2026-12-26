const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
try{
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
p.setDefaultTimeout(4500);
p.on('pageerror',console.error);
await p.goto('file://'+process.cwd()+'/preview.html');
const tap=k=>p.locator('[data-key="'+k+'"]').first().tap();
await tap('devices');await tap('lg');await tap('LG BD370: Play');
await p.tap('#arm');await p.waitForSelector('#test:enabled');await p.tap('#test');await p.tap('#save:enabled');
await p.waitForSelector('dialog',{state:'hidden'});await tap('LG BD370: Play');assert.match(await p.innerText('[role=status]'),/Demo 1/);
await p.locator('.learned').click({delay:700});assert.equal(await p.innerText('#arm'),'Relearn');await p.tap('#cancel');
assert.match(await p.innerText('[role=status]'),/Demo 1/);
await tap('settings');await tap('learn');await tap('pioneer');await tap('Mute');await p.tap('#cancel');await tap('Mute');assert.match(await p.innerText('[role=status]'),/Demo 2/);console.log('PASS');
}finally{await b.close()}})()
