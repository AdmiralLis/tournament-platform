import Link from "next/link";
import { TournamentCard } from "@/app/components/tournament-card";
import { listArchivedTournaments } from "@/lib/tournaments";

export const dynamic = "force-dynamic";

export default async function ArchivePage() {
  let tournaments: Awaited<ReturnType<typeof listArchivedTournaments>> = [];
  try {
    tournaments = await listArchivedTournaments();
  } catch {
    tournaments = [];
  }

  // Группируем по году завершения — так архив читается как хроника.
  const byYear = new Map<string, typeof tournaments>();
  for (const tournament of tournaments) {
    const date = tournament.endDate ?? tournament.startDate ?? tournament.createdAt;
    const year = String(new Date(date).getFullYear());
    const bucket = byYear.get(year);
    if (bucket) bucket.push(tournament);
    else byYear.set(year, [tournament]);
  }
  const years = [...byYear.entries()].sort((a, b) => Number(b[0]) - Number(a[0]));

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Архив</h1>
        <p className="max-w-2xl text-slate-300">
          Завершённые турниры клуба: сетки, результаты матчей и итоговые места.
        </p>
      </div>

      {tournaments.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
          Архив пуст — здесь появятся турниры со статусом «Завершён».
        </p>
      ) : (
        years.map(([year, items]) => (
          <section key={year} className="space-y-4">
            <h2 className="text-xl font-semibold text-white">{year}</h2>
            <ul className="space-y-4">
              {items.map((tournament) => (
                <TournamentCard key={tournament.id} tournament={tournament} />
              ))}
            </ul>
          </section>
        ))
      )}

      <p className="text-sm text-slate-500">
        Ищете актуальные турниры? <Link href="/tournaments" className="text-slate-300 underline-offset-4 hover:underline">Открытые и текущие — здесь</Link>.
      </p>
    </div>
  );
}
