import { sectionLabel, type SiteContent, type Theme } from "./schema";

// Color system: a plain white (or dark) page with one accent hue, picked on
// the OKLCH color wheel. Every section uses that same hue so the
// page reads as one piece; the complement is kept for small details.
// OKLCH keeps lightness perceptually even, so the hue stays legible on white.

export const wrapHue = (h: number) => ((h % 360) + 360) % 360;

export const complement = (h: number) => wrapHue(h + 180);

// Kept as a function so the dashboard and page share one source of truth;
// the accent no longer travels with scroll position.
export function hueAt(theme: Theme) {
  return wrapHue(theme.hue);
}

export interface HueStop {
  domId: string;
  label: string;
  hue: number;
  sectionId: string;
}

// Every color stop in page order, one per visible section.
export function hueStops(c: SiteContent): HueStop[] {
  const raw: Omit<HueStop, "hue">[] = [];
  for (const s of c.sections) {
    if (s.hidden) continue;
    raw.push({ domId: s.id, label: sectionLabel(c, s), sectionId: s.id });
  }
  return raw.map((r) => ({ ...r, hue: Math.round(hueAt(c.theme)) }));
}

// Hue per section id.
export function sectionHues(c: SiteContent): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of hueStops(c)) {
    out[s.sectionId] ??= s.hue;
  }
  return out;
}

// Swatch strings for places that can't use the CSS variables (canvas, dashboard).
export const swatch = {
  ink: (h: number) => `oklch(0.52 0.17 ${h})`,
  mid: (h: number) => `oklch(0.7 0.15 ${h})`,
  soft: (h: number) => `oklch(0.965 0.025 ${h})`,
};

// Theme-aware version for page CSS (follows light/dark lightness tokens).
export const accentAt = (h: number) => `oklch(var(--accent-l) var(--accent-c) ${h})`;

export const THEME_PRESETS: { name: string; hue: number; direction: 1 | -1 }[] = [
  { name: "Cobalt", hue: 262, direction: 1 },
  { name: "Teal", hue: 195, direction: 1 },
  { name: "Violet", hue: 300, direction: -1 },
  { name: "Rose", hue: 355, direction: -1 },
];

// Nav entries for every visible section after the hero, numbered in page order.
export function navLinks(c: SiteContent) {
  const hues = sectionHues(c);
  return c.sections
    .filter((s) => !s.hidden && s.type !== "hero")
    .map((s) => ({ id: s.id, label: sectionLabel(c, s), hue: hues[s.id] }));
}
