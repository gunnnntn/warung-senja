// Warung Senja — main: renderer (graphics standard), game loop, input, shot poses
(function(){
'use strict';
const params=new URLSearchParams(location.search);
const SHOT=parseInt(params.get('shot')||'0',10)||0;
const FAST=params.get('fast')==='1'; // QA render ringan di software renderer
let seed=SHOT?4242:Date.now()%100000;
function rng(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}

// ---- renderer: Lantern v5 standard ----
const renderer=new THREE.WebGLRenderer({antialias:!FAST,preserveDrawingBuffer:!!SHOT});
renderer.setPixelRatio(FAST?0.3:Math.min(window.devicePixelRatio||1,1.5));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=!FAST;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false; // static sun: refresh periodically in tick
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.06;
if(THREE.SRGBColorSpace)renderer.outputColorSpace=THREE.SRGBColorSpace;
document.getElementById('app').appendChild(renderer.domElement);

const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xc98a5e,38,175); // fog = horizon colour, interior untouched
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,0.1,260);
const CAM_FP={pos:new THREE.Vector3(-0.25,2.6,4.85),look:new THREE.Vector3(0.78,1.15,-0.45)};
const CAM_TPP={pos:new THREE.Vector3(-2.35,2.3,5.7),look:new THREE.Vector3(1.55,0.92,0.65)};
let camMode='fp';
const CAM_HOME=CAM_FP;
camera.position.copy(CAM_HOME.pos);camera.lookAt(CAM_HOME.look);

// low warm sun through the window -> long shadows
const sun=new THREE.DirectionalLight(0xff9440,3.9);
sun.position.set(-17,7.5,-20);sun.castShadow=true;
sun.shadow.mapSize.set(1536,1536);
sun.shadow.camera.left=-34;sun.shadow.camera.right=34;
sun.shadow.camera.top=34;sun.shadow.camera.bottom=-34;
sun.shadow.camera.near=2;sun.shadow.camera.far=60;
sun.shadow.bias=-0.00035;sun.shadow.normalBias=0.03;
scene.add(sun);sun.target.position.set(2.5,0,3.5);scene.add(sun.target);
const hemi=new THREE.HemisphereLight(0xffc9a3,0x3d2c1e,0.72);scene.add(hemi);
const fill=new THREE.DirectionalLight(0xbfd4e6,0.22);
const rim=new THREE.DirectionalLight(0xffd9ae,0.85);rim.position.set(-6,4.5,-8);scene.add(rim);fill.position.set(4,6,9);scene.add(fill);

const _stage=(name,fn)=>{const t0=performance.now();const v=fn();const ms=Math.round(performance.now()-t0);
  (window.__warungStages=window.__warungStages||{})[name]=ms;if(FAST)console.log('stage',name,ms);return v;};
const kitchen=_stage('kitchen',()=>window.WS_KITCHEN.build(scene));
const ing3d=_stage('ingredients',()=>window.WS_ING.build(scene));
const chef=_stage('chef',()=>window.WS_CHEF.build(scene));
const hood=_stage('neighborhood',()=>window.WS_HOOD.build(scene));
kitchen.spatula.visible=false; // chef holds her own spatula
if(FAST)scene.traverse(o=>{o.castShadow=false;if(o.isPointLight)o.intensity=0;});
function setCam(mode){
  camMode=mode==='tpp'?'tpp':'fp';
  const c=camMode==='tpp'?CAM_TPP:CAM_FP;
  camera.position.copy(c.pos);camera.lookAt(c.look);
  window.WS_HUD.toast(camMode==='tpp'?'🎥 Kamera TPP — koki terlihat seluruh badan':'🎥 Kamera dekat — tangan memasak');
}

// ---- game state ----
const S={
  playing:false,day:1,dayTimeLeft:150,target:70,coins:0,earnedToday:0,score:0,combo:0,bestCombo:0,
  orders:[],activeUid:null,wokItems:[],cook:0,burnt:false,heat:1,stirring:false,
  spice:3,spiceArmed:false,spawnTimer:6,servedTimer:0,shake:0,
  upgrades:{kompor:0,sabar:0,tip:0},servedCount:0,lostCount:0,servedToday:0,lostToday:0,bestComboToday:0,lastDish:'',camShake:0,
  stock:{nasi:6,mie:6,telur:6,ayam:6,cabai:6,bawang:6,sayur:6,kecap:6},
  mode:'kitchen',moving:false,paused:false,dialogOpen:false,dialogSpot:null,carrying:false,nearShop:false,objective:'',prompt:'',
  prices:{nasi:3,mie:3,telur:3,ayam:4,cabai:2,bawang:2,sayur:2,kecap:2},
};
const chefPos={x:2.02,z:1.38,rotY:0.58};
const SAVE_KEY='warung-senja-v7-save';
let pendingResume=null;
function autosave(){try{localStorage.setItem(SAVE_KEY,JSON.stringify({day:S.day,coins:S.coins,score:S.score,stock:S.stock,upgrades:S.upgrades,servedCount:S.servedCount,bestCombo:S.bestCombo,earnedToday:S.earnedToday,dayTimeLeft:S.dayTimeLeft,spice:S.spice,heat:S.heat,servedToday:S.servedToday,lostToday:S.lostToday,bestComboToday:S.bestComboToday,lastDish:S.lastDish,relations:Object.fromEntries(Object.entries(window.WS_NPCS.memory).map(([k,v])=>[k,{talks:v.talks,relation:v.relation,lastRewardDay:v.lastRewardDay||0}]))}));}catch(e){}}
function loadSave(){try{const d=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(!d||typeof d!=='object'||!Number.isFinite(+d.day))return false;
  const num=(v,fb,min,max)=>Number.isFinite(+v)?Math.max(min,Math.min(max,+v)):fb;
  S.day=Math.round(num(d.day,1,1,999));S.coins=Math.round(num(d.coins,20,0,999999));S.score=Math.round(num(d.score,0,0,99999999));
  Object.keys(S.stock).forEach(k=>{S.stock[k]=Math.round(num(d.stock&&d.stock[k],6,0,999));});
  Object.keys(S.upgrades).forEach(k=>{S.upgrades[k]=Math.round(num(d.upgrades&&d.upgrades[k],0,0,99));});
  S.servedCount=Math.round(num(d.servedCount,0,0,999999));S.bestCombo=Math.round(num(d.bestCombo,0,0,9999));
  pendingResume={day:S.day,earnedToday:Math.round(num(d.earnedToday,0,0,999999)),dayTimeLeft:num(d.dayTimeLeft,150,0,150),spice:Math.round(num(d.spice,3,0,99)),heat:Math.round(num(d.heat,1,0,2)),servedToday:Math.round(num(d.servedToday,0,0,999999)),lostToday:Math.round(num(d.lostToday,0,0,999999)),bestComboToday:Math.round(num(d.bestComboToday,0,0,9999))};
  S.lastDish=typeof d.lastDish==='string'?d.lastDish.slice(0,60):'';
  Object.entries(d.relations||{}).forEach(([k,v])=>{if(window.WS_NPCS.memory[k]&&v){window.WS_NPCS.memory[k].talks=Math.round(num(v.talks,0,0,999999));window.WS_NPCS.memory[k].relation=num(v.relation,0,0,12);window.WS_NPCS.memory[k].lastRewardDay=Math.round(num(v.lastRewardDay,0,0,999999));}});
  return true;}catch(e){return false;}}
