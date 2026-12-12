"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, Reorder, useDragControls } from "framer-motion";
import {
  SECTION_NAMES,
  sectionLabel,
  type BuiltInType,
  DEFAULT_COLORS,
  type Post,
  type ThemeColors,
  type Photo,
  type Project,
  type Section,
  type SiteContent,
  WALL_SIZE,
} from "@/app/lib/schema";
import { sectionHues, swatch, hueAt } from "@/app/lib/theme";
import { BTN, DragHandle, Field, Grid, IconBtn, ImageField, LABEL, ListEditor, pad, Segmented, slugify, upload } from "./ui";

// ─── Panel registry ──────────────────────────────────────────────────────────

export const PANELS = [
  { id: "layout", name: "Layout", hint: "Drag to reorder, toggle visibility, and add new sections" },
  { id: "theme", name: "Design", hint: "The page's three colors. Every grey and line is mixed from them" },
  { id: "hero", name: "Hero", hint: "The first thing visitors see" },
  { id: "process", name: "Process", hint: "The short timeline beside the phone layout" },
  { id: "about", name: "About", hint: "Your story and portrait" },
  { id: "projects", name: "Projects", hint: "The Work list. Each shown project gets its own page" },
  { id: "photography", name: "Photo wall", hint: "Photos visitors can move around and draw on" },
  { id: "writing", name: "Writing", hint: "Your monthly posts, newest first" },
  { id: "connect", name: "Connect", hint: "Email, links and footer" },
] as const;

export type PanelId = (typeof PANELS)[number]["id"];

export const BUILT_IN_PANEL: Record<BuiltInType, PanelId> = {
  hero: "hero",
  build: "process",
  work: "projects",
  about: "about",
  writing: "writing",
  photography: "photography",
  connect: "connect",
};

export const isBuiltIn = (s: Section): s is Extract<Section, { type: BuiltInType }> => s.type in BUILT_IN_PANEL;

type Update = (fn: (d: SiteContent) => void) => void;
type PanelProps = { data: SiteContent; update: Update };
type UploadProps = PanelProps & { onError: (msg: string) => void };

// ─── Layout ──────────────────────────────────────────────────────────────────

const CUSTOM_TYPES = [
  { type: "text", name: "Text", hint: "A heading and a few paragraphs" },
  { type: "feature", name: "Feature", hint: "A big image beside a short story" },
  { type: "highlights", name: "Highlights", hint: "Numbers that count up on scroll" },
  { type: "links", name: "Links", hint: "A list of outbound links" },
] as const;

type CustomType = (typeof CUSTOM_TYPES)[number]["type"];

function newSection(type: CustomType): Section {
  const id = `${type}-${Date.now().toString(36)}`;
  if (type === "text") return { id, type, label: "New section", heading: "", body: "" };
  if (type === "feature")
    return { id, type, label: "Feature", heading: "", body: "", image: "", imageSide: "right" };
  if (type === "highlights") return { id, type, label: "By the numbers", items: [{ value: "", caption: "" }] };
  return { id, type, label: "Links", items: [{ title: "", description: "", href: "" }] };
}

