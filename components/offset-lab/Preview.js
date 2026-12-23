import { useRef, useState } from "react";
import { INKS } from "./image";

const clamp = (value) => Math.min(1, Math.max(0, value));

function Switch({ label, choices, value, onChange }) {
  return (
    <div className="os-theme os-view-switch" role="group" aria-label={label}>
      {choices.map((choice) => (
        <button
          key={choice}
          className="os-tree-row"
          aria-pressed={choice === value}
          onClick={() => onChange(choice)}
        >
          {choice}
        </button>
      ))}
    </div>
  );
}

export default function Preview({
  renderer,
  source,
  plate,
  setPlate,
  center,
  setCenter,
}) {
  const { frame, print, original, busy, progress } = renderer;
  const [view, setView] = useState("Print");
  const [split, setSplit] = useState(50);
  const target = useRef({ x: 0.5, y: 0.5 });
  const drag = useRef(null);
  const compare = view === "Compare";

  function pointerDown(e) {
    if (!frame) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    if (!compare && !center) {
      target.current = { x, y: (e.clientY - rect.top) / rect.height };
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    if (compare) setSplit(100 * clamp(x));
    else drag.current = { x: e.clientX, y: e.clientY, center };
  }

  function pointerMove(e) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !frame) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (compare) {
      setSplit(100 * clamp((e.clientX - rect.left) / rect.width));
    } else if (drag.current && center) {
      const start = drag.current;
      setCenter({
        x: clamp(
          start.center.x -
            (((e.clientX - start.x) / rect.width) * frame.region.w) / frame.ow,
        ),
        y: clamp(
          start.center.y -
            (((e.clientY - start.y) / rect.height) * frame.region.h) / frame.oh,
        ),
      });
    }
  }

  function move(e) {
    if (!center || !e.key.startsWith("Arrow")) return;
    e.preventDefault();
    setCenter({
      x: clamp(
        center.x +
          (e.key === "ArrowLeft" ? -0.04 : e.key === "ArrowRight" ? 0.04 : 0),
      ),
      y: clamp(
        center.y +
          (e.key === "ArrowUp" ? -0.04 : e.key === "ArrowDown" ? 0.04 : 0),
      ),
    });
  }

  const limited =
    source.width !== source.canvas.width ||
    source.height !== source.canvas.height;
  return (
    <>
      <div className="os-drawer-header os-lab-toolbar">
        <Switch
          label="Preview mode"
          choices={["Print", "Compare", "Original"]}
          value={view}
          onChange={setView}
        />
        <select
          aria-label="Ink plate"
          value={plate}
          onChange={(e) => {
            setPlate(e.target.value);
            if (view === "Original") setView("Print");
          }}
        >
          <option value="composite">All inks</option>
          {INKS.map((ink, i) => (
            <option key={ink} value={i}>
              {ink} plate
            </option>
          ))}
        </select>
        <Switch
          label="Preview zoom"
          choices={["Fit", "Detail"]}
          value={center ? "Detail" : "Fit"}
          onChange={(mode) =>
            setCenter(mode === "Fit" ? null : center || target.current)
          }
        />
      </div>
      <div className="os-lab-stage">
        <div
          className="os-lab-frame"
          hidden={!frame}
          style={
            frame
              ? {
                  aspectRatio: frame.rw / frame.rh,
                  width: `min(100cqw, ${(100 * frame.rw) / frame.rh}cqh)`,
                  maxWidth: center ? frame.rw : undefined,
                }
              : undefined
          }
          tabIndex={0}
          role="img"
          aria-label="Photo preview. Drag to compare or pan in detail view."
          data-mode={compare ? "compare" : center ? "detail" : "fit"}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
          onDoubleClick={() => {
            if (!compare) setCenter(center ? null : target.current);
          }}
          onKeyDown={move}
        >
          <canvas ref={print} />
          <canvas
            ref={original}
            hidden={view === "Print"}
            style={{
              clipPath: compare ? `inset(0 ${100 - split}% 0 0)` : undefined,
            }}
          />
          {compare && (
            <div className="os-lab-divider" style={{ left: split + "%" }} />
          )}
        </div>
      </div>
      {compare && (
        <div className="os-lab-row os-lab-compare">
          Original
          <input
            aria-label="Comparison divider"
            type="range"
            min="0"
            max="100"
            value={split}
            onChange={(e) => setSplit(Number(e.target.value))}
          />
          Print
        </div>
      )}
      <div className="os-viewer-footer">
        <span className="os-viewer-footer-name">
          {source.name} · {source.width} × {source.height}
          {limited &&
            ` (limited to ${source.canvas.width} × ${source.canvas.height})`}
        </span>
        <span className="os-viewer-footer-size" role="status">
          {progress !== null
            ? progress === 1
              ? "Encoding…"
              : `Exporting ${Math.round(progress * 100)}%`
            : busy
              ? "Rendering…"
              : frame &&
                (center
                  ? "Detail · Drag to inspect"
                  : `Fit · ${frame.rw} × ${frame.rh}`)}
        </span>
      </div>
    </>
  );
}
