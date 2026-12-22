// Warung Senja — procedural canvas textures (graphics standard: no flat surfaces)
(function(){
'use strict';
const FAST_QA=/[?&]fast=1(?:&|$)/.test(location.search);
function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function tex(c,rx,ry,srgb=true){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.anisotropy=FAST_QA?1:4;if(srgb&&THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;return t;}
// Sobel normal map from a canvas (wrap-aware), per standard
function normalFrom(src,strength){
  // Half-resolution Sobel with precomputed luminance: same look, much faster load.
  const sw=src.width,sh=src.height,w=Math.max(1,sw>>1),h=Math.max(1,sh>>1);
  const sd=src.getContext('2d').getImageData(0,0,sw,sh).data;
  const lumArr=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=((y*2)*sw+(x*2))*4;
    lumArr[y*w+x]=(sd[i]*0.299+sd[i+1]*0.587+sd[i+2]*0.114)/255;}
  const lum=(x,y)=>lumArr[((y+h)%h)*w+((x+w)%w)];
  const out=canvas(w,h),octx=out.getContext('2d');
  const img=octx.createImageData(w,h),od=img.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const dx=(lum(x+1,y-1)+2*lum(x+1,y)+lum(x+1,y+1)-lum(x-1,y-1)-2*lum(x-1,y)-lum(x-1,y+1))*strength;
    const dy=(lum(x-1,y+1)+2*lum(x,y+1)+lum(x+1,y+1)-lum(x-1,y-1)-2*lum(x,y-1)-lum(x+1,y-1))*strength;
    const inv=1/Math.sqrt(dx*dx+dy*dy+1),i=(y*w+x)*4;
    od[i]=(-dx*inv*0.5+0.5)*255;od[i+1]=(dy*inv*0.5+0.5)*255;od[i+2]=(inv*0.5+0.5)*255;od[i+3]=255;
  }
  octx.putImageData(img,0,0);return out;
}
function roughCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');x.fillStyle='#b4b4b4';x.fillRect(0,0,256,256);
  for(let i=0;i<2600;i++){const g=130+r()*110|0;x.fillStyle=`rgb(${g},${g},${g})`;x.fillRect(r()*256,r()*256,2+r()*9,2+r()*9);}return c;}
const ROUGH=roughCanvas(77);
function blotch(x,r,w,h,n,cols,aMin,aMax,rMin,rMax){for(let i=0;i<n;i++){x.globalAlpha=aMin+r()*(aMax-aMin);x.fillStyle=cols[r()*cols.length|0];
  x.beginPath();x.ellipse(r()*w,r()*h,rMin+r()*(rMax-rMin), (rMin+r()*(rMax-rMin))*0.6, r()*3.2,0,6.3);x.fill();}x.globalAlpha=1;}
function speckle(x,r,w,h,n,cols,s){for(let i=0;i<n;i++){x.globalAlpha=0.25+r()*0.6;x.fillStyle=cols[r()*cols.length|0];x.fillRect(r()*w,r()*h,1+r()*s,1+r()*s);}x.globalAlpha=1;}

function woodCanvas(seed,base,dark,light){const r=rng(seed),c=canvas(512,256),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,512,256);
  for(let p=0;p<4;p++){const y0=p*64;x.fillStyle=p%2?dark:base;x.globalAlpha=0.35;x.fillRect(0,y0,512,64);x.globalAlpha=1;
    for(let i=0;i<46;i++){x.strokeStyle=r()>0.5?dark:light;x.globalAlpha=0.12+r()*0.3;x.lineWidth=0.6+r()*2.2;x.beginPath();
      let y=y0+4+r()*56;x.moveTo(0,y);for(let px=0;px<=512;px+=32)x.lineTo(px,y+Math.sin(px*0.02+r()*6)*2.4+(r()-0.5)*2);x.stroke();}
    x.globalAlpha=0.85;x.fillStyle='#2c1c10';x.fillRect(0,y0,512,2.5);x.globalAlpha=1;
    for(let k=0;k<3;k++){const kx=r()*512,ky=y0+12+r()*40;x.strokeStyle=dark;x.globalAlpha=0.55;
      for(let rr=2;rr<9;rr+=2){x.beginPath();x.ellipse(kx,ky,rr*1.7,rr,0,0,6.3);x.stroke();}x.globalAlpha=1;}}
  blotch(x,r,512,256,50,['#3a2412','#8a5f36','#5d3c20'],0.05,0.16,14,70);speckle(x,r,512,256,900,['#2e1c0e','#a97c4c'],2);return c;}
function plasterCanvas(seed,base){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,256,256);
  blotch(x,r,256,256,90,['#cbb694','#e6d7b8','#bfa77f','#dcc9a4'],0.08,0.22,10,64);
  speckle(x,r,256,256,3200,['#a98f66','#f2e7cd','#8f7957'],1.6);
  for(let i=0;i<14;i++){x.globalAlpha=0.05+r()*0.08;x.fillStyle='#8a7350';const sx=r()*256;x.fillRect(sx,r()*80,2+r()*5,60+r()*150);}x.globalAlpha=1;return c;}
function tileCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');const cols=['#9a7a5c','#8d6f55','#a58264','#93765a'];
  for(let ty=0;ty<4;ty++)for(let tx=0;tx<4;tx++){x.fillStyle=cols[(tx+ty*2)%4];x.fillRect(tx*64,ty*64,64,64);
    x.save();x.beginPath();x.rect(tx*64,ty*64,64,64);x.clip();
    blotch(x,r,256,256,10,['#7d5f45','#b08d68','#6f5340'],0.1,0.25,6,26);speckle(x,r,256,256,260,['#5f4632','#c2a37e'],2);x.restore();
    x.strokeStyle='#4e3a2a';x.lineWidth=3;x.strokeRect(tx*64+1,ty*64+1,62,62);
    x.strokeStyle='rgba(230,205,170,0.35)';x.lineWidth=1;x.strokeRect(tx*64+4,ty*64+4,56,56);}return c;}
function roofCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');x.fillStyle='#8a4a34';x.fillRect(0,0,256,256);
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){const px=col*32+(row%2)*16-16,py=row*32;
    const g=x.createLinearGradient(px,py,px+32,py);g.addColorStop(0,'#6e3826');g.addColorStop(0.5,'#a55c3e');g.addColorStop(1,'#743d29');
    x.fillStyle=g;x.fillRect(px,py,32,34);x.fillStyle='rgba(40,18,10,0.55)';x.fillRect(px,py+29,32,4);}
  speckle(x,r,256,256,1400,['#5d2f1f','#c07a52','#7a6a4a'],2);blotch(x,r,256,256,26,['#6b5a3a','#7c4030'],0.08,0.2,8,34);return c;}
function chalkCanvas(){const r=rng(41),c=canvas(512,384),x=c.getContext('2d');x.fillStyle='#2e3833';x.fillRect(0,0,512,384);
  blotch(x,r,512,384,60,['#3a4740','#242e29','#46544b'],0.12,0.3,16,80);speckle(x,r,512,384,900,['#cfe0d4','#1c2420'],1.4);
  x.fillStyle='#f0e8d2';x.textAlign='center';x.font='bold 44px Georgia,serif';x.fillText('WARUNG SENJA',256,58);
  x.strokeStyle='rgba(240,232,210,0.7)';x.lineWidth=2;x.beginPath();x.moveTo(70,76);x.lineTo(442,76);x.stroke();
  x.font='30px Georgia,serif';x.textAlign='left';
  const rows=[['Nasi Goreng','18'],['Mie Goreng','17'],['Sate Ayam','22'],['Sup Sayur','16'],['Rendang','28'],['Es Teh','5']];
  rows.forEach((row,i)=>{const y=126+i*42;x.fillStyle='rgba(240,232,210,0.92)';x.fillText(row[0],64,y);
    x.fillStyle='rgba(240,232,210,0.45)';x.fillText('. . . . . . . .',300,y);x.fillStyle='#f4cf8e';x.fillText(row[1],440,y);});
  x.strokeStyle='rgba(240,232,210,0.5)';x.beginPath();x.arc(452,52,20,0,6.3);x.stroke();
  x.beginPath();x.moveTo(432,52);x.lineTo(472,52);x.moveTo(452,32);x.lineTo(452,72);x.stroke();return c;}
function clothCanvas(seed,base,stripe){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,256,256);
  for(let i=0;i<256;i+=4){x.fillStyle=i%8?'rgba(0,0,0,0.10)':'rgba(255,255,255,0.08)';x.fillRect(i,0,2,256);}
  x.fillStyle=stripe;x.globalAlpha=0.8;x.fillRect(0,196,256,10);x.fillRect(0,216,256,5);x.globalAlpha=1;
  speckle(x,r,256,256,700,['rgba(0,0,0,0.25)','rgba(255,255,255,0.2)'],1.5);return c;}
function ceramicCanvas(seed,base,accent){const r=rng(seed),c=canvas(256,128),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,256,128);
  blotch(x,r,256,128,30,['rgba(0,0,0,0.08)','rgba(255,255,255,0.14)'],0.2,0.5,8,40);
  x.fillStyle=accent;for(let i=0;i<8;i++){const px=i*32+16;x.beginPath();x.arc(px,26,7,0,6.3);x.fill();
    x.beginPath();x.moveTo(px,44);x.lineTo(px-8,62);x.lineTo(px+8,62);x.closePath();x.fill();}
  x.fillRect(0,10,256,4);x.fillRect(0,72,256,3);speckle(x,r,256,128,500,['rgba(60,40,20,0.3)'],1.4);return c;}
function foodCanvas(seed,base,cols,n){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,256,256);
  for(let i=0;i<n;i++){x.fillStyle=cols[r()*cols.length|0];x.globalAlpha=0.75+r()*0.25;
    x.save();x.translate(r()*256,r()*256);x.rotate(r()*3.2);x.beginPath();x.ellipse(0,0,3+r()*7,2+r()*4,0,0,6.3);x.fill();x.restore();}
  x.globalAlpha=1;return c;}
function metalCanvas(seed,base){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,256,256);
  blotch(x,r,256,256,70,['rgba(0,0,0,0.35)','rgba(255,255,255,0.10)','rgba(120,80,50,0.25)'],0.15,0.4,8,50);
  for(let i=0;i<90;i++){x.strokeStyle=r()>0.5?'rgba(255,255,255,0.13)':'rgba(0,0,0,0.3)';x.lineWidth=0.7;
    x.beginPath();const px=r()*256,py=r()*256;x.moveTo(px,py);x.lineTo(px+(r()-0.5)*70,py+(r()-0.5)*20);x.stroke();}return c;}
function leafCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');x.fillStyle='#3d5c33';x.fillRect(0,0,256,256);
  for(let i=0;i<420;i++){x.fillStyle=['#4c7040','#33512c','#5d8148','#2c4626'][r()*4|0];x.globalAlpha=0.8;
    x.save();x.translate(r()*256,r()*256);x.rotate(r()*3.2);x.beginPath();x.ellipse(0,0,4+r()*8,2+r()*4,0,0,6.3);x.fill();x.restore();}
  x.globalAlpha=1;return c;}
function groundCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');x.fillStyle='#5d7042';x.fillRect(0,0,256,256);
  blotch(x,r,256,256,80,['#4c6036','#6d814c','#7d8a52','#55663c'],0.15,0.35,12,60);
  speckle(x,r,256,256,2600,['#42542e','#86955c','#6b7a46'],2);return c;}
function mountainCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');x.fillStyle='#5a6a63';x.fillRect(0,0,256,256);
  for(let i=0;i<70;i++){x.strokeStyle=['rgba(30,42,38,0.4)','rgba(150,165,150,0.35)','rgba(90,105,90,0.4)'][r()*3|0];x.lineWidth=2+r()*6;
    x.beginPath();let px=r()*256;x.moveTo(px,0);for(let py=0;py<=256;py+=32){px+=(r()-0.5)*26;x.lineTo(px,py);}x.stroke();}
  blotch(x,r,256,256,40,['#46584e','#71806f','#3c4f45'],0.12,0.3,14,60);return c;}
function labelCanvas(text,bg,fg){const c=canvas(128,96),x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,128,96);
  x.strokeStyle=fg;x.lineWidth=4;x.strokeRect(6,6,116,84);x.fillStyle=fg;x.textAlign='center';
  x.font='bold 21px Georgia,serif';const words=text.split(' ');words.forEach((w,i)=>x.fillText(w,64,42+i*26-(words.length-1)*13));return c;}
function softCircle(){const c=canvas(128,128),x=c.getContext('2d');const g=x.createRadialGradient(64,64,2,64,64,62);
  g.addColorStop(0,'rgba(255,255,255,0.85)');g.addColorStop(0.5,'rgba(255,255,255,0.32)');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,128,128);return c;}
function cloudCanvas(seed){const r=rng(seed),c=canvas(256,128),x=c.getContext('2d');
  for(let i=0;i<42;i++){const px=30+r()*196,py=44+r()*44,rad=14+r()*30;
    const g=x.createRadialGradient(px,py,1,px,py,rad);
    g.addColorStop(0,'rgba(255,244,230,0.55)');g.addColorStop(1,'rgba(255,244,230,0)');
    x.fillStyle=g;x.beginPath();x.arc(px,py,rad,0,6.3);x.fill();}return c;}

// ---- v2 realism detail canvases ----
function chickenCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');
  x.fillStyle='#b98a5e';x.fillRect(0,0,256,256);
  blotch(x,r,256,256,90,['#a06a42','#cfa06e','#8f5c36','#e0b98a'],0.18,0.42,8,44);
  // fat marbling streaks + skin pores
  for(let i=0;i<70;i++){x.strokeStyle=i%3?'rgba(240,220,190,0.55)':'rgba(120,72,40,0.5)';x.lineWidth=1+r()*3;
    x.beginPath();let px=r()*256,py=r()*256;x.moveTo(px,py);
    for(let s=0;s<4;s++){px+=(r()-0.5)*46;py+=(r()-0.5)*30;x.lineTo(px,py);}x.stroke();}
  speckle(x,r,256,256,2400,['#7d4f2c','#ecd2a8','#96683e'],1.6);return c;}
function glossyCanvas(seed,base,hi,deep){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');
  x.fillStyle=base;x.fillRect(0,0,256,256);
  blotch(x,r,256,256,70,[deep,hi,base],0.15,0.38,10,54);
  for(let i=0;i<46;i++){const px=r()*256,py=r()*256;const g=x.createRadialGradient(px,py,1,px,py,10+r()*26);
    g.addColorStop(0,'rgba(255,235,220,0.5)');g.addColorStop(1,'rgba(255,235,220,0)');x.fillStyle=g;
    x.beginPath();x.ellipse(px,py,18+r()*30,7+r()*12,r()*3,0,6.3);x.fill();}
  speckle(x,r,256,256,900,[deep,hi],1.5);return c;}
function leafVeinCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');
  x.fillStyle='#46683a';x.fillRect(0,0,256,256);
  for(let i=0;i<130;i++){x.save();x.translate(r()*256,r()*256);x.rotate(r()*3.2);
    x.fillStyle=['#527a42','#3a5c30','#628a4c','#2f4f28'][r()*4|0];x.globalAlpha=0.9;
    x.beginPath();x.ellipse(0,0,16+r()*22,6+r()*9,0,0,6.3);x.fill();
    x.strokeStyle='rgba(220,238,190,0.75)';x.lineWidth=1.6;x.beginPath();x.moveTo(-20,0);x.lineTo(20,0);x.stroke();
    x.lineWidth=0.8;for(let v=-14;v<=14;v+=7){x.beginPath();x.moveTo(v,0);x.lineTo(v+7,-7);x.moveTo(v,0);x.lineTo(v+7,7);x.stroke();}
    x.restore();}
  x.globalAlpha=1;return c;}
function sootPlasterCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');
  x.fillStyle='#d3ba94';x.fillRect(0,0,256,256);
  blotch(x,r,256,256,80,['#c2a87e','#e2cfa8','#b09468'],0.1,0.26,10,58);
  // smoke soot rising: darker at bottom centre, feathered
  for(let i=0;i<90;i++){const px=128+(r()-0.5)*150,py=256-r()*r()*210,rad=16+r()*46;
    const g=x.createRadialGradient(px,py,1,px,py,rad);
    g.addColorStop(0,'rgba(52,38,26,0.16)');g.addColorStop(1,'rgba(52,38,26,0)');
    x.fillStyle=g;x.beginPath();x.arc(px,py,rad,0,6.3);x.fill();}
  speckle(x,r,256,256,2600,['#9a7f58','#efe0c0','#6e5638'],1.5);return c;}
function crackedTileCanvas(seed){const c=tileCanvas(seed),x=c.getContext('2d'),r=rng(seed+9);
  for(let i=0;i<16;i++){x.strokeStyle='rgba(46,32,20,0.65)';x.lineWidth=1;
    let px=r()*256,py=r()*256;x.beginPath();x.moveTo(px,py);
    for(let s=0;s<6;s++){px+=(r()-0.5)*44;py+=(r()-0.5)*44;x.lineTo(px,py);}x.stroke();}
  blotch(x,r,256,256,36,['rgba(60,44,28,0.5)','rgba(255,240,210,0.35)'],0.12,0.3,8,40);return c;}
function towelCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');
  x.fillStyle='#e4d8c2';x.fillRect(0,0,256,256);
  for(let i=0;i<256;i+=3){x.fillStyle=i%6?'rgba(120,96,64,0.16)':'rgba(255,255,255,0.22)';x.fillRect(i,0,1.4,256);x.fillRect(0,i,256,1.4);}
  x.fillStyle='#a83c2a';x.fillRect(0,30,256,12);x.fillRect(0,52,256,5);x.fillRect(0,204,256,12);x.fillRect(0,226,256,5);
  blotch(x,r,256,256,26,['rgba(150,104,52,0.4)','rgba(110,80,50,0.35)'],0.15,0.35,6,30);return c;}
function posterCanvas(){const r=rng(88),c=canvas(256,340),x=c.getContext('2d');
  x.fillStyle='#e8d9b8';x.fillRect(0,0,256,340);blotch(x,r,256,340,40,['#d9c49c','#f2e6c8'],0.15,0.3,12,60);
  x.fillStyle='#a83c2a';x.fillRect(0,0,256,64);x.fillStyle='#f6ead2';x.textAlign='center';
  x.font='bold 30px Georgia,serif';x.fillText('DESEMBER',128,42);
  x.fillStyle='#4a3420';x.font='bold 21px Georgia,serif';
  const days=['S','S','R','K','J','S','M'];days.forEach((d,i)=>x.fillText(d,30+i*33,96));
  x.font='19px Georgia,serif';let n=1;
  for(let row=0;row<5;row++)for(let col=0;col<7;col++){if(n>31)break;
    if(n===20){x.strokeStyle='#a83c2a';x.lineWidth=3;x.beginPath();x.arc(30+col*33,122+row*40-7,15,0,6.3);x.stroke();}
    x.fillStyle=n%7===0?'#a83c2a':'#4a3420';x.fillText(String(n++),30+col*33,122+row*40);}
  x.fillStyle='#37503f';x.font='italic 17px Georgia,serif';x.fillText('masak enak, hati senang',128,322);return c;}
function wokIronCanvas(seed){const r=rng(seed),c=canvas(512,256),x=c.getContext('2d');
  x.fillStyle='#2b2724';x.fillRect(0,0,512,256);
  // uneven seasoning: dark polymerised patches, brown worn spots, blue heat tint
  blotch(x,r,512,256,120,['#1d1a17','#3a332c','#4a3a2a','#2e3644','#574434'],0.16,0.42,12,80);
  for(let i=0;i<130;i++){x.strokeStyle=r()>0.5?'rgba(200,190,175,0.14)':'rgba(0,0,0,0.4)';x.lineWidth=0.7+r()*1.4;
    x.beginPath();const px=r()*512,py=r()*256;x.moveTo(px,py);
    x.quadraticCurveTo(px+(r()-0.5)*90,py+(r()-0.5)*30,px+(r()-0.5)*150,py+(r()-0.5)*44);x.stroke();}
  speckle(x,r,512,256,2600,['#15120f','#6a5a44','#8a7a5e'],1.8);return c;}
function oilCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');
  x.fillStyle='#6e4a22';x.fillRect(0,0,256,256);
  for(let i=0;i<120;i++){const px=r()*256,py=r()*256,rad=6+r()*34;
    const g=x.createRadialGradient(px,py,1,px,py,rad);
    g.addColorStop(0,i%3?'rgba(232,178,92,0.5)':'rgba(255,226,160,0.65)');g.addColorStop(1,'rgba(110,74,34,0)');
    x.fillStyle=g;x.beginPath();x.arc(px,py,rad,0,6.3);x.fill();}
  for(let i=0;i<500;i++){x.fillStyle='rgba(255,240,200,0.8)';x.beginPath();x.arc(r()*256,r()*256,0.8+r()*2.2,0,6.3);x.fill();}
  return c;}

