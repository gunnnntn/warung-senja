// Warung Senja — procedural WebAudio (no external assets)
(function(){
'use strict';
let ctx=null,master=null,sizzleGain=null,sizzleFilter=null,muted=false,volume=0.5,voiceCache=[];
try{const saved=JSON.parse(localStorage.getItem('warung-senja-audio')||'null');
  if(saved){muted=!!saved.muted;volume=Math.max(0,Math.min(1,+saved.volume||0.5));}}catch(e){}
function saveAudioSettings(){try{localStorage.setItem('warung-senja-audio',JSON.stringify({muted,volume}));}catch(e){}}
function refreshVoices(){try{voiceCache=window.speechSynthesis?speechSynthesis.getVoices():[];}catch(e){voiceCache=[];}}
if(window.speechSynthesis){refreshVoices();speechSynthesis.onvoiceschanged=refreshVoices;}
const VOICE_TYPES={lastri:{pitch:1.05,rate:0.98},darto:{pitch:0.72,rate:0.88},rina:{pitch:1.18,rate:1.02},udin:{pitch:0.92,rate:1.05},ratna:{pitch:0.96,rate:0.92},bambang:{pitch:0.78,rate:0.94},sinta:{pitch:1.28,rate:1.08},wiryo:{pitch:0.62,rate:0.82},dimas:{pitch:1.0,rate:1.12},raka:{pitch:1.38,rate:1.1}};
function ensure(){
  if(ctx){if(ctx.state==='suspended')ctx.resume();return true;}
  try{
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    master=ctx.createGain();master.gain.value=muted?0:volume;master.connect(ctx.destination);
    // looping sizzle: filtered noise, gain driven by heat/stir
    const len=ctx.sampleRate*2,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
    let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+0.35*w)/1.35;d[i]=w*0.55+last*0.7;}
    const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;
    sizzleFilter=ctx.createBiquadFilter();sizzleFilter.type='bandpass';sizzleFilter.frequency.value=5200;sizzleFilter.Q.value=0.7;
    const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=1800;
    sizzleGain=ctx.createGain();sizzleGain.gain.value=0;
    src.connect(sizzleFilter);sizzleFilter.connect(hp);hp.connect(sizzleGain);sizzleGain.connect(master);src.start();
    return true;
  }catch(e){return false;}
}
function tone(freq,dur,type,vol,slideTo,delay){
  if(!ensure())return;const t=ctx.currentTime+(delay||0);
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type||'sine';o.frequency.setValueAtTime(freq,t);
  if(slideTo)o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol||0.18,t+0.012);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+0.05);
}
function noiseHit(dur,freq,vol,type){
  if(!ensure())return;const t=ctx.currentTime,len=Math.max(1,ctx.sampleRate*dur|0);
  const buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
  const src=ctx.createBufferSource();src.buffer=buf;
  const f=ctx.createBiquadFilter();f.type=type||'bandpass';f.frequency.value=freq;f.Q.value=1.1;
  const g=ctx.createGain();g.gain.value=vol;
  src.connect(f);f.connect(g);g.connect(master);src.start(t);
}
window.WS_AUDIO={
  unlock:ensure,
  voiceTypes:VOICE_TYPES,
  setMuted(v){muted=!!v;if(master)master.gain.value=muted?0:volume;if(muted)this.cancelSpeech();saveAudioSettings();return muted;},
  toggleMute(){return this.setMuted(!muted);},
  isMuted(){return muted;},
  getVolume(){return volume;},
  cancelSpeech(){try{if(window.speechSynthesis)speechSynthesis.cancel();}catch(e){}},
  setVolume(v){volume=Math.max(0,Math.min(1,v));if(master&&!muted)master.gain.value=volume;saveAudioSettings();return volume;},
  speak(npc,text){if(muted||!window.speechSynthesis||!text)return false;try{
    const wasSpeaking=speechSynthesis.speaking||speechSynthesis.pending;
    speechSynthesis.cancel();speechSynthesis.resume();
    const u=new SpeechSynthesisUtterance(String(text).replace(/[\u{1F300}-\u{1FAFF}]/gu,''));
    u.lang='id-ID';const t=VOICE_TYPES[npc&&npc.id]||{pitch:1,rate:1};u.pitch=t.pitch;u.rate=t.rate;u.volume=volume;
    if(!voiceCache.length)refreshVoices();
    const idv=voiceCache.find(v=>/^id[-_]/i.test(v.lang))||voiceCache.find(v=>/^id/i.test(v.lang));
    if(idv)u.voice=idv;
    const run=()=>{if(!muted)speechSynthesis.speak(u);};
    if(wasSpeaking)setTimeout(run,60);else run();
    return true;}catch(e){return false;}},
  setSizzle(level){ // 0..1
    if(!ctx||!sizzleGain)return;const t=ctx.currentTime;
    sizzleGain.gain.cancelScheduledValues(t);
    sizzleGain.gain.linearRampToValueAtTime(Math.min(0.34,level*0.34),t+0.18);
    sizzleFilter.frequency.linearRampToValueAtTime(4200+level*2600,t+0.2);
  },
  click(){tone(660,0.07,'triangle',0.12,520);},
  chop(){noiseHit(0.09,2400,0.30);tone(190,0.08,'triangle',0.16,120);},
  splash(){noiseHit(0.22,3400,0.22,'highpass');},
  bell(){tone(1568,0.5,'sine',0.16);tone(2093,0.42,'sine',0.10,null,0.02);tone(2637,0.3,'sine',0.05,null,0.04);},
  coin(){tone(1319,0.10,'square',0.07);tone(1760,0.20,'square',0.07,null,0.08);tone(2637,0.26,'sine',0.09,null,0.15);},
  perfect(){[784,988,1175,1568].forEach((f,i)=>tone(f,0.34,'triangle',0.15,null,i*0.09));},
  error(){tone(220,0.22,'sawtooth',0.10,160);},
  burnt(){noiseHit(0.7,700,0.28,'lowpass');tone(140,0.6,'sawtooth',0.10,70);},
  leave(){tone(523,0.18,'triangle',0.12,392);tone(392,0.28,'triangle',0.12,311,0.16);},
  dayEnd(){[523,659,784,1047].forEach((f,i)=>tone(f,0.5,'triangle',0.15,null,i*0.14));},
  stir(){noiseHit(0.16,1500,0.10);},
  door(){tone(180,0.5,'sawtooth',0.05,320);noiseHit(0.3,900,0.08);tone(120,0.18,'triangle',0.12,80,0.42);},
  step(){noiseHit(0.07,700,0.10,'lowpass');},
  buy(){tone(1047,0.12,'triangle',0.14);tone(1319,0.14,'triangle',0.14,null,0.09);tone(1568,0.3,'sine',0.13,null,0.18);noiseHit(0.18,2600,0.10,'highpass');},
};
})();
