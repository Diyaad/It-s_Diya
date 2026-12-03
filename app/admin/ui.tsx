"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, Reorder, useDragControls } from "framer-motion";

// ─── Shared styles ───────────────────────────────────────────────────────────

export const LABEL = "text-label uppercase tracking-[0.14em] text-text-muted";
export const INPUT =
  "w-full bg-bg border border-border px-3 py-2.5 text-body leading-[1.5] text-text-primary placeholder:text-text-muted/50 focus:outline-none focus:border-live focus:shadow-[0_0_0_3px_color-mix(in_oklch,var(--color-live)_18%,transparent)] transition-[border-color,box-shadow]";
export const BTN =
  "text-label uppercase tracking-[0.14em] px-3 py-2 border border-border bg-bg text-text-muted hover:text-text-primary hover:border-text-primary transition-colors disabled:opacity-30 disabled:pointer-events-none";

export const pad = (n: number) => String(n).padStart(2, "0");

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// ─── Fields ──────────────────────────────────────────────────────────────────

export function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
  multiline,
  rows = 4,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  multiline?: boolean;
  rows?: number;
}) {
  return (
    <label className="block">
      <span className={`${LABEL} block mb-2`}>{label}</span>
      {multiline ? (
        <textarea
          className={`${INPUT} resize-y`}
          rows={rows}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input className={INPUT} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
      {hint && <span className="block text-caption text-text-muted mt-1.5">{hint}</span>}
    </label>
  );
}

export function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{children}</div>;
}

export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label?: string;
  value: T;
  options: { value: T; label: React.ReactNode }[];
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div>
      {label && <span className={`${LABEL} block mb-2`}>{label}</span>}
      <div className="inline-flex border border-border p-1 gap-1 bg-bg">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            onClick={() => onChange(o.value)}
            className={`relative px-3 py-1.5 text-caption transition-colors ${
              value === o.value ? "text-bg" : "text-text-muted hover:text-text-primary"
            }`}
          >
            {value === o.value && (
              <motion.span layoutId={`seg-${id}`} className="absolute inset-0 bg-text-primary" transition={{ type: "spring", bounce: 0.2, duration: 0.4 }} />
            )}
            <span className="relative">{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function IconBtn({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="w-8 h-8 flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface disabled:opacity-25 disabled:pointer-events-none transition-colors"
    >
      {children}
    </button>
  );
}

// ─── Uploads & image library ─────────────────────────────────────────────────

export async function upload(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/admin/upload", { method: "POST", body: form });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? "Upload failed");
  libraryCache = null;
  return json.path;
}

let libraryCache: Promise<string[]> | null = null;
function loadLibrary() {
  libraryCache ??= fetch("/api/admin/upload")
    .then((r) => r.json())
    .then((j) => j.images as string[])
    .catch(() => []);
  return libraryCache;
}

const isImagePath = (v: string) => /\.(jpe?g|png|webp|gif|avif)$/i.test(v);

function Library({ onPick, onClose }: { onPick: (src: string) => void; onClose: () => void }) {
  const [images, setImages] = useState<string[] | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    loadLibrary().then(setImages);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const shown = (images ?? []).filter((s) => s.toLowerCase().includes(q.toLowerCase()));
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] bg-black/30 backdrop-blur-sm flex items-center justify-center p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 24, opacity: 0 }}
        transition={{ type: "spring", bounce: 0.15, duration: 0.45 }}
        className="bg-bg w-full max-w-3xl max-h-[80vh] flex flex-col border border-border shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-4 p-5 border-b border-border">
          <p className="font-display text-h3 flex-1">Image library</p>
          <input className={`${INPUT} max-w-xs`} placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
          <IconBtn label="Close" onClick={onClose}>×</IconBtn>
        </div>
        <div className="overflow-y-auto p-5 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {images === null && <p className="col-span-full text-caption text-text-muted">Loading…</p>}
          {images && shown.length === 0 && <p className="col-span-full text-caption text-text-muted">No images match.</p>}
          {shown.map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => {
                onPick(src);
                onClose();
              }}
              className="group text-left"
              title={src}
            >
              <span className="block relative aspect-square overflow-hidden bg-surface ring-0 group-hover:ring-2 ring-live transition-shadow">
                {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary local paths, thumbnails only */}
                <img src={src} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              </span>
              <span className="block mt-1 text-[0.625rem] text-text-muted truncate">{src.split("/").pop()}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