// Tiny schematic of each section type for the "add" gallery.
function Schematic({ type }: { type: CustomType }) {
  const bar = "rounded-full bg-text-muted/25";
  if (type === "text")
    return (
      <div className="space-y-1.5">
        <div className="h-2.5 w-2/3 rounded-full bg-accent" />
        <div className={`h-1.5 w-full ${bar}`} />
        <div className={`h-1.5 w-11/12 ${bar}`} />
        <div className={`h-1.5 w-3/4 ${bar}`} />
      </div>
    );
  if (type === "feature")
    return (
      <div className="flex gap-2 items-center">
        <div className="w-1/2 aspect-[4/3] bg-accent-mid" />
        <div className="flex-1 space-y-1.5">
          <div className="h-2 w-3/4 rounded-full bg-accent" />
          <div className={`h-1.5 w-full ${bar}`} />
          <div className={`h-1.5 w-2/3 ${bar}`} />
        </div>
      </div>
    );
  if (type === "highlights")
    return (
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-1">
            <div className="h-0.5 bg-accent" />
            <div className="font-display text-lg leading-none text-text-primary">{[805, 10, 34][i]}</div>
            <div className={`h-1 w-3/4 ${bar}`} />
          </div>
        ))}
      </div>
    );
  return (
    <div className="space-y-1.5">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-2 border-b border-border pb-1">
          <div className={`h-1.5 flex-1 ${bar}`} />
          <span className="text-[10px] text-accent">↗</span>
        </div>
      ))}
    </div>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      title={label}
      onClick={() => onChange(!on)}
      className={`relative w-9 h-5 rounded-full transition-colors ${on ? "bg-live" : "bg-border"}`}
    >
      <motion.span
        layout
        transition={{ type: "spring", bounce: 0.3, duration: 0.35 }}
        className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow ${on ? "right-0.5" : "left-0.5"}`}
      />
    </button>
  );
}

function SectionRow({
  section,
  number,
  hue,
  label,
  open,
  onToggleOpen,
  onEdit,
  update,
  indexOf,
  onError,
}: {
  section: Section;
  number: number | null;
  hue: number | undefined;
  label: string;
  open: boolean;
  onToggleOpen: () => void;
  onEdit: () => void;
  update: Update;
  indexOf: (d: SiteContent) => number;
  onError: (msg: string) => void;
}) {
  const controls = useDragControls();
  const builtIn = isBuiltIn(section);
  return (
    <Reorder.Item
      value={section.id}
      dragListener={false}
      dragControls={controls}
      className="border-b border-border bg-bg relative"
      whileDrag={{ scale: 1.015, boxShadow: "0 16px 40px rgba(0,0,0,0.14)", zIndex: 10 }}
    >
      <div className={`flex items-center gap-2 md:gap-4 py-3 transition-opacity ${section.hidden ? "opacity-45" : ""}`}>
        <DragHandle onPointerDown={(e) => controls.start(e)} />
        <span
          className="w-3 h-3 rounded-full shrink-0 transition-colors duration-500"
          style={{ background: hue === undefined ? "var(--color-border)" : swatch.ink(hue) }}
          aria-hidden="true"
        />
        <button type="button" onClick={builtIn ? onEdit : onToggleOpen} className="flex items-baseline gap-3 flex-1 min-w-0 text-left group">
          <span className="text-label tabular-nums text-text-muted w-6 shrink-0">{number === null ? "–" : pad(number)}</span>
          <span className="font-medium truncate group-hover:text-live transition-colors">{label}</span>
          <span className={`${LABEL} hidden sm:inline`}>{builtIn ? "Built-in" : SECTION_NAMES[section.type]}</span>
        </button>
        <div className="flex items-center gap-1 shrink-0">
          <Switch
            on={!section.hidden}
            label={section.hidden ? "Show section" : "Hide section"}
            onChange={(on) => update((d) => (d.sections[indexOf(d)].hidden = on ? undefined : true))}
          />
          {builtIn ? (
            <IconBtn label="Edit content" onClick={onEdit}>↗</IconBtn>
          ) : (
            <>
              <IconBtn
                label="Duplicate"
                onClick={() =>
                  update((d) => {
                    const i = indexOf(d);
                    d.sections.splice(i + 1, 0, { ...structuredClone(d.sections[i]), id: `${section.type}-${Date.now().toString(36)}` });
                  })
                }
              >
                ⧉
              </IconBtn>
              <IconBtn
                label="Delete"
                onClick={() => {
                  if (confirm(`Delete the “${label}” section?`)) update((d) => d.sections.splice(indexOf(d), 1));
                }}
              >
                ×
              </IconBtn>
              <IconBtn label={open ? "Collapse" : "Edit"} onClick={onToggleOpen}>
                <motion.span animate={{ rotate: open ? 90 : 0 }} className="inline-block">→</motion.span>
              </IconBtn>
            </>
          )}
        </div>
      </div>
      <AnimatePresence initial={false}>
        {open && !builtIn && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="pb-8 pt-2 md:pl-[4.5rem] space-y-5">
              <CustomSectionEditor section={section} set={(fn) => update((d) => fn(d.sections[indexOf(d)]))} onError={onError} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Reorder.Item>
  );
}

export function LayoutPanel({
  data,
  update,
  goTo,
  openId,
  setOpenId,
  onError,
}: UploadProps & { goTo: (p: PanelId) => void; openId: string | null; setOpenId: (id: string | null) => void }) {
  const [adding, setAdding] = useState(false);
  const hues = sectionHues(data);
  let n = 0;
  const numbers = Object.fromEntries(
    data.sections.map((s) => [s.id, s.hidden ? null : s.type === "hero" ? 0 : ++n]),
  );

  const stats = [
    { label: "Projects", value: data.projects.filter((p) => !p.hidden).length, panel: "projects", type: "work" },
    { label: "Photos", value: data.photography.photos.length, panel: "photography", type: "photography" },
    { label: "Posts", value: data.writing?.posts.length ?? 0, panel: "layout", type: "writing" },
    { label: "Sections live", value: data.sections.filter((s) => !s.hidden).length, panel: "layout", type: "" },
  ] as const;

  return (
    <div className="space-y-14">
      {/* Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map((s) => {
          const sec = data.sections.find((x) => x.type === s.type);
          const h = sec ? hues[sec.id] ?? data.theme.hue : data.theme.hue;
          return (
            <button
              key={s.label}
              type="button"
              onClick={() => goTo(s.panel)}
              className="group text-left border border-border p-4 hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(0,0,0,0.06)] transition-all"
              style={{ "--h": h } as React.CSSProperties}
            >
              <span className="block h-0.5 w-8 bg-accent mb-4 group-hover:w-full transition-all duration-500" />
              <span className="block font-display text-h1 leading-none tabular-nums">{s.value}</span>
              <span className={`${LABEL} block mt-2`}>{s.label}</span>
            </button>
          );
        })}
      </div>

      <div>
        <p className={`${LABEL} mb-4`}>Page order</p>
        <Reorder.Group
          axis="y"
          values={data.sections.map((s) => s.id)}
          onReorder={(ids: string[]) =>
            update((d) => {
              d.sections = ids.map((id) => d.sections.find((s) => s.id === id)!);
            })
          }
          className="border-t border-border"
        >
          {data.sections.map((s) => (
            <SectionRow
              key={s.id}
              section={s}
              number={numbers[s.id]}
              hue={hues[s.id]}
              label={isBuiltIn(s) ? SECTION_NAMES[s.type] : sectionLabel(data, s)}
              open={openId === s.id}
              onToggleOpen={() => setOpenId(openId === s.id ? null : s.id)}
              onEdit={() => isBuiltIn(s) && goTo(BUILT_IN_PANEL[s.type])}
              update={update}
              indexOf={(d) => d.sections.findIndex((x) => x.id === s.id)}
              onError={onError}
            />
          ))}
        </Reorder.Group>
        <p className="text-caption text-text-muted mt-3">
          Drag to reorder sections, switch them on or off, or add a new one below.
        </p>
      </div>

      <div>
        {adding ? (
          <div>
            <p className={`${LABEL} mb-4`}>I want to add</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CUSTOM_TYPES.map((t, i) => (
                <motion.button
                  key={t.type}
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => {
                    const s = newSection(t.type);
                    update((d) => {
                      // Slot new sections in just before Connect so the page still ends there.
                      const at = d.sections.findIndex((x) => x.type === "connect");
                      d.sections.splice(at === -1 ? d.sections.length : at, 0, s);
                    });
                    setOpenId(s.id);
                    setAdding(false);
                  }}
                  className="group text-left border border-border p-5 hover:border-live hover:shadow-[0_10px_30px_rgba(0,0,0,0.06)] transition-all"
                  style={{ "--h": hueAt(data.theme) } as React.CSSProperties}
                >
                  <div className="mb-5 p-4 bg-surface group-hover:bg-accent-soft transition-colors">
                    <Schematic type={t.type} />
                  </div>
                  <span className="block font-medium mb-1">
                    {t.name} <span className="text-text-muted group-hover:text-accent group-hover:ml-1 transition-all">→</span>
                  </span>
                  <span className="block text-caption text-text-muted">{t.hint}</span>
                </motion.button>
              ))}
            </div>
            <button type="button" className={`${BTN} mt-4`} onClick={() => setAdding(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" className={BTN} onClick={() => setAdding(true)}>
            + Add section
          </button>
        )}
      </div>
    </div>
  );
}

function CustomSectionEditor({
  section,
  set,
  onError,
}: {
  section: Section;
  set: (fn: (s: Section) => void) => void;
  onError: (msg: string) => void;
}) {
  const label = (
    <Field label="Label" value={"label" in section ? section.label : ""} onChange={(v) => set((s) => "label" in s && (s.label = v))} />
  );
  if (section.type === "text") {
    return (
      <>
        {label}
        <Field label="Heading" value={section.heading} onChange={(v) => set((s) => s.type === "text" && (s.heading = v))} />
        <Field
          label="Body"
          multiline
          rows={7}
          value={section.body}
          hint="Leave a blank line between paragraphs."
          onChange={(v) => set((s) => s.type === "text" && (s.body = v))}
        />
      </>
    );
  }
  if (section.type === "feature") {
    return (
      <>
        {label}
        <Field label="Heading" value={section.heading} onChange={(v) => set((s) => s.type === "feature" && (s.heading = v))} />
        <Field
          label="Body"
          multiline
          rows={5}
          value={section.body}
          hint="Leave a blank line between paragraphs."
          onChange={(v) => set((s) => s.type === "feature" && (s.body = v))}
        />
        <ImageField
          label="Image"
          aspect="aspect-[4/3]"
          value={section.image}
          onChange={(v) => set((s) => s.type === "feature" && (s.image = v))}
          position={section.imagePosition}
          onPosition={(v) => set((s) => s.type === "feature" && (s.imagePosition = v || undefined))}
          onError={onError}
        />
        <Segmented
          label="Image side"
          value={section.imageSide}
          onChange={(v) => set((s) => s.type === "feature" && (s.imageSide = v))}
          options={[
            { value: "left", label: "← Left" },
            { value: "right", label: "Right →" },
          ]}
        />
      </>
    );
  }
  if (section.type === "highlights") {
    return (
      <>
        {label}
        <ListEditor
          items={section.items}
          onChange={(items) => set((s) => s.type === "highlights" && (s.items = items))}
          title={(it) => it.value}
          meta={(it) => it.caption}
          create={() => ({ value: "", caption: "" })}
          addLabel="Add highlight"
          render={(it, patch) => (
            <Grid>
              <Field label="Value" placeholder="805 or $34.5M" value={it.value} onChange={(value) => patch({ value })} hint="Numbers count up on scroll." />
              <Field label="Caption" placeholder="papers mapped" value={it.caption} onChange={(caption) => patch({ caption })} />
            </Grid>
          )}
        />
      </>
    );
  }
  if (section.type === "links") {
    return (
      <>
        {label}
        <ListEditor
          items={section.items}
          onChange={(items) => set((s) => s.type === "links" && (s.items = items))}
          title={(it) => it.title}
          meta={(it) => it.href}
          create={() => ({ title: "", description: "", href: "" })}
          addLabel="Add link"
          render={(it, patch) => (
            <>
              <Grid>
                <Field label="Title" value={it.title} onChange={(title) => patch({ title })} />
                <Field label="URL" placeholder="https://" value={it.href} onChange={(href) => patch({ href })} />
              </Grid>
              <Field label="Description" value={it.description} onChange={(description) => patch({ description })} />
            </>
          )}
        />
      </>
    );
  }
  return null;
}

// ─── Color ───────────────────────────────────────────────────────────────────

const COLOR_PRESETS: { name: string; colors: ThemeColors }[] = [
  { name: "White + crimson", colors: DEFAULT_COLORS },
  { name: "Paper grey", colors: { paper: "#f4f4f4", ink: "#111111", accent: "#dc143c" } },
  { name: "Cobalt", colors: { paper: "#ffffff", ink: "#0f1222", accent: "#2f5bd3" } },
  { name: "Forest", colors: { paper: "#ffffff", ink: "#121a16", accent: "#1f8a5b" } },
  { name: "Ink on white", colors: { paper: "#ffffff", ink: "#000000", accent: "#000000" } },
];

const COLOR_FIELDS: { key: keyof ThemeColors; label: string; hint: string }[] = [
  { key: "paper", label: "Background", hint: "The light sections" },
  { key: "ink", label: "Text", hint: "Type, and the dark sections" },
  { key: "accent", label: "Accent", hint: "Tags, handles, highlights" },
];

const HEX = /^#[0-9a-f]{6}$/i;

export function ThemePanel({ data, update }: PanelProps) {
  const colors = { ...DEFAULT_COLORS, ...data.theme.colors };
  const set = (key: keyof ThemeColors, v: string) =>
    update((d) => {
      d.theme.colors = { ...DEFAULT_COLORS, ...d.theme.colors, [key]: v };
    });

  return (
    <div className="space-y-12">
      <div className="grid sm:grid-cols-3 gap-6">
        {COLOR_FIELDS.map((f) => (
          <div key={f.key}>
            <span className={`${LABEL} block mb-3`}>{f.label}</span>
            <label className="flex items-center gap-3 border border-border p-2 focus-within:border-text-primary transition-colors">
              <input
                type="color"
                value={HEX.test(colors[f.key]) ? colors[f.key] : "#000000"}
                onChange={(e) => set(f.key, e.target.value)}
                className="w-10 h-10 cursor-pointer bg-transparent border-0 p-0"
                aria-label={`${f.label} color`}
              />
              <input
                className="flex-1 min-w-0 bg-transparent font-mono text-body outline-none uppercase"
                value={colors[f.key]}
                spellCheck={false}
                onChange={(e) => set(f.key, e.target.value.trim())}
              />
            </label>
            <span className="block text-caption text-text-muted mt-1.5">{f.hint}</span>
          </div>
        ))}
      </div>

      <div>
        <span className={`${LABEL} block mb-3`}>Presets</span>
        <div className="flex flex-wrap gap-2">
          {COLOR_PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => update((d) => (d.theme.colors = { ...p.colors }))}
              className="flex items-center gap-2 border border-border px-3 py-2 text-caption hover:border-text-primary transition-colors"
            >
              <span className="flex" aria-hidden="true">
                <span className="w-4 h-4 rounded-full border border-border" style={{ background: p.colors.paper }} />
                <span className="w-4 h-4 rounded-full -ml-1.5" style={{ background: p.colors.ink }} />
                <span className="w-4 h-4 rounded-full -ml-1.5" style={{ background: p.colors.accent }} />
              </span>
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className={`${LABEL} block mb-3`}>How it reads</span>
        <div className="grid grid-cols-2 border border-border overflow-hidden" aria-hidden="true">
          <div className="p-6" style={{ background: colors.paper, color: colors.ink }}>
            <p className="text-[28px] font-extrabold leading-none tracking-tight">
              Work<span style={{ color: colors.accent }}>.</span>
            </p>
            <p className="text-caption mt-3 opacity-70">Light section</p>
            <span className="inline-block mt-4 px-1.5 py-1 rounded text-[12px] font-mono text-white" style={{ background: colors.accent }}>
              390 × 844
            </span>
          </div>
          <div className="p-6" style={{ background: colors.ink, color: colors.paper }}>
            <p className="text-[28px] font-extrabold leading-none tracking-tight">
              Hello<span style={{ color: colors.accent }}>.</span>
            </p>
            <p className="text-caption mt-3 opacity-70">Dark section</p>
            <span className="inline-block mt-4 px-4 py-2 rounded-full text-[13px] font-bold text-white" style={{ background: colors.accent }}>
              Button
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Hero / About ────────────────────────────────────────────────────────────

export function HeroPanel({ data, update }: PanelProps) {
  const h = data.hero;
  return (
    <div className="space-y-6">
      <Grid>
        <Field label="Name" value={h.name} onChange={(v) => update((d) => (d.hero.name = v))} />
        <Field label="Tagline" value={h.tagline} onChange={(v) => update((d) => (d.hero.tagline = v))} />
      </Grid>
      <Field label="Subheading" multiline rows={3} value={h.subheading} onChange={(v) => update((d) => (d.hero.subheading = v))} />
    </div>
  );
}

// ─── Process / Writing ───────────────────────────────────────────────────────

const EMPTY_PROCESS: NonNullable<SiteContent["process"]> = { label: "Process", heading: "", steps: [] };

export function ProcessPanel({ data, update }: PanelProps) {
  const p = data.process ?? EMPTY_PROCESS;
  const edit = (fn: (p: NonNullable<SiteContent["process"]>) => void) =>
    update((d) => {
      d.process ??= structuredClone(EMPTY_PROCESS);
      fn(d.process);
    });
  const steps = Array.from({ length: 4 }, (_, i) => p.steps[i] ?? { n: "", h: "", p: "" });
  const setStep = (i: number, patch: Partial<(typeof steps)[number]>) =>
    edit((x) => {
      x.steps = steps.map((s, k) => (k === i ? { ...s, ...patch } : s));
    });
  return (
    <div className="space-y-10">
      <div className="space-y-6">
        <Grid>
          <Field label="Label" value={p.label} onChange={(v) => edit((x) => (x.label = v))} />
          <Field label="Heading" value={p.heading} onChange={(v) => edit((x) => (x.heading = v))} />
        </Grid>
      </div>
      <div className="space-y-6">
        <p className={LABEL}>Steps</p>
        <p className="text-caption text-text-muted -mt-4">
          Four steps, top to bottom. Each one lights up its part of the phone layout, in this order.
        </p>
        {steps.map((s, i) => (
          <div key={i} className="border border-border p-5 space-y-4">
            <span className="text-label tabular-nums text-accent">{pad(i + 1)}</span>
            <Grid>
              <Field label="Measurement" value={s.n} placeholder="62 × 58" onChange={(n) => setStep(i, { n })} />
              <Field label="Title" value={s.h} onChange={(h) => setStep(i, { h })} />
            </Grid>
            <Field label="Text" multiline rows={2} value={s.p} onChange={(v) => setStep(i, { p: v })} />
          </div>
        ))}
      </div>
      <Grid>
        <Field label="Link" placeholder="https://" value={p.link ?? ""} onChange={(v) => edit((x) => (x.link = v || undefined))} />
        <Field label="Link text" value={p.linkLabel ?? ""} onChange={(v) => edit((x) => (x.linkLabel = v || undefined))} />
      </Grid>
    </div>
  );
}

const EMPTY_WRITING: NonNullable<SiteContent["writing"]> = { label: "Writing", intro: "", posts: [] };

export function WritingPanel({ data, update }: PanelProps) {
  const w = data.writing ?? EMPTY_WRITING;
  const edit = (fn: (w: NonNullable<SiteContent["writing"]>) => void) =>
    update((d) => {
      d.writing ??= structuredClone(EMPTY_WRITING);
      fn(d.writing);
    });
  return (
    <div className="space-y-10">
      <div className="space-y-6">
        <Field label="Label" value={w.label} onChange={(v) => edit((x) => (x.label = v))} />
        <Field label="Intro" multiline rows={2} value={w.intro} onChange={(v) => edit((x) => (x.intro = v))} />
        <Field label="Profile link" placeholder="https://medium.com/@you" value={w.profile ?? ""} onChange={(v) => edit((x) => (x.profile = v || undefined))} />
      </div>
      <div>
        <p className={`${LABEL} mb-4`}>Posts</p>
        <ListEditor<Post>
          items={w.posts}
          onChange={(posts) => edit((x) => (x.posts = posts))}
          title={(p) => p.title}
          meta={(p) => p.month}
          create={() => ({ title: "", month: "", href: "" })}
          addLabel="Add post"
          render={(p, patch) => (
            <>
              <Grid>
                <Field label="Title" value={p.title} onChange={(title) => patch({ title })} />
                <Field label="Month" placeholder="December 2026" value={p.month} onChange={(month) => patch({ month })} />
              </Grid>
              <Field label="URL" placeholder="https://" value={p.href} onChange={(href) => patch({ href })} />
            </>
          )}
        />
      </div>
    </div>
  );
}

export function AboutPanel({ data, update, onError }: UploadProps) {
  const a = data.about;
  return (
    <div className="space-y-6">
      <Field label="Label" value={a.label} onChange={(v) => update((d) => (d.about.label = v))} />
      <Field
        label="Story"
        multiline
        rows={14}
        value={a.paragraphs.join("\n\n")}
        hint="Blank line between paragraphs. The first one is set large; words fill in as visitors scroll."
        onChange={(v) => update((d) => (d.about.paragraphs = v.split("\n\n")))}
      />
      <ImageField
        label="Portrait"
        value={a.image}
        onChange={(v) => update((d) => (d.about.image = v))}
        position={a.imagePosition}
        onPosition={(v) => update((d) => (d.about.imagePosition = v || undefined))}
        onError={onError}
      />
      <Field label="Caption / alt text" value={a.imageAlt} onChange={(v) => update((d) => (d.about.imageAlt = v))} />
    </div>
  );
}

// ─── Projects ────────────────────────────────────────────────────────────────

// Duplicates and new titles can collide — keep every slug unique.
function uniqueSlugs(projects: Project[]) {
  const seen = new Set<string>();
  return projects.map((p) => {
    let slug = p.slug || "project";
    for (let n = 2; seen.has(slug); n++) slug = `${p.slug || "project"}-${n}`;
    seen.add(slug);
    return slug === p.slug ? p : { ...p, slug };
  });
}

export function ProjectsPanel({ data, update, onError }: UploadProps) {
  const setProjects = (projects: Project[]) =>
    update((d) => {
      d.projects = uniqueSlugs(projects);
    });

  return (
    <div className="space-y-10">
      <ListEditor<Project>
        items={data.projects}
        onChange={setProjects}
        title={(p) => p.title}
        meta={(p) => [p.hidden ? "hidden" : "", p.descriptor, p.year].filter(Boolean).join(" · ")}
        thumb={(p) => p.image}
        create={() => ({
          slug: "",
          title: "",
          descriptor: "",
          year: String(new Date().getFullYear()),
          tools: "",
          description: "",
          image: "",
        })}
        addLabel="Add project"
        render={(p, patch) => (
          <>
            <Grid>
              <Field
                label="Title"
                value={p.title}
                onChange={(title) =>
                  // Keep the slug in step with the title until it's edited by hand.
                  patch(!p.slug || p.slug === slugify(p.title) ? { title, slug: slugify(title) } : { title })
                }
              />
              <Field label="URL slug" value={p.slug} hint={p.slug ? `/work/${p.slug}` : undefined} onChange={(slug) => patch({ slug: slugify(slug) })} />
              <Field label="Descriptor" placeholder="AI / Software Engineering" value={p.descriptor} onChange={(descriptor) => patch({ descriptor })} />
              <Field label="Year" value={p.year} onChange={(year) => patch({ year })} />
            </Grid>
            <Field label="Tools" placeholder="Python, Neo4j" value={p.tools} onChange={(tools) => patch({ tools })} hint="Comma-separated." />
            <Field label="Description" multiline rows={5} value={p.description} onChange={(description) => patch({ description })} />
            <Field label="Project link" placeholder="https:// (optional)" value={p.link ?? ""} onChange={(link) => patch({ link: link || undefined })} />
            <div>
              <span className={`${LABEL} block mb-2`}>Key number</span>
              <p className="text-caption text-text-muted mb-3">
                Shown on the project&rsquo;s placeholder visual. Leave empty to show its initials.
              </p>
              <Grid>
                <Field label="Value" placeholder="805" value={p.stat?.value ?? ""} onChange={(value) => patch({ stat: value || p.stat?.label ? { value, label: p.stat?.label ?? "" } : undefined })} />
                <Field label="Label" placeholder="papers linked to their data" value={p.stat?.label ?? ""} onChange={(label) => patch({ stat: label || p.stat?.value ? { value: p.stat?.value ?? "", label } : undefined })} />
              </Grid>
            </div>
            <Segmented
              label="Case study cover"
              value={p.showImage ? "image" : "visual"}
              onChange={(v) => patch({ showImage: v === "image" || undefined })}
              options={[
                { value: "visual", label: "Placeholder" },
                { value: "image", label: "Real image" },
              ]}
            />
            <ImageField
              label="Cover image"
              aspect="aspect-[4/3]"
              value={p.image}
              onChange={(image) => patch({ image })}
              position={p.imagePosition}
              onPosition={(imagePosition) => patch({ imagePosition: imagePosition || undefined })}
              onError={onError}
            />
          </>
        )}
      />
    </div>
  );
}

// ─── Photography ─────────────────────────────────────────────────────────────

const altFromName = (name: string) =>
  name
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function BulkDrop({ onAdd, onError }: { onAdd: (photos: Photo[]) => void; onError: (msg: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const handle = async (files: FileList | null) => {
    const list = Array.from(files ?? []).filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    setProgress({ done: 0, total: list.length });
    const added: Photo[] = [];
    for (const f of list) {
      try {
        added.push({ src: await upload(f), alt: altFromName(f.name) });
      } catch (e) {
        onError(e instanceof Error ? e.message : "Upload failed");
      }
      setProgress((p) => p && { ...p, done: p.done + 1 });
    }
    onAdd(added);
    setProgress(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        handle(e.dataTransfer.files);
      }}
      className={`w-full border-2 border-dashed p-10 text-center transition-all ${
        over ? "border-live bg-accent-soft scale-[1.01]" : "border-border hover:border-text-muted"
      }`}
    >
      {progress ? (
        <>
          <span className="block font-medium mb-3">
            Uploading {progress.done} / {progress.total}
          </span>
          <span className="block h-1 bg-border overflow-hidden max-w-xs mx-auto">
            <motion.span className="block h-full bg-live" animate={{ width: `${(progress.done / progress.total) * 100}%` }} />
          </span>
        </>
      ) : (
        <>
          <span className="block text-h3 mb-1">Drop photos here</span>
          <span className="block text-caption text-text-muted">or click to choose several at once. They&rsquo;re added to the end</span>
        </>
      )}
      <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => handle(e.target.files)} />
    </button>
  );
}

export function PhotosPanel({ data, update, onError }: UploadProps) {
  return (
    <div className="space-y-10">
      <Field label="Section label" value={data.photography.label} onChange={(v) => update((d) => (d.photography.label = v))} />
      <Grid>
        <Segmented
          label="On the site"
          value={data.sections.find((x) => x.type === "photography")?.hidden ? "hidden" : "shown"}
          options={[
            { value: "shown", label: "Shown" },
            { value: "hidden", label: "Hidden" },
          ]}
          onChange={(v) =>
            update((d) => {
              const s = d.sections.find((x) => x.type === "photography");
              if (s) s.hidden = v === "hidden" || undefined;
            })
          }
        />
      </Grid>
      <p className="text-caption text-text-muted -mt-4">
        The first {WALL_SIZE} photos show on the photo wall. Drop new ones below, then drag them to the top; open a photo
        to change its caption or framing.
      </p>
      <BulkDrop onAdd={(photos) => update((d) => d.photography.photos.push(...photos))} onError={onError} />
      <ListEditor<Photo>
        items={data.photography.photos}
        onChange={(photos) => update((d) => (d.photography.photos = photos))}
        title={(p) => p.alt}
        meta={(p) => p.src}
        thumb={(p) => p.src}
        create={() => ({ src: "", alt: "" })}
        addLabel="Add photo"
        render={(p, patch) => (
          <>
            <ImageField
              label="Photo"
              value={p.src}
              onChange={(src) => patch({ src })}
              position={p.position}
              onPosition={(position) => patch({ position: position || undefined })}
              onError={onError}
            />
            <Field label="Caption" value={p.alt} onChange={(alt) => patch({ alt })} hint="Also used as alt text." />
          </>
        )}
      />
    </div>
  );
}

// ─── Connect ─────────────────────────────────────────────────────────────────

export function ConnectPanel({ data, update, onError }: UploadProps) {
  const c = data.connect;
  const resumeIndex = c.links.findIndex((l) => l.href.toLowerCase().endsWith(".pdf"));
  return (
    <div className="space-y-10">
      <div className="space-y-6">
        <Grid>
          <Field label="Label" value={c.label} onChange={(v) => update((d) => (d.connect.label = v))} />
          <Field label="Heading" value={c.heading} onChange={(v) => update((d) => (d.connect.heading = v))} />
        </Grid>
        <Field label="Email" value={c.email} onChange={(v) => update((d) => (d.connect.email = v))} />
        <Field label="Footer" value={c.footer} onChange={(v) => update((d) => (d.connect.footer = v))} />
      </div>

      {resumeIndex !== -1 && (
        <ImageField
          label="Resume PDF"
          accept="application/pdf"
          value={c.links[resumeIndex].href}
          onChange={(href) => update((d) => (d.connect.links[resumeIndex].href = href))}
          onError={onError}
        />
      )}

      <div>
        <p className={`${LABEL} mb-4`}>Links</p>
        <ListEditor
          items={c.links}
          onChange={(links) => update((d) => (d.connect.links = links))}
          title={(l) => l.label}
          meta={(l) => l.href}
          create={() => ({ label: "", href: "" })}
          addLabel="Add link"
          render={(l, patch) => (
            <Grid>
              <Field label="Label" value={l.label} onChange={(label) => patch({ label })} />
              <Field label="URL" placeholder="https://" value={l.href} onChange={(href) => patch({ href })} />
            </Grid>
          )}
        />
      </div>
    </div>
  );
}
