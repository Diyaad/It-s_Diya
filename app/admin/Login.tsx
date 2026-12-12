"use client";

import { useState } from "react";
import { INPUT, LABEL } from "./ui";

export default function Login() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) window.location.reload();
    else {
      setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Couldn't sign in.");
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-bg text-text-primary grid place-items-center px-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-6">
        <div>
          <p className={LABEL}>Studio</p>
          <h1 className="font-display text-h1 mt-2">Sign in to edit your site</h1>
        </div>
        <label className="block">
          <span className={`${LABEL} block mb-2`}>Password</span>
          <input className={INPUT} type="password" autoComplete="current-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="text-caption text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy || !password}
          className="w-full text-label uppercase tracking-[0.14em] px-4 py-3 bg-text-primary text-bg disabled:opacity-30"
        >
          {busy ? "Checking…" : "Sign in →"}
        </button>
      </form>
    </main>
  );
}