// Image path + upload + library. When onPosition is given, clicking or
// dragging on the preview sets the focal point used for object-position.
export function ImageField({
  label,
  value,
  onChange,
  position,
  onPosition,
  onError,
  accept = "image/*",
  aspect = "aspect-[4/5]",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  position?: string;
  onPosition?: (v: string) => void;
  onError: (msg: string) => void;
  accept?: string;
  aspect?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [library, setLibrary] = useState(false);
  const dragging = useRef(false);
  const isImage = isImagePath(value);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      onChange(await upload(file));
    } catch (e) {
      onError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!onPosition || !isImage) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
    const y = Math.round(Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)));
    onPosition(`${x}% ${y}%`);
  };

  const [px, py] = (position || "50% 50%").split(" ");

  return (
    <div>
      <span className={`${LABEL} block mb-2`}>{label}</span>
      <div
        className={`flex gap-4 items-start p-3 -m-3 transition-colors ${over ? "bg-accent-soft outline-2 outline-dashed outline-live" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          handleFile(e.dataTransfer.files[0]);
        }}
      >
        <div
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            pick(e);
          }}
          onPointerMove={(e) => dragging.current && pick(e)}
          onPointerUp={() => (dragging.current = false)}
          className={`relative w-28 ${aspect} shrink-0 border border-border overflow-hidden bg-surface touch-none ${
            onPosition && isImage ? "cursor-crosshair" : ""
          }`}
          title={onPosition ? "Drag to set the focal point" : undefined}
        >
          {isImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- arbitrary local paths, preview only
            <img src={value} alt="" draggable={false} className="w-full h-full object-cover select-none" style={{ objectPosition: position || "center" }} />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center text-label text-text-muted">
              {value ? "File" : "Empty"}
            </span>
          )}
          {onPosition && isImage && (
            <>
              <span className="absolute inset-y-0 w-px bg-white/70 pointer-events-none" style={{ left: px }} />
              <span className="absolute inset-x-0 h-px bg-white/70 pointer-events-none" style={{ top: py }} />
              <span
                className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full border-2 border-white bg-live shadow pointer-events-none"
                style={{ left: px, top: py }}
              />
            </>
          )}
          {busy && <span className="absolute inset-0 bg-bg/70 flex items-center justify-center text-label">…</span>}
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <input className={INPUT} value={value} placeholder="/my-image.jpg" onChange={(e) => onChange(e.target.value)} />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={BTN} onClick={() => inputRef.current?.click()} disabled={busy}>
              {busy ? "Uploading…" : "Upload ↑"}
            </button>
            {accept.startsWith("image") && (
              <button type="button" className={BTN} onClick={() => setLibrary(true)}>
                Library ▦
              </button>
            )}
            {onPosition && position && (
              <button type="button" className="text-caption text-text-muted underline hover:text-text-primary" onClick={() => onPosition("")}>
                Reset focus
              </button>
            )}
          </div>
          <p className="text-caption text-text-muted">
            {onPosition && isImage ? `Focal point ${position || "center"} · ` : ""}Drop a file here to upload.
          </p>
          <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
        </div>
      </div>
      <AnimatePresence>{library && <Library onPick={onChange} onClose={() => setLibrary(false)} />}</AnimatePresence>
    </div>
  );
}

// ─── Drag-to-reorder list ────────────────────────────────────────────────────

let keySeq = 0;
const newKey = () => `k${++keySeq}`;

export function DragHandle({ onPointerDown }: { onPointerDown: (e: React.PointerEvent) => void }) {
  return (
    <span
      onPointerDown={onPointerDown}
      className="w-6 h-8 flex items-center justify-center cursor-grab active:cursor-grabbing text-text-muted hover:text-text-primary touch-none select-none"
      title="Drag to reorder"
      aria-hidden="true"
    >
      ⠿
    </span>
  );
}

function ListRow({
  id,
  index,
  title,
  meta,
  thumb,
  open,
  onToggle,
  onDelete,
  onDuplicate,
  children,
}: {
  id: string;
  index: number;
  title: string;
  meta?: string;
  thumb?: string;
  open: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  children: React.ReactNode;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={id}
      dragListener={false}
      dragControls={controls}
      className="border-b border-border bg-bg relative"
      whileDrag={{ scale: 1.01, boxShadow: "0 12px 32px rgba(0,0,0,0.12)", zIndex: 10 }}
    >
      <div className="flex items-center gap-2 md:gap-4 py-3">
        <DragHandle onPointerDown={(e) => controls.start(e)} />
        <button type="button" onClick={onToggle} className="flex items-center gap-3 md:gap-4 flex-1 min-w-0 text-left group">
          <span className="text-label tabular-nums text-text-muted w-6 shrink-0">{pad(index + 1)}</span>
          {thumb !== undefined && (
            <span className="w-10 h-10 shrink-0 bg-surface overflow-hidden border border-border">
              {isImagePath(thumb) && (
                // eslint-disable-next-line @next/next/no-img-element -- thumbnail
                <img src={thumb} alt="" className="w-full h-full object-cover" />
              )}
            </span>
          )}
          <span className="min-w-0">
            <span className="block font-medium text-text-primary truncate group-hover:text-live transition-colors">
              {title || <span className="text-text-muted italic">Untitled</span>}
            </span>
            {meta && <span className="block text-caption text-text-muted truncate">{meta}</span>}
          </span>
        </button>
        <div className="flex items-center shrink-0">
          <IconBtn label="Duplicate" onClick={onDuplicate}>⧉</IconBtn>
          <IconBtn label="Delete" onClick={onDelete}>×</IconBtn>
          <IconBtn label={open ? "Collapse" : "Edit"} onClick={onToggle}>
            <motion.span animate={{ rotate: open ? 90 : 0 }} className="inline-block">→</motion.span>
          </IconBtn>
        </div>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="pb-8 pt-2 md:pl-[4.5rem] space-y-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </Reorder.Item>
  );
}

// Every repeatable thing on the site uses this: drag to reorder, duplicate,
// delete, expand to edit, and a filter once the list gets long.
export function ListEditor<T>({
  items,
  onChange,
  title,
  meta,
  thumb,
  create,
  addLabel,
  render,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  title: (item: T) => string;
  meta?: (item: T) => string;
  thumb?: (item: T) => string;
  create: () => T;
  addLabel: string;
  render: (item: T, set: (patch: Partial<T>) => void) => React.ReactNode;
}) {
  const [keys, setKeys] = useState(() => items.map(newKey));
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  // Undo/redo can change the length from outside — re-key when it does.
  if (keys.length !== items.length) setKeys(items.map(newKey));
  const safeKeys = keys.length === items.length ? keys : items.map((_, i) => `tmp${i}`);

  const q = filter.trim().toLowerCase();
  const matches = (i: number) => !q || `${title(items[i])} ${meta?.(items[i]) ?? ""}`.toLowerCase().includes(q);

  return (
    <div>
      {items.length > 6 && (
        <input className={`${INPUT} mb-4`} placeholder={`Filter ${items.length} items…`} value={filter} onChange={(e) => setFilter(e.target.value)} />
      )}
      <Reorder.Group
        axis="y"
        values={safeKeys}
        onReorder={(next: string[]) => {
          if (q) return; // reordering a filtered view would be ambiguous
          onChange(next.map((k) => items[safeKeys.indexOf(k)]));
          setKeys(next);
        }}
        className="border-t border-border"
      >
        {safeKeys.map((k, i) =>
          matches(i) ? (
            <ListRow
              key={k}
              id={k}
              index={i}
              title={title(items[i])}
              meta={meta?.(items[i])}
              thumb={thumb?.(items[i])}
              open={open === k}
              onToggle={() => setOpen(open === k ? null : k)}
              onDuplicate={() => {
                const copy = structuredClone(items[i]);
                const nk = newKey();
                onChange([...items.slice(0, i + 1), copy, ...items.slice(i + 1)]);
                setKeys([...safeKeys.slice(0, i + 1), nk, ...safeKeys.slice(i + 1)]);
                setOpen(nk);
              }}
              onDelete={() => {
                if (!confirm(`Delete “${title(items[i]) || "Untitled"}”?`)) return;
                onChange(items.filter((_, j) => j !== i));
                setKeys(safeKeys.filter((_, j) => j !== i));
              }}
            >
              {render(items[i], (patch) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it))))}
            </ListRow>
          ) : null,
        )}
      </Reorder.Group>
      <button
        type="button"
        className={`${BTN} mt-5`}
        onClick={() => {
          const nk = newKey();
          onChange([...items, create()]);
          setKeys([...safeKeys, nk]);
          setOpen(nk);
          setFilter("");
        }}
      >
        + {addLabel}
      </button>
    </div>
  );
}
