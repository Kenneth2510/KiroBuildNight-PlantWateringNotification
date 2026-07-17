"use client";

import { useState, useTransition } from "react";
import { Plant3D } from "@/components/Plant3D";
import { hueShiftForPlant, scaleForPlant, shapeForSpecies } from "@/lib/plant-visuals";
import {
  EMOTION_LABEL,
  emotionFromWaterLevel,
  waterLevelFromSchedule,
  type Plant,
  type SoilFeedback,
  type WateringLog,
} from "@/lib/types";
import { waterPlant } from "@/app/dashboard/actions";

function formatDate(iso: string | null): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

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

const SOIL_FEEDBACK_LABEL: Record<SoilFeedback, string> = {
  wet: "Still wet",
  ok: "Just right",
  dry: "Bone dry",
};

export function PlantDetail({ plant, logs }: { plant: Plant; logs: WateringLog[] }) {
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
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1fr]">
        {/* 3D showcase */}
        <div className="rounded-3xl bg-white p-4 shadow-sm">
          <div className={justWatered ? "animate-pop" : ""}>
            <Plant3D
              emotion={emotion}
              shape={shape}
              hueShift={hueShift}
              plantScale={plantScale}
              showFace={showFace}
              onToggleFace={() => setShowFace((s) => !s)}
              height={340}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFace((s) => !s)}
            className="mt-3 w-full rounded-xl bg-cream px-3 py-2 text-sm font-medium text-mint-deep transition hover:bg-lavender/30"
          >
            {EMOTION_LABEL[emotion]} · {showFace ? "Hide mood" : "Tap plant for mood"}
          </button>
        </div>

        {/* Details */}
        <div className="flex flex-col gap-4">
          <div className="rounded-3xl bg-white p-6 shadow-sm">
            <h1 className="text-2xl font-bold text-foreground">{plant.nickname}</h1>
            <p className="text-sm text-foreground/60">
              {plant.species?.common_name ?? "Custom plant"}
              {plant.species?.scientific_name ? ` · ${plant.species.scientific_name}` : ""}
            </p>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-medium text-foreground/50">
                <span>Soil moisture</span>
                <span>{waterLevel}%</span>
              </div>
              <div className="mt-1 h-3 w-full overflow-hidden rounded-full bg-lavender/40">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${waterBarColor(waterLevel)}`}
                  style={{ width: `${waterLevel}%` }}
                />
              </div>
              <p className="mt-2 text-sm font-medium text-foreground/70">
                {formatCountdown(plant.next_watering_date)}
              </p>
            </div>

            {!showFeedback ? (
              <button
                onClick={() => handleWater()}
                disabled={isPending}
                className="mt-4 w-full rounded-full bg-mint-dark px-4 py-2 font-semibold text-foreground shadow-sm transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
              >
                💧 Watered!
              </button>
            ) : null}

            <button
              onClick={() => setShowFeedback((s) => !s)}
              className="mt-2 text-xs text-foreground/50 underline"
            >
              {showFeedback ? "Cancel" : "How did the soil feel?"}
            </button>

            {showFeedback && (
              <div className="mt-2 flex w-full gap-2">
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

          <div className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wide text-foreground/50">
              Plant details
            </h2>
            <dl className="mt-3 grid grid-cols-2 gap-y-3 text-sm">
              <dt className="text-foreground/50">Pot size</dt>
              <dd className="font-medium text-foreground">
                {plant.pot_size_cm ? `${plant.pot_size_cm} cm` : "-"}
              </dd>
              <dt className="text-foreground/50">Light exposure</dt>
              <dd className="font-medium capitalize text-foreground">{plant.light_exposure}</dd>
              <dt className="text-foreground/50">Location</dt>
              <dd className="font-medium capitalize text-foreground">{plant.indoor_outdoor}</dd>
              <dt className="text-foreground/50">Acquired</dt>
              <dd className="font-medium text-foreground">{formatDate(plant.acquired_date)}</dd>
              <dt className="text-foreground/50">Watering interval</dt>
              <dd className="font-medium text-foreground">
                {Math.round(plant.current_interval_days)} days
              </dd>
              <dt className="text-foreground/50">Last watered</dt>
              <dd className="font-medium text-foreground">{formatDate(plant.last_watered_at)}</dd>
              <dt className="text-foreground/50">Next watering</dt>
              <dd className="font-medium text-foreground">{formatDate(plant.next_watering_date)}</dd>
            </dl>
          </div>
        </div>
      </div>

      {/* Watering history */}
      <div className="rounded-3xl bg-white p-6 shadow-sm">
        <h2 className="text-sm font-bold uppercase tracking-wide text-foreground/50">
          Watering history
        </h2>
        {logs.length === 0 ? (
          <p className="mt-3 text-sm text-foreground/50">
            No waterings logged yet. Tap &quot;Watered!&quot; to start the timeline.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col divide-y divide-lavender/30">
            {logs.map((log) => (
              <li key={log.id} className="flex items-center justify-between py-2 text-sm">
                <span className="text-foreground/70">{formatDateTime(log.watered_at)}</span>
                {log.soil_feedback && (
                  <span className="rounded-full bg-lavender/30 px-2 py-0.5 text-xs font-medium text-foreground/60">
                    {SOIL_FEEDBACK_LABEL[log.soil_feedback]}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