let pathQueue=[],stepTimer=0,ownerServeT=0,journeyGen=0,wokHeld=false,wokPointerId=null;
const keys={};
function clearKeys(){Object.keys(keys).forEach(x=>keys[x]=false);}
function clearWokHold(){wokHeld=false;wokPointerId=null;if(!keys[' '])S.stirring=false;}
const HEAT_RATE=[2.1,4.3,7.6];
const HEAT_01=[0.35,0.65,1.0];
function targetForDay(d){return Math.min(260,70+(d-1)*25);}
function activeOrder(){return S.orders.find(o=>o.uid===S.activeUid)||null;}
function packPrice(){const rel=window.WS_NPCS.memory.lastri?window.WS_NPCS.memory.lastri.relation:0;return rel>=6?16:18;}
function setPaused(v,announce){
  S.paused=!!v;S.stirring=false;if(S.paused)clearWokHold();
  if(S.paused){window.WS_AUDIO.setSizzle(0);window.WS_AUDIO.cancelSpeech();}
  if(window.WS_HUD.setPaused)window.WS_HUD.setPaused(S.paused);
  if(announce)window.WS_HUD.toast(S.paused?'⏸ Pause — P/Esc lanjut':'▶ Lanjut');
  return S.paused;
}

function spawnOrder(force){
  const o=window.WS_DATA.makeOrder(S.day,rng,force);
  o.patienceMax*=1+S.upgrades.sabar*0.2;o.patience=o.patienceMax;
  S.orders.push(o);
  if(!S.activeUid)S.activeUid=o.uid;
  if(S.playing){window.WS_AUDIO.bell();
    window.WS_HUD.toast(`${o.customer.emoji} ${o.customer.name} pesan ${o.recipe.name}${o.big?' (BESAR!)':''}`);}
  return o;
}
function clearWok(){
  S.wokItems=[];S.cook=0;S.burnt=false;S.spiceArmed=false;
  while(kitchen.chunks.children.length){
    const g=kitchen.chunks.children[0];kitchen.chunks.remove(g);
    g.traverse(o=>{if(o.geometry)o.geometry.dispose();
      if(o.userData&&o.userData.ownMat&&o.material)o.material.dispose();});
  }
  kitchen.wokFood.visible=false;
}
const bowlBounce={};
function addIngredient(id){
  if(S.paused)return false;
  const ing0=window.WS_DATA.ingredientById(id);if(!ing0)return false;
  window.WS_AUDIO.unlock();
  if(S.mode!=='kitchen'&&!SHOT){window.WS_HUD.toast('Kamu sedang di luar — pulang dulu untuk masak','warn');return false;}
  if(!S.playing&&!SHOT)return false;
  const active=activeOrder();
  if(!active){window.WS_HUD.toast('Belum ada pesanan — tunggu pelanggan dulu','warn');return false;}
  if(S.burnt){window.WS_HUD.toast('Wajan gosong! Buang dulu (X)','bad');window.WS_AUDIO.error();return false;}
  const ing=window.WS_DATA.ingredientById(id);
  if(S.wokItems.includes(id)){window.WS_HUD.toast(ing.name+' sudah di wajan','warn');return false;}
  if(!active.recipe.items.includes(id)){
    S.score=Math.max(0,S.score-15);S.combo=0;S.shake=0.35;
    window.WS_AUDIO.error();
    window.WS_HUD.toast(`✗ ${ing.name} tidak ada di resep ${active.recipe.name}! (-15)`,'bad');autosave();
    return false;}
  if(S.stock[id]<=0){
    window.WS_AUDIO.error();
    window.WS_HUD.toast(`🧺 Stok ${ing.name} habis! Tekan E keluar, beli di Warung Sembako seberang`,'bad');
    return false;}
  S.stock[id]--;
  S.wokItems.push(id);
  chef.trigger('reach',ing3d.POS[id]?{x:ing3d.POS[id][0],z:ing3d.POS[id][1]}:{});
  ing3d.flyToWok(id);ing3d.addChunks(kitchen.chunks,id);
  kitchen.wokFood.visible=true;
  bowlBounce[id]=1;
  window.WS_AUDIO.chop();setTimeout(()=>window.WS_AUDIO.splash(),380);
  const left=active.recipe.items.filter(id=>!S.wokItems.includes(id)).length;autosave();
  window.WS_HUD.toast(left>0?`✓ ${ing.name} masuk — kurang ${left} bahan lagi`:'✓ Bahan lengkap! Aduk sampai zona hijau','good');
  return true;
}
function setHeat(h){
  if(S.paused||(!S.playing&&!SHOT)||S.mode!=='kitchen')return false;
  S.heat=Math.max(0,Math.min(2,h));window.WS_AUDIO.click();chef.trigger('knob');
  window.WS_HUD.toast('Api: '+['Rendah','Sedang','Tinggi'][S.heat]);
}
function armSpice(){
  if(S.paused||!S.playing||S.mode!=='kitchen')return false;
  if(S.spiceArmed){window.WS_HUD.toast('Bumbu spesial sudah aktif untuk sajian ini','warn');return;}
  if(S.spice<=0){window.WS_HUD.toast('Bumbu spesial habis hari ini','warn');window.WS_AUDIO.error();return;}
  if(!S.wokItems.length){window.WS_HUD.toast('Masukkan bahan dulu, baru bumbu spesial','warn');return;}
  S.spice--;S.spiceArmed=true;window.WS_AUDIO.bell();autosave();
  window.WS_HUD.toast('🌶 Bumbu spesial aktif — bonus koin kalau matang sempurna!','good');
}
function serve(){if(!S.playing||S.paused)return false;
  if(S.mode!=='kitchen')return false;
  window.WS_AUDIO.unlock();
  const active=activeOrder();
  if(!active){window.WS_HUD.toast('Tidak ada pesanan untuk disajikan','warn');return false;}
  if(S.burnt){window.WS_HUD.toast('Gosong tidak bisa disajikan — buang (X)','bad');window.WS_AUDIO.error();return false;}
  const missing=active.recipe.items.filter(id=>!S.wokItems.includes(id));
  const extras=S.wokItems.filter(id=>!active.recipe.items.includes(id));
  if(extras.length){
    window.WS_HUD.toast('Bahan tidak cocok: '+extras.map(id=>window.WS_DATA.ingredientById(id).name).join(', ')+' — pilih pesanan yang sesuai atau buang (X)','bad');
    window.WS_AUDIO.error();return false;}
  if(missing.length){
    window.WS_HUD.toast('Bahan kurang: '+missing.map(id=>window.WS_DATA.ingredientById(id).name).join(', '),'warn');
    window.WS_AUDIO.error();return false;}
  if(S.cook<70){window.WS_HUD.toast('Masih mentah! Aduk lagi sampai zona hijau','warn');window.WS_AUDIO.error();return false;}
  let quality,qMul;
  if(S.cook>=86&&S.cook<=102){quality='SEMPURNA';qMul=1.3;}
  else if(S.cook>=78&&S.cook<=108){quality='Matang';qMul=1.0;}
  else if(S.cook<78){quality='Kurang matang';qMul=0.7;}
  else{quality='Agak gosong';qMul=0.55;}
  const patienceF=Math.max(0,active.patience/active.patienceMax);
  let coins=Math.round(active.price*active.customer.tip*qMul*(1+patienceF*0.3)*(1+S.upgrades.tip*0.2));
  let spiceBonus=0;
  if(S.spiceArmed&&qMul>=1){spiceBonus=8;coins+=spiceBonus;}
  if(qMul>=1){S.combo++;S.bestCombo=Math.max(S.bestCombo,S.combo);S.bestComboToday=Math.max(S.bestComboToday,S.combo);}else S.combo=0;
  const scoreGain=coins*10+S.combo*25;
  S.coins+=coins;S.earnedToday+=coins;S.score+=scoreGain;S.servedCount++;S.servedToday++;S.lastDish=active.recipe.name;
  S.orders=S.orders.filter(o=>o.uid!==active.uid);
  S.activeUid=S.orders.length?S.orders[0].uid:null;
  kitchen.served.visible=true;kitchen.sparkLevel=1;S.servedTimer=2.6;chef.trigger('serve');
  if(quality==='SEMPURNA')S.camShake=0.5;
  if(quality==='SEMPURNA'){window.WS_AUDIO.perfect();}else window.WS_AUDIO.coin();
  window.WS_HUD.toast(`${quality==='SEMPURNA'?'⭐':'🍽'} ${active.recipe.name} untuk ${active.customer.name}: +🪙${coins}${spiceBonus?' (bumbu +8)':''} · Combo ×${S.combo}`,'good');
  clearWok();autosave();
  if(S.playing&&S.orders.length<2)S.spawnTimer=Math.min(S.spawnTimer,2.5);
  return true;
}
function trash(){
  if(!S.playing||S.paused||S.mode!=='kitchen')return false;
  if(!S.wokItems.length&&!S.burnt){window.WS_HUD.toast('Wajan sudah kosong','warn');return;}
  const wasBurnt=S.burnt;clearWok();S.combo=0;
  window.WS_AUDIO.splash();
  window.WS_HUD.toast(wasBurnt?'Wajan dibersihkan — masak ulang!':'Masakan dibuang','warn');autosave();
}
function startDay(day,keepCoins){
  journeyGen++;clearKeys();clearWokHold();
  S.mode='kitchen';setPaused(false);S.dialogOpen=false;S.dialogSpot=null;S.nearShop=false;S.stirring=false;S.carrying=false;hood.bag.visible=false;pathQueue=[];chefPos.x=2.02;chefPos.z=1.38;chefPos.rotY=0.58;hood.doorTarget=0;window.WS_AUDIO.cancelSpeech();window.WS_HUD.hideDialog();window.WS_HUD.hideDayEnd();
  S.day=day;S.dayTimeLeft=150;S.target=targetForDay(day);
  S.earnedToday=0;S.orders=[];S.activeUid=null;S.spice=3;S.combo=0;S.heat=1;S.servedToday=0;S.lostToday=0;S.bestComboToday=0;
  if(keepCoins&&pendingResume&&pendingResume.day===day){S.earnedToday=pendingResume.earnedToday;S.dayTimeLeft=pendingResume.dayTimeLeft;S.spice=pendingResume.spice;S.heat=pendingResume.heat;S.servedToday=pendingResume.servedToday;S.lostToday=pendingResume.lostToday;S.bestComboToday=pendingResume.bestComboToday;}
  pendingResume=null;
  if(keepCoins){if(S.coins<3)S.coins=3;if(S.stock.telur<2)S.stock.telur=2;} // bailout anti-softlock
  S.spawnTimer=7;clearWok();kitchen.served.visible=false;kitchen.sparkLevel=0;
  if(!keepCoins){S.coins=20;S.score=0;S.stock={nasi:6,mie:6,telur:6,ayam:6,cabai:6,bawang:6,sayur:6,kecap:6};S.mode='kitchen';S.carrying=false;hood.bag.visible=false;hood.doorTarget=0;chefPos.x=2.02;chefPos.z=1.38;chefPos.rotY=0.58;pathQueue=[];S.upgrades={kompor:0,sabar:0,tip:0};S.servedCount=0;S.lostCount=0;S.bestCombo=0;S.lastDish='';}
  spawnOrder();spawnOrder();
  S.playing=true;autosave();
  const unlocked=window.WS_DATA.RECIPES.filter(r=>r.unlockDay===day&&day>1);
  window.WS_HUD.toast(unlocked.length?`🌅 Hari ${day} — resep baru: ${unlocked.map(r=>r.name).join(', ')}! Target 🪙${S.target}`
    :`🌅 Hari ${day} dimulai — target 🪙${S.target}`,'good');
}
function endDay(){
  journeyGen++;clearKeys();clearWokHold();
  S.playing=false;setPaused(false);S.stirring=false;S.dialogOpen=false;S.dialogSpot=null;S.nearShop=false;pathQueue=[];window.WS_HUD.hideDialog();window.WS_AUDIO.setSizzle(0);window.WS_AUDIO.cancelSpeech();window.WS_AUDIO.dayEnd();autosave();
  const success=S.earnedToday>=S.target;
  const nextUnlock=window.WS_DATA.RECIPES.filter(r=>r.unlockDay===S.day+1);
  if(success){
    const upBtn=(act,icon,name,desc,cost,lvl)=>
      `<button class="upgrade" data-act="${act}" ${S.coins<cost?'disabled':''}>
        <span class="up-icon">${icon}</span><b>${name}</b> <span class="dim">Lv.${lvl}</span><br>
        <span class="dim">${desc}</span><br>🪙 ${cost}</button>`;
    window.WS_HUD.showDayEnd(`
      <h1>🌇 Hari ${S.day} Selesai!</h1>
      <p class="sub">Terkumpul <b>🪙${S.earnedToday}</b> dari target ${S.target} · ${S.servedToday} sajian hari ini · combo terbaik hari ini ×${S.bestComboToday}</p>
      <p><b>Pilih satu upgrade dapur</b> (saldo 🪙${S.coins}), atau langsung lanjut:</p>
      <div class="upgrades">
        ${upBtn('up-kompor','🔥','Kompor Cepat','Masak +18% lebih cepat',40,S.upgrades.kompor)}
        ${upBtn('up-sabar','🪑','Kursi Nyaman','Kesabaran pelanggan +20%',40,S.upgrades.sabar)}
        ${upBtn('up-tip','✨','Pelayanan Ramah','Tip koin +20%',50,S.upgrades.tip)}
      </div>
      ${nextUnlock.length?`<p class="sub">Besok resep baru terbuka: <b>${nextUnlock.map(r=>r.name).join(', ')}</b></p>`:''}
      <button class="big-btn" data-act="next">Hari ${S.day+1} ▶</button>`,
      act=>{
        const costs={'up-kompor':40,'up-sabar':40,'up-tip':50};
        if(costs[act]&&S.coins>=costs[act]){S.coins-=costs[act];S.upgrades[act.slice(3)]++;}
        startDay(S.day+1,true);});
  }else{
    window.WS_HUD.showDayEnd(`
      <h1>🌙 Hari ${S.day} Berakhir</h1>
      <p class="sub">Terkumpul <b>🪙${S.earnedToday}</b> dari target ${S.target} — belum tercapai.</p>
      <p class="sub">Tips: api tinggi + aduk terus lebih cepat, tapi jangan sampai gosong. Sajikan di zona hijau untuk combo.</p>
      <button class="big-btn" data-act="retry">Ulangi Hari ${S.day} ↺</button>
      <button class="big-btn ghost" data-act="restart">Mulai dari Hari 1</button>`,
      act=>{if(act==='retry')startDay(S.day,true);else startDay(1,false);});
  }
}

