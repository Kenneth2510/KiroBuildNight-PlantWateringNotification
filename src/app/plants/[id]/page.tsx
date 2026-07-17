import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PlantDetail } from "@/components/PlantDetail";
import type { Plant, WateringLog } from "@/lib/types";

export default async function PlantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: plant, error } = await supabase
    .from("plants")
    .select("*, species(*)")
    .eq("id", id)
    .single();

  if (error || !plant) {
    notFound();
  }

  const { data: logs } = await supabase
    .from("watering_logs")
    .select("*")
    .eq("plant_id", id)
    .order("watered_at", { ascending: false })
    .limit(20);

  return (
    <div className="flex flex-1 flex-col bg-cream">
      <header className="flex items-center justify-between border-b border-lavender/40 px-6 py-4">
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="text-2xl">🌱</span>
          <span className="text-lg font-bold text-foreground">Sprout</span>
        </Link>
        <Link
          href="/dashboard"
          className="text-sm font-semibold text-lavender-deep underline"
        >
          ← Back to garden
        </Link>
      </header>

      <main className="flex-1 px-6 py-8">
        <div className="mx-auto max-w-4xl">
          <PlantDetail plant={plant as Plant} logs={(logs ?? []) as WateringLog[]} />
        </div>
      </main>
    </div>
  );
}
