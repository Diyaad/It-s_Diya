"use client";

import React, { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import Link from "next/link";
import Image from "next/image";

// Assets
import blackCoat from "@/public/black-coat.jpeg";
import conference from "@/public/conference.jpeg";
import flags from "@/public/flags.jpeg";
import linkedinpp from "@/public/linkedinpp.jpeg";
import mealPlanner from "@/public/meal planner.jpeg";
import nycBpw from "@/public/nyc-bpw.jpeg";
import unNepal from "@/public/UN-NEPAL.jpeg";
import un from "@/public/UN.jpeg";
import unhq from "@/public/unhq.jpeg";

declare global {
  interface Window {
    hasSeenIntro?: boolean;
  }
}

interface CardProps {
  frontColor: string;
  backColor: string;
  image: string;
  title: string;
  subTitle: string;
  tools: string;
  description: string;
}

export default function Home() {
  const [loading, setLoading] = useState(true);
  const nameRef = useRef<HTMLDivElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const preloaderRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    const hasSeenIntro = window.hasSeenIntro;
    const isMobile = window.innerWidth < 768;

    const ctx = gsap.context(() => {
      if (hasSeenIntro) {
        setLoading(false);
        gsap.set(preloaderRef.current, { display: "none" });
        gsap.set(nameRef.current, {
          position: "absolute",
          top: "24px",
          left: isMobile ? "24px" : "96px",
          scale: isMobile ? 0.5 : 0.35, // Larger mobile scale
          xPercent: 0,
          yPercent: 0,
          transformOrigin: "left top",
        });
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          setLoading(false);
          window.hasSeenIntro = true;
          gsap.set(nameRef.current, {
            position: "absolute",
            top: "24px",
          });
        },
      });

      gsap.set(preloaderRef.current, { backgroundColor: "#ffffff" });

      tl.from(".char", {
        y: 150,
        opacity: 0,
        duration: 1,
        stagger: 0.1,
        ease: "expo.out",
      })
        .from(subRef.current, {
          opacity: 0,
          y: 20,
          duration: 0.8,
        }, "-=0.5")
        .to(nameRef.current, {
          delay: 0.8,
          duration: 1.5,
          scale: isMobile ? 0.5 : 0.35, // Larger mobile scale
          top: "24px",
          left: isMobile ? "24px" : "96px",
          xPercent: 0,
          yPercent: 0,
          transformOrigin: "left top",
          ease: "expo.inOut",
        })
        .to(subRef.current, {
          opacity: 0,
          duration: 0.5,
        }, "<")
        .to(preloaderRef.current, {
          opacity: 0,
          duration: 0.8,
          pointerEvents: "none",
        }, "-=0.3");
    });

    return () => ctx.revert();
  }, []);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollTo = direction === "left" ? scrollLeft - clientWidth / 2 : scrollLeft + clientWidth / 2;
      scrollRef.current.scrollTo({ left: scrollTo, behavior: "smooth" });
    }
  };

  return (
    <>
      {/* Diya Logo - text-8xl for mobile sharpness */}
      <div
        ref={nameRef}
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[110] flex overflow-hidden text-8xl md:text-9xl font-bold tracking-tighter text-black pointer-events-none"
      >
        {"Diya".split("").map((char, i) => (
          <span key={i} className="char inline-block">
            {char}
          </span>
        ))}
      </div>

      <div
        ref={preloaderRef}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-white"
      >
        <p
          ref={subRef}
          className="mt-40 text-xs md:text-sm uppercase tracking-[0.3em] font-medium text-gray-500 text-center px-6"
        >
          Curious, Analytical, Creative
        </p>
      </div>

      <div className="bg-white relative">
        <main className="min-h-screen px-6 md:px-24 pt-6">
          <nav className="flex items-center justify-between mb-10 md:mb-14">
            <div className="w-20 md:w-32 h-10 invisible">Diya</div>
            <div className="flex gap-6 md:gap-8 text-sm font-medium text-black">
              <Link href="/about" className="hover:underline">About</Link>
              <Link href="/projects" className="hover:underline">Projects</Link>
            </div>
          </nav>

          <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Intro Text & Conference Box */}
            <div className="col-span-1 md:col-span-6 flex flex-col gap-4 h-auto md:h-[600px]">
              <div className="md:h-[25%] flex items-start">
                <p className="text-base md:text-lg font-medium leading-snug text-black py-4 md:py-0">
                  Multidisciplinary college senior majoring in Computer Science
                  and Business Analytics. Seeking experience in Finance, 
                  Technology Consulting & Business Operations.
                </p>
              </div>
              <div className="h-[300px] md:flex-1 bg-[#B8C6F1] rounded-3xl relative overflow-hidden">
                <Image
                  src={conference}
                  alt="Conference"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover scale-110 object-[center_70%]"
                />
              </div>
            </div>

            {/* Profile/Nepal Image */}
            <div className="col-span-1 md:col-span-6 h-[400px] md:h-[600px] overflow-hidden bg-[#E2E8C0] rounded-3xl relative">
              <Image
                src={unNepal}
                alt="Profile"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover scale-105 object-[center_90%]"
              />
            </div>

            {/* NYCBpw Image */}
            <div className="col-span-1 md:col-span-7 bg-[#F1B8D9] rounded-3xl h-60 md:h-80 relative overflow-hidden">
              <Image
                src={nycBpw}
                alt="NYC BPW"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover object-center"
              />
            </div>

            {/* Meal Planner Image */}
            <div className="col-span-1 md:col-span-5 bg-[#89a3d7] rounded-3xl h-60 md:h-80 relative overflow-hidden">
              <Image
                src={mealPlanner}
                alt="Meal Planner"
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover scale-100 object-[center_center]"
              />
            </div>
          </section>
        </main>

        <section className="bg-[#1A1816] py-16 px-6 md:px-24 text-white overflow-hidden mt-20">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
            <h2 className="text-4xl md:text-6xl font-bold uppercase tracking-tighter">
              Current Activities
            </h2>
            <div className="flex gap-4">
              <button
                onClick={() => scroll("left")}
                className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center border border-white/20 rounded-full hover:bg-white hover:text-black transition-all"
              >
                ←
              </button>
              <button
                onClick={() => scroll("right")}
                className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center border border-white/20 rounded-full hover:bg-white hover:text-black transition-all"
              >
                →
              </button>
            </div>
          </div>
          <div
            ref={scrollRef}
            className="flex gap-6 overflow-x-auto no-scrollbar pb-4 scroll-smooth items-start"
          >
            <div className="h-[300px] md:h-[450px] w-[280px] md:w-[600px] bg-[#B8C6F1] relative overflow-hidden rounded-3xl flex-shrink-0">
              <Image src={unhq} alt="UNHQ" fill className="object-cover object-[center,90%]" />
            </div>
            <div className="h-[300px] md:h-[450px] w-auto bg-[#B8C6F1] relative overflow-hidden rounded-3xl flex-shrink-0">
              <Image src={blackCoat} alt="Diya" className="h-full w-auto object-cover" />
            </div>
            <div className="h-[300px] md:h-[450px] w-[280px] md:w-[600px] bg-[#B8C6F1] relative overflow-hidden rounded-3xl flex-shrink-0">
              <Image src={conference} alt="Conference" fill className="object-cover object-[center,90%]" />
            </div>
          </div>
        </section>

        <section className="bg-white py-16 px-6 md:px-24 text-black overflow-hidden">
          <div className="flex justify-between items-end mb-12">
            <div className="max-w-4xl">
              <h2 className="text-4xl md:text-6xl mb-4 font-bold uppercase tracking-tighter">
                Leadership & Projects
              </h2>
              <div className="text-base md:text-lg font-medium text-gray-700">
                <Link href="/projects" className="flex items-center gap-1 group text-black no-underline">
                  Dive In <span className="text-xl transition-transform group-hover:translate-x-1">→</span>
                </Link>
              </div>
            </div>
          </div>
          <CardGridSection />
        </section>

        <Footer />
      </div>

      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </>
  );
}

