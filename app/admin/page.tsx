import { readFile } from "node:fs/promises";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminEnabled, CONTENT_PATH } from "@/app/lib/admin";
import type { SiteContent } from "@/app/lib/schema";
import Dashboard from "./Dashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio · Diya Adhikari",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  if (!adminEnabled) notFound();
  // Read from disk rather than importing, so a refresh always shows the latest save.
  const initial = JSON.parse(await readFile(CONTENT_PATH, "utf8")) as SiteContent;
  return <Dashboard initial={initial} />;
}
