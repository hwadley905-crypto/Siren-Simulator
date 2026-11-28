const q=s=>document.querySelector(s),btn={n:q('#btn999'),s:q('#btnSiren'),l:q('#btnLights'),scene:q('#btnScene'),cancel:q('#btnCancel'),horn:q('#btnHorn'),incident:q('#btnIncident'),call:q('#btnCall'),status:q('#btnStatus'),zoll:q('#btnZoll')},bar=q('#lightbar');
const paths={tones:['sounds/Siren Wail.wav','sounds/Siren Yelp.wav','sounds/Siren Buzzer.wav'],n:'sounds/Siren 999.wav',scene:'sounds/Siren Arrived Scene.wav',cancel:'sounds/Siren Cancel All.wav',horn:'sounds/Siren Bullhorn.wav',incident:'sounds/New incident.mp3',call:'sounds/Sepura PTP Call.mp3',status:'sounds/Sepura notification.m4a',zoll:'sounds/Zoll red alarm_.mp3'};
let C,B,src,horn,state={n:false,s:false,l:false,t:0,h:false},ready,last=0,offset=0,started=0;
const alertSources={incident:null,call:null,status:null,zoll:null};
function ac(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}C??=new(window.AudioContext||window.webkitAudioContext)();if(C.state==='suspended')void C.resume();return C}
async function dec(p){const r=await fetch(p,{cache:'force-cache'});if(!r.ok)throw new Error(p);return ac().decodeAudioData(await r.arrayBuffer())}
function load(){return ready??=Promise.all([Promise.all(paths.tones.map(dec)),...['n','scene','cancel','horn','incident','call','status','zoll'].map(k=>dec(paths[k]))]).then(x=>B={tones:x[0],n:x[1],scene:x[2],cancel:x[3],horn:x[4],incident:x[5],call:x[6],status:x[7],zoll:x[8]})}
function play(buffer,loop=false,start=0){const s=ac().createBufferSource();s.buffer=buffer;s.loop=loop;s.connect(ac().destination);s.start(0,start%buffer.duration);return s}
function stop(s){try{s?.stop()}catch{}}
function render(){btn.n.classList.toggle('on',state.n);btn.s.classList.toggle('on',state.s);btn.l.classList.toggle('on',state.l);bar.classList.toggle('active',state.l)}
async function tone(i,start=0){await load();stop(src);state.s=true;state.t=i;src=play(B.tones[i],true,start);started=ac().currentTime-start;render()}
async function once(k){await load();return play(B[k])}
btn.l.onpointerdown=e=>{e.preventDefault();state.l=!state.l;render()};
btn.n.onpointerdown=e=>{e.preventDefault();if(!state.n){state.n=state.l=true;void once('n')}else{state.n=state.s=state.l=false;stop(src)}render()};
btn.s.onpointerdown=e=>{e.preventDefault();const n=performance.now();if(!state.n)return;if(state.s&&n-last<400){state.s=false;stop(src);return render()}last=n;void tone(state.s?(state.t+1)%3:0)};
function reset(){state.n=state.s=state.l=false;stop(src);stop(horn);render()}
btn.scene.onpointerdown=()=>{reset();void once('scene')};btn.cancel.onpointerdown=()=>{reset();void once('cancel')};
btn.horn.onpointerdown=async()=>{if(state.h)return;state.h=true;if(state.s){offset=(ac().currentTime-started)%B.tones[state.t].duration;stop(src)}await load();horn=play(B.horn,true,.025);horn.loopStart=.025;horn.loopEnd=B.horn.duration-.025};
function hornOff(){if(!state.h)return;state.h=false;stop(horn);if(state.s)void tone(state.t,offset)}btn.horn.onpointerup=btn.horn.onpointercancel=hornOff;
async function toggleAlert(key){const button=btn[key];if(alertSources[key]){const current=alertSources[key];alertSources[key]=null;current.onended=null;stop(current);button.classList.remove('on');return}button.classList.add('on');try{await load();if(alertSources[key])return;const s=play(B[key]);alertSources[key]=s;s.onended=()=>{if(alertSources[key]===s)alertSources[key]=null;button.classList.remove('on')}}catch{alertSources[key]=null;button.classList.remove('on')}}
for(const key of ['incident','call','status','zoll'])btn[key].onpointerdown=e=>{e.preventDefault();void toggleAlert(key)};
window.addEventListener('pointerdown',()=>void load(),{once:true,capture:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}if(C?.state==='suspended')void C.resume()}});render();
