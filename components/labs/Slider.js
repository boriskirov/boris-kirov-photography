export function Slider({
  spec,
  settings,
  onChange,
  disabled = false,
  prefix = "",
}) {
  const [key, label, min, max, step, unit, hint] = spec;
  const id = prefix + key;
  const value = settings[key] + (unit === "%" ? "%" : " " + unit);
  return (
    <div className="os-lab-control">
      <div className="os-lab-row">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>{value}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        disabled={disabled}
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
