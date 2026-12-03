"use client";

import { useEffect, useRef, useState } from "react";
import type { SiteContent } from "@/app/lib/schema";
import { LABEL, Segmented } from "./ui";

const DEVICES = {
  desktop: { width: 1440, height: 900, label: "Desktop" },
  mobile: { width: 390, height: 844, label: "Phone" },
} as const;

type Device = keyof typeof DEVICES;

// The real homepage in an iframe, fed the unsaved draft over postMessage so
// edits show instantly. Clicking "Edit" on a section in the preview reports
// back through onFocus.
export default function Preview({
  data,
  focusId,
  onFocus,
}: {
  data: SiteContent;
  focusId: string | null;
  onFocus: (sectionId: string) => void;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [ready, setReady] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const post = (msg: unknown) => frameRef.current?.contentWindow?.postMessage(msg, window.location.origin);

  useEffect(() => {
    const ro = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }));
    if (boxRef.current) ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return;
      if (e.data?.type === "preview-ready") setReady(true);
      if (e.data?.type === "focus") onFocus(e.data.id);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onFocus]);

  // Push the draft (debounced so typing doesn't replay every animation).
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => post({ type: "draft", content: data }), 220);
    return () => clearTimeout(id);
  }, [data, ready]);

  // Scroll after the pending draft lands, so a just-added section exists.
  useEffect(() => {
    if (!ready || !focusId) return;
    const id = setTimeout(() => post({ type: "scrollTo", id: focusId }), 400);
    return () => clearTimeout(id);
  }, [focusId, ready]);

  // Real device viewport, scaled down to fit the pane.
  const { width, height } = DEVICES[device];
  const scale = box.w && box.h ? Math.min(1, (box.w - 32) / width, (box.h - 32) / height) : 0.3;

  return (
    <div className="flex flex-col h-full">
      <div className="h-16 flex items-center justify-between gap-3 px-5 border-b border-border shrink-0">
        <span className={`${LABEL} flex items-center gap-2`}>
          <span className={`w-1.5 h-1.5 rounded-full ${ready ? "bg-emerald-500 animate-pulse" : "bg-border"}`} />
          Live preview
        </span>
        <div className="flex items-center gap-2">
          <Segmented
            label={undefined}
            value={device}
            onChange={setDevice}
            options={Object.entries(DEVICES).map(([value, d]) => ({ value: value as Device, label: d.label }))}
          />
          <button
            type="button"
            className={`${LABEL} hover:text-text-primary px-2`}
            onClick={() => {
              setReady(false);
              setReloadKey((k) => k + 1);
            }}
            title="Reload preview"
          >
            ↻
          </button>
        </div>
      </div>
      <div ref={boxRef} className="flex-1 min-h-0 bg-surface overflow-hidden flex justify-center items-start p-4">
        <div
          className="bg-bg shadow-[0_20px_60px_rgba(0,0,0,0.12)] origin-top overflow-hidden shrink-0 transition-[width] duration-500"
          style={{
            width,
            height,
            transform: `scale(${scale})`,
            borderRadius: device === "mobile" ? 28 / scale : 6 / scale,
          }}
        >
          <iframe key={reloadKey} ref={frameRef} src="/?preview=1" title="Site preview" className="w-full h-full border-0" />
        </div>
      </div>
      <p className="px-5 py-3 text-caption text-text-muted border-t border-border">
        Hover a section in the preview and click <span className="text-text-primary">Edit</span> to jump to it.
      </p>
    </div>
  );
}
