// Warung Senja — kitchen interior + perkotaan senja di luar jendela (v6)
(function(){
'use strict';
const T=window.WS_TEX;
const _geoCache=new Map(),_stdCache=new Map();
function _boxGeo(w,h,d){const k=`b${w},${h},${d}`;if(!_geoCache.has(k))_geoCache.set(k,new THREE.BoxGeometry(w,h,d));return _geoCache.get(k);}
function _cylGeo(rt,rb,h,seg){const k=`c${rt},${rb},${h},${seg}`;if(!_geoCache.has(k))_geoCache.set(k,new THREE.CylinderGeometry(rt,rb,h,seg));return _geoCache.get(k);}
function box(w,h,d,mat,x,y,z,parent,cast=true,recv=true){
  const m=new THREE.Mesh(_boxGeo(w,h,d),mat);
  m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=recv;(parent||sceneRef).add(m);return m;}
function cyl(rt,rb,h,mat,x,y,z,parent,seg=20){
  const m=new THREE.Mesh(_cylGeo(rt,rb,h,seg),mat);
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;(parent||sceneRef).add(m);return m;}
let sceneRef=null;
const std=(c,r,m)=>{const k=`${c},${r},${m}`;if(!_stdCache.has(k))_stdCache.set(k,new THREE.MeshStandardMaterial({color:c,roughness:r===undefined?0.85:r,metalness:m||0}));return _stdCache.get(k);};

function buildSky(scene){
  const geo=new THREE.SphereGeometry(110,32,18);
  const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{sunDir:{value:new THREE.Vector3(-0.55,0.22,-0.8).normalize()}},
    vertexShader:'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:`varying vec3 vDir;uniform vec3 sunDir;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        float h=clamp(vDir.y,-0.05,1.0);
        vec3 top=vec3(0.20,0.34,0.55);vec3 mid=vec3(0.55,0.62,0.72);
        vec3 low=vec3(0.98,0.72,0.45);vec3 hor=vec3(1.0,0.58,0.32);
        vec3 col=mix(hor,low,smoothstep(0.0,0.10,h));
        col=mix(col,mid,smoothstep(0.08,0.34,h));
        col=mix(col,top,smoothstep(0.32,0.75,h));
        float s=max(dot(normalize(vDir),sunDir),0.0);
        col+=vec3(1.0,0.62,0.30)*pow(s,18.0)*0.55;
        col+=vec3(1.0,0.78,0.48)*pow(s,220.0)*2.4;
        col+=vec3(1.0,0.9,0.72)*pow(s,1400.0)*4.0;
        col+=(hash(gl_FragCoord.xy)-0.5)*0.012;
        gl_FragColor=vec4(col,1.0);
      }`});
  const sky=new THREE.Mesh(geo,mat);sky.position.set(0,0,-20);scene.add(sky);
  // clouds
  const cloudTex=T.tex(T.cloudCanvas(97));cloudTex.wrapS=cloudTex.wrapT=THREE.ClampToEdgeWrapping;
  const r=T.rng(1234);
  for(let i=0;i<16;i++){
    const sm=new THREE.SpriteMaterial({map:cloudTex,transparent:true,opacity:0.35+r()*0.4,depthWrite:false,fog:false,
      color:i%3?0xffe4c8:0xf7c9a8});
    const sp=new THREE.Sprite(sm);
    sp.position.set(-55+r()*110,10+r()*20,-62-r()*25);
    sp.scale.set(18+r()*24,5+r()*6,1);scene.add(sp);
  }
  return mat;
}

function buildOutside(scene){
  // v6: perkotaan datar di luar jendela dapur — blok rumah/ruko rapi menghadap
  // jalan utara, atap genteng/limas/dak, menara jauh. TIDAK ada gunung,
  // tidak ada rumah di tengah jalan/di lereng.
  const r=T.rng(2026);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(190,110),T.ground(36,20));
  ground.rotation.x=-Math.PI/2;ground.position.set(0,-0.06,-62);ground.receiveShadow=true;scene.add(ground);
  // jalan utara melintang + trotoar + marka
  const road=new THREE.Mesh(new THREE.PlaneGeometry(120,4.6),T.asphalt(24,1));
  road.rotation.x=-Math.PI/2;road.position.set(0,0.0,-47.5);road.receiveShadow=true;scene.add(road);
  [-44.9,-50.1].forEach(z=>{
    const walk=new THREE.Mesh(new THREE.PlaneGeometry(120,1.2),T.paving(28,1));
    walk.rotation.x=-Math.PI/2;walk.position.set(0,0.015,z);walk.receiveShadow=true;scene.add(walk);});
  for(let x=-56;x<58;x+=4)box(1.8,0.014,0.16,std(0xe4ddc8,0.85),x,0.02,-47.5,scene,false,false);
  const wallCols=['#e8d9b4','#dfe6da','#e8c8c0','#d9e2e8','#f0e6d2','#e3dcc8'];
  const winLit=new THREE.MeshStandardMaterial({color:0x6a4a26,emissive:0xffa63e,emissiveIntensity:1.6,roughness:0.4});
  const winDark=new THREE.MeshStandardMaterial({color:0x2c3840,roughness:0.15,metalness:0.4});
  function cityHouse(x,z,w,h,d,faceSouth,roofKind,seed){
    const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
    const wall=T.pastel(seed,wallCols[seed%wallCols.length],4,3);
    box(w,h,d,wall,0,h/2,0,g);
    box(w+0.15,0.4,d+0.15,T.pastel(seed+1,'#9a7a5c',4,1),0,0.2,0,g);
    if(roofKind==='limas'){
      const cone=new THREE.Mesh(new THREE.ConeGeometry(1,1.9,4,1),T.roof(5,4));
      cone.scale.set(w*0.74,1,d*0.74);cone.rotation.y=Math.PI/4;
      cone.position.y=h+0.95;cone.castShadow=true;g.add(cone);
      box(w+0.7,0.14,d+0.7,T.woodDark(2,1),0,h+0.03,0,g);
    }else if(roofKind==='dak'){
      box(w+0.4,0.3,d+0.4,T.pastel(seed+2,'#d8c6a4',4,2),0,h+0.15,0,g);
      const toren=cyl(0.5,0.5,0.85,std(0x2c4a6e,0.45,0.15),-w/4,h+0.72,0,g,18);
    }else{
      const slopeLen=Math.hypot(w/2,1.6)+0.4,ang=Math.atan2(1.6,w/2);
      [-1,1].forEach(s=>{
        const slab=box(slopeLen,0.12,d+0.8,T.roof(4,3),s*w/4,h+0.82,0,g);
        slab.rotation.z=-s*ang;});
      const ridge=cyl(0.13,0.13,d+0.8,T.roof(2,1),0,h+1.68,0,g,10);ridge.rotation.x=Math.PI/2;
    }
    const fz=faceSouth?d/2+0.04:-d/2-0.04;
    box(0.85,1.95,0.08,T.woodDark(1,2),(r()-0.5)*w*0.4,0.98,fz,g);
    const floors=h>4.6?2:1;
    for(let fl=0;fl<floors;fl++)for(let i=0;i<3;i++){
      box(0.72,0.95,0.06,r()<0.55?winLit:winDark,-w/2+0.95+i*(w-1.9)/2,1.75+fl*2.7,fz,g,false,false);}
    // pekarangan depan + pagar rendah + pohon
    const yardZ=faceSouth?d/2+1.15:-d/2-1.15;
    const lawn=new THREE.Mesh(new THREE.PlaneGeometry(w,2.2),T.ground(3,1));
    lawn.rotation.x=-Math.PI/2;lawn.position.set(0,0.02,yardZ);lawn.receiveShadow=true;g.add(lawn);
    box(w,0.5,0.14,T.pastel(seed+3,'#b08a6a',4,1),0,0.25,faceSouth?d/2+2.25:-d/2-2.25,g);
    return g;
  }
  // deret seberang jalan utara (menghadap selatan ke kita), kavling rapi
  const rowA=[[-26,3.4,'pelana'],[-18.5,6.0,'dak'],[-11,3.4,'limas'],[-3.5,6.0,'pelana'],
              [4,3.4,'dak'],[11.5,6.0,'limas'],[19,3.4,'pelana'],[26.5,6.0,'dak']];
  rowA.forEach((h,i)=>cityHouse(h[0],-55.5,6.6,h[1],5.6,true,h[2],710+i*7));
  // deret belakang lebih jauh + menara kota
  const rowB=[[-22,6.0,'limas'],[-13,9.0,'dak'],[-4,6.0,'pelana'],[5,9.0,'dak'],[14,6.0,'limas'],[23,9.0,'pelana']];
  rowB.forEach((h,i)=>cityHouse(h[0],-65,7.4,h[1],6.2,true,h[2],760+i*7));
  [[-34,-58,6],[30,-60,7.5],[44,-52,5.5],[-46,-54,6.5]].forEach((t,i)=>{
    box(6.4,t[2],6,T.pastel(790+i*7,wallCols[i%wallCols.length],3,4),t[0],t[2]/2,t[1]);
    box(6.9,0.32,6.5,T.pastel(795+i,'#d8c6a4',3,2),t[0],t[2]+0.16,t[1]); // dak + lisplang
    cyl(0.5,0.5,0.85,std(0x2c4a6e,0.45,0.15),t[0]-1.6,t[2]+0.75,t[1],scene,18); // toren
    for(let fy=1.8;fy<t[2]-0.6;fy+=2.4)for(let fx=-1;fx<=1;fx++)
      box(0.8,1.0,0.06,winLit,t[0]+fx*1.9,fy,t[1]+3.04,scene,false,false);});
  // pohon peneduh trotoar + lampu jalan tepi (tidak menutup akses)
  const trunkMat=T.woodDark(1,2),leafMat=T.leaf();
  function tree(x,z,s){
    const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);scene.add(g);
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.16,1.9,9),trunkMat);
    trunk.position.y=0.95;trunk.castShadow=true;g.add(trunk);
    for(let i=0;i<5;i++){
      const blob=new THREE.Mesh(new THREE.IcosahedronGeometry(0.85-i*0.09,2),leafMat);
      const pos=blob.geometry.attributes.position;
      for(let v=0;v<pos.count;v++)pos.setXYZ(v,pos.getX(v)*(1+(r()-0.5)*0.4),
        pos.getY(v)*0.82*(1+(r()-0.5)*0.35),pos.getZ(v)*(1+(r()-0.5)*0.4));
      blob.geometry.computeVertexNormals();
      blob.position.set((r()-0.5)*0.8,2.4+i*0.36,(r()-0.5)*0.8);
      blob.castShadow=true;g.add(blob);}
  }
  [-24,-15,-6,3,12,21,30].forEach(x=>tree(x,-44.55,1.0+r()*0.25));
  tree(-7.6,-41.5,1.05);tree(4.8,-41.5,1.0);
  [-19,0,19].forEach(x=>{
    cyl(0.06,0.09,5.2,T.iron(),x,2.6,-44.7,scene,10);
    const arm=cyl(0.04,0.04,1.35,T.iron(),x,5.15,-45.3,scene,8);arm.rotation.x=Math.PI/2-0.16;
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.11,14,10),
      new THREE.MeshStandardMaterial({color:0xfff2d0,emissive:0xffd98a,emissiveIntensity:2.6,roughness:0.3}));
    bulb.position.set(x,5.02,-45.9);scene.add(bulb);});
  // kabel + tiang jarang di seberang (satu sisi, jarak wajar)
  const poleX=[-28,2,32];
  poleX.forEach(x=>{
    cyl(0.09,0.12,7.6,std(0x6a625a,0.9),x,3.8,-50.6,scene,10);
    box(1.5,0.09,0.09,T.woodDark(1,1),x,7.15,-50.6);});
  const cableMat=std(0x1c1a18,0.9);
  for(let i=0;i<poleX.length-1;i++)[-0.65,0,0.65].forEach(dx=>{
    const a=new THREE.Vector3(poleX[i]+dx,7.15,-50.6),b=new THREE.Vector3(poleX[i+1]+dx,7.15,-50.6);
    const mid=a.clone().lerp(b,0.5);mid.y-=0.9;
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(
      new THREE.QuadraticBezierCurve3(a,mid,b),24,0.022,6),cableMat));});
  const glowTex=T.tex(T.softCircle());glowTex.wrapS=glowTex.wrapT=THREE.ClampToEdgeWrapping;
  rowA.forEach(h=>{
    const sm=new THREE.SpriteMaterial({map:glowTex,transparent:true,opacity:0.42,depthWrite:false,color:0xffb45e});
    const sp=new THREE.Sprite(sm);sp.position.set(h[0],1.7,-51.6);sp.scale.set(2.6,2.6,1);scene.add(sp);});
}


// Gas flames live UNDER the wok: geometry height is hard-capped (maxH) so even at
// full heat (shader scale tops out at 1.0) tips stay below the wok wall curve and
// can never poke through the wok or the food. depthTest stays ON so the wok body
// occludes flames behind it; depthWrite off + renderOrder keeps additive sorting sane.
function flameRing(radius,count,scale,maxH,tilt){
  const group=new THREE.Group();
  const mat=new THREE.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,
    blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    uniforms:{uTime:{value:0},uHeat:{value:0.6}},
    vertexShader:`varying vec2 vUv;varying float vY;uniform float uTime;uniform float uHeat;
      void main(){vUv=uv;vec3 p=position;float sway=sin(uTime*11.0+position.x*40.0+position.z*31.0)*0.16*uv.y;
      p.x+=sway*0.05;p.z+=cos(uTime*9.0+position.x*30.0)*0.02*uv.y;
      p.y*=0.42+uHeat*0.58;vY=uv.y;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
    fragmentShader:`varying vec2 vUv;varying float vY;uniform float uHeat;
      void main(){float a=pow(1.0-vY,1.35)*(0.5+0.5*uHeat);
        vec3 col=mix(vec3(0.16,0.42,1.0),vec3(0.45,0.78,1.0),vY);
        col=mix(col,vec3(0.75,0.88,1.0),smoothstep(0.55,0.0,vY)*0.3);
        col=mix(col,vec3(1.0,0.55,0.18),smoothstep(0.82,1.0,vY)*0.3);
        gl_FragColor=vec4(col*1.35,a*0.78);}`});
  const geo=new THREE.ConeGeometry(0.048*scale,maxH,7,3,true);
  geo.translate(0,maxH/2,0);
  for(let i=0;i<count;i++){
    const a=i/count*Math.PI*2;
    const cone=new THREE.Mesh(geo,mat);
    cone.position.set(Math.cos(a)*radius,0,Math.sin(a)*radius);
    cone.rotation.z=Math.cos(a)*tilt;cone.rotation.x=-Math.sin(a)*tilt;
    cone.renderOrder=2;
    group.add(cone);
  }
  group.userData.mat=mat;
  return group;
}

