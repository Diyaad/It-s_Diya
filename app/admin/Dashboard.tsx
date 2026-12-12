"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Toast from "@/app/components/Toast";
import ThemeToggle from "@/app/components/ThemeToggle";
import type { SiteContent } from "@/app/lib/schema";
import { sectionHues, swatch } from "@/app/lib/theme";
import Preview from "./Preview";
import { BTN, LABEL, pad } from "./ui";
import {
  AboutPanel,
  BUILT_IN_PANEL,
  ConnectPanel,
  HeroPanel,
  isBuiltIn,
  LayoutPanel,
  PANELS,
  PhotosPanel,
  ProcessPanel,
  ThemePanel,
  WritingPanel,
  ProjectsPanel,
  type PanelId,
} from "./panels";

const COALESCE_MS = 700; // keystrokes closer together than this undo as one step
const HISTORY_LIMIT = 150;

export default function Dashboard({ initial, signOut, canSave }: { initial: SiteContent; signOut: boolean; canSave: boolean }) {
  const [data, setData] = useState(initial);
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(initial));
  const [panel, setPanel] = useState<PanelId>("layout");
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [preview, setPreview] = useState(true);
  const [history, setHistory] = useState({ undo: 0, redo: 0 });

  // History lives in refs so edits don't re-render twice; `history` mirrors
  // the stack sizes for the toolbar.
  const current = useRef(initial);
  const past = useRef<SiteContent[]>([]);
  const future = useRef<SiteContent[]>([]);
  const lastEdit = useRef(0);

  const dirty = useMemo(() => JSON.stringify(data) !== savedJson, [data, savedJson]);
  const syncHistory = () => setHistory({ undo: past.current.length, redo: future.current.length });

  const commit = useCallback((next: SiteContent) => {
    current.current = next;
    setData(next);
  }, []);

  // Immutable update via a cloned draft — keeps every editor a one-liner.
  const update = useCallback(
    (fn: (draft: SiteContent) => void) => {
      const prev = current.current;
      const next = structuredClone(prev);
      fn(next);
      const now = Date.now();
      if (now - lastEdit.current > COALESCE_MS) {
        past.current.push(prev);
        if (past.current.length > HISTORY_LIMIT) past.current.shift();
      }
      lastEdit.current = now;
      future.current = [];
      commit(next);
      syncHistory();
    },
    [commit],
  );

  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(current.current);
    lastEdit.current = 0;
    commit(prev);
    syncHistory();
  }, [commit]);

  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(current.current);
    lastEdit.current = 0;
    commit(next);
    syncHistory();
  }, [commit]);

  const save = useCallback(async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(current.current),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Save failed");
      setSavedJson(JSON.stringify(current.current));
      setToast(json.deploying ? "Saved ✓ The live site updates in about a minute." : "Saved ✓");
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const k = e.key.toLowerCase();
      if (k === "s") {
        e.preventDefault();
        if (dirty && !saving && canSave) save();
      }
      // Leave text fields their own native undo.
      const t = e.target as HTMLElement;
      if (t.matches("input, textarea")) return;
      if (k === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if (k === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, saving, canSave, save, undo, redo]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const onError = useCallback((msg: string) => setToast(msg), []);

  // Preview ↔ panels: picking a panel scrolls the preview to that section;
  // clicking "Edit" in the preview opens the matching panel.
  const focusId = useMemo(() => {
    if (panel === "layout") return openSection;
    if (panel === "theme") return null;
    return data.sections.find((s) => isBuiltIn(s) && BUILT_IN_PANEL[s.type] === panel)?.id ?? null;
  }, [panel, openSection, data.sections]);

  const onPreviewFocus = useCallback((id: string) => {
    const s = current.current.sections.find((x) => x.id === id);
    if (!s) return;
    if (isBuiltIn(s)) setPanel(BUILT_IN_PANEL[s.type]);
    else {
      setPanel("layout");
      setOpenSection(s.id);
    }
  }, []);

  const hues = sectionHues(data);
  const panelHue = (id: PanelId) => {
    if (id === "layout" || id === "theme") return data.theme.hue;
    const s = data.sections.find((x) => isBuiltIn(x) && BUILT_IN_PANEL[x.type] === id);
    return s ? hues[s.id] ?? data.theme.hue : data.theme.hue;
  };

  const currentPanel = PANELS.find((p) => p.id === panel)!;
  const panelIndex = PANELS.indexOf(currentPanel);
  const hue = panelHue(panel);

  return (
    <div
      className="min-h-screen bg-bg text-text-primary flex flex-col lg:flex-row"
      style={{ "--h": hue, "--live-h": hue } as React.CSSProperties}
    >
      {/* Sidebar — numbered like the site's own index, each in its section's hue */}
      <aside className="lg:w-60 lg:h-screen lg:sticky lg:top-0 border-b lg:border-b-0 lg:border-r border-border flex lg:flex-col shrink-0 bg-bg z-30">
        <div className="hidden lg:block px-7 pt-8 pb-10">
          <p className="font-medium tracking-[0.02em] flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-live transition-colors duration-500" />
            DA
          </p>
          <p className={`${LABEL} mt-1`}>Studio</p>
        </div>
        <nav className="flex lg:flex-col overflow-x-auto no-scrollbar lg:flex-1 px-3 lg:px-4">
          {PANELS.map((p, i) => {
            const h = panelHue(p.id);
            const on = panel === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPanel(p.id)}
                className={`relative flex items-center gap-3 px-3 py-3 lg:py-2.5 text-left whitespace-nowrap transition-colors ${
                  on ? "text-text-primary" : "text-text-muted hover:text-text-primary"
                }`}
              >
                {on && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 bg-surface"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.45 }}
                  />
                )}
                <span className="relative text-label tabular-nums" style={{ color: on ? swatch.ink(h) : undefined }}>
                  {pad(i + 1)}
                </span>
                <span className="relative text-body">{p.name}</span>
                <span
                  className="relative hidden lg:inline-block ml-auto w-2 h-2 rounded-full transition-colors duration-500"
                  style={{ background: swatch.mid(h) }}
                />
              </button>
            );
          })}
        </nav>
        <div className="hidden lg:block px-7 py-6 border-t border-border space-y-4">
          <p className="text-caption text-text-muted leading-relaxed">
            <kbd className="font-sans text-text-primary">⌘S</kbd> save · <kbd className="font-sans text-text-primary">⌘Z</kbd> undo
          </p>
          <div className="flex items-center justify-between">
            <a href="/" target="_blank" className={`${LABEL} hover:text-text-primary transition-colors`}>
              View site ↗
            </a>
            {signOut && (
              <button
                type="button"
                className={`${LABEL} hover:text-text-primary transition-colors`}
                onClick={async () => {
                  if (dirty && !confirm("Sign out without saving?")) return;
                  await fetch("/api/admin/login", { method: "DELETE" });
                  window.location.reload();
                }}
              >
                Sign out
              </button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex">
        <main className="flex-1 min-w-0">
          <header className="sticky top-0 z-20 bg-bg/85 backdrop-blur-md border-b border-border">
            <div className="flex items-center justify-between gap-3 px-6 md:px-10 h-16">
              <p className="text-caption text-text-muted flex items-center gap-2">
                <motion.span
                  key={dirty ? "dirty" : "clean"}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className={`w-2 h-2 rounded-full ${dirty ? "bg-amber-500" : "bg-emerald-500"}`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">
                  {!canSave ? "Saving is off: set GITHUB_TOKEN and GITHUB_REPO" : dirty ? "Unsaved changes" : "All changes saved"}
                </span>
              </p>
              <div className="flex items-center gap-2">
                <div className="flex border border-border">
                  <button type="button" className="w-9 h-9 text-text-muted hover:text-text-primary disabled:opacity-25" disabled={!history.undo} onClick={undo} title="Undo (⌘Z)" aria-label="Undo">
                    ↶
                  </button>
                  <button type="button" className="w-9 h-9 border-l border-border text-text-muted hover:text-text-primary disabled:opacity-25" disabled={!history.redo} onClick={redo} title="Redo (⇧⌘Z)" aria-label="Redo">
                    ↷
                  </button>
                </div>
                <button type="button" className={`${BTN} hidden xl:inline-block`} onClick={() => setPreview((v) => !v)}>
                  {preview ? "Hide preview" : "Preview"}
                </button>
                <button
                  type="button"
                  className={`${BTN} hidden sm:inline-block`}
                  disabled={!dirty || saving}
                  onClick={() => {
                    if (!confirm("Discard unsaved changes?")) return;
                    update((d) => Object.assign(d, JSON.parse(savedJson)));
                  }}
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={save}
                  disabled={!dirty || saving || !canSave}
                  className="relative overflow-hidden text-label uppercase tracking-[0.14em] px-4 py-2.5 bg-text-primary text-bg disabled:opacity-30 transition-opacity group"
                  title="Save (⌘S)"
                >
                  <span className="absolute inset-0 bg-live translate-y-full group-hover:translate-y-0 group-disabled:translate-y-full transition-transform duration-300" />
                  <span className="relative">{saving ? "Saving…" : "Save →"}</span>
                </button>
              </div>
            </div>
          </header>

          <AnimatePresence mode="wait">
            <motion.div
              key={panel}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
              className="px-6 md:px-10 py-12 md:py-14 max-w-3xl"
            >
              <div className="flex items-center gap-3 mb-4">
                <span className="text-label tabular-nums text-accent">{pad(panelIndex + 1)}</span>
                <motion.span
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }}
                  className="h-px w-14 bg-accent origin-left"
                />
              </div>
              <h1 className="font-display text-h1 mb-2" style={{ letterSpacing: "var(--text-h1--letter-spacing)" }}>
                {currentPanel.name}
              </h1>
              <p className="text-body text-text-muted mb-12">{currentPanel.hint}</p>

              {panel === "layout" && (
                <LayoutPanel data={data} update={update} goTo={setPanel} openId={openSection} setOpenId={setOpenSection} onError={onError} />
              )}
              {panel === "theme" && <ThemePanel data={data} update={update} />}
              {panel === "hero" && <HeroPanel data={data} update={update} />}
              {panel === "process" && <ProcessPanel data={data} update={update} />}
              {panel === "writing" && <WritingPanel data={data} update={update} />}
              {panel === "about" && <AboutPanel data={data} update={update} onError={onError} />}
              {panel === "projects" && <ProjectsPanel data={data} update={update} onError={onError} />}
              {panel === "photography" && <PhotosPanel data={data} update={update} onError={onError} />}
              {panel === "connect" && <ConnectPanel data={data} update={update} onError={onError} />}
            </motion.div>
          </AnimatePresence>
        </main>

        <AnimatePresence>
          {preview && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: "min(46vw, 760px)", opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
              className="hidden xl:block shrink-0 h-screen sticky top-0 border-l border-border overflow-hidden"
            >
              <Preview data={data} focusId={focusId} onFocus={onPreviewFocus} />
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      <Toast message={toast} onDismiss={() => setToast(null)} duration={3200} />
    </div>
  );
}
