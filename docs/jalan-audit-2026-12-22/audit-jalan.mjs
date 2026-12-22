// Audit jalan Warung Senja vs aturan jalan Gun.
// Koridor: aspal lebar 4.0 (offset normal ±2.0 dari centerline),
// trotoar pusat ±2.62 lebar 1.15 (±2.045..±3.195), kerb ±2.06,
// selokan pusat ±3.28 lebar 0.34 (±3.11..±3.45).
const roadX=z=>10.7+1.15*Math.sin((z-2.6)*0.145);
const roadYaw=z=>Math.atan(1.15*0.145*Math.cos((z-2.6)*0.145));
// jarak tegak lurus bertanda dari centerline (approx: proyeksi normal)
function dist(x,z){const cx=roadX(z),yaw=roadYaw(z);return (x-cx)*Math.cos(yaw);}
function zone(x,z){const d=Math.abs(dist(x,z));
  if(d<2.0)return 'ASPAL';
  if(d<3.195)return 'TROTOAR';
  if(d<3.45)return 'SELOKAN';
  return 'aman';}
// objek titik/ujung terdekat jalan dari kode neighborhood.js
const objs=[
 ['carport guru: tiang depan',16.15,6.65],['carport guru: tiang belakang',16.15,11.05],
 ['mobil guru: sisi jalan',16.36,8.85],['mobil guru: pusat',17.25,8.85],
 ['carport bang jaya: tiang',15.60,15.88],['carport bang jaya: tiang2',15.60,19.78],
 ['motor bang jaya',16.60,17.83],
 ['carport pak RT: tiang',6.25,27.3],['mobil pak RT: sisi jalan',6.24,26.95],
 ['carport pak haji: tiang',7.0,-33.27],
 ['bangku warung',14.85,5.9],['karung warung',14.75,5.55],['tiang kanopi warung',14.8,5.3],['tabung gas warung',14.75,4.85],['pot warung',14.85,6.6],
 ['etalase warung: sisi jalan',14.425,2.6],['kotak beras warung',14.75,1.15],
 ['krat warung',14.85,-0.85],['motor warung',15.1,-1.6],['sepeda warung',15.15,0.2],
 ['Bu Lastri berdiri',14.3,2.6],['dimas warga',13.55,-3.1],['Bu Ratna spot',15.9,13.2],
 ['motor pekarangan kita',6.8,6.2],['sepeda pekarangan kita',7.55,5.55],
 ['fasad kita (tanpa pagar)',7.14,2.6],['pagar guru',15.72,11.2],['pagar bang jaya',15.22,20.2],
 ['tiang listrik',roadX(-15)+3.62,-15],['lampu jalan barat',roadX(-6.2)-3.55,-6.2],
 ['pohon trotoar barat',roadX(-12.5)-3.85,-12.5],['pohon trotoar timur',roadX(21.5)+3.85,21.5],
 ['garasi penjahit: ujung drive',9.1,7.0],
 ['plank bengkel tukang',7.25,-6.05],
 ['gang timur utara: ujung barat',12.6,-11.0],['gang timur selatan: ujung barat',13.6,7.25],
 ['gang barat utara: ujung timur',7.4,-4.25],['gang barat selatan: ujung timur',8.6,7.25],
 ['zebra: ujung barat',8.86,2.6],['zebra: ujung timur',12.49,2.6],
 ['setapak kita: ujung timur',8.775,2.6],
];
for(const [n,x,z] of objs)console.log(`${zone(x,z).padEnd(8)} d=${dist(x,z).toFixed(2).padStart(6)}  ${n} (${x}, ${z})`);
// geometri centerline
let maxYaw=0,minR=1e9;
for(let z=-36;z<=38;z+=0.1){maxYaw=Math.max(maxYaw,Math.abs(roadYaw(z)));
  const d2=-1.15*0.145*0.145*Math.sin((z-2.6)*0.145);
  const d1=1.15*0.145*Math.cos((z-2.6)*0.145);
  const R=Math.pow(1+d1*d1,1.5)/Math.abs(d2||1e-9);minR=Math.min(minR,R);}
console.log(`\ncenterline: amplitudo 1.15, panjang gelombang ${(2*Math.PI/0.145).toFixed(1)}, yaw maks ${(maxYaw*180/Math.PI).toFixed(1)} deg, radius belok min ${minR.toFixed(1)}`);
console.log('lebar aspal 4.0 konstan (ribbon), trotoar 1.15 @±2.62, kerb @±2.06, selokan 0.34 @±3.28, marka dash 0.14x1.15 tiap 2.3 di centerline');
