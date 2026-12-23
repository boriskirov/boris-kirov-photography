import PrintLab from "../../components/labs/PrintLab";
import Controls from "../../components/offset-lab/Controls";
import {
  INKS,
  PRESETS,
  validPreset,
} from "../../components/offset-lab/presets";

const offset = {
  title: "Offset Lab",
  description: "Simulate four-color offset printing in your browser.",
  presets: PRESETS,
  initial: PRESETS.magazine,
  // Keep the storage key from the original Print Lab.
  storageKey: "bkp-print-lab-v1",
  validPreset,
  plates: () => INKS.map((ink, i) => [String(i), ink + " plate"]),
  exportSuffix: (plate) =>
    plate === "composite" ? "print" : "print-" + INKS[plate].toLowerCase(),
  createWorker: () =>
    new Worker(
      new URL(
        "../../components/offset-lab/renderer.worker.js",
        import.meta.url,
      ),
    ),
};

export default function OffsetLab() {
  return <PrintLab lab={offset} Controls={Controls} />;
}
