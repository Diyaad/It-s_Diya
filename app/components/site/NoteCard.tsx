"use client";

import { useRef, useState } from "react";
import { gsap, reducedMotion } from "@/app/lib/gsap";

// A sheet of lined notepaper. On Send it folds into a paper plane and flies
// off while the note goes to /api/notes. If notes aren't switched on, or the
// send fails, the paper unfolds again with the text kept and an email link.

const MAX = 2000;
type State = "idle" | "sending" | "sent" | "error";

export default function NoteCard({ email }: { email: string }) {
  const paper = useRef<HTMLDivElement>(null);
  const plane = useRef<SVGSVGElement>(null);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [from, setFrom] = useState("");
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState("");

  const mailto = `mailto:${email}?subject=${encodeURIComponent("A note from your portfolio")}&body=${encodeURIComponent(
    `${message}${name ? `\n\n— ${name}` : ""}`,
  )}`;

  // Fold, then fly along a curve up and off to the right.
  const fly = () =>
    new Promise<void>((done) => {
      const p = paper.current, pl = plane.current;
      if (!p || !pl || reducedMotion()) return done();
      gsap
        .timeline({ onComplete: () => done() })
        .to(p, { scaleY: 0.08, duration: 0.32, ease: "power2.in" })
        .to(p, { scaleX: 0.16, rotate: -12, duration: 0.28, ease: "power2.in" })
        .set(p, { opacity: 0 })
        .fromTo(pl, { opacity: 0, scale: 0.3, x: 0, y: 0, rotate: 0 }, { opacity: 1, scale: 1, duration: 0.25, ease: "back.out(2)" }, "-=0.08")
        .to(pl, {
          motionPath: { path: [{ x: -70, y: 10 }, { x: 60, y: -120 }, { x: 380, y: -330 }, { x: 900, y: -640 }], curviness: 1.4, autoRotate: true },
          duration: 1.5,
          ease: "power1.in",
        })
        .to(pl, { opacity: 0, duration: 0.25 }, "-=0.3");
    });

  // Bring the paper back, unfolding (after an error) or as a fresh sheet.
  const land = () => {
    const p = paper.current;
    if (!p) return;
    gsap.set(plane.current, { opacity: 0, x: 0, y: 0, rotate: 0 });
    if (reducedMotion()) return void gsap.set(p, { clearProps: "all" });
    gsap.fromTo(p, { opacity: 0, scale: 0.9, rotate: 4, y: 20 }, { opacity: 1, scale: 1, scaleX: 1, scaleY: 1, rotate: 0, y: 0, duration: 0.5, ease: "back.out(1.7)", clearProps: "all" });
  };

  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!message.trim() || state === "sending") return;
    const website = (new FormData(e.currentTarget).get("website") as string) || "";
    setState("sending");
    setError("");
    const request = fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, name, email: from, website }),
    })
      .then(async (r) => ({ ok: r.ok, error: ((await r.json().catch(() => ({}))) as { error?: string }).error }))
      .catch(() => ({ ok: false, error: "No connection. Try again?" }));
    const [result] = await Promise.all([request, fly()]);
    if (result.ok) {
      setState("sent");
      setMessage("");
      setName("");
      setFrom("");
    } else {
      setState("error");
      setError(result.error || "The note didn't send.");
    }
    land();
  };

  const again = () => {
    setState("idle");
    land();
  };

  return (
    <form className="note" onSubmit={send} aria-label="Leave Diya a note">
      <div className="paper" ref={paper}>
        {state === "sent" ? (
          <div className="sent" role="status">
            <p className="big">Sent. Thank you!</p>
            <p>Your note is on its way to me.</p>
            <button type="button" className="send" onClick={again}>
              Write another
            </button>
          </div>
        ) : (
          <>
            <p className="to">To: Diya</p>
            <label className="vh" htmlFor="note-msg">
              Your note
            </label>
            <textarea
              id="note-msg"
              rows={5}
              maxLength={MAX}
              required
              placeholder="Write me a note…"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <div className="from">
              <label className="vh" htmlFor="note-name">
                Your name
              </label>
              <input id="note-name" autoComplete="name" maxLength={80} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
              <label className="vh" htmlFor="note-email">
                Your email, if you&apos;d like a reply
              </label>
              <input id="note-email" type="email" autoComplete="email" maxLength={200} placeholder="Email, for a reply" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <div className="foot-row">
              <span className="count">
                {message.length} / {MAX}
              </span>
              <button type="submit" className="send" disabled={!message.trim() || state === "sending"}>
                {state === "sending" ? "Sending…" : "Send it"}
                <svg width="18" height="18" viewBox="0 0 32 32" aria-hidden="true">
                  <path d="M2 4l28 12L2 28l7-12z" fill="currentColor" />
                </svg>
              </button>
            </div>
            {state === "error" && (
              <p className="err" role="alert">
                {error}{" "}
                <a href={mailto}>Email it instead ↗</a>
              </p>
            )}
          </>
        )}
      </div>
      <svg className="plane" ref={plane} width="72" height="72" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M2 4l28 12L9 16z" fill="#f2efe8" />
        <path d="M2 28l28-12L9 16z" fill="#d9d2c4" />
        <path d="M9 16h21" stroke="#dc143c" strokeWidth="1" />
      </svg>
    </form>
  );
}
