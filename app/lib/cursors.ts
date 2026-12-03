// Drawing cursors for the photo wall, as small SVGs used as real CSS cursors so
// they never lag behind the mouse. (The site's own pointer is Pointer.tsx.)
//
//   inkCursor()     draw mode: a dot the colour and size of the line you'll
//                   draw, like a brush outline on an iPad
//   eraseCursor()   the eraser: a ring as big as what it rubs out

const svg = (body: string, x: number, y: number, fallback: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${body}</svg>`,
  )}") ${x} ${y}, ${fallback}`;

// d: the line's width on screen, in px. alpha: below 1 for the see-through marker.
export function inkCursor(color: string, d: number, alpha = 1) {
  const r = Math.min(13, Math.max(2, d / 2));
  const light = /^#f|^#e|^#ffffff$/i.test(color);
  return svg(
    `<circle cx="16" cy="16" r="${r + 1.6}" fill="none" stroke="#fff" stroke-width="2"/>
     <circle cx="16" cy="16" r="${r + 0.6}" fill="${color}" fill-opacity="${alpha}" stroke="${light ? "#141414" : color}" stroke-width="1"/>
     <circle cx="16" cy="16" r="0.9" fill="${light ? "#141414" : "#fff"}"/>`,
    16,
    16,
    "crosshair",
  );
}

export function eraseCursor(radius: number) {
  const r = Math.min(14, Math.max(4, radius));
  return svg(
    `<circle cx="16" cy="16" r="${r}" fill="rgb(255 255 255 / .35)" stroke="#fff" stroke-width="3"/>
     <circle cx="16" cy="16" r="${r}" fill="none" stroke="#141414" stroke-width="1.2" stroke-dasharray="3 2.4"/>`,
    16,
    16,
    "cell",
  );
}
