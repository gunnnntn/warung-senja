// Warung Senja — kitchen interior + village sunset outside the window
(function(){
'use strict';
const T=window.WS_TEX;
function box(w,h,d,mat,x,y,z,parent,cast=true,recv=true){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=recv;(parent||sceneRef).add(m);return m;}
function cyl(rt,rb,h,mat,x,y,z,parent,seg=20){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat);
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;(parent||sceneRef).add(m);return m;}
let sceneRef=null;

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
  const r=T.rng(2026);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(170,95),T.ground(26,14));
  ground.rotation.x=-Math.PI/2;ground.position.set(0,-0.03,-48);ground.receiveShadow=true;scene.add(ground);
  // dirt path from window toward village
  const path=new THREE.Mesh(new THREE.PlaneGeometry(3.2,30),T.mat('path',()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
    x.fillStyle='#8a6f4e';x.fillRect(0,0,256,256);const rr=T.rng(8);
    for(let i=0;i<2400;i++){x.fillStyle=['#75593c','#9d7f5a','#66503a','#ab8f66'][rr()*4|0];x.globalAlpha=0.5+rr()*0.5;x.fillRect(rr()*256,rr()*256,2+rr()*5,2+rr()*4);}return c;},{rx:1,ry:9,nStr:1.8,rough:1}));
  path.rotation.x=-Math.PI/2;path.rotation.z=0.16;path.position.set(-3.4,0.0,-17);path.receiveShadow=true;scene.add(path);
  // layered mountains with pale caps
  const mMat=T.mountain(3,2),mMat2=T.mountain(4,2);
  const capMat=T.mat('cap',()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
    x.fillStyle='#e8e2d4';x.fillRect(0,0,128,128);const rr=T.rng(4);
    for(let i=0;i<700;i++){x.fillStyle=['#d8d0bc','#f4eedd','#c9bda2'][rr()*3|0];x.fillRect(rr()*128,rr()*128,2+rr()*4,2+rr()*3);}return c;},{nStr:1.4,rough:0.9,flat:true});
  const peaks=[[-34,-58,26,20],[-12,-64,32,25],[14,-60,28,21],[38,-56,24,17],[-52,-52,20,14],[58,-50,22,15],[2,-72,38,29]];
  peaks.forEach((p,i)=>{
    const cone=new THREE.Mesh(new THREE.ConeGeometry(p[2]*0.72,p[3],7,3),i%2?mMat:mMat2);
    // jitter vertices for ridged silhouette
    const pos=cone.geometry.attributes.position;
    for(let v=0;v<pos.count;v++){const y=pos.getY(v);if(Math.abs(y)<p[3]*0.49){pos.setX(v,pos.getX(v)+(r()-0.5)*2.6);pos.setZ(v,pos.getZ(v)+(r()-0.5)*2.6);}}
    cone.geometry.computeVertexNormals();
    cone.position.set(p[0],p[3]/2-1.2,p[1]);cone.rotation.y=r()*3;scene.add(cone);
    const cap=new THREE.Mesh(new THREE.ConeGeometry(p[2]*0.72*0.30,p[3]*0.30,7),capMat);
    cap.position.set(p[0],p[3]-1.2-p[3]*0.15,p[1]);cap.rotation.y=cone.rotation.y;scene.add(cap);
  });
  // village houses: plaster walls, terracotta roofs, lit windows
  const wallMats=[T.plaster(1,1),T.plasterWarm(1,1),
    T.mat('wallB',()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
      x.fillStyle='#c4a582';x.fillRect(0,0,256,256);const rr=T.rng(15);
      for(let i=0;i<1800;i++){x.fillStyle=['#b08e68','#d4b892','#a07c58'][rr()*3|0];x.globalAlpha=0.4+rr()*0.5;x.fillRect(rr()*256,rr()*256,2+rr()*6,2+rr()*5);}return c;},{nStr:1.5,rough:0.96})];
  const roofMat=T.roof(2,1);
  const winLit=new THREE.MeshStandardMaterial({color:0x6a4a26,emissive:0xffa63e,emissiveIntensity:1.6,roughness:0.4});
  const winDark=new THREE.MeshStandardMaterial({color:0x2c3840,roughness:0.15,metalness:0.4});
  const doorMat=T.woodDark(1,1);
  function house(x,z,s,rot){
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;g.scale.setScalar(s);scene.add(g);
    const w=2.6+r()*1.4,h=1.7+r()*0.9,d=2.2+r()*0.8;
    const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),wallMats[r()*wallMats.length|0]);
    body.position.y=h/2;g.add(body);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*0.78,1.15+r()*0.5,4),roofMat);
    roof.position.y=h+roof.geometry.parameters.height/2-0.04;roof.rotation.y=Math.PI/4;
    roof.scale.set(w/Math.max(w,d)*1.06,1,d/Math.max(w,d)*1.06);g.add(roof);
    const door=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.95,0.06),doorMat);
    door.position.set((r()-0.5)*w*0.5,0.48,d/2+0.03);g.add(door);
    const nw=2+(r()*2|0);
    for(let i=0;i<nw;i++){const win=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.5,0.05),r()<0.55?winLit:winDark);
      win.position.set(-w/2+0.45+i*(w-0.9)/Math.max(1,nw-1),h*0.58,d/2+0.03);g.add(win);}
    return g;
  }
  const spots=[[-13,-13],[-8.5,-16],[-16,-19],[-5,-21],[3,-15],[8,-18],[13,-14],[18,-20],[-20,-15],[22,-16],[-10,-25],[6,-26],[16,-27],[-24,-22],[27,-23],[0,-19]];
  spots.forEach(s=>house(s[0]+(r()-0.5)*2,s[1]+(r()-0.5)*2,0.95+r()*0.55,(r()-0.5)*0.5));
  // trees: trunk + jittered foliage blobs
  const trunkMat=T.woodDark(1,2),leafMat=T.leaf();
  function tree(x,z,s){
    const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);scene.add(g);
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.15,1.5,7),trunkMat);trunk.position.y=0.75;g.add(trunk);
    for(let i=0;i<3;i++){const blob=new THREE.Mesh(new THREE.IcosahedronGeometry(0.85-i*0.16,1),leafMat);
      const pos=blob.geometry.attributes.position;
      for(let v=0;v<pos.count;v++){pos.setXYZ(v,pos.getX(v)*(1+(r()-0.5)*0.35),pos.getY(v)*(1+(r()-0.5)*0.35),pos.getZ(v)*(1+(r()-0.5)*0.35));}
      blob.geometry.computeVertexNormals();
      blob.position.set((r()-0.5)*0.5,1.7+i*0.55,(r()-0.5)*0.5);g.add(blob);}
  }
  for(let i=0;i<46;i++){const x=-34+r()*68,z=-9-r()*26;if(Math.abs(x+3)<3&&z>-24)continue;tree(x,z,0.8+r()*1.1);}
  tree(-7.6,-7.5,1.1);tree(4.8,-7.5,1.05);tree(1.5,-9,0.9);
  house(-4.6,-11.5,1.25,0.15);house(-0.6,-13.5,1.1,-0.1);house(-8.6,-14,1.15,0.3);
  [[-16,-34,15,7.5],[-2,-38,18,9],[12,-34,14,7]].forEach(h=>{const hill=new THREE.Mesh(new THREE.ConeGeometry(h[2]*0.72,h[3],7,2),mMat);hill.position.set(h[0],h[3]/2-0.8,h[1]);scene.add(hill);const cap=new THREE.Mesh(new THREE.ConeGeometry(h[2]*0.72*0.3,h[3]*0.3,7),capMat);cap.position.set(h[0],h[3]-0.8-h[3]*0.15,h[1]);scene.add(cap);});
  // fence posts along path + warm lamp glows in village
  const glowTex=T.tex(T.softCircle());glowTex.wrapS=glowTex.wrapT=THREE.ClampToEdgeWrapping;
  spots.slice(0,9).forEach(s=>{
    const sm=new THREE.SpriteMaterial({map:glowTex,transparent:true,opacity:0.5,depthWrite:false,color:0xffb45e});
    const sp=new THREE.Sprite(sm);sp.position.set(s[0]+1.2,1.3,s[1]+1.4);sp.scale.set(2.4,2.4,1);scene.add(sp);});
}

