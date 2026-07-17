/**
 * Deterministic visual variety for 3D plant rendering.
 *
 * Each plant gets a "shape" derived from its species (so e.g. every Pothos
 * renders as a trailing plant, every succulent species renders as a
 * rosette), plus a per-plant color seed derived from the plant's own id so
 * that two plants of the same species still look like distinct individuals
 * (different leaf/pot hue) rather than identical clones.
 */

export type PlantShape = "leafy" | "succulent" | "tall" | "trailing" | "fern";

const SHAPE_KEYWORDS: [PlantShape, string[]][] = [
  ["succulent", ["succulent", "cactus", "aloe", "echeveria", "haworthia", "jade"]],
  ["tall", ["palm", "dracaena", "fiddle", "rubber", "corn plant", "yucca", "banana"]],
  ["trailing", ["ivy", "pothos", "philodendron", "string of", "trailing", "monstera"]],
  ["fern", ["fern", "calathea", "maranta", "moss"]],
];

const ALL_SHAPES: PlantShape[] = ["leafy", "succulent", "tall", "trailing", "fern"];

/** Simple, fast, deterministic string hash (32-bit). */
export function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Picks a procedural shape archetype for a species. Species with a
 * recognizable common name get a matching shape; anything else (including
 * custom plants) falls back to a deterministic hash of the species/plant
 * key so it's still stable across renders.
 */
export function shapeForSpecies(
  speciesName: string | null | undefined,
  fallbackKey: string
): PlantShape {
  const name = (speciesName ?? "").toLowerCase();
  for (const [shape, keywords] of SHAPE_KEYWORDS) {
    if (keywords.some((k) => name.includes(k))) return shape;
  }
  return ALL_SHAPES[hashString(fallbackKey || "plant") % ALL_SHAPES.length];
}

/**
 * A hue-rotation fraction (0-1) unique to a plant, so plants that share the
 * same species/shape still show up as visually distinct individuals in the
 * garden (different leaf and pot tint).
 */
export function hueShiftForPlant(plantId: string): number {
  return (hashString(plantId) % 360) / 360;
}

/** A small size variation (0.85 - 1.15) so plants don't look perfectly uniform. */
export function scaleForPlant(plantId: string): number {
  const v = hashString(`scale-${plantId}`) % 31; // 0-30
  return 0.85 + v / 100;
}
