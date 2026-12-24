"use strict";

const presets = [
  { name: "Dusk", profile: "dusk", colors: ["#303D8A", "#C6A0DF", "#FF995B"], angle: 180, glow: 65, grain: 24 },
  { name: "Tide", profile: "tide", colors: ["#092E71", "#96C5F9", "#ACD5C4"], angle: 180, glow: 50, grain: 18 },
  { name: "Grove", colors: ["#062F31", "#40AD8D", "#F5E9A3"], angle: 164, glow: 58, grain: 28 },
  { name: "Ember", colors: ["#670E37", "#FC5257", "#FFBC56"], angle: 197, glow: 48, grain: 23 },
  { name: "Iris", colors: ["#27144F", "#8055F3", "#F5ABEB"], angle: 158, glow: 62, grain: 21 },
  { name: "Lagoon", colors: ["#073E74", "#27B5D9", "#D7F3E2"], angle: 180, glow: 42, grain: 19 },
].map(preset => ({ ...preset, saturation: 100 }));

function rgb(hex) {
  return hex.match(/[0-9a-f]{2}/gi).map(pair => parseInt(pair, 16));
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function ramp(colors, t) {
  const pos = t * (colors.length - 1);
  const k = Math.min(colors.length - 2, Math.floor(pos));
  return colors[k].map((c, i) => mix(c, colors[k+1][i], pos-k));
}

// Start with a vertical color ramp. Shape it with a soft highlight and darker
// edges. Dusk and Tide use measured differences from their own flat ramps.
// Blend into the general lighting model as the palette moves away from them.
function controlGrid(state) {
  const { glow, reversed, colors, count, profile } = state;
  const palette = (count === 2 ? [colors[0], colors[2]] : colors).map(rgb);
  const preset = profile && presets.find(p => p.profile === profile);
  const reference = preset && preset.colors.map(rgb);
  // Keep the measured RGB ramp for the original palettes, including reversal.
  const originalColors = preset && count === 3 &&
    colors.every((color,i) => color === preset.colors[reversed ? 2-i : i]);
  const stops = originalColors || state.classic ? null : palette.map(toLch);
  const grid = new Float32Array(9 * 17 * 3);
  for (let y = 0; y <= 16; y++) {
    const t = y / 16;
    const base = stops ? perceptualRamp(stops, t) : ramp(palette, t);
    const v = reversed ? 1-t : t;
    const original = preset && ramp(reference, v);
    const row = preset && profiles[profile][v*16].split(" ").map(rgb);
    const difference = preset ? Math.hypot(...base.map((c,i) => c-original[i])) : Infinity;
    const strength = count === 3 ? Math.exp(-((difference/105)**2)) : 0;
    for (let x = 0; x <= 8; x++) {
      const u = x / 8;
      const light = Math.exp(-8*(u-.42)**2 - 13*(v-.73)**2);
      const shade = .24 * (u*2-1)**2;
      for (let i = 0; i < 3; i++) {
        const c = base[i];
        const halo = (.85 * light * (255-c) - shade*c) / 100;
        const measured = preset ? (row[x][i]-original[i]) / preset.glow : 0;
        grid[(y*9+x)*3+i] = c + glow * mix(halo, measured, strength);
      }
    }
  }
  return grid;
}

// Catmull-Rom interpolation across one dimension of the RGB grid.
function cubic(data, offset, stride, max, pos) {
  const k = Math.min(Math.floor(pos), max-1);
  const t = pos-k;
  const i = offset + k*stride;
  const a = data[k ? i-stride : i];
  const b = data[i];
  const c = data[i+stride];
  const d = data[k+1 < max ? i+2*stride : i+stride];
  return b + .5*t*((c-a) + t*((2*a-5*b+4*c-d) + t*(3*(b-c)+d-a)));
}

// Interpolate a small floating-point surface once per edit. Keep fractional
// values through the final pixel pass so even subtle gradients stay smooth.
function surface(state) {
  const grid = controlGrid(state);
  const rows = new Float32Array(65*17*3);
  for (let y = 0; y < 17; y++) {
    for (let x = 0; x < 65; x++) {
      for (let c = 0; c < 3; c++) {
        rows[(y*65+x)*3+c] = cubic(grid, y*27+c, 3, 8, x/8);
      }
    }
  }
  const field = new Float32Array(65*129*3);
  for (let y = 0; y < 129; y++) {
    for (let i = 0; i < 65*3; i++) {
      field[y*195+i] = cubic(rows, i, 195, 16, y/8);
    }
  }
  // Adjust the interpolated colors before grain, keeping 100% untouched.
  const saturation = state.saturation / 100;
  if (saturation !== 1) {
    for (let i = 0; i < field.length; i += 3) {
      const gray = .2126 * field[i] + .7152 * field[i+1] + .0722 * field[i+2];
      for (let c = i; c < i+3; c++) field[c] = mix(gray, field[c], saturation);
    }
  }
  return field;
}

function render(canvas, state, width, height) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  const image = ctx.createImageData(width, height);
  const pixels = image.data;
  const field = surface(state);
  const radians = (180-state.angle)*Math.PI/180;
  const cos = Math.cos(radians), sin = Math.sin(radians);
  const scaleX = 64 / (Math.abs(cos)*width + Math.abs(sin)*height);
  const scaleY = 128 / (Math.abs(sin)*width + Math.abs(cos)*height);
  let seed = 17523;
  let p = 0;
  for (let y = 0; y < height; y++) {
    const dy = y + .5 - height/2;
    for (let x = 0; x < width; x++) {
      const dx = x + .5 - width/2;
      const u = 32 + (dx*cos - dy*sin)*scaleX;
      const v = 64 + (dx*sin + dy*cos)*scaleY;
      const col = Math.floor(u), row = Math.floor(v);
      const fx = u-col, fy = v-row;
      let j = (row*65+col)*3;
      // Seeded grain gives each export the same texture.
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      const noise = (seed / 2147483648) * state.grain * .34;
      for (let c = 0; c < 3; c++, j++) {
        const top = mix(field[j], field[j+3], fx);
        const bottom = mix(field[j+195], field[j+198], fx);
        const value = mix(top, bottom, fy);
        pixels[p++] = value + noise * (1 - .00005 * (value - 128)**2);
      }
      pixels[p++] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}
