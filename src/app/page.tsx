import Link from "next/link";
import { LandingHero } from "@/components/LandingHero";
import { LandingSections } from "@/components/LandingSections";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-cream">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-lavender/40 bg-cream/80 px-6 backdrop-blur-md sm:px-10">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl">🌱</span>
          <span className="text-lg font-bold text-foreground">Sprout</span>
        </Link>
        <nav className="flex items-center gap-3">
          <Link
            href="/login"
            className="hidden text-sm font-semibold text-foreground/70 transition hover:text-foreground sm:inline"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-full bg-mint-dark px-4 py-2 text-sm font-semibold text-foreground shadow-sm transition hover:brightness-105"
          >
            Get started
          </Link>
        </nav>
      </header>

      <LandingHero />
      <LandingSections />

      <footer className="border-t border-lavender/40 px-6 py-10 sm:px-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-foreground/50 sm:flex-row">
          <div className="flex items-center gap-2">
            <span>🌱</span>
            <span className="font-semibold text-foreground/70">Sprout</span>
          </div>
          <p>Built for people who love plants more than schedules.</p>
        </div>
      </footer>
    </div>
  );
}
