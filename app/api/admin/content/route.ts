import { readFile, rename, writeFile } from "node:fs/promises";
import { adminEnabled, CONTENT_PATH, validateContent } from "@/app/lib/admin";
import type { SiteContent } from "@/app/lib/content";

export const dynamic = "force-dynamic";

const notFound = () => new Response("Not found", { status: 404 });

export async function GET() {
  if (!adminEnabled) return notFound();
  const raw = await readFile(CONTENT_PATH, "utf8");
  return new Response(raw, { headers: { "content-type": "application/json" } });
}

export async function PUT(req: Request) {
  if (!adminEnabled) return notFound();

  let body: SiteContent;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const problem = validateContent(body);
  if (problem) return Response.json({ error: problem }, { status: 422 });

  // Write-then-rename so a crash mid-save never leaves a half-written file.
  const tmp = CONTENT_PATH + ".tmp";
  await writeFile(tmp, JSON.stringify(body, null, 2) + "\n");
  await rename(tmp, CONTENT_PATH);
  return Response.json({ ok: true });
}
