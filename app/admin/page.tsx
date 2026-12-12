import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminEnabled, canSave, isAuthed, needsLogin } from "@/app/lib/admin";
import { readContent } from "@/app/lib/store";
import type { SiteContent } from "@/app/lib/schema";
import Dashboard from "./Dashboard";
import Login from "./Login";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio · Diya Adhikari",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  if (!adminEnabled) notFound();
  if (!(await isAuthed())) return <Login />;
  // Read the stored copy rather than importing, so a refresh always shows the latest save.
  const initial = JSON.parse(await readContent()) as SiteContent;
  return <Dashboard initial={initial} signOut={needsLogin} canSave={canSave} />;
}
