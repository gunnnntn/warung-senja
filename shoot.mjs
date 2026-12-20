// Shoot Warung Senja poses + playtest. Usage: node shoot.mjs [poses...] [--play] [--out dir] [--w 960 --h 600]
import { chromium } from '/home/hatch/workspace/custom-skills/playwright-skill/node_modules/playwright-core/index.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const exe='/home/hatch/workspace/makefun/.shot-tools/browsers/chromium_headless_shell-1187/chrome-linux/headless_shell';
const args=process.argv.slice(2);
const play=args.includes('--play');
const poses=args.filter(a=>/^\d$/.test(a)).map(Number);
const list=poses.length?poses:(play?[]:[1,2,3,4,5]);
const outDir=(args[args.indexOf('--out')+1]&&args.includes('--out'))?args[args.indexOf('--out')+1]:'/tmp/previews';
const W=args.includes('--w')?+args[args.indexOf('--w')+1]:960;
const H=args.includes('--h')?+args[args.indexOf('--h')+1]:600;
mkdirSync(outDir,{recursive:true});
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
async function shotPage(url,fn){
  const page=await browser.newPage({viewport:{width:W,height:H}});
  const errors=[];
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
  page.on('pageerror',e=>errors.push(String(e).slice(0,200)));
  await page.goto(url,{waitUntil:'commit',timeout:240000});
  await page.waitForFunction('window.__warungReady===true',null,{timeout:240000});
  const extra=fn?await fn(page):undefined;
  return {page,errors,extra};
}
for(const n of list){
  const {page,errors}=await shotPage(`http://localhost:8951/index.html?shot=${n}`);
  await page.waitForTimeout(2600);
  const out=`${outDir}/cooking-preview-${n}.png`;
  const cdp=await page.context().newCDPSession(page);
  const res=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:false});
  writeFileSync(out,Buffer.from(res.data,'base64'));
  console.log(JSON.stringify({pose:n,out,errors}));
  await page.close();
}
if(play){
  const {page,errors,extra}=await shotPage('http://localhost:8951/index.html',async p=>{
    return await p.evaluate(async()=>{
      const W=window.__warung,log={version:W.version};
      W.start();
      log.orders0=W.state.orders.map(o=>o.recipe.name);
      const active=W.state.orders.find(o=>o.uid===W.state.activeUid);
      log.active=active.recipe.name;
      const wrong=['nasi','mie','telur','ayam','cabai','bawang','sayur','kecap'].find(id=>!active.recipe.items.includes(id));
      log.wrongRejected=W.addIngredient(wrong)===false;
      for(const id of active.recipe.items)log['add_'+id]=W.addIngredient(id);
      log.wokItems=[...W.state.wokItems];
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
      for(let i=0;i<90&&W.state.mode!=='outside';i++)await new Promise(r=>setTimeout(r,500));
      log.modeOutside=W.state.mode;
      log.chefOutside={x:Math.round(W.chefPos.x*10)/10,z:Math.round(W.chefPos.z*10)/10};
      W.goToShop();
      for(let i=0;i<90&&!W.state.nearShop;i++)await new Promise(r=>setTimeout(r,500));
      log.nearShop=W.state.nearShop;
      log.buyPack=W.buyPack();
      log.stockAfterBuy=Object.values(W.state.stock).reduce((a,b)=>a+b,0);
      log.stockGain=log.stockAfterBuy-stockBefore;
      log.carrying=W.state.carrying;
      log.returnHome=W.returnHome();
      for(let i=0;i<260&&W.state.mode!=='kitchen';i++)await new Promise(r=>setTimeout(r,500));
      log.modeHome=W.state.mode;
      log.chefHome={x:Math.round(W.chefPos.x*10)/10,z:Math.round(W.chefPos.z*10)/10};
      return log;
    });
  });
  console.log('PLAYTEST',JSON.stringify(extra));
  console.log('PLAYTEST-ERRORS',JSON.stringify(errors));
  await page.close();
}
await browser.close();
console.log('done');
