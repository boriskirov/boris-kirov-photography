import { useEffect, useRef, useState } from "react";
import OsShell from "../os/OsShell";
import OsImageIcon from "../os/OsImageIcon";
import PrintSettings from "./PrintSettings";
import LabResizer from "./LabResizer";
import Preview from "./Preview";
import usePrintRenderer from "./usePrintRenderer";
import { openPhoto } from "./image";
import { randomPhoto } from "../../lib/index-images";

export default function PrintLab({ lab, Controls }) {
  const input = useRef(null);
  const request = useRef(null);
  const [source, setSource] = useState(null);
  const [settings, setSettings] = useState(lab.initial);
  const [view, setView] = useState("Print");
  const [plate, setPlate] = useState("composite");
  const [size, setSize] = useState("original");
  const [format, setFormat] = useState("image/png");
  const [center, setCenter] = useState(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [previewShare, setPreviewShare] = useState(50);
  const renderer = usePrintRenderer(lab, source, settings, plate, size, center);
  const exporting = renderer.progress !== null;

  useEffect(() => () => request.current?.abort(), []);

  function selectPlate(value) {
    setPlate(value);
    if (view === "Original") setView("Print");
  }

  async function open(file) {
    if (exporting) {
      setError("Wait for the export to finish before opening another photo.");
      return;
    }
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setError("");
    setOpening(true);
    try {
      let path;
      let photo = file;
      if (!file) {
        path = randomPhoto(source?.path);
        if (!path) throw new Error("No photos available");
        const response = await fetch(path, { signal });
        if (!response.ok) throw new Error("Could not load photo");
        const blob = await response.blob();
        photo = new File([blob], path.split("/").pop(), { type: blob.type });
      }
      const image = await openPhoto(photo);
      if (signal.aborted) return;
      setSource({ ...image, path, id: (source?.id ?? 0) + 1 });
      setView("Print");
      setSize("original");
      setCenter(null);
    } catch {
      if (!signal.aborted)
        setError(
          file
            ? "Could not open this photo. Try a JPEG, PNG or WebP file."
            : "Could not load a portfolio photo. Try another random image.",
        );
    } finally {
      if (!signal.aborted) setOpening(false);
    }
  }

  const actionClass = source
    ? "os-chrome-info"
    : "os-chrome-info os-markdown-a";
  const imageActions = (
    <>
      <button
        className={actionClass}
        disabled={exporting || opening}
        onClick={() => input.current.click()}
      >
        Upload image
      </button>
      <button
        className={actionClass}
        disabled={exporting || opening}
        onClick={() => open()}
      >
        Random image
      </button>
    </>
  );

  return (
    <OsShell
      title={lab.title}
      description={lab.description}
      chrome={{
        title: lab.title,
        actions: source && (
          <div className="os-lab-row os-lab-actions">
            {imageActions}
            <button
              className="os-chrome-info"
              disabled={exporting || opening || !renderer.frame}
              onClick={() => renderer.exportImage(format)}
            >
              {exporting ? (
                "Exporting…"
              ) : (
                <>
                  Export<span> image</span>
                </>
              )}
            </button>
          </div>
        ),
      }}
    >
      <div className="os-lab" style={{ "--lab-preview-share": previewShare }}>
        <input
          hidden
          ref={input}
          type="file"
          accept="image/*"
          aria-label="Choose photograph"
          onChange={(e) => {
            const file = e.target.files[0];
            if (file) open(file);
            e.target.value = "";
          }}
        />
        <div
          id="lab-preview"
          className={"os-lab-workspace" + (dragging ? " is-dragging" : "")}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files[0];
            if (file) open(file);
          }}
        >
          {(error || renderer.error) && (
            <div role="alert" className="os-drawer-header">
              {error || renderer.error}
            </div>
          )}
          {opening && (
            <div className="os-drawer-header" role="status">
              Opening image…
            </div>
          )}
          {source ? (
            <Preview
              key={source.id}
              source={source}
              renderer={renderer}
              view={view}
              setView={setView}
              plates={lab.plates(settings)}
              plate={plate}
              setPlate={selectPlate}
              center={center}
              setCenter={setCenter}
            />
          ) : (
            <div className="os-empty-state">
              <div className="os-empty-state-content">
                <div className="os-cli-loader">
                  <OsImageIcon size={24} />
                </div>
                <h1 className="os-empty-state-title">Drop a photo here</h1>
                <div className="os-lab-row os-meta">{imageActions}</div>
              </div>
            </div>
          )}
        </div>
        <LabResizer value={previewShare} onChange={setPreviewShare} />
        <PrintSettings
          lab={lab}
          settings={settings}
          onChange={setSettings}
          resetPlate={() => setPlate("composite")}
          size={size}
          setSize={setSize}
          format={format}
          setFormat={setFormat}
          ow={renderer.ow}
          oh={renderer.oh}
        >
          <Controls
            settings={settings}
            onChange={setSettings}
            plate={plate}
            selectPlate={selectPlate}
          />
        </PrintSettings>
      </div>
    </OsShell>
  );
}
