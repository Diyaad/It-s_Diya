// Shared texture for every photograph on the site — a hairline film-grain
// overlay plus a slight contrast/saturation lift, so a phone snapshot, a
// slide screenshot, and a DSLR shot all read as one consistent, intentional
// "print" rather than raw, mismatched source files.
export const GRAIN = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>")`;

export const PHOTO_FILTER = "var(--image-filter, none) contrast(1.08) saturate(1.05)";

export function Grain({ opacity = 0.05 }: { opacity?: number }) {
  return (
    <div
      className="absolute inset-0 pointer-events-none mix-blend-overlay"
      style={{ opacity, backgroundImage: GRAIN, backgroundRepeat: "repeat" }}
      aria-hidden="true"
    />
  );
}
