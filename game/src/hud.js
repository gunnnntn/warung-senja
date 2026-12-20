// Warung Senja — DOM HUD (dark translucent panels, readable over 3D)
(function(){
'use strict';
let els={},cb={},orderSig='',toastTimer=null;
function el(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!==undefined)e.innerHTML=html;return e;}
function init(callbacks){
  cb=callbacks;
  const root=document.getElementById('hud');
  root.innerHTML='';
  // top bar
  const top=el('div','panel topbar');
  top.innerHTML=`<div class="brand">🍳 Warung Senja</div>
    <div class="stat">Hari <b id="h-day">1</b></div>
    <div class="stat">⏱ <b id="h-time">2:30</b></div>
    <div class="stat">🪙 <b id="h-coins">0</b><span class="dim"> / <span id="h-target">60</span></span></div>
    <div class="stat">⭐ <b id="h-score">0</b></div>
    <div class="stat combo" id="h-combo-wrap">🔥 Combo <b id="h-combo">×0</b></div>
    <div class="stat">🌶 Bumbu <b id="h-spice">3</b></div>`;
  root.appendChild(top);
  // orders queue (left)
  const orders=el('div','orders');orders.id='h-orders';root.appendChild(orders);
  // active recipe checklist (right)
  const recipe=el('div','panel recipe');recipe.id='h-recipe';root.appendChild(recipe);
  // bottom center: cook meter + heat + actions
  const bottom=el('div','panel bottombar');
  bottom.innerHTML=`
    <div class="meter-wrap">
      <div class="meter-labels"><span>Mentah</span><span class="green">Matang ✓</span><span class="red">Gosong!</span></div>
      <div class="meter"><div class="zone zone-raw"></div><div class="zone zone-good"></div><div class="zone zone-burn"></div>
        <div class="needle" id="h-needle"></div></div>
      <div class="cook-state" id="h-cook-state">Masukkan bahan sesuai resep</div>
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
    </div>`;
  root.appendChild(bottom);
  bottom.querySelectorAll('[data-heat]').forEach(b=>b.addEventListener('click',()=>cb.onHeat(+b.dataset.heat)));
  bottom.querySelector('#btn-serve').addEventListener('click',()=>cb.onServe());
  bottom.querySelector('#btn-trash').addEventListener('click',()=>cb.onTrash());
  // ingredient buttons (bottom-left row) with stock counts
  const ingRow=el('div','ing-row');
  window.WS_DATA.INGREDIENTS.forEach(ing=>{
    const b=el('button','ing-btn',`<span class="key">${ing.key}</span> ${ing.name} <span class="stock" data-stock="${ing.id}">×6</span>`);
    b.dataset.ing=ing.id;b.addEventListener('click',()=>cb.onIngredient(ing.id));
    ingRow.appendChild(b);});
  root.appendChild(ingRow);
  // objective pill + interact prompt + shop panel (v5)
  const objective=el('div','panel objective');objective.id='h-objective';root.appendChild(objective);
  const prompt=el('div','panel prompt hidden');prompt.id='h-prompt';root.appendChild(prompt);
  const shop=el('div','panel shop hidden');shop.id='h-shop';
  shop.innerHTML=`<div class="shop-title">🏪 Warung Sembako Bu Lastri</div>
    <div class="shop-sub">Klik bahan untuk beli (+3 stok), atau paket hemat:</div>`;
  window.WS_DATA.INGREDIENTS.forEach(ing=>{
    const b=el('button','shop-btn',`${ing.name} <span class="dim">+3</span> · 🪙<span data-price="${ing.id}"></span>`);
    b.addEventListener('click',()=>cb.onBuy(ing.id));shop.appendChild(b);});
  const pack=el('button','shop-btn pack','📦 Paket Semua Bahan +3 · 🪙18');
  pack.addEventListener('click',()=>cb.onBuyPack());shop.appendChild(pack);
  root.appendChild(shop);
  const dialog=el('div','panel dialog hidden');dialog.id='h-dialog';root.appendChild(dialog);
  els.dialog=dialog;
  // controls hint
  const hint=el('div','panel hint',
    `Klik mangkuk / <b>1–8</b> bahan &nbsp;·&nbsp; <b>Q/W</b> api &nbsp;·&nbsp; tahan <b>Spasi</b> aduk &nbsp;·&nbsp; <b>Enter</b> sajikan &nbsp;·&nbsp; <b>E</b> keluar / beli / pulang &nbsp;·&nbsp; <b>WASD</b> jalan di luar &nbsp;·&nbsp; <b>C</b> kamera TPP`);
  root.appendChild(hint);
  // toast
  const toast=el('div','toast');toast.id='h-toast';root.appendChild(toast);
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
  els={top,orders,recipe,bottom,ingRow,toast,tut,day,objective,prompt,shop,dialog:document.getElementById('h-dialog'),
    dayNum:top.querySelector('#h-day'),time:top.querySelector('#h-time'),
    coins:top.querySelector('#h-coins'),target:top.querySelector('#h-target'),
    score:top.querySelector('#h-score'),combo:top.querySelector('#h-combo'),
    comboWrap:top.querySelector('#h-combo-wrap'),spice:top.querySelector('#h-spice'),
    needle:bottom.querySelector('#h-needle'),cookState:bottom.querySelector('#h-cook-state'),
    stir:bottom.querySelector('#h-stir'),serveBtn:bottom.querySelector('#btn-serve')};
}
function fmtTime(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
function update(st){
  els.dayNum.textContent=st.day;
  els.time.textContent=fmtTime(st.dayTimeLeft);
  els.time.parentElement.classList.toggle('urgent',st.dayTimeLeft<20&&st.playing);
  els.coins.textContent=st.coins;els.target.textContent=st.target;
  els.score.textContent=st.score;
  els.combo.textContent='×'+st.combo;
  els.comboWrap.classList.toggle('hot',st.combo>=3);
  els.spice.textContent=st.spice+(st.spiceArmed?' (aktif!)':'');
  // orders
  const sig=st.orders.map(o=>o.uid).join(',')+'|'+st.activeUid;
  if(sig!==orderSig){orderSig=sig;els.orders.innerHTML='';
    st.orders.forEach(o=>{
      const card=el('div','panel order-card'+(o.uid===st.activeUid?' active':'')+(o.big?' big':''));
      const dishIcon={'Nasi Goreng':'🍳','Mie Goreng':'🍜','Sate Ayam':'🍢','Sup Sayur':'🍲','Rendang':'🥘'}[o.recipe.name]||'🍽';
      card.innerHTML=`<div class="oc-head"><span class="oc-emoji">${o.customer.emoji}</span>
        <div style="flex:1"><div class="oc-name">${o.customer.name}${o.big?' · PESANAN BESAR':''}</div>
        <div class="oc-dish">${o.recipe.name} · 🪙${o.price}</div></div>
        <span class="oc-plate" title="${o.recipe.name}">${dishIcon}</span></div>
        <div class="patience"><div class="patience-fill" data-uid="${o.uid}"></div></div>
        <div class="oc-mood" data-mood="${o.uid}">😊 santai</div>`;
      card.addEventListener('click',()=>cb.onSelectOrder(o.uid));
      els.orders.appendChild(card);});
    if(!st.orders.length)els.orders.innerHTML='<div class="panel order-card dim-card">Menunggu pelanggan…</div>';
  }
  st.orders.forEach(o=>{
    const fill=els.orders.querySelector(`[data-uid="${o.uid}"]`);if(!fill)return;
    const f=Math.max(0,o.patience/o.patienceMax);
    fill.style.width=(f*100)+'%';
    fill.style.background=f>0.5?'linear-gradient(90deg,#5d8a42,#9ed07a)':f>0.25?'linear-gradient(90deg,#c98a2e,#e8bc5a)':'linear-gradient(90deg,#a83c2a,#e06a52)';
    const mood=els.orders.querySelector(`[data-mood="${o.uid}"]`);
    if(mood){mood.textContent=f>0.55?'😊 santai':f>0.3?'😐 menunggu…':f>0.15?'😟 mulai gelisah':'😤 hampir pergi!';
      mood.style.color=f>0.3?'#cfe0b8':f>0.15?'#ffcf7a':'#ff9a8a';}});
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
    b.classList.toggle('out-stock',!!st.stock&&st.stock[id]<=0);});
  // objective / prompt / shop (v5)
  if(els.objective){els.objective.textContent=st.objective||'';
    els.objective.style.display=st.objective?'':'none';}
  if(els.prompt){els.prompt.innerHTML=st.prompt||'';
    els.prompt.classList.toggle('hidden',!st.prompt);}
  if(els.shop){els.shop.classList.toggle('hidden',!st.nearShop);els.recipe.style.display=st.nearShop?'none':'';
    if(st.prices)els.shop.querySelectorAll('[data-price]').forEach(sp=>{
      sp.textContent=st.prices[sp.dataset.price];});}
  // cook meter: cook 0..130 mapped to %
  const pct=Math.min(100,st.cook/130*100);
  els.needle.style.left=pct+'%';
  let stateTxt,cls='';
  if(st.burnt){stateTxt='🔥 GOSONG! Buang (X) dan masak ulang';cls='bad';}
  else if(!st.wokItems.length)stateTxt='Masukkan bahan sesuai resep';
  else if(active&&st.wokItems.length<active.recipe.items.length)stateTxt='Bahan belum lengkap…';
  else if(st.cook<55)stateTxt='Masih mentah — aduk terus!';
  else if(st.cook<78)stateTxt='Hampir matang…';
  else if(st.cook<=105){stateTxt='✓ MATANG! Sajikan sekarang (Enter)';cls='good';}
  else{stateTxt='⚠ Hampir gosong — sajikan / kecilkan api!';cls='warn';}
  els.cookState.textContent=stateTxt;els.cookState.className='cook-state '+cls;
  els.serveBtn.classList.toggle('ready',cls==='good');
  els.bottom.querySelectorAll('[data-heat]').forEach(b=>
    b.classList.toggle('sel',+b.dataset.heat===st.heat));
  els.stir.innerHTML=st.stirring?'🌀 Mengaduk… desis makin kencang!':'Tahan <b>Spasi</b> / klik wajan = aduk';
  els.stir.classList.toggle('on',st.stirring);
}
function toast(msg,kind){
  els.toast.textContent=msg;els.toast.className='toast show '+(kind||'');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>els.toast.classList.remove('show'),4200);
}
function hideTutorial(){els.tut.classList.add('hidden');}
function showDayEnd(html,onButton){
  els.day.innerHTML=`<div class="card">${html}</div>`;els.day.classList.remove('hidden');
  els.day.querySelectorAll('[data-act]').forEach(b=>
    b.addEventListener('click',()=>{els.day.classList.add('hidden');onButton(b.dataset.act);}));
}
function hideDayEnd(){els.day.classList.add('hidden');}
function showDialog(npc,text,choices,onChoice){
  els.dialog.innerHTML=`<div class="dialog-name">💬 ${npc.name}</div>
    <div class="dialog-role">${npc.role} · ${npc.personality}</div>
    <div class="dialog-text">${text}</div><div class="dialog-choices"></div>`;
  const wrap=els.dialog.querySelector('.dialog-choices');
  (choices||[]).forEach((c,i)=>{
    const b=el('button','dialog-btn',c.label);
    b.addEventListener('click',()=>onChoice(i));wrap.appendChild(b);});
  const close=el('button','dialog-btn','Sampai jumpa! 👋');
  close.addEventListener('click',()=>{hideDialog();if(onChoice)onChoice(-1);});
  wrap.appendChild(close);
  els.dialog.classList.remove('hidden');
}
function hideDialog(){if(els.dialog)els.dialog.classList.add('hidden');}
window.WS_HUD={init,update,toast,hideTutorial,showDayEnd,hideDayEnd,showDialog,hideDialog};
})();
