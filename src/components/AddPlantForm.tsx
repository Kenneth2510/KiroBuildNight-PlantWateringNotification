"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { addPlant } from "@/app/dashboard/actions";
import { Plant3D } from "@/components/Plant3D";
import type { LightExposure, Species } from "@/lib/types";

const STEPS = ["Identity", "Habitat", "Review"] as const;

export function AddPlantForm({ species }: { species: Species[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);

  const [nickname, setNickname] = useState("");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCustom, setIsCustom] = useState(false);
  const [customInterval, setCustomInterval] = useState(7);

  const [potSize, setPotSize] = useState<number | "">(15);
  const [lightExposure, setLightExposure] = useState<LightExposure>("medium");
  const [indoorOutdoor, setIndoorOutdoor] = useState<"indoor" | "outdoor">("indoor");
  const [acquiredDate, setAcquiredDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!query.trim()) return species.slice(0, 8);
    const q = query.toLowerCase();
    return species
      .filter(
        (s) =>
          s.common_name.toLowerCase().includes(q) ||
          s.scientific_name?.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [query, species]);

  const selectedSpecies = species.find((s) => s.id === selectedId);

  // Light exposure gives the live preview a "happier" or "thirstier" look,
  // just for fun during setup. The real schedule is computed server-side.
  const previewEmotion =
    lightExposure === "low"
      ? "content"
      : lightExposure === "direct"
      ? "thirsty"
      : "joyful";

  const canAdvanceFromStep0 = nickname.trim().length > 0 && (isCustom || !!selectedId || query.trim().length === 0);

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.set("nickname", nickname.trim());
      formData.set("species_id", !isCustom && selectedId ? selectedId : "");
      formData.set(
        "custom_base_interval_days",
        isCustom ? String(customInterval) : ""
      );
      formData.set("pot_size_cm", potSize === "" ? "" : String(potSize));
      formData.set("light_exposure", lightExposure);
      formData.set("indoor_outdoor", indoorOutdoor);
      formData.set("acquired_date", acquiredDate);

      await addPlant(formData);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      {/* Step content */}
      <div className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        {/* Step indicator */}
        <div className="mb-6 flex items-center gap-2">
          {STEPS.map((label, i) => (
            <div key={label} className="flex flex-1 items-center gap-2">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${
                  i === step
                    ? "bg-mint-dark text-foreground"
                    : i < step
                    ? "bg-mint text-mint-deep"
                    : "bg-lavender/40 text-foreground/40"
                }`}
              >
                {i < step ? "✓" : i + 1}
              </div>
              <span
                className={`hidden text-sm font-medium sm:block ${
                  i === step ? "text-foreground" : "text-foreground/40"
                }`}
              >
                {label}
              </span>
              {i < STEPS.length - 1 && (
                <div className="h-0.5 flex-1 rounded bg-lavender/40" />
              )}
            </div>
          ))}
        </div>

        {step === 0 && (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1 text-sm font-medium text-foreground/80">
              What&apos;s its name?
              <input
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                required
                placeholder="Momo"
                className="rounded-xl border border-lavender-dark/40 bg-cream px-4 py-2 outline-none focus:border-mint-dark"
              />
            </label>

            <div className="flex flex-col gap-1 text-sm font-medium text-foreground/80">
              Species
              {!isCustom ? (
                <>
                  <input
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setSelectedId(null);
                    }}
                    placeholder="Search species (e.g. Pothos)"
                    className="rounded-xl border border-lavender-dark/40 bg-cream px-4 py-2 outline-none focus:border-mint-dark"
                  />
                  <div className="max-h-40 overflow-y-auto rounded-xl border border-lavender/40">
                    {filtered.map((s) => (
                      <button
                        type="button"
                        key={s.id}
                        onClick={() => {
                          setSelectedId(s.id);
                          setQuery(s.common_name);
                        }}
                        className={`block w-full px-4 py-2 text-left text-sm hover:bg-lavender/30 ${
                          selectedId === s.id ? "bg-lavender/50" : ""
                        }`}
                      >
                        {s.common_name}{" "}
                        <span className="text-foreground/50">
                          ({s.base_interval_days}d base)
                        </span>
                      </button>
                    ))}
                    {filtered.length === 0 && (
                      <p className="px-4 py-2 text-sm text-foreground/50">
                        No matches.
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCustom(true)}
                    className="mt-1 self-start text-xs font-semibold text-mint-deep underline"
                  >
                    Can&apos;t find it? Add a custom plant
                  </button>
                </>
              ) : (
                <>
                  <p className="rounded-xl bg-lavender/30 px-4 py-2 text-sm text-foreground/70">
                    Custom plant. Set a base watering interval yourself.
                  </p>
                  <label className="mt-1 flex flex-col gap-1 text-sm font-medium text-foreground/80">
                    Base interval (days)
                    <input
                      type="number"
                      min={1}
                      value={customInterval}
                      onChange={(e) => setCustomInterval(Number(e.target.value))}
                      required
                      className="rounded-xl border border-lavender-dark/40 bg-cream px-4 py-2 outline-none focus:border-mint-dark"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsCustom(false)}
                    className="mt-1 self-start text-xs font-semibold text-mint-deep underline"
                  >
                    Search species instead
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1 text-sm font-medium text-foreground/80">
              Pot size (cm)
              <input
                type="number"
                min={1}
                value={potSize}
                onChange={(e) =>
                  setPotSize(e.target.value === "" ? "" : Number(e.target.value))
                }
                placeholder="15"
                className="rounded-xl border border-lavender-dark/40 bg-cream px-4 py-2 outline-none focus:border-mint-dark"
              />
            </label>

            <div className="flex flex-col gap-2 text-sm font-medium text-foreground/80">
              Light exposure
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["low", "🌥️ Low light"],
                    ["medium", "⛅ Medium light"],
                    ["bright", "🌤️ Bright, indirect"],
                    ["direct", "☀️ Direct sun"],
                  ] as [LightExposure, string][]
                ).map(([value, label]) => (
                  <button
                    type="button"
                    key={value}
                    onClick={() => setLightExposure(value)}
                    className={`rounded-xl border px-3 py-2 text-left text-sm font-medium transition ${
                      lightExposure === value
                        ? "border-mint-dark bg-mint/40 text-foreground"
                        : "border-lavender-dark/30 bg-cream text-foreground/70 hover:bg-lavender/20"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 text-sm font-medium text-foreground/80">
              Location
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["indoor", "🏠 Indoor"],
                    ["outdoor", "🌳 Outdoor"],
                  ] as [typeof indoorOutdoor, string][]
                ).map(([value, label]) => (
                  <button
                    type="button"
                    key={value}
                    onClick={() => setIndoorOutdoor(value)}
                    className={`rounded-xl border px-3 py-2 text-left text-sm font-medium transition ${
                      indoorOutdoor === value
                        ? "border-mint-dark bg-mint/40 text-foreground"
                        : "border-lavender-dark/30 bg-cream text-foreground/70 hover:bg-lavender/20"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-1 text-sm font-medium text-foreground/80">
              Date acquired
              <input
                type="date"
                value={acquiredDate}
                onChange={(e) => setAcquiredDate(e.target.value)}
                className="rounded-xl border border-lavender-dark/40 bg-cream px-4 py-2 outline-none focus:border-mint-dark"
              />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-foreground/60">
              Here&apos;s {nickname || "your plant"}, ready to move in.
            </p>
            <dl className="grid grid-cols-2 gap-3 rounded-xl bg-cream p-4 text-sm">
              <dt className="text-foreground/50">Species</dt>
              <dd className="font-medium text-foreground">
                {isCustom ? "Custom" : selectedSpecies?.common_name ?? "-"}
              </dd>
              <dt className="text-foreground/50">Pot size</dt>
              <dd className="font-medium text-foreground">
                {potSize ? `${potSize} cm` : "-"}
              </dd>
              <dt className="text-foreground/50">Light</dt>
              <dd className="font-medium capitalize text-foreground">
                {lightExposure}
              </dd>
              <dt className="text-foreground/50">Location</dt>
              <dd className="font-medium capitalize text-foreground">
                {indoorOutdoor}
              </dd>
            </dl>
          </div>
        )}

        {error && <p className="mt-3 text-sm text-rose-text">{error}</p>}

        <div className="mt-6 flex justify-between">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="rounded-full px-5 py-2 font-semibold text-foreground/60 transition hover:bg-lavender/20 disabled:opacity-0"
          >
            Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              disabled={step === 0 && !canAdvanceFromStep0}
              className="rounded-full bg-mint-dark px-6 py-2 font-semibold text-foreground shadow-sm transition hover:brightness-105 active:scale-[0.98] disabled:opacity-50"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="rounded-full bg-mint-dark px-6 py-2 font-semibold text-foreground shadow-sm transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
            >
              {submitting ? "Planting..." : "🌱 Add plant"}
            </button>
          )}
        </div>
      </div>

      {/* Live 3D preview */}
      <div className="flex flex-col gap-3">
        <div className="rounded-3xl bg-white p-4 shadow-sm">
          <Plant3D emotion={previewEmotion} interactive={false} height={260} />
          <p className="mt-3 text-center text-sm text-foreground/60">
            {nickname ? `${nickname} is settling in` : "Your new plant preview"}
          </p>
          <p className="text-center text-xs text-foreground/40">
            Its real mood will react to actual watering data once added.
          </p>
        </div>
      </div>
    </div>
  );
}
