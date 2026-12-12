"use client";

import { useEffect, useRef } from "react";
import { gsap, reducedMotion } from "@/app/lib/gsap";

// The name sits in a selection box, like a layer in a design tool, and it really
// resizes. Drag a corner to change width and height together, the right edge
// for width only, the bottom edge for height only. Height is the type size;
// width is Archivo's variable width axis, solved so the box edge stays under
// the pointer. Keyboard: focus the bottom-right handle and use the arrow keys.
//
// No easing: every pointer move is applied on the next frame and measured
// straight back, so the box follows the hand with no trailing lag.

const WDTH = [62, 125] as const;
const MIN_FS = 28;
const MAX_FS = 420;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// [class, x direction, y direction]: which way a drag grows the box.
const HANDLES: [string, number, number][] = [
  ["hd1", -1, -1],
  ["hd2", 1, -1],
  ["hd3", -1, 1],
  ["hd4", 1, 1],
  ["hdr", 1, 0],
  ["hdb", 0, 1],
];

// The axes the stylesheet sets for this screen size.
function cssAxes(el: HTMLElement) {
  const v = getComputedStyle(el).fontVariationSettings;
  const w = v.match(/"wdth"\s*([\d.]+)/), g = v.match(/"wght"\s*([\d.]+)/);
  return { wdth: w ? +w[1] : 100, wght: g ? +g[1] : 800 };
}