// ---- v5 journey: keluar rumah -> warung sembako -> pulang ----
function queuePath(points,done){pathQueue=points.map(p=>({x:p[0],z:p[1]}));pathQueue.done=done;}
function delayGame(ms,fn){const gen=journeyGen;let left=ms;const iv=setInterval(()=>{if(gen!==journeyGen||!S.playing){clearInterval(iv);return;}if(S.paused)return;left-=50;if(left<=0){clearInterval(iv);if(gen===journeyGen&&S.playing&&S.mode==='walk')fn();}},50);}
function goOut(){
  if(!S.playing||S.paused||S.mode!=='kitchen')return false;
  S.mode='walk';S.stirring=false;Object.keys(keys).forEach(x=>keys[x]=false);window.WS_HUD.hideDialog();window.WS_HUD.update(S);window.WS_AUDIO.unlock();
  queuePath([[4.6,2.6],[6.55,2.6]],()=>{
    hood.doorTarget=-1.95;window.WS_AUDIO.door();
    delayGame(650,()=>{queuePath([[7.7,2.6],[8.72,2.6],[9.4,2.6]],()=>{
      S.mode='outside';window.WS_HUD.update(S);
      window.WS_HUD.toast('🚪 Di luar! Jalan WASD menyeberang ke Warung Sembako Bu Lastri','good');
    });});
  });
  window.WS_HUD.toast('🚶 Keluar rumah beli bahan…');
  return true;
}
function goToShop(){
  if(!S.playing||S.paused||S.mode==='walk')return false;
  if(S.mode==='kitchen'){if(!goOut())return false;
    const gen=journeyGen;const iv=setInterval(()=>{if(gen!==journeyGen||!S.playing){clearInterval(iv);return;}
      if(S.mode==='outside'&&!S.paused){clearInterval(iv);
      S.mode='walk';queuePath([[10.7,2.6],[12.45,2.6]],()=>{S.mode='outside';});}},200);
    return true;}
  S.mode='walk';queuePath([[10.7,2.6],[12.45,2.6]],()=>{S.mode='outside';});
  return true;
}
function returnHome(){
  if(!S.playing||S.paused||S.mode!=='outside')return false;
  S.mode='walk';Object.keys(keys).forEach(x=>keys[x]=false);window.WS_HUD.hideDialog();
  queuePath([[10.7,2.6],[8.72,2.6],[7.7,2.6]],()=>{
    hood.doorTarget=-1.95;window.WS_AUDIO.door();
    delayGame(650,()=>{queuePath([[6.4,2.6],[4.4,2.2],[2.02,1.38]],()=>{
      hood.doorTarget=0;window.WS_AUDIO.door();
      S.mode='kitchen';chefPos.rotY=0.58;S.carrying=false;hood.bag.visible=false;window.WS_HUD.update(S);
      window.WS_HUD.toast('🏠 Pulang! Stok terisi, lanjut masak','good');
    });});
  });
  return true;
}
function buyIngredient(id,force){
  if(!S.playing||S.paused||S.dialogOpen||S.mode!=='outside'||!window.WS_DATA.ingredientById(id)||!(id in S.prices))return false;
  if(S.stock[id]>=999){window.WS_HUD.toast('Stok sudah penuh','warn');return false;}
  if(!force&&!S.nearShop){window.WS_HUD.toast('Dekati etalase warung dulu untuk beli','warn');return false;}
  const cost=S.prices[id];
  if(S.coins<cost){window.WS_AUDIO.error();
    window.WS_HUD.toast(`Koin kurang! ${window.WS_DATA.ingredientById(id).name} butuh 🪙${cost}, saldo 🪙${S.coins}`,'bad');
    return false;}
  S.coins-=cost;S.stock[id]=Math.min(999,S.stock[id]+3);S.carrying=true;hood.bag.visible=true;
  hood.owner.trigger('serve');window.WS_AUDIO.buy();autosave();
  window.WS_HUD.toast(`🛍 Beli ${window.WS_DATA.ingredientById(id).name} +3 (stok ${S.stock[id]}) — 🪙${cost}. Kata Bu Lastri: "Makasih, Nak!"`,'good');
  return true;
}
function buyPack(force){
  if(!S.playing||S.paused||S.dialogOpen||S.mode!=='outside')return false;
  if(!force&&!S.nearShop){window.WS_HUD.toast('Dekati etalase warung dulu untuk beli','warn');return false;}
  const price=packPrice();
  if(S.coins<price){window.WS_AUDIO.error();
    window.WS_HUD.toast(`Koin kurang! Paket semua bahan 🪙${price}, saldo 🪙${S.coins}`,'bad');return false;}
  S.coins-=price;Object.keys(S.stock).forEach(k=>S.stock[k]=Math.min(999,S.stock[k]+3));
  S.carrying=true;hood.bag.visible=true;
  hood.owner.trigger('serve');window.WS_AUDIO.buy();autosave();
  window.WS_HUD.toast(`🛍 Paket semua bahan +3 dibeli — 🪙${price}${price<18?' (harga akrab Bu Lastri)':''}. Kata Bu Lastri: "Laris manis ya warungnya!"`,'good');
  return true;
}
function nearestNpc(){
  let best=null,bd=2.6;
  hood.npcSpots.forEach(sp=>{
    const d=Math.hypot(chefPos.x-sp.x,chefPos.z-sp.z);
    if(d<bd){bd=d;best=sp;}});
  return best;
}
let dialogSeq=0,talkPending=false;
function closeDialog(){dialogSeq++;talkPending=false;S.dialogOpen=false;S.dialogSpot=null;window.WS_AUDIO.cancelSpeech();window.WS_HUD.hideDialog();}
function talkTo(spot){
  if(!spot||talkPending||!S.playing||S.paused||S.mode!=='outside')return false;
  clearKeys();
  const seq=++dialogSeq;
  const ctx={lowStock:Object.keys(S.stock).some(k=>S.stock[k]<=2),
    carrying:S.carrying,coins:S.coins,served:S.servedToday,lastDish:S.lastDish,day:S.day};
  const valid=()=>seq===dialogSeq&&S.playing&&!S.paused&&S.mode==='outside'&&Math.hypot(chefPos.x-spot.x,chefPos.z-spot.z)<=3.4;
  const show=(text,choices)=>{
    if(!valid())return false;
    talkPending=false;S.dialogOpen=true;S.dialogSpot=spot;
    window.WS_AUDIO.speak(spot.data,text);
    window.WS_HUD.showDialog(spot.data,text,choices,idx=>{
      if(S.paused||!S.dialogOpen)return;
      if(idx<0){closeDialog();return;}
      const c=choices[idx];if(!c){closeDialog();return;}
      const mem=window.WS_NPCS.memory[spot.data.id];
      if(mem&&mem.lastRewardDay!==S.day){mem.relation=Math.max(0,Math.min(12,mem.relation+(+c.delta||0)));mem.lastRewardDay=S.day;}
      const reply=c.reply||'Iya, Nak. Semangat ya!';
      window.WS_AUDIO.speak(spot.data,reply);autosave();
      window.WS_HUD.showDialog(spot.data,reply,[],()=>closeDialog());
    });
    return true;
  };
  const openLocal=()=>{
    if(!valid()){talkPending=false;return false;}
    const t=window.WS_NPCS.talk(spot.data,ctx);autosave();
    return show(t.text,t.choices);
  };
  if(window.WS_NPC_AI){
    talkPending=true;
    const timeout=new Promise(resolve=>setTimeout(()=>resolve(null),4000));
    Promise.race([Promise.resolve().then(()=>window.WS_NPC_AI(spot.data,ctx)),timeout]).then(res=>{
      if(seq!==dialogSeq)return;
      talkPending=false;
      if(res&&res.text&&valid()){
        const mem=window.WS_NPCS.memory[spot.data.id];if(mem)mem.talks++;
        const choices=(Array.isArray(res.choices)?res.choices:[]).map(c=>typeof c==='string'
          ?{label:c,reply:'Iya, Nak. Semangat ya!',delta:1}
          :{label:String(c&&c.label||'Ngobrol lagi'),reply:String(c&&c.reply||'Iya, Nak. Semangat ya!'),delta:+c.delta||1});
        autosave();show(String(res.text),choices);
      }else openLocal();
    }).catch(()=>{if(seq===dialogSeq){talkPending=false;openLocal();}});
  }else openLocal();
  return true;
}
function interact(){
  if(!S.playing||S.paused)return false;
  window.WS_AUDIO.unlock();
  if(S.dialogOpen){closeDialog();return true;}
  if(S.mode==='kitchen')return goOut();
  if(S.mode==='outside'){
    const spot=nearestNpc();
    if(spot)return talkTo(spot);
    if(S.nearShop)return buyPack();
    if(Math.hypot(chefPos.x-8.72,chefPos.z-2.6)<1.7)return returnHome();
    window.WS_HUD.toast('Dekati warga untuk ngobrol (E), warung untuk beli, gerbang rumah untuk pulang','warn');
  }
  return false;
}

