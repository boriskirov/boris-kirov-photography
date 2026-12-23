async function decode(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

export async function openPhoto(file) {
  const image = await decode(file);
  try {
    const { width, height } = image;
    if (!width || !height) throw new Error("Empty image");
    // Apply the working limits before allocating the RGBA buffers.
    const scale = Math.min(
      1,
      8000 / Math.max(width, height),
      Math.sqrt(40e6 / (width * height)),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.floor(width * scale));
    canvas.height = Math.max(1, Math.floor(height * scale));
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { canvas, name: file.name, width, height };
  } finally {
    image.close?.();
  }
}

export function outputSize({ width, height, canvas }, size) {
  const scale = size === "original" ? 1 : Number(size) / 100;
  // Scale from the original dimensions without exceeding the working canvas.
  return {
    ow: Math.min(canvas.width, Math.max(1, Math.round(width * scale))),
    oh: Math.min(canvas.height, Math.max(1, Math.round(height * scale))),
  };
}

export function drawPrint(canvas, { rw, rh, buffer }) {
  canvas.width = rw;
  canvas.height = rh;
  canvas
    .getContext("2d")
    .putImageData(new ImageData(new Uint8ClampedArray(buffer), rw, rh), 0, 0);
}

export function drawOriginal(canvas, source, { rw, rh, region, ow, oh }) {
  canvas.width = rw;
  canvas.height = rh;
  const sx = source.width / ow;
  const sy = source.height / oh;
  canvas
    .getContext("2d")
    .drawImage(
      source,
      region.x * sx,
      region.y * sy,
      region.w * sx,
      region.h * sy,
      0,
      0,
      rw,
      rh,
    );
}

export const INKS = ["Cyan", "Magenta", "Yellow", "Black"];

export function download(blob, name, plate, format) {
  const suffix = plate === "composite" ? "" : "-" + INKS[plate].toLowerCase();
  const link = document.createElement("a");
  link.download =
    name.replace(/\.[^.]+$/, "") +
    "-print" +
    suffix +
    (format === "image/jpeg" ? ".jpg" : ".png");
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
