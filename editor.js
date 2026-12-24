"use strict";

const $ = selector => document.querySelector(selector);

const previews = $(".phones");
const screenPreview = $(".screen");

// The minute marks follow the rounded square perimeter of the iOS dial.
function clockFace() {
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const angle = i * Math.PI / 30;
    const x = Math.abs(Math.sin(angle)), y = Math.abs(Math.cos(angle));
    const radius = 27 / Math.pow(x ** 6 + y ** 6, 1 / 6);
    const major = i % 5 === 0;
    return `<path transform="rotate(${i * 6})" d="M0 -${radius}v${major && i % 15 ? 8 : 4}"
      stroke="${major ? "#333" : "#888"}" stroke-width="${major ? 1 : .55}"/>`;
  }).join("");
  return `<svg viewBox="-30 -30 60 60">
    ${ticks}
    <g fill="#111" stroke="none" text-anchor="middle" font-size="8">
      <text y="-13.5">12</text><text x="16.5" y="3">3</text>
      <text y="19.5">6</text><text x="-16.5" y="3">9</text>
    </g>
    <path class="hours" d="M0 0V-13" stroke-width="2.3"/>
    <path class="minutes" d="M0 0V-23" stroke-width="1.8"/>
    <path class="seconds" d="M0 4V-26" stroke="#ff8400" stroke-width="1"/>
    <circle r="1.6" fill="#ff8400" stroke="none"/>
  </svg>`;
}

// Centers in Apple's 490 × 1008 iPhone User Guide illustration.
// Clip each 72px icon to a 60pt tile. Calendar and Clock use local time.
function addApp(parent, name, x, y) {
  const tile = document.createElement("div");
  const icon = document.createElement("div");
  icon.className = "app-icon";
  if (name === "Calendar") {
    icon.classList.add("calendar");
    icon.innerHTML = '<span class="weekday"></span><strong class="day"></strong>';
  } else if (name === "Clock") {
    icon.classList.add("dial");
    icon.innerHTML = clockFace();
  } else {
    icon.style.backgroundPosition = (36 - x) / 1.2 + "px " + (36 - y) / 1.2 + "px";
  }
  tile.append(icon);
  if (!parent.classList.contains("dock")) tile.append(name);
  parent.append(tile);
}

[
  "FaceTime", "Calendar", "Photos", "Camera",
  "Mail", "Notes", "Reminders", "Clock",
  "News", "TV", "Games", "App Store",
  "Maps", "Health", "Wallet", "Settings"
].forEach((name, i) => addApp($(".apps"), name, 92 + 103.2 * (i % 4), 370 + 112 * Math.floor(i / 4)));
["Phone", "Safari", "Messages", "Music"].forEach((name, i) =>
  addApp($(".dock"), name, 97 + 98.3 * i, 910));

function sizePreview(width, height) {
  // Use logical points for the UI, including the downsampled mini displays.
  const points = width === 1080 ? 375 : width / (width === 828 ? 2 : 3);
  const home = $(".home");
  const ratio = width + " / " + height;
  if (previews.style.getPropertyValue("--ratio") === ratio) return;
  previews.style.setProperty("--ratio", ratio);
  home.style.width = points + "px";
  home.style.height = points * height / width + "px";
  scaleHome();
}

function scaleHome() {
  const home = $(".home");
  home.style.setProperty("--scale", parseFloat(getComputedStyle(screenPreview).width) / parseFloat(home.style.width));
}
new ResizeObserver(scaleHome).observe(screenPreview);

