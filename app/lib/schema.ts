// Shape of content/site.json. Kept free of the JSON import itself so the
// dashboard can use these types and helpers without bundling the content.

export interface Project {
  slug: string;
  title: string;
  descriptor: string;
  year: string;
  tools: string;
  description: string;
  image: string;
  imagePosition?: string;
  imageZoom?: number;
  link?: string;
  // The one number that sums the project up — shown on its placeholder visual.
  stat?: { value: string; label: string };
  // Use the real cover image on the case study page instead of the placeholder.
  showImage?: boolean;
  // Left out of the Work list and gets no page of its own.
  hidden?: boolean;
  // Text for the small link at the end of the project page, e.g. "Open in Figma".
  linkLabel?: string;
}

export interface Post {
  title: string;
  // The month it went up, e.g. "November 2026".
  month: string;
  href: string;
}


export interface Photo {
  src: string;
  alt: string;
  position?: string;
}

export interface LinkItem {
  label: string;
  href: string;
}

// Built-in sections render their own block of content above; custom ones
// carry their content inline so any number of them can be added.
export type BuiltInType = "hero" | "build" | "work" | "about" | "photography" | "writing" | "connect";

export type Section =
  | { id: string; type: BuiltInType; hidden?: boolean }
  | { id: string; type: "text"; hidden?: boolean; label: string; heading: string; body: string }
  | {
      id: string;
      type: "feature";
      hidden?: boolean;
      label: string;
      heading: string;
      body: string;
      image: string;
      imagePosition?: string;
      imageSide: "left" | "right";
    }
  | {
      id: string;
      type: "highlights";
      hidden?: boolean;
      label: string;
      items: { value: string; caption: string }[];
    }
  | {
      id: string;
      type: "links";
      hidden?: boolean;
      label: string;
      items: { title: string; description: string; href: string }[];
    };

export interface Theme {
  // Base hue on the OKLCH color wheel (0–360). The page travels from this hue
  // to its complement (+180°) as you scroll, stop by stop.
  hue: number;
  // Which way around the wheel the hue travels: 1 = clockwise, -1 = counter.
  direction: 1 | -1;
}

export interface HeroImage {
  src: string;
  alt: string;
  position?: string;
}

export interface SiteContent {
  theme: Theme;
  hero: {
    name: string;
    tagline: string;
    headline: string;
    subheading: string;
    location: string;
    images: HeroImage[];
  };
  about: {
    label: string;
    paragraphs: string[];
    image: string;
    imageAlt: string;
    imagePosition?: string;
    // Small tag on the photo, e.g. where it was taken.
    caption?: string;
  };
  projects: Project[];
  // The photo wall: the first WALL_SIZE photos show on the site.
  photography: { label: string; photos: Photo[] };
  connect: { label: string; heading: string; email: string; links: LinkItem[]; footer: string };
  // Monthly writing, newest first.
  writing?: { label: string; intro: string; profile?: string; posts: Post[] };
  sections: Section[];
}

export const SECTION_NAMES: Record<Section["type"], string> = {
  hero: "Hero",
  build: "Process",
  work: "Work",
  about: "About",
  writing: "Writing",
  photography: "Photo walk",
  connect: "Connect",
  text: "Text",
  feature: "Feature",
  highlights: "Highlights",
  links: "Links",
};

// How many photos the wall shows (the first ones in the list).
export const WALL_SIZE = 12;


// The visible label a section shows in its header and in the nav.
export function sectionLabel(c: SiteContent, s: Section): string {
  switch (s.type) {
    case "hero":
      return "Intro";
    case "build":
      return "Process";
    case "work":
      return "Work";
    case "about":
      return c.about.label;
    case "writing":
      return c.writing?.label || "Writing";
    case "photography":
      return c.photography.label;
    case "connect":
      return c.connect.label;
    default:
      return s.label || SECTION_NAMES[s.type];
  }
}

// The resume is whichever Connect link points at a PDF.
export function resumeHref(c: SiteContent): string | undefined {
  return c.connect.links.find((l) => l.href.toLowerCase().endsWith(".pdf"))?.href;
}

// The nav: every visible section after the hero, in page order. The photo
// wall goes by a shorter name there so the bar fits on one line on phones.
export function siteLinks(c: SiteContent): { id: string; label: string }[] {
  return c.sections
    .filter((s) => !s.hidden && s.type !== "hero")
    .map((s) => ({ id: s.id, label: s.type === "photography" ? "Photos" : sectionLabel(c, s) }));
}

// Projects shown in the Work list, in order.
export const shownProjects = (c: SiteContent) => c.projects.filter((p) => !p.hidden);
