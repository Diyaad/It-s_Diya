"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, reducedMotion } from "@/app/lib/gsap";
import { Grain, PHOTO_FILTER } from "./Grain";
import SectionHeader from "./SectionHeader";
import type { Section } from "@/app/lib/schema";

// Section types added from the dashboard. Each opens with the same numbered
// header as the built-in sections so new blocks sit in the page naturally.

type Of<T extends Section["type"]> = Extract<Section, { type: T }>;

const paragraphsOf = (body: string) => body.split(/\n\s*\n/).filter((p) => p.trim());

// Shared fade-up for anything marked data-reveal inside a section.
function useReveal(ref: React.RefObject<HTMLElement | null>, deps: unknown[]) {
  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.from("[data-reveal]", {
        y: 28,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: { trigger: ref.current, start: "top 75%" },
      });
    },
    { scope: ref, dependencies: deps, revertOnUpdate: true },
  );
}

export function TextSection({ section, index }: { section: Of<"text">; index: number }) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, [section.body, section.heading]);
  return (
    <section ref={ref} className="px-6 md:px-12 py-28 md:py-40">
      <SectionHeader index={index} label={section.label} />
      <div className="max-w-2xl">
        {section.heading && (
          <h2
            data-reveal
            className="font-display text-h1 text-text-primary mb-8"
            style={{ letterSpacing: "var(--text-h1--letter-spacing)" }}
          >
            {section.heading}
          </h2>
        )}
        <div className="max-w-xl space-y-6">
          {paragraphsOf(section.body).map((p, i) => (
            <p key={i} data-reveal className="text-body leading-[1.75] text-text-primary">
              {p}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FeatureSection({ section, index }: { section: Of<"feature">; index: number }) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, [section.body, section.heading, section.image]);
  useGSAP(
    () => {
      if (reducedMotion() || !section.image) return;
      gsap.from("[data-photo]", {
        clipPath: section.imageSide === "left" ? "inset(0% 100% 0% 0%)" : "inset(0% 0% 0% 100%)",
        duration: 1.3,
        ease: "power4.inOut",
        scrollTrigger: { trigger: ref.current, start: "top 70%" },
      });
      gsap.fromTo(
        "[data-photo-img]",
        { yPercent: -8 },
        { yPercent: 8, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } },
      );
    },
    { scope: ref, dependencies: [section.image, section.imageSide], revertOnUpdate: true },
  );

  const left = section.imageSide === "left";
  return (
    <section ref={ref} className="px-6 md:px-12 py-28 md:py-40">
      <SectionHeader index={index} label={section.label} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
        {section.image && (
          <div className={`lg:col-span-6 ${left ? "lg:order-1" : "lg:order-2 lg:col-start-7"}`}>
            <div data-photo className="relative aspect-[4/3] overflow-hidden" style={{ clipPath: "inset(0% 0% 0% 0%)" }}>
              <div data-photo-img className="absolute -inset-y-[10%] inset-x-0">
                <Image
                  src={section.image}
                  alt={section.heading}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                  style={{ objectPosition: section.imagePosition ?? "center", filter: PHOTO_FILTER }}
                />
              </div>
              <Grain />
            </div>
          </div>
        )}
        <div className={`lg:col-span-5 ${left ? "lg:order-2 lg:col-start-8" : "lg:order-1"}`}>
          {section.heading && (
            <h2
              data-reveal
              className="font-display text-h1 text-text-primary mb-8"
              style={{ letterSpacing: "var(--text-h1--letter-spacing)" }}
            >
              {section.heading}
            </h2>
          )}
          <div className="space-y-6">
            {paragraphsOf(section.body).map((p, i) => (
              <p key={i} data-reveal className="text-body leading-[1.75] text-text-muted">
                {p}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// "$34.5M" → { prefix: "$", n: 34.5, decimals: 1, suffix: "M" } so the number can count up.
function parseValue(v: string) {
  const m = v.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  if (!m) return null;
  const raw = m[2].replace(/,/g, "");
  return { prefix: m[1], n: parseFloat(raw), decimals: raw.split(".")[1]?.length ?? 0, suffix: m[3], comma: m[2].includes(",") };
}

export function HighlightsSection({ section, index }: { section: Of<"highlights">; index: number }) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => {
        const parsed = parseValue(el.dataset.count ?? "");
        if (!parsed || reducedMotion()) return;
        const state = { n: 0 };
        const fmt = (n: number) => {
          const s = parsed.comma
            ? n.toLocaleString("en-US", { minimumFractionDigits: parsed.decimals, maximumFractionDigits: parsed.decimals })
            : n.toFixed(parsed.decimals);
          return parsed.prefix + s + parsed.suffix;
        };
        el.textContent = fmt(0);
        gsap.to(state, {
          n: parsed.n,
          duration: 1.8,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 85%" },
          onUpdate: () => {
            el.textContent = fmt(state.n);
          },
        });
      });
      if (reducedMotion()) return;
      gsap.from("[data-stat-rule]", {
        scaleX: 0,
        duration: 1,
        stagger: 0.1,
        ease: "power3.inOut",
        scrollTrigger: { trigger: ref.current, start: "top 75%" },
      });
    },
    { scope: ref, dependencies: [section.items.map((i) => i.value).join("|")], revertOnUpdate: true },
  );

  return (
    <section ref={ref} className="px-6 md:px-12 py-28 md:py-40">
      <SectionHeader index={index} label={section.label} />
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-14">
        {section.items.map((item, i) => (
          <div key={i}>
            <span
              data-stat-rule
              className="block h-[2px] w-full mb-6 origin-left"
              style={{
                background: `oklch(var(--accent-l) var(--accent-c) calc(var(--h) + ${i * 30}))`,
              }}
              aria-hidden="true"
            />
            <dt data-count={item.value} className="font-display text-h1 text-text-primary tabular-nums">
              {item.value}
            </dt>
            <dd className="text-caption text-text-muted mt-2 max-w-[220px]">{item.caption}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function LinksSection({ section, index }: { section: Of<"links">; index: number }) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, [section.items.length]);
  return (
    <section ref={ref} className="px-6 md:px-12 py-28 md:py-40">
      <SectionHeader index={index} label={section.label} />
      <ul>
        {section.items.map((item, i) => (
          <li key={i} data-reveal className="border-b border-border first:border-t">
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-baseline gap-4 md:gap-10 py-6 md:py-8 hover:pl-3 transition-[padding] duration-500"
            >
              <span className="text-label tabular-nums text-accent">{String(i + 1).padStart(2, "0")}</span>
              <span className="font-sans font-medium text-xl md:text-2xl tracking-[-0.01em] text-text-primary flex-1">
                {item.title}
              </span>
              <span className="hidden md:block text-caption text-text-muted max-w-[320px] text-right">
                {item.description}
              </span>
              <span className="text-text-muted group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all">
                ↗
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
