// Warung Senja — main: renderer (graphics standard), game loop, input, shot poses
(function(){
'use strict';
const params=new URLSearchParams(location.search);
const SHOT=parseInt(params.get('shot')||'0',10)||0;
let seed=SHOT?4242:Date.now()%100000;
function rng(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}

// ---- renderer: Lantern v5 standard ----
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false; // static sun: refresh periodically in tick
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.06;
if(THREE.SRGBColorSpace)renderer.outputColorSpace=THREE.SRGBColorSpace;
document.getElementById('app').appendChild(renderer.domElement);

const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xc98a5e,26,95); // fog = horizon colour, interior untouched
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,0.1,260);
const CAM_FP={pos:new THREE.Vector3(-0.25,2.6,4.85),look:new THREE.Vector3(0.78,1.15,-0.45)};
const CAM_TPP={pos:new THREE.Vector3(-2.35,2.3,5.7),look:new THREE.Vector3(1.55,0.92,0.65)};
let camMode='fp';
const CAM_HOME=CAM_FP;
camera.position.copy(CAM_HOME.pos);camera.lookAt(CAM_HOME.look);

// low warm sun through the window -> long shadows
const sun=new THREE.DirectionalLight(0xff9440,3.9);
sun.position.set(-17,7.5,-20);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-11;sun.shadow.camera.right=11;
sun.shadow.camera.top=11;sun.shadow.camera.bottom=-11;
sun.shadow.camera.near=2;sun.shadow.camera.far=60;
sun.shadow.bias=-0.00035;sun.shadow.normalBias=0.03;
scene.add(sun);sun.target.position.set(2.5,0,3.5);scene.add(sun.target);
const hemi=new THREE.HemisphereLight(0xffc9a3,0x3d2c1e,0.72);scene.add(hemi);
const fill=new THREE.DirectionalLight(0xbfd4e6,0.22);
const rim=new THREE.DirectionalLight(0xffd9ae,0.85);rim.position.set(-6,4.5,-8);scene.add(rim);fill.position.set(4,6,9);scene.add(fill);

