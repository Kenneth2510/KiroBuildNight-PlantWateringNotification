import type { MascotMood } from "@/lib/types";

const MOOD_EMOJI: Record<MascotMood, string> = {
  happy: "🌿",
  neutral: "🙂",
  thirsty: "🥺",
  wilted: "🥀",
};

const MOOD_RING: Record<MascotMood, string> = {
  happy: "bg-mint",
  neutral: "bg-lavender",
  thirsty: "bg-sun",
  wilted: "bg-blush",
};

/**
 * Simple emoji-based mascot placeholder. Swap the emoji map for illustrated
 * character art per species (see species.mascot_asset_id) in a future pass.
 */
export function Mascot({
  mood,
  size = "md",
}: {
  mood: MascotMood;
  size?: "sm" | "md" | "lg";
}) {
  const dims = size === "lg" ? "h-24 w-24 text-5xl" : size === "sm" ? "h-10 w-10 text-xl" : "h-16 w-16 text-3xl";

  return (
    <div
      className={`flex items-center justify-center rounded-full ${MOOD_RING[mood]} ${dims} shadow-sm`}
      role="img"
      aria-label={`Plant mood: ${mood}`}
    >
      <span>{MOOD_EMOJI[mood]}</span>
    </div>
  );
}

export const MOOD_LABEL: Record<MascotMood, string> = {
  happy: "Happy & hydrated",
  neutral: "Doing just fine",
  thirsty: "Getting thirsty",
  wilted: "Really needs you",
};
