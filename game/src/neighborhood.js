// Warung Senja v7 — kampung kota Indonesia: 14 rumah warga + rumah kita + warung,
// lapangan, kebun/pekarangan, gang, dan jarak antar-rumah yang hidup.
// LAYOUT DULU (Gun): terrain + kavling jelas + jalan berkelok + trotoar +
// selokan + taman kecil, BARU rumah dibangun di atas kavling masing-masing
// menghadap jalan. Tidak ada rumah di tengah jalan / di gunung.
// LAYOUT = data zona (kavling) agar rumah berikutnya tinggal ditambah:
// tiap kavling {id, side, x,z (pusat), w,d, face (+1 menghadap timur/-1 barat),
// type}. Jalan: centerline xc(z) melengkung; rumah kita + warung sembako +
// 4 rumah NPC (tukang, penjahit, ojek, guru) + kavling kosong berumput.
// Rumah kita: tangga DI DALAM, pintu kamar + pintu balkon lantai 2.
(function(){
'use strict';
const T=window.WS_TEX;
let sceneRef=null;
const _geoCache=new Map(),_stdCache=new Map();
function _boxGeo(w,h,d){const k=`b${w},${h},${d}`;if(!_geoCache.has(k))_geoCache.set(k,new THREE.BoxGeometry(w,h,d));return _geoCache.get(k);}
function _cylGeo(rt,rb,h,seg){const k=`c${rt},${rb},${h},${seg}`;if(!_geoCache.has(k))_geoCache.set(k,new THREE.CylinderGeometry(rt,rb,h,seg));return _geoCache.get(k);}
function box(w,h,d,mat,x,y,z,parent,cast=true,recv=true){
  const m=new THREE.Mesh(_boxGeo(w,h,d),mat);
  m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=recv;(parent||sceneRef).add(m);return m;}
function cyl(rt,rb,h,mat,x,y,z,parent,seg=18){
  const m=new THREE.Mesh(_cylGeo(rt,rb,h,seg),mat);
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;(parent||sceneRef).add(m);return m;}
const std=(c,r,m)=>{const k=`${c},${r},${m}`;if(!_stdCache.has(k))_stdCache.set(k,new THREE.MeshStandardMaterial({color:c,roughness:r===undefined?0.85:r,metalness:m||0}));return _stdCache.get(k);};
// ---- LAYOUT DATA (terrain/kavling dulu, rumah menyusul) ----
const roadX=z=>10.7+1.15*Math.sin((z-2.6)*0.145);          // jalan berkelok
const roadYaw=z=>Math.atan(1.15*0.145*Math.cos((z-2.6)*0.145));
const LAYOUT=[
 {id:'kita',   type:'rumah-kita', side:'W',x:3.4,z:1.65,w:8.6,d:10.6,face:1},
 {id:'tukang', type:'npc-tukang', side:'W',x:3.4,z:-8.6,w:8.2,d:7.6,face:1},
 {id:'penjahit',type:'npc-penjahit',side:'W',x:3.6,z:11.6,w:8.2,d:7.6,face:1},
 {id:'warung', type:'warung-sembako',side:'E',x:17.6,z:2.6,w:6.4,d:7.2,face:-1},
 {id:'ojek',   type:'npc-ojek',   side:'E',x:17.0,z:-5.6,w:7.6,d:7.4,face:-1},
 {id:'guru',   type:'npc-guru',   side:'E',x:19.4,z:11.2,w:7.6,d:7.8,face:-1,setback:1.2},
 // v7: lapangan + kebun memberi napas antar-rumah (bukan deret kotak rapat)
 {id:'lapangan',type:'lapangan',side:'W',x:0.5,z:-18.7,w:11.0,d:10.4,face:1},
 {id:'kebun-timur',type:'kebun',side:'E',x:17.0,z:-13.8,w:7.6,d:7.2,face:-1},
 {id:'kosong-w2',type:'kavling-kosong',side:'W',x:3.6,z:16.5,w:8.2,d:1.8,face:1},
 {id:'kosong-e2',type:'kavling-kosong',side:'E',x:17.4,z:15.8,w:7.2,d:1.0,face:-1},
 // 10 rumah warga tambahan: ujung jalan utama + baris belakang lewat gang
 {id:'warga-w-utara',type:'resident',side:'W',x:3.2,z:-28.6,w:8.4,d:7.4,face:1,setback:0.55},
 {id:'warga-w-selatan1',type:'resident',side:'W',x:3.9,z:21.2,w:7.8,d:7.2,face:1,setback:-0.25},
 {id:'warga-w-selatan2',type:'resident',side:'W',x:3.1,z:29.8,w:8.6,d:7.6,face:1,setback:0.8},
 {id:'warga-e-utara',type:'resident',side:'E',x:17.5,z:-22.6,w:7.4,d:7.4,face:-1,setback:0.35},
 {id:'warga-e-selatan1',type:'resident',side:'E',x:19.0,z:20.2,w:7.8,d:7.4,face:-1,setback:0.55},
 {id:'warga-e-selatan2',type:'resident',side:'E',x:17.4,z:28.8,w:7.4,d:7.6,face:-1,setback:0.65},
 {id:'warga-w-belakang1',type:'resident',side:'W',x:-8.0,z:-8.6,w:8.0,d:7.6,face:1,setback:0.2},
 {id:'warga-w-belakang2',type:'resident',side:'W',x:-8.2,z:11.6,w:7.8,d:7.6,face:1,setback:-0.2},
 {id:'warga-e-belakang1',type:'resident',side:'E',x:27.8,z:-5.6,w:8.0,d:7.4,face:-1,setback:0.45},
 {id:'warga-e-belakang2',type:'resident',side:'E',x:28.0,z:11.2,w:7.8,d:7.8,face:-1,setback:-0.15},
];
let shadowTex=null;
function contactShadow(x,z,w,d,op){
  if(!shadowTex){shadowTex=T.tex(T.softCircle());shadowTex.wrapS=shadowTex.wrapT=THREE.ClampToEdgeWrapping;}
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),
    new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:op||0.34,color:0x140a04,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.set(x,0.045,z);m.renderOrder=1;sceneRef.add(m);return m;}
function ribbon(offset,width,y,mat,z0,z1,uvScale){
  // flat strip following the curved road centerline
  const pts=[],uvs=[],idx=[];let n=0;
  for(let z=z0;z<=z1;z+=0.8){
    const cx=roadX(z),yaw=roadYaw(z),nx=Math.cos(yaw),nz=-Math.sin(yaw);
    const ox=cx+nx*offset,oz=z+nz*offset;
    pts.push(ox-nx*width/2,y,oz-nz*width/2, ox+nx*width/2,y,oz+nz*width/2);
    uvs.push(0,z*(uvScale||0.33),1,z*(uvScale||0.33));
    if(n>0){const a=(n-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}n++;}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.receiveShadow=true;sceneRef.add(m);return m;}
// Batas kavling hadap jalan: offset normal persis 3.55 dari centerline
// (di luar selokan 3.45), mengikuti lengkung jalan titik demi titik.
// Ubin teras/pelataran berhenti DI SINI, tidak masuk trotoar/selokan/aspal.
const BOUND=3.55;
function boundaryPt(face,z){const yaw=roadYaw(z),off=-face*BOUND;
  return [roadX(z)+Math.cos(yaw)*off, z-Math.sin(yaw)*off];}
function frontLimit(face,z0,z1){ // x terjauh ke jalan yang masih di kavling
  let lim=face>0?1e9:-1e9;
  for(let z=z0;z<=z1;z+=0.2){const bx=boundaryPt(face,z)[0];
    lim=face>0?Math.min(lim,bx):Math.max(lim,bx);}
  return lim;}
function clampFront(face,x,z0,z1,margin){const lim=frontLimit(face,z0,z1)-face*(margin||0);
  return face>0?Math.min(x,lim):Math.max(x,lim);}
// permukaan tanah terpotong kurva: tepi belakang lurus, tepi depan
// mengikuti batas kavling persis (tidak tumpang tindih permukaan jalan)
function clippedSurface(face,backX,z0,z1,y,mat,uvS){
  const pts=[],uvs=[],idx=[];let n=0;
  for(let z=z0;z<=z1+0.001;z+=0.4){
    let [fx,fz]=boundaryPt(face,z);
    fx=face>0?Math.max(fx,backX):Math.min(fx,backX); // degenerat bila batas di belakang
    pts.push(backX,y,z, fx,y,fz);
    uvs.push(backX*(uvS||0.55),z*(uvS||0.55),fx*(uvS||0.55),fz*(uvS||0.55));
    if(n>0){const a=(n-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}n++;}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.receiveShadow=true;sceneRef.add(m);return m;}
function treeReal(x,z,s){
  const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s||1);sceneRef.add(g);
  const trunk=cyl(0.09,0.17,1.9,T.woodDark(1,2),0,0.95,0,g,10);trunk.rotation.z=0.05;
  [[0.35,1.9,0.1,0.7],[-0.3,2.05,-0.08,-0.65],[0.05,2.2,0.3,0.2]].forEach(b=>{
    const br=cyl(0.035,0.06,0.95,T.woodDark(1,1),b[0],b[1],b[2],g,8);
    br.rotation.z=b[3];br.rotation.x=b[2]*1.4;});
  const r=T.rng((x*37+z*17)|0);
  for(let i=0;i<6;i++){
    const blob=new THREE.Mesh(new THREE.IcosahedronGeometry(0.78-i*0.07,2),T.leaf());
    const pos=blob.geometry.attributes.position;
    for(let v=0;v<pos.count;v++)pos.setXYZ(v,
      pos.getX(v)*(1+(r()-0.5)*0.4),pos.getY(v)*0.82*(1+(r()-0.5)*0.35),pos.getZ(v)*(1+(r()-0.5)*0.4));
    blob.geometry.computeVertexNormals();
    blob.position.set((r()-0.5)*0.9,2.45+i*0.34,(r()-0.5)*0.9);
    blob.castShadow=true;blob.receiveShadow=true;g.add(blob);}
  contactShadow(x,z,2.6*(s||1),2.6*(s||1),0.3);
  return g;}
function motor(x,z,ry,color){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;sceneRef.add(g);
  const paint=new THREE.MeshPhysicalMaterial({color:color,roughness:0.28,clearcoat:0.8,metalness:0.25});
  [-0.52,0.55].forEach(dz=>{
    const wheel=new THREE.Mesh(new THREE.TorusGeometry(0.27,0.075,12,24),std(0x1c1a18,0.95));
    wheel.position.set(0,0.29,dz);wheel.castShadow=true;g.add(wheel);
    const hub=cyl(0.09,0.09,0.09,T.steel(),0,0.29,dz,g,14);hub.rotation.z=Math.PI/2;
    for(let i=0;i<5;i++){const sp=box(0.035,0.46,0.035,T.steel(),0,0.29,dz,g,false,false);
      sp.rotation.x=i*Math.PI/5;}});
  const bodyM=box(0.34,0.34,1.05,paint,0,0.58,0.02,g);bodyM.rotation.x=0.06;
  const nose=box(0.3,0.42,0.34,paint,0,0.72,0.58,g);nose.rotation.x=-0.35;
  const seat=box(0.34,0.13,0.78,std(0x2c2420,0.85),0,0.82,-0.18,g);seat.rotation.x=0.05;
  const floor=box(0.4,0.07,0.5,std(0x33302c,0.9),0,0.34,0.28,g);
  const stem=cyl(0.035,0.035,0.55,T.steel(),0,0.95,0.62,g,10);stem.rotation.x=0.35;
  const bar=cyl(0.028,0.028,0.62,T.steel(),0,1.18,0.52,g,10);bar.rotation.z=Math.PI/2;
  [-0.34,0.34].forEach(dx=>{
    cyl(0.03,0.03,0.16,std(0x1c1a18,0.9),dx,1.18,0.52,g,8).rotation.z=Math.PI/2;
    const mir=cyl(0.015,0.015,0.24,T.steel(),dx*0.8,1.3,0.52,g,8);mir.rotation.z=dx>0?-0.4:0.4;
    const glass=box(0.16,0.11,0.03,new THREE.MeshStandardMaterial({color:0xbfd4da,roughness:0.1,metalness:0.7}),dx,1.44,0.52,g,false,false);});
  const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.085,16,12),
    new THREE.MeshStandardMaterial({color:0xfff2d0,emissive:0xffd98a,emissiveIntensity:1.4,roughness:0.25}));
  lamp.position.set(0,0.92,0.78);g.add(lamp);
  const exhaust=cyl(0.055,0.065,0.62,T.steel(),0.2,0.34,-0.35,g,12);exhaust.rotation.x=Math.PI/2-0.12;
  box(0.3,0.2,0.06,std(0xe8e2d0,0.6),0,0.62,-0.62,g); // plat nomor
  const stand=cyl(0.02,0.02,0.42,T.iron(),-0.2,0.2,-0.05,g,8);stand.rotation.z=0.55;
  g.rotation.z=0.045; // lean on stand
  contactShadow(x,z,1.5,2.0,0.36);
  return g;}

