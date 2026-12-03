import { access, mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { adminEnabled, PUBLIC_DIR, UPLOAD_DIR } from "@/app/lib/admin";

export const dynamic = "force-dynamic";

const ALLOWED = /\.(jpe?g|png|webp|gif|avif|pdf)$/i;
const MAX_BYTES = 15 * 1024 * 1024;

const IMAGE = /\.(jpe?g|png|webp|gif|avif)$/i;

// The image library: every image already in /public, newest uploads first.
export async function GET() {
  if (!adminEnabled) return new Response("Not found", { status: 404 });
  const entries = await readdir(PUBLIC_DIR, { recursive: true, withFileTypes: true });
  const images = entries
    .filter((e) => e.isFile() && IMAGE.test(e.name))
    .map((e) => "/" + path.relative(PUBLIC_DIR, path.join(e.parentPath, e.name)).split(path.sep).join("/"))
    .sort((a, b) => Number(b.startsWith("/uploads/")) - Number(a.startsWith("/uploads/")) || a.localeCompare(b));
  return Response.json({ images });
}

export async function POST(req: Request) {
  if (!adminEnabled) return new Response("Not found", { status: 404 });

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file sent." }, { status: 400 });
  if (!ALLOWED.test(file.name)) {
    return Response.json({ error: "Use a JPG, PNG, WebP, GIF, AVIF or PDF." }, { status: 415 });
  }
  if (file.size > MAX_BYTES) return Response.json({ error: "File is over 15 MB." }, { status: 413 });

  // Lowercase, hyphenated names — spaces in /public paths are awkward in URLs.
  const ext = path.extname(file.name).toLowerCase();
  const base =
    path
      .basename(file.name, path.extname(file.name))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "upload";

  await mkdir(UPLOAD_DIR, { recursive: true });

  // Never overwrite an existing upload — another section may still use it.
  let name = base + ext;
  for (let n = 2; ; n++) {
    try {
      await access(path.join(UPLOAD_DIR, name));
      name = `${base}-${n}${ext}`;
    } catch {
      break;
    }
  }

  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return Response.json({ path: `/uploads/${name}` });
}