// ---- HUD wiring ----
window.WS_HUD.init({
  onIngredient:addIngredient,
  onHeat:setHeat,
  onServe:serve,
  onTrash:trash,
  onSelectOrder:uid=>{if(!S.playing||S.paused||S.mode!=='kitchen')return;S.activeUid=uid;window.WS_AUDIO.click();
    const o=activeOrder();if(o){const extras=S.wokItems.filter(id=>!o.recipe.items.includes(id));
      window.WS_HUD.toast(extras.length?`Fokus: ${o.recipe.name} — wajan berisi bahan lain, pilih pesanan cocok atau buang (X)`:`Fokus: ${o.recipe.name} untuk ${o.customer.name}`,extras.length?'warn':'');}},
  onStart:()=>{window.WS_AUDIO.unlock();window.WS_HUD.hideTutorial();if(loadSave())startDay(S.day,true);else startDay(1,false);},
  onBuy:id=>buyIngredient(id),
  onBuyPack:()=>buyPack(),
  onInteract:()=>interact(),
  onMoveKey:(key,down)=>{keys[key]=!!down;},
  onResume:()=>setPaused(false,true),
  onPause:()=>{if(S.playing)setPaused(true,true);},
  onMute:()=>window.WS_AUDIO.toggleMute(),
  onVolume:v=>window.WS_AUDIO.setVolume(v),
});
try{const saved=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
  if(saved&&Number.isFinite(+saved.day)){const b=document.querySelector('#btn-start');if(b)b.textContent='Lanjut Hari '+Math.max(1,Math.min(999,Math.round(+saved.day)))+' ▶';}}catch(e){}