function roofPrism(cx,cz,w,d,eaveY,ridgeY,mat,parent){
  // pelana roof: ridge along z, two sloped slabs + gable triangles
  const g=new THREE.Group();(parent||sceneRef).add(g);
  const slopeLen=Math.hypot(w/2,ridgeY-eaveY)+0.35;
  const ang=Math.atan2(ridgeY-eaveY,w/2);
  [-1,1].forEach(s=>{
    const slab=box(slopeLen,0.12,d+0.7,mat,cx+s*w/4,(eaveY+ridgeY)/2+0.05,cz,g);
    slab.rotation.z=-s*ang;
    const lis=box(0.09,0.3,d+0.75,T.woodDark(2,1),cx+s*(w/2+0.28),eaveY-0.08,cz,g);});
  const ridge=cyl(0.14,0.14,d+0.7,mat,cx,ridgeY+0.10,cz,g,12);ridge.rotation.x=Math.PI/2;
  [-1,1].forEach(s=>{
    const shape=new THREE.Shape();
    shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,ridgeY-eaveY);shape.closePath();
    const tri=new THREE.Mesh(new THREE.ShapeGeometry(shape),T.pastel(501,'#e3d3ae',3,1));
    tri.position.set(cx,eaveY,cz+s*d/2);if(s<0)tri.rotation.y=Math.PI;
    tri.castShadow=true;tri.receiveShadow=true;g.add(tri);});
  return g;
}
function nakoWindow(x,y,z,ry,lit,w=0.95,h=1.25){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;sceneRef.add(g);
  const frame=T.woodDark(1,1);
  box(w+0.14,h+0.14,0.09,frame,0,0,0,g);
  const glassMat=lit?new THREE.MeshStandardMaterial({color:0x7a5226,emissive:0xffa63e,emissiveIntensity:1.5,roughness:0.35})
    :new THREE.MeshStandardMaterial({color:0x33424c,roughness:0.14,metalness:0.45});
  box(w,h,0.05,glassMat,0,0,0.035,g,false,false);
  for(let i=0;i<5;i++){const slat=box(w,0.045,0.03,frame,0,-h/2+0.14+i*(h-0.28)/4,0.075,g,false,false);
    slat.rotation.x=0.5;}
  box(0.05,h,0.04,frame,0,0,0.07,g,false,false);
  [-1,1].forEach(sd=>{ // gorden sisi berlipat
    const cg=new THREE.PlaneGeometry(w*0.3,h*0.96,8,4),cp=cg.attributes.position;
    for(let v=0;v<cp.count;v++)cp.setZ(v,Math.sin(cp.getX(v)*46)*0.028);
    cg.computeVertexNormals();
    const cur=new THREE.Mesh(cg,T.curtain());
    cur.position.set(sd*w*0.34,0,0.085);cur.castShadow=false;g.add(cur);});
  box(w+0.3,0.09,0.2,T.pastel(607,'#d8c6a4',2,1),0,-h/2-0.1,0.05,g); // ambang jendela
  return g;
}
function potPlant(x,z,s=1,parent){
  const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);(parent||sceneRef).add(g);
  cyl(0.24,0.18,0.38,T.ceramic(601,'#9a5a3e','#e8d5ae'),0,0.19,0,g,16);
  const r=T.rng(x*100+z*10|0);
  for(let i=0;i<4;i++){const leaf=new THREE.Mesh(new THREE.IcosahedronGeometry(0.30-i*0.035,1),T.leaf());
    leaf.position.set((r()-0.5)*0.3,0.55+i*0.2,(r()-0.5)*0.3);leaf.castShadow=true;g.add(leaf);}
  return g;
}
function fenceRun(x,z0,z1,gateZ0,gateZ1){
  // low brick wall + iron railing, with a gate gap
  const brick=T.pastel(503,'#b08a6a',4,1),iron=std(0x2e3436,0.5,0.7);
  const segs=[[z0,gateZ0],[gateZ1,z1]];
  segs.forEach(sg=>{
    const len=sg[1]-sg[0],zc=(sg[0]+sg[1])/2;if(len<=0.1)return;
    box(0.18,0.55,len,brick,x,0.275,zc);
    box(0.24,0.08,len,T.pastel(505,'#d8c6a4',4,1),x,0.59,zc);
    const n=Math.floor(len/0.28);
    for(let i=0;i<=n;i++)cyl(0.02,0.02,0.85,iron,x,1.05,sg[0]+i*0.28,sceneRef,8);
    const rail=cyl(0.03,0.03,len,iron,x,1.48,zc,sceneRef,10);rail.rotation.x=Math.PI/2;
  });
  [gateZ0,gateZ1].forEach(z=>{box(0.34,1.75,0.34,brick,x,0.875,z);
    box(0.44,0.12,0.44,T.roof(1,1),x,1.81,z);});
  // gate swung open inward
  const gate=new THREE.Group();gate.position.set(x,0,gateZ0);gate.rotation.y=-1.85;sceneRef.add(gate);
  const gw=gateZ1-gateZ0;
  for(let i=0;i<5;i++)cyl(0.02,0.02,1.25,iron,0,0.85,i*(gw/4),gate,8);
  [0.32,1.42].forEach(y=>{const r2=cyl(0.028,0.028,gw,iron,0,y,gw/2,gate,8);r2.rotation.x=Math.PI/2;});
  return gate;
}

