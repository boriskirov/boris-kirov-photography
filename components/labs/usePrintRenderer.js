import { useEffect, useRef, useState } from "react";
import { drawOriginal, drawPrint, download, outputSize } from "./image";

function previewRegion(ow, oh, center) {
  if (!center) return { x: 0, y: 0, w: ow, h: oh };
  const w = Math.min(ow, 1000);
  const h = Math.min(oh, 760);
  return {
    x: Math.round(Math.max(0, Math.min(ow - w, center.x * ow - w / 2))),
    y: Math.round(Math.max(0, Math.min(oh - h, center.y * oh - h / 2))),
    w,
    h,
  };
}

export default function usePrintRenderer(
  lab,
  source,
  settings,
  plate,
  size,
  center,
) {
  const print = useRef(null);
  const original = useRef(null);
  const renderer = useRef(null);
  const [frame, setFrame] = useState(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");
  const { ow, oh } = source ? outputSize(source, size) : {};

  useEffect(() => {
    if (!source) return;
    setFrame(null);
    setError("");
    let worker;
    let pending;
    let rendering = false;
    let exportFormat;
    let disposed = false;

    function stop() {
      disposed = true;
      worker?.terminate();
      renderer.current = null;
    }
    function fail() {
      stop();
      setFrame(null);
      setBusy(false);
      setProgress(null);
      setError("Could not render this photo. Try opening a smaller image.");
    }
    // Keep only the newest preview while the worker is drawing the previous one.
    function dispatch() {
      if (rendering || !pending) return;
      rendering = true;
      worker.postMessage(pending);
      pending = null;
    }

    try {
      const { canvas, name } = source;
      const { width: sw, height: sh } = canvas;
      const { buffer } = canvas
        .getContext("2d")
        .getImageData(0, 0, sw, sh).data;
      worker = lab.createWorker();
      worker.onerror = fail;
      worker.onmessage = ({ data }) => {
        if (disposed) return;
        if (data.type === "error") {
          if (data.kind === "export") setProgress(null);
          else {
            rendering = false;
            setBusy(false);
            dispatch();
          }
          setError("Rendering failed. Try a smaller output size.");
          return;
        }
        if (data.type === "progress") {
          setProgress(data.value);
          return;
        }
        if (data.type !== "result") return;
        if (data.kind === "export") {
          setProgress(1);
          try {
            const out = document.createElement("canvas");
            drawPrint(out, data);
            out.toBlob(
              (blob) => {
                if (disposed) return;
                if (blob)
                  download(
                    blob,
                    name,
                    lab.exportSuffix(data.plate),
                    exportFormat,
                  );
                else
                  setError(
                    "Could not encode the export. Try a smaller output size.",
                  );
                setProgress(null);
              },
              exportFormat,
              0.95,
            );
          } catch {
            setProgress(null);
            setError("Export failed. Try a smaller output size.");
          }
          return;
        }
        rendering = false;
        try {
          drawPrint(print.current, data);
          drawOriginal(original.current, canvas, data);
          setError("");
          const { rw, rh, region, ow, oh } = data;
          setFrame({ rw, rh, region, ow, oh });
          setBusy(Boolean(pending));
          dispatch();
        } catch {
          fail();
        }
      };
      worker.postMessage({ type: "source", sw, sh, buffer }, [buffer]);
      renderer.current = {
        preview(job) {
          setBusy(true);
          pending = job;
          dispatch();
        },
        export(job, format) {
          setProgress(0);
          setError("");
          exportFormat = format;
          worker.postMessage(job);
        },
      };
    } catch {
      fail();
    }
    return stop;
  }, [source, lab]);

  useEffect(() => {
    if (!source) return;
    const region = previewRegion(ow, oh, center);
    const scale = center ? 1 : Math.min(1, 1800 / Math.max(ow, oh));
    const timer = setTimeout(() => {
      renderer.current?.preview({
        type: "render",
        kind: "preview",
        settings,
        plate,
        ow,
        oh,
        region,
        rw: Math.max(1, Math.round(region.w * scale)),
        rh: Math.max(1, Math.round(region.h * scale)),
      });
    }, 80);
    return () => clearTimeout(timer);
  }, [source, settings, plate, ow, oh, center]);

  function exportImage(format) {
    if (progress !== null || !source) return;
    renderer.current?.export(
      {
        type: "render",
        kind: "export",
        settings,
        plate,
        ow,
        oh,
        region: { x: 0, y: 0, w: ow, h: oh },
        rw: ow,
        rh: oh,
      },
      format,
    );
  }
  return { print, original, frame, busy, progress, error, exportImage, ow, oh };
}
