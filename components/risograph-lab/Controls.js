import { Slider } from "../labs/Slider";
import { CHANNELS, SLIDERS, newLayer } from "./presets";

const FIELDS = [
  ["angle", "Angle (°)", 0, 179, 1],
  ["x", "X (px)", -30, 30, 0.25],
  ["y", "Y (px)", -30, 30, 0.25],
];

function Color({ label, value, onChange }) {
  return (
    <label className="os-lab-color">
      <input
        type="color"
        value={value}
        aria-label={label + " colour"}
        onChange={(e) => onChange(e.target.value)}
      />
      {label}
      <span>{value.toUpperCase()}</span>
    </label>
  );
}

function InkLayer({ index, layer, onChange, onRemove, plate, selectPlate }) {
  const name = "Ink " + (index + 1);
  const solo = plate === "ink:" + index;

  return (
    <div className="os-lab-ink" role="group" aria-label={name}>
      <div className="os-lab-row">
        <Color
          label={name}
          value={layer.color}
          onChange={(color) => onChange({ ...layer, color })}
        />
        <button
          className="os-chrome-info"
          aria-label={"Solo ink " + (index + 1)}
          aria-pressed={solo}
          onClick={() => selectPlate(solo ? "composite" : "ink:" + index)}
        >
          Solo
        </button>
        <button
          className="os-chrome-info"
          disabled={!onRemove}
          aria-label={"Remove ink " + (index + 1)}
          onClick={onRemove}
        >
          Remove
        </button>
      </div>
      <Slider
        prefix={"ink-" + index + "-"}
        spec={["density", "Coverage", 0, 125, 1, "%"]}
        settings={layer}
        onChange={onChange}
      />
      <select
        value={layer.channel}
        aria-label={name + " separation"}
        onChange={(e) => onChange({ ...layer, channel: e.target.value })}
      >
        {CHANNELS.map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      <div className="os-about-accordion">
        <details>
          <summary>Angle &amp; manual offset</summary>
          <div className="os-lab-row">
            {FIELDS.map(([key, label, min, max, step]) => (
              <label key={key}>
                {label}
                <input
                  type="number"
                  key={layer[key]}
                  defaultValue={layer[key]}
                  min={min}
                  max={max}
                  step={step}
                  aria-label={name + " " + label}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                  onBlur={(e) => {
                    const n = e.target.valueAsNumber;
                    const value = Number.isFinite(n)
                      ? Math.min(
                          max,
                          Math.max(min, Math.round(n / step) * step),
                        )
                      : layer[key];
                    e.target.value = value;
                    if (value !== layer[key])
                      onChange({ ...layer, [key]: value });
                  }}
                />
              </label>
            ))}
          </div>
        </details>
      </div>
    </div>
  );
}

export default function Controls({ settings, onChange, plate, selectPlate }) {
  const { layers, mode, texture, paper } = settings;
  function update(changes) {
    onChange({ ...settings, ...changes });
  }
  function slider(spec) {
    return (
      <Slider
        key={spec[0]}
        spec={spec}
        settings={settings}
        onChange={onChange}
        disabled={spec[0] === "pitch" && texture === "solid"}
      />
    );
  }
  function removeLayer(index) {
    selectPlate("composite");
    update({ layers: layers.filter((_, i) => i !== index) });
  }

  return (
    <>
      <section>
        <h2 className="os-drawer-title">Colour separation</h2>
        <select
          aria-label="Separation method"
          value={mode}
          onChange={(e) => update({ mode: e.target.value })}
        >
          <option value="tone">Tonal — light to shadow</option>
          <option value="color">Palette — source colour</option>
        </select>
        <p className="os-empty">
          {mode === "tone"
            ? "Lighter inks fill the highlights. Darker inks build the shadows."
            : "Inks mix to match the colours in your photo."}
        </p>
        {slider(SLIDERS[0])}
      </section>
      <section>
        <div className="os-lab-row">
          <h2 className="os-drawer-title">Ink layers</h2>
          <span>{layers.length} / 4</span>
        </div>
        {layers.map((layer, index) => (
          <InkLayer
            key={index}
            index={index}
            layer={layer}
            plate={plate}
            selectPlate={selectPlate}
            onChange={(next) =>
              update({
                layers: layers.map((item, i) => (i === index ? next : item)),
              })
            }
            onRemove={layers.length > 1 ? () => removeLayer(index) : undefined}
          />
        ))}
        <button
          className="os-chrome-info"
          disabled={layers.length === 4}
          onClick={() => update({ layers: [...layers, newLayer(layers)] })}
        >
          + Add ink
        </button>
      </section>
      <section>
        <h2 className="os-drawer-title">Print texture</h2>
        <label>
          Screen type
          <select
            value={texture}
            onChange={(e) => update({ texture: e.target.value })}
          >
            <option value="grain">Stochastic grain</option>
            <option value="dots">Halftone dots</option>
            <option value="solid">Continuous ink</option>
          </select>
        </label>
        {SLIDERS.slice(1, 5).map(slider)}
      </section>
      <section>
        <h2 className="os-drawer-title">Paper</h2>
        <Color
          label="Paper"
          value={paper}
          onChange={(paper) => update({ paper })}
        />
        {SLIDERS.slice(5).map(slider)}
      </section>
    </>
  );
}
