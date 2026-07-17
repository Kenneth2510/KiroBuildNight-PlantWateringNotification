import { createClient } from "@/lib/supabase/server";
import { AddPlantForm } from "@/components/AddPlantForm";
import type { Species } from "@/lib/types";

export default async function NewPlantPage() {
  const supabase = await createClient();
  const { data: species } = await supabase
    .from("species")
    .select("*")
    .order("common_name", { ascending: true });

  return (
    <div className="flex flex-1 flex-col bg-cream px-6 py-10">
      <div className="mx-auto w-full max-w-3xl">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-foreground">
            Let&apos;s meet your new plant 🌱
          </h1>
          <p className="mt-2 text-foreground/60">
            A few quick details and we&apos;ll build its personal watering
            schedule, and its very own 3D personality.
          </p>
        </div>
        <AddPlantForm species={(species ?? []) as Species[]} />
      </div>
    </div>
  );
}
