"use strict";

/* Pomodoro Focus Timer — end-time based countdown, Web Audio chime. */

var els = {};
["timer-wrap", "timer-display", "timer-mode-label", "timer-sub",
 "ring-progress", "finish-banner",
 "mode-focus", "mode-short", "mode-long",
 "start-pause-btn", "reset-btn",
 "round-1", "round-2", "round-3", "round-4", "rounds-count",
 "custom-minutes", "custom-apply-btn", "sound-toggle",
 "nav-toggle", "mobile-menu", "site-header", "toast", "year"
].forEach(function (id) { els[id] = document.getElementById(id); });

var MODES = {
  focus: { label: "Focus", minutes: 25 },
  short: { label: "Short break", minutes: 5 },
  long: { label: "Long break", minutes: 15 }
};
var MODE_BUTTONS = { focus: els["mode-focus"], short: els["mode-short"], long: els["mode-long"] };

var RING_CIRCUMFERENCE = 2 * Math.PI * 140;

var state = {
  mode: "focus",
  totalSeconds: 25 * 60,
  remainingSeconds: 25 * 60,
  running: false,
  endAt: 0,
  roundsDone: 0,
  soundOn: true,
  customLabel: null,
  audioCtx: null
};

var tickInterval = null;

/* ---- display ---- */
function formatTime(totalSeconds) {
  var s = Math.max(0, Math.ceil(totalSeconds));
  var m = Math.floor(s / 60);
  var sec = s % 60;
  return (m < 10 ? "0" + m : "" + m) + ":" + (sec < 10 ? "0" + sec : "" + sec);
}

function render() {
  els["timer-display"].textContent = formatTime(state.remainingSeconds);
  els["timer-mode-label"].textContent = state.customLabel || MODES[state.mode].label;
  var fraction = state.totalSeconds > 0 ? state.remainingSeconds / state.totalSeconds : 0;
  els["ring-progress"].style.strokeDasharray = RING_CIRCUMFERENCE.toFixed(1);
  els["ring-progress"].style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - fraction)).toFixed(1);
  els["start-pause-btn"].textContent = state.running ? "⏸ Pause" : (state.remainingSeconds < state.totalSeconds ? "▶ Resume" : "▶ Start");
  els["timer-sub"].textContent = state.running
    ? "Stay with it — the chime will tell you when to stop"
    : (state.remainingSeconds < state.totalSeconds ? "Paused — pick up where you left off" : "Ready when you are");
  document.title = formatTime(state.remainingSeconds) + " · " + (state.customLabel || MODES[state.mode].label) + " — Pomodoro Focus Timer";
  renderRounds();
}

function renderRounds() {
  for (var i = 1; i <= 4; i++) {
    els["round-" + i].classList.toggle("done", state.roundsDone >= i);
  }
  els["rounds-count"].textContent = state.roundsDone + " of 4 done";
}

/* ---- timer engine (end-time based, so it stays accurate) ---- */
function tick() {
  var remaining = (state.endAt - Date.now()) / 1000;
  if (remaining <= 0) {
    state.remainingSeconds = 0;
    render();
    finish();
    return;
  }
  state.remainingSeconds = remaining;
  render();
}

function start() {
  if (state.remainingSeconds <= 0) state.remainingSeconds = state.totalSeconds;
  state.endAt = Date.now() + state.remainingSeconds * 1000;
  state.running = true;
  hideBanner();
  els["timer-wrap"].classList.remove("finished");
  clearInterval(tickInterval);
  tickInterval = setInterval(tick, 250);
  render();
}

function pause() {
  state.remainingSeconds = Math.max(0, (state.endAt - Date.now()) / 1000);
  state.running = false;
  clearInterval(tickInterval);
  render();
}

function reset() {
  state.running = false;
  clearInterval(tickInterval);
  state.remainingSeconds = state.totalSeconds;
  hideBanner();
  els["timer-wrap"].classList.remove("finished");
  render();
}

function setMode(mode) {
  pause();
  state.mode = mode;
  state.customLabel = null;
  state.totalSeconds = MODES[mode].minutes * 60;
  state.remainingSeconds = state.totalSeconds;
  Object.keys(MODE_BUTTONS).forEach(function (key) {
    MODE_BUTTONS[key].classList.toggle("active", key === mode);
    MODE_BUTTONS[key].setAttribute("aria-pressed", String(key === mode));
  });
  els["custom-minutes"].value = MODES[mode].minutes;
  hideBanner();
  els["timer-wrap"].classList.remove("finished");
  render();
}

