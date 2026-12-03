"use client";

import { useRef } from "react";
import { complement, swatch, wrapHue } from "@/app/lib/theme";

const SIZE = 280;
const R = 118; // ring centerline radius
const RING = 26;

// Conic gradient sampled in OKLCH so the wheel matches what the site renders.
const WHEEL = `conic-gradient(from 0deg, ${Array.from({ length: 25 }, (_, i) => swatch.mid(i * 15)).join(", ")})`;

const polar = (deg: number, r = R) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: SIZE / 2 + r * Math.cos(rad), y: SIZE / 2 + r * Math.sin(rad) };
};

// Drag the solid handle (or anywhere on the ring) to set the base hue. The
// hollow handle is its complement, which the page uses for small details.
export default function ColorWheel({
  hue,
  stops,
  onChange,
}: {
  hue: number;
  stops: { name: string; hue: number }[];
  onChange: (hue: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const grabbed = useRef<"base" | "complement">("base");

  const angleAt = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    return wrapHue((Math.atan2(dy, dx) * 180) / Math.PI + 90);
  };

  const set = (e: React.PointerEvent) => {
    const a = angleAt(e);
    onChange(Math.round(grabbed.current === "base" ? a : wrapHue(a + 180)));
  };

  const base = polar(hue);
  const comp = polar(complement(hue));

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="Base hue"
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={hue}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 10 : 1;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") onChange(wrapHue(hue + step));
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") onChange(wrapHue(hue - step));
      }}
      onPointerDown={(e) => {
        // Grab whichever handle is closer to where the pointer went down.
        const a = angleAt(e);
        const d = (x: number) => Math.min(Math.abs(a - x), 360 - Math.abs(a - x));
        grabbed.current = d(complement(hue)) < d(hue) ? "complement" : "base";
        e.currentTarget.setPointerCapture(e.pointerId);
        set(e);
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && set(e)}
      className="relative select-none touch-none cursor-grab active:cursor-grabbing outline-none focus-visible:ring-2 ring-live rounded-full"
      style={{ width: SIZE, height: SIZE }}
    >
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: WHEEL,
          mask: `radial-gradient(circle, transparent ${R - RING / 2}px, #000 ${R - RING / 2 + 1}px, #000 ${R + RING / 2}px, transparent ${R + RING / 2 + 1}px)`,
          WebkitMask: `radial-gradient(circle, transparent ${R - RING / 2}px, #000 ${R - RING / 2 + 1}px, #000 ${R + RING / 2}px, transparent ${R + RING / 2 + 1}px)`,
        }}
      />

      <svg className="absolute inset-0 pointer-events-none" width={SIZE} height={SIZE} aria-hidden="true">
        {stops.map((s, i) => {
          const p = polar(s.hue, R);
          return (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r={5} fill={swatch.ink(s.hue)} stroke="white" strokeWidth={2}>
                <title>{s.name}</title>
              </circle>
            </g>
          );
        })}
        <line x1={base.x} y1={base.y} x2={comp.x} y2={comp.y} stroke="currentColor" strokeOpacity={0.12} />
      </svg>

      {/* Handles */}
      <span
        className="absolute w-8 h-8 -ml-4 -mt-4 rounded-full border-[3px] border-white shadow-lg pointer-events-none"
        style={{ left: base.x, top: base.y, background: swatch.ink(hue) }}
      />
      <span
        className="absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full border-[3px] bg-white shadow pointer-events-none"
        style={{ left: comp.x, top: comp.y, borderColor: swatch.ink(complement(hue)) }}
      />

      {/* Center: the complementary pair */}
      <div className="absolute inset-[64px] rounded-full bg-bg flex flex-col items-center justify-center gap-2 pointer-events-none">
        <div className="flex -space-x-3">
          <span className="w-12 h-12 rounded-full border-4 border-bg" style={{ background: swatch.ink(hue) }} />
          <span className="w-12 h-12 rounded-full border-4 border-bg" style={{ background: swatch.ink(complement(hue)) }} />
        </div>
        <p className="text-label tabular-nums text-text-muted">
          {Math.round(hue)}° · {Math.round(complement(hue))}°
        </p>
      </div>
    </div>
  );
}
