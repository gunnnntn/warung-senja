// Warung Senja v5 — neighborhood: two-storey Indonesian house (ours) across a
// kampung street from a one-storey warung sembako (different shape), based on
// housing research: pastel plaster facade, clay-tile pelana roof, teras +
// iron/brick fence, nako windows, balcony with iron railing, toren water tank,
// TV antenna, jemuran, potted plants, paving/asphalt gang, power poles + cables,
// street lamp. Warung: etalase kaca, rentengan sachet, galon row, LPG 3kg
// hijau, showcase fridge, rice sack + glass box, scale, candy jars, banner,
// bench, bright lamp. Fictional generic brands only.
(function(){
'use strict';
const T=window.WS_TEX;
let sceneRef=null;
function box(w,h,d,mat,x,y,z,parent,cast=true,recv=true){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=recv;(parent||sceneRef).add(m);return m;}
function cyl(rt,rb,h,mat,x,y,z,parent,seg=18){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat);
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;(parent||sceneRef).add(m);return m;}
const std=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r===undefined?0.85:r,metalness:m||0});

function roofPrism(cx,cz,w,d,eaveY,ridgeY,mat,parent){
  // pelana roof: ridge along z, two sloped slabs + gable triangles
  const g=new THREE.Group();(parent||sceneRef).add(g);
  const slopeLen=Math.hypot(w/2,ridgeY-eaveY)+0.35;
  const ang=Math.atan2(ridgeY-eaveY,w/2);
  [-1,1].forEach(s=>{
    const slab=box(slopeLen,0.12,d+0.7,mat,cx+s*w/4,(eaveY+ridgeY)/2+0.05,cz,g);
    slab.rotation.z=-s*ang;});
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

  // ---------- street + sidewalks (kampung gang) ----------
  const street=new THREE.Mesh(new THREE.PlaneGeometry(4.0,34),T.asphalt(2,14));
  street.rotation.x=-Math.PI/2;street.position.set(10.7,0.01,1);street.receiveShadow=true;scene.add(street);
  for(let z=-14;z<16;z+=2.2){const dash=box(0.14,0.012,1.1,std(0xd8d2c2,0.9),10.7,0.025,z,scene,false,false);}
  [[8.15],[13.25]].forEach(sx=>{
    const walk=new THREE.Mesh(new THREE.PlaneGeometry(1.1,34),T.paving(1,14));
    walk.rotation.x=-Math.PI/2;walk.position.set(sx[0],0.02,1);walk.receiveShadow=true;scene.add(walk);});
  const yard=new THREE.Mesh(new THREE.PlaneGeometry(1.9,10.4),T.paving(2,8));
  yard.rotation.x=-Math.PI/2;yard.position.set(7.95,0.02,1.65);yard.receiveShadow=true;scene.add(yard);
  // drain covers + puddle sheen
  for(let z=-8;z<12;z+=5)box(0.5,0.03,0.8,T.iron(),12.45,0.03,z,scene,false);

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
  // balcony door-window upper east
  nakoWindow(7.26,5.5,5.0,Math.PI/2,true,1.15,1.5);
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
  // exterior stair yard -> balcony (visible tangga)
  for(let i=0;i<11;i++){
    const f=i/10;
    box(0.85,0.09,0.34,T.paving(1,1),7.95,0.25+f*4.35,6.55-f*1.9);}
  const stairRail=cyl(0.03,0.03,4.9,iron,8.42,2.75,5.6,scene,10);
  stairRail.rotation.x=Math.atan2(1.9,4.35)+0.0;stairRail.rotation.z=0;
  stairRail.rotation.set(1.15,0,0);
  // teras: canopy over door, lamp, house number, meteran, AC unit, pots, sandals
  const canopy=box(1.5,0.09,2.0,T.roof(2,1),7.85,2.78,2.6);canopy.rotation.z=-0.28;
  [-1,1].forEach(s=>{const post=cyl(0.045,0.045,2.45,T.woodDark(1,1),8.45,1.22,2.6+s*0.88,scene,10);});
  const terasLamp=new THREE.PointLight(0xffc98a,9,7,1.9);terasLamp.position.set(7.9,2.55,2.6);scene.add(terasLamp);
  const lampBulb=new THREE.Mesh(new THREE.SphereGeometry(0.075,14,10),
    new THREE.MeshStandardMaterial({color:0xffd9a0,emissive:0xffb45e,emissiveIntensity:2.4,roughness:0.3}));
  lampBulb.position.set(7.45,2.62,2.6);scene.add(lampBulb);
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(0.42,0.3),T.label('No. 12','#37503f','#f6ead2'));
  plate.position.set(7.24,1.95,3.55);plate.rotation.y=Math.PI/2;scene.add(plate);
  box(0.14,0.42,0.3,std(0xd8d2c2,0.6),7.28,1.7,1.55); // meteran listrik
  box(0.34,0.62,0.85,std(0xc9c4b8,0.55,0.3),7.42,3.6,4.4); // AC outdoor
  const acFan=cyl(0.24,0.24,0.04,std(0x8d9296,0.5,0.5),7.62,3.6,4.4,scene,20);acFan.rotation.z=Math.PI/2;
  potPlant(7.75,1.45,1);potPlant(7.8,3.85,0.85);potPlant(7.7,-0.6,1.1);potPlant(7.85,6.15,0.9);
  // sandals by the door
  [-0.14,0.14].forEach(dz=>{const s=box(0.3,0.035,0.11,std(0x37503f,0.9),7.55,0.04,2.6+dz);
    s.rotation.y=dz*1.4;});
  // fence + gate east yard
  fenceRun(8.72,-3.2,6.7,2.0,3.2);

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
  box(0.7,0.09,1.5,T.paving(1,1),7.45,0.045,2.6); // threshold step
  refs.doorPivot=doorPivot;refs.doorAngle=0;refs.doorTarget=0;

  // ---------- WARUNG SEMBAKO: one storey, wide, different shape ----------
  const warung=new THREE.Group();scene.add(warung);refs.warung=warung;
  const wWall=T.pastel(521,'#e6e0c4',5,2),wTrim=T.pastel(523,'#2e6a4a',3,1);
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
  const wCanopy=box(1.7,0.08,6.2,std(0x7d8a84,0.55,0.6),13.05,3.02,2.6,warung);
  wCanopy.rotation.z=0.30;
  [-2.7,2.7].forEach(dz=>cyl(0.05,0.05,2.75,T.iron(),12.45,1.37,2.6+dz,warung,10));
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
  const etalase=new THREE.Group();etalase.position.set(13.55,0,2.6);warung.add(etalase);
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
    const strip=new THREE.Group();strip.position.set(12.62,2.72,2.6+dz);warung.add(strip);
    for(let i=0;i<7;i++){
      const sachet=box(0.03,0.17,0.24,std(goodsCols[(si+i)%8],0.65),0,-0.12-i*0.185,0,strip);
      sachet.rotation.x=(r()-0.5)*0.14;}
    refs.rentengan.push(strip);});
  // galon row (blue water gallons)
  for(let i=0;i<4;i++){
    const gz=4.85+i*0.0, gx=13.05, gzz=4.55+i*0.42;
    const galon=cyl(0.19,0.20,0.52,new THREE.MeshStandardMaterial({color:0x7ab8d9,transparent:true,opacity:0.75,roughness:0.25}),
      gx,0.26,gzz,warung,18);
    cyl(0.07,0.13,0.16,std(0x4a8ab8,0.4),gx,0.60,gzz,warung,14);
    cyl(0.075,0.075,0.07,std(0x2e6a9a,0.5),gx,0.71,gzz,warung,12);}
  // LPG 3kg hijau row
  for(let i=0;i<4;i++){
    const gz=-0.25+i*0.44;
    cyl(0.17,0.18,0.42,std(0x3e9a4e,0.45,0.3),13.05,0.21,gz,warung,18);
    const dome=new THREE.Mesh(new THREE.SphereGeometry(0.17,18,10,0,Math.PI*2,0,Math.PI/2),std(0x358a44,0.45,0.3));
    dome.position.set(13.05,0.42,gz);dome.castShadow=true;warung.add(dome);
    cyl(0.05,0.05,0.1,T.brass(),13.05,0.62,gz,warung,10);}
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
  sack.scale.set(1,0.78,0.85);sack.position.set(13.3,0.32,5.55);sack.castShadow=true;warung.add(sack);
  const riceBox=new THREE.Group();riceBox.position.set(13.15,0,0.95);warung.add(riceBox);
  box(0.62,0.55,0.62,T.woodDark(1,1),0,0.28,0,riceBox);
  box(0.54,0.4,0.54,glassMat,0,0.72,0,riceBox,false,false);
  box(0.5,0.26,0.5,T.rice(),0,0.65,0,riceBox);
  const price=new THREE.Mesh(new THREE.PlaneGeometry(0.4,0.24),T.label('BERAS 12rb','#f6ead2','#a83c2a'));
  price.position.set(-0.29,0.78,0);price.rotation.y=-Math.PI/2;riceBox.add(price);
  // plastic bench + crates + broom
  const bench=box(0.45,0.09,1.5,std(0x4a7ab8,0.7),12.75,0.48,5.9,warung);
  [-0.6,0.6].forEach(dz=>box(0.4,0.45,0.09,std(0x3e6a9a,0.7),12.75,0.23,5.9+dz,warung));
  box(0.55,0.4,0.55,T.wood(1,1),13.2,0.2,-0.85,warung);
  box(0.5,0.35,0.5,T.woodLight(1,1),13.25,0.58,-0.85,warung);
  const broom=cyl(0.025,0.025,1.3,T.woodLight(1,1),13.65,0.75,4.62,warung,8);broom.rotation.z=0.35;
  const broomHead=new THREE.Mesh(new THREE.ConeGeometry(0.16,0.45,10),std(0xc9a85e,1));
  broomHead.position.set(13.88,0.22,4.62);broomHead.rotation.z=0.35;broomHead.castShadow=true;warung.add(broomHead);
  potPlant(12.7,6.6,0.9);potPlant(12.75,-1.25,1);

  // owner character behind etalase (smooth human, batik + hijab)
  const owner=window.WS_CHEF.build(scene,{x:14.45,z:2.6,rotY:Math.PI/2,scale:1.13,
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

  // ---------- kampung context: neighbour houses, poles, cables, lamp ----------
  function neighbour(x,z,ry,pastel,roofScale){
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
    box(5.2,2.9,4.6,T.pastel(541+((x+z)|0),pastel,4,2),0,1.45,0,g);
    roofPrism(0,0,6.0,5.4,2.9,4.3,T.roof(4,3),g);
    return g;}
  neighbour(4.5,-9.5,0,'#d9e2e8');       // west side north
  neighbour(16.5,11.5,0,'#e8d3c8');      // east side south
  neighbour(4.0,12.5,0,'#dfe8d0');       // west side south
  neighbour(17,-6.5,0,'#e3dcc8');        // east side north
  // trees along street
  [[8.0,-6.5],[8.1,9.5],[13.4,-3.8],[13.3,8.6]].forEach(p=>{
    cyl(0.09,0.15,1.7,T.woodDark(1,2),p[0],0.85,p[1],scene,8);
    for(let i=0;i<3;i++){const blob=new THREE.Mesh(new THREE.IcosahedronGeometry(0.95-i*0.18,1),T.leaf());
      blob.position.set(p[0]+(r()-0.5)*0.4,2.1+i*0.6,p[1]+(r()-0.5)*0.4);blob.castShadow=true;scene.add(blob);}});
  // power poles + sagging cables
  const poleZ=[-9,-1,7,15];
  poleZ.forEach(z=>{
    cyl(0.09,0.12,7.6,std(0x6a625a,0.9),12.45,3.8,z,scene,10);
    box(1.5,0.09,0.09,T.woodDark(1,1),12.45,7.15,z);
    box(1.1,0.09,0.09,T.woodDark(1,1),12.45,6.7,z);});
  const cableMat=std(0x1c1a18,0.9);
  function cable(a,b,sag){
    const mid=a.clone().lerp(b,0.5);mid.y-=sag;
    const curve=new THREE.QuadraticBezierCurve3(a,mid,b);
    const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,20,0.022,6),cableMat);
    scene.add(tube);}
  for(let i=0;i<poleZ.length-1;i++){
    [-0.65,0,0.65].forEach(dx=>{
      cable(new THREE.Vector3(12.45+dx,7.15,poleZ[i]),new THREE.Vector3(12.45+dx,7.15,poleZ[i+1]),0.55);});
    cable(new THREE.Vector3(12.45,6.7,poleZ[i]),new THREE.Vector3(12.45,6.7,poleZ[i+1]),0.7);}
  cable(new THREE.Vector3(12.45,6.7,-1),new THREE.Vector3(7.3,4.4,1.55),0.5);   // service drop to our house
  cable(new THREE.Vector3(12.45,6.7,7),new THREE.Vector3(13.9,3.6,5.6),0.4);    // to warung
  // street lamp
  cyl(0.06,0.09,5.2,T.iron(),12.4,2.6,3.8,scene,10);
  const lampArm=cyl(0.04,0.04,1.3,T.iron(),11.85,5.15,3.8,scene,8);lampArm.rotation.z=Math.PI/2-0.18;
  const streetBulb=new THREE.Mesh(new THREE.SphereGeometry(0.11,14,10),
    new THREE.MeshStandardMaterial({color:0xfff2d0,emissive:0xffd98a,emissiveIntensity:2.6,roughness:0.3}));
  streetBulb.position.set(11.25,5.05,3.8);scene.add(streetBulb);
  const streetLight=new THREE.PointLight(0xffd9a0,12,12,1.9);streetLight.position.set(11.25,4.9,3.8);scene.add(streetLight);

  // objective marker (bouncing cone + ring)
  const marker=new THREE.Group();scene.add(marker);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(0.22,0.5,16),
    new THREE.MeshStandardMaterial({color:0xffc94e,emissive:0xa86a10,emissiveIntensity:0.9,roughness:0.4}));
  cone.rotation.x=Math.PI;cone.position.y=0.55;marker.add(cone);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.045,10,28),
    new THREE.MeshStandardMaterial({color:0xffc94e,emissive:0xa86a10,emissiveIntensity:0.7,roughness:0.4}));
  ring.rotation.x=Math.PI/2;ring.position.y=0.06;marker.add(ring);
  marker.visible=false;refs.marker=marker;

  refs.update=function(t,dt){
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
  refs.POS={door:{x:7.6,z:2.6},gate:{x:8.72,z:2.6},shop:{x:12.55,z:2.6},
    owner:{x:14.45,z:2.6},home:{x:2.02,z:1.38}};
  return refs;
}
window.WS_HOOD={build};
})();
