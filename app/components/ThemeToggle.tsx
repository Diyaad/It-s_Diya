"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

function SunIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
      <circle cx="7.5" cy="7.5" r="3.1" stroke="currentColor" strokeWidth="1.1" />
      <g stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
        <path d="M7.5 0.75V2.1" />
        <path d="M7.5 12.9V14.25" />
        <path d="M14.25 7.5H12.9" />
        <path d="M2.1 7.5H0.75" />
        <path d="M12.37 2.63L11.44 3.56" />
        <path d="M3.56 11.44L2.63 12.37" />
        <path d="M12.37 12.37L11.44 11.44" />
        <path d="M3.56 3.56L2.63 2.63" />
      </g>
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
      <path
        d="M13.2 9.35A5.85 5.85 0 1 1 5.65 1.8a5.85 5.85 0 0 0 7.55 7.55Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    // data-theme only exists client-side (set by the no-flash script) — read once on mount.
    const current = document.documentElement.getAttribute("data-theme") as Theme | null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(current === "dark" ? "dark" : "light");
  }, []);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      // localStorage unavailable — theme just won't persist across visits
    }
  };

  // Avoid a mismatched icon flash before the client reads the real value.
  if (theme === null) {
    return <span className="inline-block w-9 h-9 -m-[10.5px]" aria-hidden="true" />;
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      className="inline-flex items-center justify-center w-9 h-9 -m-[10.5px] text-text-muted hover:text-text-primary transition-colors"
    >
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
