import { Slider } from "../labs/Slider";
import { INKS, SLIDERS } from "./presets";

export default function Controls({ settings, onChange }) {
  function slider(spec) {
    return (
      <Slider
        key={spec[0]}
        spec={spec}
        settings={settings}
        onChange={onChange}
      />
    );
  }
  return (
    <>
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
    </>
  );
}