const previewDate = new Intl.DateTimeFormat("en-GB", { weekday: "short", month: "short", day: "numeric" });
let lastMinute;
function updateClock() {
  const now = new Date();
  const seconds = now.getSeconds();
  $(".seconds").setAttribute("transform", `rotate(${seconds * 6})`);
  $(".minutes").setAttribute("transform", `rotate(${now.getMinutes() * 6 + seconds / 10})`);
  setTimeout(updateClock, 1000 - now.getMilliseconds());

  const minute = Math.floor(now.getTime() / 60000);
  if (minute === lastMinute) return;
  lastMinute = minute;
  $(".time").textContent = now.toTimeString().slice(0, 5);
  $(".home-time").textContent = $(".time").textContent;
  const weekday = now.toLocaleDateString("en-US", { weekday: "long" });
  $(".widget .weekday").textContent = weekday;
  $(".app-icon .weekday").textContent = weekday.slice(0, 3);
  document.querySelectorAll(".day").forEach(day => day.textContent = now.getDate());
  $(".hours").setAttribute("transform", `rotate(${now.getHours() * 30 + now.getMinutes() / 2})`);
  $(".date").textContent = previewDate.format(now);
}
updateClock();

const sizes = [
  ["iPhone X / XS / 11 Pro", 1125, 2436],
  ["iPhone 16 Pro / 17 / 17 Pro / 18 Pro", 1206, 2622],
  ["iPhone 16 Pro Max / 17 Pro Max / 18 Pro Max", 1320, 2868],
  ["iPhone Air", 1260, 2736],
  ["iPhone 14 Pro / 15 / 15 Pro / 16", 1179, 2556],
  ["iPhone 14 Pro Max / 15 Pro Max / 15 Plus / 16 Plus", 1290, 2796],
  ["iPhone 12 / 12 Pro / 13 / 13 Pro / 14 / 16e / 17e", 1170, 2532],
  ["iPhone 12 Pro Max / 13 Pro Max / 14 Plus", 1284, 2778],
  ["iPhone 12 mini / 13 mini", 1080, 2340],
  ["iPhone XS Max / 11 Pro Max", 1242, 2688],
  ["iPhone XR / 11", 828, 1792],
];
const defaultSize = 1;
const ranges = document.querySelectorAll('input[type="range"]');
const presetButtons = [];
const colorEditors = [];
const past = [], future = [];
let state = { ...presets[0], count: 3, reversed: false, size: defaultSize, defaultProfile: presets[0].profile };
let editing = null;
let frame;

function matches(preset) {
  return state.count === 3 && !state.reversed && state.profile === preset.profile &&
    state.colors.every((color, i) => color === preset.colors[i]) &&
    ["angle", "saturation", "glow", "grain"].every(key => state[key] === preset[key]);
}

// Compare rendering inputs, ignoring preset names and shuffle labels.
function wallpaperKey(item) {
  const { colors, count, profile, classic, reversed, angle, saturation, glow, grain, size } = item;
  const stops = count === 2 ? [colors[0], colors[2]] : colors;
  return JSON.stringify([stops, count === 3 && profile, !!classic, reversed,
    angle, saturation, glow, grain, size]);
}

function update(patch, control = null) {
  const next = { ...state, ...patch };
  const key = wallpaperKey(next);
  if (key === wallpaperKey(state)) return;
  // Revisit an existing result without truncating the redo branch.
  // Continuous edits can pass through several matches during a single drag.
  if (!control) {
    for (const [from, to] of [[past, future], [future, past]]) {
      const index = from.findLastIndex(item => wallpaperKey(item) === key);
      if (index >= 0) return step(from, to, from.length - index);
    }
  }
  const newEntry = !control || editing !== control;
  if (newEntry) {
    past.push(state);
    if (past.length > 100) past.shift();
  }
  editing = control;
  future.length = 0;
  state = next;
  refresh();
  if (newEntry && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    thumbnails.get(key).animate([
      { transform: "translateY(7px) rotate(8deg) scale(.74)", opacity: .35 },
      { transform: "translateY(-2px) rotate(-2deg) scale(1.05)", opacity: 1, offset: .65 },
      { transform: "none" },
    ], { duration: 240, easing: "ease-out" });
  }
}

function step(from, to, count = 1) {
  if (!from.length) return;
  editing = null;
  while (count-- > 0) {
    to.push(state);
    state = from.pop();
  }
  refresh();
}

