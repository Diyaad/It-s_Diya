"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { SiteContent } from "@/app/lib/schema";
import { reducedMotion } from "@/app/lib/gsap";

// Process: Hutto Liquor's phone layout, one decision per step, as a short
// vertical timeline beside the phone. It plays on its own while in view;
// hovering or tapping a step jumps to it. The whole section fits one screen.
// Regions are px of a 390 × 844 screen, measured from huttoliquor.netlify.app.
// Step copy comes from content/site.json (Process panel in /admin).

// [step, x, y, w, h, darker]
const BLOCKS: [number, number, number, number, number, boolean][] = [
  [1, 0, 0, 390, 33, true],
  [2, 0, 33, 390, 158, false], [2, 16, 48, 275, 30, true], [2, 16, 88, 358, 42, true],
  [2, 6, 146, 104, 44, true], [2, 114, 146, 78, 44, true], [2, 197, 146, 70, 44, true], [2, 270, 146, 63, 44, true], [2, 337, 146, 51, 44, true],
  [3, 16, 227, 341, 69, true], [3, 16, 318, 358, 80, false], [3, 16, 432, 174, 42, true], [3, 200, 432, 138, 42, false], [3, 16, 520, 162, 46, false], [3, 186, 520, 130, 46, false],
  [4, 0, 785, 390, 59, false], [4, 0, 786, 62, 58, true], [4, 62, 786, 62, 58, true], [4, 124, 786, 62, 58, true],
];
// [step, label, x, y, stays on the final screenshot]
const TAGS: [number, string, number, number, boolean][] = [
  [1, "390 × 33", 398, 4, false], [2, "358 × 42", 398, 96, true], [2, "chip 44 tall", 398, 152, false],
  [3, "32 px bold", 398, 250, false], [3, "174 × 42", 398, 440, false], [4, "62 × 58", 398, 800, true],
];
const LIVE = 5;
const DWELL = 2600;
const px = (v: number) => `calc(var(--s) * ${v}px)`;

export default function BuildSection({ process }: { process: NonNullable<SiteContent["process"]> }) {
  const root = useRef<HTMLElement>(null);
  const steps = process.steps.slice(0, 4);
  // Server render and no-JS show the finished screen.
  const [step, setStep] = useState(LIVE);
  const [playing, setPlaying] = useState(false);
  const [held, setHeld] = useState(false);

  // Play only while the section is on screen.
  useEffect(() => {
    const el = root.current;
    if (!el || reducedMotion() || !("IntersectionObserver" in window)) return;
    let first = true;
    const io = new IntersectionObserver(
      ([e]) => {
        setPlaying(e.isIntersecting);
        // The first time it scrolls into view, start from the empty phone.
        if (e.isIntersecting && first) {
          first = false;
          setStep(1);
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || held) return;
    const id = setTimeout(() => setStep((s) => (s >= LIVE ? 1 : s + 1)), step >= LIVE ? DWELL * 1.6 : DWELL);
    return () => clearTimeout(id);
  }, [playing, held, step]);

  const pick = (i: number) => {
    setHeld(true);
    setStep(i);
  };

  return (
    <section className="build band" ref={root}>
      <div className="wrap">
        <div className="bhead">
          <p className="label">{process.label}</p>
          <h2>
            {process.heading}
            <span className="red">.</span>
          </h2>
        </div>
        <ol className="tl" onPointerLeave={() => setHeld(false)} style={{ "--dwell": `${DWELL}ms` } as React.CSSProperties}>
          {steps.map((s, i) => {
            const n = i + 1;
            const state = step === n ? "on" : step > n ? "done" : "";
            return (
              <li key={i} className={state}>
                <button type="button" onPointerEnter={() => pick(n)} onFocus={() => pick(n)} onClick={() => pick(n)} aria-pressed={step === n}>
                  <span className="dot" aria-hidden="true" />
                  <span className="n">{s.n}</span>
                  <span className="h">{s.h}</span>
                  <span className="p">
                    <span>{s.p}</span>
                  </span>
                  {step === n && playing && !held && <i className="bar" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
          {process.link && (
            <li className={step === LIVE ? "on" : ""}>
              <a className="btn" href={process.link} target="_blank" rel="noopener noreferrer" onPointerEnter={() => pick(LIVE)} onFocus={() => pick(LIVE)}>
                {process.linkLabel || "Open the live site"} ↗
              </a>
            </li>
          )}
        </ol>
        <div className="stage">
          <div className="phone" data-s={step} role="img" aria-label="Hutto Liquor's phone layout with measured regions">
            <div className="screen">
              <Image className="shot" src="/hutto-phone.jpg" alt="" width={780} height={1688} sizes="320px" />
              {BLOCKS.map(([s, x, y, w, h, dk], i) => (
                <i key={i} className={`blk${dk ? " dk" : ""}${s <= step ? " on" : ""}`} style={{ left: px(x), top: px(y), width: px(w), height: px(h) }} />
              ))}
            </div>
            {TAGS.map(([s, label, x, y, keep]) => (
              <span key={label} className={`tag ph-tag t${s}${keep ? " keep" : ""}`} style={{ left: px(x), top: px(y) }}>
                {label}
              </span>
            ))}
            <span className="tag frame-tag">390 × 844</span>
          </div>
        </div>
      </div>
    </section>
  );
}