function steamSystem(scene,count,origin,spread,riseH,tint){
  const tex=T.tex(T.softCircle());tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
  const parts=[];const r=T.rng(count*7+3);
  for(let i=0;i<count;i++){
    const sm=new THREE.SpriteMaterial({map:tex,transparent:true,opacity:0,depthTest:true,depthWrite:false,color:tint||0xf4ede2});
    const sp=new THREE.Sprite(sm);sp.renderOrder=6;scene.add(sp);
    parts.push({sp,phase:r(),speed:0.11+r()*0.12,ox:(r()-0.5)*spread,oz:(r()-0.5)*spread,sway:r()*6.28,size:0.42+r()*0.55,layer:i%3});
  }
  return {update(t,level){
    parts.forEach(p=>{
      const life=(p.phase+t*p.speed)%1;
      p.sp.position.set(origin.x+p.ox+Math.sin(t*1.3+p.sway+life*4)*0.09*life,
        origin.y+life*riseH,origin.z+p.oz+Math.cos(t*1.1+p.sway)*0.05*life);
      const s=p.size*(0.5+life*1.9);p.sp.scale.set(s,s*(0.82+p.layer*0.14),1);
      p.sp.material.rotation=Math.sin(t*0.4+p.sway)*0.6+life*1.4;
      p.sp.material.opacity=level*Math.sin(life*Math.PI)*(0.19+p.layer*0.07);
    });}};
}

