import { access, mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { CONTENT_PATH, github, PUBLIC_DIR, UPLOAD_DIR } from "./admin";
import type { SiteContent } from "./schema";

// Where the dashboard reads and writes: the files on disk locally, or the
// GitHub repo when deployed (each save is a commit, which Vercel redeploys).

const IMAGE = /\.(jpe?g|png|webp|gif|avif)$/i;
const CONTENT_FILE = "content/site.json";

async function gh(pathname: string, init?: RequestInit) {
  const g = github!;
  const res = await fetch(`https://api.github.com/repos/${g.repo}${pathname}`, {
    ...init,
    cache: "no-store",
    headers: {
      authorization: `Bearer ${g.token}`,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      ...(init?.body ? { "content-type": "application/json" } : {}),
    },
  });
  if (!res.ok && res.status !== 404) {
    const msg = ((await res.json().catch(() => ({}))) as { message?: string }).message;
    throw new Error(`GitHub said: ${msg ?? res.statusText} (${res.status}). Check GITHUB_TOKEN and GITHUB_REPO.`);
  }
  return res;
}

const ref = () => `ref=${encodeURIComponent(github!.branch)}`;
const encodePath = (p: string) => p.split("/").map(encodeURIComponent).join("/");

async function ghFile(p: string): Promise<{ sha: string; text: string } | null> {
  const res = await gh(`/contents/${encodePath(p)}?${ref()}`);
  if (res.status === 404) return null;
  const j = (await res.json()) as { sha: string; content: string };
  return { sha: j.sha, text: Buffer.from(j.content, "base64").toString("utf8") };
}

async function ghPut(p: string, base64: string, message: string, sha?: string) {
  await gh(`/contents/${encodePath(p)}`, {
    method: "PUT",
    body: JSON.stringify({ message, content: base64, branch: github!.branch, ...(sha ? { sha } : {}) }),
  });
}

// The latest saved content: from the repo, so it's current even before the redeploy finishes.
export async function readContent(): Promise<string> {
  if (!github) return readFile(CONTENT_PATH, "utf8");
  const f = await ghFile(CONTENT_FILE);
  if (!f) throw new Error(`${CONTENT_FILE} not found on ${github.branch}.`);
  return f.text;
}

export async function writeContent(c: SiteContent) {
  const text = JSON.stringify(c, null, 2) + "\n";
  if (!github) {
    // Write-then-rename so a crash mid-save never leaves a half-written file.
    const tmp = CONTENT_PATH + ".tmp";
    await writeFile(tmp, text);
    await rename(tmp, CONTENT_PATH);
    return;
  }
  const current = await ghFile(CONTENT_FILE);
  await ghPut(CONTENT_FILE, Buffer.from(text).toString("base64"), "Update site content from Studio", current?.sha);
}

// The image library: every image in /public, newest uploads first.
export async function listImages(): Promise<string[]> {
  let images: string[];
  if (!github) {
    const entries = await readdir(PUBLIC_DIR, { recursive: true, withFileTypes: true });
    images = entries
      .filter((e) => e.isFile() && IMAGE.test(e.name))
      .map((e) => "/" + path.relative(PUBLIC_DIR, path.join(e.parentPath, e.name)).split(path.sep).join("/"));
  } else {
    const res = await gh(`/git/trees/${encodeURIComponent(github.branch)}?recursive=1`);
    const j = (await res.json()) as { tree?: { path: string; type: string }[] };
    images = (j.tree ?? []).filter((t) => t.type === "blob" && t.path.startsWith("public/") && IMAGE.test(t.path)).map((t) => t.path.slice("public".length));
  }
  return images.sort((a, b) => Number(b.startsWith("/uploads/")) - Number(a.startsWith("/uploads/")) || a.localeCompare(b));
}

// Store an upload under /uploads with a unique, URL-friendly name; returns its public path.
export async function saveUpload(file: File): Promise<string> {
  const ext = path.extname(file.name).toLowerCase();
  const base =
    path
      .basename(file.name, path.extname(file.name))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "upload";
  const bytes = Buffer.from(await file.arrayBuffer());

  // Never overwrite an existing upload: another section may still use it.
  const taken = async (name: string) => {
    if (!github) return access(path.join(UPLOAD_DIR, name)).then(() => true, () => false);
    return (await gh(`/contents/public/uploads/${encodeURIComponent(name)}?${ref()}`)).status !== 404;
  };
  let name = base + ext;
  for (let n = 2; await taken(name); n++) name = `${base}-${n}${ext}`;

  if (!github) {
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, name), bytes);
  } else {
    await ghPut(`public/uploads/${name}`, bytes.toString("base64"), `Upload ${name} from Studio`);
  }
  return `/uploads/${name}`;
}
