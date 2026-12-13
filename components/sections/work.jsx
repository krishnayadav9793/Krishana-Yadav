"use client";

import React, { useEffect, useState, useRef } from "react";
import { motion, useInView } from "motion/react";
import { getLeetCode } from "@/lib/leetCode";
import { getCodeforcesStats } from "@/lib/codeforce";
import { ExternalLink, Github, Trophy, Smartphone, ArrowUpRight, Radio, Activity, Code2, RotateCw } from "lucide-react";
import SectionHeader from "@/components/ui/section-header";

const projects = [
  {
    id: "devsync",
    title: "Devsync",
    description:
      "DevSync is a modern, real-time collaborative development workspace designed to streamline remote teamwork for engineering and programming teams. By unifying code editing, project management, and live communication, DevSync eliminates the friction of switching between multiple standalone tools like text editors, chat apps, and video conferencing software.",
    tags: ["React", "Node.js", "WebSockets", "Docker", "WEBRTC", "Express", "Tailwind CSS", "JWT"],
    demoLink: "https://devsync-three.vercel.app/",
    codeLink: "https://github.com/krishnayadav9793/devsync",
    category: "Full Stack",
    featured: true,
  },
  {
    id: "learn-flex",
    title: "Learn Flex",
    description:
      "Learn Flex is a full-stack competitive learning platform that enables students to prepare for technical exams through weekly quizzes, topic-wise practice questions, and real-time 1v1 quiz battles. Users selecting the same exam are automatically matched, given a randomized 10-question challenge, and compete within 10 minutes, with the highest scorer declared the winner.",
    tags: ["React", "Express", "JsonWebToken", "Socket.io", "Tailwind", "Vercel", "Render"],
    demoLink: "https://learn-flex-yw72.vercel.app/HomePage",
    codeLink: "https://github.com/krishnayadav9793/Learn_Flex",
    category: "Full Stack",
    featured: false,
  },
  {
    id: "game-on",
    title: "Game On",
    description:
      "Developed and deployed a cross-platform Multi-Game Android Application featuring 10+ interactive games using React Native and Expo. Built a responsive, component-based architecture for a seamless user experience, collaborated using Git/GitHub, and distributed the application through Expo EAS for testing and deployment.",
    tags: ["React Native", "Expo", "Git/ GitHub", "Expo EAS"],
    demoLink: "https://github.com/krishnayadav9793/Game-On",
    codeLink: "https://github.com/krishnayadav9793/Game-On",
    category: "Android App",
    featured: false,
    image: "/Game-on.png"
  }
];

