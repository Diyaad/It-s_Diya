"use client";

import { useRef } from "react";
import { gsap, useGSAP, reducedMotion } from "@/app/lib/gsap";

// Every section opens the same way — number, a rule drawn in the section's
// hue, then the label — so the page reads as one connected index.
export default function SectionHeader({
  index,
  label,
  aside,
  compact = false,
}: {
  index: number;
  label: string;
  aside?: React.ReactNode;
  // No bottom margin — for headers that sit inside a fixed-height layout.
  compact?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (reducedMotion()) return;
      const tl = gsap.timeline({ scrollTrigger: { trigger: ref.current, start: "top 85%" } });
      tl.from("[data-num]", { yPercent: 100, opacity: 0, duration: 0.6, ease: "power3.out" })
        .from("[data-rule]", { scaleX: 0, duration: 0.9, ease: "power3.inOut" }, "-=0.3")
        .from("[data-label]", { x: -12, opacity: 0, duration: 0.6, ease: "power3.out" }, "-=0.5");
      if (aside) tl.from("[data-aside]", { opacity: 0, duration: 0.6 }, "<");
    },
    { scope: ref, dependencies: [Boolean(aside)] },
  );

  return (
    <div ref={ref} className={`flex items-center gap-4 ${compact ? "" : "mb-12 md:mb-16"}`}>
      <span className="overflow-hidden">
        <span data-num className="block text-label tabular-nums text-accent">
          {String(index).padStart(2, "0")}
        </span>
      </span>
      <span data-rule className="h-px w-12 md:w-20 bg-accent origin-left" aria-hidden="true" />
      <h2 data-label className="text-label uppercase tracking-[0.14em] text-text-primary">
        {label}
      </h2>
      {aside && (
        <span data-aside className="ml-auto text-label tabular-nums text-text-muted">
          {aside}
        </span>
      )}
    </div>
  );
}
