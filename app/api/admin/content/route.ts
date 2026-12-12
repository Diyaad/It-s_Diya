import { github, guard, validateContent } from "@/app/lib/admin";
import { readContent, writeContent } from "@/app/lib/store";
import type { SiteContent } from "@/app/lib/content";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    return new Response(await readContent(), { headers: { "content-type": "application/json" } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Couldn't read content." }, { status: 502 });
  }
}

export async function PUT(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  if (process.env.NODE_ENV === "production" && !github) {
    return Response.json({ error: "Saving needs GITHUB_TOKEN and GITHUB_REPO set on the server." }, { status: 503 });
  }

  let body: SiteContent;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const problem = validateContent(body);
  if (problem) return Response.json({ error: problem }, { status: 422 });

  try {
    await writeContent(body);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Save failed." }, { status: 502 });
  }
  // On GitHub the live site updates once the redeploy finishes.
  return Response.json({ ok: true, deploying: !!github });
}
