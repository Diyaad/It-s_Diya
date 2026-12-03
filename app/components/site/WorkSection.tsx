"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { gsap, reducedMotion } from "@/app/lib/gsap";
import type { Project } from "@/app/lib/schema";

// One line per project. On a mouse, the project's image follows the cursor.
export default function WorkSection({ projects }: { projects: Project[] }) {
  const peek = useRef<HTMLDivElement>(null);
  const move = useRef<((x: number, y: number) => void) | null>(null);
  const [shown, setShown] = useState<Project | null>(null);
  const years = projects.map((p) => parseInt(p.year.replace(/\D+/g, " ").trim().split(" ").pop() || "", 10)).filter(Boolean);
  const range = years.length ? `${Math.min(...years)} to ${Math.max(...years)}` : "";

  useEffect(() => {
    const el = peek.current;
    if (!el || reducedMotion() || !matchMedia("(pointer: fine)").matches) return;
    const qx = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3" });
    const qy = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3" });
    move.current = (x, y) => {
      qx(x + 24);
      qy(y - 120);
    };
    return () => {
      move.current = null;
      gsap.killTweensOf(el);
    };
  }, []);

  const enter = (p: Project) => {
    if (!move.current) return;
    setShown(p);
    gsap.to(peek.current, { opacity: 1, scale: 1, duration: 0.3 });
  };
  const leave = () => {
    if (!move.current) return;
    gsap.to(peek.current, { opacity: 0, scale: 0.92, duration: 0.25 });
  };

  return (
    <section className="dark band">
      <div className="wrap">
        {range && <p className="label">Selected work, {range}</p>}
        <h2>
          Work<span className="red">.</span>
        </h2>
        <div className="rows">
          {projects.map((p) => (
            <Link
              key={p.slug}
              className="row"
              data-cursor="Open"
              href={`/work/${p.slug}`}
              onPointerEnter={() => enter(p)}
              onPointerLeave={leave}
              onPointerMove={(e) => move.current?.(e.clientX, e.clientY)}
            >
              <h3>
                {p.title} <span className="red ar">→</span>
              </h3>
              <span className="yr">
                {p.descriptor}, {p.year}
              </span>
            </Link>
          ))}
        </div>
      </div>
      <div className="peek" ref={peek} aria-hidden="true">
        {shown && (
          <Image src={shown.image} alt="" fill sizes="340px" style={{ objectFit: "cover", objectPosition: shown.imagePosition ?? "center" }} />
        )}
      </div>
    </section>
  );
}
