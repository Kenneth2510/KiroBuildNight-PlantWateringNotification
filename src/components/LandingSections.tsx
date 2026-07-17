"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  Drop,
  Sun,
  Flower,
  ThermometerSimple,
  ChatCircleText,
  Plant as PlantIcon,
} from "@phosphor-icons/react";
import { Plant3D } from "@/components/Plant3D";
import type { PlantEmotion } from "@/lib/types";

function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

const SIGNALS = [
  {
    icon: Flower,
    label: "Pot size",
    body: "Smaller pots dry faster, so the schedule tightens automatically.",
    tone: "bg-mint/50",
  },
  {
    icon: Sun,
    label: "Light exposure",
    body: "Direct sun shortens the interval. Low light stretches it out.",
    tone: "bg-sun/50",
  },
  {
    icon: ThermometerSimple,
    label: "Season",
    body: "Growing season speeds things up, dormant months slow them down.",
    tone: "bg-blush/50",
  },
  {
    icon: ChatCircleText,
    label: "Your feedback",
    body: "Tell us the soil was still wet and we quietly nudge the timing.",
    tone: "bg-lavender/50",
  },
];

const MOODS: { emotion: PlantEmotion; label: string }[] = [
  { emotion: "joyful", label: "Happy & hydrated" },
  { emotion: "content", label: "Feeling good" },
  { emotion: "thirsty", label: "Getting thirsty" },
  { emotion: "distressed", label: "Really struggling" },
];

export function LandingSections() {
  return (
    <>
      {/* Bento: how the schedule engine reads a plant */}
      <section className="px-6 py-16 sm:px-10 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <h2 className="max-w-lg text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
              Every plant gets its own math, not a generic countdown.
            </h2>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SIGNALS.map((signal, i) => {
              const Icon = signal.icon;
              return (
                <Reveal key={signal.label} delay={i * 0.08}>
                  <div
                    className={`flex h-full flex-col gap-3 rounded-3xl p-6 ${signal.tone}`}
                  >
                    <Icon size={28} weight="duotone" className="text-foreground/70" />
                    <h3 className="text-base font-bold text-foreground">
                      {signal.label}
                    </h3>
                    <p className="text-sm leading-relaxed text-foreground/70">
                      {signal.body}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Full-width mood gallery, breaks the bento rhythm */}
      <section className="bg-white px-6 py-16 sm:px-10 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal className="max-w-lg">
            <h2 className="text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
              Plants that show you how they feel.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-foreground/60">
              Each plant renders in 3D with its own mood, so you can tell
              who needs you at a glance.
            </p>
          </Reveal>

          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {MOODS.map((mood, i) => (
              <Reveal key={mood.emotion} delay={i * 0.08}>
                <div className="flex flex-col items-center gap-3 rounded-3xl bg-cream p-4">
                  <Plant3D emotion={mood.emotion} height={160} interactive={false} />
                  <p className="text-center text-sm font-semibold text-foreground/80">
                    {mood.label}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Split-screen: watering ritual */}
      <section className="px-6 py-16 sm:px-10 sm:py-24">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <div className="flex flex-col gap-6">
              <h2 className="text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
                One tap, and the schedule resets itself.
              </h2>
              <p className="max-w-md text-base leading-relaxed text-foreground/60">
                Log a watering from the dashboard or straight from a
                notification. Tell us if the soil felt wet or dry, and the
                next reminder quietly adjusts.
              </p>
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-dark/90">
                  <Drop size={22} weight="fill" className="text-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground/70">
                  No guilt-tripping copy, even when a plant is overdue.
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <Plant3D emotion="wilting" shape="tall" height={280} />
              <button
                type="button"
                disabled
                className="mt-4 w-full rounded-full bg-mint-dark px-4 py-2 font-semibold text-foreground shadow-sm"
              >
                💧 Watered!
              </button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="px-6 py-16 sm:px-10 sm:py-20">
        <Reveal className="mx-auto max-w-4xl">
          <div className="flex flex-col items-center gap-5 rounded-3xl bg-gradient-to-br from-mint via-lavender to-blush p-10 text-center sm:p-14">
            <PlantIcon size={40} weight="duotone" className="text-foreground/70" />
            <h2 className="max-w-xl text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
              Your plants have been waiting for this.
            </h2>
            <a
              href="/signup"
              className="rounded-full bg-white px-8 py-3 font-semibold text-foreground shadow-sm transition hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
            >
              Get started
            </a>
          </div>
        </Reveal>
      </section>
    </>
  );
}
