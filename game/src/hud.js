// Warung Senja — DOM HUD (dark translucent panels, readable over 3D)
(function(){
'use strict';
let els={},cb={},orderSig='',toastTimer=null,rootEl=null,overlayState=null;
function el(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!==undefined)e.innerHTML=html;return e;}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

function overlayFocusables(overlay){
  return [...overlay.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])')]
    .filter(e=>e.getClientRects().length>0);
}
function activateOverlay(overlay){
  if(!overlay||!rootEl)return;
  if(overlayState&&overlayState.overlay!==overlay)deactivateOverlay(overlayState.overlay,false);
  if(!overlayState){
    const inerted=[...rootEl.children].filter(e=>e!==overlay);
    inerted.forEach(e=>{try{e.inert=true;}catch(err){}});
    overlayState={overlay,previousFocus:document.activeElement,inerted};
  }
  if(!overlay.dataset.focusTrap){
    overlay.dataset.focusTrap='1';
    overlay.addEventListener('keydown',e=>{
      if(e.key!=='Tab')return;
      const items=overlayFocusables(overlay);if(!items.length)return;
      const first=items[0],last=items[items.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    });
  }
  const first=overlayFocusables(overlay)[0];
  if(first)first.focus({preventScroll:true});
}
function deactivateOverlay(overlay,restore=true){
  if(!overlayState||overlayState.overlay!==overlay)return;
  const prev=overlayState.previousFocus;
  overlayState.inerted.forEach(e=>{try{e.inert=false;}catch(err){}});
  overlayState=null;
  if(restore&&prev&&prev!==document.body&&prev.isConnected&&prev.focus)prev.focus({preventScroll:true});
}
function init(callbacks){
  cb=callbacks;
  const root=document.getElementById('hud');rootEl=root;
  root.innerHTML='';root.className='hud-kitchen';
  // top bar
  const top=el('div','panel topbar');
  top.innerHTML=`<div class="brand">🍳 Warung Senja</div>
    <div class="stat">Hari <b id="h-day">1</b></div>
    <div class="stat">⏱ <b id="h-time">2:30</b></div>
    <div class="stat">🪙 <b id="h-coins">0</b><span class="dim"> / <span id="h-target">60</span></span></div>
    <div class="stat stat-score">⭐ <b id="h-score">0</b></div>
    <div class="stat combo" id="h-combo-wrap">🔥 Combo <b id="h-combo">×0</b></div>
    <div class="stat stat-spice">🌶 Bumbu <b id="h-spice">3</b></div>`;
  root.appendChild(top);
  // orders queue (left)
  const orders=el('div','orders');orders.id='h-orders';root.appendChild(orders);
  const compact=el('div','panel compact-orders hidden');compact.id='h-compact-orders';root.appendChild(compact);
  // active recipe checklist (right)
  const recipe=el('div','panel recipe');recipe.id='h-recipe';root.appendChild(recipe);
  // bottom center: cook meter + heat + actions
  const bottom=el('div','panel bottombar');
  bottom.innerHTML=`
    <div class="meter-wrap">
      <div class="meter-labels"><span>Mentah</span><span class="green">Matang ✓</span><span class="red">Gosong!</span></div>
      <div class="meter" role="progressbar" aria-label="Kematangan" aria-valuemin="0" aria-valuemax="130" aria-valuenow="0"><div class="zone zone-raw"></div><div class="zone zone-good"></div><div class="zone zone-burn"></div>
        <div class="needle" id="h-needle"></div></div>
      <div class="cook-state" id="h-cook-state" aria-live="polite">Masukkan bahan sesuai resep</div>
    </div>
    <div class="heat-wrap">
      <div class="heat-label">Api <span class="dim">(Q/W)</span></div>
      <div class="heat-btns">
        <button data-heat="0">Rendah</button><button data-heat="1">Sedang</button><button data-heat="2">Tinggi</button>
      </div>
      <div class="stir-hint" id="h-stir">Tahan <b>Spasi</b> / klik wajan = aduk</div>
    </div>
    <div class="action-btns">
      <button id="btn-serve" class="serve">🍽 Sajikan <span class="key">Enter</span></button>
      <button id="btn-trash" class="trash">🗑 Buang <span class="key">X</span></button>
      <button id="btn-exit" class="trash exit-btn">🚪 Keluar beli bahan</button>
    </div>`;
  root.appendChild(bottom);
  bottom.querySelectorAll('[data-heat]').forEach(b=>b.addEventListener('click',()=>cb.onHeat(+b.dataset.heat)));
  bottom.querySelector('#btn-serve').addEventListener('click',()=>cb.onServe());
  bottom.querySelector('#btn-trash').addEventListener('click',()=>cb.onTrash());
  bottom.querySelector('#btn-exit').addEventListener('click',()=>cb.onInteract&&cb.onInteract());
  // ingredient buttons (bottom-left row) with stock counts
  const ingRow=el('div','ing-row');
  window.WS_DATA.INGREDIENTS.forEach(ing=>{
    const b=el('button','ing-btn',`<span class="key">${ing.key}</span> ${ing.name} <span class="stock" data-stock="${ing.id}">×6</span>`);
    b.dataset.ing=ing.id;b.addEventListener('click',()=>cb.onIngredient(ing.id));
    ingRow.appendChild(b);});
  root.appendChild(ingRow);
  // objective pill + interact prompt + shop panel (v5)
  const objective=el('div','panel objective');objective.id='h-objective';objective.setAttribute('aria-live','polite');root.appendChild(objective);
  const prompt=el('div','panel prompt hidden');prompt.id='h-prompt';prompt.setAttribute('aria-live','polite');root.appendChild(prompt);
  const shop=el('div','panel shop hidden');shop.id='h-shop';shop.setAttribute('role','region');shop.setAttribute('aria-label','Warung Sembako Bu Lastri');
  shop.innerHTML=`<div class="shop-title">🏪 Warung Sembako Bu Lastri</div>
    <div class="shop-sub">Klik bahan untuk beli (+3 stok), atau paket hemat:</div>`;
  window.WS_DATA.INGREDIENTS.forEach(ing=>{
    const b=el('button','shop-btn',`${ing.name} <span class="dim">+3 · stok <span data-shop-stock="${ing.id}">6</span></span> · 🪙<span data-price="${ing.id}"></span>`);b.dataset.buy=ing.id;
    b.addEventListener('click',()=>cb.onBuy(ing.id));shop.appendChild(b);});
  const pack=el('button','shop-btn pack','📦 Paket Semua Bahan +3 · 🪙18');pack.dataset.pack='1';
  pack.addEventListener('click',()=>cb.onBuyPack());shop.appendChild(pack);
  root.appendChild(shop);
  const dialog=el('div','panel dialog hidden');dialog.id='h-dialog';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-label','Dialog warga');root.appendChild(dialog);
  els.dialog=dialog;
  // touch controls for outside exploration (shown on coarse pointers / narrow screens)
  const touch=el('div','touch-controls');
  touch.innerHTML=`<div class="touch-pad" aria-label="Kontrol jalan">
      <button data-move="w" aria-label="Jalan maju">▲</button>
      <button data-move="a" aria-label="Jalan kiri">◀</button>
      <button data-move="s" aria-label="Jalan mundur">▼</button>
      <button data-move="d" aria-label="Jalan kanan">▶</button>
    </div>
    <div class="touch-actions">
      <button data-touch-act="interact">E<br><span>Interaksi</span></button>
      <button data-touch-act="pack">F<br><span>Paket</span></button>
    </div>`;
  root.appendChild(touch);
  touch.querySelectorAll('[data-move]').forEach(b=>{
    const key=b.dataset.move;
    const down=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch(err){}cb.onMoveKey&&cb.onMoveKey(key,true);};
    const up=e=>{e.preventDefault();cb.onMoveKey&&cb.onMoveKey(key,false);};
    b.addEventListener('pointerdown',down);
    b.addEventListener('pointerup',up);
    b.addEventListener('pointercancel',up);
    b.addEventListener('lostpointercapture',()=>cb.onMoveKey&&cb.onMoveKey(key,false));
    b.addEventListener('contextmenu',e=>e.preventDefault());
  });
  touch.querySelector('[data-touch-act="interact"]').addEventListener('click',()=>cb.onInteract&&cb.onInteract());
  touch.querySelector('[data-touch-act="pack"]').addEventListener('click',()=>cb.onBuyPack&&cb.onBuyPack());
  const pauseBtn=el('button','pause-btn','⏸');pauseBtn.type='button';
  pauseBtn.setAttribute('aria-label','Pause dan pengaturan');
  pauseBtn.addEventListener('click',()=>cb.onPause&&cb.onPause());
  root.appendChild(pauseBtn);
  // controls hint
  const hint=el('div','panel hint',
    `Klik mangkuk / <b>1–8</b> bahan &nbsp;·&nbsp; <b>Q/W</b> api &nbsp;·&nbsp; tahan <b>Spasi</b> aduk &nbsp;·&nbsp; <b>Enter</b> sajikan &nbsp;·&nbsp; <b>E</b> keluar / beli / pulang &nbsp;·&nbsp; <b>WASD</b> jalan di luar &nbsp;·&nbsp; <b>C</b> kamera TPP`);
  root.appendChild(hint);
  // toast
  const toast=el('div','toast');toast.id='h-toast';toast.setAttribute('aria-live','polite');root.appendChild(toast);
  // tutorial overlay
  const tut=el('div','overlay');tut.id='h-tutorial';
  tut.innerHTML=`<div class="card">
    <h1>🍳 Warung Senja</h1>
    <p class="sub">Dapur warung saat matahari terbenam. Layani pelanggan sebelum kesabaran mereka habis!</p>
    <ol>
      <li><b>Baca pesanan</b> di kiri — klik kartu untuk memilih pelanggan.</li>
      <li><b>Masukkan bahan</b> sesuai checklist: klik mangkuk di meja atau tombol <b>1–8</b>.</li>
      <li><b>Atur api</b> (<b>Q/W</b>) dan <b>tahan Spasi</b> untuk mengaduk — jarum kematangan bergerak lebih cepat.</li>
      <li><b>Sajikan (Enter)</b> saat jarum di zona hijau. Terlalu lama = gosong!</li>
      <li>Capai target koin sebelum hari berakhir. Hari berikutnya: resep baru + upgrade dapur.</li>
    </ol>
    <p class="sub">Bonus: bumbu spesial (<b>B</b>) untuk tip ekstra · pesanan besar = bayaran dobel · combo berurutan menaikkan skor.</p>
    <p class="sub">🧺 <b>Stok bahan berkurang</b> tiap masak. Kalau menipis, tekan <b>E</b> keluar rumah, menyeberang ke <b>Warung Sembako Bu Lastri</b>, beli bahan pakai koin, lalu pulang. Jalan di luar pakai <b>WASD</b>.</p>
    <button id="btn-start" class="big-btn">Mulai Masak ▶</button>
  </div>`;
  root.appendChild(tut);
  tut.querySelector('#btn-start').addEventListener('click',()=>cb.onStart());
  // day-end overlay
  const day=el('div','overlay hidden');day.id='h-dayend';root.appendChild(day);
  // pause + settings overlay
  const pause=el('div','overlay hidden');pause.id='h-pause';
  pause.innerHTML=`<div class="card pause-card">
    <h1>⏸ Pause</h1>
    <p class="sub">Istirahat dulu. Hari, pesanan, dan masakan berhenti sementara.</p>
    <div class="settings-row">
      <button id="btn-mute" class="dialog-btn">🔊 Suara nyala</button>
      <label>Volume <input id="volume-range" type="range" min="0" max="100" value="50" aria-label="Volume suara"></label>
    </div>
    <button id="btn-resume" class="big-btn">Lanjut ▶</button>
    <p class="sub">Tekan <b>P</b> / <b>Esc</b> untuk lanjut · <b>M</b> suara</p>
  </div>`;
  root.appendChild(pause);
  const muteBtn=pause.querySelector('#btn-mute');
  const syncMute=()=>{const muted=window.WS_AUDIO&&window.WS_AUDIO.isMuted&&window.WS_AUDIO.isMuted();
    muteBtn.textContent=muted?'🔇 Suara mati':'🔊 Suara nyala';};
  muteBtn.addEventListener('click',()=>{if(cb.onMute)cb.onMute();syncMute();});
  pause.querySelector('#volume-range').addEventListener('input',e=>{if(cb.onVolume)cb.onVolume(+e.target.value/100);});
  pause.querySelector('#btn-resume').addEventListener('click',()=>cb.onResume&&cb.onResume());
  els={top,orders,compact,recipe,bottom,ingRow,toast,tut,day,pause,touch,pauseBtn,syncMute,volumeRange:pause.querySelector('#volume-range'),objective,prompt,shop,hint,dialog:document.getElementById('h-dialog'),
    dayNum:top.querySelector('#h-day'),time:top.querySelector('#h-time'),
    coins:top.querySelector('#h-coins'),target:top.querySelector('#h-target'),
    score:top.querySelector('#h-score'),combo:top.querySelector('#h-combo'),
    comboWrap:top.querySelector('#h-combo-wrap'),spice:top.querySelector('#h-spice'),
    needle:bottom.querySelector('#h-needle'),cookState:bottom.querySelector('#h-cook-state'),
    stir:bottom.querySelector('#h-stir'),serveBtn:bottom.querySelector('#btn-serve')};
  activateOverlay(tut);
}
function fmtTime(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
function update(st){if(!update._blur){update._blur=true;document.addEventListener('click',e=>{if(e.detail>0&&e.target.closest&&e.target.closest('button'))e.target.closest('button').blur();});}
  const inKitchen=st.mode==='kitchen';
  const shopping=!inKitchen&&!!st.nearShop;
  if(rootEl){rootEl.classList.toggle('hud-kitchen',inKitchen);
    rootEl.classList.toggle('hud-outside',!inKitchen);
    rootEl.classList.toggle('hud-shopping',shopping);
    rootEl.classList.toggle('hud-walk',st.mode==='walk');
    rootEl.classList.toggle('hud-dialog-open',!!st.dialogOpen);}
  // Context-sensitive HUD: cooking controls exist only in the kitchen.
  els.bottom.style.display=inKitchen?'':'none';
  els.ingRow.style.display=inKitchen?'':'none';
  els.recipe.style.display=inKitchen?'':'none';
  els.orders.style.display=inKitchen?'':'none';
  els.compact.classList.toggle('hidden',inKitchen);
  if(inKitchen&&els.dialog)els.dialog.classList.add('hidden');
  if(!shopping&&els.shop)els.shop.classList.add('hidden');
  els.hint.innerHTML=inKitchen
    ?`Klik mangkuk / <b>1–8</b> bahan &nbsp;·&nbsp; <b>Q/W</b> api &nbsp;·&nbsp; tahan <b>Spasi</b> aduk &nbsp;·&nbsp; <b>Enter</b> sajikan &nbsp;·&nbsp; <b>E</b> keluar beli bahan`
    :`<b>WASD</b> jalan &nbsp;·&nbsp; <b>E</b> interaksi`;
  els.dayNum.textContent=st.day;
  els.time.textContent=fmtTime(st.dayTimeLeft);
  els.time.parentElement.classList.toggle('urgent',st.dayTimeLeft<20&&st.playing);
  els.coins.textContent=st.coins+' · progres '+st.earnedToday;els.target.textContent=st.target;
  els.score.textContent=st.score;
  els.combo.textContent='×'+st.combo;
  els.comboWrap.classList.toggle('hot',st.combo>=3);
  els.spice.textContent=st.spice+(st.spiceArmed?' (aktif!)':'');
  // orders
  const sig=st.orders.map(o=>o.uid).join(',')+'|'+st.activeUid;
  if(sig!==orderSig){const focusedUid=document.activeElement&&els.orders.contains(document.activeElement)?document.activeElement.dataset.uid:null;
    orderSig=sig;els.orders.innerHTML='';
    st.orders.forEach(o=>{
      const card=el('div','panel order-card'+(o.uid===st.activeUid?' active':'')+(o.big?' big':''));
      const dishIcon={'Nasi Goreng':'🍳','Mie Goreng':'🍜','Sate Ayam':'🍢','Sup Sayur':'🍲','Rendang':'🥘'}[o.recipe.name]||'🍽';
      card.innerHTML=`<div class="oc-head"><span class="oc-emoji">${o.customer.emoji}</span>
        <div style="flex:1"><div class="oc-name">${o.customer.name}${o.big?' · PESANAN BESAR':''}</div>
        <div class="oc-dish">${o.recipe.name} · 🪙${o.price}</div></div>
        <span class="oc-plate" title="${o.recipe.name}">${dishIcon}</span></div>
        <div class="patience" role="progressbar" aria-label="Kesabaran pelanggan" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><div class="patience-fill" data-uid="${o.uid}"></div></div>
        <div class="oc-mood" data-mood="${o.uid}">😊 santai</div>`;
      card.tabIndex=0;card.dataset.uid=o.uid;card.setAttribute('role','button');card.setAttribute('aria-label',`Pilih pesanan ${o.recipe.name} untuk ${o.customer.name}, harga ${o.price} koin${o.big?', pesanan besar':''}`);
      card.addEventListener('click',()=>cb.onSelectOrder(o.uid));
      card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();cb.onSelectOrder(o.uid);}});
      els.orders.appendChild(card);});
    if(!st.orders.length)els.orders.innerHTML='<div class="panel order-card dim-card">Menunggu pelanggan…</div>';
    if(focusedUid){const again=els.orders.querySelector(`[data-uid="${focusedUid}"]`);if(again)again.focus({preventScroll:true});}
  }
  st.orders.forEach(o=>{
    const fill=els.orders.querySelector(`[data-uid="${o.uid}"]`);if(!fill)return;
    const f=Math.max(0,o.patience/o.patienceMax);
    fill.style.width=(f*100)+'%';if(fill.parentElement)fill.parentElement.setAttribute('aria-valuenow',String(Math.round(f*100)));
    fill.style.background=f>0.5?'linear-gradient(90deg,#5d8a42,#9ed07a)':f>0.25?'linear-gradient(90deg,#c98a2e,#e8bc5a)':'linear-gradient(90deg,#a83c2a,#e06a52)';
    const mood=els.orders.querySelector(`[data-mood="${o.uid}"]`);
    if(mood){mood.textContent=f>0.55?'😊 santai':f>0.3?'😐 menunggu…':f>0.15?'😟 mulai gelisah':'😤 hampir pergi!';
      mood.style.color=f>0.3?'#cfe0b8':f>0.15?'#ffcf7a':'#ff9a8a';}});
  if(!inKitchen){
    const next=st.orders[0];
    els.compact.innerHTML=next
      ?`🧾 <b>${st.orders.length} pesanan</b><span>${next.recipe.name} · sabar ${Math.max(0,Math.round(next.patience/next.patienceMax*100))}%</span>`
      :'🧾 <b>Belum ada pesanan</b>';
  }
  // recipe checklist
  const active=st.orders.find(o=>o.uid===st.activeUid);
  if(active){
    const items=active.recipe.items.map(id=>{
      const ing=window.WS_DATA.ingredientById(id),done=st.wokItems.includes(id);
      return `<div class="chk ${done?'done':''}"><span class="box">${done?'✓':''}</span>
        <span class="key">${ing.key}</span> ${ing.name} <span class="dim">stok ${st.stock?st.stock[id]:'-'}</span></div>`;}).join('');
    els.recipe.innerHTML=`<div class="recipe-title">${active.customer.emoji} ${active.recipe.name}${active.big?' (Besar)':''}</div>${items}
      <div class="recipe-note">${st.wokItems.length}/${active.recipe.items.length} bahan di wajan</div>`;
  }else els.recipe.innerHTML='<div class="recipe-title">Tidak ada pesanan aktif</div><div class="recipe-note">Tunggu pelanggan datang…</div>';
  // ingredient buttons state + stock counts
  els.ingRow.querySelectorAll('.ing-btn').forEach(b=>{
    const id=b.dataset.ing;
    b.classList.toggle('in-wok',st.wokItems.includes(id));
    b.classList.toggle('needed',!!active&&active.recipe.items.includes(id)&&!st.wokItems.includes(id));
    const stockEl=b.querySelector('[data-stock]');
    if(stockEl&&st.stock){const n=st.stock[id];
      stockEl.textContent='×'+n;
      stockEl.className='stock'+(n<=0?' out':n<=2?' low':'');}
    b.classList.toggle('out-stock',!!st.stock&&st.stock[id]<=0);
    b.disabled=!!st.stock&&st.stock[id]<=0;
    b.setAttribute('aria-pressed',st.wokItems.includes(id)?'true':'false');});
  // objective / prompt / shop (v5)
  if(els.objective){els.objective.textContent=st.objective||'';
    els.objective.style.display=st.objective?'':'none';}
  if(els.prompt){els.prompt.innerHTML=st.prompt||'';
    els.prompt.classList.toggle('hidden',!st.prompt);}
  if(els.shop){els.shop.classList.toggle('hidden',!shopping);
    if(st.prices)els.shop.querySelectorAll('[data-price]').forEach(sp=>{sp.textContent=st.prices[sp.dataset.price];});
    els.shop.querySelectorAll('[data-shop-stock]').forEach(sp=>{sp.textContent=st.stock?st.stock[sp.dataset.shopStock]:'-';});
    els.shop.querySelectorAll('[data-buy]').forEach(b=>{b.disabled=st.paused||st.dialogOpen||st.coins<(st.prices?st.prices[b.dataset.buy]:999);});
    const pack=els.shop.querySelector('[data-pack]');
    if(pack){const price=st.packPrice||18;pack.disabled=st.paused||st.dialogOpen||st.coins<price;
      pack.textContent=`📦 Paket Semua Bahan +3 · 🪙${price}${price<18?' (akrab)':''}`;}}
  // cook meter: cook 0..130 mapped to %
  const pct=Math.min(100,st.cook/130*100);
  els.needle.style.left=pct+'%';const meter=els.bottom.querySelector('.meter');if(meter)meter.setAttribute('aria-valuenow',String(Math.round(st.cook)));
  let stateTxt,cls='';
  if(st.burnt){stateTxt='🔥 GOSONG! Buang (X) dan masak ulang';cls='bad';}
  else if(!st.wokItems.length)stateTxt='Masukkan bahan sesuai resep';
  else if(active&&st.wokItems.length<active.recipe.items.length)stateTxt='Bahan belum lengkap…';
  else if(st.cook<55)stateTxt='Masih mentah — aduk terus!';
  else if(st.cook<78)stateTxt='Hampir matang…';
  else if(st.cook<86){stateTxt='Matang ringan — zona sempurna 86–102';cls='good';}
  else if(st.cook<=102){stateTxt='⭐ SEMPURNA! Sajikan sekarang (Enter)';cls='good';}
  else if(st.cook<=108){stateTxt='✓ Matang — sajikan sekarang (Enter)';cls='good';}
  else{stateTxt='⚠ Hampir gosong — sajikan / kecilkan api!';cls='warn';}
  els.cookState.textContent=stateTxt;els.cookState.className='cook-state '+cls;
  els.serveBtn.classList.toggle('ready',cls==='good');
  els.bottom.querySelectorAll('[data-heat]').forEach(b=>{
    const sel=+b.dataset.heat===st.heat;b.classList.toggle('sel',sel);b.setAttribute('aria-pressed',sel?'true':'false');});
  els.stir.innerHTML=st.stirring?'🌀 Mengaduk… desis makin kencang!':'Tahan <b>Spasi</b> / klik wajan = aduk';
  els.stir.classList.toggle('on',st.stirring);
}
function toast(msg,kind){
  els.toast.textContent=msg;els.toast.className='toast show '+(kind||'');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>els.toast.classList.remove('show'),4200);
}
function hideTutorial(){deactivateOverlay(els.tut);els.tut.classList.add('hidden');}
function showDayEnd(html,onButton){
  els.day.innerHTML=`<div class="card">${html}</div>`;els.day.classList.remove('hidden');
  els.day.querySelectorAll('[data-act]').forEach(b=>
    b.addEventListener('click',()=>{deactivateOverlay(els.day,false);els.day.classList.add('hidden');onButton(b.dataset.act);}));
  activateOverlay(els.day);
}
function hideDayEnd(){deactivateOverlay(els.day);els.day.classList.add('hidden');}
function showDialog(npc,text,choices,onChoice){
  const refocus=els.dialog.contains(document.activeElement);
  els.dialog.innerHTML=`<div class="dialog-name">💬 ${esc(npc.name)}</div>
    <div class="dialog-role">${esc(npc.role)} · ${esc(npc.personality)}</div>
    <div class="dialog-text">${esc(text)}</div><div class="dialog-choices"></div>`;
  const wrap=els.dialog.querySelector('.dialog-choices');
  (choices||[]).forEach((c,i)=>{
    const b=el('button','dialog-btn',esc(c&&c.label));
    b.addEventListener('click',()=>onChoice(i));wrap.appendChild(b);});
  const close=el('button','dialog-btn','Sampai jumpa! 👋');
  close.addEventListener('click',()=>{hideDialog();if(onChoice)onChoice(-1);});
  wrap.appendChild(close);
  els.dialog.classList.remove('hidden');
  if(refocus){const first=wrap.querySelector('button');if(first)first.focus({preventScroll:true});}
}
function hideDialog(){if(els.dialog)els.dialog.classList.add('hidden');
  if(rootEl)rootEl.classList.remove('hud-dialog-open');}
function setPaused(v){
  if(!els.pause)return;
  if(els.syncMute)els.syncMute();
  if(els.volumeRange&&window.WS_AUDIO&&window.WS_AUDIO.getVolume)els.volumeRange.value=Math.round(window.WS_AUDIO.getVolume()*100);
  els.pause.classList.toggle('hidden',!v);
  if(v)activateOverlay(els.pause);else deactivateOverlay(els.pause);
}
function syncMute(){if(els.syncMute)els.syncMute();}
window.WS_HUD={init,update,toast,hideTutorial,showDayEnd,hideDayEnd,showDialog,hideDialog,setPaused,syncMute};
})();