// ---- v5 neighborhood canvases (Indonesian housing + warung sembako) ----
function asphaltCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');
  x.fillStyle='#3c3a38';x.fillRect(0,0,256,256);
  speckle(x,r,256,256,5200,['#2c2a28','#4c4a46','#5c5850','#242220'],1.8);
  blotch(x,r,256,256,36,['rgba(20,18,16,0.5)','rgba(120,110,96,0.35)'],0.14,0.34,10,54);
  for(let i=0;i<12;i++){x.strokeStyle='rgba(18,16,14,0.55)';x.lineWidth=1;let px=r()*256,py=r()*256;
    x.beginPath();x.moveTo(px,py);for(let s=0;s<5;s++){px+=(r()-0.5)*52;py+=(r()-0.5)*52;x.lineTo(px,py);}x.stroke();}
  return c;}
function pavingCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');
  const cols=['#9a8d7c','#8d8070','#a39885','#94876f','#a89a80','#857763'];
  for(let ty=0;ty<4;ty++)for(let tx=0;tx<4;tx++){x.fillStyle=cols[(tx*2+ty*3)%6];x.fillRect(tx*64,ty*64,64,64);
    x.save();x.beginPath();x.rect(tx*64,ty*64,64,64);x.clip();
    blotch(x,r,256,256,8,['#7a6e5c','#b0a28c','#6e6252'],0.12,0.28,6,24);
    // lumut halus di sudut ubin + ubin retak sesekali (trotoar kampung hidup)
    blotch(x,r,256,256,5,['rgba(86,104,58,0.55)','rgba(70,88,48,0.5)'],0.15,0.35,4,14);
    speckle(x,r,256,256,220,['#5f5546','#c0b29a'],1.8);
    if(r()<0.22){x.strokeStyle='rgba(60,50,40,0.7)';x.lineWidth=1.2;let px=tx*64+r()*64,py=ty*64;
      x.beginPath();x.moveTo(px,py);for(let s=0;s<4;s++){px+=(r()-0.5)*30;py+=16;x.lineTo(px,py);}x.stroke();}
    x.restore();
    x.strokeStyle='#4e4436';x.lineWidth=5;x.strokeRect(tx*64+1,ty*64+1,62,62);
    x.strokeStyle='rgba(226,212,184,0.28)';x.lineWidth=1;x.strokeRect(tx*64+5,ty*64+5,54,54);}
  return c;}
// Ubin teras/pelataran kavling: krem + terakota bermotif, SENGAJA beda
// dari paving trotoar abu-coklat dan aspal gelap agar tepi jalan terbaca
// (Gun 22 Des 2026: lantai coklat-coklat jangan mengaburkan tepi jalan).
function terasTileCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');
  for(let ty=0;ty<4;ty++)for(let tx=0;tx<4;tx++){
    const alt=(tx+ty)%2===0;
    x.fillStyle=alt?'#e3d2ab':'#b4663e';x.fillRect(tx*64,ty*64,64,64);
    x.save();x.beginPath();x.rect(tx*64,ty*64,64,64);x.clip();
    blotch(x,r,256,256,6,alt?['rgba(190,160,110,0.5)','rgba(240,226,190,0.5)']
      :['rgba(140,72,40,0.55)','rgba(205,130,85,0.5)'],0.14,0.3,6,22);
    speckle(x,r,256,256,150,alt?['#c9b183','#f2e6c4']:['#8f4c2a','#d99a68'],1.6);
    // motif belah ketupat tengah ubin
    x.strokeStyle=alt?'rgba(160,96,58,0.75)':'rgba(238,220,180,0.8)';x.lineWidth=3;
    x.beginPath();const cx=tx*64+32,cy=ty*64+32;
    x.moveTo(cx,cy-17);x.lineTo(cx+17,cy);x.lineTo(cx,cy+17);x.lineTo(cx-17,cy);
    x.closePath();x.stroke();
    x.fillStyle=alt?'rgba(160,96,58,0.8)':'rgba(238,220,180,0.85)';
    x.beginPath();x.arc(cx,cy,4.5,0,7);x.fill();
    x.restore();
    x.strokeStyle='#5d4630';x.lineWidth=5;x.strokeRect(tx*64+1,ty*64+1,62,62);}
  return c;}