function flameRing(radius,count,scale){
  const group=new THREE.Group();
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    uniforms:{uTime:{value:0},uHeat:{value:0.6}},
    vertexShader:`varying vec2 vUv;varying float vY;uniform float uTime;uniform float uHeat;
      void main(){vUv=uv;vec3 p=position;float sway=sin(uTime*11.0+position.x*40.0+position.z*31.0)*0.16*uv.y;
      p.x+=sway*0.14;p.z+=cos(uTime*9.0+position.x*30.0)*0.03*uv.y;
      p.y*=0.55+uHeat*0.85;vY=uv.y;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
    fragmentShader:`varying vec2 vUv;varying float vY;uniform float uHeat;
      void main(){float a=(1.0-vY)*(0.55+0.45*uHeat);
        vec3 col=mix(vec3(0.25,0.55,1.0),vec3(0.55,0.85,1.0),vY);
        col=mix(col,vec3(1.0,0.55,0.18),smoothstep(0.75,1.0,vY)*0.35);
        gl_FragColor=vec4(col*1.9,a*0.85);}`});
  const geo=new THREE.ConeGeometry(0.055*scale,0.34*scale,7,3,true);
  geo.translate(0,0.17*scale,0);
  for(let i=0;i<count;i++){
    const a=i/count*Math.PI*2;
    const cone=new THREE.Mesh(geo,mat);
    cone.position.set(Math.cos(a)*radius,0,Math.sin(a)*radius);
    cone.rotation.z=Math.cos(a)*0.32;cone.rotation.x=-Math.sin(a)*0.32;
    group.add(cone);
  }
  group.userData.mat=mat;
  return group;
}

function steamSystem(scene,count,origin,spread,riseH){
  const tex=T.tex(T.softCircle());tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
  const parts=[];const r=T.rng(count*7+3);
  for(let i=0;i<count;i++){
    const sm=new THREE.SpriteMaterial({map:tex,transparent:true,opacity:0,depthWrite:false,color:0xf4ede2});
    const sp=new THREE.Sprite(sm);scene.add(sp);
    parts.push({sp,phase:r(),speed:0.14+r()*0.13,ox:(r()-0.5)*spread,oz:(r()-0.5)*spread,sway:r()*6.28,size:0.32+r()*0.4});
  }
  return {update(t,level){
    parts.forEach(p=>{
      const life=(p.phase+t*p.speed)%1;
      p.sp.position.set(origin.x+p.ox+Math.sin(t*1.3+p.sway+life*4)*0.09*life,
        origin.y+life*riseH,origin.z+p.oz+Math.cos(t*1.1+p.sway)*0.05*life);
      const s=p.size*(0.55+life*1.5);p.sp.scale.set(s,s,1);
      p.sp.material.opacity=level*Math.sin(life*Math.PI)*0.52;
    });}};
}

function build(scene){
  sceneRef=scene;
  const refs={};
  const skyMat=buildSky(scene);refs.skyMat=skyMat;
  buildOutside(scene);

  // ---- room shell ----
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(15,11),T.tile(7,5));
  floor.rotation.x=-Math.PI/2;floor.position.set(0,0,1.2);floor.receiveShadow=true;scene.add(floor);
  const wallMat=T.plaster(4,2),wallMat2=T.plasterWarm(4,2);
  // back wall with window opening x[-4.3,-1.1] y[1.55,3.75], wall x[-7,7] h4.7 z=-3.4
  const WZ=-3.4;
  box(2.7,4.7,0.22,wallMat,-5.65,2.35,WZ);            // left of window
  box(8.1,4.7,0.22,wallMat,2.95,2.35,WZ);             // right of window
  box(3.2,1.55,0.22,wallMat,-2.7,0.775,WZ);           // below window
  box(3.2,0.95,0.22,wallMat,-2.7,4.225,WZ);           // above window
  const sideL=box(0.22,4.7,11,wallMat2,-7,2.35,1.2);sideL.castShadow=false;
  const sideR=box(0.22,4.7,11,wallMat2,7,2.35,1.2);sideR.castShadow=false;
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
    const geo=new THREE.PlaneGeometry(0.85,2.5,18,10);
    const pos=geo.attributes.position;
    for(let v=0;v<pos.count;v++){const px=pos.getX(v),py=pos.getY(v);
      pos.setZ(v,Math.sin(px*16)*0.075*(1.15-(py+1.25)/2.5*0.4));}
    geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,T.curtain());m.position.set(x,2.68,WZ+0.32);
    m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
  refs.curtainL=curtain(-4.28);refs.curtainR=curtain(-1.12);
  // herb pots on sill
  [-3.9,-3.35,-1.55].forEach((x,i)=>{
    cyl(0.11,0.085,0.17,T.ceramic(90+i,'#a85f43','#e8d5ae'),x,1.64,WZ+0.22);
    const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(0.15,1),T.leaf());
    bush.position.set(x,1.85,WZ+0.22);bush.castShadow=true;scene.add(bush);});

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
    cyl(0.26,0.3,0.05,T.woodDark(1,1),x,0.03,2.35);});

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
  refs.flameMain=flameRing(0.33,16,1);refs.flameMain.position.set(1.72,1.31,0.02);scene.add(refs.flameMain);
  refs.flameMain2=flameRing(0.19,10,0.7);refs.flameMain2.position.set(1.72,1.31,0.02);scene.add(refs.flameMain2);
  refs.flamePot=flameRing(0.22,12,0.8);refs.flamePot.position.set(2.62,1.31,-0.42);scene.add(refs.flamePot);
  refs.flameLight=new THREE.PointLight(0x5a8cff,0.0,4.5,1.8);refs.flameLight.position.set(1.72,1.5,0.15);scene.add(refs.flameLight);
  refs.wokLight=new THREE.PointLight(0xff9a4e,0.0,3.5,1.8);refs.wokLight.position.set(1.72,1.75,0.35);scene.add(refs.wokLight);

  // wok (lathe)
  const wokPts=[];for(let i=0;i<=10;i++){const a=i/10;wokPts.push(new THREE.Vector2(0.06+Math.sin(a*1.25)*0.52,Math.pow(a,1.6)*0.30));}
  const wok=new THREE.Mesh(new THREE.LatheGeometry(wokPts,36),T.iron());
  wok.position.set(1.72,1.34,0.02);wok.castShadow=true;wok.receiveShadow=true;scene.add(wok);
  refs.wok=wok;wok.userData.isWok=true;
  [-1,1].forEach(s=>{const h=new THREE.Mesh(new THREE.TorusGeometry(0.13,0.028,10,20),T.iron());
    h.position.set(1.72+s*0.56,1.60,0.02);h.rotation.y=Math.PI/2;h.castShadow=true;scene.add(h);});
  const foodDisc=new THREE.Mesh(new THREE.CircleGeometry(0.46,28),T.wokFood(71));
  foodDisc.rotation.x=-Math.PI/2;foodDisc.position.set(1.72,1.545,0.02);foodDisc.receiveShadow=true;scene.add(foodDisc);
  refs.wokFood=foodDisc;foodDisc.userData.isWok=true;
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

  // cutting board + knife + chopped chilies
  const board=box(0.95,0.05,0.62,T.woodLight(1,1),-3.15,1.12,0.42);board.rotation.y=0.12;
  const knifeBlade=box(0.42,0.015,0.09,T.steel(),-3.22,1.16,0.40);knifeBlade.rotation.y=-0.5;
  const knifeHandle=cyl(0.03,0.035,0.26,T.woodDark(1,1),-2.98,1.16,0.52,scene,10);
  knifeHandle.rotation.z=Math.PI/2;knifeHandle.rotation.y=-0.5;
  const r=T.rng(555);
  const chiliMat=new THREE.MeshStandardMaterial({color:0xa83424,roughness:0.45});
  for(let i=0;i<16;i++){const ch=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.02,8),chiliMat);
    ch.position.set(-3.3+r()*0.4,1.155,0.28+r()*0.3);ch.castShadow=true;scene.add(ch);}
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
  const blades=new THREE.Group();fan.add(blades);
  for(let i=0;i<3;i++){const bl=new THREE.Mesh(new THREE.CircleGeometry(0.30,12,0,1.5),T.clothGreen());
    bl.position.set(Math.cos(i*2.09)*0.2,Math.sin(i*2.09)*0.2,0);bl.rotation.z=i*2.09+0.6;blades.add(bl);}
  cyl(0.09,0.09,0.16,T.steel(),0,0,0,fan,14).rotation.x=Math.PI/2;
  refs.fanBlades=blades;
  // rice cooker + kettle left counter back, stacked plates right
  cyl(0.30,0.33,0.42,T.ceramic(103,'#e6ddc8','#b23a2c'),-3.35,1.30,-0.62,scene,24);
  cyl(0.31,0.28,0.10,T.steel(),-3.35,1.55,-0.62,scene,24);
  const kettle=cyl(0.17,0.21,0.34,T.steel(),3.35,1.26,-0.72,scene,20);
  const spout=cyl(0.035,0.055,0.3,T.steel(),3.16,1.38,-0.72,scene,10);spout.rotation.z=0.8;
  for(let i=0;i<5;i++)cyl(0.30,0.20,0.045,T.ceramic(110+i,'#ece4d2','#37503f'),3.42,1.12+i*0.05,0.55,scene,26);
  // served plate (hidden until serve / shot 4)
  const served=new THREE.Group();served.position.set(2.95,1.09,0.62);served.visible=false;scene.add(served);
  const plate=cyl(0.40,0.24,0.06,T.ceramic(120,'#f0e8d8','#b23a2c'),0,0.03,0,served,30);
  const mound=new THREE.Mesh(new THREE.SphereGeometry(0.30,24,16),T.wokFood(83));
  mound.scale.y=0.40;mound.position.y=0.08;mound.castShadow=true;served.add(mound);
  for(let i=0;i<26;i++){const a=r()*6.28,rad=r()*0.24;
    const bit=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.035,0.05),
      new THREE.MeshStandardMaterial({color:[0xb23a2c,0x5d8148,0xf2c14e,0xb07a4a][i%4],roughness:0.7}));
    bit.position.set(Math.cos(a)*rad,0.185-rad*0.22,Math.sin(a)*rad);bit.rotation.set(r()*3,r()*3,r()*3);served.add(bit);}
  // cucumber + tomato garnish
  for(let i=0;i<3;i++){const cu=cyl(0.07,0.07,0.025,new THREE.MeshStandardMaterial({color:0x7d9a58,roughness:0.6}),0.33,0.07+i*0.012,-0.14+i*0.13,served,16);cu.rotation.z=0.4;}
  const tom=new THREE.Mesh(new THREE.SphereGeometry(0.085,16,12),new THREE.MeshStandardMaterial({color:0xa83424,roughness:0.35}));
  tom.position.set(-0.34,0.09,0.16);tom.castShadow=true;served.add(tom);
  refs.served=served;
  // coin sparkles above served plate
  const sparkTex=T.tex(T.softCircle());sparkTex.wrapS=sparkTex.wrapT=THREE.ClampToEdgeWrapping;
  refs.sparks=[];
  for(let i=0;i<14;i++){
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:sparkTex,transparent:true,opacity:0,depthWrite:false,color:0xffd98a}));
    sp.position.set(2.95+(r()-0.5)*0.9,1.35+r()*0.7,0.62+(r()-0.5)*0.7);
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
  refs.update=function(t,heat01,steamLevel,stirring){
    [refs.flameMain,refs.flameMain2,refs.flamePot].forEach((f,i)=>{
      f.userData.mat.uniforms.uTime.value=t+i*1.7;
      f.userData.mat.uniforms.uHeat.value=i===2?0.45:heat01;
      f.visible=i===2?true:heat01>0.02;});
    const flick=0.85+Math.sin(t*23)*0.08+Math.sin(t*41+1.3)*0.07;
    refs.flameLight.intensity=heat01*2.4*flick;
    refs.wokLight.intensity=heat01*1.6*flick;
    refs.steamWok.update(t,steamLevel);
    refs.steamPot.update(t,0.55);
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
