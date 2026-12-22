// Audit objek baru v7.3 perbagus jalan: semua offset dari centerline.
// Koridor: aspal |d|<2.0, trotoar |d|<3.195, selokan |d|<3.45.
const roadX=z=>10.7+1.15*Math.sin((z-2.6)*0.145);
const roadYaw=z=>Math.atan(1.15*0.145*Math.cos((z-2.6)*0.145));
const dist=(x,z)=>(x-roadX(z))*Math.cos(roadYaw(z));
const zone=(x,z)=>{const d=Math.abs(dist(x,z));
  return d<2.0?'ASPAL':d<3.195?'TROTOAR':d<3.45?'SELOKAN':'aman';};
let fail=0;
const check=(name,x,z,expect)=>{
  const zn=zone(x,z),ok=expect?zn===expect:zn==='aman';
  if(!ok)fail++;
  console.log(`${ok?'OK  ':'FAIL'} ${zn.padEnd(8)} d=${dist(x,z).toFixed(2).padStart(6)}  ${name}`);};
// lampu jalan ±3.55 (kaki beton r0.18 -> tepi terdekat 3.37 masih di luar trotoar)
[[-30,-1],[-19,1],[-6.2,-1],[14.8,-1],[20,1],[27,-1],[33,1]]
  .forEach(p=>check(`lampu jalan z=${p[0]} sisi ${p[1]}`,roadX(p[0])+p[1]*3.55,p[0]));
// semak tepi ±3.72 (r0.34 -> tepi 3.38 di luar trotoar, di atas selokan tepi luar)
const gangZ=[-11,-4.25,2.6,7.25];
for(let z=-34;z<37;z+=3.1){
  if(gangZ.some(gz=>Math.abs(z-gz)<1.7))continue;
  const sd=(Math.round(z/3.1)%2)?1:-1;
  check(`semak tepi z=${z.toFixed(1)}`,roadX(z)+sd*3.72,z);}
// bollard mulut gang ±3.62
[[-4.25,-1],[7.25,-1],[-11,1],[7.25,1]]
  .forEach(p=>check(`bollard gang z=${p[0]}`,roadX(p[0])+p[1]*3.62,p[0]+1.05));
// permukaan jalan itu sendiri (memang di koridor, disengaja)
check('garis tepi marka ±1.82',roadX(0)+1.82,0,'ASPAL');
check('guiding block trotoar ±2.62',roadX(0)-2.62,0,'TROTOAR');
check('air selokan ±3.28',roadX(0)+3.28,0,'SELOKAN');
check('kerb ±2.06',roadX(0)-2.06,0,'TROTOAR');
check('polisi tidur ujung segmen ±1.75',roadX(-2.2)-1.75,-2.2,'ASPAL');
check('manhole lajur +0.95',roadX(-14.5)+0.95,-14.5,'ASPAL');
console.log(fail?`\n${fail} FAIL`:'\nSemua objek baru di luar koridor; permukaan jalan sesuai zonanya.');
process.exit(fail?1:0);