// Aspal jalan utama: sumbu canvas X = melintang jalan (u ribbon 0..1),
// Y = memanjang. Jejak ban dua lajur, tambalan, sambungan tar, debu tepi.
function roadAsphaltCanvas(seed){const r=rng(seed),c=canvas(512,512),x=c.getContext('2d');
  x.fillStyle='#222428';x.fillRect(0,0,512,512);
  blotch(x,r,512,512,70,['rgba(22,20,18,0.55)','rgba(96,90,80,0.4)','rgba(64,60,54,0.5)'],0.14,0.34,16,90);
  // jejak roda mengkilap halus di lajur kiri/kanan (offset ±0.95 dari tengah)
  [0.26,0.38,0.62,0.74].forEach(u=>{
    const g=x.createLinearGradient((u-0.045)*512,0,(u+0.045)*512,0);
    g.addColorStop(0,'rgba(18,17,15,0)');g.addColorStop(0.5,'rgba(18,17,15,0.34)');g.addColorStop(1,'rgba(18,17,15,0)');
    x.fillStyle=g;x.fillRect((u-0.045)*512,0,0.09*512,512);});
  // tambalan aspal persegi lebih gelap + tepi tar
  for(let i=0;i<5;i++){const px=40+r()*380,py=r()*512,pw=60+r()*130,ph=44+r()*90;
    x.fillStyle='rgba(24,23,21,0.85)';x.fillRect(px-3,py-3,pw+6,ph+6);
    x.fillStyle='#2c2a27';x.fillRect(px,py,pw,ph);
    x.save();x.beginPath();x.rect(px,py,pw,ph);x.clip();
    speckle(x,r,512,512,700,['#1e1c1a','#45423c','#57534a'],1.7);x.restore();}
  // sambungan tar memanjang + retak rambut
  for(let i=0;i<4;i++){x.strokeStyle='rgba(16,15,13,0.8)';x.lineWidth=2.5+r()*2;
    let px=60+r()*392;x.beginPath();x.moveTo(px,-10);
    for(let py=0;py<=522;py+=64){px+=(r()-0.5)*22;x.lineTo(px,py);}x.stroke();}
  for(let i=0;i<16;i++){x.strokeStyle='rgba(18,16,14,0.6)';x.lineWidth=1;
    let px=r()*512,py=r()*512;x.beginPath();x.moveTo(px,py);
    for(let s=0;s<6;s++){px+=(r()-0.5)*56;py+=(r()-0.5)*56;x.lineTo(px,py);}x.stroke();}
  // debu/pasir menumpuk di tepi aspal dekat kerb
  [0,512].forEach(ex=>{const g=x.createLinearGradient(ex,0,ex+(ex? -46:46),0);
    g.addColorStop(0,'rgba(150,132,104,0.42)');g.addColorStop(1,'rgba(150,132,104,0)');
    x.fillStyle=g;x.fillRect(ex?466:0,0,46,512);});
  speckle(x,r,512,512,15000,['#232120','#4a4741','#5d5950','#191817','#6a655a'],1.9);
  return c;}
// Cat marka aus: putih tulang, aspal mengintip, tidak neon
function roadPaintCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');
  x.fillStyle='#ece4cc';x.fillRect(0,0,256,256);
  blotch(x,r,256,256,46,['rgba(190,178,148,0.6)','rgba(240,234,214,0.7)','rgba(150,140,116,0.5)'],0.18,0.42,8,44);
  speckle(x,r,256,256,2600,['#3a3733','#57534a','#8a8272'],2.0); // cat mengelupas
  for(let i=0;i<26;i++){x.fillStyle='rgba(52,49,45,0.55)';
    x.beginPath();x.ellipse(r()*256,r()*256,2+r()*9,1.5+r()*5,r()*3,0,6.3);x.fill();}
  return c;}
// Kerb cat hitam-putih bergantian (sumbu Y canvas = memanjang jalan)
function kerbCanvas(seed){const r=rng(seed),c=canvas(128,256),x=c.getContext('2d');
  for(let i=0;i<4;i++){x.fillStyle=i%2?'#2e2c2a':'#d9d2be';x.fillRect(0,i*64,128,64);
    x.fillStyle='rgba(0,0,0,0.35)';x.fillRect(0,i*64,128,3);}
  blotch(x,r,128,256,40,['rgba(90,78,60,0.5)','rgba(40,38,34,0.45)'],0.15,0.38,6,30);
  speckle(x,r,128,256,1600,['#4a443a','#8a7f6c','#242220'],1.8);
  return c;}
function bannerCanvas(){const r=rng(301),c=canvas(1024,192),x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,192);g.addColorStop(0,'#1e6a4a');g.addColorStop(1,'#14503a');
  x.fillStyle=g;x.fillRect(0,0,1024,192);
  x.fillStyle='#f4cf8e';x.fillRect(0,0,1024,12);x.fillRect(0,180,1024,12);
  x.textAlign='center';x.fillStyle='#fff6da';
  x.font='bold 74px Georgia,serif';x.fillText('WARUNG SEMBAKO',512,88);
  x.font='bold 44px Georgia,serif';x.fillStyle='#ffd98a';
  x.fillText('BU LASTRI  •  BERAS • GAS • GALON • KOPI',512,152);
  speckle(x,r,1024,192,500,['rgba(0,0,0,0.25)','rgba(255,255,255,0.18)'],2);return c;}
function batikCanvas(seed){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');
  x.fillStyle='#6e3a2c';x.fillRect(0,0,256,256);
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){const px=col*64+32,py=row*64+32;
    x.strokeStyle='#e8c898';x.lineWidth=3;x.beginPath();x.arc(px,py,20,0,6.3);x.stroke();
    x.strokeStyle='#c98a5a';x.beginPath();x.arc(px,py,12,0,6.3);x.stroke();
    x.fillStyle='#f0dcb0';x.beginPath();x.arc(px,py,4.5,0,6.3);x.fill();
    x.fillStyle='rgba(232,200,152,0.8)';
    [[-26,0],[26,0],[0,-26],[0,26]].forEach(o=>{x.beginPath();x.ellipse(px+o[0],py+o[1],7,3.6,Math.atan2(o[1],o[0]),0,6.3);x.fill();});}
  speckle(x,r,256,256,800,['rgba(0,0,0,0.3)','rgba(255,240,210,0.25)'],1.5);return c;}
function pastelCanvas(seed,base){const r=rng(seed),c=canvas(256,256),x=c.getContext('2d');
  x.fillStyle=base;x.fillRect(0,0,256,256);
  blotch(x,r,256,256,80,['rgba(255,255,255,0.35)','rgba(120,96,70,0.28)','rgba(90,110,90,0.22)'],0.08,0.22,12,64);
  speckle(x,r,256,256,3000,['rgba(90,70,50,0.35)','rgba(255,252,240,0.4)'],1.6);
  for(let i=0;i<12;i++){x.globalAlpha=0.06+r()*0.09;x.fillStyle='#6e5a42';x.fillRect(r()*256,r()*70,2+r()*5,70+r()*160);}
  x.globalAlpha=1;return c;}