function build(scene){
  sceneRef=scene;
  const refs={};
  const r=T.rng(777);

  // ---------- TERRAIN / LAYOUT KOTA (dibangun dulu, rumah menyusul) ----------
  // tanah datar perkotaan: base beton-rumput redup seluas blok
  const base=new THREE.Mesh(new THREE.PlaneGeometry(120,105),T.ground(34,30));
  base.rotation.x=-Math.PI/2;base.position.set(10,-0.04,1);base.receiveShadow=true;scene.add(base);
  // kavling: petak tanah jelas per zona (halaman paving/rumput + batas)
  LAYOUT.forEach(k=>{
    const empty=k.type==='kavling-kosong'||k.type==='lapangan'||k.type==='kebun';
    const lotMat=empty?T.ground(4,4):T.terasTile(1,1); // ubin krem-terakota, beda dari trotoar
    const frontD=Math.abs(k.x+k.face*k.w/2-roadX(k.z));
    const roadFacing=frontD<7; // baris belakang menghadap gang, bukan jalan utama
    if(roadFacing){
      clippedSurface(k.face,k.x-k.face*k.w/2,k.z-k.d/2,k.z+k.d/2,0.012,lotMat);
    }else{
      const lot=new THREE.Mesh(new THREE.PlaneGeometry(k.w,k.d),lotMat);
      lot.rotation.x=-Math.PI/2;lot.position.set(k.x,0.012,k.z);
      lot.receiveShadow=true;scene.add(lot);}
    // batas kavling: garis beton tipis; tepi depan mengikuti kurva batas
    const edge=T.pastel(603,'#c9bda2',3,1);
    box(0.14,0.09,k.d,edge,k.x-k.face*k.w/2,0.045,k.z,scene,false); // belakang
    [-k.d/2,k.d/2].forEach(dz=>{ // sisi: dari belakang sampai batas kurva
      const fx=roadFacing?boundaryPt(k.face,k.z+dz)[0]:k.x+k.face*k.w/2;
      const bx=k.x-k.face*k.w/2,len=Math.abs(fx-bx);
      box(len,0.09,0.14,edge,(fx+bx)/2,0.045,k.z+dz,scene,false);});
    if(roadFacing){ // depan: segmen beton mengikuti lengkung batas kavling
      for(let z=k.z-k.d/2;z<k.z+k.d/2;z+=0.8){
        const [ax,az]=boundaryPt(k.face,z),[bx2,bz]=boundaryPt(k.face,Math.min(z+0.8,k.z+k.d/2));
        const seg=box(0.14,0.09,Math.hypot(bx2-ax,bz-az)+0.05,edge,(ax+bx2)/2,0.045,(az+bz)/2,scene,false);
        seg.rotation.y=Math.atan2(bx2-ax,bz-az);}
    }else box(0.14,0.09,k.d,edge,k.x+k.face*k.w/2,0.045,k.z,scene,false);
    if(k.type==='kavling-kosong'){ // kavling kosong berumput: semak + pohon + papan dijual
      for(let i=0;i<7;i++)potPlant(k.x+(r()-0.5)*(k.w-1.6),k.z+(r()-0.5)*(k.d-1.6),0.8+r()*0.7);
      treeReal(k.x-k.face*1.8,k.z+1.4,1.05);
      const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.15,0.62),
        T.label('KAVLING DIJUAL','#f6ead2','#37503f'));
      const sx=k.x+k.face*(k.w/2-0.35);
      sign.position.set(sx,1.05,k.z);sign.rotation.y=k.face>0?Math.PI/2:-Math.PI/2;
      scene.add(sign);
      cyl(0.035,0.035,1.05,T.woodDark(1,1),sx,0.52,k.z,scene,8);
    }
  });
  // jalan BERKELOK + trotoar + kerb + selokan kedua sisi (v7.3 perbagus)
  ribbon(0,4.0,0.02,T.roadAsphalt(),-36,38,0.22);            // aspal: jejak ban+tambalan+debu tepi
  ribbon(-2.62,1.15,0.035,T.paving(1,1),-36,38,0.5);
  ribbon(2.62,1.15,0.035,T.paving(1,1),-36,38,0.5);
  // guiding block trotoar: strip kuning redup aus di tengah trotoar
  ribbon(-2.62,0.2,0.042,std(0xa8894a,0.92),-36,38,0.5);
  ribbon(2.62,0.2,0.042,std(0xa8894a,0.92),-36,38,0.5);
  ribbon(-2.06,0.22,0.07,T.kerbPaint(),-36,38,0.42);         // kerb cat hitam-putih
  ribbon(2.06,0.22,0.07,T.kerbPaint(),-36,38,0.42);
  ribbon(-3.28,0.34,0.015,std(0x3d382e,0.95),-36,38,0.5);     // selokan barat
  ribbon(3.28,0.34,0.015,std(0x3d382e,0.95),-36,38,0.5);      // selokan timur
  const drainWater=new THREE.MeshPhysicalMaterial({color:0x2e3a36,roughness:0.12,clearcoat:0.8,metalness:0.1});
  ribbon(-3.28,0.19,0.026,drainWater,-36,38,0.5);             // air selokan memantulkan senja
  ribbon(3.28,0.19,0.026,drainWater,-36,38,0.5);
  // garis tepi marka cat aus, offset persis ±1,82 mengikuti lengkung
  ribbon(-1.8,0.12,0.034,T.roadPaint(),-36,38,0.35);
  ribbon(1.8,0.12,0.034,T.roadPaint(),-36,38,0.35);
  for(let z=-35;z<37;z+=2.3){ // marka tengah putus-putus, berhenti di zebra
    if(Math.abs(z-2.6)<2.4)continue;
    const dash=box(0.14,0.014,1.15,T.roadPaint(),roadX(z),0.038,z,scene,false,false);
    dash.rotation.y=roadYaw(z);}
  for(let i=0;i<6;i++){ // zebra cross cat aus depan rumah kita -> warung
    box(0.48,0.014,2.5,T.roadPaint(),9.1+i*0.63,0.038,2.6,scene,false,false);} // span 8.86..12.49 = aspal 8.7..12.7
  // garis henti sebelum zebra (lajur kiri arah datang) + ramp trotoar ke zebra
  const stopLine=box(1.7,0.014,0.32,T.roadPaint(),roadX(0.55)-0.95,0.038,0.55,scene,false,false);
  stopLine.rotation.y=roadYaw(0.55);
  [-1,1].forEach(sd=>{ // ramp landai trotoar->aspal di kedua ujung zebra
    const ramp=box(0.85,0.05,1.5,T.paving(1,2),roadX(2.6)+sd*2.28,0.028,2.6,scene,false);
    ramp.rotation.z=sd*0.07;ramp.rotation.y=roadYaw(2.6);});
  // polisi tidur kampung: segmen hitam-kuning aus, rendah, melintang aspal
  [-2.2,7.6].forEach(z=>{
    for(let i=0;i<8;i++){const off=-1.75+i*0.5;
      const seg=cyl(0.075,0.075,0.48,i%2?std(0xc9a83e,0.9):std(0x2c2a27,0.95),
        roadX(z)+off,0.028,z,scene,12);
      seg.rotation.z=Math.PI/2;seg.rotation.y=roadYaw(z);seg.scale.y=1;}});
  // manhole + tambalan permukaan sesekali (di lajur, bukan tengah marka)
  [[-14.5,0.95],[12.8,-0.95],[24.5,0.9]].forEach(p=>{
    const mh=cyl(0.32,0.32,0.025,T.iron(),roadX(p[0])+p[1],0.033,p[0],scene,24);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(0.24,0.022,8,28),T.steel());
    ring.rotation.x=Math.PI/2;ring.position.set(roadX(p[0])+p[1],0.047,p[0]);scene.add(ring);});
  [[-8.5,-0.9,1.5,2.2],[17.5,0.85,1.3,1.9],[-24,0.8,1.6,2.4]].forEach(p=>{
    const patch=box(p[2],0.012,p[3],std(0x2b2926,0.97),roadX(p[0])+p[1],0.03,p[0],scene,false,false);
    patch.rotation.y=roadYaw(p[0])+(p[0]%1)*0.05;});
  // grill selokan berjeruji + lubang inlet di kerb, selang-seling sisi
  for(let z=-33;z<35;z+=4.6){
    [[3.28,z],[-3.28,z+2.3]].forEach(p=>{
      const gx=roadX(p[1])+p[0];
      box(0.44,0.03,0.84,T.iron(),gx,0.038,p[1],scene,false);
      for(let s=0;s<5;s++)box(0.36,0.018,0.07,std(0x1e1c1a,0.9),gx,0.056,p[1]-0.32+s*0.16,scene,false,false);});
    const iz=z+1.15,sd=(Math.round(z/4.6)%2)?1:-1; // inlet drainase di muka kerb
    const inlet=box(0.1,0.16,0.72,std(0x201d1a,0.95),roadX(iz)+sd*2.02,0.045,iz,scene,false,false);
    inlet.rotation.y=roadYaw(iz);}
  // semak/rumput tepi di LUAR koridor (±3,72), hindari gang & akses zebra
  const gangZ=[-11,-4.25,2.6,7.25];
  for(let z=-34;z<37;z+=3.1){
    if(gangZ.some(gz=>Math.abs(z-gz)<1.7))continue;
    const sd=(Math.round(z/3.1)%2)?1:-1,x=roadX(z)+sd*3.72;
    const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(0.34,1),T.leaf());
    bush.position.set(x,0.3,z);bush.scale.y=0.78;bush.castShadow=true;scene.add(bush);
    for(let t=0;t<3;t++){const tuft=new THREE.Mesh(new THREE.ConeGeometry(0.13,0.42,7),
      std(0x5d7042,1));tuft.position.set(x+(t-1)*0.3,0.2,z+(t%2?0.34:-0.3));
      tuft.rotation.z=(t-1)*0.24;scene.add(tuft);}}
  clippedSurface(1,7.0,-3.55,6.85,0.025,T.terasTile(1,1)); // pelataran kita berhenti di batas kavling

  // ---------- OUR HOUSE: two storeys, pastel plaster, pelana tile roof ----------
  const facade=T.pastel(511,'#e8d9b4',5,3);       // warm cream pastel
  const facade2=T.pastel(513,'#dfe3c8',5,2);      // pale green upper floor
  const trim=T.pastel(515,'#b26a4a',3,1);
  // east facade (faces street) ground + upper, door opening z[2.05,3.15]
  box(0.16,4.7,5.45,facade,7.14,2.35,-0.675);            // z[-3.4,2.05]
  box(0.16,4.7,3.55,facade,7.14,2.35,4.925);             // z[3.15,6.7]
  box(0.16,2.4,1.1,facade,7.14,3.5,2.6);                 // above door
  box(14.2,1.7,10.3,facade2,0,5.5,1.65);                 // upper floor mass y[4.65,6.35]
  box(0.24,0.28,10.3,trim,7.16,4.62,1.65);               // floor band trim
  box(0.24,0.5,10.3,T.pastel(517,'#9a7a5c',5,1),7.16,0.25,1.65); // plinth
  // south facade (visible from street south end)
  box(14.2,4.7,0.16,facade,0,2.35,6.78);
  box(14.2,0.28,0.24,trim,0,4.62,6.8);
  nakoWindow(4.6,2.5,6.9,0,true);nakoWindow(0.5,2.5,6.9,0,false);nakoWindow(-3.6,2.5,6.9,0,true);
  nakoWindow(4.6,5.55,6.9,0,true,1.05,1.1);nakoWindow(0.5,5.55,6.9,0,true,1.05,1.1);nakoWindow(-3.6,5.55,6.9,0,false,1.05,1.1);
  // east windows: ground (dapur) + upper kamar lit
  nakoWindow(7.26,2.6,-1.6,Math.PI/2,true);
  nakoWindow(7.26,2.6,0.4,Math.PI/2,false);
  nakoWindow(7.26,2.6,5.2,Math.PI/2,true);
  nakoWindow(7.26,5.55,-1.8,Math.PI/2,true,1.05,1.1);
  nakoWindow(7.26,5.55,0.6,Math.PI/2,true,1.05,1.1);
  // PINTU BALKON lantai 2 (pintu beneran: panel kayu + kaca + handle)
  const balcDoor=new THREE.Group();balcDoor.position.set(7.24,4.68,5.0);scene.add(balcDoor);
  box(0.1,2.05,0.98,T.wood(1,2),0,1.02,0,balcDoor);
  box(0.05,0.95,0.68,new THREE.MeshStandardMaterial({color:0x8a6a3e,emissive:0xffa63e,emissiveIntensity:1.1,roughness:0.3}),
    0.045,1.42,0,balcDoor,false,false);
  box(0.05,0.62,0.72,T.woodDark(1,1),0.045,0.48,0,balcDoor,false,false);
  const balcKnob=new THREE.Mesh(new THREE.SphereGeometry(0.05,14,10),T.brass());
  balcKnob.position.set(0.11,1.02,0.36);balcKnob.castShadow=true;balcDoor.add(balcKnob);
  box(0.22,2.18,0.13,T.woodDark(1,1),7.2,5.74,4.44);
  box(0.22,2.18,0.13,T.woodDark(1,1),7.2,5.74,5.56);
  box(0.22,0.14,1.25,T.woodDark(1,1),7.2,6.86,5.0);
  // TANGGA DI DALAM rumah (sudut tenggara dalam, terlihat dari pintu depan):
  // anak tangga naik ke selatan -> bordes -> pintu kamar lantai 2
  const stairG=new THREE.Group();scene.add(stairG);
  for(let i=0;i<12;i++){
    const f=i/11;
    box(0.92,0.1,0.3,T.wood(1,1),6.55,0.22+f*4.25,3.75+f*2.45,stairG);
    box(0.92,0.34,0.06,T.woodDark(1,1),6.55,0.05+f*4.25,3.62+f*2.45,stairG);}
  box(1.0,0.14,1.15,T.wood(1,1),6.55,4.58,6.45,stairG);           // bordes lantai 2
  const sRail=cyl(0.03,0.03,5.1,T.woodDark(1,1),6.02,2.85,5.0,stairG,10);
  sRail.rotation.x=Math.atan2(2.45,4.25);
  for(let i=0;i<6;i++){const f=i/5;
    cyl(0.022,0.022,0.85,T.woodDark(1,1),6.02,0.65+f*4.25,3.85+f*2.35,stairG,8);}
  // pintu kamar lantai 2 di ujung bordes (dinding selatan dalam)
  box(0.95,2.05,0.1,T.wood(1,2),6.55,5.68,6.68,stairG);
  box(0.62,0.8,0.05,new THREE.MeshStandardMaterial({color:0x8a6a3e,emissive:0xffa63e,emissiveIntensity:0.9,roughness:0.3}),
    6.55,6.05,6.61,stairG,false,false);
  const roomKnob=new THREE.Mesh(new THREE.SphereGeometry(0.05,14,10),T.brass());
  roomKnob.position.set(6.22,5.68,6.58);stairG.add(roomKnob);
  // ruang tinggal lantai 2 terlihat dari balkon: sofa + lampu + rak buku
  box(1.7,0.45,0.75,T.pastel(611,'#7d8a6a',2,1),5.6,4.95,5.0);
  box(1.7,0.65,0.2,T.pastel(611,'#7d8a6a',2,1),5.6,5.35,5.32);
  const roomLamp=new THREE.PointLight(0xffc98a,7,6,1.9);roomLamp.position.set(6.4,6.0,5.0);scene.add(roomLamp);
  contactShadow(3.4,1.65,13.5,11.5,0.30);
  // roof pelana genteng tanah liat
  roofPrism(0,1.65,15.4,11.2,6.35,8.55,T.roof(6,4));
  // toren (tandon air) on roof platform + pipe
  const torenG=new THREE.Group();torenG.position.set(4.9,7.05,5.6);scene.add(torenG);
  box(1.5,0.14,1.5,T.woodDark(1,1),0,0,0,torenG);
  [[-0.6,-0.6],[0.6,-0.6],[-0.6,0.6],[0.6,0.6]].forEach(p=>box(0.1,0.8,0.1,T.iron(),p[0],-0.42,p[1],torenG));
  const toren=cyl(0.62,0.62,1.05,std(0x2c4a6e,0.45,0.15),0,0.62,0,torenG,24);
  cyl(0.66,0.66,0.1,std(0x223c5a,0.5,0.15),0,1.18,0,torenG,24);
  const pipe=cyl(0.045,0.045,2.6,std(0xd8d2c2,0.6),5.55,5.6,5.6,scene,10);
  // TV antenna on ridge
  const ant=new THREE.Group();ant.position.set(-1.5,8.6,-0.5);scene.add(ant);
  cyl(0.03,0.03,2.4,T.iron(),0,1.2,0,ant,8);
  [2.25,1.95,1.65].forEach((y,i)=>{const bar=cyl(0.018,0.018,1.5-i*0.3,T.iron(),0,y,0,ant,8);bar.rotation.z=Math.PI/2;});
  // balcony lantai 2 east: slab, iron railing, jemuran, pots
  box(1.15,0.14,2.6,T.paving(1,2),7.75,4.68,5.0);
  const iron=std(0x2e3436,0.5,0.7);
  for(let i=0;i<=8;i++)cyl(0.02,0.02,0.85,iron,8.28,5.18,3.8+i*0.3,scene,8);
  const brail=cyl(0.032,0.032,2.6,iron,8.28,5.62,5.0,scene,10);brail.rotation.x=Math.PI/2;
  [3.72,6.28].forEach(z=>{for(let i=0;i<=3;i++)cyl(0.02,0.02,0.85,iron,7.35+i*0.31,5.18,z,scene,8);
    const sr=cyl(0.032,0.032,1.15,iron,7.75,5.62,z,scene,10);sr.rotation.z=Math.PI/2;});
  // jemuran: line + hanging clothes (wavy planes)
  const jemur=new THREE.Group();scene.add(jemur);refs.jemuran=[];
  const line=cyl(0.012,0.012,2.3,iron,8.05,6.05,5.0,jemur,6);line.rotation.x=Math.PI/2;
  const clothCols=[0xc96a5a,0x7d9ab8,0xe8dcc0,0x8aa87d,0xd9a441];
  clothCols.forEach((col,i)=>{
    const geo=new THREE.PlaneGeometry(0.42,0.55,8,8),pos=geo.attributes.position;
    for(let v=0;v<pos.count;v++)pos.setZ(v,Math.sin(pos.getX(v)*14)*0.045*(0.5-pos.getY(v)));
    geo.computeVertexNormals();
    const cloth=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:col,roughness:0.95,side:THREE.DoubleSide}));
    cloth.position.set(8.05,5.76,4.15+i*0.44);cloth.rotation.y=Math.PI/2;cloth.castShadow=true;
    jemur.add(cloth);refs.jemuran.push(cloth);});
  potPlant(7.9,6.05,0.75).position.y=4.75;
  // (v6: tangga TIDAK di depan lagi — tangga di dalam rumah, lihat stairG)
  // talang + pipa turun fasad (detail nyata)
  const gutter=cyl(0.07,0.07,10.6,std(0x8d9296,0.5,0.6),7.55,6.32,1.65,scene,10);
  gutter.rotation.x=Math.PI/2;
  cyl(0.045,0.045,6.2,std(0xd8d2c2,0.6),7.5,3.15,6.45,scene,10);
  cyl(0.045,0.045,6.2,std(0xd8d2c2,0.6),7.5,3.15,-3.15,scene,10);
  // teras: canopy over door, lamp, house number, meteran, AC unit, pots, sandals
  const canopy=box(1.5,0.09,2.0,T.roof(2,1),7.85,2.78,2.6);canopy.rotation.z=-0.28;
  [-1,1].forEach(s=>{const post=cyl(0.045,0.045,2.45,T.woodDark(1,1),7.42,1.22,2.6+s*0.88,scene,10);}); // tiang rapat fasad, bukan di trotoar
  const terasLamp=new THREE.PointLight(0xffc98a,9,7,1.9);terasLamp.position.set(7.9,2.55,2.6);scene.add(terasLamp);
  const lampBulb=new THREE.Mesh(new THREE.SphereGeometry(0.075,14,10),
    new THREE.MeshStandardMaterial({color:0xffd9a0,emissive:0xffb45e,emissiveIntensity:2.4,roughness:0.3}));
  lampBulb.position.set(7.45,2.62,2.6);scene.add(lampBulb);
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(0.42,0.3),T.label('No. 12','#37503f','#f6ead2'));
  plate.position.set(7.24,1.95,3.55);plate.rotation.y=Math.PI/2;scene.add(plate);
  box(0.14,0.42,0.3,std(0xd8d2c2,0.6),7.28,1.7,1.55); // meteran listrik
  box(0.34,0.62,0.85,std(0xc9c4b8,0.55,0.3),7.42,3.6,4.4); // AC outdoor
  const acFan=cyl(0.24,0.24,0.04,std(0x8d9296,0.5,0.5),7.62,3.6,4.4,scene,20);acFan.rotation.z=Math.PI/2;
  potPlant(7.4,1.45,1);potPlant(7.42,3.85,0.85);potPlant(7.38,-0.6,1.1);potPlant(7.45,6.15,0.9);
  // sandals by the door
  [-0.14,0.14].forEach(dz=>{const s=box(0.3,0.035,0.11,std(0x37503f,0.9),7.32,0.04,2.6+dz);
    s.rotation.y=dz*1.4;});
  // fence + gate east yard
  // tanpa pagar depan: fasad langsung ke trotoar, pagar lurus akan memotong jalan berkelok

  // ---------- DOOR (animated) ----------
  const doorPivot=new THREE.Group();doorPivot.position.set(7.08,0,2.08);scene.add(doorPivot);
  const doorMat=T.wood(1,2);
  const doorPanel=box(0.09,2.28,1.04,doorMat,0,1.14,0.52,doorPivot);
  // nako glass upper half + frame bars
  const dGlass=box(0.05,0.85,0.8,new THREE.MeshStandardMaterial({color:0x8a6a3e,emissive:0xffa63e,emissiveIntensity:0.85,roughness:0.3}),
    0.03,1.72,0.52,doorPivot,false,false);
  for(let i=0;i<4;i++){const slat=box(0.04,0.04,0.8,T.woodDark(1,1),0.07,1.42+i*0.2,0.52,doorPivot,false,false);slat.rotation.z=0.5;}
  box(0.05,0.75,0.84,T.woodDark(1,1),0.045,0.55,0.52,doorPivot,false,false);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(0.055,14,10),T.brass());
  knob.position.set(0.1,1.05,0.92);knob.castShadow=true;doorPivot.add(knob);
  const knob2=knob.clone();knob2.position.x=-0.1;doorPivot.add(knob2);
  // door frame
  box(0.3,2.42,0.14,T.woodDark(1,1),7.08,1.21,2.02);
  box(0.3,2.42,0.14,T.woodDark(1,1),7.08,1.21,3.18);
  box(0.3,0.14,1.3,T.woodDark(1,1),7.08,2.42,2.6);
  box(0.42,0.09,1.5,T.terasTile(1,1),7.28,0.045,2.6); // threshold step di kavling
  refs.doorPivot=doorPivot;refs.doorAngle=0;refs.doorTarget=0;

  // ---------- WARUNG SEMBAKO: one storey, wide, different shape ----------
  const warung=new THREE.Group();warung.position.x=1.0;scene.add(warung);refs.warung=warung; // geser timur: etalase keluar koridor jalan
  const wWall=T.pastel(521,'#a9cfc2',5,2),wTrim=T.pastel(523,'#2e6a4a',3,1);
  // main mass x[13.8,19.4] z[-0.6,5.8] h3.3, front opening z[0.7,4.5]
  box(5.6,3.3,1.3,wWall,16.6,1.65,0.05,warung);          // south segment z[-0.6,0.7]
  box(5.6,3.3,1.3,wWall,16.6,1.65,5.15,warung);          // north segment z[4.5,5.8]
  box(5.6,0.85,3.8,wWall,16.6,2.875,2.6,warung);         // lintel above opening
  box(0.2,3.3,6.4,wWall,19.35,1.65,2.6,warung);          // back wall
  box(5.6,3.3,0.18,wWall,16.6,1.65,-0.62,warung);
  box(5.6,3.3,0.18,wWall,16.6,1.65,5.82,warung);
  box(0.22,0.4,6.4,wTrim,13.82,0.2,2.6,warung);          // green plinth band
  // interior back shelves wall (dark warm) + floor
  box(0.15,2.6,3.8,T.woodDark(3,2),16.9,1.3,2.6,warung);
  const wFloor=new THREE.Mesh(new THREE.PlaneGeometry(5.8,6.6),T.tileCracked(4,4));
  wFloor.rotation.x=-Math.PI/2;wFloor.position.set(16.6,0.03,2.6);wFloor.receiveShadow=true;warung.add(wFloor);
  // low pelana roof (seng/genteng mix, shallower than house) + teras canopy
  roofPrism(16.6,2.6,6.6,7.4,3.3,4.35,T.roof(5,4),warung);
  const wCanopy=box(1.7,0.08,6.2,std(0x7d8a84,0.55,0.6),13.35,3.02,2.6,warung);
  wCanopy.rotation.z=0.30;
  [-2.7,2.7].forEach(dz=>cyl(0.05,0.05,2.75,T.iron(),13.8,1.37,2.6+dz,warung,10)); // tiang kanopi di pekarangan, bukan aspal
  // banner across facade
  const banner=new THREE.Mesh(new THREE.PlaneGeometry(5.9,1.05),T.banner());
  banner.position.set(13.68,3.62,2.6);banner.rotation.y=-Math.PI/2;banner.castShadow=true;warung.add(banner);
  refs.banner=banner;
  // bright warung lamp
  const wLamp=new THREE.PointLight(0xffe2b0,20,11,1.8);wLamp.position.set(13.4,2.7,2.6);scene.add(wLamp);
  const wBulb=new THREE.Mesh(new THREE.SphereGeometry(0.09,14,10),
    new THREE.MeshStandardMaterial({color:0xfff2d0,emissive:0xffd98a,emissiveIntensity:3,roughness:0.3}));
  wBulb.position.set(13.35,2.78,2.6);warung.add(wBulb);
  cyl(0.015,0.015,0.5,T.iron(),13.35,3.05,2.6,warung,8);

  // back shelves: rows of generic goods (mie/bumbu/minyak/gula boxes+bottles)
  const goodsCols=[0xc94f38,0xe0a83e,0x5d8a4e,0x4a7ab8,0xe8e2d0,0x9a5a8a,0xd97a2e,0x3e8a7a];
  [0.75,1.35,1.95].forEach(sy=>{
    box(0.42,0.06,3.5,T.wood(2,1),16.55,sy,2.6,warung);
    for(let i=0;i<13;i++){
      const gz=1.0+i*0.27,col=goodsCols[(i+((sy*10)|0))%8];
      if(i%3===2){cyl(0.075,0.075,0.34,std(col,0.35),16.55,sy+0.2,gz,warung,12);
        cyl(0.04,0.04,0.09,std(0xe8dcc0,0.6),16.55,sy+0.41,gz,warung,10);}
      else box(0.26,0.36,0.2,std(col,0.8),16.55,sy+0.21,gz,warung);
    }});
  // side shelf inside opening north
  [0.8,1.4].forEach(sy=>{box(1.8,0.06,0.4,T.wood(2,1),15.2,sy,4.32,warung);
    for(let i=0;i<6;i++)box(0.22,0.32,0.26,std(goodsCols[(i+3)%8],0.8),14.5+i*0.3,sy+0.19,4.32,warung);});

  // etalase kaca counter (front, owner behind it)
  const etalase=new THREE.Group();etalase.position.set(13.85,0,2.6);warung.add(etalase);
  box(0.85,0.12,3.1,T.woodDark(2,1),0,0.06,0,etalase);
  box(0.85,0.08,3.1,T.wood(2,1),0,1.06,0,etalase);
  [-1.52,1.52].forEach(dz=>box(0.85,1.0,0.07,T.woodDark(1,1),0,0.56,dz,etalase));
  const glassMat=new THREE.MeshStandardMaterial({color:0xcfe0da,transparent:true,opacity:0.22,roughness:0.08,metalness:0.25});
  const eGlass=box(0.04,0.88,3.0,glassMat,-0.41,0.58,0,etalase,false,false);
  [0.38,0.72].forEach(sy=>{box(0.72,0.04,2.95,T.woodLight(2,1),0,sy,0,etalase);
    for(let i=0;i<11;i++){const gz=-1.32+i*0.27;
      box(0.3,0.2,0.19,std(goodsCols[(i+((sy*10)|0))%8],0.75),(r()-0.5)*0.15,sy+0.12,gz,etalase);}});
  // candy jars + scale on etalase top
  [-1.15,-0.75,1.2].forEach((dz,i)=>{
    cyl(0.14,0.14,0.3,glassMat,0.05,1.26,dz,etalase,16).castShadow=false;
    cyl(0.12,0.12,0.2,std(goodsCols[i*2],0.6),0.05,1.21,dz,etalase,14);
    cyl(0.15,0.15,0.045,std(0xb23a2c,0.6),0.05,1.435,dz,etalase,16);});
  const scaleG=new THREE.Group();scaleG.position.set(0,1.10,0.55);etalase.add(scaleG);
  box(0.42,0.3,0.42,std(0x37503f,0.5,0.4),0,0.15,0,scaleG);
  const dial=cyl(0.16,0.16,0.05,std(0xf0e8d2,0.4),-0.2,0.34,0,scaleG,20);dial.rotation.z=Math.PI/2;
  box(0.5,0.04,0.5,T.steel(),0,0.52,0,scaleG);
  cyl(0.05,0.07,0.2,T.steel(),0,0.4,0,scaleG,12);

  // rentengan sachet strips hanging from canopy edge
  refs.rentengan=[];
  [-1.9,-1.25,-0.6,0.75,1.4,2.05].forEach((dz,si)=>{
    const strip=new THREE.Group();strip.position.set(12.92,2.72,2.6+dz);warung.add(strip);
    for(let i=0;i<7;i++){
      const sachet=box(0.03,0.17,0.24,std(goodsCols[(si+i)%8],0.65),0,-0.12-i*0.185,0,strip);
      sachet.rotation.x=(r()-0.5)*0.14;}
    refs.rentengan.push(strip);});
  // galon row (blue water gallons)
  for(let i=0;i<4;i++){
    const gz=4.85+i*0.0, gx=13.75, gzz=4.55+i*0.42;
    const galon=cyl(0.19,0.20,0.52,new THREE.MeshStandardMaterial({color:0x7ab8d9,transparent:true,opacity:0.75,roughness:0.25}),
      gx,0.26,gzz,warung,18);
    cyl(0.07,0.13,0.16,std(0x4a8ab8,0.4),gx,0.60,gzz,warung,14);
    cyl(0.075,0.075,0.07,std(0x2e6a9a,0.5),gx,0.71,gzz,warung,12);}
  // LPG 3kg hijau row
  for(let i=0;i<4;i++){
    const gz=-0.25+i*0.44;
    cyl(0.17,0.18,0.42,std(0x3e9a4e,0.45,0.3),13.75,0.21,gz,warung,18);
    const dome=new THREE.Mesh(new THREE.SphereGeometry(0.17,18,10,0,Math.PI*2,0,Math.PI/2),std(0x358a44,0.45,0.3));
    dome.position.set(13.75,0.42,gz);dome.castShadow=true;warung.add(dome);
    cyl(0.05,0.05,0.1,T.brass(),13.75,0.62,gz,warung,10);}
  const lpgSign=new THREE.Mesh(new THREE.PlaneGeometry(0.85,0.5),T.label('GAS 3 KG','#2e7a3e','#ffffff'));
  lpgSign.position.set(13.72,1.55,0.35);lpgSign.rotation.y=-Math.PI/2;warung.add(lpgSign);
  // showcase fridge with drinks (inside front north)
  const fridge=new THREE.Group();fridge.position.set(14.35,0,4.95);fridge.rotation.y=-Math.PI/2;warung.add(fridge);
  box(0.95,1.95,0.62,std(0xe8e4da,0.4,0.2),0,0.98,0,fridge);
  box(0.8,1.55,0.05,glassMat,0,1.05,0.32,fridge,false,false);
  [0.55,1.0,1.45].forEach(sy=>{for(let i=0;i<5;i++)
    cyl(0.055,0.055,0.24,std(goodsCols[(i+((sy*10)|0))%8],0.3),-0.3+i*0.15,sy,0.18,fridge,10);});
  box(0.95,0.28,0.06,std(0x2e6a9a,0.5),0,1.82,0.32,fridge);
  // rice sack + glass rice box with price sticker
  const sack=new THREE.Mesh(new THREE.SphereGeometry(0.42,18,14),T.pastel(531,'#e8dcc0',2,2));
  sack.scale.set(1,0.78,0.85);sack.position.set(13.75,0.32,5.55);sack.castShadow=true;warung.add(sack);
  const riceBox=new THREE.Group();riceBox.position.set(13.75,0,1.15);warung.add(riceBox);
  box(0.62,0.55,0.62,T.woodDark(1,1),0,0.28,0,riceBox);
  box(0.54,0.4,0.54,glassMat,0,0.72,0,riceBox,false,false);
  box(0.5,0.26,0.5,T.rice(),0,0.65,0,riceBox);
  const price=new THREE.Mesh(new THREE.PlaneGeometry(0.4,0.24),T.label('BERAS 12rb','#f6ead2','#a83c2a'));
  price.position.set(-0.29,0.78,0);price.rotation.y=-Math.PI/2;riceBox.add(price);
  // plastic bench + crates + broom
  const bench=box(0.45,0.09,1.5,std(0x4a7ab8,0.7),13.85,0.48,5.9,warung);
  [-0.6,0.6].forEach(dz=>box(0.4,0.45,0.09,std(0x3e6a9a,0.7),13.85,0.23,5.9+dz,warung));
  box(0.55,0.4,0.55,T.wood(1,1),13.85,0.2,-0.85,warung);
  box(0.5,0.35,0.5,T.woodLight(1,1),13.9,0.58,-0.85,warung);
  const broom=cyl(0.025,0.025,1.3,T.woodLight(1,1),13.65,0.75,4.62,warung,8);broom.rotation.z=0.35;
  const broomHead=new THREE.Mesh(new THREE.ConeGeometry(0.16,0.45,10),std(0xc9a85e,1));
  broomHead.position.set(13.88,0.22,4.62);broomHead.rotation.z=0.35;broomHead.castShadow=true;warung.add(broomHead);
  potPlant(15.05,6.6,0.9);potPlant(13.85,-1.25,1); // pot warung di kavling, bukan trotoar

  // owner character behind etalase (smooth human, batik + hijab)
  const owner=window.WS_CHEF.build(scene,{x:15.45,z:2.6,rotY:Math.PI/2,scale:1.13,
    batik:true,hijab:true,noApron:true,noSpatula:true});
  refs.owner=owner;
  // shopping bag (handed over / carried home)
  const bag=new THREE.Group();bag.visible=false;scene.add(bag);
  const bagBody=box(0.34,0.42,0.24,std(0xe8dcc0,0.9),0,0,0,bag);
  box(0.36,0.1,0.26,std(0x2e6a4a,0.85),0,0.16,0,bag);
  [-0.09,0.09].forEach(dx=>{const h=new THREE.Mesh(new THREE.TorusGeometry(0.09,0.016,8,16,Math.PI),std(0x8a6a42,0.9));
    h.position.set(dx,0.24,0);h.castShadow=true;bag.add(h);});
  cyl(0.05,0.05,0.3,std(0xe0a83e,0.6),0.08,0.32,0.04,bag,10);
  box(0.16,0.22,0.05,std(0xc94f38,0.8),-0.07,0.3,-0.03,bag);
  refs.bag=bag;

  // ---------- 4 RUMAH NPC di kavlingnya (riset variasi rumah Indonesia) ----------
  // tukang=industrial seng+bata ekspos, penjahit=ruko-rumah 2 lantai dak,
  // ojek=perumahan sederhana tipe-36 pelana, guru kaya=joglo limas mewah 2 lantai.
  refs.npcs=[];
  function limasRoof(cx,cz,w,d,eaveY,h,mat,parent){
    const g=new THREE.Group();(parent||sceneRef).add(g);
    const cone=new THREE.Mesh(new THREE.ConeGeometry(1,h,4,1),mat);
    cone.scale.set(w*0.72,1,d*0.72);cone.rotation.y=Math.PI/4;
    cone.position.set(cx,eaveY+h/2,cz);cone.castShadow=true;cone.receiveShadow=true;g.add(cone);
    box(w+0.5,0.14,d+0.5,T.woodDark(2,1),cx,eaveY+0.02,cz,g); // tritisan lebar
    const fin=cyl(0.05,0.09,0.42,T.brass(),cx,eaveY+h+0.16,cz,g,10);
    return g;}
  function carportCar(x,z,ry,color){
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
    const paint=new THREE.MeshPhysicalMaterial({color:color,roughness:0.22,clearcoat:0.9,metalness:0.3});
    const bodyM=box(1.78,0.52,4.15,paint,0,0.58,0,g);
    const cabin=box(1.62,0.5,2.05,new THREE.MeshStandardMaterial({color:0x2c3840,roughness:0.12,metalness:0.55}),0,1.06,-0.12,g);
    box(1.66,0.09,2.12,paint,0,1.34,-0.12,g);
    [[-0.8,1.35],[0.8,1.35],[-0.8,-1.35],[0.8,-1.35]].forEach(p=>{
      const wheel=new THREE.Mesh(new THREE.TorusGeometry(0.3,0.11,12,24),std(0x1c1a18,0.95));
      wheel.position.set(p[0],0.32,p[1]);wheel.rotation.y=Math.PI/2;wheel.castShadow=true;g.add(wheel);
      const hub=cyl(0.15,0.15,0.1,T.steel(),p[0],0.32,p[1],g,16);hub.rotation.z=Math.PI/2;});
    [-0.58,0.58].forEach(dx=>{
      const hl=new THREE.Mesh(new THREE.SphereGeometry(0.11,14,10),
        new THREE.MeshStandardMaterial({color:0xfff2d0,emissive:0xffd98a,emissiveIntensity:1.2,roughness:0.25}));
      hl.scale.set(1.3,0.7,0.6);hl.position.set(dx,0.66,2.08);g.add(hl);
      box(0.34,0.1,0.05,std(0xb23a2c,0.4),dx,0.68,-2.09,g,false,false);});
    box(0.72,0.2,0.05,std(0xe8e2d0,0.6),0,0.42,2.1,g,false,false);
    [-0.95,0.95].forEach(dx=>box(0.2,0.12,0.06,paint,dx,1.02,0.82,g));
    contactShadow(x,z,2.6,4.9,0.38);
    return g;}
  function pekarangan(k,depth,opts){
    // pekarangan depan: rumput + setapak ke pintu + bunga + pohon peneduh
    opts=opts||{};
    const fx=k.x+k.face*(k.w/2-depth/2);
    const backX=fx-k.face*depth/2,pz=opts.pathZ!==undefined?opts.pathZ:k.z;
    clippedSurface(k.face,backX,k.z-(k.d-0.7)/2,k.z+(k.d-0.7)/2,0.03,T.ground(1,1));
    clippedSurface(k.face,backX,pz-0.525,pz+0.525,0.045,T.terasTile(1,1));
    const rr=T.rng(k.z*31|0);
    for(let i=0;i<(opts.flowers||8);i++){
      const pz=k.z+(rr()-0.5)*(k.d-1.4);
      const px=clampFront(k.face,fx+(rr()-0.5)*(depth-0.5),pz-0.3,pz+0.3,0.35);
      if(Math.abs(pz-(opts.pathZ!==undefined?opts.pathZ:k.z))<0.75)continue;
      potPlant(px,pz,0.55+rr()*0.5);}
    if(opts.tree!==false){const tz2=k.z+(opts.treeSide||1)*(k.d/2-1.15);
      treeReal(clampFront(k.face,fx-k.face*0.2,tz2-0.3,tz2+0.3,0.45),tz2,opts.treeScale||0.95);}
    if(opts.chairs){const cz=k.z-(opts.treeSide||1)*(k.d/2-1.3);
      const cx2=clampFront(k.face,fx,cz-0.3,cz+0.3,0.75);
      box(1.35,0.09,0.45,T.wood(2,1),cx2,0.48,cz);
      [-0.55,0.55].forEach(dx=>box(0.09,0.45,0.42,T.iron(),cx2+dx,0.23,cz));}
  }
  function npcBase(k,wall,trim,h){
    const g=new THREE.Group();scene.add(g);
    const bx=k.x-k.face*(0.7+(k.setback||0)); // setback bervariasi, pekarangan di depan
    const bodyW=k.bodyW||5.6,bodyD=k.bodyD||6.2;
    box(bodyW,h,bodyD,wall,bx,h/2,k.z,g);
    // massa berlekuk: sayap tonjolan depan-samping (bukan kotak polos)
    box(0.55,h*0.82,2.5,wall,bx+k.face*(bodyW/2-0.28),h*0.41,k.z-1.85,g);
    box(0.7,0.3,2.65,trim,bx+k.face*(bodyW/2-0.28),h*0.82+0.12,k.z-1.85,g);
    box(bodyW+0.15,0.42,bodyD+0.15,trim,bx,0.21,k.z,g); // fondasi
    box(0.2,0.24,bodyD+0.15,trim,bx+k.face*(bodyW/2+0.05),h-0.12,k.z,g); // lis atas
    [-3.02,3.02].forEach(dz=>                              // pilaster sudut
      box(0.3,h,0.3,trim,bx+k.face*(bodyW/2-0.02),h/2,k.z+dz*(bodyD/6.2),g));
    box(0.12,0.5,1.1,T.woodDark(1,1),bx+k.face*(bodyW/2+0.04),h-0.62,k.z+0.4,g); // roster
    for(let i=0;i<4;i++)box(0.05,0.07,1.0,trim,bx+k.face*(bodyW/2+0.12),h-0.78+i*0.13,k.z+0.4,g,false,false);
    box(0.34,0.62,0.85,std(0xc9c4b8,0.55,0.3),bx+k.face*(bodyW/2+0.2),2.55,k.z+2.35,g); // AC
    const acf=cyl(0.23,0.23,0.04,std(0x8d9296,0.5,0.5),bx+k.face*(bodyW/2+0.4),2.55,k.z+2.35,g,18);
    acf.rotation.z=Math.PI/2;
    box(1.15,0.16,1.5,T.terasTile(1,1),bx+k.face*(bodyW/2+0.55),0.08,k.z+1.0,g); // tangga
    box(0.75,0.16,1.3,T.terasTile(1,1),bx+k.face*(bodyW/2+0.35),0.24,k.z+1.0,g);
    contactShadow(bx,k.z,7.4,7.6,0.3);
    return {g,bx,frontX:bx+k.face*(bodyW/2)};
  }
  function npcDoorWin(k,frontX,zOff,lit){
    box(0.1,2.1,0.95,T.wood(1,2),frontX+k.face*0.03,1.05,k.z+zOff);
    const knob=new THREE.Mesh(new THREE.SphereGeometry(0.045,12,10),T.brass());
    knob.position.set(frontX+k.face*0.13,1.02,k.z+zOff+0.32);scene.add(knob);
    nakoWindow(frontX+k.face*0.1,1.72,k.z-zOff,k.face>0?Math.PI/2:-Math.PI/2,lit!==false);
  }
  function corridorEdgeX(k){ // tepi koridor jalan terluar sepanjang kavling + margin
    let e=k.face>0?1e9:-1e9;
    for(let z=k.z-k.d/2;z<=k.z+k.d/2;z+=0.4)
      e=k.face>0?Math.min(e,roadX(z)-3.55):Math.max(e,roadX(z)+3.55);
    return e;}
  function npcSign(k,text,bg,fg,y){
    const s=new THREE.Mesh(new THREE.PlaneGeometry(2.5,0.72),T.label(text,bg,fg));
    let sx=k.x+k.face*(k.w/2-0.15);const ce=corridorEdgeX(k);
    sx=k.face>0?Math.min(sx,ce):Math.max(sx,ce);
    s.position.set(sx,y||2.62,k.z);
    s.rotation.y=k.face>0?Math.PI/2:-Math.PI/2;s.castShadow=true;scene.add(s);return s;}
  function npcFence(k,gateOff,high){
    // pagar depan kavling + gerbang terbuka (tidak menutup jalan masuk)
    let fx=k.x+k.face*(k.w/2-0.12);const ce=corridorEdgeX(k);
    fx=k.face>0?Math.min(fx,ce):Math.max(fx,ce); // pagar di luar koridor jalan
    const iron=std(0x2e3436,0.5,0.7);
    const z0=k.z-k.d/2+0.25,z1=k.z+k.d/2-0.25,g0=k.z+gateOff-0.65,g1=k.z+gateOff+0.65;
    [[z0,g0],[g1,z1]].forEach(sg=>{
      const len=sg[1]-sg[0];if(len<0.2)return;
      box(0.16,high?0.85:0.5,len,T.pastel(621,'#b08a6a',4,1),fx,(high?0.85:0.5)/2,(sg[0]+sg[1])/2);
      const n=Math.floor(len/0.3);
      for(let i=0;i<=n;i++)cyl(0.02,0.02,high?1.05:0.8,iron,fx,(high?1.35:0.9),sg[0]+i*0.3,scene,8);
      const rail=cyl(0.03,0.03,len,iron,fx,high?1.9:1.32,(sg[0]+sg[1])/2,scene,10);
      rail.rotation.x=Math.PI/2;});
    [g0,g1].forEach(z=>{box(0.34,high?2.0:1.55,0.34,T.pastel(623,'#a87c5c',2,2),fx,(high?2.0:1.55)/2,z);
      box(0.46,0.12,0.46,T.roof(1,1),fx,(high?2.06:1.61),z);});
  }
  function npcPerson(k,dx,zOff,opts){
    const p=window.WS_CHEF.build(scene,Object.assign({
      x:k.x+k.face*dx,z:k.z+zOff,rotY:k.face>0?Math.PI/2+0.25:-Math.PI/2-0.25,
      scale:1.12,noApron:true,noSpatula:true},opts||{}));
    refs.npcs.push(p);return p;}

  // --- 1) TUKANG: industrial, atap seng miring, bata ekspos, bengkel depan ---
  {
    const k=LAYOUT[1];
    const wall=T.pastel(631,'#c8b8a2',5,3),trim=T.pastel(633,'#7a6a58',3,1);
    const {bx,frontX}=npcBase(k,wall,trim,3.1);
    // atap seng satu miring (shed) rangka baja ringan
    const seng=box(6.6,0.09,7.0,std(0x8d9a9c,0.42,0.75),bx,3.75,k.z);
    seng.rotation.z=k.face*0.21;
    for(let i=0;i<6;i++){const rib=box(6.6,0.05,0.07,std(0x75838a,0.45,0.75),bx,3.82,k.z-3+i*1.2);
      rib.rotation.z=k.face*0.21;}
    box(5.6,0.85,6.2,wall,bx-k.face*0.4,3.45,k.z); // dinding naik belakang
    npcDoorWin(k,frontX,-1.7);
    // bengkel terbuka di pekarangan: meja kerja, kayu, semen, gerobak, tangga
    pekarangan(k,2.6,{pathZ:k.z-1.7,treeSide:-1,flowers:5});
    npcFence(k,-1.7,false);npcSign(k,'BENGKEL PAK DARTO','#4a4238','#f4cf8e',2.95);
    const wx=frontX+k.face*1.35;
    box(0.85,0.1,2.3,T.wood(2,1),wx,0.92,k.z+1.15);
    [-0.95,0.95].forEach(dz=>{box(0.75,0.88,0.1,T.woodDark(1,1),wx,0.44,k.z+1.15+dz);});
    for(let i=0;i<4;i++){const plank=box(0.28,0.06,2.5,T.woodLight(1,2),wx+k.face*0.4,0.32+i*0.14,k.z+2.55);
      plank.rotation.z=k.face*0.5;}
    [[0,0],[0.55,0.1],[0.28,0.48]].forEach((p,i)=>{
      const sack=new THREE.Mesh(new THREE.SphereGeometry(0.4,16,12),T.pastel(635,'#cbb894',2,2));
      sack.scale.set(1,0.55,0.8);sack.position.set(frontX+k.face*(0.75+p[0]),0.24+p[1],k.z-2.75);
      sack.castShadow=true;scene.add(sack);});
    const barrow=new THREE.Group();barrow.position.set(wx+k.face*0.5,0,k.z-0.55);barrow.rotation.y=0.5;scene.add(barrow);
    box(0.72,0.34,1.15,std(0x5d7a4e,0.55,0.5),0,0.52,0,barrow);
    const bw=new THREE.Mesh(new THREE.TorusGeometry(0.24,0.06,10,20),std(0x1c1a18,0.95));
    bw.position.set(0,0.26,0.68);barrow.add(bw);
    [-0.3,0.3].forEach(dx=>{const h=cyl(0.025,0.025,0.95,T.woodDark(1,1),dx,0.5,-0.85,barrow,8);h.rotation.x=1.25;});
    const ladder=new THREE.Group();ladder.position.set(frontX+k.face*0.35,0,k.z+2.9);
    ladder.rotation.z=-k.face*0.32;scene.add(ladder);
    [-0.24,0.24].forEach(dx=>box(0.06,3.3,0.06,T.woodLight(1,2),dx,1.65,0,ladder));
    for(let i=0;i<7;i++)box(0.52,0.05,0.05,T.woodLight(1,1),0,0.4+i*0.44,0,ladder);
    cyl(0.19,0.16,0.36,std(0x4a7ab8,0.6),wx,0.18,k.z+0.15,scene,14);
    npcPerson(k,3.55,1.15,{shirt:'#7a6a58',shirtSeed:637,pants:'#4a4238',pantsSeed:639});
  }
  // --- 2) PENJAHIT: ruko-rumah 2 lantai dak datar, etalase kain, jemuran atas ---
  {
    const k=LAYOUT[2];
    const wall=T.pastel(641,'#e8c8c0',5,4),trim=T.pastel(643,'#a85a6e',3,1);
    const {bx,frontX}=npcBase(k,wall,trim,5.9);
    box(6.1,0.28,6.7,T.pastel(645,'#d8c6a4',4,2),bx,6.02,k.z);       // dak beton
    box(6.1,0.55,0.18,trim,bx,6.42,k.z+3.28);box(6.1,0.55,0.18,trim,bx,6.42,k.z-3.28);
    box(0.18,0.55,6.7,trim,bx+k.face*3.0,6.42,k.z);
    nakoWindow(frontX+k.face*0.1,4.55,k.z-1.55,k.face>0?Math.PI/2:-Math.PI/2,true,1.15,1.25);
    nakoWindow(frontX+k.face*0.1,4.55,k.z+1.55,k.face>0?Math.PI/2:-Math.PI/2,false,1.15,1.25);
    // etalase kaca kain lantai 1 + gulungan kain warna
    const glassMat=new THREE.MeshStandardMaterial({color:0xcfe0da,transparent:true,opacity:0.24,roughness:0.08,metalness:0.25});
    box(0.08,1.9,3.1,glassMat,frontX+k.face*0.06,1.35,k.z-0.9,scene,false,false);
    box(0.14,0.14,3.3,T.woodDark(2,1),frontX+k.face*0.06,2.36,k.z-0.9);
    const fabricCols=[0xc94f6e,0x4a7ab8,0xe0a83e,0x5d8a4e,0x9a5a8a,0xd97a2e];
    fabricCols.forEach((col,i)=>{
      const roll=cyl(0.11,0.11,1.55,std(col,0.9),frontX-k.face*0.28,0.95,k.z-2.05+i*0.46,scene,14);});
    npcDoorWin(k,frontX,2.05);
    // teras kecil kanopi + manekin gaun + papan nama
    const canopy=box(1.55,0.08,4.6,T.roof(2,2),frontX+k.face*0.8,2.85,k.z-0.4);
    canopy.rotation.z=-k.face*0.24;
    [-2.45,1.65].forEach(dz=>cyl(0.04,0.04,2.55,T.iron(),frontX+k.face*1.45,1.27,k.z+dz,scene,10));
    const man=new THREE.Group();man.position.set(frontX+k.face*1.15,0,k.z+1.15);scene.add(man);
    cyl(0.03,0.03,0.85,T.iron(),0,0.43,0,man,8);
    const dress=new THREE.Mesh(new THREE.ConeGeometry(0.42,1.05,20),T.pastel(647,'#c94f6e',2,2));
    dress.position.y=1.05;dress.castShadow=true;man.add(dress);
    const torsoM=new THREE.Mesh(new THREE.SphereGeometry(0.21,20,16),T.pastel(647,'#c94f6e',2,2));
    torsoM.scale.set(1,1.35,0.78);torsoM.position.y=1.72;torsoM.castShadow=true;man.add(torsoM);
    // jemuran di dak + toren + antena
    const jline=cyl(0.012,0.012,3.6,std(0x2e3436,0.6,0.6),bx,7.05,k.z,scene,6);jline.rotation.x=Math.PI/2;
    [0xc96a5a,0x7d9ab8,0xe8dcc0,0x8aa87d].forEach((col,i)=>{
      const cloth=new THREE.Mesh(new THREE.PlaneGeometry(0.55,0.7,6,6),
        new THREE.MeshStandardMaterial({color:col,roughness:0.95,side:THREE.DoubleSide}));
      cloth.position.set(bx,6.68,k.z-1.35+i*0.9);cloth.rotation.y=Math.PI/2;cloth.castShadow=true;scene.add(cloth);});
    cyl(0.5,0.5,0.85,std(0x2c4a6e,0.45,0.15),bx-k.face*1.9,6.6,k.z+2.2,scene,20);
    pekarangan(k,2.0,{pathZ:k.z+2.05,treeSide:1,flowers:7,treeScale:0.85});
    npcFence(k,2.05,false);npcSign(k,'PENJAHIT RINA','#a83c5a','#ffffff',3.35);
    npcPerson(k,3.35,0.55,{hijab:true,batik:true});
  }
  // --- 3) OJEK: perumahan sederhana tipe-36, pelana genteng, teras + carport motor ---
  {
    const k=LAYOUT[4];
    const wall=T.pastel(651,'#dfe6da',5,3),trim=T.pastel(653,'#5d7a4e',3,1);
    const {bx,frontX}=npcBase(k,wall,trim,3.15);
    roofPrism(bx,k.z,6.7,7.3,3.15,4.75,T.roof(5,4));
    npcDoorWin(k,frontX,1.55);
    nakoWindow(frontX+k.face*0.1,1.72,k.z-2.35,k.face>0?Math.PI/2:-Math.PI/2,false);
    // teras luas berkanopi: kursi, meja, lampu, tanaman
    {const lim=frontLimit(k.face,k.z-0.9,k.z+2.7),dep=Math.min(1.7,Math.abs(lim-frontX));
     box(dep,0.14,3.6,T.terasTile(1,1),frontX+k.face*dep/2,0.07,k.z+0.9);} // slab teras berhenti di batas
    const canopy=box(1.85,0.09,3.8,T.roof(2,3),frontX+k.face*0.9,2.72,k.z+0.9);
    canopy.rotation.z=-k.face*0.2;
    [-0.85,2.65].forEach(dz=>cyl(0.05,0.05,2.5,T.woodDark(1,1),clampFront(k.face,frontX+k.face*1.65,k.z+dz-0.2,k.z+dz+0.2,0.12),1.25,k.z+dz,scene,10));
    box(1.25,0.09,0.45,T.wood(2,1),frontX+k.face*1.15,0.5,k.z+2.35);
    box(0.55,0.62,0.55,T.woodLight(1,1),frontX+k.face*1.15,0.31,k.z+1.35);
    const tLamp=new THREE.PointLight(0xffc98a,7,6,1.9);
    tLamp.position.set(frontX+k.face*1.1,2.35,k.z+0.9);scene.add(tLamp);
    // carport motor: atap polikarbonat + 2 motor + helm
    const carport=box(2.1,0.07,3.0,new THREE.MeshStandardMaterial({color:0x9ab8b0,transparent:true,opacity:0.55,roughness:0.3}),
      frontX+k.face*1.05,2.45,k.z-1.85);
    carport.rotation.z=-k.face*0.14;
    [-3.15,-0.55].forEach(dz=>cyl(0.045,0.045,2.3,T.iron(),clampFront(k.face,frontX+k.face*1.95,k.z+dz-0.2,k.z+dz+0.2,0.12),1.15,k.z+dz,scene,10));
    motor(frontX+k.face*1.05,k.z-2.35,k.face>0?Math.PI/2:-Math.PI/2,0x2e6a4a);
    motor(frontX+k.face*1.05,k.z-1.25,k.face>0?Math.PI/2+0.12:-Math.PI/2-0.1,0xb23a2c);
    const helmet=new THREE.Mesh(new THREE.SphereGeometry(0.17,20,12,0,Math.PI*2,0,Math.PI/2),
      new THREE.MeshPhysicalMaterial({color:0xe0a83e,roughness:0.25,clearcoat:0.8}));
    helmet.position.set(frontX+k.face*1.15,1.02,k.z+1.35);helmet.castShadow=true;scene.add(helmet);
    cyl(0.42,0.42,0.72,std(0x2c4a6e,0.45,0.15),bx-k.face*1.8,3.85,k.z-2.2,scene,18);
    pekarangan(k,2.7,{pathZ:k.z+1.55,treeSide:1,flowers:8});
    npcFence(k,1.55,false);npcSign(k,'PANGKALAN OJEK','#2e6a4a','#ffffff',3.0);
    npcPerson(k,3.7,0.9,{shirt:'#3e8a4e',shirtSeed:655,pants:'#33302c',pantsSeed:657});
  }
  // --- 4) GURU KAYA: joglo limas mewah 2 lantai, carport mobil, taman luas ---
  {
    const k=LAYOUT[5];
    const wall=T.pastel(661,'#f0e6d2',5,4),trim=T.pastel(663,'#6a4a2e',3,1);
    const {bx,frontX}=npcBase(k,wall,trim,6.1);
    box(5.75,0.26,6.35,trim,bx,3.18,k.z);                       // band lantai 2
    // aksen batu alam fasad + roster
    box(0.14,5.6,1.5,T.pastel(665,'#8a7a68',2,5),frontX+k.face*0.04,2.95,k.z-2.35);
    for(let i=0;i<6;i++)box(0.1,0.34,0.34,T.pastel(667,'#c9bda2',1,1),frontX+k.face*0.05,1.0+i*0.52,k.z+2.7);
    limasRoof(bx,k.z,7.0,7.6,6.1,2.15,T.roof(6,5));
    limasRoof(bx,k.z,3.6,4.0,7.55,1.25,T.roof(4,3));            // tajug bertingkat
    npcDoorWin(k,frontX,0.9);
    nakoWindow(frontX+k.face*0.1,4.7,k.z-1.7,k.face>0?Math.PI/2:-Math.PI/2,true,1.2,1.3);
    nakoWindow(frontX+k.face*0.1,4.7,k.z+1.7,k.face>0?Math.PI/2:-Math.PI/2,true,1.2,1.3);
    // balkon lantai 2 + pintu balkon + railing + tanaman
    box(1.25,0.15,3.4,T.paving(1,3),frontX+k.face*0.62,3.32,k.z+0.9);
    box(0.1,2.0,0.95,T.wood(1,2),frontX+k.face*0.05,4.42,k.z+0.9);
    const iron=std(0x2e3436,0.5,0.7);
    for(let i=0;i<=10;i++)cyl(0.02,0.02,0.82,iron,frontX+k.face*1.2,3.82,k.z-0.7+i*0.32,scene,8);
    const brail=cyl(0.032,0.032,3.4,iron,frontX+k.face*1.2,4.25,k.z+0.9,scene,10);brail.rotation.x=Math.PI/2;
    potPlant(frontX+k.face*0.85,k.z+2.25,0.7).position.y=3.4;
    // pendopo teras luas: tiang kayu, kursi, lampu hangat
    box(2.3,0.16,4.4,T.terasTile(1,1),frontX+k.face*1.15,0.08,k.z+0.9);
    const pCanopy=box(2.55,0.11,4.7,T.roof(2,4),frontX+k.face*1.2,3.05,k.z+0.9);
    pCanopy.rotation.z=-k.face*0.17;
    [-1.15,2.95].forEach(dz=>cyl(0.075,0.09,2.85,T.woodDark(1,2),frontX+k.face*2.15,1.42,k.z+dz,scene,12));
    box(1.5,0.1,0.55,T.wood(2,1),frontX+k.face*1.45,0.52,k.z+2.3);
    box(0.7,0.65,0.7,T.woodLight(1,1),frontX+k.face*1.45,0.33,k.z+1.25);
    const pLamp=new THREE.PointLight(0xffc98a,11,8,1.9);
    pLamp.position.set(frontX+k.face*1.5,2.6,k.z+0.9);scene.add(pLamp);
    const pBulb=new THREE.Mesh(new THREE.SphereGeometry(0.09,14,10),
      new THREE.MeshStandardMaterial({color:0xffd9a0,emissive:0xffb45e,emissiveIntensity:2.6,roughness:0.3}));
    pBulb.position.set(frontX+k.face*1.5,2.68,k.z+0.9);scene.add(pBulb);
    // carport + mobil (pekarangan paling luas)
    const carport=box(2.5,0.1,5.2,T.pastel(669,'#6a625a',3,4),frontX+k.face*1.25,2.85,k.z-2.35);
    carport.rotation.z=-k.face*0.1;
    [-4.55,-0.15].forEach(dz=>cyl(0.06,0.06,2.7,T.iron(),frontX+k.face*2.35,1.35,k.z+dz,scene,10));
    carportCar(frontX+k.face*1.25,k.z-2.35,0,0x37503f);
    // sangkar burung + taman bunga
    const cage=new THREE.Group();cage.position.set(frontX+k.face*2.0,2.15,k.z+3.15);scene.add(cage);
    cyl(0.3,0.3,0.06,T.woodDark(1,1),0,-0.42,0,cage,16);
    for(let i=0;i<10;i++){const a=i/10*Math.PI*2;
      cyl(0.012,0.012,0.8,T.woodLight(1,1),Math.cos(a)*0.29,0,Math.sin(a)*0.29,cage,6);}
    const cageTop=new THREE.Mesh(new THREE.ConeGeometry(0.36,0.3,16),T.woodDark(1,1));
    cageTop.position.y=0.55;cageTop.castShadow=true;cage.add(cageTop);
    pekarangan(k,3.6,{pathZ:k.z+0.9,treeSide:1,flowers:14,treeScale:1.2,chairs:true});
    npcFence(k,0.9,true);npcSign(k,'RUMAH BU GURU','#37503f','#f6ead2',3.55);
    npcPerson(k,3.9,2.3,{hijab:true,shirt:'#e8dcc0',shirtSeed:671});
  }


  // ---------- v7: 10 RUMAH WARGA TAMBAHAN (warna/atap/setback beda-beda) ----------
  function bananaTree(x,z,s){
    const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s||1);scene.add(g);
    const trunk=cyl(0.09,0.15,2.3,std(0x7a9a58,0.9),0,1.15,0,g,10);trunk.rotation.z=0.08;
    for(let i=0;i<7;i++){const a=i/7*Math.PI*2;
      const leaf=new THREE.Mesh(new THREE.PlaneGeometry(0.42,1.65,1,5),T.leaf());
      const lp=leaf.geometry.attributes.position;
      for(let v=0;v<lp.count;v++){const yy=lp.getY(v);lp.setZ(v,-Math.pow(Math.max(0,yy+0.4),2)*0.22);}
      leaf.geometry.computeVertexNormals();
      leaf.position.set(Math.cos(a)*0.55,2.55,Math.sin(a)*0.55);
      leaf.rotation.set(0.85,-a+Math.PI/2,0.25);leaf.castShadow=true;g.add(leaf);}
    const bunch=new THREE.Mesh(new THREE.SphereGeometry(0.24,14,10),std(0xe8c84e,0.7));
    bunch.scale.set(0.8,1.35,0.8);bunch.position.set(0.28,1.95,0.12);bunch.castShadow=true;g.add(bunch);
    contactShadow(x,z,2.2*(s||1),2.2*(s||1),0.28);return g;}
  function mangoTree(x,z,s){
    const g=treeReal(x,z,(s||1)*1.12);
    const r=T.rng((x*53+z*29)|0);
    for(let i=0;i<9;i++){const fruit=new THREE.Mesh(new THREE.SphereGeometry(0.11,12,10),std(i%3?0xe8a83e:0x9ab85e,0.65));
      fruit.position.set((r()-0.5)*1.7,2.5+r()*1.5,(r()-0.5)*1.7);fruit.castShadow=true;g.add(fruit);}
    return g;}
  function vegetableRows(x,z,w,d,ry){
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry||0;scene.add(g);
    const soil=new THREE.Mesh(new THREE.PlaneGeometry(w,d),T.pastel(701,'#6a5138',5,4));
    soil.rotation.x=-Math.PI/2;soil.position.y=0.035;soil.receiveShadow=true;g.add(soil);
    const rows=Math.max(3,Math.floor(d/0.85));
    for(let i=0;i<rows;i++){const rz=-d/2+0.5+i*(d-1)/(rows-1);
      box(w-0.5,0.14,0.42,T.pastel(703,'#7a5f42',5,1),0,0.08,rz,g,false);
      const n=Math.floor(w/0.55);
      for(let j=0;j<n;j++){const leaf=new THREE.Mesh(new THREE.IcosahedronGeometry(0.17,1),T.leaf());
        leaf.scale.y=0.72;leaf.position.set(-w/2+0.45+j*(w-0.9)/Math.max(1,n-1),0.27,rz);
        leaf.castShadow=true;g.add(leaf);}}
    return g;}
  function residentHouse(k,o){
    k.bodyW=o.bodyW||5.4;k.bodyD=o.bodyD||6.0;
    const wall=T.pastel(o.seed,o.wall,5,o.h>4.4?4:3),trim=T.pastel(o.seed+2,o.trim,3,1);
    const {bx,frontX}=npcBase(k,wall,trim,o.h);
    const roofMat=T.roof(5,4);if(o.roofColor){roofMat.color=new THREE.Color(o.roofColor).lerp(new THREE.Color(0xffffff),0.55);}
    if(o.roof==='limas')limasRoof(bx,k.z,k.bodyW+1.3,k.bodyD+1.3,o.h,o.roofH||1.75,roofMat);
    else if(o.roof==='dak'){box(k.bodyW+0.55,0.28,k.bodyD+0.55,T.pastel(o.seed+4,'#d8c6a4',4,2),bx,o.h+0.14,k.z);
      box(k.bodyW+0.55,0.5,0.16,trim,bx,o.h+0.48,k.z+k.bodyD/2+0.2);
      box(k.bodyW+0.55,0.5,0.16,trim,bx,o.h+0.48,k.z-k.bodyD/2-0.2);
      cyl(0.46,0.46,0.8,std(0x2c4a6e,0.45,0.15),bx-k.face*1.7,o.h+0.68,k.z+1.9,scene,18);}
    else if(o.roof==='seng'){const seng=box(k.bodyW+1.0,0.09,k.bodyD+0.8,std(o.roofColor||0x8d9a9c,0.42,0.75),bx,o.h+0.55,k.z);
      seng.rotation.z=k.face*0.2;
      for(let i=0;i<6;i++){const rib=box(k.bodyW+1.0,0.05,0.07,std(0x75838a,0.45,0.75),bx,o.h+0.62,k.z-k.bodyD/2+0.5+i*(k.bodyD-1)/5);
        rib.rotation.z=k.face*0.2;}}
    else roofPrism(bx,k.z,k.bodyW+1.15,k.bodyD+1.1,o.h,o.h+(o.roofH||1.55),roofMat);
    npcDoorWin(k,frontX,o.doorOff,o.lit!==false);
    nakoWindow(frontX+k.face*0.1,1.72,k.z-o.doorOff*1.55,k.face>0?Math.PI/2:-Math.PI/2,o.lit===true);
    if(o.h>4.4){nakoWindow(frontX+k.face*0.1,4.55,k.z-1.55,k.face>0?Math.PI/2:-Math.PI/2,true,1.1,1.2);
      nakoWindow(frontX+k.face*0.1,4.55,k.z+1.55,k.face>0?Math.PI/2:-Math.PI/2,false,1.1,1.2);
      if(o.balcony){box(1.1,0.14,3.0,T.paving(1,3),frontX+k.face*0.55,3.25,k.z+o.doorOff);
        for(let i=0;i<=8;i++)cyl(0.018,0.018,0.75,std(0x2e3436,0.5,0.7),frontX+k.face*1.05,3.7,k.z+o.doorOff-1.4+i*0.35,scene,8);}}
    // teras bervariasi: kanopi, tiang, kursi/meja, lampu
    const tz=k.z+o.doorOff;
    const tLim=frontLimit(k.face,tz-1.55,tz+1.55);
    const tDep=Math.max(0.5,Math.min(1.65,Math.abs(tLim-frontX)));
    box(tDep,0.13,3.1,T.terasTile(1,1),frontX+k.face*tDep/2,0.065,tz); // ubin teras berhenti di batas kavling
    const canopyMat=T.roof(2,3);if(o.roofColor)canopyMat.color=new THREE.Color(o.roofColor).lerp(new THREE.Color(0xffffff),0.5);const canopy=box(1.85,0.09,3.35,canopyMat,frontX+k.face*0.9,2.72,tz);
    canopy.rotation.z=-k.face*0.19;
    [-1.45,1.45].forEach(dz=>cyl(0.05,0.06,2.5,T.woodDark(1,1),clampFront(k.face,frontX+k.face*1.65,tz+dz-0.2,tz+dz+0.2,0.12),1.25,tz+dz,scene,10));
    if(o.chairs!==false){const chX=clampFront(k.face,frontX+k.face*1.05,tz-0.3,tz+1.3,0.65);
      box(1.15,0.09,0.45,T.wood(2,1),chX,0.5,tz+1.05);
      box(0.52,0.58,0.52,T.woodLight(1,1),chX,0.29,tz+0.25);}
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.075,12,10),
      new THREE.MeshStandardMaterial({color:0xffd9a0,emissive:0xffb45e,emissiveIntensity:2.2,roughness:0.3}));
    bulb.position.set(frontX+k.face*1.0,2.42,tz);scene.add(bulb); // emissive saja: hemat lampu titik
    // carport / garasi / kendaraan di sisi pekarangan, tidak menutup pintu
    const sideZ=k.z-o.doorOff*1.9;
    if(o.carport){const cp=box(2.1,0.08,4.4,new THREE.MeshStandardMaterial({color:0x9ab8b0,transparent:true,opacity:0.5,roughness:0.3}),
        frontX+k.face*1.05,2.55,sideZ);cp.rotation.z=-k.face*0.12;
      [-1.95,1.95].forEach(dz=>cyl(0.045,0.045,2.4,T.iron(),clampFront(k.face,frontX+k.face*1.95,sideZ+dz-0.2,sideZ+dz+0.2,0.12),1.2,sideZ+dz,scene,10));
      const vehX=clampFront(k.face,frontX+k.face*1.05,sideZ-2.1,sideZ+2.1,0.95);
      if(o.vehicle==='car')carportCar(vehX,sideZ,0,o.vehicleColor||0x5a6a7a);
      else if(o.vehicle==='motor')motor(vehX,sideZ,k.face>0?Math.PI/2:-Math.PI/2,o.vehicleColor||0x2e5a7a);}
    else if(o.vehicle==='motor')motor(frontX+k.face*1.25,sideZ,k.face>0?Math.PI/2:-Math.PI/2,o.vehicleColor||0x7a4a3a);
    if(o.laundry){const lx=clampFront(k.face,frontX+k.face*1.45,tz-1.9,tz+1.9,0.15);
      cyl(0.025,0.025,2.0,T.woodDark(1,1),lx,1.0,tz-1.9,scene,8);
      cyl(0.025,0.025,2.0,T.woodDark(1,1),lx,1.0,tz+1.9,scene,8);
      const line=cyl(0.01,0.01,3.8,std(0x2e3436,0.6,0.6),lx,1.95,tz,scene,6);line.rotation.x=Math.PI/2;
      [0xc96a5a,0x7d9ab8,0xe8dcc0].forEach((col,i)=>{
        const cloth=new THREE.Mesh(new THREE.PlaneGeometry(0.55,0.68),
          new THREE.MeshStandardMaterial({color:col,roughness:0.95,side:THREE.DoubleSide}));
        cloth.position.set(lx,1.6,tz-1.1+i*1.1);cloth.rotation.y=Math.PI/2;cloth.castShadow=true;scene.add(cloth);});}
    pekarangan(k,o.yardDepth||2.7,{pathZ:tz,treeSide:o.treeSide||1,flowers:o.flowers||8,tree:o.tree!=='none'&&o.tree!=='banana'&&o.tree!=='mango',treeScale:o.treeScale||0.95,chairs:false});
    if(o.tree==='banana'){const bz=k.z+(o.treeSide||1)*(k.d/2-1.0);bananaTree(clampFront(k.face,frontX+k.face*1.15,bz-0.3,bz+0.3,0.4),bz,1.0);}
    if(o.tree==='mango'){const mz=k.z+(o.treeSide||1)*(k.d/2-1.05);mangoTree(clampFront(k.face,frontX+k.face*1.05,mz-0.3,mz+0.3,0.4),mz,0.95);}
    if(o.garden)vegetableRows(clampFront(k.face,frontX+k.face*1.35,k.z+o.garden-1.2,k.z+o.garden+1.2,0.75),k.z+o.garden,1.35,2.4,0);
    npcFence(k,o.doorOff,!!o.highFence);
    npcSign(k,o.name,o.signBg||'#37503f','#f6ead2',o.h>4.4?3.35:2.78);
    return {bx,frontX};
  }
  const residentSpecs=[
    ['warga-w-utara',{seed:711,wall:'#b8c8b0',trim:'#4e6a4a',roof:'pelana',roofColor:0x7a4a38,h:3.25,doorOff:1.35,name:'RUMAH PAK HAJI',carport:true,vehicle:'car',vehicleColor:0x4a5a6a,tree:'mango',garden:-2.2}],
    ['warga-w-selatan1',{seed:721,wall:'#a8bfd4',trim:'#3e5a7a',roof:'limas',roofColor:0x5a4a42,h:3.4,doorOff:-1.25,treeSide:-1,name:'RUMAH BU SARI',vehicle:'motor',vehicleColor:0x2e5a7a,tree:'banana',laundry:true}],
    ['warga-w-selatan2',{seed:731,wall:'#e8b8a0',trim:'#9a5a3e',roof:'dak',h:5.8,doorOff:1.5,name:'RUMAH PAK RT',balcony:true,carport:true,vehicle:'car',vehicleColor:0x8a3a3a,tree:'mango',highFence:true,flowers:12}],
    ['warga-e-utara',{seed:741,wall:'#c8b8d4',trim:'#6a5a7a',roof:'pelana',roofColor:0x6a3e34,h:3.15,doorOff:-1.4,treeSide:-1,name:'RUMAH MBAK DEWI',vehicle:'motor',vehicleColor:0xc94f6e,tree:'banana',garden:2.1}],
    ['warga-e-selatan1',{seed:751,wall:'#a8d4c0',trim:'#2e6a52',roof:'seng',roofColor:0x7d8a84,h:3.05,doorOff:1.25,name:'RUMAH BANG JAYA',carport:true,vehicle:'motor',vehicleColor:0xe0a83e,laundry:true}],
    ['warga-e-selatan2',{seed:761,wall:'#e8d8a0',trim:'#8a6a2e',roof:'limas',roofColor:0x7a4632,h:3.55,doorOff:-1.5,treeSide:-1,name:'RUMAH BU TINI',vehicle:'motor',vehicleColor:0x37503f,tree:'mango',garden:-2.0}],
    ['warga-w-belakang1',{seed:771,wall:'#d4c8b8',trim:'#7a6a52',roof:'pelana',roofColor:0x8a5a3a,h:3.2,doorOff:1.2,name:'RUMAH PAK WARTO',tree:'banana',garden:2.3,laundry:true}],
    ['warga-w-belakang2',{seed:781,wall:'#b0c4d8',trim:'#46627e',roof:'dak',h:5.7,doorOff:-1.35,treeSide:-1,name:'RUMAH KOS MELATI',balcony:true,vehicle:'motor',vehicleColor:0x4a4a8a,tree:'mango'}],
    ['warga-e-belakang1',{seed:791,wall:'#e0c0b0',trim:'#8a5242',roof:'limas',roofColor:0x5f4438,h:3.45,doorOff:1.45,name:'RUMAH BU WATI',carport:true,vehicle:'car',vehicleColor:0x2e4a3a,tree:'banana'}],
    ['warga-e-belakang2',{seed:801,wall:'#c4d8a8',trim:'#5a7a3e',roof:'pelana',roofColor:0x74452e,h:3.3,doorOff:-1.3,treeSide:-1,name:'RUMAH PAK DEDI',vehicle:'motor',vehicleColor:0xb23a2c,tree:'mango',garden:2.2}],
  ];
  residentSpecs.forEach(([id,spec])=>{
    const k=LAYOUT.find(v=>v.id===id);residentHouse(k,spec);});

  // gang kecil ke baris belakang + selokan + pagar tanaman (akses rumah belakang)
  function gang(x0,x1,z){
    const len=Math.abs(x1-x0),cx=(x0+x1)/2;
    const path=new THREE.Mesh(new THREE.PlaneGeometry(len,1.55),T.paving(8,1));
    path.rotation.x=-Math.PI/2;path.position.set(cx,0.032,z);path.receiveShadow=true;scene.add(path);
    [-0.92,0.92].forEach(dz=>box(len,0.07,0.3,std(0x4c463c,0.95),cx,0.035,z+dz,scene,false));
    // apron sambungan ke trotoar: pad paving + ramp landai, tanpa celah/tumpang
    const endX=Math.abs(x1-roadX(z))<Math.abs(x0-roadX(z))?x1:x0;
    const sd=endX>roadX(z)?1:-1;
    const pad=box(1.5,0.045,1.9,T.paving(2,2),roadX(z)+sd*2.85,0.04,z,scene,false);
    pad.rotation.y=roadYaw(z);
    const ramp=box(0.7,0.04,1.55,T.paving(1,2),roadX(z)+sd*2.15,0.03,z,scene,false);
    ramp.rotation.z=sd*0.08;ramp.rotation.y=roadYaw(z);
    // bollard pendek penanda mulut gang, di luar koridor jalan
    cyl(0.07,0.08,0.62,T.iron(),roadX(z)+sd*3.62,0.31,z+1.05,scene,12);
    for(let x=Math.min(x0,x1)+1.2;x<Math.max(x0,x1)-0.6;x+=2.4)
      potPlant(x,z+(Math.round(x)%2?1.25:-1.25),0.62);
  }
  gang(-4.2,7.4,-4.25);gang(-4.2,8.6,7.25); // ujung timur menyambung trotoar
  gang(12.6,23.6,-11.0);gang(13.6,24.3,7.25); // menyambung trotoar -> rumah belakang
  // kebun timur: bedeng sayur, pisang, mangga, pagar bambu, gubuk alat
  {
    const k=LAYOUT.find(v=>v.id==='kebun-timur');
    vegetableRows(clampFront(k.face,k.x-1.3,k.z-3.4,k.z+1.0,2.35),k.z-1.2,4.6,4.4,0);
    vegetableRows(k.x+2.2,k.z+2.0,2.2,2.6,0);
    bananaTree(k.x-2.7,k.z+2.65,1.08);bananaTree(k.x+2.75,k.z-2.7,0.95);
    mangoTree(k.x+2.55,k.z+0.2,1.0);
    for(let x=k.x-k.w/2+0.3;x<k.x+k.w/2;x+=0.42)
      cyl(0.035,0.04,0.95,T.woodLight(1,1),x,0.48,k.z-k.d/2+0.18,scene,8);
    box(1.5,1.15,1.25,T.wood(2,1),k.x-2.55,0.58,k.z-2.55);
    const hutRoof=box(1.85,0.08,1.6,std(0x8a6a42,0.9),k.x-2.55,1.32,k.z-2.55);hutRoof.rotation.z=0.16;
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.7,0.55),T.label('KEBUN WARGA','#37503f','#f6ead2'));
    sign.position.set(k.x-k.w/2+0.12,1.15,k.z+0.6);sign.rotation.y=-Math.PI/2;scene.add(sign);
  }
  // lapangan kampung: rumput, garis, gawang, bangku, pohon, anak bermain
  {
    const k=LAYOUT.find(v=>v.id==='lapangan');
    const field=new THREE.Mesh(new THREE.PlaneGeometry(k.w-0.5,k.d-0.5),T.ground(8,7));
    field.rotation.x=-Math.PI/2;field.position.set(k.x,0.028,k.z);field.receiveShadow=true;scene.add(field);
    const lineMat=std(0xf2ecd8,0.85);
    const line=(w,d,x,z)=>box(w,0.018,d,lineMat,x,0.045,z,scene,false,false);
    line(k.w-1.4,0.12,k.x,k.z-k.d/2+0.75);line(k.w-1.4,0.12,k.x,k.z+k.d/2-0.75);
    line(0.12,k.d-1.5,k.x-k.w/2+0.75,k.z);line(0.12,k.d-1.5,k.x+k.w/2-0.75,k.z);
    line(k.w-1.4,0.1,k.x,k.z);
    const circle=new THREE.Mesh(new THREE.TorusGeometry(1.35,0.045,8,40),lineMat);
    circle.rotation.x=Math.PI/2;circle.position.set(k.x,0.05,k.z);scene.add(circle);
    [-1,1].forEach(sd=>{
      line(3.4,0.1,k.x,k.z+sd*(k.d/2-2.0));
      line(0.1,1.25,k.x-1.7,k.z+sd*(k.d/2-1.38));
      line(0.1,1.25,k.x+1.7,k.z+sd*(k.d/2-1.38));
      const gz=k.z+sd*(k.d/2-0.78);
      [-1.35,1.35].forEach(dx=>cyl(0.045,0.045,1.65,std(0xe8e2d0,0.5,0.4),k.x+dx,0.83,gz,scene,10));
      const bar=cyl(0.045,0.045,2.8,std(0xe8e2d0,0.5,0.4),k.x,1.66,gz,scene,10);bar.rotation.z=Math.PI/2;
      const net=new THREE.Mesh(new THREE.PlaneGeometry(2.7,1.55),
        new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.16,side:THREE.DoubleSide}));
      net.position.set(k.x,0.82,gz+sd*0.42);scene.add(net);});
    // bangku penonton + pohon peneduh di tepi, tidak masuk lapangan
    [[k.x+k.w/2-0.35,k.z-2.6],[k.x+k.w/2-0.35,k.z+0.2],[k.x-k.w/2+0.35,k.z+2.8]].forEach(p=>{
      box(0.45,0.09,1.7,T.wood(1,2),p[0],0.48,p[1]);
      [-0.65,0.65].forEach(dz=>box(0.42,0.45,0.09,T.iron(),p[0],0.23,p[1]+dz));});
    treeReal(k.x-k.w/2+0.55,k.z-k.d/2+0.65,1.18);
    mangoTree(k.x+k.w/2-0.55,k.z+k.d/2-0.65,0.95);
    bananaTree(k.x-k.w/2+0.6,k.z+k.d/2-0.7,0.9);
    const ball=new THREE.Mesh(new THREE.SphereGeometry(0.24,20,14),std(0xf2ecd8,0.55));
    ball.position.set(k.x+0.8,0.24,k.z+0.7);ball.castShadow=true;scene.add(ball);
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.0,0.62),T.label('LAPANGAN KAMPUNG','#2e6a4a','#ffffff'));
    sign.position.set(k.x+k.w/2-0.12,1.25,k.z-4.25);sign.rotation.y=Math.PI/2;scene.add(sign);
    cyl(0.04,0.04,1.25,T.woodDark(1,1),k.x+k.w/2-0.12,0.62,k.z-4.25,scene,8);
  }

  // kampung tetangga jauh: deret rumah ber-atap genteng di lahan sendiri,
  // bukan menara kotak kota (P2 unslop) — semua di luar kavling LAYOUT & jalan.
  const farFacade=['#e8d9b4','#dfe3c8','#e6c9b8','#cfdde2','#ecd9a8'];
  [[-19,-36,0],[-12.5,-38,1],[21,-39,2],[28,-37,3],[36,14,4],[37,22,0],[-21,24,1],[-22,32,2],[-4,-40,3],[12,-41,4]]
  .forEach((t,i)=>{
    const w=5.6+(i%3)*0.7,d=5.0,h=3.4+(i%4)*0.55;
    box(w,h,d,T.pastel(690+i*7,farFacade[t[2]],3,2),t[0],h/2,t[1]);
    roofPrism(t[0],t[1],w+0.3,d,h,h+1.5,T.roof(2,2));
    for(let fx=-1;fx<=1;fx+=2)
      box(0.75,0.95,0.06,new THREE.MeshStandardMaterial({color:0x6a4a26,emissive:0xffa63e,emissiveIntensity:1.1,roughness:0.4}),
        t[0]+fx*w*0.26,1.7,t[1]+d/2+0.04,scene,false,false);
    treeReal(t[0]+w/2+1.3,t[1]+1.2,0.95);});
  // lahan sekeliling kampung: petak kebun/sawah bertekstur + pohon, mengisi
  // tanah kosong coklat di aerial (di luar kavling x[-12.2,31.9] z[-32.3,33.6]).
  const fieldCols=['#6d7f45','#7d8f4c','#87975a','#5d7042','#7a8452'];
  [[-24,-16,16,20],[-25,6,14,16],[40,-14,16,22],[41,6,14,12],[-2,-44,34,9],[8,41,38,10],[-26,-34,12,10],[38,32,16,12]]
  .forEach((f,i)=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(f[2],f[3]),
      i%2?T.ground(7,7):T.pastel(720+i,fieldCols[i%5],8,8));
    m.rotation.x=-Math.PI/2;m.position.set(f[0],-0.02,f[1]);m.receiveShadow=true;scene.add(m);
    for(let j=0;j<3;j++)treeReal(f[0]+(r()-0.5)*(f[2]-3),f[1]+(r()-0.5)*(f[3]-3),0.9+r()*0.5);});
  // pohon peneduh tepi trotoar (di sudut kavling, tidak menutup akses)
  [[-12.5,-1],[15.5,-1],[21.5,1]].forEach(p=>{
    treeReal(roadX(p[0])+p[1]*3.85,p[0],1.0);});
  motor(6.8,6.2,0.25,0x4a5a7a);          // motor di pekarangan kita
  motor(15.1,-1.6,-0.2,0x7a4a3a);         // motor sisi selatan warung
  // tiang listrik mengikuti lengkung jalan di tepi trotoar timur
  const poleZ=[-15,18.5]; // v6: tiang jarang, jarak wajar ~25m satu sisi jalan
  const poleX=z=>roadX(z)+3.62;
  poleZ.forEach(z=>{
    cyl(0.09,0.12,7.6,std(0x6a625a,0.9),poleX(z),3.8,z,scene,10);
    box(1.5,0.09,0.09,T.woodDark(1,1),poleX(z),7.15,z);
    box(1.1,0.09,0.09,T.woodDark(1,1),poleX(z),6.7,z);});
  const cableMat=std(0x1c1a18,0.9);
  function cable(a,b,sag){
    const mid=a.clone().lerp(b,0.5);mid.y-=sag;
    const curve=new THREE.QuadraticBezierCurve3(a,mid,b);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve,20,0.022,6),cableMat));}
  for(let i=0;i<poleZ.length-1;i++){
    [-0.65,0,0.65].forEach(dx=>{
      cable(new THREE.Vector3(poleX(poleZ[i])+dx,7.15,poleZ[i]),
            new THREE.Vector3(poleX(poleZ[i+1])+dx,7.15,poleZ[i+1]),0.55);});
    cable(new THREE.Vector3(poleX(poleZ[i]),6.7,poleZ[i]),
          new THREE.Vector3(poleX(poleZ[i+1]),6.7,poleZ[i+1]),0.7);}
  cable(new THREE.Vector3(poleX(-15),6.7,-15),new THREE.Vector3(7.6,3.6,-8.6),0.45); // sambungan rumah tukang
  cable(new THREE.Vector3(poleX(18.5),6.7,18.5),new THREE.Vector3(13.9,3.6,5.6),0.45); // sambungan warung
  // lampu jalan selang-seling sisi, offset persis ±3,55 di luar koridor,
  // armatur berkap + glow senja + kolam cahaya di aspal (hemat point light)
  [[-30,-1,0],[-19,1,1],[-6.2,-1,1],[14.8,-1,1],[20,1,0],[27,-1,0],[33,1,0]].forEach(p=>{
    const z=p[0],side=p[1],lx=roadX(z)+side*3.55;
    cyl(0.14,0.18,0.35,T.pastel(605,'#c9bda2',2,1),lx,0.17,z,scene,12); // kaki beton
    cyl(0.055,0.085,5.2,T.iron(),lx,2.6,z,scene,10);
    const arm=cyl(0.038,0.038,1.4,T.iron(),lx-side*0.62,5.18,z,scene,8);
    arm.rotation.z=Math.PI/2-side*0.14;
    const headX=lx-side*1.28;
    const cap=new THREE.Mesh(new THREE.ConeGeometry(0.24,0.2,14),T.iron());
    cap.position.set(headX,5.22,z);cap.castShadow=true;scene.add(cap);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.095,14,10),
      new THREE.MeshStandardMaterial({color:0xfff2d0,emissive:0xffc978,emissiveIntensity:3.0,roughness:0.3}));
    bulb.position.set(headX,5.08,z);scene.add(bulb);
    if(!shadowTex){shadowTex=T.tex(T.softCircle());shadowTex.wrapS=shadowTex.wrapT=THREE.ClampToEdgeWrapping;}
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:shadowTex,color:0xffbe78,
      transparent:true,opacity:0.5,depthWrite:false,blending:THREE.AdditiveBlending}));
    glow.scale.setScalar(1.7);glow.position.set(headX,5.08,z);scene.add(glow);
    const pool=new THREE.Mesh(new THREE.PlaneGeometry(4.6,5.6),
      new THREE.MeshBasicMaterial({map:shadowTex,color:0xffa95e,transparent:true,opacity:0.16,
        depthWrite:false,blending:THREE.AdditiveBlending}));
    pool.rotation.x=-Math.PI/2;pool.position.set(headX,0.045,z);pool.renderOrder=2;scene.add(pool);
    if(p[2]){const pl=new THREE.PointLight(0xffd9a0,11,11,1.9);
      pl.position.set(headX,4.9,z);scene.add(pl);}});


  // objective marker (bouncing cone + ring)
  const marker=new THREE.Group();scene.add(marker);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(0.22,0.5,16),
    new THREE.MeshStandardMaterial({color:0xffc94e,emissive:0xa86a10,emissiveIntensity:0.9,roughness:0.4}));
  cone.rotation.x=Math.PI;cone.position.y=0.55;marker.add(cone);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.045,10,28),
    new THREE.MeshStandardMaterial({color:0xffc94e,emissive:0xa86a10,emissiveIntensity:0.7,roughness:0.4}));
  ring.rotation.x=Math.PI/2;ring.position.y=0.06;marker.add(ring);
  marker.visible=false;refs.marker=marker;

  // garasi penjahit (rolling door setengah terbuka + mobil kecil di dalam)
  {
    const k=LAYOUT[2],gx=k.x+1.2,gz=k.z-4.6;
    box(3.4,2.7,0.18,T.pastel(641,'#e8c8c0',3,2),gx,1.35,gz-1.6);
    box(0.18,2.7,3.2,T.pastel(641,'#e8c8c0',3,2),gx-1.7,1.35,gz);
    box(3.7,0.16,3.6,T.pastel(645,'#d8c6a4',3,2),gx,2.78,gz);
    for(let i=0;i<5;i++)box(0.07,0.34,3.0,std(0x9aa4ac,0.45,0.7),gx+1.72,2.35-i*0.36,gz);
    carportCar(gx+0.35,gz,Math.PI/2,0x7a3a4a);
    clippedSurface(1,gx+0.9,gz-1.6,gz+1.6,0.03,T.pastel(649,'#cbbfa8',1,1)); // drive berhenti di batas kavling
  }
  // sepeda detail (roda, rangka, stang, jok, keranjang)
  function sepeda(x,z,ry,color){
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
    const paint=new THREE.MeshPhysicalMaterial({color:color,roughness:0.3,clearcoat:0.7,metalness:0.3});
    [-0.52,0.52].forEach(dz=>{
      const wheel=new THREE.Mesh(new THREE.TorusGeometry(0.33,0.035,10,28),std(0x1c1a18,0.95));
      wheel.position.set(0,0.34,dz);wheel.castShadow=true;g.add(wheel);
      for(let i=0;i<6;i++){const sp=box(0.02,0.62,0.02,T.steel(),0,0.34,dz,g,false,false);
        sp.rotation.x=i*Math.PI/6;}});
    const tube=(a,b)=>{const d=b.clone().sub(a),len=d.length();
      const m=cyl(0.028,0.028,len,paint,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,g,10);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;};
    const V=(x,y,z)=>new THREE.Vector3(x,y,z);
    tube(V(0,0.34,-0.52),V(0,0.92,-0.18));tube(V(0,0.92,-0.18),V(0,0.98,0.42));
    tube(V(0,0.98,0.42),V(0,0.42,0.05));tube(V(0,0.42,0.05),V(0,0.92,-0.18));
    tube(V(0,0.42,0.05),V(0,0.34,-0.52));tube(V(0,0.98,0.42),V(0,0.34,0.52));
    box(0.24,0.07,0.34,std(0x4a3220,0.8),0,0.98,-0.2,g);            // jok
    const bar=cyl(0.025,0.025,0.56,T.steel(),0,1.12,0.46,g,10);bar.rotation.z=Math.PI/2;
    tube(V(0,0.98,0.42),V(0,1.12,0.46));
    box(0.42,0.3,0.34,T.woodLight(1,1),0,0.78,0.72,g);              // keranjang
    const stand=cyl(0.018,0.018,0.42,T.iron(),-0.16,0.2,-0.3,g,8);stand.rotation.z=0.5;
    g.rotation.z=0.05;contactShadow(x,z,1.1,1.7,0.32);
    return g;}
  sepeda(7.55,5.55,0.35,0x37503f);                                  // sepeda di pekarangan kita
  sepeda(15.15,0.2,-0.3,0xc94f6e);                                 // dekat warung (tidak menutup akses)
  // kendaraan bergerak pelan di jalan berkelok
  refs.vehicles=[];
  const mv1=motor(roadX(-13)+0.95,-13,0,0x2e5a7a);refs.vehicles.push({g:mv1,z:-13,speed:2.6,lane:0.95,dir:1});
  const mv2=carportCar(roadX(17)-0.95,17,Math.PI,0x8a8d90);refs.vehicles.push({g:mv2,z:17,speed:2.1,lane:-0.95,dir:-1});
  const mv3=sepeda(roadX(6)+1.55,6,0,0xe0a83e);refs.vehicles.push({g:mv3,z:6,speed:1.35,lane:1.55,dir:1});
  // 5 warga lain (total 10 NPC) di taman/teras/tepi jalan — tidak menutup akses
  const warga=[
    ['bambang',5.55,-16.2,-1.2],['sinta',7.9,8.9,-1.2],['wiryo',4.7,-19.0,-1.2],
    ['dimas',13.85,-3.1,-1.85],['raka',2.1,-18.0,0.7]];
  refs.warga={};
  warga.forEach(w=>{
    const data=window.WS_NPCS.byId(w[0]);
    const p=window.WS_CHEF.build(scene,Object.assign({x:w[1],z:w[2],rotY:w[3],
      scale:1.12,noApron:true,noSpatula:true},data.look));
    refs.npcs.push(p);refs.warga[w[0]]={data,person:p,x:w[1],z:w[2]};});
  // anak-anak bermain di lapangan (aktivitas hidup, bukan NPC dialog)
  [[-1.8,-20.4,0.8,'#c94f38'],[2.6,-17.2,-0.7,'#2e6a9a'],[0.2,-15.8,2.4,'#e0a83e']].forEach(c=>{
    const kid=window.WS_CHEF.build(scene,{x:c[0],z:c[1],rotY:c[2],scale:0.78,
      noApron:true,noSpatula:true,shirt:c[3],shirtSeed:811,pants:'#33302c',pantsSeed:813});
    refs.npcs.push(kid);});
  // data NPC penghuni rumah + Bu Lastri (posisi untuk dialog)
  refs.npcSpots=[
    {data:window.WS_NPCS.byId('lastri'),x:14.3,z:2.6,shop:true},
    {data:window.WS_NPCS.byId('darto'),x:6.55,z:-7.45},
    {data:window.WS_NPCS.byId('rina'),x:6.95,z:12.15},
    {data:window.WS_NPCS.byId('udin'),x:13.3,z:-4.7},
    {data:window.WS_NPCS.byId('ratna'),x:15.9,z:13.2},
    ...warga.map(w=>({data:window.WS_NPCS.byId(w[0]),x:w[1],z:w[2]}))];
  // pekarangan rumah kita: rumput + setapak gerbang->pintu + kursi teras
  clippedSurface(1,7.18,-5.2,4.4,0.032,T.ground(1,1));
  clippedSurface(1,7.03,2.03,3.18,0.04,T.terasTile(1,1)); // setapak ubin teras ke batas kavling
  box(0.75,0.09,0.45,T.wood(2,1),7.55,0.5,4.65);
  [-0.3,0.3].forEach(dx=>box(0.09,0.46,0.42,T.iron(),7.55+dx,0.24,4.65));
  // pekarangan warung: rumput sisi + setapak pembeli bebas hambatan ke etalase
  [[-1.9],[7.1]].forEach(p=>{
    clippedSurface(-1,15.35,p[0]-1.3,p[0]+1.3,0.03,T.ground(1,1));});
  contactShadow(17.6,2.6,7.6,8.2,0.3);
  refs.LAYOUT=LAYOUT;refs.roadX=roadX;
  refs.auditLayout=function(){
    const rects=LAYOUT.map(k=>({id:k.id,type:k.type,x0:k.x-k.w/2,x1:k.x+k.w/2,z0:k.z-k.d/2,z1:k.z+k.d/2}));
    const overlaps=[];
    for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
      const a=rects[i],b=rects[j];
      const ox=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0);
      const oz=Math.min(a.z1,b.z1)-Math.max(a.z0,b.z0);
      if(ox>0.02&&oz>0.02)overlaps.push({a:a.id,b:b.id,ox:+ox.toFixed(2),oz:+oz.toFixed(2)});}
    const roadViolations=[];
    rects.filter(r=>r.type==='resident'||r.type.startsWith('npc-')||r.type==='rumah-kita'||r.type==='warung-sembako')
      .forEach(r=>{for(let z=r.z0;z<=r.z1;z+=0.4){
        const cx=roadX(z);
        if(r.x0<cx+2.0&&r.x1>cx-2.0){roadViolations.push({id:r.id,z:+z.toFixed(1),roadX:+cx.toFixed(2)});break;}}});
    const field=rects.find(r=>r.type==='lapangan');
    const fieldOverlaps=rects.filter(r=>r!==field&&Math.min(r.x1,field.x1)-Math.max(r.x0,field.x0)>0.02&&Math.min(r.z1,field.z1)-Math.max(r.z0,field.z0)>0.02).map(r=>r.id);
    return {residentHouses:LAYOUT.filter(k=>k.type==='resident'||k.type.startsWith('npc-')).length,
      totalBuildings:LAYOUT.filter(k=>k.type==='resident'||k.type.startsWith('npc-')||k.type==='rumah-kita'||k.type==='warung-sembako').length,
      overlaps,roadViolations,fieldOverlaps,waterBodies:0,
      zones:LAYOUT.map(k=>k.id+':'+k.type)};};
  refs.update=function(t,dt){
    refs.npcs.forEach((p,i)=>p.update(t+i*1.7,dt,{mode:'owner',stirring:false,wokItems:[]}));
    refs.vehicles.forEach(v=>{
      v.z+=v.dir*v.speed*dt;
      if(v.z>35)v.z=-33;if(v.z<-33)v.z=35;
      v.g.position.set(roadX(v.z)+v.lane,0,v.z);
      v.g.rotation.y=(v.dir>0?0:Math.PI)+roadYaw(v.z);});
    // door swing toward target with ease
    refs.doorAngle+=(refs.doorTarget-refs.doorAngle)*Math.min(1,dt*3.2);
    doorPivot.rotation.y=refs.doorAngle;
    refs.rentengan.forEach((s,i)=>{s.rotation.x=Math.sin(t*1.6+i*1.3)*0.07;s.rotation.z=Math.sin(t*1.2+i)*0.04;});
    refs.jemuran.forEach((c,i)=>{c.rotation.x=Math.sin(t*1.8+i*1.1)*0.10;});
    if(refs.banner)refs.banner.rotation.x=Math.sin(t*1.1)*0.02;
    if(marker.visible){marker.children[0].position.y=0.55+Math.abs(Math.sin(t*3.2))*0.22;
      marker.children[1].scale.setScalar(1+Math.sin(t*3.2)*0.12);}
  };
  refs.setMarker=function(x,z,visible){
    marker.position.set(x,0.05,z);marker.visible=!!visible;};
  refs.POS={door:{x:7.6,z:2.6},gate:{x:7.55,z:2.6},shop:{x:14.3,z:2.6},
    owner:{x:15.45,z:2.6},home:{x:2.02,z:1.38}};
  return refs;
}
window.WS_HOOD={build};
})();
