// Warung Senja — chef character: smooth proportioned human, IK arms, cooking actions.
// Built facing -z (toward the wok). No boxes/raw spheres: lathe torso, tapered
// limbs with joint spheres, faced head with hair bun, fingered gripping hands.
(function(){
'use strict';
const T=window.WS_TEX;
const skin=new THREE.MeshPhysicalMaterial({color:0xc68863,roughness:0.52,clearcoat:0.18,clearcoatRoughness:0.55,sheen:0.5,sheenColor:new THREE.Color(0xe8a87c),sheenRoughness:0.6});
const skinDark=new THREE.MeshPhysicalMaterial({color:0xb57955,roughness:0.6,clearcoat:0.1});
const hairMat=T.hair();
const shirtMat=T.clothGreen();
const apronMat=T.apron();
const pantsMat=T.mat('chefPants',()=>{const c=document.createElement('canvas');c.width=c.height=128;
  const x=c.getContext('2d');x.fillStyle='#3d3833';x.fillRect(0,0,128,128);
  for(let i=0;i<128;i+=3){x.fillStyle=i%6?'rgba(0,0,0,0.18)':'rgba(255,255,255,0.07)';x.fillRect(i,0,1.4,128);}
  return c;},{nStr:1.4,rough:0.95});
const shoeMat=new THREE.MeshStandardMaterial({color:0x4a3220,roughness:0.5});
const darkMat=new THREE.MeshStandardMaterial({color:0x241610,roughness:0.45});
const whiteMat=new THREE.MeshStandardMaterial({color:0xf6efdd,roughness:0.35});
const lipMat=new THREE.MeshStandardMaterial({color:0xa85a4a,roughness:0.5});

function mesh(geo,mat,x,y,z,parent){
  const m=new THREE.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);
  m.castShadow=true;m.receiveShadow=true;(parent).add(m);return m;}
function capsule(r,len,mat,x,y,z,parent){
  return mesh(new THREE.CapsuleGeometry(r,len,6,14),mat,x,y,z,parent);}
function tapered(rTop,rBot,len,mat,parent){
  // cylinder along -y from pivot at top
  const geo=new THREE.CylinderGeometry(rTop,rBot,len,18);
  geo.translate(0,-len/2,0);
  return mesh(geo,mat,0,0,0,parent);}

function buildHand(side){
  const hand=new THREE.Group();
  const palm=mesh(new THREE.SphereGeometry(0.052,20,16),skin,0,0,0,hand);
  palm.scale.set(0.92,1.18,0.55);
  // four fingers, two curled segments each, wrapping a grip along local x
  const fingerLens=[0.052,0.06,0.056,0.044];
  for(let f=0;f<4;f++){
    const fx=(f-1.5)*0.024;
    const base=new THREE.Group();base.position.set(fx,-0.055,-0.012);hand.add(base);
    const seg1=capsule(0.0115,fingerLens[f]*0.55,skin,0,-fingerLens[f]*0.3,0,base);
    base.rotation.x=1.15; // curl toward palm (-z grip)
    const mid=new THREE.Group();mid.position.set(0,-fingerLens[f]*0.62,0);base.add(mid);
    capsule(0.0105,fingerLens[f]*0.45,skin,0,-fingerLens[f]*0.24,0,mid);
    mid.rotation.x=1.25;
    const tip=new THREE.Group();tip.position.set(0,-fingerLens[f]*0.52,0);mid.add(tip);
    capsule(0.0095,fingerLens[f]*0.32,skinDark,0,-fingerLens[f]*0.16,0,tip);
    tip.rotation.x=0.9;
  }
  // thumb across the front
  const thumb=new THREE.Group();thumb.position.set(side*0.048,-0.01,-0.02);hand.add(thumb);
  capsule(0.013,0.04,skin,0,-0.03,0,thumb);
  thumb.rotation.set(0.7,0,side*-0.85);
  const thumbTip=new THREE.Group();thumbTip.position.set(0,-0.062,0);thumb.add(thumbTip);
  capsule(0.011,0.032,skin,0,-0.024,0,thumbTip);
  thumbTip.rotation.x=0.8;
  return hand;
}

function build(scene,opts){
  opts=opts||{};
  const root=new THREE.Group();
  root.position.set(opts.x!==undefined?opts.x:2.02,0,opts.z!==undefined?opts.z:1.38);
  root.rotation.y=opts.rotY!==undefined?opts.rotY:0.58;
  root.scale.setScalar(opts.scale||1.18); // v5: slightly bigger, reads more real
  const myShirt=opts.batik?T.batik():(opts.shirt?T.pastel(opts.shirtSeed||601,opts.shirt,2,2):shirtMat);
  const myPants=opts.pants?T.pastel(opts.pantsSeed||603,opts.pants,2,2):pantsMat;
  scene.add(root);
  const body=new THREE.Group();root.add(body); // breathing/lean

  // ---- legs + shoes (stance, slight A) ----
  const hipsArr=[];
  [-1,1].forEach(side=>{
    const hip=new THREE.Group();hipsArr.push(hip);hip.position.set(side*0.11,0.94,0);body.add(hip);
    const thigh=tapered(0.105,0.078,0.46,myPants,hip);
    hip.rotation.z=side*0.055;hip.rotation.x=side>0?0.05:-0.03;
    const knee=mesh(new THREE.SphereGeometry(0.076,16,12),myPants,0,-0.46,0,hip);
    const shinG=new THREE.Group();shinG.position.set(0,-0.46,0);hip.add(shinG);
    tapered(0.072,0.052,0.42,myPants,shinG);
    shinG.rotation.x=side>0?-0.04:0.02;
    const ankleY=-0.88;
    const shoe=mesh(new THREE.SphereGeometry(0.085,20,14),shoeMat,side*0.015,ankleY+0.015,-0.055,hip);
    shoe.scale.set(0.78,0.52,1.55);
    const sole=mesh(new THREE.SphereGeometry(0.087,20,12),darkMat,side*0.015,ankleY-0.018,-0.055,hip);
    sole.scale.set(0.8,0.3,1.58);
  });
  // hips
  const hips=mesh(new THREE.SphereGeometry(0.21,24,18),myPants,0,0.96,0,body);
  hips.scale.set(1.02,0.78,0.8);

  // ---- torso: lathe profile waist->chest->shoulders, shirt cloth ----
  const prof=[[0.001,0.90],[0.185,0.92],[0.20,1.0],[0.178,1.10],[0.20,1.22],[0.228,1.33],[0.215,1.42],[0.15,1.485],[0.075,1.52]]
    .map(p=>new THREE.Vector2(p[0],p[1]));
  const torso=mesh(new THREE.LatheGeometry(prof,32),myShirt,0,0,0,body);
  torso.scale.set(1.06,1,0.8);
  // collar
  const collar=mesh(new THREE.TorusGeometry(0.085,0.028,12,24),myShirt,0,1.50,-0.01,body);
  collar.rotation.x=Math.PI/2-0.25;collar.scale.set(1.1,0.9,1);
  // apron: bent plane chest->knees + bib + straps + pocket
  const apronGeo=new THREE.PlaneGeometry(0.44,0.86,14,16);
  const ap=apronGeo.attributes.position;
  for(let v=0;v<ap.count;v++){const px=ap.getX(v),py=ap.getY(v);
    const wrap=Math.pow(Math.abs(px)/0.22,2)*0.085;
    const belly=Math.sin((py/0.86+0.5)*Math.PI)*0.035;
    const folds=Math.sin(px*42+py*3)*0.008*(0.35+(0.43-py));
    ap.setZ(v,wrap-belly+folds);}
  apronGeo.computeVertexNormals();
  const apron=mesh(apronGeo,apronMat,0,0.97,-0.205,body);const apronParts=[apron];
  apron.rotation.x=0.06;
  const bibGeo=new THREE.PlaneGeometry(0.30,0.30,10,8),bp=bibGeo.attributes.position;
  for(let v=0;v<bp.count;v++){const px=bp.getX(v);bp.setZ(v,Math.pow(Math.abs(px)/0.15,2)*0.06);}
  bibGeo.computeVertexNormals();
  apronParts.push(mesh(bibGeo,apronMat,0,1.33,-0.20,body));
  [-1,1].forEach(side=>{
    const strap=mesh(new THREE.CylinderGeometry(0.022,0.022,0.34,10),apronMat,side*0.13,1.46,-0.10,body);apronParts.push(strap);
    strap.rotation.x=0.85;strap.rotation.z=side*0.18;});
  const tie=mesh(new THREE.TorusGeometry(0.20,0.024,10,28),apronMat,0,1.08,0,body);apronParts.push(tie);
  tie.rotation.x=Math.PI/2;tie.scale.set(1.08,0.82,1);
  const pocket=mesh(new THREE.PlaneGeometry(0.20,0.15,8,6),apronMat,0.02,0.78,-0.245,body);apronParts.push(pocket);
  if(opts.noApron)apronParts.forEach(m=>m.visible=false);
  pocket.rotation.x=0.05;

  // ---- neck + head with face ----
  const neck=mesh(new THREE.CylinderGeometry(0.052,0.065,0.14,18),skin,0,1.54,-0.01,body);
  const head=new THREE.Group();head.position.set(0,1.66,-0.015);body.add(head);
  const skull=mesh(new THREE.SphereGeometry(0.145,32,24),skin,0,0,0,head);
  skull.scale.set(0.92,1.08,0.98);
  const jaw=mesh(new THREE.SphereGeometry(0.105,24,18),skin,0,-0.075,-0.035,head);
  jaw.scale.set(0.88,0.82,0.9);
  const cheekL=mesh(new THREE.SphereGeometry(0.045,16,12),skinDark,-0.075,-0.045,-0.105,head);
  cheekL.scale.set(1,0.75,0.6);
  const cheekR=cheekL.clone();cheekR.position.x=0.075;head.add(cheekR);
  // nose: bridge + tip
  const nose=mesh(new THREE.SphereGeometry(0.026,16,12),skin,0,-0.028,-0.142,head);
  nose.scale.set(0.8,1.35,0.95);
  const noseTip=mesh(new THREE.SphereGeometry(0.02,14,10),skinDark,0,-0.058,-0.15,head);
  // eyes: white + iris + highlight, brows above
  [-1,1].forEach(side=>{
    const eyeW=mesh(new THREE.SphereGeometry(0.021,16,12),whiteMat,side*0.052,0.018,-0.128,head);
    eyeW.scale.set(1,1.15,0.55);
    const iris=mesh(new THREE.SphereGeometry(0.0105,14,10),darkMat,side*0.052,0.016,-0.146,head);
    iris.scale.z=0.5;
    const glint=mesh(new THREE.SphereGeometry(0.0035,8,6),whiteMat,side*0.048,0.024,-0.154,head);
    const brow=capsule(0.007,0.034,hairMat,side*0.054,0.058,-0.132,head);
    brow.rotation.z=Math.PI/2+side*-0.14;brow.rotation.y=side*0.25;
    const ear=mesh(new THREE.SphereGeometry(0.034,16,12),skin,side*0.132,-0.01,0.005,head);
    ear.scale.set(0.45,1,0.72);
  });
  // mouth: gentle smile arc
  const mouth=mesh(new THREE.TorusGeometry(0.032,0.0075,10,20,Math.PI*0.85),lipMat,0,-0.098,-0.128,head);
  mouth.rotation.z=Math.PI+Math.PI*0.075;mouth.rotation.x=-0.18;
  // hair: volume cap swept back + bun + headband + fringe
  const hair=mesh(new THREE.SphereGeometry(0.152,32,24),hairMat,0,0.028,0.028,head);
  hair.scale.set(0.96,1.05,1.02);
  const fringe=mesh(new THREE.SphereGeometry(0.148,32,16,0,Math.PI*2,0,Math.PI*0.42),hairMat,0,0.045,-0.012,head);
  fringe.scale.set(0.95,0.9,0.98);fringe.rotation.x=-0.32;
  const bun=mesh(new THREE.SphereGeometry(0.072,22,16),hairMat,0,0.115,0.135,head);
  bun.scale.set(1,0.92,1);
  const band=mesh(new THREE.TorusGeometry(0.148,0.026,12,32),apronMat,0,0.062,0.008,head);
  band.rotation.x=Math.PI/2-0.38;band.scale.set(0.96,1,1);
  const knot=mesh(new THREE.SphereGeometry(0.032,14,10),apronMat,0.10,0.13,0.10,head);
  knot.scale.set(1.3,0.7,0.8);knot.rotation.z=-0.5;
  if(opts.hijab){ // warung owner: smooth headscarf drape over hair/bun/band
    hair.visible=false;fringe.visible=false;bun.visible=false;band.visible=false;knot.visible=false;
    const scarfMat=T.pastel(401,'#7d9a8a',2,2);
    const drape=mesh(new THREE.SphereGeometry(0.168,32,24),scarfMat,0,0.035,0.03,head);
    drape.scale.set(0.98,1.12,1.04);
    const faceCut=mesh(new THREE.SphereGeometry(0.15,28,20),skin,0,-0.02,-0.045,head);
    faceCut.scale.set(0.9,1.05,0.95);
    const shoulderDrape=mesh(new THREE.CylinderGeometry(0.17,0.30,0.34,24,1,true),scarfMat,0,-0.24,0.02,head);
    shoulderDrape.scale.set(1.05,1,0.9);
  }

  // ---- arms with 2-bone IK ----
  const L1=0.34,L2=0.36;
  function buildArm(side){
    const shoulderPos=new THREE.Vector3(side*0.255,1.425,-0.01);
    const cap=mesh(new THREE.SphereGeometry(0.095,20,16),myShirt,shoulderPos.x,shoulderPos.y,shoulderPos.z,body);
    cap.scale.set(1,1.1,1);
    const upper=new THREE.Group();upper.position.copy(shoulderPos);body.add(upper);
    // sleeve (shirt) over upper arm top, skin below
    const sleeve=tapered(0.088,0.074,0.20,myShirt,upper);
    const cuff=mesh(new THREE.TorusGeometry(0.073,0.02,10,20),apronMat,0,-0.20,0,upper);
    cuff.rotation.x=Math.PI/2;
    const upperSkin=new THREE.Group();upperSkin.position.y=-0.16;upper.add(upperSkin);
    tapered(0.062,0.05,L1-0.16,skin,upperSkin);
    const fore=new THREE.Group();body.add(fore);
    const elbowBall=mesh(new THREE.SphereGeometry(0.052,18,14),skin,0,0,0,fore);
    tapered(0.052,0.04,L2-0.09,skin,fore);
    const wrist=mesh(new THREE.SphereGeometry(0.04,16,12),skin,0,-(L2-0.09),0,fore);
    const hand=buildHand(side);hand.position.y=-L2;fore.add(hand);
    return {side,shoulderPos,upper,fore,hand,
      target:new THREE.Vector3(),pole:new THREE.Vector3(side*0.7,-1,0.55)};
  }
  const armR=buildArm(1),armL=buildArm(-1);
  const DOWN=new THREE.Vector3(0,-1,0),tmpV=new THREE.Vector3(),tmpV2=new THREE.Vector3(),tmpQ=new THREE.Quaternion();
  function solveArm(arm,targetLocal){
    const S=arm.shoulderPos;
    tmpV.copy(targetLocal).sub(S);
    let d=tmpV.length();const maxD=(L1+L2)*0.985;
    if(d>maxD){tmpV.multiplyScalar(maxD/d);d=maxD;}
    const dir=tmpV.clone().normalize();
    const a=(L1*L1-L2*L2+d*d)/(2*d);
    const h=Math.sqrt(Math.max(0,L1*L1-a*a));
    const pole=arm.pole.clone().addScaledVector(dir,-arm.pole.dot(dir)).normalize();
    const elbow=S.clone().addScaledVector(dir,a).addScaledVector(pole,h);
    const handPos=S.clone().add(tmpV);
    arm.upper.quaternion.setFromUnitVectors(DOWN,elbow.clone().sub(S).normalize());
    arm.fore.position.copy(elbow);
    arm.fore.quaternion.setFromUnitVectors(DOWN,handPos.clone().sub(elbow).normalize());
    return handPos;
  }

  // ---- spatula held in right hand, blade in the wok ----
  const spatula=new THREE.Group();scene.add(spatula);
  const blade=mesh(new THREE.BoxGeometry(0.24,0.018,0.19),T.steel(),0,0,0,spatula);
  blade.rotation.z=0.3;
  const sNeck=mesh(new THREE.CylinderGeometry(0.02,0.026,0.3,12),T.steel(),0.16,0.10,0.05,spatula);
  sNeck.rotation.z=-1.05;sNeck.rotation.y=0.3;
  const sGrip=mesh(new THREE.CylinderGeometry(0.03,0.034,0.34,14),T.wood(1,1),0.35,0.13,0.12,spatula);
  sGrip.rotation.z=-1.05;sGrip.rotation.y=0.3;
  spatula.position.set(1.72,1.58,0.02);if(opts.noSpatula)spatula.visible=false;
  const WOK=new THREE.Vector3(1.72,1.58,0.02);
  function spatulaGripWorld(angle){
    // grip end of handle, orbiting with stir angle around wok centre
    const local=new THREE.Vector3(0.46,0.17,0.16);
    local.applyAxisAngle(new THREE.Vector3(0,1,0),angle);
    return WOK.clone().add(local);
  }

  // ---- action state ----
  let action=null; // {name,t,dur,data}
  function trigger(name,data){
    action={name,t:0,dur:name==='reach'?0.85:name==='serve'?0.9:0.55,data:data||{}};
  }
  const ease=x=>x<0.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
  const lerpV=(a,b,f)=>a.clone().lerp(b,f);

  function update(t,dt,S){
    // ---- walking outside (v5): leg swing, arm swing, upright head ----
    if(S.mode==='walk'||S.mode==='outside'){
      const moving=!!S.moving,ph=t*7.2,amp=moving?0.55:0;
      body.position.y=moving?Math.abs(Math.sin(ph))*0.045:Math.sin(t*1.7)*0.008;
      body.rotation.x=moving?0.07:0.02;body.rotation.y=moving?Math.sin(ph)*0.06:Math.sin(t*0.6)*0.03;
      head.rotation.x=0.06;head.rotation.y=Math.sin(t*0.5)*0.12;
      hipsArr[0].rotation.x=moving?Math.sin(ph)*amp:-0.03;
      hipsArr[1].rotation.x=moving?Math.sin(ph+Math.PI)*amp:0.05;
      spatula.visible=false;
      root.updateMatrixWorld(true);
      const swing=moving?Math.sin(ph)*0.30:0;
      const carry=S.carrying?0.35:0;
      const localR=new THREE.Vector3(0.36,0.92+carry*0.4,-swing-carry);
      const localL=new THREE.Vector3(-0.36,0.92,swing);
      solveArm(armR,localR);solveArm(armL,localL);
      armR.hand.rotation.set(0.6,0,-0.4);armL.hand.rotation.set(0.6,0,0.4);
      return;
    }
    // ---- warung owner idle / serving (v5) ----
    if(S.mode==='owner'){
      body.position.y=Math.sin(t*1.5)*0.008;
      body.rotation.x=0.03;body.rotation.y=Math.sin(t*0.5)*0.05;
      head.rotation.x=0.10;head.rotation.y=Math.sin(t*0.4)*0.18;
      hipsArr[0].rotation.x=-0.03;hipsArr[1].rotation.x=0.05;
      spatula.visible=false;
      if(action)action.t+=dt;
      const serving=action&&action.name==='serve'&&action.t<action.dur;
      if(action&&action.t>=action.dur)action=null;
      const f=serving?Math.sin(Math.min(1,action.t/action.dur)*Math.PI):0;
      root.updateMatrixWorld(true);
      // hands rest on etalase, reach forward handing the bag when serving
      solveArm(armR,new THREE.Vector3(0.30,1.02,-0.34-f*0.38));
      solveArm(armL,new THREE.Vector3(-0.30,1.02,-0.34-f*0.30));
      armR.hand.rotation.set(0.8,0,-0.4);armL.hand.rotation.set(0.8,0,0.4);
      return;
    }
    spatula.visible=true;
    hipsArr[0].rotation.x=-0.03;hipsArr[1].rotation.x=0.05;
    // breathing + lean toward wok while cooking
    const breathe=Math.sin(t*1.7)*0.008;
    body.position.y=breathe;
    body.rotation.x=0.05+Math.sin(t*1.7)*0.012+(S.stirring?0.045:0);
    body.rotation.y=Math.sin(t*0.6)*0.03;
    apron.rotation.x=0.06+Math.sin(t*1.7+0.6)*0.015;
    // head: mostly watching wok, glances at orders
    const glance=Math.sin(t*0.45)>0.86?-0.55:0;
    head.rotation.y+=(glance-head.rotation.y)*Math.min(1,dt*4);
    head.rotation.x=0.34+Math.sin(t*1.7)*0.02+(S.stirring?0.06:0);

    if(action){action.t+=dt;if(action.t>=action.dur)action=null;}
    const af=action?ease(Math.min(1,action.t/action.dur)):0;
    const aPhase=action?Math.sin(Math.min(1,action.t/action.dur)*Math.PI):0;

    // spatula + right hand
    const stirAngle=S.stirring?t*5.2:0.55;
    spatula.rotation.y=S.stirring?-stirAngle:-0.55;
    spatula.position.y=1.58+(S.stirring?Math.abs(Math.sin(t*10))*0.035:0);
    let targetR=spatulaGripWorld(S.stirring?-stirAngle:-0.55);
    targetR.y=spatula.position.y+0.17;
    // left hand holds wok handle grip
    let targetL=new THREE.Vector3(2.60,1.78,0.42);
    if(action&&action.name==='reach'){
      const bowl=new THREE.Vector3(action.data.x,1.46,action.data.z);
      const f=action.t/action.dur;
      targetL=f<0.45?lerpV(targetL,bowl,ease(f/0.45))
        :lerpV(bowl,new THREE.Vector3(1.86,1.80,0.30),ease((f-0.45)/0.55));
    }else if(action&&action.name==='knob'){
      targetR=lerpV(targetR,new THREE.Vector3(2.05,1.04,0.52),aPhase);
    }else if(action&&action.name==='serve'){
      const plate=new THREE.Vector3(3.05,1.30,0.48);
      targetR=lerpV(targetR,plate.clone().add(new THREE.Vector3(0.22,0.05,0.1)),aPhase);
      targetL=lerpV(targetL,plate.clone().add(new THREE.Vector3(-0.22,0.05,0.1)),aPhase);
    }else if(!S.wokItems.length&&!S.stirring){
      // idle: left hand rests near counter edge
      targetL=new THREE.Vector3(2.28,1.16,0.86);
    }
    // solve in body-local space
    body.updateMatrixWorld(true);
    solveArm(armR,body.worldToLocal(targetR.clone()));
    solveArm(armL,body.worldToLocal(targetL.clone()));
    // hands grip orientation: palm toward grip axis
    armR.hand.rotation.set(0.9,0,-0.5);
    armL.hand.rotation.set(0.9,0,0.5);
  }
  return {root,update,trigger,spatula};
}
window.WS_CHEF={build};
})();