export default function NameBox({ name }: { name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLHeadingElement>(null);
  const sizeTag = useRef<HTMLSpanElement>(null);
  const axesTag = useRef<HTMLSpanElement>(null);
  const intro = useRef<gsap.core.Tween | null>(null);
  // Current shape: font size in px and width axis. null = what the CSS says.
  const shape = useRef<{ fs: number; wdth: number; wght: number } | null>(null);
  const drag = useRef<{ x: number; y: number; w: number; h: number; fs: number; sx: number; sy: number; px: number; py: number; el: HTMLElement } | null>(null);
  const frame = useRef(0);
  const words = name.trim().split(/\s+/);

  const read = () => {
    const el = text.current!;
    if (!shape.current) {
      const a = cssAxes(el);
      shape.current = { fs: parseFloat(getComputedStyle(el).fontSize), wdth: a.wdth, wght: a.wght };
    }
    return shape.current;
  };

  const paint = (s: { fs: number; wdth: number; wght: number }) => {
    const el = text.current!;
    el.style.fontSize = `${s.fs}px`;
    el.style.fontVariationSettings = `"wdth" ${s.wdth.toFixed(2)}, "wght" ${s.wght}`;
  };

  const label = () => {
    const b = box.current, s = shape.current;
    if (sizeTag.current && b) sizeTag.current.textContent = `${Math.round(b.offsetWidth)} × ${Math.round(b.offsetHeight)}`;
    if (axesTag.current && s) axesTag.current.textContent = `${Math.round(s.fs)} px · wdth ${Math.round(s.wdth)}`;
  };

  // Fit the name to a target box: height sets the size, then the width axis is
  // solved (two measured steps) to meet the target width. Never wider than the column.
  const fit = (W: number, H: number, from: { h: number; fs: number }) => {
    const b = box.current!, room = b.parentElement!.clientWidth;
    const s = read();
    s.fs = clamp((from.fs * H) / from.h, MIN_FS, MAX_FS);
    W = Math.min(W, room);
    paint(s);
    for (let i = 0; i < 2; i++) {
      const w = b.offsetWidth;
      if (Math.abs(w - W) < 0.5) break;
      s.wdth = clamp(s.wdth * (W / w), WDTH[0], WDTH[1]);
      paint(s);
    }
    // Even the narrowest letters overflow: shrink the type to fit.
    const w = b.offsetWidth;
    if (w > room) {
      s.fs = Math.max(MIN_FS, s.fs * (room / w));
      paint(s);
    }
    label();
  };

  useEffect(() => {
    const el = text.current, b = box.current;
    if (!el || !b?.parentElement) return;
    label();
    const ro = new ResizeObserver(() => {
      // A narrower window: keep a resized name inside its column.
      if (shape.current && b.offsetWidth > b.parentElement!.clientWidth) {
        fit(b.offsetWidth, b.offsetHeight, { h: b.offsetHeight, fs: shape.current.fs });
      }
      label();
    });
    ro.observe(b);
    ro.observe(b.parentElement);

    // The name sets itself: thin and narrow to its full width and weight.
    if (!reducedMotion()) {
      const base = cssAxes(el);
      const o = { wdth: 62, wght: 300 };
      const set = () => (el.style.fontVariationSettings = `"wdth" ${o.wdth}, "wght" ${o.wght}`);
      set();
      intro.current = gsap.to(o, {
        ...base,
        duration: 1.8,
        delay: 0.2,
        ease: "power3.inOut",
        onUpdate: set,
        onComplete: () => {
          el.style.removeProperty("font-variation-settings");
          intro.current = null;
          // A small nudge so the handles read as something to grab.
          gsap.fromTo(b.querySelectorAll(".hd"), { scale: 1 }, { scale: 1.6, duration: 0.25, yoyo: true, repeat: 3, stagger: 0.05, clearProps: "transform" });
        },
      });
    }
    return () => {
      ro.disconnect();
      intro.current?.kill();
      cancelAnimationFrame(frame.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- set up once; everything else lives in refs
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>, sx: number, sy: number) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    intro.current?.progress(1);
    const b = box.current!;
    const s = read();
    drag.current = { x: e.clientX, y: e.clientY, w: b.offsetWidth, h: b.offsetHeight, fs: s.fs, sx, sy, px: e.clientX, py: e.clientY, el: e.currentTarget };
    e.currentTarget.classList.add("on");
    b.classList.add("live");
  };
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    d.px = e.clientX;
    d.py = e.clientY;
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const d = drag.current;
      if (!d) return;
      const W = d.sx ? d.w + (d.px - d.x) * d.sx : d.w;
      const H = d.sy ? d.h + (d.py - d.y) * d.sy : d.h;
      fit(Math.max(40, W), Math.max(24, H), d);
    });
  };
  const onPointerUp = () => {
    drag.current?.el.classList.remove("on");
    box.current?.classList.remove("live");
    drag.current = null;
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const step = e.shiftKey ? 40 : 8;
    const b = box.current!;
    const moves: Record<string, [number, number]> = { ArrowRight: [step, 0], ArrowLeft: [-step, 0], ArrowDown: [0, step], ArrowUp: [0, -step] };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    intro.current?.progress(1);
    const s = read();
    fit(b.offsetWidth + m[0], b.offsetHeight + m[1], { h: b.offsetHeight, fs: s.fs });
  };

  return (
    <div className="sel" ref={box}>
      <h1 className="name" ref={text}>
        {words.map((w, i) => (
          <span key={i}>
            {w}
            {i === words.length - 1 && <b className="red" style={{ fontWeight: "inherit" }}>.</b>}
          </span>
        ))}
      </h1>
      {HANDLES.map(([cls, sx, sy]) => {
        const main = cls === "hd4";
        return (
          <button
            key={cls}
            type="button"
            className={`hd ${cls}`}
            tabIndex={main ? 0 : -1}
            aria-hidden={main ? undefined : true}
            aria-label={main ? "Resize the name. Left and right arrows change width, up and down change height." : undefined}
            title="Drag to resize"
            onPointerDown={(e) => onPointerDown(e, sx, sy)}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={main ? onKeyDown : undefined}
          />
        );
      })}
      <span className="tag axes" ref={axesTag} aria-hidden="true" />
      <span className="tag size" ref={sizeTag} aria-hidden="true">
        {" "}
      </span>
    </div>
  );
}
