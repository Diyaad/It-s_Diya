"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { reducedMotion } from "@/app/lib/gsap";

// Hutto Liquor's phone layout assembling itself as you scroll, one decision per
// step. Every region below is in px of a 390 × 844 screen, measured from the
// live site (huttoliquor.netlify.app).

const STEPS = [
  { n: "Hutto Liquor · phone layout", h: "Start at phone size.", p: "The layout begins at 390 × 844. Every number below is measured from the live site." },
  { n: "33 px", h: "Open or closed, at a glance.", p: "A thin strip at the very top shows today's hours and the store's phone number." },
  { n: "390 × 158", h: "A header that stays.", p: "Logo, a 358 px search field, and a rail of all 13 categories that you swipe sideways. It stays pinned while you scroll. Each category chip is 44 px tall, an easy tap." },
  { n: "32 px", h: "One headline, two choices.", p: "A 32 px bold headline, then Browse the catalog or Get directions. DoorDash and Uber Eats sit right under them." },
  { n: "62 × 58", h: "Where the thumb already is.", p: "Call, Map and Catalog live in a bar fixed to the bottom of the screen. Each button is 62 × 58." },
  { n: "Live", h: "Then the real thing.", p: "All of it, working, on huttoliquor.netlify.app." },
];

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
const px = (v: number) => `calc(var(--s) * ${v}px)`;

export default function BuildSection() {
  const steps = useRef<HTMLDivElement>(null);
  // Server render and no-JS show the finished state; scrolling takes over once mounted.
  const [step, setStep] = useState(5);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (reducedMotion() || !("IntersectionObserver" in window) || !steps.current) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setStep(Number((e.target as HTMLElement).dataset.i))),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    const root = steps.current;
    // Start from the empty phone; the observer then reports the step in view.
    const id = requestAnimationFrame(() => {
      setLive(true);
      setStep(0);
      root.querySelectorAll<HTMLElement>(".step").forEach((s) => io.observe(s));
    });
    return () => {
      cancelAnimationFrame(id);
      io.disconnect();
    };
  }, []);

  return (
    <section className="build band">
      <div className="wrap">
        <div className={`steps${live ? " live" : ""}`} ref={steps}>
          {STEPS.map((s, i) => (
            <div key={i} className={`step${step === i ? " on" : ""}`} data-i={i}>
              <span className="n">{s.n}</span>
              <h3>{s.h}</h3>
              <p>{s.p}</p>
              {i === 5 && (
                <a className="btn" href="https://huttoliquor.netlify.app" target="_blank" rel="noopener noreferrer">
                  Open the live site ↗
                </a>
              )}
            </div>
          ))}
        </div>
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
            <span className="tag frame-tag ph-tag t0 keep">390 × 844</span>
          </div>
        </div>
      </div>
    </section>
  );
}
