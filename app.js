const buttons = {
  response: document.querySelector("#btn999"),
  siren: document.querySelector("#btnSiren"),
  scene: document.querySelector("#btnScene"),
  cancel: document.querySelector("#btnCancel"),
  horn: document.querySelector("#btnHorn")
};

// These filenames match the supplied audio file names exactly.
const tones = [
  { file: "sounds/Siren Wail.mp3", frequency: 620 },
  { file: "sounds/Siren Yelp.mp3", frequency: 820 },
  { file: "sounds/Siren Buzzer.mp3", frequency: 220 }
];
const state = { response: false, siren: false, scene: false, horn: false, toneIndex: 0 };
const clips = {
  tones: tones.map(tone => new Audio(tone.file)),
  response: new Audio("sounds/Siren 999.mp3"),
  scene: new Audio("sounds/Siren Arrived Scene.mp3"),
  cancel: new Audio("sounds/Siren Cancel All.mp3"),
  horn: new Audio("sounds/Siren Bullhorn.mp3")
};
clips.tones.forEach(audio => audio.loop = true);
clips.horn.loop = true;

let audioContext;
let fallback;
let pausedSiren = null;
function getContext() {
  audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}
function stopFallback() {
  if (!fallback) return;
  try { fallback.oscillator.stop(); } catch (_) {}
  fallback = null;
}
function fallbackLoop(frequency, type = "sine") {
  stopFallback();
  const context = getContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.value = 0.08;
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  fallback = { oscillator, gain };
}
function beep(frequency = 440) {
  const context = getContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.08, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.14);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.16);
}
async function playOnce(audio, fallbackFrequency) {
  audio.currentTime = 0;
  try { await audio.play(); } catch (_) { beep(fallbackFrequency); }
}
function stopSirens() {
  pausedSiren = null;
  clips.tones.forEach(audio => { audio.pause(); audio.currentTime = 0; });
  stopFallback();
}
async function startTone() {
  stopSirens();
  const tone = tones[state.toneIndex];
  const audio = clips.tones[state.toneIndex];
  audio.currentTime = 0;
  try { await audio.play(); }
  catch (_) { fallbackLoop(tone.frequency, state.toneIndex === 2 ? "square" : "sine"); }
}
function setActive(button, active) {
  button.classList.toggle("is-active", active);
  button.setAttribute("aria-pressed", String(active));
}
function render() {
  setActive(buttons.response, state.response);
  setActive(buttons.siren, state.siren);
  setActive(buttons.scene, state.scene);
  setActive(buttons.horn, state.horn);
}
buttons.response.addEventListener("click", async () => {
  state.response = !state.response;
  await playOnce(clips.response, state.response ? 880 : 440);
  if (state.response) {
    state.toneIndex = 0;
    state.siren = true;
    await startTone();
  } else {
    state.siren = false;
    stopSirens();
  }
  render();
});
buttons.siren.addEventListener("click", async () => {
  if (!state.response) {
    buttons.siren.classList.remove("flash-denied");
    void buttons.siren.offsetWidth;
    buttons.siren.classList.add("flash-denied");
    beep(220);
    return;
  }
  state.toneIndex = (state.toneIndex + 1) % tones.length;
  state.siren = true;
  await startTone();
  render();
});
buttons.scene.addEventListener("click", async () => {
  state.scene = !state.scene;
  await playOnce(clips.scene, state.scene ? 660 : 430);
  render();
});
buttons.cancel.addEventListener("click", async () => {
  state.response = state.siren = state.scene = state.horn = false;
  state.toneIndex = 0;
  stopSirens();
  clips.horn.pause(); clips.horn.currentTime = 0;
  await playOnce(clips.cancel, 310);
  render();
});
async function hornOn(event) {
  event.preventDefault();
  if (state.horn) return;

  state.horn = true;
  buttons.horn.setPointerCapture?.(event.pointerId);

  // Pause the current siren and remember its exact playback position.
  if (state.siren) {
    const activeSiren = clips.tones[state.toneIndex];
    pausedSiren = {
      audio: activeSiren,
      position: activeSiren.currentTime,
      usedFallback: activeSiren.paused && Boolean(fallback)
    };
    activeSiren.pause();
    stopFallback();
  }

  clips.horn.currentTime = 0;
  try { await clips.horn.play(); }
  catch (_) { fallbackLoop(180, "square"); }
  render();
}

async function hornOff() {
  if (!state.horn) return;

  state.horn = false;
  clips.horn.pause();
  clips.horn.currentTime = 0;
  stopFallback();

  // Resume the interrupted siren from the saved position instead of restarting it.
  if (state.siren && pausedSiren) {
    const saved = pausedSiren;
    pausedSiren = null;
    if (saved.usedFallback) {
      const tone = tones[state.toneIndex];
      fallbackLoop(tone.frequency, state.toneIndex === 2 ? "square" : "sine");
    } else {
      saved.audio.currentTime = saved.position;
      try { await saved.audio.play(); }
      catch (_) {
        const tone = tones[state.toneIndex];
        fallbackLoop(tone.frequency, state.toneIndex === 2 ? "square" : "sine");
      }
    }
  }
  render();
}
buttons.horn.addEventListener("pointerdown", hornOn);
buttons.horn.addEventListener("pointerup", hornOff);
buttons.horn.addEventListener("pointercancel", hornOff);
buttons.horn.addEventListener("lostpointercapture", hornOff);
buttons.horn.addEventListener("contextmenu", event => event.preventDefault());
window.addEventListener("blur", hornOff);
render();
