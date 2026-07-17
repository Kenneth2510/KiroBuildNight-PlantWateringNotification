"use client";

import Link from "next/link";
import { useActionState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { signUp } from "../actions";

export default function SignupPage() {
  const [state, formAction, pending] = useActionState(signUp, undefined);
  const reduce = useReducedMotion();

  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-cream px-6 py-16">
      <div
        className="pointer-events-none absolute -left-16 bottom-1/4 h-72 w-72 rounded-full bg-lavender/40 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-20 top-1/4 h-64 w-64 rounded-full bg-mint/40 blur-3xl"
        aria-hidden="true"
      />
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-sm rounded-3xl bg-white p-8 shadow-md"
      >
        <div className="text-center text-4xl">🌱</div>
        <h1 className="mt-2 text-center text-2xl font-bold text-foreground">
          Grow something new
        </h1>
        <p className="mt-1 text-center text-sm text-foreground/60">
          Create your Sprout account.
        </p>

        <form action={formAction} className="mt-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm font-medium text-foreground/80">
            Email
            <input
              type="email"
              name="email"
              required
              className="rounded-xl border border-lavender-dark/40 bg-cream px-4 py-2 outline-none focus:border-mint-deep"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-foreground/80">
            Password
            <input
              type="password"
              name="password"
              required
              minLength={6}
              className="rounded-xl border border-lavender-dark/40 bg-cream px-4 py-2 outline-none focus:border-mint-deep"
            />
          </label>

          {state?.error && (
            <p className="text-sm text-rose-text">{state.error}</p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="mt-2 rounded-full bg-mint-dark px-6 py-3 font-semibold text-foreground shadow-sm transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
          >
            {pending ? "Creating account..." : "Sign up"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-foreground/60">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-mint-deep">
            Log in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
