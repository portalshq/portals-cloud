"use client";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { motion } from "motion/react";

const CAPABILITIES = [
  {
    title: "audience polls",
    description: "real-time voting that scales to millions of viewers.",
  },
  {
    title: "live chat",
    description: "direct audience interaction stays close to creators and to the story flow.",
  },
  {
    title: "persistent state",
    description: "creator and audiences choices that carry forward temporarily or permanently.",
  },
  {
    title: "paced content",
    description: "episodic content and sessions that maximize narrative impact.",
  },
  {
    title: "video delivery",
    description: "high-definition video streaming optimized for mobile devices.",
    mobileOnly: true,
  },
  {
    title: "world import",
    description: "bring existing worlds to life with intuitive creator tools.",
    mobileOnly: true,
  },
  {
    title: "acknowledgements",
    description: "grow fanship with audience acknowledgements through sessions and seasons.",
    mobileOnly: true,
  },
  {
    title: "private groups",
    description: "public and private communities for dedicated fans.",
    mobileOnly: true,
  },
];

export function Capabilities({ className }: { className?: string }) {
  const [lastTouched, setLastTouched] = useState<number | null>(null);

  return (
    <section
      id="capabilities"
      data-header-theme="light"
      className={cn("relative z-10 text-white", className)}
    >
      <div className="ui-grid grid-flow-dense grid-rows-[auto_1fr_1fr] gap-10 lg:gap-20 grid-cols-2 md:grid-cols-4">
        <h2 className="t-d2-sans col-span-full mb-10 text-balance">
          core channel capabilities
        </h2>
        {CAPABILITIES.map((item, index) => {
          const isSelected = lastTouched === index;

          return (
            <motion.div
              key={item.title}
              layout
              transition={{ type: "spring", stiffness: 350, damping: 30 }}
              onClick={() => setLastTouched(isSelected ? null : index)}
              className={cn(
                "shadow-lg select-none cursor-default bg-white/10 md:hover:bg-white/20 rounded-2xl md:rounded-sm flex flex-col p-6 lg:p-20 gap-20 max-lg:aspect-[1/1] max-lg:items-center max-lg:justify-center",
                item.mobileOnly && "",
                isSelected && "max-sm:col-span-2 max-sm:aspect-[2/1] max-md:bg-[#3973e3]/90 max-md:p-20 max-md:items-center max-md:justify-center"
              )}
            >
              <motion.h3
                layout="position"
                className="t-p-lg-sans font-medium tracking-normal"
              >
                {item.title}
              </motion.h3>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={cn(
                  "t-p-sm-sans w-3/4",
                  isSelected ? "block" : "hidden lg:block"
                )}
              >
                {item.description}
              </motion.p>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
