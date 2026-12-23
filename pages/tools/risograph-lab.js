import PrintLab from "../../components/labs/PrintLab";
import Controls from "../../components/risograph-lab/Controls";
import { PRESETS, validPreset } from "../../components/risograph-lab/presets";

const risograph = {
  title: "Risograph Lab",
  description:
    "Layer spot inks, adjust paper and grain, and export Risograph-style prints and stencils.",
  presets: PRESETS,
  initial: PRESETS.tokyo,
  storageKey: "bkp-risograph-lab-v1",
  resetPlateOnPreset: true,
  validPreset,
  plates: ({ layers }) =>
    layers.flatMap((_, i) => [
      ["ink:" + i, "Ink " + (i + 1)],
      ["mask:" + i, "Stencil " + (i + 1)],
    ]),
  exportSuffix(plate) {
    if (plate === "composite") return "riso";
    const [type, index] = plate.split(":");
    return (
      "riso-" + (type === "mask" ? "stencil-" : "ink-") + (Number(index) + 1)
    );
  },
  exportNote:
    "Choose All inks, an ink layer or a black-and-white stencil in the preview to set the export.",
  createWorker: () =>
    new Worker(
      new URL(
        "../../components/risograph-lab/renderer.worker.js",
        import.meta.url,
      ),
    ),
};

export default function RisographLab() {
  return <PrintLab lab={risograph} Controls={Controls} />;
}