// Keep one thumbnail per wallpaper while undo/redo tracks individual edits.
const historyStrip = $("#history");
const thumbnails = new Map();
const fadeWidth = 32;
function updateHistoryFade() {
  const { scrollLeft, scrollWidth, clientWidth, style } = historyStrip;
  const edge = distance => Math.max(0, Math.min(fadeWidth, distance)) + "px";
  style.setProperty("--left", edge(scrollLeft));
  style.setProperty("--right", edge(scrollWidth - clientWidth - scrollLeft));
}
historyStrip.addEventListener("scroll", updateHistoryFade, { passive: true });
new ResizeObserver(updateHistoryFade).observe(historyStrip);

function refreshHistory() {
  const entries = new Map();
  const timeline = [...past, state, ...future.slice().reverse()];
  timeline.forEach((item, index) => {
    const key = wallpaperKey(item);
    const distance = index - past.length;
    if (!entries.has(key) || Math.abs(distance) < Math.abs(entries.get(key).distance)) {
      entries.set(key, { item, distance });
    }
  });

  // Redraw the same button during a drag so its entrance can finish.
  let reusable;
  for (const [key, button] of thumbnails) {
    if (!entries.has(key)) {
      if (editing && button.hasAttribute("aria-current") && !thumbnails.has(wallpaperKey(state))) {
        reusable = button;
      } else {
        button.remove();
      }
      thumbnails.delete(key);
    }
  }

  let index = 0;
  for (const [key, { item, distance }] of entries) {
    let button = thumbnails.get(key);
    if (!button) {
      button = distance === 0 && reusable ? reusable : document.createElement("button");
      if (!button.firstElementChild) button.append(document.createElement("canvas"));
      const canvas = button.firstElementChild;
      const [, width, height] = sizes[item.size];
      button.title = item.name + " · " + width + " × " + height;
      button.setAttribute("aria-label", button.title + " · " + item.colors.join(", "));
      render(canvas, item, 64, Math.round(64 * height / width));
      thumbnails.set(key, button);
    }
    const sibling = historyStrip.children[index++];
    if (button !== sibling) historyStrip.insertBefore(button, sibling || null);
    button.onclick = () => {
      if (distance < 0) step(past, future, -distance);
      if (distance > 0) step(future, past, distance);
    };
    if (distance === 0) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  }
  const button = thumbnails.get(wallpaperKey(state));
  const left = button.offsetLeft - historyStrip.scrollLeft;
  const margin = fadeWidth + 5;
  if (left < margin) historyStrip.scrollLeft += left - margin;
  else if (left + button.offsetWidth + margin > historyStrip.clientWidth) {
    historyStrip.scrollLeft += left + button.offsetWidth + margin - historyStrip.clientWidth;
  }
  updateHistoryFade();
}

function refresh() {
  $("#palette-mode").textContent = state.paletteMode ? ` (${state.paletteMode})` : "";
  $("#undo").disabled = !past.length;
  $("#redo").disabled = !future.length;
  const resetLabel = "Reset to default (" + defaultPreset().name + ", 1206 × 2622)";
  $("#reset").title = resetLabel;
  $("#reset").setAttribute("aria-label", resetLabel);
  presetButtons.forEach((button, i) => button.setAttribute("aria-pressed", matches(presets[i])));
  document.querySelectorAll("[data-count]").forEach(button => {
    button.setAttribute("aria-pressed", state.count === Number(button.dataset.count));
  });
  colorEditors.forEach(({ container, picker, hex }, i) => {
    container.hidden = state.count === 2 && i === 1;
    const value = state.colors[i];
    if (picker.value !== value.toLowerCase()) picker.value = value;
    picker.style.setProperty("--color", value);
    if (document.activeElement !== hex) hex.value = value;
  });
  const aura = $(".aura").style;
  aura.setProperty("--saturation", state.saturation + "%");
  aura.setProperty("--top", state.colors[0]);
  aura.setProperty("--mid", state.count === 3 ? state.colors[1] : state.colors[0]);
  aura.setProperty("--bottom", state.colors[2]);

  for (const range of ranges) {
    const value = state[range.id];
    range.value = value;
    range.style.setProperty("--progress", (100 * value / range.max) + "%");
    const text = value + (range.id === "angle" ? "°" : "%");
    range.setAttribute("aria-valuetext", text);
    $('output[for="' + range.id + '"]').value = text;
  }
  const [name, width, height] = sizes[state.size];
  sizePreview(width, height);
  $("#size").selectedIndex = state.size;
  $("#model").textContent = name;
  $("#dimensions").textContent = width + " × " + height;

  refreshHistory();
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    const w = Math.min(640, Math.round(screenPreview.clientWidth * 2));
    const wallpaper = $("#wallpaper");
    const copy = $("#home-wallpaper");
    render(wallpaper, state, w, Math.round(w * height / width));
    if (copy.width !== w) copy.width = w;
    if (copy.height !== wallpaper.height) copy.height = wallpaper.height;
    copy.getContext("2d").drawImage(wallpaper, 0, 0);
  });
}

