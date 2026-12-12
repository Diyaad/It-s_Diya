"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { sectionLabel, shownProjects, siteLinks, themeStyle, type Section, type SiteContent } from "@/app/lib/schema";
import SiteNav from "./site/SiteNav";
import Pointer from "./site/Pointer";
import BuildSection from "./site/BuildSection";
import WorkSection from "./site/WorkSection";
import PhotoWall from "./site/PhotoWall";
import { AboutSection, ContactSection, HeroSection, SiteFooter, WritingSection } from "./site/Sections";
import { TextSection, FeatureSection, HighlightsSection, LinksSection } from "./CustomSections";

// Messages exchanged with the dashboard's live preview (same origin only).
type PreviewMessage =
  | { type: "draft"; content: SiteContent }
  | { type: "scrollTo"; id: string };

export default function Site({ initial }: { initial: SiteContent }) {
  const [content, setContent] = useState(initial);
  const [preview, setPreview] = useState(false);

  const visible = useMemo(() => content.sections.filter((s) => !s.hidden), [content.sections]);
  const links = useMemo(() => siteLinks(content), [content]);

  const scrollTo = useCallback((id: string) => document.getElementById(id)?.scrollIntoView(), []);

  // ── Live preview from the dashboard ──
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("preview")) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- query string only exists client-side
    setPreview(true);
    const onMessage = (e: MessageEvent<PreviewMessage>) => {
      if (e.origin !== window.location.origin || !e.data || typeof e.data !== "object") return;
      if (e.data.type === "draft") setContent(e.data.content);
      if (e.data.type === "scrollTo") scrollTo(e.data.id);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "preview-ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, [scrollTo]);

  let number = 0;

  return (
    <div className="s" style={themeStyle(content)}>
      <SiteNav links={links} home />
      <Pointer />
      <main id="main">
        {visible.map((s) => {
          const index = s.type === "hero" ? 0 : ++number;
          return (
            <div key={s.id} id={s.id} data-section={s.type} className={preview ? "relative group/preview" : undefined}>
              {renderSection(content, s, index)}
              {preview && (
                <button
                  type="button"
                  onClick={() => window.parent.postMessage({ type: "focus", id: s.id }, window.location.origin)}
                  className="absolute top-24 right-4 z-30 opacity-0 group-hover/preview:opacity-100 transition-opacity bg-accent text-white text-label uppercase tracking-[0.14em] px-3 py-2 shadow-lg"
                >
                  Edit {sectionLabel(content, s)} ✎
                </button>
              )}
              {preview && (
                <span
                  className="pointer-events-none absolute inset-0 z-20 ring-2 ring-inset ring-accent/0 group-hover/preview:ring-accent/60 transition-[box-shadow]"
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </main>
      <SiteFooter connect={content.connect} />
    </div>
  );
}

function renderSection(c: SiteContent, section: Section, index: number) {
  switch (section.type) {
    case "hero":
      return <HeroSection hero={c.hero} />;
    case "build":
      return c.process ? <BuildSection process={c.process} /> : null;
    case "work":
      return <WorkSection projects={shownProjects(c)} />;
    case "about":
      return <AboutSection about={c.about} />;
    case "writing":
      return c.writing ? <WritingSection writing={c.writing} /> : null;
    case "connect":
      return <ContactSection connect={c.connect} />;
    case "photography":
      return <PhotoWall label={c.photography.label} photos={c.photography.photos} />;
    case "text":
      return <div className="custom"><TextSection section={section} index={index} /></div>;
    case "feature":
      return <div className="custom"><FeatureSection section={section} index={index} /></div>;
    case "highlights":
      return <div className="custom"><HighlightsSection section={section} index={index} /></div>;
    case "links":
      return <div className="custom"><LinksSection section={section} index={index} /></div>;
  }
}
