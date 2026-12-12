import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { content } from "@/app/lib/content";
import { shownProjects, siteLinks, themeStyle } from "@/app/lib/schema";
import { SiteFooter } from "@/app/components/site/Sections";
import CaseStudy from "./CaseStudy";
import Pointer from "@/app/components/site/Pointer";

// Only projects in the Work list get a page.
const projects = shownProjects(content);

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

// Each project page gets its own tab title and link-preview text.
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) return {};
  return { title: project.title, description: project.description };
}

export default async function WorkPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const index = projects.findIndex((p) => p.slug === slug);
  if (index === -1) notFound();

  return (
    <div className="s" style={themeStyle(content)}>
      <CaseStudy project={projects[index]} next={projects[(index + 1) % projects.length]} links={siteLinks(content)} />
      <SiteFooter connect={content.connect} />
      <Pointer />
    </div>
  );
}
