"use client";

import { useEffect, useRef, useState } from "react";

export default function CopyEmail({ email }: { email: string }) {
  const [label, setLabel] = useState("Copy email");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setLabel("Copied");
    } catch {
      setLabel("Select the address to copy");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLabel("Copy email"), 2200);
  };

  return (
    <button type="button" onClick={copy}>
      {label}
    </button>
  );
}
