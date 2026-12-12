import { cookies } from "next/headers";
import { adminEnabled, checkPassword, newSession, SESSION_COOKIE } from "@/app/lib/admin";

export const dynamic = "force-dynamic";

const sameOrigin = (req: Request) => {
  const o = req.headers.get("origin");
  return !o || o === new URL(req.url).origin;
};

export async function POST(req: Request) {
  if (!adminEnabled) return new Response("Not found", { status: 404 });
  if (!sameOrigin(req)) return Response.json({ error: "Cross-site request refused." }, { status: 403 });
  const { password } = (await req.json().catch(() => ({}))) as { password?: string };
  if (typeof password !== "string" || !checkPassword(password)) {
    // A short pause makes guessing slow.
    await new Promise((r) => setTimeout(r, 800));
    return Response.json({ error: "Wrong password." }, { status: 401 });
  }
  const s = newSession();
  (await cookies()).set(SESSION_COOKIE, s.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: s.maxAge,
  });
  return Response.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "Cross-site request refused." }, { status: 403 });
  (await cookies()).delete(SESSION_COOKIE);
  return Response.json({ ok: true });
}
