export type LightExposure = "low" | "medium" | "bright" | "direct";
export type IndoorOutdoor = "indoor" | "outdoor";
export type SoilFeedback = "wet" | "ok" | "dry";
export type NotificationStatus =
  | "pending"
  | "sent"
  | "snoozed"
  | "dismissed"
  | "done";

export interface Species {
  id: string;
  common_name: string;
  scientific_name: string | null;
  base_interval_days: number;
  light_preference: LightExposure;
  drought_tolerance: number;
  preferred_humidity: number | null;
  mascot_asset_id: string | null;
  created_at: string;
}

export interface Plant {
  id: string;
  user_id: string;
  species_id: string | null;
  nickname: string;
  photo_url: string | null;
  pot_size_cm: number | null;
  light_exposure: LightExposure;
  indoor_outdoor: IndoorOutdoor;
  acquired_date: string;
  custom_base_interval_days: number | null;
  current_interval_days: number;
  last_watered_at: string | null;
  next_watering_date: string | null;
  created_at: string;
  updated_at: string;
  species?: Species | null;
}

export interface WateringLog {
  id: string;
  plant_id: string;
  user_id: string;
  watered_at: string;
  note: string | null;
  soil_feedback: SoilFeedback | null;
  created_at: string;
}

/** Mascot "mood" derived from how close/overdue a plant's next watering is. */
export type MascotMood = "happy" | "neutral" | "thirsty" | "wilted";

export function moodFromSchedule(nextWateringDate: string | null): MascotMood {
  if (!nextWateringDate) return "neutral";
  const now = Date.now();
  const due = new Date(nextWateringDate).getTime();
  const hoursUntilDue = (due - now) / (1000 * 60 * 60);

  if (hoursUntilDue > 24) return "happy";
  if (hoursUntilDue > 0) return "neutral";
  if (hoursUntilDue > -48) return "thirsty";
  return "wilted";
}

/**
 * Estimated soil moisture as a 0-100 percentage, derived from where "now"
 * sits within the plant's current watering cycle (last watered -> next due).
 * 100 = just watered, 0 = due, negative overdue time clamps at 0.
 */
export function waterLevelFromSchedule(
  lastWateredAt: string | null,
  nextWateringDate: string | null,
  currentIntervalDays: number
): number {
  if (!nextWateringDate) return 60;

  const now = Date.now();
  const due = new Date(nextWateringDate).getTime();
  const cycleMs = Math.max(currentIntervalDays, 1) * 24 * 60 * 60 * 1000;
  const start = lastWateredAt ? new Date(lastWateredAt).getTime() : due - cycleMs;

  const elapsed = now - start;
  const total = Math.max(due - start, 1);
  const fractionRemaining = 1 - elapsed / total;

  return Math.round(Math.min(100, Math.max(0, fractionRemaining * 100)));
}

/** Richer emotional state for the 3D mascot, driven by water level + overdue-ness. */
export type PlantEmotion =
  | "joyful"
  | "content"
  | "thirsty"
  | "wilting"
  | "distressed";

export function emotionFromWaterLevel(
  waterLevel: number,
  nextWateringDate: string | null
): PlantEmotion {
  const overdueHours = nextWateringDate
    ? (Date.now() - new Date(nextWateringDate).getTime()) / (1000 * 60 * 60)
    : 0;

  if (overdueHours > 48) return "distressed";
  if (overdueHours > 0) return "wilting";
  if (waterLevel >= 70) return "joyful";
  if (waterLevel >= 35) return "content";
  return "thirsty";
}

export const EMOTION_LABEL: Record<PlantEmotion, string> = {
  joyful: "Happy & hydrated",
  content: "Feeling good",
  thirsty: "Getting thirsty",
  wilting: "Overdue — needs water",
  distressed: "Really struggling 💧",
};

export const EMOTION_FACE: Record<PlantEmotion, string> = {
  joyful: "^‿^",
  content: "•‿•",
  thirsty: "•ᴖ•",
  wilting: "╥﹏╥",
  distressed: "×﹏×",
};