function build(scene){
  sceneRef=scene;
  const refs={};
  const skyMat=buildSky(scene);refs.skyMat=skyMat;
  buildOutside(scene);

  // ---- room shell ----
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(15,11),T.tileCracked(7,5));
  floor.rotation.x=-Math.PI/2;floor.position.set(0,0,1.2);floor.receiveShadow=true;scene.add(floor);
  // polished-wear sheen streaks on floor (fake reflection of window/lamps)
  const sheenTex=T.tex(T.softCircle());sheenTex.wrapS=sheenTex.wrapT=THREE.ClampToEdgeWrapping;
  [[-2.4,1.6,4.6,7,0xffb45e,0.16],[1.7,1.9,3.2,4.5,0xffc98a,0.12],[-0.2,3.4,6,3,0xffe0b8,0.07]].forEach(sh=>{
    const m=new THREE.Mesh(new THREE.PlaneGeometry(sh[2],sh[3]),
      new THREE.MeshBasicMaterial({map:sheenTex,transparent:true,opacity:sh[5],depthWrite:false,color:sh[4],blending:THREE.AdditiveBlending}));
    m.rotation.x=-Math.PI/2;m.rotation.z=0.5;m.position.set(sh[0],0.012,sh[1]);scene.add(m);});
  // contact AO discs helper
  refs.aoDisc=(x,y,z,rad,op)=>{const m=new THREE.Mesh(new THREE.CircleGeometry(rad,24),
    new THREE.MeshBasicMaterial({map:sheenTex,transparent:true,opacity:op||0.4,depthWrite:false,color:0x140a04}));
    m.rotation.x=-Math.PI/2;m.position.set(x,y,z);scene.add(m);return m;};
  const wallMat=T.plaster(4,2),wallMat2=T.plasterWarm(4,2);
  // back wall with window opening x[-4.3,-1.1] y[1.55,3.75], wall x[-7,7] h4.7 z=-3.4
  const WZ=-3.4;
  box(2.7,4.7,0.22,wallMat,-5.65,2.35,WZ);            // left of window
  box(8.1,4.7,0.22,wallMat,2.95,2.35,WZ);             // right of window
  box(3.2,1.55,0.22,wallMat,-2.7,0.775,WZ);           // below window
  box(3.2,0.95,0.22,wallMat,-2.7,4.225,WZ);           // above window
  const sideL=box(0.22,4.7,11,wallMat2,-7,2.35,1.2);sideL.castShadow=false;
  // east wall with a real door opening z[2.05,3.15] y[0,2.3] (v5: exit to street)
  const sideR1=box(0.22,4.7,6.35,wallMat2,7,2.35,-1.125);sideR1.castShadow=false;
  const sideR2=box(0.22,4.7,3.55,wallMat2,7,2.35,4.925);sideR2.castShadow=false;
  const lintel=box(0.22,2.4,1.1,wallMat2,7,3.5,2.6);lintel.castShadow=false;
  // wainscot wood strip + baseboard
  box(14,0.85,0.06,T.woodDark(6,1),0,0.425,WZ+0.14,scene,false);
  // ceiling beams
  for(let i=0;i<4;i++)box(14,0.24,0.3,T.woodDark(5,1),0,4.55,-2.6+i*2.1,scene,false);
  box(14,0.1,11,T.woodDark(6,4),0,4.78,1.2,scene,false);

  // window frame + mullions + sill + curtains
  const frameMat=T.woodDark(2,1);
  box(3.44,0.14,0.3,frameMat,-2.7,3.82,WZ);box(3.44,0.14,0.34,frameMat,-2.7,1.48,WZ);
  box(0.14,2.48,0.3,frameMat,-4.37,2.65,WZ);box(0.14,2.48,0.3,frameMat,-1.03,2.65,WZ);
  box(0.07,2.2,0.12,frameMat,-2.7,2.65,WZ);box(3.2,0.07,0.12,frameMat,-2.7,2.65,WZ);
  box(0.05,2.2,0.1,frameMat,-3.5,2.65,WZ);box(0.05,2.2,0.1,frameMat,-1.9,2.65,WZ);
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(3.2,2.2),
    new THREE.MeshStandardMaterial({color:0xffd9ae,transparent:true,opacity:0.10,roughness:0.08,metalness:0.3}));
  glass.position.set(-2.7,2.65,WZ-0.05);scene.add(glass);
  // curtain rod + wavy curtains
  const rod=cyl(0.03,0.03,4.1,T.brass(),-2.7,3.98,WZ+0.32);rod.rotation.z=Math.PI/2;
  function curtain(x){
    const geo=new THREE.PlaneGeometry(0.68,2.5,18,10);
    const pos=geo.attributes.position;
    for(let v=0;v<pos.count;v++){const px=pos.getX(v),py=pos.getY(v);
      pos.setZ(v,Math.sin(px*16)*0.075*(1.15-(py+1.25)/2.5*0.4));}
    geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,T.curtain());m.position.set(x,2.68,WZ+0.32);
    m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
  refs.curtainL=curtain(-4.42);refs.curtainR=curtain(-0.98);
  // herb pots on sill
  [-3.9,-3.35,-1.55].forEach((x,i)=>{
    cyl(0.11,0.085,0.17,T.ceramic(90+i,'#a85f43','#e8d5ae'),x,1.64,WZ+0.22);
    const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(0.15,1),T.leaf());
    bush.position.set(x,1.85,WZ+0.22);bush.castShadow=true;scene.add(bush);});

  // soot-stained plaster panel behind stove + shelves (smoke years)
  const soot=new THREE.Mesh(new THREE.PlaneGeometry(4.6,3.1),T.sootPlaster(2,1.4));
  soot.position.set(2.15,2.55,WZ+0.125);soot.receiveShadow=true;scene.add(soot);
  // calendar poster + small photo frame left wall area
  const poster=new THREE.Mesh(new THREE.PlaneGeometry(0.72,0.96),T.poster());
  poster.position.set(-5.55,2.85,WZ+0.14);poster.rotation.z=-0.02;poster.receiveShadow=true;scene.add(poster);
  box(0.78,0.05,0.04,T.woodDark(1,1),-5.55,3.36,WZ+0.14,scene,false);
  // god-ray shaft from window + floating dust motes
  const rayMat=new THREE.MeshBasicMaterial({color:0xffc98a,transparent:true,opacity:0.06,depthWrite:false,
    blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false});
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(1.15,2.3,7.5,20,1,true),rayMat);
  shaft.position.set(-1.15,2.15,0.4);shaft.rotation.set(1.12,0,0.62);scene.add(shaft);
  refs.shaft=shaft;
  const dustGeo=new THREE.BufferGeometry();const dustN=260,dustPos=new Float32Array(dustN*3);const dr=T.rng(4242);
  for(let i=0;i<dustN;i++){const tt=dr();dustPos[i*3]=-3.6+tt*4.6+(dr()-0.5)*1.6;
    dustPos[i*3+1]=3.4-tt*2.6+(dr()-0.5)*1.1;dustPos[i*3+2]=-3.1+tt*5.4+(dr()-0.5)*1.4;}
  dustGeo.setAttribute('position',new THREE.BufferAttribute(dustPos,3));
  const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xffe2b0,size:0.035,transparent:true,opacity:0.75,
    depthWrite:false,blending:THREE.AdditiveBlending,map:sheenTex}));
  scene.add(dust);refs.dust=dust;
  // birds crossing the sunset outside
  refs.birds=[];
  const birdMat=new THREE.MeshBasicMaterial({color:0x2c2018,side:THREE.DoubleSide,fog:false});
  for(let i=0;i<7;i++){const bird=new THREE.Group();
    [-1,1].forEach(side=>{const wing=new THREE.Mesh(new THREE.PlaneGeometry(0.85,0.22),birdMat);
      wing.position.x=side*0.42;wing.rotation.z=side*0.45;bird.add(wing);});
    bird.position.set(-26+i*3.2,9.5+(i%3)*1.3,-34-i*1.5);bird.scale.setScalar(1.15);
    scene.add(bird);refs.birds.push(bird);}

  // ---- counter ----
  const counterTop=box(7.6,0.14,2.15,T.wood(3,1),0,1.02,0.02);
  refs.counterTopY=1.09;
  box(7.3,0.95,1.9,T.woodDark(4,1),0,0.5,0.02);
  // counter front panels
  for(let i=0;i<6;i++)box(1.02,0.68,0.05,T.wood(1,1),-3.05+i*1.22,0.52,0.99,scene,false);
  box(7.6,0.09,0.08,T.woodLight(4,1),0,0.95,1.06,scene,false);
  // stools in front
  [-2.4,0,2.4].forEach(x=>{
    cyl(0.34,0.34,0.09,T.woodLight(1,1),x,0.68,2.35);
    cyl(0.05,0.07,0.64,T.woodDark(1,1),x,0.32,2.35);
    cyl(0.26,0.3,0.05,T.woodDark(1,1),x,0.03,2.35);
    const fr=new THREE.Mesh(new THREE.TorusGeometry(0.24,0.022,8,24),T.woodDark(1,1));
    fr.rotation.x=Math.PI/2;fr.position.set(x,0.24,2.35);fr.castShadow=true;scene.add(fr);});

  // ---- stove + wok ----
  const stove=box(1.9,0.16,1.15,T.steel(),2.05,1.17,-0.12);
  box(1.9,0.5,1.05,T.iron(),2.05,0.86,-0.12);
  // knobs
  [1.55,2.05,2.55].forEach(x=>{const k=cyl(0.055,0.055,0.07,T.iron(),x,0.98,0.43);k.rotation.x=Math.PI/2;});
  const burnerMat=T.iron();
  cyl(0.42,0.46,0.07,burnerMat,1.72,1.28,0.02);
  cyl(0.3,0.34,0.07,burnerMat,2.62,1.28,-0.42);
  // grate bars
  for(let i=0;i<4;i++){const b=box(0.85,0.035,0.07,burnerMat,1.72,1.33,0.02);b.rotation.y=i*Math.PI/4;}
  // burner caps the flames emerge from
  cyl(0.40,0.44,0.045,burnerMat,1.72,1.325,0.02,scene,28);
  cyl(0.16,0.19,0.05,burnerMat,1.72,1.33,0.02,scene,20);
  cyl(0.28,0.31,0.045,burnerMat,2.62,1.325,-0.42,scene,24);
  // Flame heights capped against the wok lathe curve (wok base y1.34, rim y1.64,
  // food y1.545): outer ring tips reach ~y1.46 at r0.46 (wall there ~y1.58),
  // inner/core tips stay below the wall above them. Full heat cannot exceed this.
  refs.flameMain=flameRing(0.38,20,1,0.165,0.52);refs.flameMain.position.set(1.72,1.315,0.02);scene.add(refs.flameMain);
  refs.flameMain2=flameRing(0.24,14,0.75,0.085,0.38);refs.flameMain2.position.set(1.72,1.315,0.02);scene.add(refs.flameMain2);
  refs.flamePot=flameRing(0.30,14,0.8,0.10,0.45);refs.flamePot.position.set(2.62,1.315,-0.42);scene.add(refs.flamePot);
  refs.flameLight=new THREE.PointLight(0x5a8cff,0.0,4.5,1.8);refs.flameLight.position.set(1.72,1.5,0.15);scene.add(refs.flameLight);
  refs.wokLight=new THREE.PointLight(0xff9a4e,0.0,3.5,1.8);refs.wokLight.position.set(1.72,1.75,0.35);scene.add(refs.wokLight);

  // wok (lathe)
  const wokPts=[];for(let i=0;i<=10;i++){const a=i/10;wokPts.push(new THREE.Vector2(0.06+Math.sin(a*1.25)*0.52,Math.pow(a,1.6)*0.30));}
  const wok=new THREE.Mesh(new THREE.LatheGeometry(wokPts,40),T.wokIron());
  wok.position.set(1.72,1.34,0.02);wok.castShadow=true;wok.receiveShadow=true;scene.add(wok);
  refs.wok=wok;wok.userData.isWok=true;
  [-1,1].forEach(s=>{const h=new THREE.Mesh(new THREE.TorusGeometry(0.13,0.028,10,20),T.wokIron());
    h.position.set(1.72+s*0.56,1.60,0.02);h.rotation.y=Math.PI/2;h.castShadow=true;scene.add(h);});
  // long wooden wok handle angling toward the cook (iron neck + wood grip)
  const neck=cyl(0.035,0.045,0.34,T.wokIron(),2.42,1.66,0.30,scene,12);
  neck.rotation.z=1.12;neck.rotation.y=-0.42;
  const grip=cyl(0.042,0.05,0.48,T.wood(1,1),2.66,1.74,0.41,scene,14);
  grip.rotation.z=1.12;grip.rotation.y=-0.42;
  const foodDisc=new THREE.Mesh(new THREE.CircleGeometry(0.46,28),T.wokFood(71));
  foodDisc.rotation.x=-Math.PI/2;foodDisc.position.set(1.72,1.545,0.02);foodDisc.receiveShadow=true;scene.add(foodDisc);
  refs.wokFood=foodDisc;foodDisc.userData.isWok=true;
  const oilDisc=new THREE.Mesh(new THREE.CircleGeometry(0.45,30),T.oil());
  oilDisc.rotation.x=-Math.PI/2;oilDisc.position.set(1.72,1.552,0.02);scene.add(oilDisc);
  refs.oilDisc=oilDisc;oilDisc.renderOrder=1;oilDisc.material.depthWrite=false;
  const sauceDisc=new THREE.Mesh(new THREE.CircleGeometry(0.43,30),
    new THREE.MeshPhysicalMaterial({color:0x341a0a,roughness:0.1,clearcoat:1,clearcoatRoughness:0.18,
      transparent:true,opacity:0.82,depthWrite:false}));
  sauceDisc.rotation.x=-Math.PI/2;sauceDisc.position.set(1.72,1.558,0.02);
  sauceDisc.renderOrder=1;sauceDisc.visible=false;scene.add(sauceDisc);
  refs.sauceDisc=sauceDisc;
  refs.flameCore=flameRing(0.13,10,0.55,0.045,0.25);refs.flameCore.position.set(1.72,1.315,0.02);scene.add(refs.flameCore);
  // oil splatter particles (burst while stirring / on ingredient add via update)
  const splatN=90,splatGeo=new THREE.BufferGeometry(),splatPos=new Float32Array(splatN*3),splatVel=[];
  for(let i=0;i<splatN;i++){splatPos[i*3+1]=-10;splatVel.push({x:0,y:0,z:0,life:0});}
  splatGeo.setAttribute('position',new THREE.BufferAttribute(splatPos,3));
  const splat=new THREE.Points(splatGeo,new THREE.PointsMaterial({color:0xffd98a,size:0.045,transparent:true,opacity:0.95,
    depthWrite:false,blending:THREE.AdditiveBlending,map:sheenTex}));
  splat.renderOrder=5;scene.add(splat);refs.splat={points:splat,pos:splatPos,vel:splatVel,geo:splatGeo,acc:0};
  refs.chunks=new THREE.Group();refs.chunks.position.set(1.72,1.56,0.02);scene.add(refs.chunks);
  // spatula resting in wok (animated while stirring)
  const spatula=new THREE.Group();spatula.position.set(1.72,1.56,0.02);scene.add(spatula);
  const sHandle=cyl(0.028,0.032,0.85,T.woodLight(1,1),0.30,0.30,0,spatula,10);sHandle.rotation.z=-0.85;
  const sBlade=box(0.24,0.02,0.19,T.steel(),-0.02,0.02,0,spatula);sBlade.rotation.z=0.35;
  refs.spatula=spatula;
  // pot on second burner with lid ajar + broth
  const pot=cyl(0.34,0.30,0.42,T.steel(),2.62,1.53,-0.42,scene,28);
  const broth=new THREE.Mesh(new THREE.CircleGeometry(0.31,24),T.mat('broth',()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
    x.fillStyle='#b57a34';x.fillRect(0,0,128,128);const rr=T.rng(6);
    for(let i=0;i<260;i++){x.fillStyle=['#c98f42','#9a6428','#e0aa58','#5d8148'][rr()*4|0];x.beginPath();x.arc(rr()*128,rr()*128,2+rr()*5,0,6.3);x.fill();}return c;},{nStr:1.6,rough:0.25}));
  broth.rotation.x=-Math.PI/2;broth.position.set(2.62,1.72,-0.42);scene.add(broth);
  const lid=cyl(0.36,0.36,0.045,T.steel(),2.86,1.80,-0.62,scene,28);lid.rotation.z=0.5;lid.rotation.x=0.25;
  cyl(0.05,0.05,0.07,T.woodDark(1,1),2.98,1.90,-0.68);

  refs.steamWok=steamSystem(scene,44,new THREE.Vector3(1.72,1.68,0.02),0.55,1.55);
  refs.steamPot=steamSystem(scene,20,new THREE.Vector3(2.62,1.80,-0.42),0.4,1.15);
  refs.steamServed=steamSystem(scene,16,new THREE.Vector3(3.05,1.32,0.48),0.42,0.85);
  // dark smoke for burnt wok (recoloured steam sprites)
  refs.smoke=steamSystem(scene,26,new THREE.Vector3(1.72,1.72,0.02),0.5,2.1,0x55483c);
  refs.smokeLevel=0;

  // cutting board + knife + chopped chilies
  const board=box(0.95,0.05,0.62,T.woodLight(1,1),-3.15,1.12,0.42);board.rotation.y=0.12;
  const knifeBlade=box(0.42,0.015,0.09,T.steel(),-3.22,1.16,0.40);knifeBlade.rotation.y=-0.5;
  const knifeHandle=cyl(0.03,0.035,0.26,T.woodDark(1,1),-2.98,1.16,0.52,scene,10);
  knifeHandle.rotation.z=Math.PI/2;knifeHandle.rotation.y=-0.5;
  const r=T.rng(555);
  const chiliMat=new THREE.MeshStandardMaterial({color:0xa83424,roughness:0.45});
  for(let i=0;i<16;i++){const ch=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.02,8),chiliMat);
    ch.position.set(-3.3+r()*0.4,1.155,0.28+r()*0.3);ch.castShadow=true;scene.add(ch);}
  // towel folded over a rail on the cabinet FRONT, left end, entirely below the
  // counter top (y<0.95): it can never cover the wok, food, served plate or hands.
  // (v3 hung it at x2.92 z0.80 in front of the served plate — Gun's bug report.)
  const rail=cyl(0.02,0.02,0.72,T.brass(),-3.28,0.94,1.13,scene,10);rail.rotation.z=Math.PI/2;
  [-3.6,-2.96].forEach(x=>{const br=cyl(0.016,0.016,0.14,T.brass(),x,0.94,1.06,scene,8);br.rotation.x=Math.PI/2;});
  const towelGeo=new THREE.PlaneGeometry(0.44,0.52,14,12),tPos=towelGeo.attributes.position;
  for(let v=0;v<tPos.count;v++){const px=tPos.getX(v),py=tPos.getY(v);
    tPos.setZ(v,Math.sin(px*20)*0.028*(0.35+(0.26-py)));}
  towelGeo.computeVertexNormals();
  const towel=new THREE.Mesh(towelGeo,T.towel());towel.position.set(-3.28,0.66,1.14);
  towel.castShadow=true;towel.receiveShadow=true;scene.add(towel);refs.towel=towel;
  const crock=cyl(0.17,0.14,0.34,T.ceramic(141,'#37503f','#e8d5ae'),0.95,1.26,-0.72,scene,20);
  for(let i=0;i<5;i++){const ux=0.88+(i%3)*0.09,uz=-0.78+Math.floor(i/3)*0.12;
    const stick=cyl(0.016,0.02,0.62,i%2?T.woodLight(1,1):T.steel(),ux,1.68,uz,scene,8);
    stick.rotation.z=(i-2)*0.16;stick.rotation.x=(i%2?0.12:-0.08);
    if(i%2===0){const head=new THREE.Mesh(new THREE.SphereGeometry(0.055,12,9),T.steel());
      head.scale.y=0.45;head.position.set(ux+(i-2)*-0.09,1.99,uz);head.castShadow=true;scene.add(head);}}
  refs.aoDisc(2.05,1.098,-0.12,1.05,0.34);refs.aoDisc(3.42,1.098,0.55,0.42,0.4);
  refs.aoDisc(-3.35,1.098,-0.62,0.46,0.4);refs.aoDisc(0.95,1.098,-0.72,0.28,0.42);
  // hanging pans + utensils on back wall right of window
  [[-0.45,3.15,0.30],[0.25,3.3,0.24],[0.85,3.12,0.34]].forEach(p=>{
    const pan=cyl(p[2],p[2]*0.88,0.06,T.iron(),p[0],p[1],WZ+0.22,scene,26);pan.rotation.x=Math.PI/2;
    box(0.06,0.4,0.04,T.iron(),p[0],p[1]+p[2]+0.16,WZ+0.22);});
  // shelves with spice jars (glass + coloured contents + labels)
  const jarCols=[0xb23a2c,0xd9a441,0x5d8148,0x8a5a30,0xe2d3a8,0x7a3a4a,0xc96a2e,0x4a6a5a];
  const jarNames=['CABAI','KUNYIT','DAUN','KETUMBAR','GARAM','TERASI','LADA','SERAI'];
  [2.42,3.08].forEach((sy,row)=>{
    box(2.5,0.07,0.42,T.wood(2,1),2.15,sy,WZ+0.36);
    box(0.07,0.3,0.36,T.iron(),1.05,sy-0.18,WZ+0.34);box(0.07,0.3,0.36,T.iron(),3.25,sy-0.18,WZ+0.34);
    for(let i=0;i<6;i++){
      const jx=1.18+i*0.4,jz=WZ+0.36,idx=row*6+i;
      const content=cyl(0.115,0.115,0.26,new THREE.MeshStandardMaterial({color:jarCols[idx%8],roughness:0.95}),jx,sy+0.17,jz,scene,16);
      const glassJar=cyl(0.13,0.13,0.34,new THREE.MeshStandardMaterial({color:0xd8e2da,transparent:true,opacity:0.28,roughness:0.08,metalness:0.2}),jx,sy+0.21,jz,scene,16);
      glassJar.castShadow=false;
      cyl(0.135,0.135,0.05,T.woodDark(1,1),jx,sy+0.40,jz,scene,16);
      const lab=new THREE.Mesh(new THREE.PlaneGeometry(0.17,0.12),T.label(jarNames[idx%8],'#e8dcc0','#5a3c20'));
      lab.position.set(jx,sy+0.18,jz+0.132);scene.add(lab);
    }});
  // chalk menu board
  box(1.86,1.42,0.07,T.woodDark(1,1),4.85,2.78,WZ+0.16);
  const menu=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.28),T.chalk());
  menu.position.set(4.85,2.78,WZ+0.205);menu.receiveShadow=true;scene.add(menu);
  // wall clock
  const clockFace=cyl(0.34,0.34,0.06,T.ceramic(101,'#ece2cc','#8a4a34'),5.9,3.95,WZ+0.2,scene,28);clockFace.rotation.x=Math.PI/2;
  const hourH=box(0.04,0.2,0.02,T.iron(),5.9,4.02,WZ+0.25,scene,false);hourH.rotation.z=-2.2;
  const minH=box(0.03,0.28,0.02,T.iron(),5.9,4.05,WZ+0.25,scene,false);minH.rotation.z=0.7;
  refs.clockMin=minH;
  // pendant lamps
  refs.lampLights=[];
  [-1.9,1.7].forEach(x=>{
    cyl(0.018,0.018,1.25,T.iron(),x,4.05,0.15,scene,8);
    const shade=new THREE.Mesh(new THREE.ConeGeometry(0.42,0.38,26,1,true),
      T.mat('shade',()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
        g.fillStyle='#37503f';g.fillRect(0,0,128,128);const rr=T.rng(21);
        for(let i=0;i<600;i++){g.fillStyle=['#2c4234','#435f4c','#31493a'][rr()*3|0];g.fillRect(rr()*128,rr()*128,2+rr()*4,2+rr()*4);}return c;},
        {rx:3,ry:1,nStr:1.4,rough:0.5,metal:0.55,side:THREE.DoubleSide,emissive:0x3a2410,emissiveI:0.55}));
    shade.position.set(x,3.32,0.15);shade.castShadow=true;scene.add(shade);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.09,16,12),
      new THREE.MeshStandardMaterial({color:0xffd9a0,emissive:0xffb45e,emissiveIntensity:2.6,roughness:0.3}));
    bulb.position.set(x,3.10,0.15);scene.add(bulb);
    const pl=new THREE.PointLight(0xffb45e,14,9,1.9);pl.position.set(x,3.05,0.3);scene.add(pl);
    refs.lampLights.push(pl);
    const glowTex=T.tex(T.softCircle());glowTex.wrapS=glowTex.wrapT=THREE.ClampToEdgeWrapping;
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,opacity:0.4,depthWrite:false,color:0xffc98a}));
    glow.position.copy(bulb.position);glow.scale.set(1.15,1.15,1);scene.add(glow);
  });
  // wall fan (rotating)
  const fan=new THREE.Group();fan.position.set(6.55,3.35,-1.6);fan.rotation.y=-Math.PI/2.6;scene.add(fan);
  const fanRing=new THREE.Mesh(new THREE.TorusGeometry(0.46,0.035,10,32),T.steel());fan.add(fanRing);
  [0.36,0.26,0.16].forEach(rr=>{const gr=new THREE.Mesh(new THREE.TorusGeometry(rr,0.008,6,36),T.steel());
    gr.position.z=0.045;fan.add(gr);});
  for(let i=0;i<8;i++){const spoke=box(0.012,0.9,0.012,T.steel(),0,0,0.045,fan,false,false);spoke.rotation.z=i*Math.PI/8;}
  const blades=new THREE.Group();fan.add(blades);
  for(let i=0;i<3;i++){const bl=new THREE.Mesh(new THREE.CircleGeometry(0.30,12,0,1.5),T.iron());
    bl.position.set(Math.cos(i*2.09)*0.2,Math.sin(i*2.09)*0.2,0);bl.rotation.z=i*2.09+0.6;bl.castShadow=true;blades.add(bl);}
  cyl(0.09,0.09,0.16,T.steel(),0,0,0,fan,14).rotation.x=Math.PI/2;
  refs.fanBlades=blades;
  // rice cooker + kettle left counter back, stacked plates right
  cyl(0.30,0.33,0.42,T.ceramic(103,'#e6ddc8','#b23a2c'),-3.35,1.30,-0.62,scene,24);
  cyl(0.31,0.28,0.10,T.steel(),-3.35,1.55,-0.62,scene,24);
  const kettle=cyl(0.17,0.21,0.34,T.steel(),3.35,1.26,-0.72,scene,20);
  const spout=cyl(0.035,0.055,0.3,T.steel(),3.16,1.38,-0.72,scene,10);spout.rotation.z=0.8;
  for(let i=0;i<5;i++)cyl(0.30,0.20,0.045,T.ceramic(110+i,'#ece4d2','#37503f'),3.58,1.12+i*0.05,-0.08,scene,26);
  // served plate (hidden until serve / shot 4)
  const served=new THREE.Group();served.position.set(3.05,1.09,0.48);served.visible=false;scene.add(served);
  const plate=cyl(0.40,0.24,0.06,T.ceramic(120,'#f0e8d8','#b23a2c'),0,0.03,0,served,30);
  const mound=new THREE.Mesh(new THREE.SphereGeometry(0.30,24,16),T.wokFood(83));
  mound.scale.set(1.12,0.34,1.12);mound.position.y=0.08;mound.castShadow=true;served.add(mound);
  for(let i=0;i<26;i++){const a=r()*6.28,rad=r()*0.24;
    const bit=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.035,0.05),
      new THREE.MeshStandardMaterial({color:[0xb23a2c,0x5d8148,0xf2c14e,0xb07a4a][i%4],roughness:0.7}));
    bit.position.set(Math.cos(a)*rad,0.185-rad*0.22,Math.sin(a)*rad);bit.rotation.set(r()*3,r()*3,r()*3);served.add(bit);}
  // cucumber + tomato garnish
  for(let i=0;i<3;i++){const cu=cyl(0.07,0.07,0.025,new THREE.MeshStandardMaterial({color:0x7d9a58,roughness:0.6}),0.33,0.07+i*0.012,-0.14+i*0.13,served,16);cu.rotation.z=0.4;}
  const tom=new THREE.Mesh(new THREE.SphereGeometry(0.085,16,12),new THREE.MeshStandardMaterial({color:0xa83424,roughness:0.35}));
  tom.position.set(-0.34,0.09,0.16);tom.castShadow=true;served.add(tom);
  const eggWhite=new THREE.Mesh(new THREE.CircleGeometry(0.16,20),
    new THREE.MeshStandardMaterial({color:0xf6efdd,roughness:0.45}));
  eggWhite.rotation.x=-Math.PI/2;eggWhite.position.set(0.10,0.205,-0.08);eggWhite.scale.set(1.3,0.9,1);served.add(eggWhite);
  const eggYolk=new THREE.Mesh(new THREE.SphereGeometry(0.065,18,12),
    new THREE.MeshStandardMaterial({color:0xe89a26,roughness:0.2,emissive:0x5a2c04,emissiveIntensity:0.4}));
  eggYolk.scale.y=0.62;eggYolk.position.set(0.10,0.225,-0.08);eggYolk.castShadow=true;served.add(eggYolk);
  for(let i=0;i<9;i++){const a=r()*6.28,rad=0.08+r()*0.2;
    const crisp=new THREE.Mesh(new THREE.TorusGeometry(0.022,0.008,6,12),
      new THREE.MeshStandardMaterial({color:i%3?0xb07a3a:0xa83424,roughness:0.55}));
    crisp.position.set(Math.cos(a)*rad,0.20-rad*0.18,Math.sin(a)*rad);
    crisp.rotation.set(Math.PI/2,0,r()*3);served.add(crisp);}
  refs.served=served;
  // coin sparkles above served plate
  const sparkTex=T.tex(T.softCircle());sparkTex.wrapS=sparkTex.wrapT=THREE.ClampToEdgeWrapping;
  refs.sparks=[];
  for(let i=0;i<14;i++){
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:sparkTex,transparent:true,opacity:0,depthWrite:false,color:0xffd98a}));
    sp.position.set(3.05+(r()-0.5)*0.9,1.35+r()*0.7,0.48+(r()-0.5)*0.7);
    sp.scale.set(0.16,0.16,1);scene.add(sp);refs.sparks.push(sp);}
  // floor plant + crate of vegetables (foreground life)
  cyl(0.34,0.26,0.55,T.ceramic(130,'#9a5a3e','#e8d5ae'),-5.6,0.28,-2.5,scene,20);
  for(let i=0;i<5;i++){const leaf=new THREE.Mesh(new THREE.IcosahedronGeometry(0.34-i*0.03,1),T.leaf());
    leaf.position.set(-5.6+(r()-0.5)*0.5,0.85+i*0.24,-2.5+(r()-0.5)*0.5);leaf.castShadow=true;scene.add(leaf);}
  const crate=box(0.95,0.5,0.7,T.wood(1,1),5.5,0.25,-2.4);crate.rotation.y=-0.2;
  for(let i=0;i<10;i++){const veg=new THREE.Mesh(new THREE.SphereGeometry(0.11,12,10),
    new THREE.MeshStandardMaterial({color:[0xa83424,0x5d8148,0xd9a441,0x7d9a58][i%4],roughness:0.55}));
    veg.position.set(5.5+(r()-0.5)*0.7,0.55,-2.4+(r()-0.5)*0.45);veg.castShadow=true;scene.add(veg);}
  // hanging dried chilies + garlic strings near window
  [[-0.75,0xa83424],[-0.5,0xe8dcc0]].forEach(s=>{
    cyl(0.008,0.008,1.1,T.woodDark(1,1),s[0],3.6,WZ+0.45,scene,6);
    for(let i=0;i<9;i++){const b=new THREE.Mesh(new THREE.ConeGeometry(0.045,0.13,8),
      new THREE.MeshStandardMaterial({color:s[1],roughness:0.5}));
      b.position.set(s[0]+(r()-0.5)*0.09,3.95-i*0.115,WZ+0.45);b.rotation.x=Math.PI;b.castShadow=true;scene.add(b);}});
  refs.update=function(t,heat01,steamLevel,stirring,burntLevel){
    [refs.flameMain,refs.flameMain2,refs.flamePot,refs.flameCore].forEach((f,i)=>{
      f.userData.mat.uniforms.uTime.value=t+i*1.7;
      f.userData.mat.uniforms.uHeat.value=i===2?0.45:(i===3?Math.min(1,heat01*1.25):heat01);
      f.visible=i===2?true:heat01>0.02;});
    const flick=0.85+Math.sin(t*23)*0.08+Math.sin(t*41+1.3)*0.07;
    refs.flameLight.intensity=heat01*2.4*flick;
    refs.wokLight.intensity=heat01*1.6*flick;
    refs.steamWok.update(t,steamLevel*(1-(burntLevel||0)*0.55));
    refs.steamPot.update(t,0.55);
    refs.steamServed.update(t,refs.served.visible?0.85:0);
    refs.smoke.update(t,burntLevel||0);
    // oil sheen shimmers / bubbles with heat
    if(refs.oilDisc){refs.oilDisc.rotation.z=t*0.25;
      const os=1+Math.sin(t*9)*0.012*heat01;refs.oilDisc.scale.set(os,os,1);
      refs.oilDisc.material.opacity=0.75+heat01*0.22;}
    // splatter: emit while stirring hot food, gravity update
    const sp=refs.splat;
    if(sp){sp.acc+=stirring?heat01*2.2:heat01*0.25;
      for(let i=0;i<sp.vel.length;i++){const v=sp.vel[i];
        if(v.life<=0&&sp.acc>=1){sp.acc-=1;v.life=0.5+Math.random()*0.4;
          sp.pos[i*3]=1.72+(Math.random()-0.5)*0.5;sp.pos[i*3+1]=1.62;sp.pos[i*3+2]=0.02+(Math.random()-0.5)*0.5;
          v.x=(Math.random()-0.5)*1.5;v.y=1.3+Math.random()*1.5;v.z=(Math.random()-0.5)*1.5;}
        else if(v.life>0){v.life-=0.016;v.y-=5.2*0.016;
          sp.pos[i*3]+=v.x*0.016;sp.pos[i*3+1]+=v.y*0.016;sp.pos[i*3+2]+=v.z*0.016;
          if(sp.pos[i*3+1]<1.1)v.life=0;}
        if(v.life<=0)sp.pos[i*3+1]=-10;}
      sp.geo.attributes.position.needsUpdate=true;}
    // dust drift + shaft breathing + birds + towel sway
    if(refs.dust){refs.dust.rotation.y=Math.sin(t*0.05)*0.02;refs.dust.position.y=Math.sin(t*0.35)*0.05;}
    if(refs.shaft)refs.shaft.material.opacity=0.055+Math.sin(t*0.7)*0.014;
    if(refs.towel)refs.towel.rotation.x=Math.sin(t*1.4)*0.035;
    if(refs.birds)refs.birds.forEach((b,i)=>{b.position.x=-30+((t*(0.55+i*0.05)+i*4.5)%64);
      b.position.y=9.5+(i%3)*1.3+Math.sin(t*1.8+i*2)*0.35;
      b.children.forEach((w,wi)=>{w.rotation.z=(wi?1:-1)*(0.45+Math.sin(t*7+i*1.7)*0.5);});});
    refs.fanBlades.rotation.z=t*7;
    refs.curtainL.rotation.y=Math.sin(t*0.9)*0.045;
    refs.curtainR.rotation.y=Math.sin(t*0.9+1.2)*0.045;
    refs.clockMin.rotation.z=0.7-t*0.01;
    if(stirring){refs.spatula.rotation.y=t*5.2;refs.spatula.position.y=1.56+Math.abs(Math.sin(t*10))*0.05;}
    else{refs.spatula.rotation.y+=(0.5-refs.spatula.rotation.y)*0.06;refs.spatula.position.y=1.56;}
    refs.sparks.forEach((sp,i)=>{sp.material.opacity=refs.sparkLevel?Math.max(0,Math.sin(t*3+i*1.7))*0.75*refs.sparkLevel:0;});
  };
  refs.sparkLevel=0;
  return refs;
}
window.WS_KITCHEN={build};
})();
