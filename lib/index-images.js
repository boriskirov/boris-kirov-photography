import { PROJECTS } from "./projects";
import { STILLS } from "./stills";

export const INDEX_IMAGES = [
  ...STILLS.images,
  ...PROJECTS.flatMap((item) => item.images),
];

export function randomPhoto(current) {
  const photos = INDEX_IMAGES.filter(
    (src) => src !== current && /\.(jpe?g|png|webp|avif)$/i.test(src),
  );
  return photos[Math.floor(Math.random() * photos.length)];
}