function Card({ frontColor, backColor, title, description, subTitle, tools, image }: CardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  return (
    <div className="group h-[350px] md:h-[400px] [perspective:1000px] cursor-pointer" onClick={() => setIsFlipped(!isFlipped)}>
      <div className={`relative w-full h-full transition-all duration-500 [transform-style:preserve-3d] ${isFlipped ? "[transform:rotateY(180deg)]" : ""}`}>
        <div className="absolute inset-0 w-full h-full rounded-3xl gap-2 flex flex-col [backface-visibility:hidden]" style={{ backgroundColor: frontColor }}>
          <div className="flex-1 flex items-start relative justify-center overflow-hidden">
            <Image src={image} alt={title} fill sizes="(max-width: 768px) 100vw, 33vw" className="w-full h-full object-cover object-[center_80%] rounded-t-3xl" />
          </div>
          <div className="p-4 md:p-6">
            <h1 className="text-lg md:text-xl font-bold text-black tracking-tight">{title}</h1>
            <p className="text-xs md:text-sm text-black/70">{subTitle}</p>
          </div>
        </div>
        <div className="absolute inset-0 w-full h-full rounded-3xl p-6 md:p-8 flex flex-col justify-center text-left [backface-visibility:hidden] [transform:rotateY(180deg)]" style={{ backgroundColor: backColor }}>
          <div className="space-y-2 md:space-y-4">
            <p className="text-lg md:text-xl font-bold text-black/80 pb-2 md:pb-6">{subTitle}</p>
            <div>
              <span className="text-sm font-bold uppercase text-black block">Tools</span>
              <p className="text-xs md:text-sm font-medium text-black/80">{tools}</p>
            </div>
            <div>
              <span className="text-sm font-bold uppercase text-black block">Focus</span>
              <p className="text-xs md:text-sm font-medium text-black/80 leading-tight md:leading-snug line-clamp-4 md:line-clamp-none">{description}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CardGridSection() {
  const cards = [
    {
      front: "#E2E8C0",
      back: "#E2E8C0",
      image: "/donor.jpeg",
      title: "Data Analytics & Financial Insights",
      subTitle: "Evaluation of Alumni Donors",
      tools: "Power BI, Excel, Data Analysis",
      description: "Analyzed university donor data to identify giving patterns and predict donor behavior. Key findings showed that 52% of contributions came from organizations totaling $34.5M.",
    },
    {
      front: "#CFF7E2",
      back: "#CFF7E2",
      image: "/meal planner.jpeg",
      title: "UX / Product Design",
      subTitle: "Meal Planner App - UX/UI Prototype",
      tools: "Figma",
      description: "Designed a meal planner app prototype with a focus on usability and accessibility, applying UX/UI principles to make everyday planning easier for users.",
    },
    {
      front: "#B8C6F1",
      back: "#B8C6F1",
      image: "/conference.jpeg",
      title: "Research & NSF Fellowship",
      subTitle: "NSF CICF Fellow - Spring 2026",
      tools: "National Science Foundation",
      description: "Selected as a fellow in a competitive NSF program supporting advanced computing research and leadership development.",
    },
  ];
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {cards.map((card, index) => (
        <Card 
          key={index} 
          frontColor={card.front} 
          backColor={card.back} 
          image={card.image} 
          title={card.title} 
          subTitle={card.subTitle} 
          tools={card.tools} 
          description={card.description} 
        />
      ))}
    </div>
  );
}

function Footer() {
  return (
    <footer className="px-6 md:px-24 py-12 bg-white border-t border-gray-100">
      <div className="flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="flex flex-col gap-2 items-center md:items-start text-center md:text-left">
          <h2 className="text-2xl font-bold tracking-tighter text-black">Diya</h2>
          <p className="text-xs font-medium text-gray-400 uppercase tracking-widest">© {new Date().getFullYear()} All Rights Reserved</p>
        </div>
        <div className="flex gap-6 md:gap-8 text-xs md:text-sm font-semibold uppercase tracking-wider text-black">
          <a href="https://www.linkedin.com/in/diyaadh/" target="_blank" rel="noopener noreferrer" className="hover:opacity-50">LinkedIn</a>
          <a href="https://github.com/Diyaad" target="_blank" rel="noopener noreferrer" className="hover:opacity-50">GitHub</a>
          <a href="/Diya Adhikari resume.pdf" target="_blank" rel="noopener noreferrer" className="hover:opacity-50">Resume</a>
        </div>
      </div>
    </footer>
  );
}