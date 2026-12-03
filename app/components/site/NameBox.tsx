"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, reducedMotion } from "@/app/lib/gsap";

// The name sits in a selection box, like a layer in a design tool, and it really
// resizes. Drag any corner: sideways changes the letters' width, up and down
// changes their weight (Archivo is a variable font with both axes). The tag
// under the box measures it live. Keyboard: focus the bottom-right handle and
// use the arrow keys; Escape resets. Double-clicking the box also resets.
//
// Smoothness: the pointer only moves a target. Every frame the shown value
// eases toward that target, with fractional axis values, so the letters glide
// instead of stepping. If the name would outgrow its column, the width is
// eased back rather than the drag being refused.

type Axes = { wdth: number; wght: number };
const LIMITS = { wdth: [62, 125], wght: [300, 900] } as const;
const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const fvs = (a: Axes) => `"wdth" ${a.wdth.toFixed(1)}, "wght" ${a.wght.toFixed(1)}`;
const near = (a: Axes, b: Axes, e = 0.6) => Math.abs(a.wdth - b.wdth) < e && Math.abs(a.wght - b.wght) < e * 4;
// Which way is "wider" (x) and "heavier" (y) for each corner.
const CORNERS = [
  { cls: "hd1", x: -1, y: -1 },
  { cls: "hd2", x: 1, y: -1 },
  { cls: "hd3", x: -1, y: 1 },
  { cls: "hd4", x: 1, y: 1 },
];

// What the stylesheet sets for this screen size.
function cssAxes(el: HTMLElement): Axes {
  const v = getComputedStyle(el).fontVariationSettings;
  const w = v.match(/"wdth"\s*([\d.]+)/), g = v.match(/"wght"\s*([\d.]+)/);
  return { wdth: w ? +w[1] : 100, wght: g ? +g[1] : 800 };
}

