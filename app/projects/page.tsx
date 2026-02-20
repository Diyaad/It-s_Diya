"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import Image from "next/image";

interface CardProps {
  frontColor: string;
  backColor: string;
  image: string;
  title: string;
  subTitle: string;
  tools: string;
  description: string;
  link?: string;
}

const ProjectCard = ({
  frontColor,
  backColor,
  title,
  description,
  subTitle,
  tools,
  image,
  link,
}: CardProps) => {
  const [isFlipped, setIsFlipped] = useState(false);

  return (
    <div
      className="project-card group h-[400px] [perspective:1000px] cursor-pointer"
      onClick={() => setIsFlipped(!isFlipped)}
    >
      <div
        className={`relative w-full h-full transition-all duration-500 [transform-style:preserve-3d] ${
          isFlipped ? "[transform:rotateY(180deg)]" : ""
        }`}
      >
        {/* Front Side */}
        <div
          className="absolute inset-0 w-full h-full rounded-3xl gap-2 flex flex-col [backface-visibility:hidden]"
          style={{ backgroundColor: frontColor }}
        >
          {/* Top Image Area */}
          <div className="relative w-full h-[65%] overflow-hidden rounded-t-3xl">
            <Image
              src={image}
              alt={title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              style={{ objectFit: "cover", objectPosition: "center" }}
            />
          </div>

          {/* Text Content */}
          <div className="p-6">
            <h1 className="text-xl font-bold text-black tracking-tight leading-tight">
              {title}
            </h1>
            <p className="text-sm text-black/70 mt-1">{subTitle}</p>
          </div>
        </div>

        {/* Back Side */}
        <div
          className="absolute inset-0 w-full h-full rounded-3xl p-8 flex flex-col justify-center text-left [backface-visibility:hidden] [transform:rotateY(180deg)]"
          style={{ backgroundColor: backColor }}
        >
          <div className="space-y-4">
            <div>
              <p className="text-sm font-bold text-black/90 leading-tight">
                {subTitle}
              </p>
            </div>

            <div>
              <span className="text-xs font-bold uppercase text-black block tracking-widest">
                Tools
              </span>
              <p className="text-sm font-medium text-black/80">{tools}</p>
            </div>

            <div>
              <span className="text-xs font-bold uppercase text-black block tracking-widest">
                Findings
              </span>
              <p className="text-sm font-medium text-black/80 leading-snug line-clamp-6">
                {description}
              </p>
              {link && (
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-black font-bold underline text-sm mt-4 block"
                  onClick={(e) => e.stopPropagation()} // Prevent flip when clicking link
                >
                  View Project →
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function ProjectsPage() {
  const titleRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      // Set initial states
      gsap.set(".project-card", { y: 100, opacity: 0 });

      tl.fromTo(
        titleRef.current,
        { y: 100, opacity: 0 },
        { y: 0, opacity: 1, duration: 1, ease: "power4.out" }
      ).to(
        ".project-card",
        {
          y: 0,
          opacity: 1,
          duration: 1.2,
          stagger: 0.1,
          ease: "power4.out",
        },
        "-=0.6"
      );
    });
    return () => ctx.revert();
  }, []);

  const projectList = [
    {
      frontColor: "#E2E8C0",
      backColor: "#E2E8C0",
      image: "/donor.jpeg",
      title: "Data Analytics & Financial Insights",
      subTitle: "Evaluation of Alumni Donors",
      tools: "Power BI, Excel, Data Analysis",
      description:
        "Analyzed university donor data to identify giving patterns and predict donor behavior. Key findings included tracking organizational contributions totaling $34.5M.",
      link: "https://docs.google.com/presentation/d/1Ca4__uGOvJOnWx6yB_oh-cajBbk7UNHW/edit?usp=sharing",
    },
    {
      frontColor: "#CFF7E2",
      backColor: "#CFF7E2",
      image: "/meal planner.jpeg",
      title: "UX / Product Design",
      subTitle: "Meal Planner App - UX/UI Prototype",
      tools: "Figma",
      description:
        "Designed a meal planner app prototype with a focus on usability and accessibility, applying UX/UI principles to make everyday planning easier.",
      link: "https://www.figma.com/proto/LamdFTSracByZCVWqcxcMz/Meal-planner?node-id=18-19&viewport=236%2C358%2C0.06&t=Du7cG8vl5ie6WCga-1&scaling=scale-down&content-scaling=fixed&starting-point-node-id=18%3A19&page-id=8%3A11",
    },
    {
      frontColor: "#B8C6F1",
      backColor: "#B8C6F1",
      image: "/nyc-bpw.jpeg",
      title: "UX / Product Design",
      subTitle: "NFBPWC New York Landing Page Prototype",
      tools: "Figma, Accessibility Considerations",
      description:
        "Created a landing page prototype for NFBPWC New York’s website, focusing on clear structure and accessibility for a diverse audience.",
      link: "https://www.figma.com/proto/eGTG38HbaNxUpDu7G5Ygro/8---left-no-crumbs?node-id=8-11",
    },
    {
      frontColor: "#D9EAF1",
      backColor: "#D9EAF1",
      image: "/black-coat.jpeg",
      title: "Fellowship",
      subTitle: "NSF CICF Fellow - Spring 2026",
      tools: "National Science Foundation",
      description:
        "Selected as a Spring 2026 NSF CICF Fellow, recognizing involvement in computing-focused research and technical growth.",
    },
    {
      frontColor: "#FFE4BC",
      backColor: "#FFE4BC",
      image: "/conference.jpeg",
      title: "Research",
      subTitle: "CCSC Conference Presentation",
      tools: "Survey, Heuristic Evaluation, UDL Priniciples",
      description:
        "Presented research on the usability and accessibility of learning management systems, connecting student experience with technology design.",
    },
    {
      frontColor: "#CFF7E2",
      backColor: "#CFF7E2",
      image: "/mentor.jpeg",
      title: "Mentorship",
      subTitle: "The DATAJAM",
      tools: "Excel, Python, PowerBI",
      description:
        "Mentored students in data analysis, guiding them as they turned raw data into meaningful insights and presentations.",
    },
    {
      frontColor: "#E2E8C0",
      backColor: "#E2E8C0",
      image: "/volunteer.jpeg",
      title: "Global Engagement & Service",
      subTitle: "UN CoNGO General Assembly Volunteering",
      tools: "BPW International, United Nations",
      description:
        "Volunteered at the 28th General Assembly of CoNGO at the United Nations, supporting collaboration among global NGOs.",
    },
  ];

  return (
    <div className="bg-white min-h-screen overflow-x-hidden">
      <nav className="flex items-center justify-between px-6 md:px-24 pt-6 mb-12 md:mb-20">
        <Link href="/" className="text-3xl md:text-4xl font-bold tracking-tight text-black">
          Diya
        </Link>
        <div className="flex gap-6 md:gap-8 text-sm font-medium text-black">
          <Link href="/about" className="hover:underline">
            About
          </Link>
          <Link href="/projects" className="underline">
            Projects
          </Link>
        </div>
      </nav>

      <header className="px-6 md:px-24 mb-12 md:mb-16 overflow-hidden">
        <h1
          ref={titleRef}
          className="text-5xl md:text-8xl font-bold uppercase tracking-tighter text-black leading-[0.9]"
        >
          Selected <br /> Work
        </h1>
      </header>

      <main className="px-6 md:px-24 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {projectList.map((project, index) => (
            <ProjectCard key={index} {...project} />
          ))}
        </div>
      </main>

      <footer className="px-6 md:px-24 py-12 border-t border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
          © 2026 Diya
        </p>
        <Link href="/" className="text-sm font-bold uppercase hover:underline">
          Back Home
        </Link>
      </footer>
    </div>
  );
}