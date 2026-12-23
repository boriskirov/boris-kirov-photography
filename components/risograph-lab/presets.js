export const PRESETS = {
  tokyo: {
    label: "Tokyo",
    paper: "#f3ede1",
    mode: "tone",
    texture: "grain",
    pitch: 3.2,
    gain: 10,
    registration: 3,
    roughness: 35,
    contrast: 10,
    paperGrain: 9,
    strength: 100,
    layers: [
      {
        color: "#2454a0",
        density: 100,
        channel: "auto",
        angle: 15,
        x: 0,
        y: 0,
      },
      { color: "#ef3d81", density: 93, channel: "auto", angle: 75, x: 0, y: 0 },
    ],
  },
  alpine: {
    label: "Alpine",
    paper: "#ede8d7",
    mode: "color",
    texture: "grain",
    pitch: 3.7,
    gain: 8,
    registration: 2,
    roughness: 30,
    contrast: 5,
    paperGrain: 12,
    strength: 100,
    layers: [
      {
        color: "#294b38",
        density: 100,
        channel: "auto",
        angle: 15,
        x: 0,
        y: 0,
      },
      { color: "#bd6139", density: 98, channel: "auto", angle: 75, x: 0, y: 0 },
      { color: "#9aa65a", density: 90, channel: "auto", angle: 0, x: 0, y: 0 },
    ],
  },
  sport: {
    label: "Sport",
    paper: "#f4f1e4",
    mode: "color",
    texture: "dots",
    pitch: 9,
    gain: 5,
    registration: 4,
    roughness: 18,
    contrast: 12,
    paperGrain: 4,
    strength: 100,
    layers: [
      {
        color: "#164e99",
        density: 100,
        channel: "auto",
        angle: 15,
        x: 0,
        y: 0,
      },
      {
        color: "#ed4e29",
        density: 100,
        channel: "auto",
        angle: 75,
        x: 0,
        y: 0,
      },
      { color: "#dfb82b", density: 100, channel: "auto", angle: 0, x: 0, y: 0 },
    ],
  },
  earth: {
    label: "Earth",
    paper: "#e9dcc6",
    mode: "tone",
    texture: "grain",
    pitch: 4.2,
    gain: 14,
    registration: 2,
    roughness: 45,
    contrast: 4,
    paperGrain: 16,
    strength: 100,
    layers: [
      {
        color: "#4c302c",
        density: 100,
        channel: "auto",
        angle: 15,
        x: 0,
        y: 0,
      },
      { color: "#b66b4b", density: 93, channel: "auto", angle: 75, x: 0, y: 0 },
    ],
  },
  indigo: {
    label: "Indigo",
    paper: "#f0eee3",
    mode: "tone",
    texture: "grain",
    pitch: 2.4,
    gain: 5,
    registration: 0.5,
    roughness: 22,
    contrast: 5,
    paperGrain: 6,
    strength: 100,
    layers: [
      {
        color: "#253e6a",
        density: 100,
        channel: "auto",
        angle: 15,
        x: 0,
        y: 0,
      },
    ],
  },
  process: {
    label: "Four spot",
    paper: "#f4ebdc",
    mode: "color",
    texture: "dots",
    pitch: 7,
    gain: 6,
    registration: 2,
    roughness: 20,
    contrast: 0,
    paperGrain: 7,
    strength: 100,
    layers: [
      { color: "#0087ae", density: 98, channel: "auto", angle: 15, x: 0, y: 0 },
      {
        color: "#e84372",
        density: 100,
        channel: "auto",
        angle: 75,
        x: 0,
        y: 0,
      },
      { color: "#e7ba32", density: 100, channel: "auto", angle: 0, x: 0, y: 0 },
      { color: "#242320", density: 85, channel: "auto", angle: 45, x: 0, y: 0 },
    ],
  },
};
export const SLIDERS = [
  ["contrast", "Contrast", -35, 40, 1, "%", ""],
  ["gain", "Ink gain", -25, 35, 1, "%", ""],
  [
    "pitch",
    "Screen size",
    1,
    32,
    0.2,
    "px",
    "Size of the grain or dot grid at exported resolution.",
  ],
  [
    "roughness",
    "Uneven ink",
    0,
    100,
    1,
    "%",
    "Adds patchy ink deposition and occasional pinholes.",
  ],
  [
    "registration",
    "Layer offset",
    0,
    20,
    0.25,
    "px",
    "Shifts whole ink layers relative to one another.",
  ],
  ["paperGrain", "Paper grain", 0, 30, 1, "%", ""],
  ["strength", "Print amount", 0, 100, 1, "%", ""],
];
export const CHANNELS = [
  ["auto", "Automatic"],
  ["shadow", "Shadow detail"],
  ["mid", "Midtones"],
  ["light", "Light tones"],
  ["luma", "All tones"],
  ["red", "Red channel (inverse)"],
  ["green", "Green channel (inverse)"],
  ["blue", "Blue channel (inverse)"],
];
export const DEFAULT_COLORS = ["#2454a0", "#ef3d81", "#dfb82b", "#242320"];

export function newLayer(layers) {
  const index = layers.length;
  const color =
    DEFAULT_COLORS.find((c) => !layers.some((l) => l.color === c)) ||
    DEFAULT_COLORS[index];
  return {
    color,
    density: 100,
    channel: "auto",
    angle: [15, 75, 0, 45][index],
    x: 0,
    y: 0,
  };
}

const isColor = (value) => /^#[0-9a-f]{6}$/i.test(value);
const within = (value, min, max) =>
  Number.isFinite(value) && value >= min && value <= max;

export function validPreset(value) {
  return (
    isColor(value?.paper) &&
    ["tone", "color"].includes(value.mode) &&
    ["grain", "dots", "solid"].includes(value.texture) &&
    SLIDERS.every(([key, , min, max]) => within(value[key], min, max)) &&
    Array.isArray(value.layers) &&
    within(value.layers.length, 1, 4) &&
    value.layers.every(
      (layer) =>
        isColor(layer?.color) &&
        within(layer.density, 0, 125) &&
        CHANNELS.some(([channel]) => channel === layer.channel) &&
        within(layer.angle, 0, 179) &&
        within(layer.x, -30, 30) &&
        within(layer.y, -30, 30),
    )
  );
}
