import Link from "next/link";
import { formatDate } from "@/lib/news";
import { listWinners, statusMeta } from "@/lib/tournaments";

export const dynamic = "force-dynamic";

export default async function WinnersPage() {
  let entries: Awaited<ReturnType<typeof listWinners>> = [];
  try {
    entries = await listWinners();
  } catch {
    entries = [];
  }

  const withChampion = entries.filter((entry) => entry.final?.winner);
  const withoutChampion = entries.filter((entry) => !entry.final?.winner);

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Победители</h1>
        <p className="max-w-2xl text-slate-300">
          Зал славы 2EASY: команды, забравшие финалы турниров клуба.
        </p>
      </div>

      {entries.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
          Завершённых турниров пока нет — первый победитель появится здесь.
        </p>
      ) : null}

      {withChampion.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2">
          {withChampion.map(({ tournament, final }) => {
            const champion = final!.winner!;
            return (
              <li
                key={tournament.id}
                className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#0f1420] p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs uppercase tracking-wide text-slate-500">
                    {formatDate(tournament.endDate ?? tournament.startDate)}
                  </span>
                  {tournament.game ? (
                    <span className="text-xs text-slate-500">{tournament.game}</span>
                  ) : null}
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wide text-emerald-400/80">Победитель</p>
                  <p className="mt-1 text-lg font-semibold text-white">{champion.name}</p>
                  {champion.seed ? (
                    <p className="text-xs text-slate-500">сид {champion.seed}</p>
                  ) : null}
                </div>

                {final!.scoreA !== null && final!.scoreB !== null ? (
                  <p className="text-sm text-slate-400">
                    Финал BO{final!.bestOf}: {final!.teamA?.name ?? "—"} {final!.scoreA} :{" "}
                    {final!.scoreB} {final!.teamB?.name ?? "—"}
                  </p>
                ) : null}

                <Link
                  href={`/tournaments/${tournament.slug}`}
                  className="mt-auto text-sm text-slate-400 transition-colors hover:text-white"
                >
                  {tournament.title} →
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}

      {withoutChampion.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-white">Без результата</h2>
          <ul className="divide-y divide-white/5 overflow-hidden rounded-xl border border-white/10 bg-[#0f1420]">
            {withoutChampion.map(({ tournament }) => {
              const status = statusMeta(tournament.status);
              return (
                <li key={tournament.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                  <span className={`rounded-md border px-2 py-0.5 text-xs ${status.className}`}>
                    {status.label}
                  </span>
                  <Link
                    href={`/tournaments/${tournament.slug}`}
                    className="min-w-0 flex-1 truncate text-slate-300 transition-colors hover:text-white"
                  >
                    {tournament.title}
                  </Link>
                  <span className="text-xs text-slate-600">
                    {formatDate(tournament.endDate ?? tournament.startDate)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