export default function NameBox({ name }: { name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLHeadingElement>(null);
  const base = useRef<Axes>({ wdth: 112, wght: 860 });
  const cur = useRef<Axes>({ wdth: 112, wght: 860 });
  const target = useRef<Axes>({ wdth: 112, wght: 860 });
  const maxW = useRef<number>(LIMITS.wdth[1]);
  const following = useRef(false);
  const resetting = useRef(false);
  const intro = useRef<gsap.core.Tween | null>(null);
  const drag = useRef<{ x: number; y: number; from: Axes; dx: number; dy: number } | null>(null);
  const [size, setSize] = useState("");
  const [axes, setAxes] = useState<Axes | null>(null);
  const [moved, setMoved] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const words = name.trim().split(/\s+/);

  // Paint the current axes; if the box spills out of its column, ease the width back.
  const paint = () => {
    const el = text.current, b = box.current;
    if (!el || !b?.parentElement) return;
    el.style.fontVariationSettings = fvs(cur.current);
    if (b.offsetWidth > b.parentElement.clientWidth) {
      maxW.current = Math.max(LIMITS.wdth[0], cur.current.wdth - 0.8);
      cur.current.wdth = maxW.current;
      target.current.wdth = Math.min(target.current.wdth, maxW.current);
      el.style.fontVariationSettings = fvs(cur.current);
    }
  };

  const aim = (next: Axes) => {
    target.current = { wdth: clamp(Math.min(next.wdth, maxW.current), LIMITS.wdth), wght: clamp(next.wght, LIMITS.wght) };
    intro.current?.kill();
    intro.current = null;
    following.current = true;
    resetting.current = false;
    if (reducedMotion()) {
      cur.current = { ...target.current };
      paint();
      setAxes({ ...cur.current });
      setMoved(!near(cur.current, base.current, 1));
    }
  };

  const reset = () => {
    const el = text.current;
    if (!el) return;
    el.style.removeProperty("font-variation-settings");
    base.current = cssAxes(el);
    maxW.current = LIMITS.wdth[1];
    el.style.fontVariationSettings = fvs(cur.current);
    aim(base.current);
    resetting.current = true;
    if (reducedMotion()) {
      el.style.removeProperty("font-variation-settings");
      setAxes(null);
      setMoved(false);
    }
  };

  useEffect(() => {
    const el = text.current, b = box.current;
    if (!el || !b?.parentElement) return;
    base.current = cssAxes(el);
    cur.current = { ...base.current };
    target.current = { ...base.current };

    const ro = new ResizeObserver(() => setSize(`${Math.round(b.offsetWidth)} × ${Math.round(b.offsetHeight)}`));
    ro.observe(b);
    // A wider window gives the name room again.
    const room = new ResizeObserver(() => {
      maxW.current = LIMITS.wdth[1];
    });
    room.observe(b.parentElement);

    // Every frame, ease the shown axes toward the target.
    const tick = () => {
      if (!following.current) return;
      const c = cur.current, t = target.current;
      const k = 1 - Math.pow(1 - 0.2, gsap.ticker.deltaRatio());
      c.wdth += (t.wdth - c.wdth) * k;
      c.wght += (t.wght - c.wght) * k;
      const settled = near(c, t, 0.05);
      if (settled) {
        c.wdth = t.wdth;
        c.wght = t.wght;
        following.current = false;
      }
      paint();
      setAxes({ ...c });
      setMoved(!near(c, base.current, 1));
      if (settled && resetting.current) {
        resetting.current = false;
        el.style.removeProperty("font-variation-settings");
        setAxes(null);
        setMoved(false);
      }
    };
    gsap.ticker.add(tick);

    // The name sets itself: thin and narrow to its full width and weight.
    if (!reducedMotion()) {
      const o = { wdth: 62, wght: 300 };
      el.style.fontVariationSettings = fvs(o);
      intro.current = gsap.to(o, {
        ...base.current,
        duration: 1.8,
        delay: 0.2,
        ease: "power3.inOut",
        onUpdate: () => {
          el.style.fontVariationSettings = fvs(o);
        },
        onComplete: () => {
          el.style.removeProperty("font-variation-settings");
          intro.current = null;
          // A small nudge so the handles read as something to grab.
          gsap.fromTo(b.querySelectorAll(".hd"), { scale: 1 }, { scale: 1.6, duration: 0.25, yoyo: true, repeat: 3, stagger: 0.06, clearProps: "transform" });
        },
      });
    }
    return () => {
      ro.disconnect();
      room.disconnect();
      gsap.ticker.remove(tick);
      intro.current?.kill();
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>, dx: number, dy: number, cls: string) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (intro.current) {
      intro.current.progress(1);
    }
    drag.current = { x: e.clientX, y: e.clientY, from: { ...target.current }, dx, dy };
    setActive(cls);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    aim({ wdth: d.from.wdth + (e.clientX - d.x) * d.dx * 0.14, wght: d.from.wght + (e.clientY - d.y) * d.dy * 2.4 });
  };
  const onPointerUp = () => {
    drag.current = null;
    setActive(null);
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const step = e.shiftKey ? 5 : 1;
    const a = target.current;
    const moves: Record<string, Axes> = {
      ArrowRight: { wdth: a.wdth + 2 * step, wght: a.wght },
      ArrowLeft: { wdth: a.wdth - 2 * step, wght: a.wght },
      ArrowUp: { wdth: a.wdth, wght: a.wght + 20 * step },
      ArrowDown: { wdth: a.wdth, wght: a.wght - 20 * step },
    };
    if (moves[e.key]) {
      e.preventDefault();
      aim(moves[e.key]);
    } else if (e.key === "Escape") {
      reset();
    }
  };

  return (
    <div className="sel" ref={box} onDoubleClick={reset}>
      <h1 className="name" ref={text}>
        {words.map((w, i) => (
          <span key={i}>
            {w}
            {i === words.length - 1 && <b className="red" style={{ fontWeight: "inherit" }}>.</b>}
          </span>
        ))}
      </h1>
      {CORNERS.map((c) => {
        const main = c.cls === "hd4";
        return (
          <button
            key={c.cls}
            type="button"
            className={`hd ${c.cls}${active === c.cls ? " on" : ""}`}
            tabIndex={main ? 0 : -1}
            aria-hidden={main ? undefined : true}
            aria-label={main ? "Adjust the name. Left and right arrows change width, up and down change weight, Escape resets." : undefined}
            title="Drag to adjust"
            onPointerDown={(e) => onPointerDown(e, c.x, c.y, c.cls)}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={main ? onKeyDown : undefined}
          />
        );
      })}
      <span className={`tag axes${axes && (moved || active) ? " on" : ""}`}>
        {axes ? `wdth ${Math.round(axes.wdth)} · wght ${Math.round(axes.wght)}` : ""}
        {moved && (
          <button type="button" onClick={reset}>
            Reset
          </button>
        )}
      </span>
      <span className="tag size" aria-hidden="true">
        {size || " "}
      </span>
    </div>
  );
}
