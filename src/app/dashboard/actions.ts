"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { SoilFeedback } from "@/lib/types";

export async function waterPlant(plantId: string, soilFeedback?: SoilFeedback) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("log_watering", {
    p_plant_id: plantId,
    p_note: null,
    p_soil_feedback: soilFeedback ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/dashboard");
}

export async function addPlant(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Not authenticated");
  }

  const nickname = String(formData.get("nickname") ?? "").trim();
  const speciesId = String(formData.get("species_id") ?? "").trim();
  const customBaseInterval = formData.get("custom_base_interval_days");
  const potSize = formData.get("pot_size_cm");
  const lightExposure = String(formData.get("light_exposure") ?? "medium");
  const indoorOutdoor = String(formData.get("indoor_outdoor") ?? "indoor");
  const acquiredDate = String(formData.get("acquired_date") ?? "");

  if (!nickname) {
    throw new Error("Nickname is required");
  }

  const { error } = await supabase.from("plants").insert({
    user_id: user.id,
    nickname,
    species_id: speciesId || null,
    custom_base_interval_days:
      !speciesId && customBaseInterval ? Number(customBaseInterval) : null,
    pot_size_cm: potSize ? Number(potSize) : null,
    light_exposure: lightExposure,
    indoor_outdoor: indoorOutdoor,
    acquired_date: acquiredDate || undefined,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/dashboard");
}
