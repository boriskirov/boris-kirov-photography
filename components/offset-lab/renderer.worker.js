// The worker renders image-dependent AM halftone screens in output-pixel coordinates.
// Separation is an artistic RGB approximation, not an ICC/press profile conversion.

let pixels = null,
  sw = 0,
  sh = 0;
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
// Invert the area of a circle clipped by its square cell. This keeps dot coverage
// continuous through shadows where round dots begin to join their neighbours.
const radii = new Float32Array(1025);
function circleArea(r) {
  if (r <= 0.5) return Math.PI * r * r;
  const x = Math.sqrt(r * r - 0.25);
  const segment = r * r * Math.acos(0.5 / r) - 0.5 * x;
  return Math.PI * r * r - 4 * segment;
}
for (let i = 0; i <= 1024; i++) {
  const a = i / 1024;
  let l = 0,
    h = Math.SQRT1_2;
  for (let j = 0; j < 20; j++) {
    const m = (l + h) * 0.5;
    if (circleArea(m) < a) l = m;
    else h = m;
  }
  radii[i] = (l + h) * 0.5;
}
const pigments = [
  [0.045, 0.76, 0.93],
  [0.94, 0.065, 0.64],
  [1, 0.93, 0.035],
  [0.055, 0.052, 0.045],
];
function origAt(x, y, ow, oh) {
  const sx = clamp(Math.round((x / ow) * (sw - 1)), 0, sw - 1),
    sy = clamp(Math.round((y / oh) * (sh - 1)), 0, sh - 1),
    idx = (sy * sw + sx) * 4;
  return idx;
}
function coverage(idx, ch, black, gain, density) {
  const r = pixels[idx] / 255,
    g = pixels[idx + 1] / 255,
    b = pixels[idx + 2] / 255,
    base = 1 - Math.max(r, g, b),
    k = base * black;
  let c;
  if (ch === 3) c = k;
  else
    c = (1 - (ch === 0 ? r : ch === 1 ? g : b) - k) / Math.max(0.0001, 1 - k);
  c = clamp(c * density);
  return clamp(c + gain * 4 * c * (1 - c));
}
function hash(x, y) {
  let v = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  v = Math.imul(v ^ (v >>> 13), 1274126177);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967295 - 0.5;
}
function run(m) {
  const { settings: s, ow, oh, region, rw, rh, plate } = m;
  const data = new Uint8ClampedArray(rw * rh * 4),
    pitch = s.pitch,
    black = s.black / 100,
    gain = s.gain / 100,
    density = s.density / 100,
    strength = s.strength / 100,
    grain = s.grain / 100;
  const offsets = [
    [0, 0],
    [0.85, -0.56],
    [-0.65, 0.91],
    [0.24, 0.19],
  ];
  const screens = s.angles.map((a, i) => {
    const rad = (a * Math.PI) / 180;
    return {
      co: Math.cos(rad),
      si: Math.sin(rad),
      dx: offsets[i][0] * s.registration,
      dy: offsets[i][1] * s.registration,
    };
  });
  const pixelX = region.w / rw,
    pixelY = region.h / rh,
    footprint = Math.max(pixelX, pixelY),
    edge = Math.max(0.45, footprint * 0.65 + s.softness),
    avg = clamp((footprint / pitch - 0.22) * 2.1);
  const paper = [252, 251 - s.warmth * 0.27, 248 - s.warmth * 0.77];
  const xs = new Float64Array(rw);
  for (let x = 0; x < rw; x++) xs[x] = region.x + (x + 0.5) * pixelX;
  for (let y = 0; y < rh; y++) {
    const yp = region.y + (y + 0.5) * pixelY;
    for (let x = 0; x < rw; x++) {
      const xp = xs[x],
        orig = origAt(xp, yp, ow, oh);
      let r = paper[0],
        g = paper[1],
        b = paper[2];
      for (let ch = 0; ch < 4; ch++) {
        if (plate !== "composite" && Number(plate) !== ch) continue;
        const t = screens[ch],
          ax = xp - t.dx,
          ay = yp - t.dy,
          u = (ax * t.co + ay * t.si) / pitch,
          v = (-ax * t.si + ay * t.co) / pitch,
          uc = Math.floor(u) + 0.5,
          vc = Math.floor(v) + 0.5;
        const cx = (uc * t.co - vc * t.si) * pitch + t.dx,
          cy = (uc * t.si + vc * t.co) * pitch + t.dy;
        const cov = coverage(origAt(cx, cy, ow, oh), ch, black, gain, density);
        let mask;
        if (cov <= 0) mask = 0;
        else if (cov >= 1) mask = 1;
        else {
          const radius = radii[Math.round(cov * 1024)] * pitch,
            dist = Math.hypot(u - uc, v - vc) * pitch;
          mask = clamp(0.5 + (radius - dist) / edge);
          mask = mask * (1 - avg) + cov * avg;
        }
        const pigment = pigments[ch];
        r *= 1 - mask * (1 - pigment[0]);
        g *= 1 - mask * (1 - pigment[1]);
        b *= 1 - mask * (1 - pigment[2]);
      }
      const noise = hash(Math.floor(xp), Math.floor(yp)) * grain * 66;
      const mix = plate === "composite" ? strength : 1;
      const i = (y * rw + x) * 4;
      data[i] = pixels[orig] * (1 - mix) + (r + noise) * mix;
      data[i + 1] = pixels[orig + 1] * (1 - mix) + (g + noise) * mix;
      data[i + 2] = pixels[orig + 2] * (1 - mix) + (b + noise) * mix;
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
    self.postMessage({
      type: "error",
      kind: m.kind,
      message: err.message,
    });
  }
};
