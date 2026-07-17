"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Plant3D } from "@/components/Plant3D";

/**
 * Asymmetric split hero: copy on the left, a real interactive 3D plant on
 * the right. No fake screenshots, no gradient blob standing in for content -
 * the hero asset is the same procedural plant renderer used across the app.
 */
export function LandingHero() {
  const reduce = useReducedMotion();

  return (
    <section className="relative overflow-hidden px-6 pt-14 pb-16 sm:px-10 sm:pt-20 sm:pb-24">
      <div
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-blush/40 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-16 top-40 h-80 w-80 rounded-full bg-lavender/50 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="text-4xl font-bold leading-none tracking-tight text-foreground sm:text-6xl">
            Water the right plant, at the right time.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-foreground/70 sm:text-lg">
            Sprout learns each plant&apos;s own rhythm from its species, pot,
            light, and the season, so every reminder actually fits.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/signup"
              className="rounded-full bg-mint-dark px-6 py-3 font-semibold text-foreground shadow-sm transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 active:scale-[0.98]"
            >
              Get started
            </Link>
            <Link
              href="/login"
              className="rounded-full border-2 border-lavender-dark px-6 py-3 font-semibold text-foreground transition hover:bg-lavender/40 active:scale-[0.98]"
            >
              Log in
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="relative"
        >
          <div className={reduce ? "" : "animate-float-slow"}>
            <Plant3D emotion="joyful" shape="trailing" height={380} />
          </div>
          <p className="mt-3 text-center text-sm text-foreground/50">
            Tap the plant to see its mood
          </p>
        </motion.div>
      </div>
    </section>
  );
}
