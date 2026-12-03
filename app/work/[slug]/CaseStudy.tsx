import Link from "next/link";
import SiteNav from "@/app/components/site/SiteNav";
import ProjectScene from "@/app/components/site/ProjectScene";
import type { Project } from "@/app/lib/schema";

// A project's own page: name, a short animation, a brief description and a small link.
export default function CaseStudy({
  project,
  next,
  links,
}: {
  project: Project;
  next: Project;
  links: { id: string; label: string }[];
}) {
  return (
    <>
      <SiteNav links={links} current="work" />
      <main id="main" className="dark band proj">
        <div className="wrap">
          <Link className="back" href="/#work">
            ← All work
          </Link>
          <p className="label">
            {project.descriptor}, {project.year}
          </p>
          <h1>
            {project.title}
            <span className="red">.</span>
          </h1>
          <ProjectScene project={project} />
          <div className="pdesc">
            <p>{project.description}</p>
            {project.tools && <p className="made">Made with {project.tools}</p>}
            {project.link && (
              <a className="small" href={project.link} target="_blank" rel="noopener noreferrer">
                {project.linkLabel || "View project"} ↗
              </a>
            )}
          </div>
          {next.slug !== project.slug && (
            <Link className="next" href={`/work/${next.slug}`}>
              <span>Next project</span>
              <b>{next.title} →</b>
            </Link>
          )}
        </div>
      </main>
    </>
  );
}
