import { useEffect, useState } from "react";
import { INKS } from "./image";
import { PRESETS, SLIDERS } from "./presets";

// Keep existing browser presets available after the rename.
const STORAGE_KEY = "bkp-print-lab-v1";

function readPresets() {
  const values = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  return Object.fromEntries(
    Object.entries(values).filter(
      ([, value]) =>
        Array.isArray(value?.angles) &&
        value.angles.length === 4 &&
        value.angles.every(Number.isFinite) &&
        SLIDERS.every(
          ([key, , min, max]) =>
            Number.isFinite(value[key]) &&
            value[key] >= min &&
            value[key] <= max,
        ),
    ),
  );
}

function Presets({ settings, onChange }) {
  const [saved, setSaved] = useState({});
  const [warning, setWarning] = useState("");
  useEffect(() => {
    try {
      setSaved(readPresets());
    } catch {
      setWarning("Could not read saved settings in this browser.");
    }
  }, []);
  const selected =
    Object.keys(saved).find((key) => saved[key] === settings) || "";

  function persist(next) {
    setSaved(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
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
        <button
          className="os-chrome-info"
          onClick={() => onChange(PRESETS.magazine)}
        >
          Reset
        </button>
      </div>
      <div className="os-lab-presets">
        {Object.values(PRESETS).map((preset) => (
          <button
            key={preset.label}
            className="os-tree-row"
            aria-pressed={preset === settings}
            onClick={() => onChange(preset)}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <div className="os-lab-row">
        <select
          aria-label="Saved presets"
          value={selected}
          onChange={(e) => onChange(saved[e.target.value])}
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
  settings,
  onChange,
  size,
  setSize,
  format,
  setFormat,
  ow,
  oh,
}) {
  function slider([key, label, min, max, step, unit, hint]) {
    const value = settings[key] + (unit === "%" ? "%" : " px");
    return (
      <div className="os-lab-control" key={key}>
        <div className="os-lab-row">
          <label htmlFor={key}>{label}</label>
          <output htmlFor={key}>{value}</output>
        </div>
        <input
          id={key}
          type="range"
          min={min}
          max={max}
          step={step}
          value={settings[key]}
          aria-valuetext={value}
          title={hint || undefined}
          onChange={(e) =>
            onChange({ ...settings, [key]: Number(e.target.value) })
          }
        />
      </div>
    );
  }
  return (
    <aside className="os-drawer os-lab-settings" aria-label="Print settings">
      <div className="os-drawer-body">
        <section>
          <Presets settings={settings} onChange={onChange} />
        </section>
        <section>
          <h2 className="os-drawer-title">Screen</h2>
          {SLIDERS.slice(0, 5).map(slider)}
          <div className="os-about-accordion">
            <details>
              <summary>Ink separation &amp; angles</summary>
              {slider(SLIDERS[5])}
              <div className="os-lab-row">
                {INKS.map((ink, i) => (
                  <label key={ink}>
                    {ink[0]} (°)
                    <input
                      type="number"
                      aria-label={ink + " angle in degrees"}
                      min="0"
                      max="179"
                      key={settings.angles[i]}
                      defaultValue={settings.angles[i]}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.currentTarget.blur();
                      }}
                      onBlur={(e) => {
                        const n = e.target.valueAsNumber;
                        const angle = Number.isFinite(n)
                          ? ((Math.round(n) % 180) + 180) % 180
                          : settings.angles[i];
                        e.target.value = angle;
                        if (angle !== settings.angles[i])
                          onChange({
                            ...settings,
                            angles: settings.angles.map((a, j) =>
                              i === j ? angle : a,
                            ),
                          });
                      }}
                    />
                  </label>
                ))}
              </div>
            </details>
          </div>
        </section>
        <section>
          <h2 className="os-drawer-title">Paper &amp; ink</h2>
          {SLIDERS.slice(6).map(slider)}
        </section>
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
            Size scales both width and height. Exports are flattened RGB
            simulations.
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
