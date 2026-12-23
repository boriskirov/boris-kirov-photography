// Riso-inspired spot-ink separation with deterministic stochastic or AM screens.
// This is an artistic simulation, not a calibrated duplicator or prepress driver.

let pixels = null,
  sw = 0,
  sh = 0;
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const rgb = (hex) => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];
const od = (v) => -Math.log(Math.max(0.035, v));
function hash(x, y, seed = 0) {
  let h =
    Math.imul(x | 0, 374761393) +
    Math.imul(y | 0, 668265263) +
    Math.imul(seed + 1, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
// Circle area inside a square screen cell, inverted for continuous dot coverage.
const radii = new Float32Array(1025);
function circleArea(r) {
  if (r <= 0.5) return Math.PI * r * r;
  const x = Math.sqrt(r * r - 0.25);
  const seg = r * r * Math.acos(0.5 / r) - 0.5 * x;
  return Math.PI * r * r - 4 * seg;
}
for (let i = 0; i <= 1024; i++) {
  let l = 0,
    h = Math.SQRT1_2;
  for (let j = 0; j < 20; j++) {
    const m = (l + h) * 0.5;
    if (circleArea(m) < i / 1024) l = m;
    else h = m;
  }
  radii[i] = (l + h) * 0.5;
}
function originalIndex(x, y, ow, oh) {
  const sx = clamp(Math.floor((x / ow) * sw), 0, sw - 1),
    sy = clamp(Math.floor((y / oh) * sh), 0, sh - 1);
  return (sy * sw + sx) * 4;
}
// Build a palette separation lookup table. Colour mode uses bounded coordinate descent
// on optical densities plus a luminance term. Tone mode builds lighter ink first.
function makeLUT(s, inks) {
  const N = 32,
    L = inks.length,
    table = new Uint8Array(N * N * N * L),
    auto = [];
  for (let i = 0; i < L; i++) if (s.layers[i].channel === "auto") auto.push(i);
  const rank = auto.slice().sort((i, j) => lum(...inks[i]) - lum(...inks[j]));
  const vec = inks.map((c) => [
    od(c[0]),
    od(c[1]),
    od(c[2]),
    od(lum(...c)) * 1.35,
  ]);
  const norm = vec.map((v) => v.reduce((sum, n) => sum + n * n, 0) + 0.07);
  const weights = new Float64Array(L),
    contr = 1 + (s.contrast / 100) * 1.6;
  const levels = new Float64Array(N);
  for (let n = 0; n < N; n++)
    levels[n] = clamp((n / (N - 1) - 0.5) * contr + 0.5);
  const eps = 1e-8;
  for (let ir = 0; ir < N; ir++)
    for (let ig = 0; ig < N; ig++)
      for (let ib = 0; ib < N; ib++) {
        const r = levels[ir],
          g = levels[ig],
          b = levels[ib],
          y = lum(r, g, b),
          d = 1 - y;
        weights.fill(0);
        if (s.mode === "color" && auto.length) {
          let dr = od(r),
            dg = od(g),
            db = od(b),
            dy = od(y) * 1.35;
          for (let pass = 0; pass < 6; pass++) {
            for (const j of auto) {
              const v = vec[j],
                old = weights[j],
                next = clamp(
                  old +
                    (dr * v[0] +
                      dg * v[1] +
                      db * v[2] +
                      dy * v[3] -
                      0.08 * old) /
                      Math.max(eps, norm[j]),
                );
              const delta = next - old;
              weights[j] = next;
              dr -= v[0] * delta;
              dg -= v[1] * delta;
              db -= v[2] * delta;
              dy -= v[3] * delta;
            }
          }
          // Keep gray detail even when using a low-density fluorescent palette.
          const chroma = Math.max(r, g, b) - Math.min(r, g, b);
          if (chroma < 0.12 && rank.length) {
            const dark = rank[0];
            weights[dark] = Math.max(
              weights[dark],
              d * (1 - chroma / 0.12) * 0.74,
            );
          }
        } else if (rank.length) {
          for (let j = 0; j < rank.length; j++) {
            const layer = rank[j];
            if (rank.length === 1) {
              weights[layer] = Math.pow(d, 0.9);
              continue;
            }
            const phase = (rank.length - 1 - j) / (rank.length - 1);
            const t = phase * 0.34;
            weights[layer] =
              Math.pow(clamp((d - t) / (1 - t)), 0.9 + phase * 0.4) *
              (1 - 0.06 * (1 - phase));
          }
        }
        for (let j = 0; j < L; j++) {
          const channel = s.layers[j].channel;
          let c = weights[j];
          if (channel === "shadow") c = smooth(0.3, 1, d);
          else if (channel === "mid") c = clamp(1 - Math.abs(d - 0.55) / 0.49);
          else if (channel === "light")
            c = smooth(0.015, 0.23, d) * (1 - smooth(0.4, 0.82, d));
          else if (channel === "luma") c = d;
          else if (channel === "red") c = 1 - r;
          else if (channel === "green") c = 1 - g;
          else if (channel === "blue") c = 1 - b;
          const coverage = clamp((c * s.layers[j].density) / 100);
          const gained = clamp(
            coverage + (s.gain / 100) * 4 * coverage * (1 - coverage),
          );
          table[((ir * N + ig) * N + ib) * L + j] = Math.round(gained * 255);
        }
      }
  return { table, N, L };
}
function run(m) {
  const { settings: s, ow, oh, region, rw, rh, plate } = m;
  const inks = s.layers.map((l) => rgb(l.color)),
    L = inks.length,
    { table, N } = makeLUT(s, inks),
    data = new Uint8ClampedArray(rw * rh * 4);
  const paper = rgb(s.paper).map((v) => v * 255),
    rough = s.roughness / 100,
    paperGrain = s.paperGrain / 100,
    pitch = Math.max(1, s.pitch),
    mix = s.strength / 100;
  const px = region.w / rw,
    py = region.h / rh,
    footprint = Math.max(px, py),
    average = clamp((footprint / pitch - 0.26) * 1.65),
    edge = Math.max(0.56, footprint * 0.72),
    maskMode = plate.startsWith("mask:"),
    selected = plate === "composite" ? -1 : Number(plate.split(":")[1]);
  const shifts = [
    [0, 0],
    [0.8, -0.52],
    [-0.65, 0.78],
    [0.37, 0.91],
  ];
  const screens = s.layers.map((l, i) => {
    const a = (l.angle * Math.PI) / 180;
    return {
      co: Math.cos(a),
      si: Math.sin(a),
      dx: l.x + shifts[i][0] * s.registration,
      dy: l.y + shifts[i][1] * s.registration,
    };
  });
  const quant = new Uint8Array(256);
  for (let i = 0; i < 256; i++) quant[i] = Math.round((i / 255) * (N - 1));
  function cov(x, y, j) {
    if (x < 0 || y < 0 || x >= ow || y >= oh) return 0;
    const i = originalIndex(x, y, ow, oh);
    return (
      table[
        ((quant[pixels[i]] * N + quant[pixels[i + 1]]) * N +
          quant[pixels[i + 2]]) *
          L +
          j
      ] / 255
    );
  }
  function screenAt(x, y, j) {
    const t = screens[j],
      ax = x - t.dx,
      ay = y - t.dy;
    const u = (ax * t.co + ay * t.si) / pitch,
      v = (-ax * t.si + ay * t.co) / pitch;
    let c, mask;
    if (s.texture === "dots") {
      const uc = Math.floor(u) + 0.5,
        vc = Math.floor(v) + 0.5;
      const cx = (uc * t.co - vc * t.si) * pitch,
        cy = (uc * t.si + vc * t.co) * pitch;
      c = cov(cx, cy, j);
      if (c <= 0) mask = 0;
      else if (c >= 1) mask = 1;
      else {
        const radius = radii[Math.round(c * 1024)] * pitch;
        const dist = Math.sqrt((u - uc) ** 2 + (v - vc) ** 2) * pitch;
        mask = clamp(0.5 + (radius - dist) / edge);
        mask = mask * (1 - average) + c * average;
      }
    } else if (s.texture === "grain") {
      c = cov(ax, ay, j);
      if (c <= 0) mask = 0;
      else if (c >= 1) mask = 1;
      else {
        const cellX = Math.floor(u),
          cellY = Math.floor(v);
        const cutoff = hash(cellX, cellY, j * 13 + 1);
        const micro = hash(Math.floor(ax), Math.floor(ay), j * 13 + 2) - 0.5;
        const margin = 0.1 + Math.min(0.2, (footprint / pitch) * 0.1);
        mask = smooth(cutoff - margin, cutoff + margin, clamp(c + micro * 0.2));
        mask = mask * (1 - average) + c * average;
      }
    } else {
      c = cov(ax, ay, j);
      mask = c;
    }
    // Local pressure variations, micropores and fiber pickup affect ink, not the paper alone.
    if (rough > 0 && mask > 0) {
      const patch = hash(Math.floor(ax / 37), Math.floor(ay / 37), j * 13 + 5);
      const pores = hash(Math.floor(ax), Math.floor(ay), j * 13 + 6);
      mask = clamp(
        mask * (1 - rough * (0.035 + patch * 0.24)) -
          (pores < rough * 0.052 ? rough * 0.58 : 0),
      );
    }
    return mask;
  }
  const xs = new Float64Array(rw);
  for (let x = 0; x < rw; x++) xs[x] = region.x + (x + 0.5) * px;
  for (let y = 0; y < rh; y++) {
    const yp = region.y + (y + 0.5) * py;
    for (let x = 0; x < rw; x++) {
      const xp = xs[x],
        orig = originalIndex(xp, yp, ow, oh);
      let r = paper[0],
        g = paper[1],
        b = paper[2];
      if (maskMode) {
        const mask =
          selected >= 0 && selected < L ? screenAt(xp, yp, selected) : 0;
        r = g = b = 255 * (1 - mask);
      } else {
        for (let j = 0; j < L; j++) {
          if (selected >= 0 && selected !== j) continue;
          const mask = screenAt(xp, yp, j),
            ink = inks[j];
          r *= 1 - mask * (1 - ink[0]);
          g *= 1 - mask * (1 - ink[1]);
          b *= 1 - mask * (1 - ink[2]);
        }
        const noise =
          (hash(Math.floor(xp), Math.floor(yp), 911) - 0.5) * paperGrain * 72 +
          (hash(Math.floor(xp / 3), Math.floor(yp / 6), 912) - 0.5) *
            paperGrain *
            26;
        r += noise;
        g += noise;
        b += noise;
        if (selected < 0) {
          r = pixels[orig] * (1 - mix) + r * mix;
          g = pixels[orig + 1] * (1 - mix) + g * mix;
          b = pixels[orig + 2] * (1 - mix) + b * mix;
        }
      }
      const i = (y * rw + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
    if (m.kind === "export" && y % 96 === 0)
      self.postMessage({ type: "progress", value: y / rh });
  }
  self.postMessage(
    {
      type: "result",
      kind: m.kind,
      rw,
      rh,
      region,
      ow,
      oh,
      plate,
      buffer: data.buffer,
    },
    [data.buffer],
  );
}
self.onmessage = (e) => {
  const m = e.data;
  try {
    if (m.type === "source") {
      pixels = new Uint8ClampedArray(m.buffer);
      sw = m.sw;
      sh = m.sh;
    } else if (m.type === "render") {
      if (!pixels) throw Error("No source loaded.");
      run(m);
    }
  } catch (err) {
    self.postMessage({ type: "error", kind: m.kind, message: err.message });
  }
};
