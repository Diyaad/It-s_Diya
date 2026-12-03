import Image from "next/image";
import type { SiteContent } from "@/app/lib/schema";
import NameBox from "./NameBox";
import CopyEmail from "./CopyEmail";
import NoteCard from "./NoteCard";

const external = (href: string) => /^https?:/.test(href);
const linkProps = (href: string) => (external(href) ? { target: "_blank", rel: "noopener noreferrer" } : {});

export function HeroSection({ hero }: { hero: SiteContent["hero"] }) {
  const side = hero.location.split("·").map((s) => s.trim()).filter(Boolean);
  return (
    <section className="hero band dark">
      <div className="wrap" style={{ width: "100%" }}>
        <p className="label">{hero.tagline}</p>
        <NameBox name={hero.name} />
      </div>
      <div className="wrap hfoot" style={{ width: "100%" }}>
        <div>
          <p className="big">{hero.subheading}</p>
        </div>
        <div className="side">
          {side.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutSection({ about }: { about: SiteContent["about"] }) {
  const [q, ...rest] = about.paragraphs;
  return (
    <section className="band about">
      <div className="wrap">
        <div>
          <div className="pic">
            <Image
              src={about.image}
              alt={about.imageAlt}
              fill
              sizes="(max-width: 900px) 420px, 40vw"
              style={{ objectFit: "cover", objectPosition: about.imagePosition ?? "center" }}
            />
            {about.caption && <span className="tag">{about.caption}</span>}
          </div>
        </div>
        <div>
          <p className="label">{about.label}</p>
          {q && <p className="q">{q}</p>}
          <div className="body">
            {rest.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function WritingSection({ writing }: { writing: NonNullable<SiteContent["writing"]> }) {
  return (
    <section className="band writing">
      <div className="wrap">
        <div className="top">
          <div>
            <p className="label">Once a month</p>
            <h2>
              {writing.label}
              <span className="red">.</span>
            </h2>
          </div>
          <p>{writing.intro}</p>
        </div>
        <ol className="posts" reversed>
          {writing.posts.map((p) => (
            <li key={p.href}>
              <a className="post" data-cursor="Read" href={p.href} {...linkProps(p.href)}>
                <span className="m">{p.month || "Earlier"}</span>
                <h3>{p.title}</h3>
                <span className="go">Read ↗</span>
              </a>
            </li>
          ))}
        </ol>
        {writing.profile && (
          <a className="more" href={writing.profile} {...linkProps(writing.profile)}>
            All writing on Medium ↗
          </a>
        )}
      </div>
    </section>
  );
}

export function ContactSection({ connect }: { connect: SiteContent["connect"] }) {
  return (
    <section className="dark band contact">
      <div className="wrap">
        <div>
        <p className="label">{connect.label}</p>
        <h2>
          {connect.heading}
          <span className="red">.</span>
        </h2>
        <a className="mail" href={`mailto:${connect.email}`}>
          {connect.email}
        </a>
        <div className="cta">
          <CopyEmail email={connect.email} />
          {connect.links.map((l) => (
            <a key={l.href} href={l.href} {...linkProps(l.href)}>
              {l.label} ↗
            </a>
          ))}
        </div>
        </div>
        <div>
          <p className="label">Or leave me a note</p>
          <NoteCard email={connect.email} />
        </div>
      </div>
    </section>
  );
}

export function SiteFooter({ connect }: { connect: SiteContent["connect"] }) {
  return (
    <footer className="foot">
      <div className="wrap">
        <span>{connect.footer}</span>
        <span>Austin, TX</span>
      </div>
    </footer>
  );
}
