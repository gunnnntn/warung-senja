// Warung Senja — ingredient bowls on the counter + wok chunks
(function(){
'use strict';
const T=window.WS_TEX;
const POS={nasi:[-2.25,0.66],mie:[-1.5,0.66],telur:[-0.75,0.66],ayam:[0.0,0.66],
  cabai:[-2.25,-0.58],bawang:[-1.5,-0.58],sayur:[-0.75,-0.58],kecap:[0.0,-0.58]};
const BOWL_STYLE={nasi:['#ece4d2','#37503f'],mie:['#e8dcc0','#b23a2c'],telur:['#dfe4da','#37503f'],ayam:['#ece4d2','#8a4a34'],
  cabai:['#37503f','#e8d5ae'],bawang:['#e2d3c8','#7a3a4a'],sayur:['#ece4d2','#5d8148'],kecap:['#e8dcc0','#4a2c18']};
function bowl(x,z,style,parent){
  const pts=[];for(let i=0;i<=8;i++){const a=i/8;pts.push(new THREE.Vector2(0.10+Math.sin(a*1.35)*0.24,Math.pow(a,1.5)*0.20));}
  const b=new THREE.Mesh(new THREE.LatheGeometry(pts,28),T.ceramic(style[0].length*7+style[1].length,style[0],style[1]));
  b.position.set(x,1.09,z);b.castShadow=true;b.receiveShadow=true;parent.add(b);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(0.325,0.018,10,32),T.ceramic(55,style[0],style[1]));
  rim.rotation.x=Math.PI/2;rim.position.set(x,1.29,z);rim.castShadow=true;parent.add(rim);return b;}
function labelPlate(text,x,z,parent){
  const c=document.createElement('canvas');c.width=192;c.height=64;const g=c.getContext('2d');
  g.fillStyle='rgba(24,16,10,0.88)';g.beginPath();g.roundRect(2,2,188,60,12);g.fill();
  g.strokeStyle='rgba(244,207,142,0.85)';g.lineWidth=3;g.beginPath();g.roundRect(4,4,184,56,10);g.stroke();
  g.fillStyle='#f6ead2';g.textAlign='center';g.font='bold 30px Georgia,serif';g.fillText(text,96,43);
  const tex=T.tex(c);tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(0.52,0.175),
    new THREE.MeshStandardMaterial({map:tex,transparent:true,roughness:0.85}));
  m.position.set(x,1.16,z+0.40);m.rotation.x=-0.42;parent.add(m);return m;}
