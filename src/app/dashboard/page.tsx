import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Garden } from "@/components/Garden";
import { signOut } from "@/app/(auth)/actions";
import { waterLevelFromSchedule, type Plant } from "@/lib/types";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: plants, error } = await supabase
    .from("plants")
    .select("*, species(*)")
    .order("next_watering_date", { ascending: true, nullsFirst: false });

  const typedPlants = (plants ?? []) as Plant[];
  const totalPlants = typedPlants.length;
  // This is a Server Component: it runs once per request on the server and
  // is not subject to client re-render purity rules.
  // eslint-disable-next-line react-hooks/purity
  const nowMs = Date.now();
  const overdueCount = typedPlants.filter(
    (p) => p.next_watering_date && new Date(p.next_watering_date).getTime() < nowMs
  ).length;
  const avgMoisture = totalPlants
    ? Math.round(
        typedPlants.reduce(
          (sum, p) =>
            sum +
            waterLevelFromSchedule(p.last_watered_at, p.next_watering_date, p.current_interval_days),
          0
        ) / totalPlants
      )
    : 0;

  const firstName = user?.email?.split("@")[0] ?? "there";

  return (
    <div className="flex flex-1 flex-col bg-cream">
      <header className="flex items-center justify-between border-b border-lavender/40 px-6 py-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🌱</span>
          <span className="text-lg font-bold text-foreground">Sprout</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-foreground/60">{user?.email}</span>
          <form action={signOut}>
            <button className="text-sm font-semibold text-rose-text underline">
              Log out
            </button>
          </form>
        </div>
      </header>

      <main className="flex-1 px-6 py-8">
        <div className="mx-auto max-w-6xl">
          {/* Hero / greeting banner */}
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-mint via-lavender to-blush p-6 shadow-sm sm:p-8">
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-foreground/60">
                  Welcome back
                </p>
                <h1 className="mt-1 text-3xl font-bold text-foreground">
                  Hey {firstName} 👋
                </h1>
                <p className="mt-2 max-w-md text-foreground/70">
                  {overdueCount > 0
                    ? `${overdueCount} plant${overdueCount > 1 ? "s" : ""} would love a drink today.`
                    : "Everything's on track. Your plants are thriving."}
                </p>
              </div>
              <Link
                href="/plants/new"
                className="rounded-full bg-white/90 px-6 py-3 font-semibold text-mint-deep shadow-sm transition hover:scale-105 hover:bg-white active:scale-[0.98]"
              >
                + Add a plant
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-white/70 p-4 text-center backdrop-blur-sm">
                <p className="text-2xl font-bold text-foreground">{totalPlants}</p>
                <p className="text-xs font-medium text-foreground/60">Plants</p>
              </div>
              <div className="rounded-2xl bg-white/70 p-4 text-center backdrop-blur-sm">
                <p className="text-2xl font-bold text-foreground">{avgMoisture}%</p>
                <p className="text-xs font-medium text-foreground/60">Avg. moisture</p>
              </div>
              <div className="rounded-2xl bg-white/70 p-4 text-center backdrop-blur-sm">
                <p className="text-2xl font-bold text-foreground">{overdueCount}</p>
                <p className="text-xs font-medium text-foreground/60">Need water</p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground">Your garden</h2>
            <p className="text-sm text-foreground/50">
              Hover a plant to see its status
            </p>
          </div>

          {error && (
            <p className="mt-6 text-sm text-rose-text">
              Couldn&apos;t load your plants: {error.message}
            </p>
          )}

          {!error && totalPlants === 0 && (
            <div className="mt-8 flex flex-col items-center gap-3 rounded-3xl bg-white p-16 text-center shadow-sm">
              <span className="text-5xl">🌿</span>
              <p className="text-lg font-semibold text-foreground">
                No plants yet!
              </p>
              <p className="max-w-sm text-foreground/60">
                Add your first plant and we&apos;ll figure out exactly when it
                needs water, plus give it a little 3D personality of its own.
              </p>
              <Link
                href="/plants/new"
                className="mt-2 rounded-full bg-mint-dark px-5 py-2 font-semibold text-foreground shadow-sm transition hover:brightness-105 active:scale-[0.98]"
              >
                Add your first plant
              </Link>
            </div>
          )}

          {!error && totalPlants > 0 && (
            <div className="mt-6">
              <Garden plants={typedPlants} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
