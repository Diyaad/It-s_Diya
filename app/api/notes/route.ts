import { content } from "@/app/lib/content";

// Notes from the contact section's paper plane, delivered by email through
// Resend's HTTP API (plain fetch, no SDK). To switch it on, set in Vercel:
//   RESEND_API_KEY   your Resend API key
//   NOTES_TO_EMAIL   optional; defaults to the email in content/site.json
//   NOTES_FROM       optional; defaults to Resend's test sender, which can only
//                    deliver to the address your Resend account uses
// Until RESEND_API_KEY is set this answers 503, and the page offers to open
// the visitor's email app with the note filled in instead.

const LIMITS = { message: 2000, name: 80, email: 200 };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// A few notes per visitor per ten minutes. In memory, so it resets when the
// server does; enough to stop a script hammering the form.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const seen = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (seen.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  seen.set(ip, recent);
  if (seen.size > 5000) seen.clear();
  return recent.length > MAX_PER_WINDOW;
}

const reply = (status: number, error?: string) => Response.json(error ? { error } : { ok: true }, { status });

export async function POST(req: Request) {
  // Only the site itself may post here.
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  try {
    if (!origin || !host || new URL(origin).host !== host) return reply(403, "Not allowed.");
  } catch {
    return reply(403, "Not allowed.");
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply(400, "That didn't come through. Try again?");
  }
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const message = text(body.message), name = text(body.name), email = text(body.email);

  // A hidden field people never see; bots tend to fill it in.
  if (text(body.website)) return reply(200);
  if (!message) return reply(400, "Write a little something first.");
  if (message.length > LIMITS.message) return reply(400, `Keep it under ${LIMITS.message} characters.`);
  if (name.length > LIMITS.name) return reply(400, "That name is a bit long.");
  if (email && (email.length > LIMITS.email || !EMAIL.test(email))) return reply(400, "That email doesn't look right.");

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (limited(ip)) return reply(429, "That's a lot of notes. Try again in a few minutes.");

  const key = process.env.RESEND_API_KEY;
  if (!key) return reply(503, "Notes aren't switched on yet.");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.NOTES_FROM || "Portfolio notes <onboarding@resend.dev>",
      to: [process.env.NOTES_TO_EMAIL || content.connect.email],
      subject: `A note from ${name || "someone"} on your portfolio`,
      text: `${message}\n\n— ${name || "No name given"}${email ? ` (${email})` : ""}`,
      ...(email ? { reply_to: email } : {}),
    }),
  }).catch(() => null);

  if (!res?.ok) return reply(502, "The note got lost on the way. Try again?");
  return reply(200);
}
