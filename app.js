const buttons={response:document.querySelector('#btn999'),siren:document.querySelector('#btnSiren'),lights:document.querySelector('#btnLights'),scene:document.querySelector('#btnScene'),cancel:document.querySelector('#btnCancel'),horn:document.querySelector('#btnHorn')};
const lightbar=document.querySelector('#lightbar');
const tones=[new Audio('sounds/Siren Wail.wav'),new Audio('sounds/Siren Yelp.wav'),new Audio('sounds/Siren Buzzer.wav')];
const clips={response:new Audio('sounds/Siren 999.wav'),scene:new Audio('sounds/Siren Arrived Scene.wav'),cancel:new Audio('sounds/Siren Cancel All.wav'),horn:new Audio('sounds/Siren Bullhorn.wav')};
tones.forEach(a=>{a.loop=true;a.preload='auto'});Object.values(clips).forEach(a=>a.preload='auto');clips.horn.loop=true;
const state={response:false,siren:false,lightsOnly:false,horn:false,tone:0};
let ctx,paused=null,tapTimer=null,tapCount=0;
function audioCtx(){ctx??=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume();return ctx}
function chirp(on=true){const c=audioCtx(),o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(on?1850:1500,c.currentTime);o.frequency.exponentialRampToValueAtTime(on?2350:1200,c.currentTime+.09);g.gain.setValueAtTime(.09,c.currentTime);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.11);o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+.12)}
function active(button,on){button.classList.toggle('is-active',on);button.setAttribute('aria-pressed',String(on))}
function render(){const lights=state.response||state.lightsOnly;active(buttons.response,state.response);active(buttons.siren,state.siren);active(buttons.lights,lights);active(buttons.horn,state.horn);lightbar.classList.toggle('is-active',lights);lightbar.setAttribute('aria-hidden',String(!lights))}
function stopSirens(){tones.forEach(a=>{a.pause();a.currentTime=0});paused=null}
async function startTone(){stopSirens();const a=tones[state.tone];a.currentTime=0;try{await a.play()}catch(e){console.warn('Siren audio unavailable',e)}}
async function once(a){a.pause();a.currentTime=0;try{await a.play()}catch(e){console.warn('Audio unavailable',e)}}
function clearTap(){if(tapTimer)clearTimeout(tapTimer);tapTimer=null;tapCount=0}
function resetAll(){clearTap();state.response=false;state.siren=false;state.lightsOnly=false;state.horn=false;state.tone=0;stopSirens();clips.horn.pause();clips.horn.currentTime=0;render()}
buttons.lights.addEventListener('pointerup',e=>{e.preventDefault();state.lightsOnly=!state.lightsOnly;chirp(state.lightsOnly);render()});
buttons.response.addEventListener('pointerup',async e=>{e.preventDefault();if(!state.response){state.response=true;await once(clips.response)}else{state.response=false;state.siren=false;state.tone=0;clearTap();stopSirens()}render()});
async function singleSiren(){if(!state.response){buttons.siren.classList.remove('flash-denied');void buttons.siren.offsetWidth;buttons.siren.classList.add('flash-denied');chirp(false);return}if(!state.siren){state.siren=true;state.tone=0}else state.tone=(state.tone+1)%3;await startTone();render()}
buttons.siren.addEventListener('pointerup',e=>{e.preventDefault();tapCount++;if(tapCount===1){tapTimer=setTimeout(()=>{tapTimer=null;tapCount=0;singleSiren()},400);return}clearTap();if(state.siren){state.siren=false;state.tone=0;stopSirens();render()}});
buttons.scene.addEventListener('pointerup',async e=>{e.preventDefault();resetAll();await once(clips.scene)});
buttons.cancel.addEventListener('pointerup',async e=>{e.preventDefault();resetAll();await once(clips.cancel)});
buttons.horn.addEventListener('pointerdown',async e=>{e.preventDefault();if(state.horn)return;state.horn=true;buttons.horn.setPointerCapture?.(e.pointerId);if(state.siren){const a=tones[state.tone];paused={audio:a,time:a.currentTime};a.pause()}clips.horn.currentTime=0;try{await clips.horn.play()}catch{}render()});
async function hornOff(){if(!state.horn)return;state.horn=false;clips.horn.pause();clips.horn.currentTime=0;if(state.siren&&paused){const p=paused;paused=null;p.audio.currentTime=p.time;try{await p.audio.play()}catch{}}render()}
buttons.horn.addEventListener('pointerup',hornOff);buttons.horn.addEventListener('pointercancel',hornOff);buttons.horn.addEventListener('lostpointercapture',hornOff);window.addEventListener('blur',hornOff);
render();
