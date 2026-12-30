// The files of a place, fetched and handed to the graphics card.
// Names in pictures/: <id>-wide and <id>-tall are two cuts of the same square
// master, <id>-map is its distances (left half) and its cut-out (right half),
// <id>-plate the land behind the windows, <id>-near the close house front.
import { breathe } from '../afterPaint';

const FILES = import.meta.glob('./pictures/*.{avif,webp}', { eager: true, as: 'url' });
const file = (name) => FILES[`./pictures/${name}`];

/** For <picture>: both formats of one cut. */
export const filesFor = (id, shape) => ({ avif: file(`${id}-${shape}.avif`), webp: file(`${id}-${shape}.webp`) });

// What of the square master a screen shows: x, y, width, height. A file may
// hold more than that (place.sheet), for the moments before you stand still.
export const shownOf = (place, shape) => (shape === 'tall' ? [0.1, 0, 0.8, 1] : [0, place.top, 1, 0.5625]);

// One pixel of AVIF: does this browser read the format?
const PIXEL = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=';
let avif;
const readsAvif = () => (avif ??= fetch(PIXEL).then((r) => r.blob()).then((b) => createImageBitmap(b)).then((i) => { i.close(); return true; }, () => false));

const picture = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
};

export async function loadView(place, shape, upload, gone) {
  const kind = (await readsAvif()) ? 'avif' : 'webp';
  const [pic, map, plate, front] = await Promise.all([
    picture(filesFor(place.id, shape)[kind]),
    picture(file(`${place.id}-map.webp`)),
    file(`${place.id}-plate.webp`) && picture(file(`${place.id}-plate.webp`)),
    place.frontCut && picture(filesFor(place.id, 'near')[kind]),
  ]);
  // One picture a frame: each one keeps the page busy for some milliseconds.
  const on = {};
  for (const [name, image] of Object.entries({ pic, map, plate, front })) {
    if (gone()) return null;
    if (image) { on[name] = upload(image); await breathe(); }
  }
  return { ...place, ...on, shown: shownOf(place, shape), cut: (shape === 'wide' && place.sheet) || shownOf(place, shape) };
}
