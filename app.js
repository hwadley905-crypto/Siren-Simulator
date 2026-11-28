const buttons={response:document.querySelector('#btn999'),siren:document.querySelector('#btnSiren'),lights:document.querySelector('#btnLights'),scene:document.querySelector('#btnScene'),cancel:document.querySelector('#btnCancel'),horn:document.querySelector('#btnHorn')};
const lightbar=document.querySelector('#lightbar');
const paths={tones:['sounds/Siren Wail.wav','sounds/Siren Yelp.wav','sounds/Siren Buzzer.wav'],response:'sounds/Siren 999.wav',scene:'sounds/Siren Arrived Scene.wav',cancel:'sounds/Siren Cancel All.wav',horn:'sounds/Siren Bullhorn.wav'};
const state={response:false,siren:false,lights:false,horn:false,tone:0};
let ctx,buffers={tones:[],response:null,scene:null,cancel:null,horn:null},source=null,gain=null,hornSource=null,hornGain=null,pausedOffset=0,startedAt=0,lastTap=0,readyPromise;
function ac(){ctx??=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume();return ctx}
async function decode(path){const r=await fetch(path,{cache:'force-cache'});if(!r.ok)throw new Error(path);return await ac().decodeAudioData(await r.arrayBuffer())}
function preload(){return readyPromise??=Promise.all([Promise.all(paths.tones.map(decode)),decode(paths.response),decode(paths.scene),decode(paths.cancel),decode(paths.horn)]).then(([tones,response,scene,cancel,horn])=>buffers={tones,response,scene,cancel,horn})}
function active(b,on){b.classList.toggle('is-active',on);b.setAttribute('aria-pressed',String(on))}
function render(){active(buttons.response,state.response);active(buttons.siren,state.siren);active(buttons.lights,state.lights);active(buttons.horn,state.horn);lightbar.classList.toggle('is-active',state.lights)}
function stopSource(){if(source){try{source.stop()}catch{}source.disconnect();source=null}if(gain){gain.disconnect();gain=null}}
function playBuffer(buffer,{loop=false,offset=0,level=1}={}){const c=ac(),s=c.createBufferSource(),g=c.createGain();s.buffer=buffer;s.loop=loop;g.gain.value=level;s.connect(g).connect(c.destination);s.start(0,offset%buffer.duration);return{s,g}}
async function playOnce(key){await preload();const {s}=playBuffer(buffers[key]);return s}
async function startTone(index,offset=0){await preload();stopSource();state.tone=index;state.siren=true;const node=playBuffer(buffers.tones[index],{loop:true,offset});source=node.s;gain=node.g;startedAt=ac().currentTime-offset;render()}
function stopSiren(){stopSource();state.siren=false;pausedOffset=0}
function chirp(on){const c=ac(),o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(on?1900:1450,c.currentTime);o.frequency.exponentialRampToValueAtTime(on?2400:1200,c.currentTime+.065);g.gain.setValueAtTime(.08,c.currentTime);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.085);o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+.09)}
function reset(){state.response=false;state.lights=false;state.horn=false;state.tone=0;lastTap=0;stopSiren();stopHorn();render()}
buttons.lights.addEventListener('pointerdown',e=>{e.preventDefault();state.lights=!state.lights;chirp(state.lights);render()});
buttons.response.addEventListener('pointerdown',e=>{e.preventDefault();void preload();if(!state.response){state.response=true;state.lights=true;void playOnce('response')}else{state.response=false;state.lights=false;stopSiren()}render()});
buttons.siren.addEventListener('pointerdown',e=>{e.preventDefault();const now=performance.now();if(!state.response){buttons.siren.classList.remove('flash-denied');void buttons.siren.offsetWidth;buttons.siren.classList.add('flash-denied');chirp(false);return}if(state.siren&&now-lastTap<400){lastTap=0;stopSiren();render();return}lastTap=now;const next=state.siren?(state.tone+1)%3:0;/* Stop synchronously before decoding/playback to prevent any old-tone fragment. */stopSource();void startTone(next,0)});
buttons.scene.addEventListener('pointerdown',e=>{e.preventDefault();reset();void playOnce('scene')});
buttons.cancel.addEventListener('pointerdown',e=>{e.preventDefault();reset();void playOnce('cancel')});
async function hornOn(e){e.preventDefault();if(state.horn)return;state.horn=true;buttons.horn.setPointerCapture?.(e.pointerId);if(state.siren){pausedOffset=(ac().currentTime-startedAt)%buffers.tones[state.tone].duration;stopSource()}render();await preload();if(!state.horn)return;const n=playBuffer(buffers.horn,{loop:true,offset:.025});hornSource=n.s;hornGain=n.g;hornSource.loopStart=.025;hornSource.loopEnd=Math.max(.08,buffers.horn.duration-.025)}
function stopHorn(){if(hornSource){try{hornSource.stop()}catch{}hornSource.disconnect();hornSource=null}if(hornGain){hornGain.disconnect();hornGain=null}}
function hornOff(){if(!state.horn)return;state.horn=false;stopHorn();if(state.siren)void startTone(state.tone,pausedOffset);render()}
buttons.horn.addEventListener('pointerdown',hornOn);buttons.horn.addEventListener('pointerup',hornOff);buttons.horn.addEventListener('pointercancel',hornOff);buttons.horn.addEventListener('lostpointercapture',hornOff);window.addEventListener('blur',hornOff);
// Decode all clips as soon as the first user gesture unlocks audio, then switches are sample-accurate and immediate.
window.addEventListener('pointerdown',()=>void preload(),{once:true,capture:true});render();
