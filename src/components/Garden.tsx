"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Plant3D } from "@/components/Plant3D";
import { hashString, hueShiftForPlant, scaleForPlant, shapeForSpecies } from "@/lib/plant-visuals";
import {
  EMOTION_LABEL,
  emotionFromWaterLevel,
  waterLevelFromSchedule,
  type Plant,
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

/** Deterministic "random" position within the garden bed for a given plant. */
function plotForPlant(plantId: string, index: number, total: number) {
  const cols = Math.max(3, Math.ceil(Math.sqrt(total * 1.6)));
  const row = Math.floor(index / cols);
  const col = index % cols;

  const jitterX = ((hashString(`x-${plantId}`) % 21) - 10) / 10; // -1..1
  const jitterY = ((hashString(`y-${plantId}`) % 21) - 10) / 10;

  const cellW = 100 / cols;
  const left = cellW * col + cellW / 2 + jitterX * (cellW * 0.28);
  const top = row * 34 + 12 + jitterY * 6;

  return { left: `${Math.min(96, Math.max(4, left))}%`, top: `${top}px` };
}

function GardenPlot({ plant, style }: { plant: Plant; style: { left: string; top: string } }) {
  const waterLevel = waterLevelFromSchedule(
    plant.last_watered_at,
    plant.next_watering_date,
    plant.current_interval_days
  );
  const emotion = emotionFromWaterLevel(waterLevel, plant.next_watering_date);
  const shape = shapeForSpecies(plant.species?.common_name, plant.species_id ?? plant.id);
  const hueShift = hueShiftForPlant(plant.id);
  const plantScale = scaleForPlant(plant.id);
  const isThirsty = emotion === "thirsty" || emotion === "wilting" || emotion === "distressed";

  const [hovered, setHovered] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [justWatered, setJustWatered] = useState(false);

  function handleWater() {
    startTransition(async () => {
      await waterPlant(plant.id);
      setJustWatered(true);
      setTimeout(() => setJustWatered(false), 600);
    });
  }

  return (
    <div
      className="absolute -translate-x-1/2 flex flex-col items-center"
      style={{ left: style.left, top: style.top, width: 140, zIndex: hovered ? 20 : 1 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className={`transition-transform duration-200 ${hovered ? "scale-110" : ""} ${
          justWatered ? "animate-pop" : ""
        }`}
      >
        <Plant3D
          emotion={emotion}
          shape={shape}
          hueShift={hueShift}
          plantScale={plantScale}
          interactive={false}
          height={140}
        />
      </div>
      <p className="mt-1 max-w-[110px] truncate text-center text-xs font-semibold text-foreground/80">
        {plant.nickname}
      </p>

      {hovered && (
        <div className="absolute bottom-full mb-2 w-56 rounded-2xl bg-white p-4 text-left shadow-xl ring-1 ring-black/5">
          <p className="text-sm font-bold text-foreground">{plant.nickname}</p>
          <p className="text-xs text-foreground/50">
            {plant.species?.common_name ?? "Custom plant"}
          </p>

          <p className="mt-2 text-xs font-medium text-mint-deep">
            {EMOTION_LABEL[emotion]}
          </p>
          <p className="text-xs text-foreground/60">{formatCountdown(plant.next_watering_date)}</p>

          <div className="mt-2">
            <div className="flex items-center justify-between text-[11px] font-medium text-foreground/50">
              <span>Soil moisture</span>
              <span>{waterLevel}%</span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-lavender/40">
              <div
                className={`h-full rounded-full transition-all duration-500 ${waterBarColor(waterLevel)}`}
                style={{ width: `${waterLevel}%` }}
              />
            </div>
          </div>

          <div className="mt-3 flex gap-2">
            <Link
              href={`/plants/${plant.id}`}
              className="flex-1 rounded-full bg-lavender/50 px-3 py-1.5 text-center text-xs font-semibold text-foreground transition hover:bg-lavender"
            >
              View plant
            </Link>
            {isThirsty && (
              <button
                onClick={handleWater}
                disabled={isPending}
                className="flex-1 rounded-full bg-mint-dark px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
              >
                💧 Water
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * A little 3D garden bed: every plant is placed on a scattered plot within a
 * shared "ground" area. Hovering a plant surfaces its status card with a
 * "View plant" link and a quick "Water" action when it's thirsty.
 */
export function Garden({ plants }: { plants: Plant[] }) {
  const plots = useMemo(
    () => plants.map((plant, i) => ({ plant, style: plotForPlant(plant.id, i, plants.length) })),
    [plants]
  );

  const rows = Math.ceil(plots.length / Math.max(3, Math.ceil(Math.sqrt(plants.length * 1.6))));
  const minHeight = Math.max(320, rows * 34 + 200);

  return (
    <div
      className="relative w-full overflow-visible rounded-3xl border border-mint-dark/20 bg-gradient-to-b from-mint/25 via-mint/10 to-[#8bbf7a]/30 p-4"
      style={{ minHeight }}
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 rounded-b-3xl bg-[#8bbf7a]/40" />
      {plots.map(({ plant, style }) => (
        <GardenPlot key={plant.id} plant={plant} style={style} />
      ))}
    </div>
  );
}
