import { useEffect, useState } from "react";

function Presets({ lab, settings, onChange, resetPlate }) {
  const { storageKey, validPreset } = lab;
  function apply(value) {
    if (lab.resetPlateOnPreset) resetPlate();
    onChange(value);
  }
  const [saved, setSaved] = useState({});
  const [warning, setWarning] = useState("");
  useEffect(() => {
    try {
      const values = JSON.parse(localStorage.getItem(storageKey) || "{}");
      setSaved(
        Object.fromEntries(
          Object.entries(values).filter(([, value]) => validPreset(value)),
        ),
      );
    } catch {
      setWarning("Could not read saved settings in this browser.");
    }
  }, [storageKey, validPreset]);
  const selected =
    Object.keys(saved).find((key) => saved[key] === settings) || "";

  function persist(next) {
    setSaved(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setWarning("");
    } catch {
      setWarning(
        "Browser storage unavailable. Settings will last until you leave this page.",
      );
    }
  }
  function save() {
    const name = window
      .prompt("Name this print preset", selected || "My print")
      ?.trim()
      .slice(0, 60);
    if (
      !name ||
      (Object.hasOwn(saved, name) &&
        !window.confirm("Replace this saved preset?"))
    )
      return;
    const copy = { ...settings };
    persist({ ...saved, [name]: copy });
    onChange(copy);
  }
  function remove() {
    if (!selected || !window.confirm("Delete this saved preset?")) return;
    const next = { ...saved };
    delete next[selected];
    persist(next);
  }
  return (
    <>
      <div className="os-lab-row">
        <h2 className="os-drawer-title">Print presets</h2>
        <button className="os-chrome-info" onClick={() => apply(lab.initial)}>
          Reset
        </button>
      </div>
      <div className="os-lab-presets">
        {Object.values(lab.presets).map((preset) => (
          <button
            key={preset.label}
            className="os-tree-row"
            aria-pressed={preset === settings}
            onClick={() => apply(preset)}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <div className="os-lab-row">
        <select
          aria-label="Saved presets"
          value={selected}
          onChange={(e) => apply(saved[e.target.value])}
        >
          <option value="" disabled>
            Saved settings
          </option>
          {Object.keys(saved)
            .sort()
            .map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
        </select>
        <button className="os-chrome-info" onClick={save}>
          Save
        </button>
        <button
          className="os-chrome-info"
          onClick={remove}
          disabled={!selected}
          aria-label="Delete saved preset"
        >
          Delete
        </button>
      </div>
      {warning && (
        <p className="os-empty" role="alert">
          {warning}
        </p>
      )}
    </>
  );
}

export default function PrintSettings({
  lab,
  children,
  resetPlate,
  settings,
  onChange,
  size,
  setSize,
  format,
  setFormat,
  ow,
  oh,
}) {
  return (
    <aside className="os-drawer os-lab-settings" aria-label="Print settings">
      <div className="os-drawer-body">
        <section>
          <Presets
            lab={lab}
            settings={settings}
            onChange={onChange}
            resetPlate={resetPlate}
          />
        </section>
        {children}
        <section>
          <h2 className="os-drawer-title">Export</h2>
          <div className="os-lab-row">
            <label>
              Size
              <select value={size} onChange={(e) => setSize(e.target.value)}>
                <option value="original">Original</option>
                {[50, 25, 15].map((n) => (
                  <option key={n} value={n}>
                    {n}%
                  </option>
                ))}
              </select>
            </label>
            <label>
              File format
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPEG</option>
              </select>
            </label>
          </div>
          {ow && (
            <p className="os-empty">
              {ow} × {oh} px · {((ow * oh) / 1e6).toFixed(1)} MP
            </p>
          )}
          <p className="os-empty">
            Size scales both width and height.{" "}
            {lab.exportNote || "Exports are flattened RGB simulations."}
          </p>
        </section>
        <section>
          <p className="os-empty">
            Photos stay on your device. Presets are saved in this browser.
          </p>
        </section>
      </div>
    </aside>
  );
}