function finish() {
  state.running = false;
  clearInterval(tickInterval);
  els["timer-wrap"].classList.add("finished");
  var wasFocus = state.mode === "focus";
  var message;
  if (wasFocus) {
    state.roundsDone = (state.roundsDone + 1) % 5;
    if (state.roundsDone === 0) {
      message = "🎉 Focus round complete — that's a full set of 4! Take a long break, you've earned it.";
    } else {
      message = "✅ Focus round complete! Take a 5-minute break, then start the next round.";
    }
  } else {
    message = "☕ Break over — ready for the next focus round?";
  }
  showBanner(message);
  if (state.soundOn) playChime();
  render();
  // Auto-suggest the next mode (user still picks it up manually).
  if (wasFocus) {
    var next = state.roundsDone === 0 ? "long" : "short";
    showToast("Time for a " + MODES[next].label.toLowerCase() + " — tap it when you're ready");
  }
}

/* ---- banner ---- */
function showBanner(message) {
  els["finish-banner"].textContent = message;
  els["finish-banner"].classList.remove("hidden");
}
function hideBanner() {
  els["finish-banner"].classList.add("hidden");
}

/* ---- sound: Web Audio chime, generated in code ---- */
function playChime() {
  try {
    if (!state.audioCtx) {
      var AudioContext = window.AudioContext || window.webkitAudioContext;
      state.audioCtx = new AudioContext();
    }
    var ctx = state.audioCtx;
    if (ctx.state === "suspended") ctx.resume();
    var notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    notes.forEach(function (freq, index) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      var start = ctx.currentTime + index * 0.22;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.25, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1);
    });
  } catch (e) {
    // Sound is a nice-to-have; the visual alert still fires.
  }
}

/* ---- toast ---- */
var toastTimer = null;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { els.toast.classList.remove("show"); }, 3000);
}

/* ---- wiring ---- */
els["start-pause-btn"].addEventListener("click", function () {
  if (state.running) pause(); else start();
});
els["reset-btn"].addEventListener("click", function () {
  reset();
  showToast("Timer reset");
});
Object.keys(MODE_BUTTONS).forEach(function (mode) {
  MODE_BUTTONS[mode].addEventListener("click", function () { setMode(mode); });
});
els["custom-apply-btn"].addEventListener("click", function () {
  var minutes = parseInt(els["custom-minutes"].value, 10);
  if (isNaN(minutes) || minutes < 1 || minutes > 180) {
    showToast("Enter 1 to 180 minutes");
    els["custom-minutes"].focus();
    return;
  }
  pause();
  state.mode = "focus";
  state.customLabel = "Custom · " + minutes + " min";
  state.totalSeconds = minutes * 60;
  state.remainingSeconds = state.totalSeconds;
  Object.keys(MODE_BUTTONS).forEach(function (key) {
    MODE_BUTTONS[key].classList.remove("active");
    MODE_BUTTONS[key].setAttribute("aria-pressed", "false");
  });
  hideBanner();
  els["timer-wrap"].classList.remove("finished");
  render();
  showToast("Custom timer set: " + minutes + " minutes");
});
els["custom-minutes"].addEventListener("keydown", function (e) {
  if (e.key === "Enter") els["custom-apply-btn"].click();
});
els["sound-toggle"].addEventListener("click", function () {
  state.soundOn = !state.soundOn;
  els["sound-toggle"].classList.toggle("on", state.soundOn);
  els["sound-toggle"].setAttribute("aria-pressed", String(state.soundOn));
  els["sound-toggle"].textContent = state.soundOn ? "🔔 Sound alert: on" : "🔕 Sound alert: off";
  if (state.soundOn) playChime();
});

/* Keyboard shortcut: space toggles start/pause (unless typing in an input). */
document.addEventListener("keydown", function (e) {
  if (e.code === "Space" && !/INPUT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)) {
    e.preventDefault();
    if (state.running) pause(); else start();
  }
});

/* Header + nav */
window.addEventListener("scroll", function () {
  els["site-header"].classList.toggle("scrolled", window.scrollY > 8);
}, { passive: true });
els["nav-toggle"].addEventListener("click", function () {
  var open = els["mobile-menu"].classList.toggle("open");
  els["nav-toggle"].setAttribute("aria-expanded", String(open));
});
els["mobile-menu"].querySelectorAll("a").forEach(function (a) {
  a.addEventListener("click", function () {
    els["mobile-menu"].classList.remove("open");
    els["nav-toggle"].setAttribute("aria-expanded", "false");
  });
});

/* Reveal on scroll */
var revealObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) { entry.target.classList.add("visible"); revealObserver.unobserve(entry.target); }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(function (el) { revealObserver.observe(el); });

els.year.textContent = new Date().getFullYear();

/* Init */
els["ring-progress"].style.strokeDasharray = RING_CIRCUMFERENCE.toFixed(1);
els["ring-progress"].style.strokeDashoffset = "0";
render();