const kitchen=window.WS_KITCHEN.build(scene);
const ing3d=window.WS_ING.build(scene);
const chef=window.WS_CHEF.build(scene);
kitchen.spatula.visible=false; // chef holds her own spatula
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
  upgrades:{kompor:0,sabar:0,tip:0},servedCount:0,lostCount:0,camShake:0,
};
const HEAT_RATE=[2.1,4.3,7.6];
const HEAT_01=[0.35,0.65,1.0];
function targetForDay(d){return 70+(d-1)*30;}
function activeOrder(){return S.orders.find(o=>o.uid===S.activeUid)||null;}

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
  while(kitchen.chunks.children.length)kitchen.chunks.remove(kitchen.chunks.children[0]);
  kitchen.wokFood.visible=false;
}
const bowlBounce={};
function addIngredient(id){
  window.WS_AUDIO.unlock();
  if(!S.playing&&!SHOT)return false;
  const active=activeOrder();
  if(!active){window.WS_HUD.toast('Belum ada pesanan — tunggu pelanggan dulu','warn');return false;}
  if(S.burnt){window.WS_HUD.toast('Wajan gosong! Buang dulu (X)','bad');window.WS_AUDIO.error();return false;}
  const ing=window.WS_DATA.ingredientById(id);
  if(S.wokItems.includes(id)){window.WS_HUD.toast(ing.name+' sudah di wajan','warn');return false;}
  if(!active.recipe.items.includes(id)){
    S.score=Math.max(0,S.score-15);S.combo=0;S.shake=0.35;
    window.WS_AUDIO.error();
    window.WS_HUD.toast(`✗ ${ing.name} tidak ada di resep ${active.recipe.name}! (-15)`,'bad');
    return false;}
  S.wokItems.push(id);
  chef.trigger('reach',ing3d.POS[id]?{x:ing3d.POS[id][0],z:ing3d.POS[id][1]}:{});
  ing3d.flyToWok(id);ing3d.addChunks(kitchen.chunks,id);
  kitchen.wokFood.visible=true;
  bowlBounce[id]=1;
  window.WS_AUDIO.chop();setTimeout(()=>window.WS_AUDIO.splash(),380);
  const left=active.recipe.items.length-S.wokItems.length;
  window.WS_HUD.toast(left>0?`✓ ${ing.name} masuk — kurang ${left} bahan lagi`:'✓ Bahan lengkap! Aduk sampai zona hijau','good');
  return true;
}
function setHeat(h){
  S.heat=Math.max(0,Math.min(2,h));window.WS_AUDIO.click();chef.trigger('knob');
  window.WS_HUD.toast('Api: '+['Rendah','Sedang','Tinggi'][S.heat]);
}
function armSpice(){
  if(S.spiceArmed){window.WS_HUD.toast('Bumbu spesial sudah aktif untuk sajian ini','warn');return;}
  if(S.spice<=0){window.WS_HUD.toast('Bumbu spesial habis hari ini','warn');window.WS_AUDIO.error();return;}
  if(!S.wokItems.length){window.WS_HUD.toast('Masukkan bahan dulu, baru bumbu spesial','warn');return;}
  S.spice--;S.spiceArmed=true;window.WS_AUDIO.bell();
  window.WS_HUD.toast('🌶 Bumbu spesial aktif — bonus koin kalau matang sempurna!','good');
}
function serve(){
  window.WS_AUDIO.unlock();
  const active=activeOrder();
  if(!active){window.WS_HUD.toast('Tidak ada pesanan untuk disajikan','warn');return false;}
  if(S.burnt){window.WS_HUD.toast('Gosong tidak bisa disajikan — buang (X)','bad');window.WS_AUDIO.error();return false;}
  const missing=active.recipe.items.filter(id=>!S.wokItems.includes(id));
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
  if(qMul>=1){S.combo++;S.bestCombo=Math.max(S.bestCombo,S.combo);}else S.combo=0;
  const scoreGain=coins*10+S.combo*25;
  S.coins+=coins;S.earnedToday+=coins;S.score+=scoreGain;S.servedCount++;
  S.orders=S.orders.filter(o=>o.uid!==active.uid);
  S.activeUid=S.orders.length?S.orders[0].uid:null;
  kitchen.served.visible=true;kitchen.sparkLevel=1;S.servedTimer=2.6;chef.trigger('serve');
  if(quality==='SEMPURNA')S.camShake=0.5;
  if(quality==='SEMPURNA'){window.WS_AUDIO.perfect();}else window.WS_AUDIO.coin();
  window.WS_HUD.toast(`${quality==='SEMPURNA'?'⭐':'🍽'} ${active.recipe.name} untuk ${active.customer.name}: +🪙${coins}${spiceBonus?' (bumbu +8)':''} · Combo ×${S.combo}`,'good');
  clearWok();
  if(S.playing&&S.orders.length<2)S.spawnTimer=Math.min(S.spawnTimer,2.5);
  return true;
}
function trash(){
  if(!S.wokItems.length&&!S.burnt){window.WS_HUD.toast('Wajan sudah kosong','warn');return;}
  const wasBurnt=S.burnt;clearWok();S.combo=0;
  window.WS_AUDIO.splash();
  window.WS_HUD.toast(wasBurnt?'Wajan dibersihkan — masak ulang!':'Masakan dibuang','warn');
}
function startDay(day,keepCoins){
  S.day=day;S.dayTimeLeft=150;S.target=targetForDay(day);
  S.earnedToday=0;S.orders=[];S.activeUid=null;S.spice=3;S.combo=0;
  S.spawnTimer=7;clearWok();kitchen.served.visible=false;kitchen.sparkLevel=0;
  if(!keepCoins){S.coins=0;S.score=0;S.upgrades={kompor:0,sabar:0,tip:0};S.servedCount=0;S.lostCount=0;S.bestCombo=0;}
  spawnOrder();spawnOrder();
  S.playing=true;
  const unlocked=window.WS_DATA.RECIPES.filter(r=>r.unlockDay===day&&day>1);
  window.WS_HUD.toast(unlocked.length?`🌅 Hari ${day} — resep baru: ${unlocked.map(r=>r.name).join(', ')}! Target 🪙${S.target}`
    :`🌅 Hari ${day} dimulai — target 🪙${S.target}`,'good');
}
function endDay(){
  S.playing=false;window.WS_AUDIO.setSizzle(0);window.WS_AUDIO.dayEnd();
  const success=S.earnedToday>=S.target;
  const nextUnlock=window.WS_DATA.RECIPES.filter(r=>r.unlockDay===S.day+1);
  if(success){
    const upBtn=(act,icon,name,desc,cost,lvl)=>
      `<button class="upgrade" data-act="${act}" ${S.coins<cost?'disabled':''}>
        <span class="up-icon">${icon}</span><b>${name}</b> <span class="dim">Lv.${lvl}</span><br>
        <span class="dim">${desc}</span><br>🪙 ${cost}</button>`;
    window.WS_HUD.showDayEnd(`
      <h1>🌇 Hari ${S.day} Selesai!</h1>
      <p class="sub">Terkumpul <b>🪙${S.earnedToday}</b> dari target ${S.target} · ${S.servedCount} sajian · combo terbaik ×${S.bestCombo}</p>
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

// ---- HUD wiring ----
window.WS_HUD.init({
  onIngredient:addIngredient,
  onHeat:setHeat,
  onServe:serve,
  onTrash:trash,
  onSelectOrder:uid=>{S.activeUid=uid;window.WS_AUDIO.click();
    const o=activeOrder();if(o)window.WS_HUD.toast(`Fokus: ${o.recipe.name} untuk ${o.customer.name}`);},
  onStart:()=>{window.WS_AUDIO.unlock();window.WS_HUD.hideTutorial();startDay(1,false);},
});

// ---- input: raycast bowls / spice / wok ----
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
let wokHeld=false;
function pick(ev){
  pointer.x=(ev.clientX/innerWidth)*2-1;pointer.y=-(ev.clientY/innerHeight)*2+1;
  raycaster.setFromCamera(pointer,camera);
  const targets=[...ing3d.hitMeshes,kitchen.wok,kitchen.wokFood];
  const hits=raycaster.intersectObjects(targets,false);
  return hits.length?hits[0].object:null;
}
renderer.domElement.addEventListener('pointerdown',ev=>{
  window.WS_AUDIO.unlock();
  const hit=pick(ev);if(!hit)return;
  if(hit.userData.ingredient)addIngredient(hit.userData.ingredient);
  else if(hit.userData.spice)armSpice();
  else if(hit.userData.isWok){wokHeld=true;S.stirring=true;}
});
addEventListener('pointerup',()=>{if(wokHeld){wokHeld=false;if(!keys[' '])S.stirring=false;}});
let mouseX=0,mouseY=0;
addEventListener('pointermove',ev=>{mouseX=ev.clientX/innerWidth-0.5;mouseY=ev.clientY/innerHeight-0.5;});
const keys={};
addEventListener('keydown',ev=>{
  const k=ev.key.toLowerCase();keys[k]=true;
  if(ev.repeat)return;
  window.WS_AUDIO.unlock();
  const ing=window.WS_DATA.INGREDIENTS.find(i=>i.key===k);
  if(ing)addIngredient(ing.id);
  else if(k==='q')setHeat(S.heat-1);
  else if(k==='w')setHeat(S.heat+1);
  else if(k===' '){S.stirring=true;ev.preventDefault();}
  else if(k==='enter')serve();
  else if(k==='x')trash();
  else if(k==='b')armSpice();
  else if(k==='c')setCam(camMode==='tpp'?'fp':'tpp');
});
addEventListener('keyup',ev=>{const k=ev.key.toLowerCase();keys[k]=false;
  if(k===' '&&!wokHeld)S.stirring=false;});
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);});

// ---- deterministic shot poses ----
function setupShot(n){
  window.WS_HUD.hideTutorial();
  S.playing=false;S.day=n>=4?3:2;S.target=targetForDay(S.day);
  S.coins=[0,132,148,176,205,228][n];S.earnedToday=[0,64,72,96,110,118][n];
  S.score=[0,1240,1380,1960,2310,2540][n];S.combo=[0,2,3,4,4,3][n];S.spice=2;
  S.dayTimeLeft=[150,96,84,61,47,38][n];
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
    1:{pos:[-0.25,2.6,4.85],look:[0.78,1.15,-0.45]},
    2:{pos:[0.55,2.45,3.3],look:[1.62,1.42,0.0]},
    3:{pos:[-2.35,2.3,5.7],look:[1.55,0.92,0.65]},
    4:{pos:[3.9,2.4,3.9],look:[2.15,1.3,0.25]},
    5:{pos:[-0.15,2.15,3.9],look:[-2.85,2.55,-3.4]},
  };
  if(n===3)camMode='tpp';
  if(n===1)fillWok(['nasi','telur','ayam'],46,1);
  if(n===2){fillWok(['nasi','telur','ayam','cabai','kecap'],88,2);S.stirring=true;}
  if(n===3){fillWok(['nasi','telur','ayam','cabai','kecap'],64,2);S.stirring=true;}
  if(n===4){fillWok(['mie','telur'],24,1);kitchen.served.visible=true;kitchen.sparkLevel=1;
    setTimeout(()=>window.WS_HUD.toast('⭐ SEMPURNA! Nasi Goreng: +🪙31 · Combo ×4','good'),1100);}
  if(n===5){fillWok(['nasi','telur','ayam','cabai','kecap'],74,2);
    sun.intensity=3.9;hemi.intensity=0.72;}
  const p=poses[n]||poses[1];
  camera.position.set(...p.pos);camera.lookAt(...p.look);
}

// ---- main loop ----
const clock=new THREE.Clock();
let elapsed=SHOT?7.3:0,hudTimer=0,stirSoundTimer=0,frameCount=0;
const foodColRaw=new THREE.Color(0xffffff),foodColDone=new THREE.Color(0xb98a5e),foodColBurnt=new THREE.Color(0x2c2018);
function tick(){
  requestAnimationFrame(tick);
  const dt=Math.min(clock.getDelta(),0.05);
  elapsed+=dt;const t=elapsed;
  if(S.playing){
    S.dayTimeLeft-=dt;
    if(S.dayTimeLeft<=0){S.dayTimeLeft=0;endDay();}
    S.spawnTimer-=dt;
    if(S.spawnTimer<=0){if(S.orders.length<3)spawnOrder();S.spawnTimer=9+rng()*6;}
    for(let i=S.orders.length-1;i>=0;i--){
      const o=S.orders[i];o.patience-=dt;
      if(o.patience<=0){
        S.orders.splice(i,1);S.lostCount++;S.combo=0;S.score=Math.max(0,S.score-30);
        window.WS_AUDIO.leave();
        window.WS_HUD.toast(`😤 ${o.customer.name} pergi — kesabaran habis! (-30)`,'bad');
        if(S.activeUid===o.uid)S.activeUid=S.orders.length?S.orders[0].uid:null;
      }}
    // cooking
    if(S.wokItems.length&&!S.burnt){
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
    const sizzle=S.wokItems.length?(0.25+HEAT_01[S.heat]*0.55+(S.stirring?0.25:0)):0.06;
    window.WS_AUDIO.setSizzle(S.burnt?0.15:sizzle);
    if(S.stirring&&S.wokItems.length){stirSoundTimer-=dt;
      if(stirSoundTimer<=0){window.WS_AUDIO.stir();stirSoundTimer=0.34;}}
  }
  // visuals
  const steamLevel=S.wokItems.length?Math.min(1,0.35+HEAT_01[S.heat]*0.4+S.cook/130*0.35+(S.stirring?0.2:0)):(SHOT?0.5:0.12);
  S.smokeLevel=((S.smokeLevel||0)+(((S.burnt?1:(S.cook>108?0.35:0))-(S.smokeLevel||0))*Math.min(1,dt*2.5)));
  kitchen.update(t,S.wokItems.length||SHOT?HEAT_01[S.heat]:0.35,steamLevel,S.stirring,S.smokeLevel);
  if(kitchen.sauceDisc)kitchen.sauceDisc.visible=S.wokItems.includes('kecap');
  ing3d.updateFlyers(dt);
  chef.update(t,dt,S);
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
  if(!SHOT&&S.playing){
    const c=camMode==='tpp'?CAM_TPP:CAM_FP;
    camera.position.x+=(c.pos.x+mouseX*0.55-camera.position.x)*0.04;
    camera.position.y+=(c.pos.y-mouseY*0.35-camera.position.y)*0.04;
    camera.lookAt(c.look);
  }
  if(S.camShake>0){S.camShake-=dt;const amp=S.camShake*0.035;
    camera.position.x+=Math.sin(t*47)*amp;camera.position.y+=Math.cos(t*53)*amp*0.7;}
  hudTimer-=dt;
  if(hudTimer<=0){hudTimer=0.12;window.WS_HUD.update(S);}
  if(frameCount++%45===0)renderer.shadowMap.needsUpdate=true;
  renderer.render(scene,camera);
  if(!window.__warungReady)window.__warungReady=true;
}
if(SHOT)setupShot(SHOT);
window.WS_HUD.update(S);
tick();

window.__warung={state:S,addIngredient,serve,trash,setHeat,armSpice,spawnOrder,
  start:()=>{window.WS_HUD.hideTutorial();startDay(1,false);},
  setStir:v=>{S.stirring=!!v;},setCam,getCam:()=>camMode,chef,scene,camera,renderer,version:'3.0.0'};
})();
