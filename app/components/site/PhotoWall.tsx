"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { eraseCursor, inkCursor } from "@/app/lib/cursors";
import { gsap, reducedMotion } from "@/app/lib/gsap";
import { WALL_SIZE, type Photo } from "@/app/lib/schema";

// A page from a sketchbook on an iPad: photos taped to dotted paper, a few
// pencil doodles, and a tool palette. In Move mode the photos can be picked up
// and rearranged; with a drawing tool visitors sketch on the page: a pen that
// follows stylus pressure, a see-through marker, a soft pencil, and an eraser
// that lifts whole strokes. Undo steps back through any of it. Nothing is
// saved: a reload brings the page back.
//
// Positions are kept in units of the board's width, so the wall scales as one.

type Spot = { x: number; y: number; r: number; z: number };
type Ink = "pen" | "marker" | "pencil";
type Tool = Ink | "eraser";
type Stroke = { tool: Ink; color: string; size: number; pts: [number, number, number][] };
type Layout = { w: number; h: number; spots: Spot[]; doodles: string[]; hint: { x: number; y: number } };

const COLORS = [
  { name: "Red", c: "#dc143c" },
  { name: "Black", c: "#141414" },
  { name: "Blue", c: "#2f5bd3" },
  { name: "Green", c: "#1f8a5b" },
  { name: "Marigold", c: "#f2a20c" },
  { name: "Pink", c: "#e8599a" },
  { name: "White", c: "#ffffff" },
];
const SIZES = [
  { name: "Fine", k: 0.6, dot: 5 },
  { name: "Medium", k: 1, dot: 8 },
  { name: "Bold", k: 1.9, dot: 12 },
];
const ic = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const TOOLS: { id: Tool; name: string; icon: React.ReactNode }[] = [
  { id: "pen", name: "Pen", icon: <path {...ic} d="M12 3l5 8-5 10-5-10zM12 11v4" /> },
  { id: "marker", name: "Marker", icon: <path {...ic} d="M14.5 4.5l5 5-8 8H6.5v-5zM4 21h7M9 12.5l2.5 2.5" /> },
  { id: "pencil", name: "Pencil", icon: <path {...ic} d="M4 20l1.2-4.6L16 4.6l3.4 3.4L8.6 18.8zM14 6.6l3.4 3.4M5.2 15.4l3.4 3.4" /> },
  { id: "eraser", name: "Eraser", icon: <path {...ic} d="M4 15.5l8.5-8.5a2 2 0 0 1 2.8 0l3.2 3.2a2 2 0 0 1 0 2.8L12.5 19h-5zM8.5 11l5.5 5.5M7.5 19H20" /> },
];

