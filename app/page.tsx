import Site from "@/app/components/Site";
import { content } from "@/app/lib/content";

// Sections, order, colors and copy all come from content/site.json (edit via /admin).
export default function Home() {
  return <Site initial={content} />;
}
