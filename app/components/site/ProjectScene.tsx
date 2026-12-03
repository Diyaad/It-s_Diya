"use client";

import { useMemo, useRef } from "react";
import Image from "next/image";
import { useGSAP, reducedMotion } from "@/app/lib/gsap";
import { SCENES } from "@/app/lib/scenes";
import type { Project } from "@/app/lib/schema";

// The project's looping animation, with a Pause button. Projects without a
// scene show their cover image instead.
export default function ProjectScene({ project }: { project: Project }) {
  const stage = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const scene = SCENES[project.slug];
  const svg = useMemo(() => scene?.svg() ?? "", [scene]);

  useGSAP(
    () => {
      const root = stage.current;
      if (!scene || !root) return;
      const t = scene.timeline((s) => [...root.querySelectorAll(s)]);
      timeline.current = t;
      if (reducedMotion()) {
        t.pause("end");
        if (button.current) button.current.textContent = "Play";
      }
      return () => {
        t.kill();
        timeline.current = null;
      };
    },
    { dependencies: [project.slug] },
  );

  const toggle = () => {
    const t = timeline.current, b = button.current;
    if (!t || !b) return;
    if (t.paused()) t.play();
    else t.pause();
    b.textContent = t.paused() ? "Play" : "Pause";
  };

  if (!scene) {
    return (
      <figure className="anim">
        <div className="pstage">
          <Image src={project.image} alt={project.title} fill sizes="(max-width: 1340px) 92vw, 1240px" style={{ objectFit: "cover", objectPosition: project.imagePosition ?? "center" }} />
        </div>
      </figure>
    );
  }

  return (
    <figure className="anim">
      <div className="pstage" ref={stage} role="img" aria-label={scene.alt}>
        <svg viewBox="0 0 1600 900" fontFamily="var(--font-archivo), Helvetica Neue, Arial, sans-serif" dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
      <button type="button" className="pp" ref={button} onClick={toggle}>
        Pause
      </button>
    </figure>
  );
}
