"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Plant3D } from "@/components/Plant3D";
import { hueShiftForPlant, scaleForPlant, shapeForSpecies } from "@/lib/plant-visuals";
import {
  EMOTION_LABEL,
  emotionFromWaterLevel,
  waterLevelFromSchedule,
  type Plant,
  type SoilFeedback,
} from "@/lib/types";
import { waterPlant } from "@/app/dashboard/actions";

function formatCountdown(nextWateringDate: string | null): string {
  if (!nextWateringDate) return "Schedule pending";

  const now = Date.now();
  const due = new Date(nextWateringDate).getTime();
  const diffHours = Math.round((due - now) / (1000 * 60 * 60));

  if (diffHours > 47) return `Water in ${Math.round(diffHours / 24)} days`;
  if (diffHours > 24) return "Water tomorrow";
  if (diffHours > 0) return `Water in ${diffHours}h`;
  if (diffHours > -48) return "Overdue, water today";
  return "Really overdue 💧";
}

function waterBarColor(level: number): string {
  if (level >= 60) return "bg-mint-dark";
  if (level >= 30) return "bg-sun";
  return "bg-blush-dark";
}

export function PlantCard({ plant }: { plant: Plant }) {
  const waterLevel = waterLevelFromSchedule(
    plant.last_watered_at,
    plant.next_watering_date,
    plant.current_interval_days
  );
  const emotion = emotionFromWaterLevel(waterLevel, plant.next_watering_date);
  const shape = shapeForSpecies(plant.species?.common_name, plant.species_id ?? plant.id);
  const hueShift = hueShiftForPlant(plant.id);
  const plantScale = scaleForPlant(plant.id);

  const [showFace, setShowFace] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [justWatered, setJustWatered] = useState(false);

  function handleWater(feedback?: SoilFeedback) {
    startTransition(async () => {
      await waterPlant(plant.id, feedback);
      setShowFeedback(false);
      setJustWatered(true);
      setTimeout(() => setJustWatered(false), 600);
    });
  }

  return (
    <div className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5 transition hover:shadow-lg hover:-translate-y-0.5">
      <div className={justWatered ? "animate-pop" : ""}>
        <Plant3D
          emotion={emotion}
          shape={shape}
          hueShift={hueShift}
          plantScale={plantScale}
          showFace={showFace}
          onToggleFace={() => setShowFace((s) => !s)}
        />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-foreground">{plant.nickname}</h3>
            <p className="text-sm text-foreground/60">
              {plant.species?.common_name ?? "Custom plant"}
            </p>
          </div>
          <span className="whitespace-nowrap rounded-full bg-lavender/40 px-3 py-1 text-xs font-semibold text-foreground/70">
            {formatCountdown(plant.next_watering_date)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowFace((s) => !s)}
          className="flex items-center justify-between rounded-xl bg-cream px-3 py-2 text-left transition hover:bg-lavender/30"
        >
          <span className="text-sm font-medium text-mint-deep">
            {EMOTION_LABEL[emotion]}
          </span>
          <span className="text-xs text-foreground/40">
            {showFace ? "Hide mood" : "Tap plant for mood"}
          </span>
        </button>

        <Link
          href={`/plants/${plant.id}`}
          className="text-center text-xs font-semibold text-lavender-deep underline"
        >
          View plant details
        </Link>

        <div>
          <div className="flex items-center justify-between text-xs font-medium text-foreground/50">
            <span>Soil moisture</span>
            <span>{waterLevel}%</span>
          </div>
          <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-lavender/40">
            <div
              className={`h-full rounded-full transition-all duration-500 ${waterBarColor(waterLevel)}`}
              style={{ width: `${waterLevel}%` }}
            />
          </div>
        </div>

        {!showFeedback ? (
          <button
            onClick={() => handleWater()}
            disabled={isPending}
            className="mt-1 w-full rounded-full bg-mint-dark px-4 py-2 font-semibold text-foreground shadow-sm transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
          >
            💧 Watered!
          </button>
        ) : null}

        <button
          onClick={() => setShowFeedback((s) => !s)}
          className="text-xs text-foreground/50 underline"
        >
          {showFeedback ? "Cancel" : "How did the soil feel?"}
        </button>

        {showFeedback && (
          <div className="flex w-full gap-2">
            <button
              onClick={() => handleWater("wet")}
              disabled={isPending}
              className="flex-1 rounded-full bg-lavender px-2 py-2 text-xs font-semibold text-foreground transition hover:bg-lavender-dark disabled:opacity-60"
            >
              Still wet
            </button>
            <button
              onClick={() => handleWater("ok")}
              disabled={isPending}
              className="flex-1 rounded-full bg-sun px-2 py-2 text-xs font-semibold text-foreground transition hover:brightness-95 disabled:opacity-60"
            >
              Just right
            </button>
            <button
              onClick={() => handleWater("dry")}
              disabled={isPending}
              className="flex-1 rounded-full bg-blush px-2 py-2 text-xs font-semibold text-foreground transition hover:bg-blush-dark disabled:opacity-60"
            >
              Bone dry
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
