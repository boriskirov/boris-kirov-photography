export const PRESETS = {
  magazine: {
    label: "Magazine",
    pitch: 8,
    gain: 10,
    registration: 0.35,
    softness: 0.32,
    strength: 100,
    black: 68,
    warmth: 12,
    grain: 6,
    density: 100,
    angles: [15, 75, 0, 45],
  },
  photobook: {
    label: "Photobook",
    pitch: 5,
    gain: 3,
    registration: 0,
    softness: 0.18,
    strength: 92,
    black: 72,
    warmth: 5,
    grain: 2,
    density: 98,
    angles: [15, 75, 0, 45],
  },
  newsprint: {
    label: "Newsprint",
    pitch: 15,
    gain: 22,
    registration: 1.1,
    softness: 0.8,
    strength: 100,
    black: 78,
    warmth: 32,
    grain: 17,
    density: 88,
    angles: [15, 75, 0, 45],
  },
  commercial: {
    label: "Commercial",
    pitch: 11,
    gain: 13,
    registration: 0.6,
    softness: 0.35,
    strength: 100,
    black: 45,
    warmth: 8,
    grain: 5,
    density: 110,
    angles: [15, 75, 0, 45],
  },
};
export const SLIDERS = [
  [
    "pitch",
    "Screen pitch",
    3,
    28,
    0.5,
    "px",
    "Distance between dots at exported size.",
  ],
  ["gain", "Dot gain", -25, 35, 1, "%", ""],
  ["registration", "Misregistration", 0, 4, 0.05, "px", ""],
  ["softness", "Ink edge softness", 0, 2, 0.05, "px", ""],
  ["strength", "Print amount", 0, 100, 1, "%", ""],
  [
    "black",
    "Black generation",
    0,
    100,
    1,
    "%",
    "More black ink replaces neutral CMY.",
  ],
  ["density", "Ink density", 50, 125, 1, "%", ""],
  ["warmth", "Paper warmth", 0, 60, 1, "%", ""],
  ["grain", "Paper grain", 0, 30, 1, "%", ""],
];

export const INKS = ["Cyan", "Magenta", "Yellow", "Black"];

export function validPreset(value) {
  return (
    Array.isArray(value?.angles) &&
    value.angles.length === 4 &&
    value.angles.every(Number.isFinite) &&
    SLIDERS.every(
      ([key, , min, max]) =>
        Number.isFinite(value[key]) && value[key] >= min && value[key] <= max,
    )
  );
}
