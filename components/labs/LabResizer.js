import { useRef } from "react";

const MIN = 25;
const MAX = 75;

export default function LabResizer({ value, onChange }) {
  const drag = useRef(null);

  function resize(percent) {
    onChange(Math.max(MIN, Math.min(MAX, Math.round(percent))));
  }

  function startDrag(event) {
    if (!event.isPrimary || event.button !== 0) return;
    const handle = event.currentTarget;
    const height = handle.parentElement.clientHeight - handle.offsetHeight;
    if (height <= 0) return;
    handle.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, y: event.clientY, value, height };
  }

  function moveDrag(event) {
    const start = drag.current;
    if (start?.id !== event.pointerId) return;
    resize(start.value + ((event.clientY - start.y) / start.height) * 100);
  }

  function handleKey(event) {
    const positions = {
      ArrowUp: value - 5,
      ArrowDown: value + 5,
      Home: MIN,
      End: MAX,
      Enter: 50,
    };
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    resize(positions[event.key]);
  }

  return (
    <div
      className="os-lab-resizer"
      role="separator"
      tabIndex={0}
      aria-label="Resize image preview"
      aria-controls="lab-preview"
      aria-orientation="horizontal"
      aria-valuemin={MIN}
      aria-valuemax={MAX}
      aria-valuenow={value}
      aria-valuetext={`${value}% preview, ${100 - value}% controls`}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
      onDoubleClick={() => resize(50)}
      onKeyDown={handleKey}
    />
  );
}
