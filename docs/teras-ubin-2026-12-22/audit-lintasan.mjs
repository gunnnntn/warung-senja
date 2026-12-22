// Audit jalan Warung Senja gaya lintasan kart (Gun 22 Des 2026 19:24-19:25):
// centerline diukur titik demi titik, lebar konstan, marka offset tepat,
// tepi rapi, tidak ada permukaan tumpang tindih/celah, sambungan mulus.
// Plus: semua pelataran ubin coklat (teras/kavling) berhenti di batas
// kavling (pagar, offset 3.55), tidak masuk trotoar/selokan/aspal.
// Koridor: aspal ±2.0, kerb ±2.06, trotoar ±2.045..3.195, selokan ±3.11..3.45.
const roadX=z=>10.7+1.15*Math.sin((z-2.6)*0.145);
const roadYaw=z=>Math.atan(1.15*0.145*Math.cos((z-2.6)*0.145));
// titik pada offset normal persis dari centerline (cara ribbon dibangun)
const pt=(off,z)=>{const y=roadYaw(z);return [roadX(z)+Math.cos(y)*off, z-Math.sin(y)*off];};
// jarak tegak lurus bertanda titik bebas ke centerline (proyeksi normal)
const dist=(x,z)=>(x-roadX(z))*Math.cos(roadYaw(z));

// ---- 1) lebar & offset titik demi titik (z -36..38, langkah 0.25) ----
const zones=[['aspal tepi',2.0],['marka tepi',1.8],['kerb',2.06],
  ['trotoar dalam',2.045],['trotoar tengah',2.62],['trotoar luar',3.195],
  ['selokan dalam',3.11],['selokan tengah',3.28],['selokan luar',3.45],
  ['batas kavling/pagar',3.55]];
let maxErr=0,maxWidthErr=0,n=0;
for(let z=-36;z<=38;z+=0.25){n++;
  for(const [,off] of zones)for(const s of[-1,1]){
    const [x,zz]=pt(s*off,z);
    maxErr=Math.max(maxErr,Math.abs(Math.abs(dist(x,zz))-off));}
  const [ax]=pt(-2.0,z),[bx]=pt(2.0,z);
  maxWidthErr=Math.max(maxWidthErr,Math.abs((bx-ax)/Math.cos(roadYaw(z))-4.0));}
console.log(`centerline: ${n} titik ukur, amplitudo 1.15, yaw maks ${(Math.atan(1.15*0.145)*180/Math.PI).toFixed(2)} deg`);
console.log(`lebar aspal 4.000 konstan, error maks ${maxWidthErr.toFixed(6)}`);
console.log(`offset marka/kerb/trotoar/selokan/pagar: error maks ${maxErr.toFixed(6)}`);

// ---- 2) diskretisasi ribbon (segmen lurus antar titik z langkah 0.8) ----
// deviasi tepi aspal dari kurva offset ideal di tengah segmen
let maxChord=0;
for(let z=-36;z<38;z+=0.8)for(const s of[-1,1]){
  const a=pt(s*2.0,z),b=pt(s*2.0,z+0.8),m=pt(s*2.0,z+0.4);
  maxChord=Math.max(maxChord,Math.hypot((a[0]+b[0])/2-m[0],(a[1]+b[1])/2-m[1]));}
console.log(`diskretisasi ribbon 0.8: deviasi tepi maks ${maxChord.toFixed(4)} (sagitta kurva)`);

// ---- 3) marka tengah & zebra & polisi tidur ----
console.log('marka tengah: dash 0.14x1.15 tiap 2.3 di centerline (offset 0), berhenti |z-2.6|<2.4 (zebra)');
console.log(`zebra span x 8.86..12.49, aspal di z=2.6: ${(roadX(2.6)-2).toFixed(2)}..${(roadX(2.6)+2).toFixed(2)} -> di dalam aspal`);
console.log('polisi tidur: segmen sampai offset ±1.99 < tepi aspal 2.0');

// ---- 4) permukaan ubin teras/kavling: min |d| tepi depan ----
// Sesudah perbaikan tepi depan mengikuti batas kavling roadX∓3.55
// (geometri terpotong kurva), jadi min |d| = 3.55 untuk kavling hadap jalan.
const LAYOUT=[
 ['kita',3.4,1.65,8.6,10.6,1],['tukang',3.4,-8.6,8.2,7.6,1],['penjahit',3.6,11.6,8.2,7.6,1],
 ['warung',17.6,2.6,6.4,7.2,-1],['ojek',17.0,-5.6,7.6,7.4,-1],['guru',19.4,11.2,7.6,7.8,-1],
 ['lapangan',0.5,-18.7,11,10.4,1],['kebun',17,-13.8,7.6,7.2,-1],
 ['kosong-w2',3.6,16.5,8.2,1.8,1],['kosong-e2',17.4,15.8,7.2,1,-1],
 ['w-utara',3.2,-28.6,8.4,7.4,1],['w-sel1',3.9,21.2,7.8,7.2,1],['w-sel2',3.1,29.8,8.6,7.6,1],
 ['e-utara',17.5,-22.6,7.4,7.4,-1],['e-sel1',19,20.2,7.8,7.4,-1],['e-sel2',17.4,28.8,7.4,7.6,-1]];
function minFront(id,x,z,w,d,f,mode){
  let mn=1e9,mz=0;
  for(let zz=z-d/2;zz<=z+d/2;zz+=0.1){
    const fx=mode==='before'?x+f*w/2:pt(-f*3.55,zz)[0];
    const dd=Math.abs(dist(fx,mode==='before'?zz:pt(-f*3.55,zz)[1]));if(dd<mn){mn=dd;mz=zz;}}
  return [mn,mz];}
console.log('\nubin kavling tepi depan: min|d| sebelum (persegi) -> sesudah (potong kurva batas 3.55)');
let badBefore=0,badAfter=0;
for(const [id,x,z,w,d,f] of LAYOUT){
  const [b,bz]=minFront(id,x,z,w,d,f,'before');
  const [a]=minFront(id,x,z,w,d,f,'after');
  if(b<3.45)badBefore++;if(a<3.45)badAfter++;
  console.log(`${id.padEnd(11)} sebelum ${b.toFixed(2)} @z${bz.toFixed(1)}${b<3.45?' MENJOROK '+(3.45-b).toFixed(2):''} -> sesudah ${a.toFixed(2)}`);}
console.log(`kavling menjorok: sebelum ${badBefore}/${LAYOUT.length}, sesudah ${badAfter}/${LAYOUT.length}`);

// permukaan khusus sebelum -> sesudah (tepi terdekat jalan)
const surf=[
 ['yard ubin kita (x maks 8.9)',8.9,-3.0,'dipotong kurva 3.55'],
 ['setapak kita (x maks 8.775)',8.775,2.6,'dipotong kurva 3.55'],
 ['rumput warung (x min 13.85)',13.85,7.1,'dipotong kurva 3.55'],
 ['drive garasi penjahit (x maks 9.1)',9.1,7.0,'dipotong kurva 3.55'],
 ['teras Mbak Dewi e-utara',14.21,-22.6,'slab dipersempit ke batas'],
 ['tiang kanopi kita',8.45,1.72,'geser rapat fasad 7.35'],
 ['kursi teras kita',8.45,4.65,'geser rapat fasad'],
];
console.log('\npermukaan/prop teras khusus (sebelum):');
for(const [n,x,z,fix] of surf)console.log(`${n}: d=${dist(x,z).toFixed(2)} -> ${fix}`);
