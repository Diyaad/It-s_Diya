"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";

// Floating nav: two frosted pills over the page, the name on the left and the
// section links on the right. A red pill slides to the section you're reading.
// Scrolling down tucks the bar away; scrolling up (or tabbing into it) brings
// it back. On the home page links jump within the page; elsewhere they go home.
export default function SiteNav({
  links,
  home = false,
  current,
}: {
  links: { id: string; label: string }[];
  home?: boolean;
  current?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const list = useRef<HTMLElement>(null);
  const [active, setActive] = useState<string | undefined>(current);
  const [away, setAway] = useState(false);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);

  // Other sticky things (the build phone, the photo tools) sit under the nav.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--navh", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Hide on the way down, show on the way up.
  useEffect(() => {
    let last = window.scrollY, frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < 120 || y < last - 6) setAway(false);
        else if (y > last + 6) setAway(true);
        if (Math.abs(y - last) > 6) last = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Which section is in the middle of the screen.
  useEffect(() => {
    if (!home) return;
    const els = links.map((l) => document.getElementById(l.id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    els.forEach((e) => io.observe(e));
    // Above the first linked section (the hero), nothing is lit.
    const top = () => {
      if (els[0] && els[0].getBoundingClientRect().top > window.innerHeight * 0.46) setActive(undefined);
    };
    window.addEventListener("scroll", top, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", top);
    };
  }, [home, links]);

  // Move the red pill under the active link, and keep that link in view when
  // the link bar scrolls sideways on phones.
  useLayoutEffect(() => {
    const nav = list.current;
    const a = nav?.querySelector<HTMLAnchorElement>(`a[data-id="${active}"]`);
    const measure = () => setPill(a ? { x: a.offsetLeft, w: a.offsetWidth } : null);
    measure();
    if (a && nav && nav.scrollWidth > nav.clientWidth) {
      nav.scrollTo({ left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: "smooth" });
    }
    if (!nav) return;
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [active]);

  const href = (id: string) => (home ? `#${id}` : `/#${id}`);
  return (
    <header className={`nav${away ? " away" : ""}`} ref={ref}>
      <Link className="logo fp" href={home ? "#hero" : "/"} aria-label="Diya Adhikari, home">
        <span className="full">Diya Adhikari</span>
        <span className="short" aria-hidden="true">
          DA
        </span>
        <span className="red">.</span>
      </Link>
      <nav className="fp links" ref={list} aria-label="Sections">
        {pill && <span className="hl" aria-hidden="true" style={{ translate: `${pill.x}px 0`, width: pill.w }} />}
        {links.map((l) => (
          <a
            key={l.id}
            data-id={l.id}
            href={href(l.id)}
            aria-current={active === l.id ? (home ? "location" : "page") : undefined}
            onClick={() => home && setActive(l.id)}
          >
            {l.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