function AnimatedNumber({ value, loading = false, prefix = "", fallbackLabel = "—" }) {
  const [displayValue, setDisplayValue] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-10px" });
  const numericTarget = typeof value === "number" && Number.isFinite(value) ? value : null;

  useEffect(() => {
    if (!isInView || numericTarget === null) return;

    let frameId;
    const duration = 900;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(numericTarget * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [isInView, numericTarget]);

  if (loading) {
    return (
      <span
        ref={ref}
        className="inline-block h-[1em] w-16 rounded-md bg-slate-200 dark:bg-white/10 animate-pulse align-middle"
        aria-label="Loading"
      />
    );
  }

  if (numericTarget === null) {
    return (
      <span ref={ref} className="font-mono font-medium text-slate-400 dark:text-neutral-500 text-base sm:text-lg">
        {fallbackLabel}
      </span>
    );
  }

  return (
    <span ref={ref} className="font-display font-bold text-slate-900 dark:text-white tracking-tight tabular-nums">
      {prefix}
      {displayValue}
    </span>
  );
}

function ProfileTelemetryCard({
  title,
  icon: Icon,
  status,
  solved,
  current,
  currentLabel = "Rating",
  max,
  maxLabel = "Max Rating",
  accentColor,
  link,
  onRetry,
}) {
  const cardRef = useRef(null);
  const isLoading = status === "loading";
  const isUnavailable = status === "unavailable";

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className="group relative flex flex-col justify-between p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#0a0b12]/80 border border-slate-200/80 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20 transition-all duration-300 overflow-hidden shadow-[0_10px_30px_rgba(15,23,42,0.04)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.5)] glow-spotlight"
      style={{ "--glow-color": "rgba(99,102,241,0.06)" }}
    >
      {/* Background Accent Gradient */}
      <div className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-15 pointer-events-none ${accentColor}`} />

      {/* Header */}
      <div className="flex items-center justify-between gap-2 z-10">
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 focus:outline-none"
        >
          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-800 dark:text-white group-hover:scale-105 transition-transform">
            <Icon size={18} className="text-slate-800 dark:text-white" />
          </div>
          <div>
            <h4 className="font-display font-bold text-base text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors flex items-center gap-1.5">
              <span>{title}</span>
              <ArrowUpRight size={13} className="text-slate-400 dark:text-neutral-500 group-hover:text-slate-900 dark:group-hover:text-white transition-colors" />
            </h4>
            <span className="font-mono text-[10px] text-slate-500 dark:text-neutral-400">
              {isLoading ? "SYNCING TELEMETRY..." : isUnavailable ? "NO API RESPONSE" : "TELEMETRY SYNCED"}
            </span>
          </div>
        </a>

        {isLoading ? (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-mono text-[9px] uppercase tracking-wider font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400 animate-pulse" />
            <span>Syncing</span>
          </div>
        ) : isUnavailable ? (
          <button
            type="button"
            onClick={onRetry}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-600 dark:text-amber-400 font-mono text-[9px] uppercase tracking-wider font-semibold transition-colors cursor-pointer"
            title="Retry fetching live stats"
          >
            <RotateCw size={10} />
            <span>Retry</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-mono text-[9px] uppercase tracking-wider font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-ping" />
            <span>Live</span>
          </div>
        )}
      </div>

      {/* Middle metric */}
      <div className="pt-6 pb-4 z-10">
        <span className="font-mono text-[10px] uppercase text-slate-500 dark:text-neutral-400 tracking-widest block">
          Solved Questions
        </span>
        <div className="text-3xl sm:text-4xl mt-1 flex items-baseline gap-1.5 min-h-[2.5rem]">
          <AnimatedNumber value={solved} loading={isLoading} fallbackLabel="Unavailable" />
          {typeof solved === "number" && (
            <span className="text-xs font-mono text-slate-500 dark:text-neutral-400">/ total</span>
          )}
        </div>
      </div>

      {/* Bottom Ratings row */}
      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200/80 dark:border-white/[0.06] z-10">
        <div>
          <span className="text-[10px] font-mono text-slate-500 dark:text-neutral-400 uppercase tracking-wider block">
            {currentLabel}
          </span>
          <div className="text-lg sm:text-xl font-bold font-display mt-0.5 min-h-[1.75rem]">
            <AnimatedNumber value={current} loading={isLoading} fallbackLabel="—" />
          </div>
        </div>
        <div>
          <span className="text-[10px] font-mono text-slate-500 dark:text-neutral-400 uppercase tracking-wider block">
            {maxLabel}
          </span>
          <div className="text-lg sm:text-xl font-bold font-display mt-0.5 min-h-[1.75rem]">
            <AnimatedNumber value={max} loading={isLoading} fallbackLabel="—" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WorkSection() {
  const [leetcodeData, setLeetcodeData] = useState({
    status: "loading",
    solved: null,
    currentRating: null,
    maxRating: null,
  });
  const [cfData, setCfData] = useState({
    status: "loading",
    solved: null,
    currentRating: null,
    maxRating: null,
    rank: null,
  });

  const loadLeetCode = async () => {
    setLeetcodeData((prev) => ({ ...prev, status: "loading" }));
    const lc = await getLeetCode();
    if (lc?.success) {
      setLeetcodeData({
        status: "ready",
        solved: lc.totalSolved,
        currentRating: lc.rating,
        maxRating: lc.maxRating,
      });
    } else {
      setLeetcodeData({
        status: "unavailable",
        solved: null,
        currentRating: null,
        maxRating: null,
      });
    }
  };

  const loadCodeforces = async () => {
    setCfData((prev) => ({ ...prev, status: "loading" }));
    const cf = await getCodeforcesStats();
    if (cf?.success) {
      setCfData({
        status: "ready",
        solved: cf.solved,
        currentRating: cf.currentRating,
        maxRating: cf.maxRating,
        rank: cf.rank,
      });
    } else {
      setCfData({
        status: "unavailable",
        solved: null,
        currentRating: null,
        maxRating: null,
        rank: null,
      });
    }
  };

  useEffect(() => {
    loadLeetCode();
    loadCodeforces();
  }, []);

  const featuredProject = projects.find((p) => p.featured) || projects[0];
  const secondaryProjects = projects.filter((p) => p.id !== featuredProject.id);

  return (
    <section id="work" className="relative py-28 md:py-36 bg-background text-foreground transition-colors duration-300">
      {/* Background Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.02)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:5rem_5rem] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 md:px-12 relative z-10 w-full">
        {/* Section Header */}
        <SectionHeader
          badge="01 // WORK & TELEMETRY"
          title="Featured Projects & Competitive Analytics"
          description="A real-time overview of my computer science projects and daily progress tracking on popular programming competitive hubs."
        />

        {/* Coding Hubs Live Telemetry Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          <ProfileTelemetryCard
            title="LeetCode"
            icon={Code2}
            status={leetcodeData.status}
            accentColor="bg-amber-500"
            solved={leetcodeData.solved}
            current={leetcodeData.currentRating}
            currentLabel="Contest Rating"
            max={leetcodeData.maxRating}
            maxLabel="Top Rating"
            link="https://leetcode.com/u/_krishna__yadav_/"
            onRetry={loadLeetCode}
          />
          <ProfileTelemetryCard
            title="Codeforces"
            icon={Trophy}
            status={cfData.status}
            accentColor="bg-cyan-500"
            solved={cfData.solved}
            current={cfData.currentRating}
            currentLabel={cfData.rank ? `${cfData.rank.charAt(0).toUpperCase()}${cfData.rank.slice(1)} Rating` : "Current Rating"}
            max={cfData.maxRating}
            maxLabel="Max Rating"
            link="https://codeforces.com/profile/krishna_yadav_"
            onRetry={loadCodeforces}
          />
        </div>

        {/* FEATURED PROJECT: Flagship Bento Card */}
        <div className="mb-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="group relative rounded-3xl bg-white dark:bg-[#090a12]/90 border border-slate-200/80 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20 p-6 sm:p-8 md:p-10 transition-all duration-300 overflow-hidden shadow-[0_16px_40px_rgba(15,23,42,0.06)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.6)]"
          >
            {/* Ambient Background Glow */}
            <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              
              {/* Left Column: Project Details */}
              <div className="lg:col-span-7 flex flex-col justify-between space-y-6 text-left">
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <span className="px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-300 font-mono text-xs font-semibold">
                      FEATURED PROJECT // {featuredProject.category.toUpperCase()}
                    </span>
                    <span className="text-xs font-mono text-slate-500 dark:text-neutral-400">ARCH: DISTRIBUTED</span>
                  </div>

                  <h3 className="text-3xl sm:text-4xl font-display font-extrabold text-slate-900 dark:text-white tracking-tight group-hover:text-indigo-600 dark:group-hover:text-indigo-200 transition-colors">
                    {featuredProject.title}
                  </h3>
                </div>

                <p className="text-slate-600 dark:text-neutral-300 font-sans font-light text-sm sm:text-base leading-relaxed">
                  {featuredProject.description}
                </p>

                {/* Tech Chips */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {featuredProject.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-neutral-300 font-mono text-xs group-hover:border-slate-300 dark:group-hover:border-white/15 transition-colors"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {/* Action CTAs */}
                <div className="flex items-center gap-4 pt-3">
                  <a
                    href={featuredProject.demoLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-black dark:hover:bg-neutral-200 font-semibold text-xs font-mono transition-all shadow-[0_4px_16px_rgba(15,23,42,0.15)] dark:shadow-[0_0_20px_rgba(255,255,255,0.2)]"
                  >
                    <span>Live Demo</span>
                    <ArrowUpRight size={14} />
                  </a>

                  <a
                    href={featuredProject.codeLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 dark:bg-white/[0.04] dark:border-white/10 dark:hover:border-white/25 dark:text-white font-mono text-xs transition-all shadow-sm dark:shadow-none"
                  >
                    <Github size={14} />
                    <span>Source Code</span>
                  </a>
                </div>
              </div>

              {/* Right Column: High-tech Visual Workspace Representation */}
              <div className="lg:col-span-5 w-full">
                <div className="relative rounded-2xl bg-[#0d0e18] border border-white/[0.08] p-5 shadow-inner overflow-hidden font-mono text-xs text-left">
                  {/* Window Bar */}
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/[0.06] text-neutral-400">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                    </div>
                    <span className="text-[11px] text-neutral-400">devsync.workspace.ts</span>
                    <span className="text-emerald-400 text-[10px]">RTC_CONNECTED</span>
                  </div>

                  {/* Code Mockup Snippet */}
                  <div className="space-y-1.5 text-[11px] text-neutral-300 leading-relaxed overflow-x-auto">
                    <div>
                      <span className="text-indigo-400">import</span> &#123; WebRTC, Socket &#125;{" "}
                      <span className="text-indigo-400">from</span>{" "}
                      <span className="text-emerald-300">"devsync/core"</span>;
                    </div>
                    <div className="text-neutral-500">// Initialize multi-peer workspace</div>
                    <div>
                      <span className="text-indigo-400">const</span> workspace ={" "}
                      <span className="text-cyan-300">new</span> CollaborativeRoom(&#123;
                    </div>
                    <div className="pl-4">
                      roomId: <span className="text-amber-300">"global-cluster"</span>,
                    </div>
                    <div className="pl-4">
                      encryption: <span className="text-amber-300">"AES-GCM"</span>,
                    </div>
                    <div className="pl-4">
                      webrtc: <span className="text-emerald-400">true</span>
                    </div>
                    <div>&#125;);</div>
                    <div className="pt-2 text-neutral-400 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
                      <span className="text-indigo-300 text-[10px]">Real-time synchronized across peers</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </motion.div>
        </div>

        {/* ASYMMETRIC BENTO GRID FOR SECONDARY PROJECTS */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {secondaryProjects.map((project, idx) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className={`rounded-3xl bg-white dark:bg-[#090a12]/80 border border-slate-200/80 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20 p-6 sm:p-8 flex flex-col justify-between group transition-all duration-300 shadow-[0_12px_32px_rgba(15,23,42,0.05)] dark:shadow-[0_15px_40px_rgba(0,0,0,0.5)] ${
                idx === 0 ? "md:col-span-7" : "md:col-span-5"
              }`}
            >
              <div className="space-y-4 text-left">
                {/* Header Row */}
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 font-mono text-[11px] text-slate-700 dark:text-neutral-300">
                    {project.category}
                  </span>
                  <div className="flex items-center gap-2">
                    <a
                      href={project.codeLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.04] dark:hover:bg-white/[0.1] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-neutral-300 hover:text-slate-950 dark:hover:text-white transition-colors"
                      aria-label="GitHub Repository"
                    >
                      <Github size={14} />
                    </a>
                    <a
                      href={project.demoLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.04] dark:hover:bg-white/[0.1] border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-neutral-300 hover:text-slate-950 dark:hover:text-white transition-colors"
                      aria-label="Live Demo"
                    >
                      <ArrowUpRight size={14} />
                    </a>
                  </div>
                </div>

                <h4 className="text-2xl font-display font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                  {project.title}
                </h4>

                <p className="text-sm font-sans font-light text-slate-600 dark:text-neutral-300 leading-relaxed">
                  {project.description}
                </p>

                {/* Optional Mobile Image Asset Preview for Game On */}
                {project.image && (
                  <div className="pt-2 rounded-2xl overflow-hidden max-h-[160px] border border-slate-200 dark:border-white/[0.06] bg-slate-100 dark:bg-black/40 flex items-center justify-center">
                    <img
                      src={project.image}
                      alt={project.title}
                      className="h-full object-contain group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                )}
              </div>

              {/* Tags & Action Footer */}
              <div className="pt-6 mt-6 border-t border-slate-200/80 dark:border-white/[0.06] flex flex-wrap gap-1.5 text-left">
                {project.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] font-mono px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.06] text-slate-600 dark:text-neutral-400"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
