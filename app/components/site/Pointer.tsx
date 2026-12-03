"use client";

import { useEffect, useRef } from "react";
import { gsap, reducedMotion } from "@/app/lib/gsap";

// The site's pointer, on a mouse or trackpad only. A small pencil tip sits
// exactly where the mouse is (no lag, so clicks land where you aim), and a
// soft red circle glides after it:
//   - over anything clickable it swells into a ring
//   - over something with data-cursor="Label" it becomes a pill with that word
//   - on press, both squish
// Where a precise system cursor helps (typing, the name's resize handles,
// drawing on the photo wall) this pointer steps aside and the system one shows.

const NATIVE = 'input, textarea, select, .hd, .board[data-mode="draw"] .ink';
const CLICKABLE = 'a[href], button:not(:disabled), label[for], summary, [role="button"], [data-cursor]';

type Look = "off" | "idle" | "hover" | "label";

export default function Pointer() {
  const root = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const nib = useRef<SVGSVGElement>(null);
  const blob = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const r = root.current, t = tip.current, n = nib.current, b = blob.current, txt = text.current;
    if (!r || !t || !n || !b || !txt) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const calm = reducedMotion();
    gsap.set(b, { xPercent: -50, yPercent: -50 });
    const follow = calm ? 0 : 0.35;
    const bx = gsap.quickTo(b, "x", { duration: follow, ease: "power3.out" });
    const by = gsap.quickTo(b, "y", { duration: follow, ease: "power3.out" });
    let look: Look = "off", label = "", shown = false, down = false;

    const setLook = (next: Look, word = "") => {
      if (next === look && word === label) return;
      look = next;
      label = word;
      r.dataset.look = next;
      if (word) txt.textContent = word;
      const size = next === "label" ? Math.max(76, txt.offsetWidth + 34) : next === "hover" ? 46 : 10;
      gsap.to(b, {
        width: size,
        height: next === "label" ? 76 : size,
        opacity: next === "off" ? 0 : 1,
        duration: calm ? 0 : 0.45,
        ease: "back.out(1.8)",
        overwrite: "auto",
      });
      // Over a label the pill itself is the pointer, so the tip tucks away.
      const away = next === "off" || next === "label";
      gsap.to(n, { opacity: away ? 0 : 1, scale: away ? 0.4 : 1, duration: calm ? 0 : 0.25, ease: "back.out(2)", overwrite: "auto" });
    };

    const show = (on: boolean) => {
      if (on === shown) return;
      shown = on;
      document.documentElement.classList.toggle("has-pointer", on);
      gsap.to(r, { opacity: on ? 1 : 0, duration: 0.2 });
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return show(false);
      show(true);
      t.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      if (look === "off") gsap.set(b, { x: e.clientX, y: e.clientY });
      bx(e.clientX);
      by(e.clientY);
      const el = e.target instanceof Element ? e.target : null;
      if (!el || el.closest(NATIVE) || !el.closest(".s")) return setLook("off");
      const hit = el.closest<HTMLElement>(CLICKABLE);
      const word = hit?.dataset.cursor;
      if (word) setLook("label", word);
      else if (hit) setLook("hover");
      else setLook("idle");
    };
    const press = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || down) return;
      down = true;
      gsap.to(b, { scale: 0.72, duration: 0.12, ease: "power2.out", overwrite: "auto" });
      gsap.to(n, { rotate: -14, duration: 0.12, overwrite: "auto" });
    };
    const release = () => {
      if (!down) return;
      down = false;
      gsap.to(b, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.45)", overwrite: "auto" });
      gsap.to(n, { rotate: 0, duration: 0.4, ease: "back.out(3)", overwrite: "auto" });
    };
    const leave = (e: MouseEvent) => {
      if (!e.relatedTarget) show(false);
    };
    const hide = () => show(false);

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    document.addEventListener("mouseout", leave);
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      document.removeEventListener("mouseout", leave);
      window.removeEventListener("blur", hide);
      document.documentElement.classList.remove("has-pointer");
    };
  }, []);

  return (
    <div className="pointer" ref={root} aria-hidden="true" data-look="off">
      <div className="pblob" ref={blob}>
        <span ref={text} />
      </div>
      <div className="ptip" ref={tip}>
        {/* A sharpened pencil point; the graphite tip is at 2,2. */}
        <svg ref={nib} width="24" height="24" viewBox="0 0 24 24">
          <g transform="translate(2 2) rotate(45)">
            <path d="M0 0L5.5-2.2L13-5V5L5.5 2.2Z" fill="#fff" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
            <path d="M13-5h6.5v10H13z" fill="#fff" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
            <path d="M5.5-2.2L13-5V5L5.5 2.2Z" fill="#f4d7a1" />
            <path d="M13-5h6.5v10H13z" fill="#dc143c" />
            <path d="M13-5h6.5v2.8H13z" fill="#f0506e" />
            <path d="M0 0L5.5-2.2V2.2Z" fill="#141414" />
          </g>
        </svg>
      </div>
    </div>
  );
}