function defaultPreset() {
  return presets.find(preset => preset.profile === state.defaultProfile);
}

function setPreset(preset, size = state.size) {
  update({
    ...preset, paletteMode: undefined, classic: false, profile: preset.profile, count: 3, reversed: false, size,
    defaultProfile: preset.profile ?? state.defaultProfile,
  });
}

$("#reset").onclick = () => {
  const preset = defaultPreset();
  setPreset(preset, defaultSize);
  showStatus("Restored " + preset.name + " · 1206 × 2622");
};

for (const preset of presets) {
  const button = document.createElement("button");
  button.title = preset.name;
  button.setAttribute("aria-label", preset.name);
  button.innerHTML = '<canvas></canvas><svg aria-hidden="true"><use href="#check"/></svg>';
  render(button.querySelector("canvas"), { ...preset, count: 3 }, 140, 303);
  button.addEventListener("click", () => setPreset(preset));
  $("#presets").append(button);
  presetButtons.push(button);
}

function editColor(i, value, target) {
  const colors = [...state.colors];
  colors[i] = value.toUpperCase();
  update({ colors, paletteMode: undefined }, target);
}

["Start", "Middle", "End"].forEach((label, i) => {
  const container = document.createElement("div");
  container.className = "color";
  const picker = document.createElement("input");
  picker.type = "color";
  picker.setAttribute("aria-label", label + " color");
  picker.title = "Choose " + label.toLowerCase() + " color";
  picker.addEventListener("input", () => editColor(i, picker.value, picker));
  const hex = document.createElement("input");
  hex.className = "hex";
  hex.setAttribute("aria-label", label + " hex code");
  hex.spellcheck = false;
  hex.autocomplete = "off";
  hex.maxLength = 7;
  hex.addEventListener("focus", () => hex.select());
  hex.addEventListener("input", () => {
    const value = hex.value.trim().replace(/^#/, "");
    if (/^[0-9a-f]{6}$/i.test(value)) editColor(i, "#" + value, hex);
  });
  hex.addEventListener("blur", () => {
    const short = hex.value.trim().match(/^#?([0-9a-f]{3})$/i);
    if (short) editColor(i, "#" + short[1].replace(/./g, "$&$&"), hex);
    hex.value = state.colors[i];
    editing = null;
  });
  hex.addEventListener("keydown", event => {
    if (event.key === "Escape") hex.value = state.colors[i];
    if (["Enter", "Escape"].includes(event.key)) hex.blur();
  });
  container.append(picker, hex);
  container.addEventListener("click", event => {
    if (event.target === container) picker.click();
  });
  $("#colors").append(container);
  colorEditors.push({ container, picker, hex });
});

document.querySelectorAll("[data-count]").forEach(button => {
  button.onclick = () => update({ count: Number(button.dataset.count) });
});
$("#reverse").onclick = () => update({ colors: [...state.colors].reverse(), reversed: !state.reversed });
for (const range of ranges) {
  range.oninput = () => update({ [range.id]: Number(range.value) }, range);
}
document.addEventListener("change", () => { editing = null });
document.addEventListener("pointerdown", () => { editing = null });

const harmony = $("#harmony");
const random = $("#random");
for (const name of harmonies) harmony.add(new Option(name, name));
function refreshGenerator() {
  harmony.disabled = random.checked;
  $("#mode").textContent = random.checked ? "Unrestricted" : harmony.value;
  $("#shuffle").title = random.checked ? "Shuffle colors only" : "Smart shuffle · " + harmony.value;
}
harmony.onchange = random.onchange = refreshGenerator;
refreshGenerator();

$("#shuffle").onclick = () => {
  const mode = harmony.value === "Auto" ? harmonies[Math.floor(Math.random()*harmonies.length)] : harmony.value;
  const palette = random.checked ? randomPalette() : smartPalette(mode);
  update({ name: "Custom", profile: undefined, classic: random.checked ? state.classic : mode === "Classic",
    paletteMode: random.checked ? "True Random" : mode,
    reversed: random.checked && state.reversed, ...palette });
};

sizes.forEach(([name, w, h]) => $("#size").add(new Option(w + " × " + h + " — " + name)));
$("#size").onchange = event => update({ size: event.target.selectedIndex });
$("#undo").onclick = () => step(past, future);
$("#redo").onclick = () => step(future, past);
document.addEventListener("keydown", event => {
  if (event.target.matches(".hex") || $("#full").open) return;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
    event.preventDefault();
    $(event.shiftKey ? "#redo" : "#undo").click();
  }
});

const full = $("#full");
$("#expand").onclick = () => {
  const [, w, h] = sizes[state.size];
  render($("#full canvas"), state, w, h);
  full.showModal();
};
$("#exit").onclick = () => full.close();
full.onclick = event => { if (event.target === full) full.close() };

function save(url, name) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
}