function seeded(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pencil-ish doodle paths, in a 1000-wide coordinate space.
const f = (n: number) => n.toFixed(1);
function smooth(pts: [number, number][]) {
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i], [nx, ny] = pts[i + 1];
    d += `Q${f(x)} ${f(y)} ${f((x + nx) / 2)} ${f((y + ny) / 2)}`;
  }
  const [lx, ly] = pts[pts.length - 1];
  return `${d}L${f(lx)} ${f(ly)}`;
}
function loop(cx: number, cy: number, rx: number, ry: number, rand: () => number) {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 44; i++) {
    const t = i / 44, a = -2.3 + t * 1.15 * 2 * Math.PI, k = 1 + (rand() - 0.5) * 0.05 + t * 0.06;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smooth(pts);
}
function arrow(sx: number, sy: number, ex: number, ey: number) {
  const mx = (sx + ex) / 2 + 40, my = Math.min(sy, ey) - 10;
  const body = `M${f(sx)} ${f(sy)}Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}`;
  const ang = Math.atan2(ey - my, ex - mx), L = 16;
  const head = [ang + Math.PI - 0.5, ang + Math.PI + 0.5].map((a) => `M${f(ex + Math.cos(a) * L)} ${f(ey + Math.sin(a) * L)}L${f(ex)} ${f(ey)}`).join("");
  return [body, head];
}
function star(cx: number, cy: number, r: number, rand: () => number) {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = (i % 2 ? r * 0.42 : r) * (1 + (rand() - 0.5) * 0.15);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}`;
}

function layout(n: number, cols: number): Layout {
  const rand = seeded(7 + cols);
  const cell = 1 / cols, w = cell * 0.8, top = 0.075, rowH = w * 1.16 + 0.035;
  const spots = Array.from({ length: n }, (_, i) => {
    const c = i % cols, row = Math.floor(i / cols);
    return {
      x: c * cell + (cell - w) / 2 + (rand() - 0.5) * cell * 0.12 + (row % 2 ? 0.012 : -0.012),
      y: top + row * rowH + (rand() - 0.5) * 0.03,
      r: (rand() - 0.5) * 9,
      z: i + 1,
    };
  });
  const rows = Math.ceil(n / cols), h = top + rows * rowH + 0.04;
  const K = 1000, p0 = spots[0], ring = spots[Math.min(cols + 1, n - 1)], st = spots[Math.min(cols - 1, n - 1)];
  const doodles = [
    ...arrow((p0.x + w * 1.05) * K, 0.022 * K, (p0.x + w * 0.62) * K, (p0.y + 0.012) * K),
    loop((ring.x + w / 2) * K, (ring.y + w * 0.58) * K, w * 0.64 * K, w * 0.7 * K, rand),
    star((st.x + w * 0.9) * K, 0.036 * K, w * 0.09 * K, rand),
  ];
  return { w, h, spots, doodles, hint: { x: p0.x + w * 1.08, y: 0.004 } };
}

// Draw one stroke. Sizes scale with the board so a drawing keeps its look when the window changes.
function paintStroke(ctx: CanvasRenderingContext2D, s: Stroke, W: number) {
  const u = W / 1200;
  ctx.strokeStyle = s.color;
  ctx.fillStyle = s.color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const P = s.pts.map(([x, y, p]) => [x * W, y * W, p] as const);
  if (s.tool === "pen") {
    ctx.globalAlpha = 1;
    if (P.length === 1) {
      ctx.beginPath();
      ctx.arc(P[0][0], P[0][1], Math.max(1, 2.4 * u * s.size), 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 1; i < P.length; i++) {
      ctx.lineWidth = Math.max(1.2, (1.2 + P[i][2] * 3.6) * u * s.size);
      ctx.beginPath();
      ctx.moveTo(P[i - 1][0], P[i - 1][1]);
      ctx.lineTo(P[i][0], P[i][1]);
      ctx.stroke();
    }
    return;
  }
  // Marker and pencil are one smooth path each, so see-through ink doesn't pile up at the joins.
  const path = (dx = 0, dy = 0) => {
    ctx.beginPath();
    ctx.moveTo(P[0][0] + dx, P[0][1] + dy);
    if (P.length === 1) ctx.lineTo(P[0][0] + dx + 0.1, P[0][1] + dy);
    for (let i = 1; i < P.length - 1; i++) {
      ctx.quadraticCurveTo(P[i][0] + dx, P[i][1] + dy, (P[i][0] + P[i + 1][0]) / 2 + dx, (P[i][1] + P[i + 1][1]) / 2 + dy);
    }
    if (P.length > 1) ctx.lineTo(P[P.length - 1][0] + dx, P[P.length - 1][1] + dy);
    ctx.stroke();
  };
  if (s.tool === "marker") {
    ctx.globalAlpha = 0.38;
    ctx.lineCap = "square";
    ctx.lineWidth = Math.max(6, 16 * u * s.size);
    path();
  } else {
    // Pencil: a light, slightly doubled line reads as graphite.
    ctx.lineWidth = Math.max(1, 1.5 * u * s.size);
    ctx.globalAlpha = 0.75;
    path();
    ctx.globalAlpha = 0.3;
    path(0.7, 0.5);
  }
  ctx.globalAlpha = 1;
}

export default function PhotoWall({ label, photos }: { label: string; photos: Photo[] }) {
  const shown = useMemo(() => photos.slice(0, WALL_SIZE), [photos]);
  const board = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const history = useRef<Stroke[][]>([]);
  const drawing = useRef<Stroke | null>(null);
  const erasing = useRef(false);
  const lastErase = useRef<[number, number] | null>(null);
  const drag = useRef<{ i: number; px: number; py: number; x: number; y: number } | null>(null);
  const top = useRef(shown.length);

  const [narrow, setNarrow] = useState(false);
  const [canDrag, setCanDrag] = useState(true);
  const L = useMemo(() => layout(shown.length, narrow ? 2 : 4), [shown.length, narrow]);
  const [spots, setSpots] = useState(L.spots);
  const [mode, setMode] = useState<"move" | "draw">("move");
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(COLORS[0].c);
  const [size, setSize] = useState(1);
  const [count, setCount] = useState(0);
  const [steps, setSteps] = useState(0);
  const [moved, setMoved] = useState(false);
  const [boardW, setBoardW] = useState(1200);

  // Phones get two columns, and photos stay put so the page can still scroll.
  useEffect(() => {
    const mq = matchMedia("(max-width: 699px)");
    const touch = matchMedia("(pointer: coarse)");
    const sync = () => {
      setNarrow(mq.matches);
      setCanDrag(!(mq.matches && touch.matches));
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new column count lays the wall out again
    setSpots(L.spots);
  }, [L]);

  // ── The ink layer ──
  const redraw = () => {
    const c = canvas.current, b = board.current;
    if (!c || !b) return;
    const ctx = c.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    for (const s of strokes.current) paintStroke(ctx, s, b.clientWidth);
    if (drawing.current) paintStroke(ctx, drawing.current, b.clientWidth);
  };
  useEffect(() => {
    const b = board.current, c = canvas.current;
    if (!b || !c) return;
    const ro = new ResizeObserver(() => {
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(b.clientWidth * dpr);
      c.height = Math.round(b.clientHeight * dpr);
      setBoardW(b.clientWidth);
      redraw();
    });
    ro.observe(b);
    return () => ro.disconnect();
  }, []);

  // Remember the page before each change, so Undo can step back through anything.
  const remember = () => {
    history.current.push(strokes.current.slice());
    if (history.current.length > 100) history.current.shift();
    setSteps(history.current.length);
  };
  const commit = () => {
    setCount(strokes.current.length);
    redraw();
  };

  const at = (e: React.PointerEvent | PointerEvent): [number, number, number] => {
    const r = board.current!.getBoundingClientRect();
    const p = e.pointerType === "mouse" ? 0.5 : e.pressure || 0.5;
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width, p];
  };
  // Rubs out any stroke that passes under the eraser, anywhere along its
  // segments, sweeping the eraser's own path since the last pointer event.
  const erase = (x: number, y: number) => {
    const r = (14 * SIZES[size].k) / 1200;
    const [lx, ly] = lastErase.current ?? [x, y];
    lastErase.current = [x, y];
    const steps = Math.max(1, Math.ceil(Math.hypot(x - lx, y - ly) / (r / 2)));
    const probe: [number, number][] = [];
    for (let i = 1; i <= steps; i++) probe.push([lx + ((x - lx) * i) / steps, ly + ((y - ly) * i) / steps]);
    const hits = (pts: number[][]) =>
      probe.some(([qx, qy]) =>
        pts.some(([ax, ay], i) => {
          const [bx, by] = pts[Math.min(i + 1, pts.length - 1)];
          const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
          const t = len ? Math.max(0, Math.min(1, ((qx - ax) * dx + (qy - ay) * dy) / len)) : 0;
          return Math.hypot(ax + dx * t - qx, ay + dy * t - qy) < r;
        }),
      );
    const keep = strokes.current.filter((s) => !hits(s.pts));
    if (keep.length === strokes.current.length) return;
    if (!erasing.current) {
      remember();
      erasing.current = true;
    }
    strokes.current = keep;
    commit();
  };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = at(e);
    if (tool === "eraser") {
      erasing.current = false;
      lastErase.current = null;
      drawing.current = null;
      e.currentTarget.dataset.down = "1";
      erase(p[0], p[1]);
      return;
    }
    drawing.current = { tool, color, size: SIZES[size].k, pts: [p] };
    redraw();
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    const list = events.length ? events : [e.nativeEvent];
    if (tool === "eraser") {
      if (e.currentTarget.dataset.down !== "1") return;
      for (const ev of list) {
        const [x, y] = at(ev);
        erase(x, y);
      }
      return;
    }
    const s = drawing.current;
    if (!s) return;
    for (const ev of list) s.pts.push(at(ev));
    redraw();
  };
  const up = (e: React.PointerEvent<HTMLCanvasElement>) => {
    delete e.currentTarget.dataset.down;
    erasing.current = false;
    if (!drawing.current) return;
    remember();
    strokes.current = [...strokes.current, drawing.current];
    drawing.current = null;
    commit();
  };
  const undo = () => {
    const prev = history.current.pop();
    if (!prev) return;
    strokes.current = prev;
    setSteps(history.current.length);
    commit();
  };
  const clear = () => {
    if (!strokes.current.length) return;
    remember();
    strokes.current = [];
    commit();
  };
  const pickTool = (t: Tool) => {
    setTool(t);
    setMode("draw");
  };

  // ── Moving photos ──
  const pick = (e: React.PointerEvent<HTMLElement>, i: number) => {
    if (mode !== "move" || !canDrag) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { i, px: e.clientX, py: e.clientY, x: spots[i].x, y: spots[i].y };
    const z = ++top.current;
    setSpots((s) => s.map((p, j) => (j === i ? { ...p, z } : p)));
    if (!reducedMotion()) gsap.to(e.currentTarget, { "--s": 1.06, "--lift": 1, duration: 0.2, ease: "power2.out" });
    e.currentTarget.classList.add("drag");
  };
  const carry = (e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current, b = board.current;
    if (!d || !b) return;
    const W = b.clientWidth, maxY = L.h - L.w * 1.1;
    const x = Math.min(1 - L.w * 0.9, Math.max(-L.w * 0.1, d.x + (e.clientX - d.px) / W));
    const y = Math.min(maxY, Math.max(0, d.y + (e.clientY - d.py) / W));
    setSpots((s) => s.map((p, j) => (j === d.i ? { ...p, x, y } : p)));
  };
  const drop = (e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    e.currentTarget.classList.remove("drag");
    if (Math.abs(e.clientX - d.px) + Math.abs(e.clientY - d.py) > 6) setMoved(true);
    // Set down with a new little tilt and a wobble.
    const r = Math.max(-9, Math.min(9, spots[d.i].r + (Math.random() - 0.5) * 8));
    setSpots((s) => s.map((p, j) => (j === d.i ? { ...p, r } : p)));
    if (!reducedMotion()) {
      gsap.to(e.currentTarget, { "--s": 1, "--lift": 0, duration: 0.25, ease: "power2.out" });
      gsap.fromTo(e.currentTarget, { "--w": `${(Math.random() > 0.5 ? 1 : -1) * 5}deg` }, { "--w": "0deg", duration: 0.9, ease: "elastic.out(1, 0.35)" });
    }
  };

  // Photos settle in and the doodles draw themselves when the wall comes into view.
  useEffect(() => {
    const b = board.current;
    if (!b || reducedMotion()) return;
    const paths = [...b.querySelectorAll<SVGPathElement>(".doodles path")];
    const snaps = b.querySelectorAll(".snap");
    paths.forEach((p) => {
      const len = p.getTotalLength();
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    });
    gsap.set(snaps, { opacity: 0, "--s": 0.85 });
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        gsap.to(snaps, { opacity: 1, "--s": 1, duration: 0.5, stagger: 0.05, ease: "back.out(1.6)" });
        gsap.to(paths, { strokeDashoffset: 0, duration: 0.7, stagger: 0.25, delay: 0.6, ease: "power1.inOut" });
      },
      { threshold: 0.15 },
    );
    io.observe(b);
    return () => {
      io.disconnect();
      gsap.set(snaps, { opacity: 1, "--s": 1 });
      gsap.set(paths, { strokeDashoffset: 0 });
    };
  }, [L]);

  const drawingNow = mode === "draw";
  // The pointer shows what the next mark will look like: a dot the colour and
  // width of the line (the same sums paintStroke uses), or the eraser's reach.
  const u = boardW / 1200, k = SIZES[size].k;
  const cursor =
    tool === "eraser"
      ? eraseCursor(14 * k * u)
      : tool === "marker"
        ? inkCursor(color, Math.max(6, 16 * u * k), 0.45)
        : inkCursor(color, tool === "pencil" ? Math.max(1, 1.5 * u * k) * 1.6 : 3 * u * k);

  return (
    <section className="band wall">
      <div className="wrap">
        <div className="wall-head">
          <div>
            <p className="label">Photos I&apos;ve taken</p>
            <h2>
              {label}
              <span className="red">.</span>
              <svg className="squig" viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
                <path d="M4 12C40 4 60 18 100 10S170 4 210 12 270 16 296 7" />
              </svg>
            </h2>
          </div>
          <p>{canDrag ? "Move them around, or pick up a pen and draw on the page." : "Pick up a pen and draw on the page."}</p>
        </div>

        <div className="tools" role="toolbar" aria-label="Photo wall tools">
          {canDrag && (
            <button type="button" className="mv" aria-pressed={mode === "move"} onClick={() => setMode("move")}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path {...ic} d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-6.5a1.5 1.5 0 0 1 3 0V11m0-5a1.5 1.5 0 0 1 3 0v6m0-3.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1-7 7h-1.2a6 6 0 0 1-4.6-2.2L3.4 14.6a1.6 1.6 0 0 1 2.4-2.1L8 15" /></svg>
              <span className="tx">Move</span>
            </button>
          )}
          <span className="sep" aria-hidden="true" />
          {TOOLS.map((t) => (
            <button key={t.id} type="button" className="ib" title={t.name} aria-label={t.name} aria-pressed={drawingNow && tool === t.id} onClick={() => pickTool(t.id)}>
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">{t.icon}</svg>
            </button>
          ))}
          <span className="sep" aria-hidden="true" />
          {SIZES.map((s, i) => (
            <button key={s.name} type="button" className="ib" title={s.name} aria-label={`${s.name} size`} aria-pressed={size === i} onClick={() => setSize(i)}>
              <i className="dot" style={{ width: s.dot, height: s.dot }} />
            </button>
          ))}
          <span className="sep" aria-hidden="true" />
          {COLORS.map((c) => (
            <button
              key={c.c}
              type="button"
              className="sw"
              title={c.name}
              aria-label={`${c.name} ink`}
              aria-pressed={color === c.c}
              style={{ "--c": c.c } as React.CSSProperties}
              onClick={() => {
                setColor(c.c);
                if (tool === "eraser") setTool("pen");
                setMode("draw");
              }}
            >
              <i />
            </button>
          ))}
          <span className="sep" aria-hidden="true" />
          <button type="button" className="ib" onClick={undo} disabled={!steps} title="Undo" aria-label="Undo">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path {...ic} d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" /></svg>
          </button>
          <button type="button" className="ib" onClick={clear} disabled={!count} title="Clear drawing" aria-label="Clear drawing">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path {...ic} d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
          </button>
        </div>

        <div className="board" ref={board} data-mode={mode} data-tool={tool} style={{ aspectRatio: `1 / ${L.h.toFixed(4)}`, ["--cur-ink" as string]: cursor }}>
          {shown.map((ph, i) => {
            const s = spots[i] ?? L.spots[i];
            return (
              <figure
                key={ph.src}
                className={`snap${i % 3 === 0 ? " tape" : ""}${canDrag ? " grab" : ""}`}
                data-cursor={canDrag && mode === "move" ? "Drag" : undefined}
                style={
                  {
                    left: `${(s.x * 100).toFixed(3)}%`,
                    top: `${((s.y / L.h) * 100).toFixed(3)}%`,
                    width: `${(L.w * 100).toFixed(3)}%`,
                    zIndex: s.z,
                    "--r": `${s.r.toFixed(2)}deg`,
                    "--tr": `${i % 2 ? 4 : -3}deg`,
                  } as React.CSSProperties
                }
                onPointerDown={(e) => pick(e, i)}
                onPointerMove={carry}
                onPointerUp={drop}
                onPointerCancel={drop}
              >
                <div className="ph">
                  <Image src={ph.src} alt={ph.alt} fill sizes="(max-width: 699px) 40vw, 300px" draggable={false} style={{ objectFit: "cover", objectPosition: ph.position ?? "center" }} />
                </div>
                <figcaption title={ph.alt}>{ph.alt}</figcaption>
              </figure>
            );
          })}
          <svg className="doodles" viewBox={`0 0 1000 ${(L.h * 1000).toFixed(1)}`} preserveAspectRatio="none" aria-hidden="true">
            {L.doodles.map((d, i) => (
              <path key={`${narrow}-${i}`} d={d} />
            ))}
          </svg>
          {canDrag && (
            <span className={`tag hint${moved ? " gone" : ""}`} style={{ left: `${(L.hint.x * 100).toFixed(2)}%`, top: `${((L.hint.y / L.h) * 100).toFixed(2)}%` }} aria-hidden="true">
              drag me
            </span>
          )}
          <canvas ref={canvas} className="ink" aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        </div>
      </div>
    </section>
  );
}