// ---- input: raycast bowls / spice / wok ----
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
function pick(ev){
  pointer.x=(ev.clientX/innerWidth)*2-1;pointer.y=-(ev.clientY/innerHeight)*2+1;
  raycaster.setFromCamera(pointer,camera);
  const targets=[...ing3d.hitMeshes,kitchen.wok,kitchen.wokFood];
  const hits=raycaster.intersectObjects(targets,false);
  return hits.length?hits[0].object:null;
}
renderer.domElement.addEventListener('pointerdown',ev=>{
  if(ev.button!==0&&ev.pointerType==='mouse')return;
  if(!S.playing||S.paused||S.mode!=='kitchen')return;
  window.WS_AUDIO.unlock();
  const hit=pick(ev);if(!hit)return;
  if(hit.userData.ingredient)addIngredient(hit.userData.ingredient);
  else if(hit.userData.spice)armSpice();
  else if(hit.userData.isWok&&!wokHeld){wokHeld=true;wokPointerId=ev.pointerId;S.stirring=true;
    try{renderer.domElement.setPointerCapture(ev.pointerId);}catch(e){}}
});
const releaseWok=ev=>{if(wokHeld&&ev.pointerId===wokPointerId)clearWokHold();};
addEventListener('pointerup',releaseWok);
addEventListener('pointercancel',releaseWok);
let mouseX=0,mouseY=0;
addEventListener('pointermove',ev=>{mouseX=ev.clientX/innerWidth-0.5;mouseY=ev.clientY/innerHeight-0.5;});
addEventListener('keydown',ev=>{
  const k=ev.key.toLowerCase();if(ev.ctrlKey||ev.metaKey||ev.altKey)return;
  const target=ev.target;
  const interactive=target&&target.closest&&target.closest('button,input,select,textarea,[role="button"]');
  if(interactive&&(k==='enter'||k===' '||(target.tagName==='INPUT'&&['arrowleft','arrowright','arrowup','arrowdown','home','end','pageup','pagedown'].includes(k))))return; // native button/slider activation, no double game action
  const overlay=document.querySelector('.overlay:not(.hidden)');
  if(overlay){Object.keys(keys).forEach(x=>keys[x]=false);S.stirring=false;
    if(S.paused&&(k==='p'||k==='escape')&&!ev.repeat){setPaused(false,true);return;}
    if(k==='m'&&!ev.repeat){window.WS_HUD.toast(window.WS_AUDIO.toggleMute()?'🔇 Suara mati':'🔊 Suara nyala');if(window.WS_HUD.syncMute)window.WS_HUD.syncMute();}
    return;}
  keys[k]=true;
  if(ev.repeat)return;
  if(k==='escape'&&S.dialogOpen&&!S.paused){closeDialog();return;}
  if(k==='p'||k==='escape'){if(!S.playing)return;Object.keys(keys).forEach(x=>keys[x]=false);setPaused(!S.paused,true);return;}
  if(k==='m'){window.WS_HUD.toast(window.WS_AUDIO.toggleMute()?'🔇 Suara mati':'🔊 Suara nyala');return;}
  if(!S.playing||S.paused)return;
  window.WS_AUDIO.unlock();
  const ing=window.WS_DATA.INGREDIENTS.find(i=>i.key===k);
  if(k==='e')interact();
  else if(k==='f'&&S.mode==='outside'&&S.nearShop)buyPack();
  else if(ing&&S.mode==='kitchen')addIngredient(ing.id);
  else if(k==='q'&&S.mode==='kitchen')setHeat(S.heat-1);
  else if(k==='w'&&S.mode==='kitchen')setHeat(S.heat+1);
  else if(k===' '&&S.mode==='kitchen'){S.stirring=true;ev.preventDefault();}
  else if(k==='enter')serve();
  else if(k==='x')trash();
  else if(k==='b')armSpice();
  else if(k==='c'&&S.mode==='kitchen')setCam(camMode==='tpp'?'fp':'tpp');
  else if(k==='m')window.WS_HUD.toast(window.WS_AUDIO.toggleMute()?'🔇 Suara mati':'🔊 Suara nyala');

});
addEventListener('blur',()=>{clearKeys();clearWokHold();S.stirring=false;if(S.playing&&!S.paused)setPaused(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearKeys();clearWokHold();autosave();if(S.playing&&!S.paused)setPaused(true);}});
addEventListener('pagehide',()=>autosave());
addEventListener('keyup',ev=>{const k=ev.key.toLowerCase();keys[k]=false;
  if(k===' '&&!wokHeld)S.stirring=false;});
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);});

