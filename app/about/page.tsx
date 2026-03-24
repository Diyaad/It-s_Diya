"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import Image from "next/image";

export default function AboutPage() {
  const titleRef = useRef(null);
  const bodyRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      // 1. Initial State
      gsap.set(titleRef.current, { y: 100, opacity: 0 });
      gsap.set(bodyRef.current, { y: 100, opacity: 0 });

      // 2. Title floats in first
      tl.to(titleRef.current, {
        y: 0,
        opacity: 1,
        duration: 1,
        ease: "power4.out",
      })
      // 3. Body floats in after
      .to(
        bodyRef.current,
        {
          y: 0,
          opacity: 1,
          duration: 1.2,
          ease: "power4.out",
        },
        "-=0.6"
      );
    });
    return () => ctx.revert();
  }, []);

  return (
    <div className="bg-white min-h-screen text-black selection:bg-gray-200 overflow-x-hidden">
      {/* NAV */}
      <nav className="flex items-center justify-between px-6 md:px-24 pt-6 mb-12 md:mb-16">
        <Link href="/" className="text-3xl md:text-4xl font-bold tracking-tight">
          Diya
        </Link>
        <div className="flex gap-6 md:gap-8 text-sm font-medium">
          <Link href="/about" className="underline ">
            About
          </Link>
          <Link href="/projects" className="hover:underline">
            Projects
          </Link>
        </div>
      </nav>

      <main className="px-6 md:px-24 pb-24">
        {/* HEADER */}
        <div className="border-b border-black pb-6 md:pb-8 mb-10 md:mb-12 overflow-hidden">
          <h1
            ref={titleRef}
            className="text-5xl md:text-8xl font-bold uppercase tracking-tighter leading-none"
          >
            About
          </h1>
        </div>

        {/* EVERYTHING AFTER THE TITLE */}
        <div ref={bodyRef}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12">
            <div className="md:col-span-12 lg:col-span-7">
              <h2 className="text-2xl md:text-3xl font-bold mb-6 md:mb-8 leading-tight tracking-tight">
                A multidisciplinary approach to Computer Science and Business
                Analytics.
              </h2>
              <div className="columns-1 md:columns-2 gap-10 text-base md:text-lg leading-snug font-medium text-left md:text-justify">
                <p className="mb-6">
                  I'm a college senior in Computer Science and Business Analytics from New Jersey, passionate about building and designing solutions with humans in focus. My work blends technical development with strategic analysis, turning complex data into actionable insights that make a real difference.
                </p>
                <p className="mb-6">
                  Behind the screen, I sing, whether it's on stage, at events, or even in the shower, music keeps me inspired and creative.
                </p>
                <p>
                  I thrive on challenges, whether in tech, finance, or research, and I'm driven by the opportunity to create solutions that empower people.
                </p>
              </div>
            </div>

            {/* Visual spacer for desktop */}
            <div className="hidden lg:block col-span-1 border-l border-black/10 h-full mx-auto" />

            <div className="md:col-span-12 lg:col-span-4 flex flex-col gap-10">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">
                  Focus Areas
                </h3>
                <ul className="space-y-2 text-lg md:text-xl font-bold tracking-tight uppercase">
                  <li>UI/UX Design</li>
                  <li>Finance</li>
                  <li>Tech Consulting</li>
                  <li>Business Ops</li>
                </ul>
              </div>
              <div className="pt-8 border-t border-black">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">
                  Status
                </h3>
                <p className="text-base md:text-lg font-medium italic">
                  Seeking experience for the 2026 cycle.
                </p>
              </div>
              
              <div className="bg-[#D9D9D9] aspect-square w-full rounded-2xl overflow-hidden relative">
                <Image
                  src="/linkedinpp.jpeg"
                  alt="Diya Adhikari"
                  fill
                  style={{ objectFit: "cover" }}
                  className="rounded-2xl"
                />
              </div>
            </div>
          </div>

          {/* BOTTOM GRID */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-0 mt-16 md:mt-20 border-t border-black">
            <div className="py-6 md:py-8 md:pr-8 border-b md:border-b-0 md:border-r border-black/10">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">
                Location
              </p>
              <p className="font-bold">New Jersey, USA</p>
            </div>
            <div className="py-6 md:py-8 md:px-8 border-b md:border-b-0 md:border-r border-black/10">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">
                Education
              </p>
              <p className="font-bold">CS & Business Analytics</p>
            </div>
            <div className="py-6 md:py-8 md:pl-8">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">
                Social
              </p>
              <div className="flex flex-wrap gap-4 font-bold">
                <a href="https://www.linkedin.com/in/diyaadh/" target="_blank" rel="noopener noreferrer" className="hover:opacity-50" >
                  LinkedIn
                </a>
                <a href="https://github.com/Diyaad" target="_blank" rel="noopener noreferrer" className="hover:opacity-50">
                  GITHUB
                </a>
                <a href="https://docs.google.com/document/d/1I8r2fQBY8rn7mspzPm407BPHORBX6zd4IjvnFVcpcTo/edit?usp=sharing" target="_blank" rel="noopener noreferrer" className="hover:opacity-50" >
                  Resume
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}