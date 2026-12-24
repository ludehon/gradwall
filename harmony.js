"use strict";

// sRGB ↔ OKLCH via the Oklab matrices. Keep fractional channels until export.
function toLch(rgb) {
  const [r, g, b] = rgb.map(value => {
    const x = value / 255;
    return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(.4122214708*r + .5363325363*g + .0514459929*b);
  const m = Math.cbrt(.2119034982*r + .6806995451*g + .1073969566*b);
  const s = Math.cbrt(.0883024619*r + .2817188376*g + .6299787005*b);
  const a = 1.9779984951*l - 2.428592205*m + .4505937099*s;
  const y = .0259040371*l + .7827717662*m - .808675766*s;
  return [.2104542553*l + .793617785*m - .0040720468*s, Math.hypot(a,y), Math.atan2(y,a)*180/Math.PI];
}

function fromLch(light, chroma, hue) {
  const angle = hue * Math.PI / 180;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  // Reduce chroma at fixed hue and lightness until the color fits sRGB.
  let low = 0, high = chroma;
  let best = [light**3, light**3, light**3];
  for (let i = 0; i < 14; i++) {
    const c = i ? (low + high) / 2 : chroma;
    const a = c*cos, b = c*sin;
    const l = (light + .3963377774*a + .2158037573*b)**3;
    const m = (light - .1055613458*a - .0638541728*b)**3;
    const s = (light - .0894841775*a - 1.291485548*b)**3;
    const channels = [
      4.0767416621*l - 3.3077115913*m + .2309699292*s,
      -1.2684380046*l + 2.6097574011*m - .3413193965*s,
      -.0041960863*l - .7034186147*m + 1.707614701*s,
    ];
    if (channels.every(x => x >= 0 && x <= 1)) {
      best = channels;
      if (!i) break;
      low = c;
    } else high = c;
  }
  return best.map(x => 255 * (x <= .0031308 ? 12.92*x : 1.055*x**(1/2.4) - .055));
}

function perceptualRamp(stops, t) {
  const pos = t * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(pos));
  const [l, c, h] = stops[i], [endL, endC, endH] = stops[i+1];
  // Gray has no meaningful hue. Otherwise take the shorter arc.
  const start = c < .0001 ? endH : h;
  const delta = endC < .0001 ? 0 : (endH - start + 540) % 360 - 180;
  return fromLch(mix(l,endL,pos-i), mix(c,endC,pos-i), start + delta*(pos-i));
}

const harmonies = ["Monochromatic", "Analogous", "Complementary", "Split complementary", "Pastel"];
const between = (min, max) => min + Math.random() * (max - min);
const hexColor = channels => "#" + channels.map(x => Math.round(x).toString(16).padStart(2,"0")).join("").toUpperCase();

function randomColor(hue, saturation, lightness) {
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.fillStyle = "hsl(" + hue + ", " + saturation + "%, " + lightness + "%)";
  return ctx.fillStyle.toUpperCase();
}

function classicPalette() {
  const hue = 360 * Math.random();
  const shift = (Math.random() < .5 ? 1 : -1) * (32 + 65 * Math.random());
  const colors = [
    randomColor(hue, 66, 16 + Math.random()*17),
    randomColor(hue + shift, 72, 48 + Math.random()*20),
    randomColor(hue + shift*1.65, 92, 70 + Math.random()*18),
  ];
  return { colors, angle: Math.round(134 + Math.random()*92) };
}

function smartPalette(mode) {
  if (mode === "Classic") return classicPalette();
  const hue = between(0,360);
  const direction = Math.random() < .5 ? -1 : 1;
  const arc = between(40,78);
  const offsets = {
    Monochromatic: [0,0,0],
    Analogous: [0,arc/2,arc],
    Complementary: [0,90,180],
    "Split complementary": [0,150,210],
    Pastel: [0,arc,arc*2],
  }[mode];
  const pastel = mode === "Pastel";
  const lights = pastel ? [.39,.80,.91] : [between(.27,.36),between(.63,.73),between(.78,.89)];
  const chroma = pastel ? [.064,.082,.065] : [between(.09,.15),between(.12,.19),between(.10,.16)];
  return {
    colors: offsets.map((offset,i) => hexColor(fromLch(lights[i], chroma[i], hue + direction*offset))),
    angle: Math.round(between(161,199)), saturation: 100,
    glow: Math.floor(between(50,66)), grain: Math.floor(between(17,22)),
  };
}

function randomPalette() {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return { colors: [0,3,6].map(i => hexColor([...bytes.slice(i,i+3)])) };
}