// ---- deterministic shot poses ----
function setupShot(n){
  window.WS_HUD.hideTutorial();
  S.playing=false;S.day=n>=4?3:2;S.target=targetForDay(S.day);
  S.coins=[0,132,148,176,205,228,176,176][n];S.earnedToday=[0,64,72,96,110,118,96,96][n];
  S.score=[0,1240,1380,1960,2310,2540,1960,1960][n];S.combo=[0,2,3,4,4,3,4,4][n];S.spice=2;
  S.dayTimeLeft=[150,96,84,61,47,38,61,61][n];
  const R=id=>window.WS_DATA.recipeById(id),C=i=>window.WS_DATA.CUSTOMERS[i];
  spawnOrder({recipe:R('nasgor'),customer:C(2)});
  spawnOrder({recipe:R('miegor'),customer:C(4)});
  if(n!==2)spawnOrder({recipe:R('sate'),customer:C(0),big:n===3});
  S.orders[0].patience*=0.72;S.orders[1].patience*=0.45;
  if(S.orders[2])S.orders[2].patience*=0.88;
  S.activeUid=S.orders[0].uid;
  const fillWok=(items,cook,heat)=>{
    items.forEach(id=>{S.wokItems.push(id);ing3d.addChunks(kitchen.chunks,id);});
    kitchen.wokFood.visible=true;S.cook=cook;S.heat=heat;};
  const poses={
    1:{pos:[-0.55,2.75,5.55],look:[1.35,1.25,0.35]},   // dapur, koki besar memasak
    2:{pos:[11.6,3.6,11.6],look:[7.4,2.7,3.2]},          // fasad kita: pintu balkon lt2, tangga di dalam
    3:{pos:[-17,23,-39],look:[9,0,2]},             // aerial kampung: lapangan, kebun, jarak rumah
    4:{pos:[10.55,4.6,17.5],look:[10.5,1.1,-2.0]},      // jalan kampung + rumah NPC
    5:{pos:[7.5,13,-8],look:[-0.5,0,-19.5]},        // lapangan kampung
    6:{pos:[8.0,3.5,8.9],look:[13.9,1.55,2.3]},         // dialog + belanja Bu Lastri
    7:{pos:[10.5,25,35],look:[10.5,0,-11]},              // aerial lebar 14 rumah warga
  };
  if(n===3||n===5||n===7)camMode='tpp';
  if(n===1){fillWok(['nasi','telur','ayam','cabai','kecap'],64,2);S.stirring=true;
    S.objective='🍳 Layani pesanan · stok aman';S.prompt='Tekan <b>E</b> untuk keluar beli bahan';}
  if(n===2){fillWok(['nasi','telur'],30,1);
    S.mode='outside';S.moving=true;S.carrying=false;
    chefPos.x=9.15;chefPos.z=4.35;chefPos.rotY=-Math.PI/2+0.5;
    hood.doorTarget=-1.95;hood.doorAngle=-1.95;
    S.objective='🏠 Rumah kita: tangga di dalam, pintu balkon lantai 2 — fasad bersih';
    S.prompt='Jalan <b>WASD</b> ke warung seberang';}
  if(n===3){fillWok(['mie','telur'],24,1);
    S.mode='outside';S.moving=true;S.nearShop=false;
    chefPos.x=10.85;chefPos.z=12.8;chefPos.rotY=0;
    S.stock={nasi:1,mie:2,telur:0,ayam:1,cabai:2,bawang:3,sayur:1,kecap:2};
    S.objective='🗺 Kampung: 14 rumah warga, lapangan, kebun, gang, jarak antar-rumah';
    S.prompt='Tekan <b>E</b> dekat warga untuk ngobrol';}
  if(n===4){fillWok(['nasi','telur','ayam'],40,1);
    S.mode='outside';S.moving=true;S.carrying=true;
    chefPos.x=10.55;chefPos.z=2.6;chefPos.rotY=Math.PI/2;
    hood.bag.visible=true;
    S.objective='🌇 Blok kota senja: jalan berkelok, kavling rapi, rumah NPC + warung';
    S.prompt='Jalan <b>WASD</b> pulang';}
  if(n===5){fillWok(['mie','telur'],24,1);
    S.mode='outside';S.moving=true;S.nearShop=false;
    chefPos.x=6.4;chefPos.z=-13.8;chefPos.rotY=-Math.PI/2;
    S.objective='⚽ Lapangan kampung: anak-anak bermain, bangku penonton, pohon peneduh';
    S.prompt='Jalan <b>WASD</b> keliling kampung';}
  if(n===6){fillWok(['mie','telur'],24,1);
    S.mode='outside';S.moving=false;S.nearShop=true;S.carrying=true;
    chefPos.x=12.45;chefPos.z=2.6;chefPos.rotY=-Math.PI/2;
    hood.owner.trigger('serve');hood.bag.visible=true;
    hood.bag.position.set(13.15,1.05,2.6);
    S.stock={nasi:4,mie:5,telur:3,ayam:4,cabai:5,bawang:6,sayur:4,kecap:5};
    S.objective='🛍 Bahan terbeli dari Bu Lastri — stok terisi lagi';
    S.prompt='Pulang lewat gerbang, tekan <b>E</b> masuk rumah';
    const lastri=window.WS_NPCS.byId('lastri');
    window.WS_HUD.showDialog(lastri,'Nah gitu dong, kantongnya penuh. Hati-hati nyeberangnya ya, Nak. Masak yang enak!',lastri.choices,()=>{});}
  if(n===7){fillWok(['mie','telur'],24,1);
    S.mode='outside';S.moving=true;S.nearShop=false;
    chefPos.x=10.55;chefPos.z=14.5;chefPos.rotY=0;
    S.objective='🗺 Kampung hidup: rumah beda warna, kebun, gang, lapangan, pekarangan';
    S.prompt='Tekan <b>E</b> dekat warga untuk ngobrol';}
  const p=poses[n]||poses[1];
  camera.position.set(...p.pos);camera.lookAt(...p.look);
}

