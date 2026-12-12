import { gsap } from "gsap";

// Short looping animations for the project pages, one per project slug.
// Each scene is SVG drawn on a 1600 × 900 board (built from constants here, never
// from user content) plus a GSAP timeline. Every timeline has an "end" label:
// the frame shown, paused, to people who prefer reduced motion.

type Query = (selector: string) => Element[];
export interface Scene {
  alt: string;
  svg: () => string;
  timeline: (q: Query) => gsap.core.Timeline;
}

const C = { ink: "#141414", cream: "#ffffff", red: "#dc143c", mute: "#6b6b6b", line: "#e4e4e4", paper: "#fafafa", grey: "#cfcfcf" };
const MONO = "var(--font-plex-mono), ui-monospace, monospace";

// Small deterministic random, so the server and the browser draw the same graph.
function seeded(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A red size-tag with a short leader line, like the ones on the home page.
const stag = (x: number, y: number, txt: string, n: number) =>
  `<g transform="translate(${x} ${y})"><g class="stag t${n}"><line x1="-34" y1="17" x2="0" y2="17" stroke="${C.red}" stroke-width="2.5"/><rect width="${Math.round(txt.length * 12.4 + 22)}" height="34" rx="6" fill="${C.red}"/><text x="11" y="23" fill="#fff" font-family="${MONO}" font-size="19" font-weight="500">${txt}</text></g></g>`;

const phone = (id: string, x: number, y: number, s: number, inner: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-12" y="-12" width="414" height="868" rx="50" fill="${C.ink}"/><clipPath id="${id}"><rect width="390" height="844" rx="38"/></clipPath><g clip-path="url(#${id})"><rect width="390" height="844" fill="#fff"/>${inner}</g></g>`;

// Counts a number up in a <text>, starting from 0 on every loop.
function count(t: gsap.core.Timeline, el: Element | undefined, to: number, at: number, dur: number) {
  if (!el) return;
  const o = { v: 0 };
  t.call(() => void (el.textContent = "0"), undefined, 0);
  t.to(o, { v: to, duration: dur, ease: "power2.out", onUpdate: () => void (el.textContent = Math.round(o.v).toLocaleString("en-US")) }, at);
}

const data = (el: Element, key: string) => (el as SVGElement).dataset[key] ?? "";

export const SCENES: Record<string, Scene> = {
  // Search Texas-made, the Texas bottles stand out, then Call is tapped.
  "hutto-liquor": {
    alt: "Animation: the Hutto Liquor site on a phone. A search for Texas-made picks out the Texas-made bottles, then the Call button is tapped.",
    svg() {
      const chips = [[6, 104], [114, 78], [197, 70], [270, 63], [337, 51]]
        .map(([x, w], i) => `<rect class="${i === 4 ? "chipon" : ""}" x="${x}" y="146" width="${w}" height="44" rx="22" fill="#fff" stroke="#d6d6d6" stroke-width="1.5"/><rect x="${x + 16}" y="164" width="${w - 32}" height="8" rx="4" fill="${i === 4 ? "#e9b3bf" : C.grey}"/>`)
        .join("");
      const cards = [0, 1, 2, 3, 4, 5]
        .map((i) => {
          const tx = [0, 3, 4].includes(i);
          const badge = tx ? `<g class="badge"><rect x="116" y="10" width="44" height="24" rx="12" fill="${C.red}"/><text x="138" y="27" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">TX</text></g>` : "";
          return `<g transform="translate(${16 + (i % 2) * 187} ${210 + Math.floor(i / 2) * 162})"><g class="hc ${tx ? "tx" : "nt"}"><rect width="171" height="148" rx="12" fill="${C.cream}"/><path d="M78 20h14v18l9 11v62a6 6 0 0 1-6 6H75a6 6 0 0 1-6-6V49l9-11z" fill="${tx ? C.ink : C.grey}"/><rect x="14" y="128" width="96" height="8" rx="4" fill="${C.grey}"/>${badge}</g></g>`;
        })
        .join("");
      const inner = `<rect width="390" height="33" fill="${C.ink}"/><rect x="16" y="12" width="150" height="9" rx="4.5" fill="#555555"/>
<rect y="33" width="390" height="158" fill="${C.paper}"/>
<text x="16" y="74" font-size="25" font-weight="800" fill="${C.ink}" letter-spacing="-.5">HUTTO LIQUOR</text>
<rect x="16" y="88" width="358" height="42" rx="21" fill="#fff" stroke="#d6d6d6" stroke-width="1.5"/><circle cx="37" cy="108" r="7" fill="none" stroke="${C.mute}" stroke-width="2"/><path d="M42 113l5 5" stroke="${C.mute}" stroke-width="2"/>
<clipPath id="hq"><rect class="hq" x="54" y="92" width="112" height="34"/></clipPath><text x="56" y="115" font-size="17" fill="${C.ink}" clip-path="url(#hq)">Texas-made</text><rect class="caret" x="156" y="98" width="2" height="22" fill="${C.red}"/>
${chips}${cards}
<rect y="785" width="390" height="59" fill="${C.ink}"/><circle class="rip" cx="31" cy="815" r="4" fill="${C.red}" opacity="0"/>
<g fill="${C.cream}" font-size="14" font-weight="600" text-anchor="middle"><text x="31" y="820">Call</text><text x="93" y="820">Map</text><text x="155" y="820">Catalog</text></g>`;
      return `<text class="hn" x="150" y="470" font-size="150" font-weight="850" fill="${C.ink}" letter-spacing="-6">138</text><text x="156" y="522" font-size="28" fill="${C.mute}">Texas-made products</text>
${phone("hph", 630, 44, 0.96, inner)}
${stag(1044, 132, "search", 1)}${stag(1044, 188, "Texas filter", 2)}${stag(1044, 447, "138 Texas-made", 3)}${stag(1044, 806, "Call · Map · Catalog", 4)}`;
    },
    timeline(q) {
      const t = gsap.timeline({ repeat: -1, repeatDelay: 0.8 });
      t.fromTo(q(".hc"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: "power2.out" }, 0.2)
        .fromTo(q(".t1"), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 1.0)
        .fromTo(q(".hq"), { attr: { width: 0 } }, { attr: { width: 112 }, duration: 1, ease: "steps(10)" }, 1.1)
        .fromTo(q(".caret"), { attr: { x: 56 } }, { attr: { x: 156 }, duration: 1, ease: "steps(10)" }, 1.1)
        .fromTo(q(".chipon"), { fill: "#ffffff", stroke: "#d6d6d6" }, { fill: C.red, stroke: C.red, duration: 0.25 }, 2.3)
        .fromTo(q(".t2"), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 2.3)
        .to(q(".hc.nt"), { opacity: 0.2, duration: 0.4 }, 2.6)
        .fromTo(q(".badge"), { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.35, stagger: 0.1, ease: "back.out(2)" }, 2.6)
        .fromTo(q(".t3"), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 2.6);
      count(t, q(".hn")[0], 138, 2.6, 1.2);
      t.fromTo(q(".rip"), { attr: { r: 4 }, opacity: 0.9 }, { attr: { r: 46 }, opacity: 0, duration: 0.8, ease: "power2.out" }, 4.1)
        .fromTo(q(".t4"), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 4.1)
        .addLabel("end", 5.0)
        .to(q(".stag,.hc"), { opacity: 0, duration: 0.4 }, 6.6);
      return t;
    },
  },

  // The landing page lays itself out, then keyboard focus steps through it.
  "nfbpwc-landing-page": {
    alt: "Animation: the landing page lays itself out in a browser window, then a keyboard focus ring steps through the links and buttons.",
    svg() {
      const cards = [0, 1, 2]
        .map((i) => {
          const x = 240 + i * 340;
          return `<g class="nb"><rect x="${x}" y="590" width="320" height="180" rx="14" fill="#f5f5f5" stroke="${C.line}" stroke-width="2"/><circle cx="${x + 40}" cy="632" r="16" fill="${C.red}"/><rect x="${x + 24}" y="672" width="220" height="14" rx="7" fill="${C.ink}"/><rect x="${x + 24}" y="700" width="260" height="10" rx="5" fill="${C.grey}"/><rect x="${x + 24}" y="720" width="200" height="10" rx="5" fill="${C.grey}"/></g>`;
        })
        .join("");
      return `<rect x="200" y="90" width="1200" height="720" rx="16" fill="#fff" stroke="${C.line}" stroke-width="2"/>
<path d="M200 106a16 16 0 0 1 16-16h1168a16 16 0 0 1 16 16v34H200z" fill="#e8e8e8"/>
<g fill="#cccccc"><circle cx="228" cy="115" r="7"/><circle cx="252" cy="115" r="7"/><circle cx="276" cy="115" r="7"/></g><rect x="320" y="103" width="560" height="24" rx="12" fill="#fff"/>
<rect class="nb" x="240" y="170" width="150" height="28" rx="4" fill="${C.ink}"/>
${[760, 850, 940, 1030].map((x) => `<rect class="nb" x="${x}" y="178" width="64" height="12" rx="6" fill="#8c8c8c"/>`).join("")}
<g class="nb"><rect x="1120" y="166" width="130" height="38" rx="19" fill="${C.red}"/><text x="1185" y="191" text-anchor="middle" fill="#fff" font-size="17" font-weight="700">Join</text></g>
<rect class="nb" x="240" y="262" width="520" height="46" rx="6" fill="${C.ink}"/><rect class="nb" x="240" y="320" width="400" height="46" rx="6" fill="${C.ink}"/>
<g class="nb" fill="#bdbdbd"><rect x="240" y="392" width="470" height="12" rx="6"/><rect x="240" y="416" width="440" height="12" rx="6"/><rect x="240" y="440" width="360" height="12" rx="6"/></g>
<g class="nb"><rect x="240" y="482" width="180" height="50" rx="25" fill="${C.ink}"/><rect x="270" y="502" width="120" height="10" rx="5" fill="${C.cream}"/></g>
<g class="nb"><rect x="820" y="250" width="420" height="300" rx="16" fill="#e6e6e6"/><path d="M840 530l120-150 80 90 60-60 120 120z" fill="#d0d0d0"/><circle cx="1160" cy="312" r="26" fill="${C.red}"/></g>
${cards}
<rect class="ring" x="752" y="170" width="80" height="28" rx="8" fill="none" stroke="${C.red}" stroke-width="4" opacity="0"/>
${stag(1432, 560, "focus order", 1)}
<g transform="translate(1440 636)"><g class="key"><rect width="124" height="64" rx="10" fill="#fff" stroke="${C.ink}" stroke-width="2.5"/><text x="62" y="41" text-anchor="middle" font-size="22" font-weight="700" fill="${C.ink}">Tab ⇥</text></g></g>`;
    },
    timeline(q) {
      const t = gsap.timeline({ repeat: -1, repeatDelay: 0.8 });
      const ring = q(".ring"), key = q(".key");
      const stops = [[752, 170, 80, 28], [842, 170, 80, 28], [932, 170, 80, 28], [1022, 170, 80, 28], [1112, 158, 146, 54], [232, 474, 196, 66], [232, 582, 336, 196]];
      t.fromTo(q(".nb"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.07, ease: "power2.out" }, 0.2)
        .fromTo(q(".t1"), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 2.6)
        .fromTo(ring, { opacity: 0, attr: { x: 752, y: 170, width: 80, height: 28 } }, { opacity: 1, duration: 0.2 }, 2.7);
      let at = 2.7;
      stops.forEach(([x, y, width, height], i) => {
        if (i) t.to(ring, { attr: { x, y, width, height }, duration: 0.35, ease: "power2.inOut" }, at);
        t.to(key, { y: 5, duration: 0.08, yoyo: true, repeat: 1 }, at);
        at += 0.75;
      });
      t.addLabel("end", at).to(q(".nb,.ring,.stag"), { opacity: 0, duration: 0.4 }, at + 1.4);
      return t;
    },
  },

  // Papers and data records join into a graph, then one paper finds its data.
  "scientific-knowledge-graph": {
    alt: "Animation: papers and data records join into a graph while counters reach 805 papers, 4,886 records and 11,691 connections. One paper then lights up with the data it came from.",
    svg() {
      const r = seeded(11);
      type Pt = { x: number; y: number };
      const P: Pt[] = [], R: Pt[] = [];
      const free = (x: number, y: number, d: number) => [...P, ...R].every((n) => Math.hypot(n.x - x, n.y - y) > d);
      for (let g = 0; P.length < 12 && g < 5000; g++) {
        const x = 220 + r() * 1160, y = 110 + r() * 520;
        if (free(x, y, 150)) P.push({ x, y });
      }
      for (let g = 0; R.length < 38 && g < 5000; g++) {
        const x = 170 + r() * 1260, y = 90 + r() * 560;
        if (free(x, y, 58)) R.push({ x, y });
      }
      const near = (n: Pt) => P.map((p, i) => [Math.hypot(p.x - n.x, p.y - n.y), i] as const).sort((a, b) => a[0] - b[0]);
      const E: { p: number; n: Pt; between?: boolean }[] = [];
      R.forEach((n) => {
        const s = near(n);
        E.push({ p: s[0][1], n });
        if (r() < 0.4) E.push({ p: s[1][1], n });
      });
      P.forEach((p) => E.push({ p: near(p)[1][1], n: p, between: true }));
      const deg = P.map((_, i) => E.filter((e) => e.p === i && !e.between).length);
      const Q = deg.indexOf(Math.max(...deg));
      const mine = new Set(E.filter((e) => e.p === Q && !e.between).map((e) => e.n));
      const f = (v: number) => v.toFixed(1);
      const edges = E.map((e) => {
        const p = P[e.p], l = Math.ceil(Math.hypot(p.x - e.n.x, p.y - e.n.y));
        const cls = e.p === Q && mine.has(e.n) ? " qe" : "";
        return `<line class="ed${cls}" x1="${f(p.x)}" y1="${f(p.y)}" x2="${f(e.n.x)}" y2="${f(e.n.y)}" stroke="#bdbdbd" stroke-width="2" stroke-dasharray="${l}" stroke-dashoffset="0" data-l="${l}"/>`;
      }).join("");
      const recs = R.map((n) => `<circle class="rec${mine.has(n) ? " qr" : ""}" cx="${f(n.x)}" cy="${f(n.y)}" r="9" fill="${C.cream}" stroke="${C.ink}" stroke-width="2.5"/>`).join("");
      const paps = P.map((p, i) => `<circle class="pap${i === Q ? " qp" : ""}" cx="${f(p.x)}" cy="${f(p.y)}" r="16" fill="${C.ink}"/>`).join("");
      const q = P[Q], tx = q.x > 1100 ? q.x - 300 : q.x + 60;
      const counters = [["papers", "805"], ["records", "4,886"], ["connections", "11,691"]]
        .map(([l, v], i) => `<text class="cn" x="${170 + i * 440}" y="800" font-size="64" font-weight="850" fill="${C.ink}" letter-spacing="-2">${v}</text><text x="${172 + i * 440}" y="838" font-size="24" fill="${C.mute}">${l}</text>`)
        .join("");
      return `<g class="pg">${edges}${recs}${paps}</g>${stag(Math.round(tx), Math.round(q.y - 60), "paper → its data", 1)}${counters}`;
    },
    timeline(q) {
      const t = gsap.timeline({ repeat: -1, repeatDelay: 0.8 });
      const cn = q(".cn");
      t.fromTo(q(".pap"), { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.4, stagger: 0.05, ease: "back.out(2)" }, 0.2)
        .fromTo(q(".rec"), { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.3, stagger: 0.02, ease: "back.out(2)" }, 0.6)
        .fromTo(q(".ed"), { strokeDashoffset: (_: number, el: Element) => data(el, "l") }, { strokeDashoffset: 0, duration: 0.6, stagger: 0.012, ease: "power1.out" }, 1.0);
      count(t, cn[0], 805, 1.0, 1.6);
      count(t, cn[1], 4886, 1.0, 1.6);
      count(t, cn[2], 11691, 1.0, 1.6);
      t.to(q(".ed:not(.qe)"), { opacity: 0.35, duration: 0.4 }, 3.3)
        .to(q(".qp"), { fill: C.red, scale: 1.35, duration: 0.3 }, 3.3)
        .to(q(".qe"), { stroke: C.red, strokeWidth: 4, duration: 0.3, stagger: 0.06 }, 3.5)
        .to(q(".qr"), { fill: C.red, stroke: C.red, duration: 0.3, stagger: 0.06 }, 3.6)
        .fromTo(q(".t1"), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 3.5)
        .addLabel("end", 4.6)
        .to(q(".pg,.stag"), { opacity: 0, duration: 0.4 }, 6.2);
      return t;
    },
  },

  // One resume moves through the four stages.
  "ai-recruiting-pipeline": {
    alt: "Animation: a resume moves through four stages, screen, schedule, offer and onboard, and each one gets a check mark.",
    svg() {
      const Y = 170, names = ["Screen", "Schedule", "Offer", "Onboard"];
      const vis = [
        (x: number) => [240, 200, 220, 170].map((w, k) => `<rect x="${x + 24}" y="${Y + 250 + k * 44}" width="${w}" height="18" rx="9" fill="#e6e6e6"/>${k % 2 ? "" : `<rect class="hl" x="${x + 24}" y="${Y + 250 + k * 44}" width="${w}" height="18" rx="9" fill="${C.red}" data-w="${w}"/>`}`).join(""),
        (x: number) => Array.from({ length: 15 }, (_, k) => `<rect class="${k === 8 ? "slot" : ""}" x="${x + 24 + (k % 5) * 52}" y="${Y + 250 + Math.floor(k / 5) * 48}" width="46" height="40" rx="7" fill="#eeeeee"/>`).join(""),
        (x: number) => `<rect x="${x + 60}" y="${Y + 236}" width="190" height="240" rx="8" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><g fill="${C.grey}"><rect x="${x + 82}" y="${Y + 262}" width="120" height="12" rx="6"/><rect x="${x + 82}" y="${Y + 290}" width="146" height="9" rx="4.5"/><rect x="${x + 82}" y="${Y + 310}" width="130" height="9" rx="4.5"/><rect x="${x + 82}" y="${Y + 330}" width="140" height="9" rx="4.5"/></g><path class="sig" d="M${x + 86} ${Y + 430}c14-30 26-30 22 0s16-28 26-6 14 8 30-10 12 22 30 4" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round" stroke-dasharray="190" stroke-dashoffset="0"/><rect x="${x + 82}" y="${Y + 444}" width="146" height="2" fill="${C.grey}"/>`,
        (x: number) => `<text x="${x + 24}" y="${Y + 268}" font-family="${MONO}" font-size="19" fill="${C.mute}">#new-hires</text><g class="bub"><circle cx="${x + 44}" cy="${Y + 330}" r="20" fill="${C.grey}"/><rect x="${x + 76}" y="${Y + 300}" width="210" height="96" rx="16" fill="${C.ink}"/><rect x="${x + 96}" y="${Y + 324}" width="140" height="12" rx="6" fill="${C.cream}"/><rect x="${x + 96}" y="${Y + 348}" width="160" height="10" rx="5" fill="#8c8c8c"/><rect x="${x + 96}" y="${Y + 368}" width="110" height="10" rx="5" fill="#8c8c8c"/></g>`,
      ];
      const boxes = names
        .map((n, i) => {
          const x = 120 + i * 350;
          return `<text x="${x + 2}" y="${Y - 18}" font-family="${MONO}" font-size="18" fill="${C.mute}">0${i + 1}</text><rect x="${x}" y="${Y}" width="310" height="540" rx="18" fill="#fff" stroke="${C.line}" stroke-width="2"/><text x="${x + 24}" y="${Y + 52}" font-size="32" font-weight="800" fill="${C.ink}" letter-spacing="-1">${n}</text>${vis[i](x)}<g transform="translate(${x + 272} ${Y + 40})"><g class="ck"><circle r="18" fill="${C.red}"/><path d="M-8 0l5 6 10-12" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
        })
        .join("");
      return `${boxes}<g class="card"><rect x="145" y="${Y + 84}" width="260" height="120" rx="14" fill="${C.ink}"/><circle cx="192" cy="${Y + 144}" r="24" fill="#555555"/><rect x="232" y="${Y + 124}" width="140" height="12" rx="6" fill="${C.cream}"/><rect x="232" y="${Y + 148}" width="100" height="10" rx="5" fill="#8c8c8c"/><text x="232" y="${Y + 186}" font-family="${MONO}" font-size="15" fill="#8c8c8c">resume.pdf</text></g>`;
    },
    timeline(q) {
      const t = gsap.timeline({ repeat: -1, repeatDelay: 0.8 });
      const card = q(".card"), ck = q(".ck");
      t.fromTo(card, { opacity: 0, x: 0 }, { opacity: 1, duration: 0.4 }, 0.2).fromTo(ck, { scale: 0, transformOrigin: "50% 50%" }, { scale: 0, duration: 0.01 }, 0);
      const stage = [
        (at: number) => t.fromTo(q(".hl"), { attr: { width: 0 } }, { attr: { width: (_: number, el: Element) => data(el, "w") }, duration: 0.4, stagger: 0.2 }, at),
        (at: number) => t.fromTo(q(".slot"), { fill: "#eeeeee" }, { fill: C.red, duration: 0.3 }, at + 0.2),
        (at: number) => t.fromTo(q(".sig"), { strokeDashoffset: 190 }, { strokeDashoffset: 0, duration: 0.8, ease: "none" }, at),
        (at: number) => t.fromTo(q(".bub"), { scale: 0, transformOrigin: "0% 100%" }, { scale: 1, duration: 0.4, ease: "back.out(1.8)" }, at),
      ];
      let at = 0.7;
      stage.forEach((play, i) => {
        if (i) {
          t.to(card, { x: i * 350, duration: 0.6, ease: "power2.inOut" }, at);
          at += 0.6;
        }
        play(at);
        at += 0.9;
        t.to(ck[i], { scale: 1, duration: 0.35, ease: "back.out(2.5)" }, at);
        at += 0.4;
      });
      t.addLabel("end", at).to(card, { opacity: 0, duration: 0.4 }, at + 1.4);
      return t;
    },
  },

  // Recipes drop into the week.
  "meal-planner": {
    alt: "Animation: recipes drop into a week of meal slots on a phone.",
    svg() {
      const PX = 560, PY = 44, S = 0.96, cols = [C.ink, C.red, "#8c8c8c", C.grey];
      const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
      const slot = (d: number, k: number) => [PX + S * (90 + k * 96), PY + S * (154 + d * 92)];
      const rows = days
        .map((n, d) => {
          const y = 140 + d * 92;
          return `<text x="24" y="${y + 52}" font-size="18" font-weight="700" fill="${C.mute}">${n}</text>` + [0, 1, 2].map((k) => `<rect x="${90 + k * 96}" y="${y + 14}" width="86" height="64" rx="12" fill="none" stroke="#d8d8d8" stroke-width="2" stroke-dasharray="6 6"/>`).join("");
        })
        .join("");
      const fill = [[1, 0, 0], [2, 1, 2], [3, 2, 1], [4, 0, 3], [4, 2, 0], [5, 1, 1], [6, 2, 2], [6, 0, 3]]
        .map(([d, k, c]) => `<rect class="mf" x="${90 + k * 96}" y="${140 + d * 92 + 14}" width="86" height="64" rx="12" fill="${cols[c]}"/>`)
        .join("");
      const inner = `<rect width="390" height="124" fill="${C.paper}"/><text x="24" y="96" font-size="34" font-weight="800" fill="${C.ink}" letter-spacing="-1">This week</text>${rows}${fill}`;
      const tray = [0, 1, 2, 3]
        .map((i) => `<g class="tc"><rect x="1040" y="${210 + i * 104}" width="330" height="86" rx="14" fill="#fff" stroke="${C.line}" stroke-width="2"/><rect x="1054" y="${222 + i * 104}" width="62" height="62" rx="10" fill="${cols[i]}"/><rect x="1134" y="${236 + i * 104}" width="170" height="13" rx="6.5" fill="${C.ink}"/><rect x="1134" y="${260 + i * 104}" width="120" height="10" rx="5" fill="${C.grey}"/></g>`)
        .join("");
      const flyers = [[0, 0], [0, 2], [1, 1], [2, 0]]
        .map(([d, k], i) => {
          const [x, y] = slot(d, k);
          return `<rect class="fl" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(86 * S).toFixed(1)}" height="${(64 * S).toFixed(1)}" rx="11" fill="${cols[i]}" data-x="${x.toFixed(1)}" data-y="${y.toFixed(1)}" data-sx="1054" data-sy="${222 + i * 104}"/>`;
        })
        .join("");
      return `<text x="1042" y="180" font-size="26" font-weight="800" fill="${C.ink}">Recipes</text>${tray}${phone("mph", PX, PY, S, inner)}${flyers}${stag(1074, 700, "a week at a glance", 1)}`;
    },
    timeline(q) {
      const t = gsap.timeline({ repeat: -1, repeatDelay: 0.8 });
      const fl = q(".fl");
      t.fromTo(q(".tc"), { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.4, stagger: 0.1, ease: "power2.out" }, 0.2)
        .fromTo(q(".mf"), { opacity: 0, scale: 0.6, transformOrigin: "50% 50%" }, { opacity: 0, scale: 0.6, duration: 0.01 }, 0)
        .fromTo(fl, { opacity: 0 }, { opacity: 0, duration: 0.01 }, 0);
      let at = 1.0;
      fl.forEach((el) => {
        t.set(el, { opacity: 1, attr: { x: data(el, "sx"), y: data(el, "sy") } }, at).to(el, { attr: { x: data(el, "x"), y: data(el, "y") }, duration: 0.6, ease: "power3.inOut" }, at);
        at += 0.55;
      });
      t.to(q(".mf"), { opacity: 1, scale: 1, duration: 0.3, stagger: 0.08, ease: "back.out(2)" }, at + 0.3)
        .fromTo(q(".t1"), { opacity: 0 }, { opacity: 1, duration: 0.3 }, at + 0.4)
        .addLabel("end", at + 1.2)
        .to(q(".fl,.mf,.stag,.tc"), { opacity: 0, duration: 0.4 }, at + 2.6);
      return t;
    },
  },
};
