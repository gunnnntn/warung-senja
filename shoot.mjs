// Shoot Warung Senja poses + playtest. Usage: node shoot.mjs [poses...] [--play] [--out dir] [--w 960 --h 600]
import { chromium } from '/home/hatch/workspace/custom-skills/playwright-skill/node_modules/playwright-core/index.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const exe='/home/hatch/workspace/makefun/.shot-tools/browsers/chromium_headless_shell-1187/chrome-linux/headless_shell';
const args=process.argv.slice(2);
const known=new Set(['--play','--out','--w','--h']);
for(let i=0;i<args.length;i++){const a=args[i];
  if(/^[1-8]$/.test(a))continue;
  if(!known.has(a)){console.error('Argumen tidak dikenal: '+a);process.exit(2);}
  if(a!=='--play'){const v=args[++i];
    if(v===undefined||((a==='--w'||a==='--h')&&(!/^\d+$/.test(v)||+v<200||+v>4000))){
      console.error('Nilai tidak valid untuk '+a);process.exit(2);}}}
const play=args.includes('--play');
const poses=args.filter(a=>/^\d$/.test(a)).map(Number);
const list=poses.length?poses:(play?[]:[1,2,3,4,5,6,7,8]);
const outDir=(args[args.indexOf('--out')+1]&&args.includes('--out'))?args[args.indexOf('--out')+1]:'/tmp/previews';
const W=args.includes('--w')?+args[args.indexOf('--w')+1]:(play?800:960);
const H=args.includes('--h')?+args[args.indexOf('--h')+1]:(play?500:600);
mkdirSync(outDir,{recursive:true});
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
async function shotPage(url,fn){
  const page=await browser.newPage({viewport:{width:W,height:H}});
  const errors=[];
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
  page.on('pageerror',e=>errors.push(String(e).slice(0,200)));
  await page.goto(url,{waitUntil:'commit',timeout:600000});
  await page.waitForFunction('window.__warungReady===true',null,{timeout:600000,polling:100});
  const extra=fn?await fn(page):undefined;
  return {page,errors,extra};
}
for(const n of list){
  const {page,errors}=await shotPage(`http://localhost:8951/index.html?shot=${n}${process.env.SHOT_FAST?'&fast=1':''}`);
  await page.waitForTimeout(process.env.SHOT_WAIT?+process.env.SHOT_WAIT:2600);
  const out=`${outDir}/cooking-preview-${n}.png`;
  const cdp=await page.context().newCDPSession(page);
  const res=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:false});
  writeFileSync(out,Buffer.from(res.data,'base64'));
  console.log(JSON.stringify({pose:n,out,errors}));if(errors.length)process.exitCode=1;
  await page.close();
}
if(play){
  const {page,errors,extra}=await shotPage(`http://localhost:8951/index.html${process.env.SHOT_FAST?'?fast=1':''}`,async p=>{
    return await p.evaluate(async()=>{
      const W=window.__warung,log={version:W.version};
      const vis=sel=>{const e=document.querySelector(sel);return !!e&&getComputedStyle(e).display!=='none'&&e.getClientRects().length>0;};
      const hudState=()=>({bottom:vis('.bottombar'),ingredients:vis('.ing-row'),recipe:vis('.recipe'),orders:vis('.orders'),compact:vis('.compact-orders'),shop:vis('.shop'),dialog:vis('.dialog')});
      log.tutorialFocus=document.activeElement&&document.activeElement.id;
      log.tutorialInert=document.querySelector('.orders').inert===true;
      W.start();
      await new Promise(r=>setTimeout(r,400));
      log.hudKitchen=hudState();
      log.layoutAudit=W.hood.auditLayout();
      log.orders0=W.state.orders.map(o=>o.recipe.name);
      while(W.state.orders.length<3)W.spawnOrder();
      log.uniqueCustomers=new Set(W.state.orders.map(o=>o.customer.name)).size===W.state.orders.length;
      const active=W.state.orders.find(o=>o.uid===W.state.activeUid);
      log.active=active.recipe.name;
      const wrong=['nasi','mie','telur','ayam','cabai','bawang','sayur','kecap'].find(id=>!active.recipe.items.includes(id));
      log.wrongRejected=W.addIngredient(wrong)===false;
      for(const id of active.recipe.items)log['add_'+id]=W.addIngredient(id);
      log.wokItems=[...W.state.wokItems];
      W.state.wokItems.push(wrong);W.state.cook=92;
      log.extraServeRejected=W.serve()===false;
      W.state.wokItems=W.state.wokItems.filter(id=>id!==wrong);W.state.cook=0;
      W.setHeat(2);W.setStir(true);
      await new Promise(r=>setTimeout(r,5000));
      log.cookDeltaStir=Math.round(W.state.cook*10)/10;
      W.setStir(false);
      W.state.cook=92;
      const coinsBefore=W.state.coins;
      log.served=W.serve();
      log.coinsGained=W.state.coins-coinsBefore;
      log.combo=W.state.combo;log.score=W.state.score;log.camShake=W.state.camShake;
      log.ordersAfter=W.state.orders.length;
      const a2=W.state.orders.find(o=>o.uid===W.state.activeUid);
      if(a2){W.addIngredient(a2.recipe.items[0]);W.armSpice();log.spiceArmed=W.state.spiceArmed;
        W.state.cook=130;log.burntPath='cook set 130 (burn triggers in tick)';
        await new Promise(r=>setTimeout(r,1500));
        log.burnt=W.state.burnt;log.smokeLevel=Math.round((W.state.smokeLevel||0)*100)/100;
        W.trash();log.wokAfterTrash=W.state.wokItems.length;}
      // v5 journey: stock down -> out -> buy -> stock up -> home
      log.stockAfterCook={...W.state.stock};
      const stockBefore=Object.values(W.state.stock).reduce((a,b)=>a+b,0);
      const coinsBeforeBuy=W.state.coins;
      W.state.coins+=40; // ensure modal for the test purchase
      log.goOut=W.goOut();
      for(let i=0;i<300&&W.state.mode!=='outside';i++)await new Promise(r=>setTimeout(r,500));
      log.modeOutside=W.state.mode;
      await new Promise(r=>setTimeout(r,400));log.hudOutside=hudState();
      log.chefOutside={x:Math.round(W.chefPos.x*10)/10,z:Math.round(W.chefPos.z*10)/10};
      W.goToShop();
      for(let i=0;i<300&&!W.state.nearShop;i++)await new Promise(r=>setTimeout(r,500));
      log.nearShop=W.state.nearShop;
      await new Promise(r=>setTimeout(r,400));log.hudShop=hudState();
      log.dialogOpen=W.interact()===true;
      await new Promise(r=>setTimeout(r,300));
      log.hudDialog=hudState();
      log.buyBlockedInDialog=W.buyPack()===false;
      W.closeDialog();
      await new Promise(r=>setTimeout(r,200));
      log.buyPack=W.buyPack();
      log.stockAfterBuy=Object.values(W.state.stock).reduce((a,b)=>a+b,0);
      log.stockGain=log.stockAfterBuy-stockBefore;
      log.carrying=W.state.carrying;
      log.returnHome=W.returnHome();
      for(let i=0;i<500&&W.state.mode!=='kitchen';i++)await new Promise(r=>setTimeout(r,500));
      log.modeHome=W.state.mode;
      await new Promise(r=>setTimeout(r,400));log.hudHome=hudState();
      if(!W.state.orders.length)W.spawnOrder();
      if(!W.state.orders.find(o=>o.uid===W.state.activeUid))W.state.activeUid=W.state.orders[0].uid;
      const again=W.state.orders.find(o=>o.uid===W.state.activeUid);
      log.cookAgainRecipe=again.recipe.name;
      log.cookAgainAdds=again.recipe.items.map(id=>W.addIngredient(id));
      W.state.cook=92;
      log.cookAgainServed=W.serve();
      log.invalidBuy=W.buyIngredient('tidak-ada')===false&&Number.isFinite(W.state.coins);
      W.autosave();log.autosaved=!!localStorage.getItem('warung-senja-v7-save');
      log.loadSave=W.loadSave();
      const dayBeforePause=W.state.dayTimeLeft;W.state.paused=true;
      await new Promise(r=>setTimeout(r,700));
      log.pauseHolds=Math.abs(W.state.dayTimeLeft-dayBeforePause)<0.01;
      W.state.paused=false;
      dispatchEvent(new KeyboardEvent('keydown',{key:'p'}));
      await new Promise(r=>setTimeout(r,250));
      log.pauseOverlay=W.state.paused&&vis('#h-pause');
      log.pauseFocus=document.activeElement&&document.activeElement.id;
      dispatchEvent(new KeyboardEvent('keydown',{key:'m'}));
      await new Promise(r=>setTimeout(r,150));
      log.muteLabelSync=document.querySelector('#btn-mute').textContent.includes(window.WS_AUDIO.isMuted()?'mati':'nyala');
      dispatchEvent(new KeyboardEvent('keydown',{key:'m'}));
      dispatchEvent(new KeyboardEvent('keydown',{key:'p'}));
      await new Promise(r=>setTimeout(r,250));
      log.pauseResumed=!W.state.paused&&!vis('#h-pause');
      log.touchControls=document.querySelectorAll('.touch-controls button').length;
      log.touchPauseExit=!!document.querySelector('.pause-btn')&&!!document.querySelector('#btn-exit');
      log.relationCap=window.WS_NPCS.choose({id:'lastri',choices:[{delta:99,reply:'tes'}]},0).relation;
      log.voiceTypes=Object.keys(window.WS_AUDIO.voiceTypes||{}).length;
      log.npcCount=W.hood.npcSpots.length;
      log.assertions={dialogBuyBlocked:log.dialogOpen===true&&log.hudDialog.dialog===true&&log.buyBlockedInDialog===true,
        version:log.version==='7.5.0',
        layout:log.layoutAudit.residentHouses===14&&log.layoutAudit.totalBuildings===16&&log.layoutAudit.overlaps.length===0&&log.layoutAudit.roadViolations.length===0&&log.layoutAudit.fieldOverlaps.length===0,
        hudKitchen:log.hudKitchen.bottom&&log.hudKitchen.ingredients&&log.hudKitchen.recipe&&log.hudKitchen.orders&&!log.hudKitchen.compact,
        hudOutside:!log.hudOutside.bottom&&!log.hudOutside.ingredients&&!log.hudOutside.recipe&&!log.hudOutside.orders&&log.hudOutside.compact,
        hudShop:log.hudShop.shop&&!log.hudShop.bottom,
        hudHome:log.hudHome.bottom&&log.hudHome.ingredients,
        cooking:log.wrongRejected&&log.extraServeRejected&&log.served&&log.coinsGained>0&&log.burnt&&log.wokAfterTrash===0,
        journey:log.modeOutside==='outside'&&log.nearShop&&log.buyPack&&log.stockGain===24&&log.carrying&&log.modeHome==='kitchen'&&log.cookAgainServed,
        systems:log.uniqueCustomers&&log.invalidBuy&&log.autosaved&&log.loadSave&&log.pauseHolds&&log.pauseOverlay&&log.pauseResumed&&log.tutorialFocus==='btn-start'&&log.tutorialInert&&log.pauseFocus==='btn-mute'&&log.muteLabelSync&&log.touchControls>=6&&log.touchPauseExit&&log.relationCap<=12&&log.voiceTypes>=10&&log.npcCount===10
      };
      log.pass=Object.values(log.assertions).every(Boolean);
      log.chefHome={x:Math.round(W.chefPos.x*10)/10,z:Math.round(W.chefPos.z*10)/10};
      return log;
    });
  });
  console.log('PLAYTEST',JSON.stringify(extra));
  console.log('PLAYTEST-ERRORS',JSON.stringify(errors));
  if(errors.length||!extra||!extra.pass)process.exitCode=1;
  await page.close();
}
await browser.close();
console.log('done');