// ---- main loop ----
const clock=new THREE.Clock();
let elapsed=SHOT?7.3:0,hudTimer=0,saveTimer=5,stirSoundTimer=0,frameCount=0;
const foodColRaw=new THREE.Color(0xffffff),foodColDone=new THREE.Color(0xb98a5e),foodColBurnt=new THREE.Color(0x2c2018);
function tick(){
  if(FAST&&!SHOT)setTimeout(tick,33);else requestAnimationFrame(tick); // headless QA: rAF may stall without compositor frames
  const rawDt=clock.getDelta();const dt=S.paused?0:Math.min(rawDt,0.05);const moveDt=S.paused?0:Math.min(rawDt,0.1);
  elapsed+=dt;const t=elapsed;
  if(S.playing&&!S.paused){
    S.dayTimeLeft-=dt;
    if(S.dayTimeLeft<=0){S.dayTimeLeft=0;endDay();}
    S.spawnTimer-=dt;
    if(S.spawnTimer<=0){if(S.orders.length<3)spawnOrder();S.spawnTimer=9+rng()*6;}
    for(let i=S.orders.length-1;i>=0;i--){
      const o=S.orders[i];o.patience-=dt;
      if(o.patience<=0){
        S.orders.splice(i,1);S.lostCount++;S.lostToday++;S.combo=0;S.score=Math.max(0,S.score-30);autosave();
        window.WS_AUDIO.leave();
        window.WS_HUD.toast(`😤 ${o.customer.name} pergi — kesabaran habis! (-30)`,'bad');
        if(S.activeUid===o.uid)S.activeUid=S.orders.length?S.orders[0].uid:null;
        if(!S.orders.length)S.spawnTimer=Math.min(S.spawnTimer,2.5);
      }}
    // cooking
    if(S.wokItems.length&&!S.burnt&&activeOrder()){
      const active=activeOrder();
      const complete=active&&active.recipe.items.every(id=>S.wokItems.includes(id));
      let rate=HEAT_RATE[S.heat]*(S.stirring?1.55:0.72)*(1+S.upgrades.kompor*0.18);
      if(!complete)rate*=0.55;
      S.cook+=rate*dt;
      if(S.cook>=125){S.cook=125;S.burnt=true;S.combo=0;window.WS_AUDIO.burnt();
        window.WS_HUD.toast('🔥 GOSONG! Buang dengan X dan masak ulang','bad');}
    }
    if(S.servedTimer>0){S.servedTimer-=dt;if(S.servedTimer<=0){kitchen.served.visible=false;kitchen.sparkLevel=0;}}
    // sizzle audio follows heat + stirring + food in wok
    const sizzle=S.mode!=='kitchen'?0:S.wokItems.length?(0.25+HEAT_01[S.heat]*0.55+(S.stirring?0.25:0)):0.06;
    window.WS_AUDIO.setSizzle(S.mode!=='kitchen'?0:(S.burnt?0.15:sizzle));
    if(S.stirring&&S.wokItems.length){stirSoundTimer-=dt;
      if(stirSoundTimer<=0){window.WS_AUDIO.stir();stirSoundTimer=0.34;}}
  }
  // visuals
  const steamLevel=S.wokItems.length?Math.min(1,0.35+HEAT_01[S.heat]*0.4+S.cook/130*0.35+(S.stirring?0.2:0)):(SHOT?0.5:0.12);
  S.smokeLevel=((S.smokeLevel||0)+(((S.burnt?1:(S.cook>108?0.35:0))-(S.smokeLevel||0))*Math.min(1,dt*2.5)));
  kitchen.update(t,S.wokItems.length||SHOT?HEAT_01[S.heat]:0.35,steamLevel,S.stirring,S.smokeLevel);
  if(kitchen.sauceDisc)kitchen.sauceDisc.visible=S.wokItems.includes('kecap');
  ing3d.updateFlyers(dt);
  // ---- v5 movement: path queue + free WASD outside ----
  S.moving=false;
  if(pathQueue.length&&!S.paused){
    const target=pathQueue[0],dx=target.x-chefPos.x,dz=target.z-chefPos.z;
    const dist=Math.hypot(dx,dz);
    if(dist<0.09){pathQueue.shift();
      if(!pathQueue.length&&pathQueue.done){const d=pathQueue.done;pathQueue.done=null;d();}}
    else{
      const sp=3.0*moveDt;
      chefPos.x+=dx/dist*Math.min(sp,dist);chefPos.z+=dz/dist*Math.min(sp,dist);
      const wantRot=Math.atan2(-dx,-dz);
      let dr=wantRot-chefPos.rotY;
      while(dr>Math.PI)dr-=Math.PI*2;while(dr<-Math.PI)dr+=Math.PI*2;
      chefPos.rotY+=dr*Math.min(1,dt*7);
      S.moving=true;
    }
  }else if(S.mode==='outside'&&!SHOT&&S.playing&&!S.paused&&!S.dialogOpen){
    let mx=0,mz=0;
    if(keys['a']||keys['arrowleft'])mx-=1;
    if(keys['d']||keys['arrowright'])mx+=1;
    if(keys['w']||keys['arrowup'])mz-=1;
    if(keys['s']||keys['arrowdown'])mz+=1;
    if(mx||mz){
      const len=Math.hypot(mx,mz),sp=2.5*moveDt;
      const R=0.28;
      const blocked=(x,z)=>{
        if(x>-7.1-R&&x<7.14+R&&z>-3.4-R&&z<6.78+R)return true; // rumah kita asli
        if(x>13.0-R&&x<19.4+R&&z>-0.6-R&&z<5.8+R)return true; // warung + etalase
        if(Math.abs(x-8.72)<0.18+R&&z>-3.2&&z<6.7&&!(z>2.0&&z<3.2))return true; // pagar, celah gerbang
        if(hood.npcSpots.some(sp=>Math.hypot(x-sp.x,z-sp.z)<0.45))return true;
        return hood.LAYOUT.some(k=>{
          if(!(k.type==='resident'||k.type.startsWith('npc-')))return false;
          const bx=k.x-k.face*(0.7+(k.setback||0));
          return Math.abs(x-bx)<3.05+R&&Math.abs(z-k.z)<3.35+R;});
      };
      const nx=Math.max(-13.5,Math.min(33,chefPos.x+mx/len*sp));
      if(!blocked(nx,chefPos.z))chefPos.x=nx;
      const nz=Math.max(-33.5,Math.min(34,chefPos.z+mz/len*sp));
      if(!blocked(chefPos.x,nz))chefPos.z=nz;
      const wantRot=Math.atan2(-mx,-mz);
      let dr=wantRot-chefPos.rotY;
      while(dr>Math.PI)dr-=Math.PI*2;while(dr<-Math.PI)dr+=Math.PI*2;
      chefPos.rotY+=dr*Math.min(1,dt*9);
      S.moving=true;
    }
  }
  if(S.moving){stepTimer-=dt;if(stepTimer<=0){window.WS_AUDIO.step();stepTimer=0.34;}}
  chef.root.position.set(chefPos.x,0,chefPos.z);
  chef.root.rotation.y=chefPos.rotY;
  chef.update(t,dt,S);
  hood.owner.update(t,dt,{mode:'owner',stirring:false,wokItems:[]});
  hood.update(t,dt);
  // carried bag follows chef's right side
  if(hood.bag.visible&&S.mode!=='kitchen'){
    const bx=chefPos.x+Math.cos(chefPos.rotY)*0.52,bz=chefPos.z-Math.sin(chefPos.rotY)*0.52;
    hood.bag.position.set(bx,0.62+Math.sin(t*7.2)*0.03,bz);
    hood.bag.rotation.y=chefPos.rotY;
  }
  // proximity / objective / prompt / marker
  if(S.dialogOpen&&S.dialogSpot&&(S.mode!=='outside'||Math.hypot(chefPos.x-S.dialogSpot.x,chefPos.z-S.dialogSpot.z)>3.4))closeDialog();
  const nearShopNow=S.mode==='outside'&&chefPos.x>11.7&&chefPos.x<13.2&&chefPos.z>0&&chefPos.z<5.2;
  if(nearShopNow!==S.nearShop){S.nearShop=nearShopNow;window.WS_HUD.update(S);}
  const lowStock=Object.keys(S.stock).filter(k=>S.stock[k]<=2);
  if(SHOT){/* poses set objective/prompt */}
  else if(S.mode==='kitchen'){
    S.prompt=S.playing?'Tekan <b>E</b> untuk keluar beli bahan':'';
    S.objective=lowStock.length?`🧺 Stok menipis: ${lowStock.map(k=>window.WS_DATA.ingredientById(k).name).join(', ')} — beli di warung seberang (E)`
      :'🍳 Layani pesanan · stok aman';
    hood.setMarker(7.0,2.6,lowStock.length>0&&S.playing);
  }else if(S.dialogOpen){
    S.prompt='Tekan <b>E</b>/<b>Esc</b> tutup obrolan';
    S.objective='💬 Lagi ngobrol sama warga';
    hood.setMarker(12.55,2.6,false);
  }else if(S.mode==='outside'&&S.nearShop){
    const npcNear=nearestNpc();
    S.prompt=npcNear?`Tekan <b>E</b> ngobrol ${npcNear.data.name} · <b>F</b> beli Paket +3 (🪙${packPrice()})`
      :`Tekan <b>F</b> beli Paket +3 (🪙${packPrice()}) · atau klik daftar`;
    S.objective='🏪 Di Warung Sembako Bu Lastri — beli bahan, lalu pulang lewat gerbang';
    hood.setMarker(12.55,2.6,false);
  }else if(S.mode!=='kitchen'){
    const npcNear=nearestNpc();
    const nearGate=Math.hypot(chefPos.x-8.72,chefPos.z-2.6)<1.7;
    S.prompt=npcNear?`Tekan <b>E</b> ngobrol sama ${npcNear.data.name}`
      :(nearGate?'Tekan <b>E</b> masuk rumah':'Jalan <b>WASD</b> keliling kampung · gerbang rumah di seberang warung');
    S.objective=S.carrying?'🛍 Bahan terbeli — pulang ke gerbang rumah dua lantai'
      :'🏪 Ke Warung Sembako Bu Lastri atau keliling kampung';
    if(S.carrying)hood.setMarker(8.72,2.6,true);else hood.setMarker(12.55,2.6,true);
  }
  // chunks jump while stirring, settle otherwise; darken with cook
  const cookF=Math.min(1,S.cook/125);
  kitchen.chunks.children.forEach(g=>g.children.forEach(m=>{
    m.position.y=m.userData.baseY+(S.stirring?Math.abs(Math.sin(t*11+m.userData.phase))*0.085:0);
    m.rotation.y+=S.stirring?dt*2.2:0;
    if(m.userData.baseColor&&!m.userData.sharedMat){
      if(!m.userData.ownMat){m.material=m.material.clone();m.userData.ownMat=true;}
      if(m.userData.baseRough===undefined)m.userData.baseRough=m.material.roughness;
      m.material.roughness=Math.max(0.14,m.userData.baseRough-cookF*0.3);
      const target=cookF<0.68?foodColDone:foodColBurnt;
      const f=cookF<0.68?cookF/0.68*0.55:0.55+(cookF-0.68)/0.32*0.45;
      m.material.color.copy(m.userData.baseColor).lerp(target,Math.min(0.92,f));}}));
  if(kitchen.wokFood.visible){
    const f=S.cook/125;
    kitchen.wokFood.material.color.copy(foodColRaw).lerp(f<0.7?foodColDone:foodColBurnt,f<0.7?f/0.7:(f-0.7)/0.3);
  }
  Object.keys(bowlBounce).forEach(id=>{
    bowlBounce[id]-=dt*3.2;
    const g=ing3d.groups[id];
    g.position.y=bowlBounce[id]>0?Math.abs(Math.sin(bowlBounce[id]*Math.PI))*0.09:0;
    if(bowlBounce[id]<=0)delete bowlBounce[id];});
  if(S.shake>0){S.shake-=dt;kitchen.wok.position.x=1.72+Math.sin(t*70)*0.02*S.shake*3;}
  else kitchen.wok.position.x=1.72;
  // gentle camera parallax in play (fixed in shot mode)
  if(!SHOT&&S.mode!=='kitchen'){
    // TPP follow outside: southwest of chef, warung + house both readable
    const tx=chefPos.x-5.4,ty=3.9,tz=chefPos.z+5.6;
    camera.position.x+=(tx-camera.position.x)*Math.min(1,dt*3.2);
    camera.position.y+=(ty-camera.position.y)*Math.min(1,dt*3.2);
    camera.position.z+=(tz-camera.position.z)*Math.min(1,dt*3.2);
    camera.lookAt(chefPos.x+0.8,1.25,chefPos.z-0.4);
  }else if(!SHOT&&S.playing){
    const c=camMode==='tpp'?CAM_TPP:CAM_FP;
    camera.position.x+=(c.pos.x+mouseX*0.55-camera.position.x)*0.04;
    camera.position.y+=(c.pos.y-mouseY*0.35-camera.position.y)*0.04;
    camera.lookAt(c.look);
  }
  if(S.camShake>0){S.camShake-=dt;const amp=S.camShake*0.035;
    camera.position.x+=Math.sin(t*47)*amp;camera.position.y+=Math.cos(t*53)*amp*0.7;}
  hudTimer-=dt;saveTimer-=dt;
  if(saveTimer<=0){saveTimer=5;if(S.playing)autosave();}
  if(hudTimer<=0){hudTimer=0.12;S.packPrice=packPrice();window.WS_HUD.update(S);}
  const frame=frameCount++;
  if(frame%45===0)renderer.shadowMap.needsUpdate=true;
  if(!FAST||(SHOT&&frame%12===0))renderer.render(scene,camera); // FAST playtest: logic/HUD without swiftshader render block
}
if(SHOT)setupShot(SHOT);
window.WS_HUD.update(S);
window.__warungReady=true;
tick();

window.__warung={state:S,addIngredient,serve,trash,setHeat,armSpice,spawnOrder,
  goOut,goToShop,returnHome,buyIngredient,buyPack,interact,talkTo,nearestNpc,chefPos,hood,
  start:()=>{window.WS_HUD.hideTutorial();startDay(1,false);},closeDialog,
  setStir:v=>{S.stirring=!!v;},setCam,autosave,loadSave,getCam:()=>camMode,chef,scene,camera,renderer,version:'7.0.0'};
})();
