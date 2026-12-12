import { github, guard } from "@/app/lib/admin";
import { listImages, saveUpload } from "@/app/lib/store";

export const dynamic = "force-dynamic";

const ALLOWED = /\.(jpe?g|png|webp|gif|avif|pdf)$/i;
// Vercel caps a request body at about 4.5 MB, so deployed uploads stay under that.
const MAX_BYTES = github ? 4 * 1024 * 1024 : 15 * 1024 * 1024;

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    return Response.json({ images: await listImages() });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Couldn't list images." }, { status: 502 });
  }
}

export async function POST(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  if (process.env.NODE_ENV === "production" && !github) {
    return Response.json({ error: "Uploading needs GITHUB_TOKEN and GITHUB_REPO set on the server." }, { status: 503 });
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file sent." }, { status: 400 });
  if (!ALLOWED.test(file.name)) {
    return Response.json({ error: "Use a JPG, PNG, WebP, GIF, AVIF or PDF." }, { status: 415 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: `File is over ${MAX_BYTES / 1024 / 1024} MB. Shrink it first.` }, { status: 413 });
  }

  try {
    return Response.json({ path: await saveUpload(file), deploying: !!github });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Upload failed." }, { status: 502 });
  }
}