// Classic script assets can load from file:// as well as a GitHub Pages
// subdirectory, without cross-origin requests or bundling them at startup.
const originals = {};
async function loadOriginal(profile) {
  if (!originals[profile]) {
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "presets/" + profile + ".js";
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }
  const bytes = Uint8Array.from(atob(originals[profile]), ch => ch.charCodeAt(0));
  return new Blob([bytes], { type: "image/png" });
}

function generatedPng(w, h) {
  const canvas = full.open ? $("#full canvas") : document.createElement("canvas");
  if (!full.open) render(canvas, state, w, h);
  return new Promise(resolve => canvas.toBlob(resolve, "image/png"));
}

let statusTimer;
function showStatus(message, duration = 1800) {
  clearTimeout(statusTimer);
  $("#status").textContent = message;
  statusTimer = setTimeout(() => { $("#status").textContent = "" }, duration);
}

async function download() {
  const [, w, h] = sizes[state.size];
  const preset = presets.find(matches);
  const name = "gradwall-" + (preset?.name.toLowerCase() || "custom") + "-" + w + "x" + h + ".png";
  // Retain every original pixel, including the exact grain pattern, when possible.
  const buttons = document.querySelectorAll(".download");
  buttons.forEach(button => button.disabled = true);
  try {
    const blob = preset?.profile && state.size === 0
      ? await loadOriginal(preset.profile)
      : await generatedPng(w, h);
    const url = URL.createObjectURL(blob);
    save(url, name);
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch {
    showStatus("PNG export failed. Please try again.", 3500);
  } finally {
    buttons.forEach(button => button.disabled = false);
  }
}

document.querySelectorAll(".download").forEach(button => button.onclick = download);
new ResizeObserver(refresh).observe(screenPreview);
refresh();

// On small screens the preview shrinks as the controls scroll up, keeping
// the whole gradient visible while a slider is being adjusted.
const mobile = matchMedia("(max-width: 760px)");
function fitPreview() {
  if (!mobile.matches) return;
  const bottom = previews.getBoundingClientRect().bottom;
  const available = bottom - $("header").offsetHeight - 12;
  previews.style.setProperty("--zoom", Math.min(1, Math.max(.22, available / previews.offsetHeight)));
}
window.addEventListener("scroll", fitPreview, { passive: true });
window.addEventListener("resize", fitPreview);
fitPreview();
