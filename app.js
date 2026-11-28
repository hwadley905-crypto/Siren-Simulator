const buttons = {
  response: document.querySelector("#btn999"),
  siren: document.querySelector("#btnSiren"),
  scene: document.querySelector("#btnScene"),
  cancel: document.querySelector("#btnCancel"),
  horn: document.querySelector("#btnHorn"),
  lights: document.querySelector("#btnLights")
};

const tones = [
  { file: "sounds/Siren Wail.wav", frequency: 620 },
  { file: "sounds/Siren Yelp.wav", frequency: 820 },
  { file: "sounds/Siren Buzzer.wav", frequency: 220 }
];
const state = { response: false, siren: false, horn: false, lightsManual: false, toneIndex: 0 };
const lightbar = document.querySelector("#lightbar");
const clips = {
  tones: tones.map(tone => new Audio(tone.file)),
  response: new Audio("sounds/Siren 999.wav"),
  scene: new Audio("sounds/Siren Arrived Scene.wav"),
  cancel: new Audio("sounds/Siren Cancel All.wav"),
  horn: new Audio("sounds/Siren Bullhorn.wav")
};
clips.tones.forEach(audio => audio.loop = true);
clips.horn.loop = true;

let audioContext, fallback, pausedSiren = null, sirenTapTimer = null, sirenTapCount = 0;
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
  const context = getContext(), oscillator = context.createOscillator(), gain = context.createGain();
  oscillator.type = type; oscillator.frequency.value = frequency; gain.gain.value = 0.08;
  oscillator.connect(gain).connect(context.destination); oscillator.start();
  fallback = { oscillator, gain };
}
function beep(frequency = 440) {
  const context = getContext(), oscillator = context.createOscillator(), gain = context.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.08, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.14);
  oscillator.connect(gain).connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + 0.16);
}
async function playOnce(audio, fallbackFrequency) {
  audio.pause(); audio.currentTime = 0;
  try { await audio.play(); } catch (_) { beep(fallbackFrequency); }
}
function stopSirens() {
  pausedSiren = null;
  clips.tones.forEach(audio => { audio.pause(); audio.currentTime = 0; });
  stopFallback();
}
async function startTone() {
  stopSirens();
  const tone = tones[state.toneIndex], audio = clips.tones[state.toneIndex];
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
  setActive(buttons.scene, false);
  setActive(buttons.horn, state.horn);
  const lightsActive = state.response || state.lightsManual;
  setActive(buttons.lights, lightsActive);
  lightbar.classList.toggle("is-active", lightsActive);
  lightbar.setAttribute("aria-hidden", String(!lightsActive));
}
function clearSirenTapTimer() {
  if (sirenTapTimer) clearTimeout(sirenTapTimer);
  sirenTapTimer = null; sirenTapCount = 0;
}
function resetEmergencyState() {
  clearSirenTapTimer();
  state.response = false; state.siren = false; state.horn = false; state.lightsManual = false; state.toneIndex = 0;
  stopSirens(); clips.horn.pause(); clips.horn.currentTime = 0; render();
}

buttons.lights.addEventListener("click", () => {
  state.lightsManual = !state.lightsManual;
  beep(state.lightsManual ? 1900 : 1450);
  render();
});

buttons.response.addEventListener("click", async () => {
  if (!state.response) {
    state.response = true;
    await playOnce(clips.response, 880);
  } else {
    state.response = false; state.siren = false; state.toneIndex = 0;
    clearSirenTapTimer(); stopSirens();
  }
  render();
});

async function performSingleSirenTap() {
  if (!state.response) {
    buttons.siren.classList.remove("flash-denied");
    void buttons.siren.offsetWidth;
    buttons.siren.classList.add("flash-denied");
    beep(220); return;
  }
  if (!state.siren) { state.toneIndex = 0; state.siren = true; }
  else state.toneIndex = (state.toneIndex + 1) % tones.length;
  await startTone(); render();
}
buttons.siren.addEventListener("click", () => {
  sirenTapCount += 1;
  if (sirenTapCount === 1) {
    sirenTapTimer = setTimeout(async () => {
      sirenTapTimer = null; sirenTapCount = 0;
      await performSingleSirenTap();
    }, 1000);
    return;
  }
  clearSirenTapTimer();
  if (state.siren) { state.siren = false; state.toneIndex = 0; stopSirens(); render(); }
});

buttons.scene.addEventListener("click", async () => {
  resetEmergencyState();
  await playOnce(clips.scene, 660);
});
buttons.cancel.addEventListener("click", async () => {
  resetEmergencyState();
  await playOnce(clips.cancel, 310);
});

async function hornOn(event) {
  event.preventDefault();
  if (state.horn) return;
  state.horn = true; buttons.horn.setPointerCapture?.(event.pointerId);
  if (state.siren) {
    const audio = clips.tones[state.toneIndex];
    pausedSiren = { audio, position: audio.currentTime, usedFallback: audio.paused && Boolean(fallback) };
    audio.pause(); stopFallback();
  }
  clips.horn.currentTime = 0;
  try { await clips.horn.play(); } catch (_) { fallbackLoop(180, "square"); }
  render();
}
async function hornOff() {
  if (!state.horn) return;
  state.horn = false; clips.horn.pause(); clips.horn.currentTime = 0; stopFallback();
  if (state.siren && pausedSiren) {
    const saved = pausedSiren; pausedSiren = null;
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