function contents(id,x,z,parent,r){
  const g=new THREE.Group();g.position.set(x,1.24,z);parent.add(g);
  const std=(color,rough)=>new THREE.MeshStandardMaterial({color,roughness:rough!==undefined?rough:0.7});
  function add(mesh,px,py,pz){mesh.position.set(px,py,pz);mesh.castShadow=true;g.add(mesh);return mesh;}
  if(id==='nasi'){
    const mound=add(new THREE.Mesh(new THREE.SphereGeometry(0.27,24,16),T.rice()),0,0.02,0);mound.scale.y=0.52;
    for(let i=0;i<36;i++){const a=r()*6.28,rad=r()*0.22;
      const grain=add(new THREE.Mesh(new THREE.CapsuleGeometry(0.012,0.045,3,6),std(0xf6f0dd,0.9)),
        Math.cos(a)*rad,0.13-rad*0.32,Math.sin(a)*rad);grain.rotation.set(r()*3,r()*3,r()*3);}
  }else if(id==='mie'){
    const mound=add(new THREE.Mesh(new THREE.SphereGeometry(0.27,24,16),T.noodle()),0,0.02,0);mound.scale.y=0.5;
    for(let i=0;i<22;i++){const a=r()*6.28,rad=0.05+r()*0.17;
      const loop=add(new THREE.Mesh(new THREE.TorusGeometry(0.055+r()*0.05,0.013,6,18),std(i%3?0xe0bc66:0xc9a24e,0.65)),
        Math.cos(a)*rad,0.12-rad*0.25,Math.sin(a)*rad);
      loop.rotation.set(Math.PI/2+(r()-0.5)*0.9,r()*3,r()*3);}
  }else if(id==='telur'){
    for(let i=0;i<5;i++){const a=i/5*6.28;
      const egg=add(new THREE.Mesh(new THREE.SphereGeometry(0.105,18,14),std(i%2?0xe8d5ae:0xf0e2c4,0.5)),
        Math.cos(a)*0.14,0.05,Math.sin(a)*0.14);egg.scale.y=1.22;egg.rotation.z=(r()-0.5)*0.5;}
    const top=add(new THREE.Mesh(new THREE.SphereGeometry(0.105,18,14),std(0xf4e8cc,0.5)),0,0.15,0);top.scale.y=1.22;
  }else if(id==='ayam'){
    for(let i=0;i<11;i++){const a=r()*6.28,rad=r()*0.18;
      const piece=add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.075+r()*0.04,1),
        std([0xc4906a,0xb07a4a,0xd0a075,0xa06a42][i%4],0.62)),Math.cos(a)*rad,0.05+r()*0.07,Math.sin(a)*rad);
      piece.scale.y=0.75;piece.rotation.set(r()*3,r()*3,r()*3);}
  }else if(id==='cabai'){
    for(let i=0;i<15;i++){const a=r()*6.28,rad=r()*0.18;
      const ch=add(new THREE.Mesh(new THREE.ConeGeometry(0.032,0.24,9),std(i%4?0xa83424:0xc04a2a,0.42)),
        Math.cos(a)*rad,0.06+r()*0.06,Math.sin(a)*rad);
      ch.rotation.set(Math.PI/2+(r()-0.5)*0.8,r()*3,r()*3);}
  }else if(id==='bawang'){
    for(let i=0;i<12;i++){const a=r()*6.28,rad=r()*0.18;
      const sh=add(new THREE.Mesh(new THREE.SphereGeometry(0.062+r()*0.025,14,11),
        std([0x9a6a8a,0x8a5a7c,0xaa7a94,0xe2d3c8][i%4],0.55)),Math.cos(a)*rad,0.045+r()*0.06,Math.sin(a)*rad);
      sh.scale.y=1.18;
      add(new THREE.Mesh(new THREE.ConeGeometry(0.02,0.06,8),std(0x7a4a62,0.7)),sh.position.x,sh.position.y+0.085,sh.position.z);}
  }else if(id==='sayur'){
    const mound=add(new THREE.Mesh(new THREE.SphereGeometry(0.27,20,14),T.leaf()),0,0.01,0);mound.scale.y=0.5;
    for(let i=0;i<18;i++){const a=r()*6.28,rad=r()*0.2;
      const leaf=add(new THREE.Mesh(new THREE.CircleGeometry(0.06+r()*0.045,7),
        new THREE.MeshStandardMaterial({color:[0x5d8148,0x4c7040,0x7d9a58][i%3],roughness:0.85,side:THREE.DoubleSide})),
        Math.cos(a)*rad,0.11-rad*0.28,Math.sin(a)*rad);
      leaf.rotation.set(-Math.PI/2+(r()-0.5)*1.1,r()*3,r()*3);}
    for(let i=0;i<6;i++)add(new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.018,12),std(0xc96a2e,0.6)),
      (r()-0.5)*0.34,0.13,(r()-0.5)*0.34);
  }
  return g;}
