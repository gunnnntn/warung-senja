// Warung Senja v6 — 10 NPC berkepribadian konsisten + mesin dialog lokal.
// Game statis offline tanpa kunci API: dialog "AI-like" lokal kontekstual
// (senja, stok, koin, masakan terakhir, sudah pernah bicara, hubungan),
// bahasa gaul natural per usia/kepribadian. Hook AI eksternal opsional:
// window.WS_NPC_AI = async (npc,ctx)=>({text,choices}) bila suatu saat
// disambungkan lewat backend sendiri — default lokal selalu jalan offline.
(function(){
'use strict';
const NPCS=[
 {id:'lastri',name:'Bu Lastri',role:'Pemilik warung sembako',personality:'ramah cerewet',age:'tua',
  look:{hijab:true,batik:true},routine:'di belakang etalase warung',
  greet:['Eh, Nak! Sini sini, baru kelihatan lagi. Stok dapur aman nggak nih?',
         'Nah ini dia koki andalan gang kita. Mau belanja apa hari ini, Nak?',
         'Sore, Nak. Tadi ada yang nanya warungmu buka jam berapa, laris banget sih kamu.'],
  lowStock:'Lho, stokmu menipis ya? Udah, ambil paket aja biar nggak bolak-balik. Ibu kasih yang segar-segar nih.',
  carrying:'Nah gitu dong, kantongnya penuh. Hati-hati nyeberangnya ya, Nak.',
  choices:[{label:'"Bu, yang paling laris apa sih?"',reply:'Cabai sama telur, Nak. Orang sini kalau nggak pedas katanya belum makan. Hahaha.',delta:1},
           {label:'"Doain warungku rame ya, Bu."',reply:'Pasti Ibu doain. Kamu rajin, pelanggan juga betah. Semangat ya!',delta:2},
           {label:'"Harga cabai naik lagi ya, Bu?"',reply:'Naik dikit sih, tapi buat kamu Ibu jaga harganya. Tenang aja.',delta:1}]},
 {id:'darto',name:'Pak Darto',role:'Tukang bangunan & las',personality:'pendiam rajin',age:'tua',
  look:{shirt:'#7a6a58',shirtSeed:637,pants:'#4a4238',pantsSeed:639},routine:'kerja di bengkel depan rumah',
  greet:['Sore. Lagi santai? Saya lagi motong kayu ini.',
         'Eh, kamu. Dapur aman? Kompor nggak rewel kan?',
         'Mampir sini. Duduk dulu, tehnya masih anget.'],
  lowStock:'Stok habis? Warung Bu Lastri deket kok. Jalan aja, nggak usah lari.',
  carrying:'Belanja banyak. Masak yang enak ya nanti.',
  choices:[{label:'"Pak, lagi bikin apa?"',reply:'Rak buat Bu Guru. Kayunya jati, awet. Pelan-pelan aja ngerjainnya.',delta:1},
           {label:'"Atap dapurku bocor dikit, Pak."',reply:'Besok saya lihat. Bawa genteng cadangan sekalian. Gampang itu.',delta:2},
           {label:'"Bapak nggak capek kerja terus?"',reply:'Capek sih, tapi kalau diam malah pegal semua. Hehe.',delta:1}]},
 {id:'rina',name:'Rina',role:'Penjahit',personality:'perfeksionis',age:'muda',
  look:{hijab:true,batik:true},routine:'di etalase kain, cek jahitan',
  greet:['Eh hai! Pas banget, aku lagi milih kain. Menurutmu warna ini masuk nggak?',
         'Sore! Jahitanmu... eh maksudnya apronmu masih rapi, bagus.',
         'Hai hai. Jangan ganggu dulu ya, ini lagi ngukur. Bercanda, sini ngobrol.'],
  lowStock:'Stok menipis tuh kelihatan dari mukamu. Gaskeun ke Bu Lastri dulu sana.',
  carrying:'Wih belanjaannya rapi banget susunannya. Aku suka yang tertata gini.',
  choices:[{label:'"Kain yang bagus buat apron apa?"',reply:'Katun drill, nggak gampang kusut. Nanti aku jahitkan yang cakep buat kamu.',delta:2},
           {label:'"Orderan lagi rame ya?"',reply:'Rame banget. Tapi detail tetap nomor satu, nggak boleh asal jahit.',delta:1},
           {label:'"Warna pink ini cocok buat siapa?"',reply:'Buat yang berani tampil. Kayak kamu kalau lagi masak, pede banget.',delta:1}]},
 {id:'udin',name:'Bang Udin',role:'Tukang ojek pangkalan',personality:'humoris santai',age:'muda',
  look:{shirt:'#3e8a4e',shirtSeed:655,pants:'#33302c',pantsSeed:657},routine:'nongkrong di pangkalan ojek',
  greet:['Woi, koki! Laper nih, masakin dong. Bercanda, sini duduk dulu.',
         'Sore, Bos. Motor siap, perut juga siap. Tinggal orderan aja yang belum.',
         'Eh, kamu lewat terus. Sekali-kali naik ojekku dong, biar aku yang nganter belanja.'],
  lowStock:'Stok habis? Naik motorku aja, dua menit nyampe Bu Lastri. Gas nggak nih?',
  carrying:'Belanja segitu banyak, kuat nggak tuh? Sini aku bantuin bawa, gratis deh.',
  choices:[{label:'"Bang, orderan sepi ya?"',reply:'Sepi sih, tapi rezeki nggak ke mana. Yang penting kopi tetap jalan.',delta:1},
           {label:'"Motornya kinclong banget."',reply:'Harus dong. Motor bersih, penumpang betah. Kayak warungmu, bersih terus.',delta:2},
           {label:'"Nanti anterin aku ke pasar ya."',reply:'Siap, Bos! Pagi-pagi aja biar sayurnya masih segar. Gaskeun.',delta:1}]},
 {id:'ratna',name:'Bu Guru Ratna',role:'Guru pensiunan, orang kaya gang ini',personality:'dermawan tegas',age:'tua',
  look:{hijab:true,shirt:'#e8dcc0',shirtSeed:671},routine:'di taman rumah joglo, rawat burung',
  greet:['Sore, Nak. Duduk sini, taman Ibu lagi bagus-bagusnya.',
         'Eh, kamu. Masakanmu kemarin enak sekali, Ibu sampai nambah.',
         'Sore. Anak-anak gang ini rajin semua, Ibu senang lihatnya.'],
  lowStock:'Stok menipis jangan dipaksakan, Nak. Belanja dulu yang cukup, masak itu harus tenang.',
  carrying:'Belanja yang baik. Ingat, bahan segar itu separuh rasa masakan.',
  choices:[{label:'"Bu, burungnya bunyi terus ya."',reply:'Iya, dia senang kalau sore. Kayak kita, habis kerja maunya santai.',delta:1},
           {label:'"Ibu nggak bosan pensiun?"',reply:'Nggak, Nak. Sekarang ngajarnya ke cucu dan tanaman. Tetap berguna.',delta:2},
           {label:'"Rumah Ibu paling bagus di gang."',reply:'Alhamdulillah. Tapi rumah bagus itu yang penghuninya rukun, Nak.',delta:1}]},
 {id:'bambang',name:'Pak Bambang',role:'Ketua RT',personality:'tegas rapi',age:'tua',
  look:{shirt:'#4a5a7a',shirtSeed:673,pants:'#33302c',pantsSeed:675},routine:'keliling gang, cek lampu jalan',
  greet:['Sore. Gang kita aman terkendali. Kamu masak apa hari ini?',
         'Eh, Nak. Sampah dapur jangan lupa dipilah ya. Gang bersih, kita sehat.',
         'Sore. Lampu jalan sudah saya cek, semua nyala. Aman buat pembeli kamu.'],
  lowStock:'Belanja secukupnya, jangan menimbun. Bu Lastri stoknya cukup kok.',
  carrying:'Bagus, belanja di warung sendiri. Ekonomi gang kita muter.',
  choices:[{label:'"Pak RT, jalan kita kok berkelok?"',reply:'Memang dari dulu begitu, Nak. Justru enak, kendaraan nggak bisa ngebut.',delta:1},
           {label:'"Kapan kerja bakti lagi, Pak?"',reply:'Minggu pagi. Kamu bawa gorengan ya, biar semangat warganya.',delta:2},
           {label:'"Gang kita makin rame ya, Pak."',reply:'Rame yang tertib itu bagus. Warungmu salah satu penyebabnya.',delta:1}]},
 {id:'sinta',name:'Sinta',role:'Mahasiswa kos',personality:'penasaran gaul',age:'muda',
  look:{shirt:'#c94f6e',shirtSeed:677,pants:'#4a5a7a',pantsSeed:679},routine:'sepedaan sore, mampir warung',
  greet:['Eh eh, kamu yang masak di warung itu kan? Aku penasaran banget sama resepmu!',
         'Hai! Lagi break nugas nih. Rekomendasi menu sore ini apa dong?',
         'Sore! Aku baru sepedaan keliling gang, capek tapi seru sih.'],
  lowStock:'Stok habis? Aku temenin ke Bu Lastri yuk, sekalian jajan.',
  carrying:'Wih belanjaannya banyak. Fix malam ini masak besar nih.',
  choices:[{label:'"Nugas apa sih sampai sore?"',reply:'Skripsi, bab tiga nggak kelar-kelar. Doain ya biar cepat lulus.',delta:1},
           {label:'"Menu favoritmu apa?"',reply:'Nasi goreng pedas! Levelnya yang bikin keringetan dikit, itu baru mantap.',delta:2},
           {label:'"Sepedanya baru ya?"',reply:'Iya nih, nabung dari uang jajan. Lumayan buat keliling gang.',delta:1}]},
 {id:'wiryo',name:'Mbah Wiryo',role:'Pensiunan, sesepuh gang',personality:'santai bijak',age:'tua',
  look:{batik:true,pants:'#5a4a3a',pantsSeed:681},routine:'duduk di taman, lihat sore',
  greet:['Sore, Nak. Duduk sini, anginnya enak. Nggak usah buru-buru.',
         'Eh, kamu. Dulu gang ini sawah, sekarang rame. Waktu cepat ya.',
         'Sore. Masak itu yang sabar, api kecil pun jadi kalau ditunggu.'],
  lowStock:'Pelan-pelan aja belanjanya. Yang penting cukup, nggak usah berlebihan.',
  carrying:'Belanja segitu, masaknya yang ikhlas ya. Rasanya beda nanti.',
  choices:[{label:'"Mbah, rahasia awet apa?"',reply:'Makan secukupnya, jalan tiap pagi, dan jangan nyimpen dendam. Itu aja.',delta:2},
           {label:'"Dulu gang ini kayak apa, Mbah?"',reply:'Sawah semua, Nak. Jalan ini dulu pematang. Sekarang rumah semua.',delta:1},
           {label:'"Mbah suka masakan apa?"',reply:'Sayur bening sama sambal. Sederhana tapi ngangenin.',delta:1}]},
 {id:'dimas',name:'Dimas',role:'Kurir paket',personality:'ambisius gaul',age:'muda',
  look:{shirt:'#e0a83e',shirtSeed:683,pants:'#33302c',pantsSeed:685},routine:'antar paket keliling gang',
  greet:['Sore, Kak! Paket buat gang ini lagi rame banget, aku sampai muter tiga kali.',
         'Eh, Kak koki! Nanti kalau warungmu viral, aku yang anter orderannya ya.',
         'Hai Kak, break bentar. Panas banget hari ini, tapi target harus tembus.'],
  lowStock:'Stok habis? Order lewat aku aja bisa, tapi Bu Lastri lebih dekat sih. Haha.',
  carrying:'Belanja sendiri lebih hemat ya Kak. Aku juga gitu kalau lagi nggak buru-buru.',
  choices:[{label:'"Target hari ini berapa paket?"',reply:'Empat puluh, Kak. Kurang dikit lagi. Gaskeun sampai magrib.',delta:1},
           {label:'"Nggak capek keliling terus?"',reply:'Capek sih, tapi nabung buat buka usaha sendiri. Kayak Kakak nih.',delta:2},
           {label:'"Motornya kuat banget ya."',reply:'Dirawat rutin, Kak. Kendaraan itu partner kerja, harus dijaga.',delta:1}]},
 {id:'raka',name:'Raka',role:'Anak SMP, hobi sepeda',personality:'humoris penasaran',age:'muda',
  look:{shirt:'#4a7ab8',shirtSeed:687,pants:'#5a4a3a',pantsSeed:689,scale:0.92},routine:'main sepeda di taman gang',
  greet:['Kak! Kak! Masak apa hari ini? Baunya sampai taman tau!',
         'Sore, Kak. Aku baru bisa wheelie dikit. Dikit banget sih, tapi bisa!',
         'Eh Kak, nanti kalau aku punya uang jajan lebih, aku beli nasi goreng ya.'],
  lowStock:'Stok habis ya Kak? Aku balapan ke warung Bu Lastri yuk, siapa cepat!',
  carrying:'Wih kantongnya gede. Isinya cabai semua ya Kak? Hahaha.',
  choices:[{label:'"PR sudah dikerjain belum?"',reply:'Udah dong... setengah. Sisanya habis magrib, janji deh Kak.',delta:1},
           {label:'"Sepedanya keren, Rak."',reply:'Makasih Kak! Aku rawat sendiri, lap tiap minggu. Bangga banget aku.',delta:2},
           {label:'"Mau bantuin di warung nggak?"',reply:'Mau! Aku bisa angkat piring. Tapi jangan suruh motong cabai ya, pedas!',delta:1}]},
];
const memory={}; // id -> {talks, relation, lastLine}
NPCS.forEach(n=>memory[n.id]={talks:0,relation:0,lastLine:-1,lastRewardDay:0});
function pickLine(npc,ctx){
  const m=memory[npc.id];
  let line;
  if(ctx&&ctx.carrying&&npc.carrying)line=npc.carrying;
  else if(ctx&&ctx.lowStock&&npc.lowStock)line=npc.lowStock;
  else{
    let i=(m.talks+((ctx&&ctx.day)||1))%npc.greet.length;
    if(i===m.lastLine)i=(i+1)%npc.greet.length;
    m.lastLine=i;line=npc.greet[i];
  }
  if(m.talks>=3&&m.relation>=3)line+=' Kita udah akrab ya sekarang, senang deh.';
  else if(m.talks>=2)line+=' Sering ketemu kita akhir-akhir ini.';
  if(ctx&&ctx.served>=5)line+=' Warungmu rame banget hari ini, mantap!';
  if(ctx&&ctx.lastDish)line+=' Tadi '+ctx.lastDish+'-mu kedengaran laris.';
  if(ctx&&ctx.coins>=120)line+=' Saldo warungmu lagi sehat nih.';
  else if(ctx&&ctx.coins<10)line+=' Koin lagi tipis ya, pelan-pelan aja.';
  return line;
}
function talk(npc,ctx){
  const m=memory[npc.id];m.talks++;
  return {npc,text:pickLine(npc,ctx),choices:npc.choices,relation:m.relation,talks:m.talks};
}
function choose(npc,idx,day){
  const m=memory[npc.id],c=npc.choices[idx];
  if(c&&m.lastRewardDay!==day){m.relation=Math.max(0,Math.min(12,m.relation+(c.delta||0)));m.lastRewardDay=day;}
  return {text:c?c.reply:'',relation:m.relation};
}
window.WS_NPCS={list:NPCS,memory,talk,choose,
  byId:id=>NPCS.find(n=>n.id===id)};
})();
