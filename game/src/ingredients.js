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
  const std=(color,rough,extra)=>new THREE.MeshStandardMaterial(Object.assign({color,roughness:rough!==undefined?rough:0.7},extra||{}));
  function add(mesh,px,py,pz){mesh.position.set(px,py,pz);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);return mesh;}
  // soft contact AO disc under contents
  const aoTex=T.tex(T.softCircle());aoTex.wrapS=aoTex.wrapT=THREE.ClampToEdgeWrapping;
  const ao=new THREE.Mesh(new THREE.CircleGeometry(0.30,24),
    new THREE.MeshBasicMaterial({map:aoTex,transparent:true,opacity:0.42,depthWrite:false,color:0x1a0f06}));
  ao.rotation.x=-Math.PI/2;ao.position.y=-0.135;g.add(ao);
  if(id==='nasi'){
    const mound=add(new THREE.Mesh(new THREE.SphereGeometry(0.27,28,18),T.rice()),0,0.02,0);mound.scale.y=0.52;
    const grainMat=std(0xf8f2e2,0.82),grainMat2=std(0xe9dec2,0.88);
    for(let i=0;i<110;i++){const a=r()*6.28,rad=Math.sqrt(r())*0.235;
      const grain=add(new THREE.Mesh(new THREE.CapsuleGeometry(0.0105,0.05,3,6),i%3?grainMat:grainMat2),
        Math.cos(a)*rad,0.145-rad*rad*0.85,Math.sin(a)*rad);grain.rotation.set(r()*3,r()*3,r()*3);}
    // a few steam-kissed fried shallots on top
    for(let i=0;i<10;i++){const a=r()*6.28,rad=r()*0.13;
      add(new THREE.Mesh(new THREE.TorusGeometry(0.02,0.007,6,12),std(0xb07a3a,0.6)),Math.cos(a)*rad,0.16,Math.sin(a)*rad)
        .rotation.set(Math.PI/2,0,r()*3);}
  }else if(id==='mie'){
    const mound=add(new THREE.Mesh(new THREE.SphereGeometry(0.27,28,18),T.noodle()),0,0.02,0);mound.scale.y=0.5;
    const noodleMats=[std(0xe6c26e,0.55),std(0xd4ab52,0.6),std(0xf0d088,0.5)];
    for(let i=0;i<46;i++){const a=r()*6.28,rad=0.03+Math.sqrt(r())*0.19;
      // curly strand: small helix tube
      const pts=[];for(let k=0;k<=8;k++){const t=k/8;pts.push(new THREE.Vector3((t-0.5)*0.16,Math.sin(t*12.6)*0.018,Math.cos(t*12.6)*0.018));}
      const strand=add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),16,0.0115,6),noodleMats[i%3]),
        Math.cos(a)*rad,0.125-rad*0.22,Math.sin(a)*rad);
      strand.rotation.set((r()-0.5)*0.7,r()*3.14,(r()-0.5)*0.7);}
  }else if(id==='telur'){
    for(let i=0;i<5;i++){const a=i/5*6.28;
      const egg=add(new THREE.Mesh(new THREE.SphereGeometry(0.105,22,16),T.eggShell()),
        Math.cos(a)*0.14,0.05,Math.sin(a)*0.14);egg.scale.set(0.92,1.24,0.92);egg.rotation.z=(r()-0.5)*0.5;}
    const top=add(new THREE.Mesh(new THREE.SphereGeometry(0.105,22,16),T.eggShell()),0,0.15,0);top.scale.set(0.92,1.24,0.92);
    // one cracked-open fried egg beside the shells: white + glossy yolk
    const white=add(new THREE.Mesh(new THREE.CircleGeometry(0.13,20),std(0xf6efdd,0.45)),0.20,0.035,0.17);
    white.rotation.x=-Math.PI/2;white.scale.set(1.25,0.85,1);
    const yolk=add(new THREE.Mesh(new THREE.SphereGeometry(0.052,18,12),
      std(0xe89a26,0.22,{emissive:0x5a2c04,emissiveIntensity:0.35})),0.20,0.055,0.17);yolk.scale.y=0.62;
  }else if(id==='ayam'){
    const chick=T.chicken(),fat=std(0xeed9b4,0.5),bone=std(0xf0e6d2,0.7);
    for(let i=0;i<13;i++){const a=r()*6.28,rad=Math.sqrt(r())*0.185;
      const piece=add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.072+r()*0.042,2),chick),
        Math.cos(a)*rad,0.05+r()*0.075,Math.sin(a)*rad);
      piece.scale.set(1+r()*0.4,0.72,0.85+r()*0.3);piece.rotation.set(r()*3,r()*3,r()*3);
      // fat cap + occasional bone tip
      const cap=add(new THREE.Mesh(new THREE.SphereGeometry(0.045,12,9),fat),
        piece.position.x+(r()-0.5)*0.05,piece.position.y+0.045,piece.position.z+(r()-0.5)*0.05);
      cap.scale.set(1.3,0.45,1);cap.rotation.y=r()*3;
      if(i%4===0){const b=add(new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.02,0.11,8),bone),
        piece.position.x+0.06,piece.position.y+0.03,piece.position.z);b.rotation.z=1.1+r()*0.5;}}
  }else if(id==='cabai'){
    const skin=T.chiliSkin(),stem=std(0x4c7040,0.8);
    for(let i=0;i<17;i++){const a=r()*6.28,rad=Math.sqrt(r())*0.18;
      // curved chili body via bent cone segments
      const ch=new THREE.Group();ch.position.set(Math.cos(a)*rad,0.055+r()*0.065,Math.sin(a)*rad);
      ch.rotation.set(Math.PI/2+(r()-0.5)*0.9,r()*3,r()*3);g.add(ch);
      let px=0,py=0;
      for(let seg=0;seg<4;seg++){const part=new THREE.Mesh(new THREE.ConeGeometry(0.034-seg*0.007,0.075,10),skin);
        part.position.set(px,py+seg*0.055,0);part.rotation.z=seg*0.22;part.castShadow=true;ch.add(part);px+=seg*0.012;}
      const st=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.02,0.07,8),stem);
      st.position.set(-0.01,-0.05,0);st.rotation.z=0.5;ch.add(st);}
    // sliced rings showing seeds
    for(let i=0;i<7;i++){const ring=add(new THREE.Mesh(new THREE.TorusGeometry(0.026,0.011,8,16),skin),
      (r()-0.5)*0.36,0.13,(r()-0.5)*0.36);ring.rotation.set(Math.PI/2+(r()-0.5),0,r()*3);
      add(new THREE.Mesh(new THREE.CircleGeometry(0.02,10),std(0xf2dfae,0.8)),ring.position.x,ring.position.y+0.004,ring.position.z)
        .rotation.x=-Math.PI/2;}
  }else if(id==='bawang'){
    const skin=T.shallotSkin(),cut=std(0xe8d8e2,0.55);
    for(let i=0;i<13;i++){const a=r()*6.28,rad=Math.sqrt(r())*0.18;
      const sh=add(new THREE.Mesh(new THREE.SphereGeometry(0.06+r()*0.026,18,14),skin),
        Math.cos(a)*rad,0.045+r()*0.06,Math.sin(a)*rad);
      sh.scale.set(0.92,1.22,0.92);sh.rotation.z=(r()-0.5)*0.6;
      // papery stripes
      for(let sLine=0;sLine<3;sLine++){const stripe=add(new THREE.Mesh(new THREE.TorusGeometry(0.058,0.004,6,20),std(0xd8b8cc,0.7)),
        sh.position.x,sh.position.y+(sLine-1)*0.035,sh.position.z);stripe.rotation.x=Math.PI/2;stripe.scale.set(1,1,0.6);}
      add(new THREE.Mesh(new THREE.ConeGeometry(0.018,0.065,8),std(0x7a4a62,0.75)),sh.position.x,sh.position.y+0.09,sh.position.z);}
    // halved shallot showing rings
    const half=add(new THREE.Mesh(new THREE.SphereGeometry(0.065,18,12,0,Math.PI*2,0,Math.PI/2),cut),0.19,0.10,0.15);
    half.rotation.x=Math.PI;
    for(let ringI=1;ringI<=3;ringI++){const ring=add(new THREE.Mesh(new THREE.TorusGeometry(ringI*0.016,0.0035,6,20),std(0xb08aa4,0.6)),
      0.19,0.105,0.15);ring.rotation.x=Math.PI/2;}
  }else if(id==='sayur'){
    const mound=add(new THREE.Mesh(new THREE.SphereGeometry(0.27,24,16),T.leaf()),0,0.01,0);mound.scale.y=0.5;
    const vein=T.leafVein();
    for(let i=0;i<26;i++){const a=r()*6.28,rad=Math.sqrt(r())*0.21;
      // veined leaf: bent plane
      const geo=new THREE.PlaneGeometry(0.15,0.09,6,2),pos=geo.attributes.position;
      for(let v=0;v<pos.count;v++){const px=pos.getX(v);pos.setZ(v,Math.sin((px/0.15+0.5)*Math.PI)*0.028);}
      geo.computeVertexNormals();
      const leaf=add(new THREE.Mesh(geo,vein),Math.cos(a)*rad,0.115-rad*0.26,Math.sin(a)*rad);
      leaf.rotation.set(-Math.PI/2+(r()-0.5)*0.9,r()*3,r()*3);}
    // carrot coins with ring detail + tomato wedges
    for(let i=0;i<7;i++){const cx=(r()-0.5)*0.34,cz=(r()-0.5)*0.34;
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.037,0.037,0.02,16),std(0xc96a2e,0.5)),cx,0.135,cz);
      const ring=add(new THREE.Mesh(new THREE.TorusGeometry(0.02,0.004,6,16),std(0xe89a52,0.55)),cx,0.147,cz);
      ring.rotation.x=Math.PI/2;}
    for(let i=0;i<4;i++){const wedge=add(new THREE.Mesh(new THREE.SphereGeometry(0.07,16,12,0,1.5,0.5,1.9),T.tomatoSkin()),
      (r()-0.5)*0.3,0.12,(r()-0.5)*0.3);wedge.rotation.set(r()*3,r()*3,r()*3);}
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
      if(f.t>=1){scene.remove(f.m);f.m.geometry.dispose();f.m.material.dispose();flyers.splice(i,1);continue;}
      f.m.position.lerpVectors(f.from,f.to,f.t);
      f.m.position.y+=Math.sin(f.t*Math.PI)*0.85;
      f.m.rotation.x+=dt*9;f.m.rotation.y+=dt*7;f.m.scale.setScalar(1-f.t*0.35);}}
  function addChunks(chunksGroup,id){
    const ing=window.WS_DATA.ingredientById(id);
    const g=new THREE.Group();g.userData.ingredient=id;
    const rr=T.rng(id.length*131+id.charCodeAt(0)*17);
    const std=(color,rough,extra)=>new THREE.MeshStandardMaterial(Object.assign({color,roughness:rough},extra||{}));
    const mats={
      nasi:[std(0xf6f0dd,0.58),std(0xe9dec2,0.62)],
      mie:[std(0xe6c26e,0.34),std(0xd4ab52,0.4)],
      telur:[std(0xf6efdd,0.34),std(0xe89a26,0.16)],
      ayam:[T.chicken(),std(0xeed9b4,0.36)],
      cabai:[T.chiliSkin(),std(0xf2dfae,0.8)],
      bawang:[T.shallotSkin(),std(0xe8d8e2,0.4)],
      sayur:[T.leafVein(),std(0xc96a2e,0.36)],
      kecap:[std(0x2c1608,0.07),std(0x3d2010,0.1)],
    }[id]||[std(ing.color,0.6),std(ing.color,0.65)];
    const count=id==='nasi'?42:id==='mie'?30:20;
    for(let i=0;i<count;i++){
      const a=rr()*6.28,rad=Math.sqrt(rr())*0.37;let mesh;
      if(id==='nasi')mesh=new THREE.Mesh(new THREE.CapsuleGeometry(0.011,0.052,3,6),mats[i%2]);
      else if(id==='mie'){const pts=[];for(let k=0;k<=8;k++){const t=k/8;pts.push(new THREE.Vector3((t-0.5)*0.17,Math.sin(t*12.6)*0.02,Math.cos(t*12.6)*0.02));}
        mesh=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),14,0.012,6),mats[i%2]);}
      else if(id==='telur')mesh=i%3===0?new THREE.Mesh(new THREE.SphereGeometry(0.045,14,10),mats[1])
        :new THREE.Mesh(new THREE.CircleGeometry(0.055+rr()*0.03,12),mats[0]);
      else if(id==='cabai')mesh=i%4===0?new THREE.Mesh(new THREE.TorusGeometry(0.026,0.011,8,16),mats[0])
        :new THREE.Mesh(new THREE.ConeGeometry(0.028,0.15,9),mats[0]);
      else if(id==='sayur'){if(i%4===0)mesh=new THREE.Mesh(new THREE.CylinderGeometry(0.036,0.036,0.02,14),mats[1]);
        else{const geo=new THREE.PlaneGeometry(0.14,0.085,6,2),pos=geo.attributes.position;
          for(let v=0;v<pos.count;v++){const px=pos.getX(v);pos.setZ(v,Math.sin((px/0.14+0.5)*Math.PI)*0.026);}
          geo.computeVertexNormals();mesh=new THREE.Mesh(geo,mats[0]);}}
      else if(id==='kecap')mesh=new THREE.Mesh(new THREE.CylinderGeometry(0.06+rr()*0.05,0.06+rr()*0.05,0.012,16),mats[i%2]);
      else if(id==='ayam')mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(0.042+rr()*0.03,2),i%5===0?mats[1]:mats[0]);
      else mesh=new THREE.Mesh(new THREE.SphereGeometry(0.04+rr()*0.02,14,11),i%4===0?mats[1]:mats[0]);
      mesh.position.set(Math.cos(a)*rad,0.012+rr()*0.04,Math.sin(a)*rad);
      mesh.rotation.set(id==='telur'&&i%3!==0?-Math.PI/2+(rr()-0.5)*0.5:rr()*3,rr()*3,rr()*3);
      if(id==='telur'&&i%3===0)mesh.scale.y=0.6;
      mesh.castShadow=true;mesh.receiveShadow=true;
      mesh.userData.baseY=mesh.position.y;mesh.userData.phase=rr()*6.28;
      mesh.userData.baseColor=mesh.material.color?mesh.material.color.clone():new THREE.Color(0xffffff);
      mesh.userData.sharedMat=!!mesh.material.map;
      g.add(mesh);}
    chunksGroup.add(g);return g;}
  return {hitMeshes,groups,flyToWok,updateFlyers,addChunks,POS};}
window.WS_ING={build};
})();
