const buttons={response:document.querySelector('#btn999'),siren:document.querySelector('#btnSiren'),lights:document.querySelector('#btnLights'),scene:document.querySelector('#btnScene'),cancel:document.querySelector('#btnCancel'),horn:document.querySelector('#btnHorn')};
const lightbar=document.querySelector('#lightbar');
const tones=[new Audio('sounds/Siren Wail.wav'),new Audio('sounds/Siren Yelp.wav'),new Audio('sounds/Siren Buzzer.wav')];
const clips={response:new Audio('sounds/Siren 999.wav'),scene:new Audio('sounds/Siren Arrived Scene.wav'),cancel:new Audio('sounds/Siren Cancel All.wav')};
tones.forEach(a=>{a.loop=true;a.preload='auto'});Object.values(clips).forEach(a=>a.preload='auto');
const state={response:false,siren:false,lights:false,horn:false,tone:0};
let ctx=null,pausedSiren=null,lastSirenTap=0,hornBuffer=null,hornSource=null,hornGain=null;

function audioCtx(){ctx??=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume();return ctx}
function chirp(on=true){const c=audioCtx(),o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(on?1850:1500,c.currentTime);o.frequency.exponentialRampToValueAtTime(on?2350:1200,c.currentTime+.07);g.gain.setValueAtTime(.08,c.currentTime);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.09);o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+.1)}
function active(button,on){button.classList.toggle('is-active',on);button.setAttribute('aria-pressed',String(on))}
function render(){active(buttons.response,state.response);active(buttons.siren,state.siren);active(buttons.lights,state.lights);active(buttons.horn,state.horn);lightbar.classList.toggle('is-active',state.lights);lightbar.setAttribute('aria-hidden',String(!state.lights))}
function stopSirens(){tones.forEach(a=>{a.pause();a.currentTime=0});pausedSiren=null}
function startTone(index){stopSirens();state.tone=index;state.siren=true;const a=tones[index];a.currentTime=0;void a.play().catch(e=>console.warn('Siren audio unavailable',e));render()}
function once(a){a.pause();a.currentTime=0;void a.play().catch(e=>console.warn('Audio unavailable',e))}
function resetAll(){state.response=false;state.siren=false;state.lights=false;state.horn=false;state.tone=0;lastSirenTap=0;stopSirens();stopHorn();render()}

// LIGHTS is an independent master switch. It can turn blue lights off even while 999 remains active.
buttons.lights.addEventListener('pointerdown',e=>{e.preventDefault();state.lights=!state.lights;chirp(state.lights);render()});
buttons.response.addEventListener('pointerdown',e=>{e.preventDefault();if(!state.response){state.response=true;state.lights=true;once(clips.response)}else{state.response=false;state.siren=false;state.lights=false;state.tone=0;stopSirens()}render()});

// Siren changes happen immediately. A second press within 400 ms stops it.
buttons.siren.addEventListener('pointerdown',e=>{e.preventDefault();const now=performance.now();if(!state.response){buttons.siren.classList.remove('flash-denied');void buttons.siren.offsetWidth;buttons.siren.classList.add('flash-denied');chirp(false);lastSirenTap=0;return}if(state.siren&&now-lastSirenTap<=400){state.siren=false;state.tone=0;lastSirenTap=0;stopSirens();render();return}lastSirenTap=now;startTone(state.siren?(state.tone+1)%3:0)});
buttons.scene.addEventListener('pointerdown',e=>{e.preventDefault();resetAll();once(clips.scene)});
buttons.cancel.addEventListener('pointerdown',e=>{e.preventDefault();resetAll();once(clips.cancel)});

async function loadHorn(){if(hornBuffer)return hornBuffer;const c=audioCtx();const response=await fetch('sounds/Siren Bullhorn.wav',{cache:'force-cache'});const data=await response.arrayBuffer();hornBuffer=await c.decodeAudioData(data);return hornBuffer}
function stopHorn(){if(hornSource){try{hornSource.stop()}catch{}hornSource.disconnect();hornSource=null}if(hornGain){hornGain.disconnect();hornGain=null}}
async function hornOn(e){e.preventDefault();if(state.horn)return;state.horn=true;buttons.horn.setPointerCapture?.(e.pointerId);if(state.siren){const a=tones[state.tone];pausedSiren={audio:a,time:a.currentTime};a.pause()}render();try{const c=audioCtx(),buffer=await loadHorn();if(!state.horn)return;hornSource=c.createBufferSource();hornGain=c.createGain();hornSource.buffer=buffer;hornSource.loop=true;/* Skip tiny edge transients that cause a click at the repeat boundary. */const trim=Math.min(.025,buffer.duration*.04);hornSource.loopStart=trim;hornSource.loopEnd=Math.max(trim+.05,buffer.duration-trim);hornGain.gain.setValueAtTime(.0001,c.currentTime);hornGain.gain.linearRampToValueAtTime(1,c.currentTime+.012);hornSource.connect(hornGain).connect(c.destination);hornSource.start(0,trim)}catch(e){console.warn('Bullhorn audio unavailable',e)}}
async function hornOff(){if(!state.horn)return;state.horn=false;if(hornGain&&ctx){hornGain.gain.cancelScheduledValues(ctx.currentTime);hornGain.gain.setValueAtTime(Math.max(.0001,hornGain.gain.value),ctx.currentTime);hornGain.gain.linearRampToValueAtTime(.0001,ctx.currentTime+.012);setTimeout(stopHorn,16)}else stopHorn();if(state.siren&&pausedSiren){const p=pausedSiren;pausedSiren=null;p.audio.currentTime=p.time;void p.audio.play().catch(()=>{})}render()}
buttons.horn.addEventListener('pointerdown',hornOn);buttons.horn.addEventListener('pointerup',hornOff);buttons.horn.addEventListener('pointercancel',hornOff);buttons.horn.addEventListener('lostpointercapture',hornOff);window.addEventListener('blur',hornOff);

// Warm the media cache after the page is usable, reducing the first-switch delay.
window.addEventListener('load',()=>setTimeout(()=>{tones.forEach(a=>a.load());Object.values(clips).forEach(a=>a.load());loadHorn().catch(()=>{})},150));
render();