const cache={},materialCache=new Map(),labelCache=new Map();let sharedPastelNormal=null,bannerMaterial=null;
function mat(key,makeCanvas,opts){
  opts=opts||{};
  const materialKey=key+'|'+JSON.stringify(opts);
  if(materialCache.has(materialKey))return materialCache.get(materialKey);
  if(!cache[key]){const c=makeCanvas();
    let n=null;
    if(!FAST_QA){
      if(opts.sharedNormal){if(!sharedPastelNormal)sharedPastelNormal=normalFrom(pastelCanvas(999,'#808080'),1.5);n=sharedPastelNormal;}
      else n=normalFrom(c,opts.nStr||1.8);}
    cache[key]={c,n};}
  const e=cache[key],rx=opts.rx||1,ry=opts.ry||1;
  const params={
    map:tex(e.c,rx,ry),
    ...(FAST_QA?{}:{normalMap:tex(e.n,rx,ry,false),
    normalScale:new THREE.Vector2(opts.nScale||0.7,opts.nScale||0.7),
    roughnessMap:tex(ROUGH,rx,ry,false)}),
    roughness:opts.rough!==undefined?opts.rough:0.92,
    metalness:opts.metal||0,
    color:opts.color||0xffffff,
    emissive:opts.emissive||0x000000,emissiveIntensity:opts.emissiveI||0,
    transparent:!!opts.transparent,opacity:opts.opacity!==undefined?opts.opacity:1,
    side:opts.side||THREE.FrontSide,flatShading:!!opts.flat};
  let material;
  if(opts.physical){params.clearcoat=opts.clearcoat||0.55;params.clearcoatRoughness=0.32;
    material=new THREE.MeshPhysicalMaterial(params);}
  else material=new THREE.MeshStandardMaterial(params);
  materialCache.set(materialKey,material);
  return material;
}
window.WS_TEX={
  rng,tex,normalFrom,mat,softCircle,cloudCanvas,labelCanvas,
  wood:(rx,ry)=>mat('wood',()=>woodCanvas(11,'#7d5636','#5d3c20','#a97c4c'),{rx,ry,nStr:1.8,rough:0.82}),
  woodDark:(rx,ry)=>mat('woodD',()=>woodCanvas(23,'#5a3d24','#402a16','#7d5a38'),{rx,ry,nStr:1.8,rough:0.85}),
  woodLight:(rx,ry)=>mat('woodL',()=>woodCanvas(37,'#9a744c','#75522f','#c09a68'),{rx,ry,nStr:1.6,rough:0.85}),
  plaster:(rx,ry)=>mat('plaster',()=>plasterCanvas(5,'#d9c6a2'),{rx,ry,nStr:1.5,rough:0.96}),
  plasterWarm:(rx,ry)=>mat('plasterW',()=>plasterCanvas(9,'#cdb08a'),{rx,ry,nStr:1.5,rough:0.96}),
  tile:(rx,ry)=>mat('tile',()=>tileCanvas(3),{rx,ry,nStr:2.2,rough:0.62}),
  roof:(rx,ry)=>mat('roof',()=>roofCanvas(7),{rx,ry,nStr:3.0,rough:0.92}),
  chalk:()=>mat('chalk',chalkCanvas,{nStr:1.0,rough:0.95}),
  curtain:()=>mat('curtain',()=>clothCanvas(13,'#a85f43','#e8d5ae'),{rx:2,ry:1,nStr:1.4,rough:0.98,side:THREE.DoubleSide}),
  clothGreen:()=>mat('clothG',()=>clothCanvas(17,'#5d7050','#e2d3a8'),{nStr:1.4,rough:0.98,side:THREE.DoubleSide}),
  ceramic:(seed,base,accent)=>mat('cer'+seed,()=>ceramicCanvas(seed,base,accent),{nStr:1.1,rough:0.32}),
  iron:()=>mat('iron',()=>metalCanvas(19,'#33302e'),{rx:2,ry:2,nStr:1.7,rough:0.58,metal:0.72,side:THREE.DoubleSide}),
  steel:()=>mat('steel',()=>metalCanvas(29,'#8d9296'),{rx:2,ry:2,nStr:1.2,rough:0.38,metal:0.85}),
  brass:()=>mat('brass',()=>metalCanvas(31,'#9a7a42'),{nStr:1.2,rough:0.42,metal:0.85}),
  leaf:()=>mat('leaf',()=>leafCanvas(43),{rx:2,ry:2,nStr:2.4,rough:1,flat:true,color:0xd6e0c4}),
  ground:(rx,ry)=>mat('ground',()=>groundCanvas(47),{rx,ry,nStr:1.3,rough:1}),
  mountain:(rx,ry)=>mat('mount',()=>mountainCanvas(53),{rx,ry,nStr:2.4,rough:1,flat:true}),
  rice:()=>mat('rice',()=>foodCanvas(59,'#e9e2d0',['#f6f0dd','#ddd2b8','#efe6cc','#d5c6a4'],900),{rx:2,ry:2,nStr:2.0,rough:0.9}),
  noodle:()=>mat('noodle',()=>foodCanvas(61,'#c9a24e',['#e0bc66','#b98f3e','#ecd084','#a87f34'],700),{rx:2,ry:2,nStr:2.0,rough:0.75}),
  wokFood:(seed)=>mat('wokfood'+seed,()=>foodCanvas(seed,'#8a5a30',['#a8743c','#6e4522','#c08a48','#7d5a2e','#96502e'],1100),{rx:2,ry:2,nStr:2.2,rough:0.36,physical:true,clearcoat:0.7}),
  label:(text,bg,fg)=>{const k=text+'|'+bg+'|'+fg;
    if(!labelCache.has(k))labelCache.set(k,new THREE.MeshStandardMaterial({map:tex(labelCanvas(text,bg,fg)),roughness:0.85}));
    return labelCache.get(k);},
  // v2 food + kitchen detail materials
  chicken:()=>mat('chicken',()=>chickenCanvas(201),{rx:1,ry:1,nStr:2.0,rough:0.4,physical:true,clearcoat:0.5}),
  chiliSkin:()=>mat('chiliSkin',()=>glossyCanvas(203,'#9c2f20','#c85438','#6e1e14'),{nStr:1.2,rough:0.22,physical:true,clearcoat:0.8}),
  tomatoSkin:()=>mat('tomatoSkin',()=>glossyCanvas(205,'#a83a26','#cf6242','#77281a'),{nStr:1.0,rough:0.2,physical:true,clearcoat:0.8}),
  shallotSkin:()=>mat('shallotSkin',()=>glossyCanvas(207,'#8a5a7c','#b08aa4','#5f3c54'),{nStr:1.6,rough:0.38}),
  eggShell:()=>mat('eggShell',()=>glossyCanvas(209,'#e6d2ac','#f4e8cc','#c9ae82'),{nStr:0.9,rough:0.42}),
  leafVein:()=>mat('leafVein',()=>leafVeinCanvas(211),{rx:1,ry:1,nStr:1.8,rough:0.72,side:THREE.DoubleSide}),
  sootPlaster:(rx,ry)=>mat('sootPlaster',()=>sootPlasterCanvas(213),{rx,ry,nStr:1.5,rough:0.97}),
  tileCracked:(rx,ry)=>mat('tileCracked',()=>crackedTileCanvas(215),{rx,ry,nStr:2.4,rough:0.5}),
  towel:()=>mat('towel',()=>towelCanvas(217),{nStr:1.6,rough:0.98,side:THREE.DoubleSide}),
  apron:()=>mat('apron',()=>clothCanvas(223,'#e8dcc0','#a83c2a'),{rx:2,ry:2,nStr:1.7,rough:0.96,side:THREE.DoubleSide}),
  hair:()=>mat('hair',()=>{const c=canvas(256,256),x=c.getContext('2d'),r=rng(227);
    x.fillStyle='#2c1c12';x.fillRect(0,0,256,256);
    for(let i=0;i<900;i++){x.strokeStyle=['rgba(90,58,36,0.55)','rgba(20,12,8,0.6)','rgba(130,92,58,0.4)'][r()*3|0];
      x.lineWidth=0.8+r()*1.3;const px=r()*256;x.beginPath();x.moveTo(px,0);
      x.quadraticCurveTo(px+(r()-0.5)*22,128,px+(r()-0.5)*30,256);x.stroke();}return c;},
    {rx:3,ry:2,nStr:2.2,rough:0.72}),
  poster:()=>mat('poster',posterCanvas,{nStr:0.7,rough:0.95}),
  oil:()=>mat('oil',()=>oilCanvas(219),{rx:2,ry:2,nStr:1.4,rough:0.08,metal:0.05,transparent:true,opacity:0.9,physical:true,clearcoat:1})
  ,wokIron:()=>mat('wokIron',()=>wokIronCanvas(221),{rx:3,ry:1,nStr:1.9,rough:0.46,metal:0.78,side:THREE.DoubleSide}),
  asphalt:(rx,ry)=>mat('asphalt',()=>asphaltCanvas(303),{rx,ry,nStr:2.0,rough:0.97}),
  // tint dingin melawan matahari senja oranye: aspal tetap abu, bukan hijau
  roadAsphalt:()=>mat('roadAsphalt',()=>roadAsphaltCanvas(311),{nStr:2.0,rough:0.96,color:0x6484ad}),
  roadPaint:()=>mat('roadPaint',()=>roadPaintCanvas(313),{nStr:1.2,rough:0.88}),
  kerbPaint:()=>mat('kerbPaint',()=>kerbCanvas(317),{nStr:1.6,rough:0.92}),
  paving:(rx,ry)=>mat('paving',()=>pavingCanvas(305),{rx,ry,nStr:2.2,rough:0.9}),
  terasTile:(rx,ry)=>mat('terasTile',()=>terasTileCanvas(319),{rx,ry,nStr:1.6,rough:0.72}),
  banner:()=>{if(!bannerMaterial)bannerMaterial=new THREE.MeshStandardMaterial({map:tex(bannerCanvas()),roughness:0.85,side:THREE.DoubleSide});return bannerMaterial;},
  batik:()=>mat('batik',()=>batikCanvas(307),{rx:2,ry:2,nStr:1.5,rough:0.97,side:THREE.DoubleSide}),
  pastel:(seed,base,rx,ry)=>mat('pastel'+base,()=>pastelCanvas(seed,base),{rx:rx||2,ry:ry||2,nStr:1.5,rough:0.96,sharedNormal:true}), // warna beda, normal map bersama: loading cepat
};
})();