function build(scene){
  const r=T.rng(777),hitMeshes=[],groups={};
  window.WS_DATA.INGREDIENTS.forEach(ing=>{
    const [x,z]=POS[ing.id];const g=new THREE.Group();scene.add(g);groups[ing.id]=g;
    if(ing.id==='kecap'){
      const glass=new THREE.MeshStandardMaterial({color:0x2c1808,roughness:0.12,metalness:0.15});
      const body=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.185,0.52,22),glass);
      body.position.set(x,1.35,z);body.castShadow=true;g.add(body);
      const shoulder=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.17,0.16,22),glass);
      shoulder.position.set(x,1.69,z);shoulder.castShadow=true;g.add(shoulder);
      const neck=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.055,0.20,16),glass);
      neck.position.set(x,1.86,z);neck.castShadow=true;g.add(neck);
      const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,0.09,16),
        new THREE.MeshStandardMaterial({color:0xb23a2c,roughness:0.5}));
      cap.position.set(x,1.99,z);cap.castShadow=true;g.add(cap);
      const lab=new THREE.Mesh(new THREE.CylinderGeometry(0.176,0.176,0.26,22,1,true,-0.85,1.7),
        T.label('KECAP MANIS','#e8dcc0','#7a2c1a'));
      lab.position.set(x,1.34,z);lab.rotation.y=Math.PI;g.add(lab);
      bowl(x+0.42,z+0.12,['#ece4d2','#4a2c18'],g);
      const sauce=new THREE.Mesh(new THREE.CircleGeometry(0.24,22),
        new THREE.MeshStandardMaterial({color:0x2c1608,roughness:0.12}));
      sauce.rotation.x=-Math.PI/2;sauce.position.set(x+0.42,1.275,z+0.12);g.add(sauce);
    }else{bowl(x,z,BOWL_STYLE[ing.id],g);contents(ing.id,x,z,g,r);}
    labelPlate(ing.key+' · '+ing.name,x,z,g);
    const hit=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.42,0.85,10),
      new THREE.MeshBasicMaterial({visible:false}));
    hit.position.set(x,1.45,z);hit.userData.ingredient=ing.id;scene.add(hit);hitMeshes.push(hit);
  });
  const spice=new THREE.Group();spice.position.set(0.82,1.09,-0.62);scene.add(spice);
  const jarBody=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.16,0.34,20),
    new THREE.MeshStandardMaterial({color:0xd9a441,roughness:0.9}));
  jarBody.position.y=0.17;jarBody.castShadow=true;spice.add(jarBody);
  const jarGlass=new THREE.Mesh(new THREE.CylinderGeometry(0.165,0.165,0.40,20),
    new THREE.MeshStandardMaterial({color:0xe8ddc8,transparent:true,opacity:0.25,roughness:0.08,metalness:0.2}));
  jarGlass.position.y=0.20;spice.add(jarGlass);
  const jarLid=new THREE.Mesh(new THREE.CylinderGeometry(0.175,0.175,0.06,20),T.brass());
  jarLid.position.y=0.43;jarLid.castShadow=true;spice.add(jarLid);
  const spiceLab=new THREE.Mesh(new THREE.PlaneGeometry(0.24,0.15),T.label('BUMBU SPESIAL','#7a2c1a','#f4cf8e'));
  spiceLab.position.set(0,0.18,0.168);spice.add(spiceLab);
  labelPlate('B · Bumbu',0.82,-0.62,scene);
  const spiceHit=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.34,0.8,10),
    new THREE.MeshBasicMaterial({visible:false}));
  spiceHit.position.set(0.82,1.4,-0.62);spiceHit.userData.spice=true;scene.add(spiceHit);hitMeshes.push(spiceHit);
  const flyers=[];
  function flyToWok(id){
    const [x,z]=POS[id],ing=window.WS_DATA.ingredientById(id);
    const m=new THREE.Mesh(new THREE.IcosahedronGeometry(0.11,1),
      new THREE.MeshStandardMaterial({color:ing.color,roughness:0.6}));
    m.castShadow=true;scene.add(m);
    flyers.push({m,t:0,from:new THREE.Vector3(x,1.45,z),to:new THREE.Vector3(1.72,1.62,0.02)});}
  function updateFlyers(dt){
    for(let i=flyers.length-1;i>=0;i--){const f=flyers[i];f.t+=dt*2.4;
      if(f.t>=1){scene.remove(f.m);flyers.splice(i,1);continue;}
      f.m.position.lerpVectors(f.from,f.to,f.t);
      f.m.position.y+=Math.sin(f.t*Math.PI)*0.85;
      f.m.rotation.x+=dt*9;f.m.rotation.y+=dt*7;f.m.scale.setScalar(1-f.t*0.35);}}
  function addChunks(chunksGroup,id){
    const ing=window.WS_DATA.ingredientById(id);
    const g=new THREE.Group();g.userData.ingredient=id;
    const rr=T.rng(id.length*131+id.charCodeAt(0)*17);
    const mat=new THREE.MeshStandardMaterial({color:ing.color,roughness:0.6});
    const mat2=new THREE.MeshStandardMaterial({color:new THREE.Color(ing.color).multiplyScalar(0.78),roughness:0.65});
    for(let i=0;i<13;i++){
      const a=rr()*6.28,rad=rr()*0.36;let mesh;
      if(id==='cabai')mesh=new THREE.Mesh(new THREE.ConeGeometry(0.028,0.15,8),mat);
      else if(id==='sayur')mesh=new THREE.Mesh(new THREE.CircleGeometry(0.055,7),
        new THREE.MeshStandardMaterial({color:ing.color,roughness:0.85,side:THREE.DoubleSide}));
      else if(id==='mie')mesh=new THREE.Mesh(new THREE.TorusGeometry(0.06,0.014,6,16),mat);
      else if(id==='kecap')mesh=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,0.012,14),
        new THREE.MeshStandardMaterial({color:0x2c1608,roughness:0.15}));
      else mesh=new THREE.Mesh(new THREE.IcosahedronGeometry((id==='nasi'?0.032:0.04)+rr()*0.028,1),i%3?mat:mat2);
      mesh.position.set(Math.cos(a)*rad,0.01+rr()*0.035,Math.sin(a)*rad);
      mesh.rotation.set(rr()*3,rr()*3,rr()*3);
      mesh.castShadow=true;mesh.userData.baseY=mesh.position.y;mesh.userData.phase=rr()*6.28;
      g.add(mesh);}
    chunksGroup.add(g);return g;}
  return {hitMeshes,groups,flyToWok,updateFlyers,addChunks,POS};}
window.WS_ING={build};
})();
