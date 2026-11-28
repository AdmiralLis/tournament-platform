import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate, formatDateTime } from "@/lib/news";
import { formatLabel, getTournamentBySlug, roundLabel, statusMeta } from "@/lib/tournaments";
import { Bracket } from "./bracket";

export const dynamic = "force-dynamic";

export default async function TournamentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let tournament: Awaited<ReturnType<typeof getTournamentBySlug>> = null;
  try {
    tournament = await getTournamentBySlug(slug);
  } catch {
    tournament = null;
  }

  if (!tournament) notFound();

  const status = statusMeta(tournament.status);
  const totalRounds = tournament.matches.reduce((max, match) => Math.max(max, match.round), 0);
  const final = tournament.matches.find((match) => !match.nextMatchId) ?? null;
  const champion = tournament.status === "FINISHED" ? final?.winner ?? null : null;

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <Link href="/tournaments" className="text-sm text-slate-400 transition-colors hover:text-white">
          ← Все турниры
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-md border px-2 py-0.5 text-xs font-medium ${status.className}`}>
            {status.label}
          </span>
          {tournament.game ? (
            <span className="rounded-md border border-white/10 px-2 py-0.5 text-xs text-slate-400">
              {tournament.game}
            </span>
          ) : null}
          <span className="rounded-md border border-white/10 px-2 py-0.5 text-xs text-slate-400">
            {formatLabel(tournament.format)} · {tournament.matchFormat}
          </span>
        </div>

        <h1 className="text-3xl font-bold">{tournament.name}</h1>

        {tournament.description ? (
          <p className="max-w-2xl whitespace-pre-line text-slate-300">{tournament.description}</p>
        ) : null}

        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#0f1420] p-4">
            <dt className="text-xs uppercase tracking-wide text-slate-500">Старт</dt>
            <dd className="mt-1 text-white">{formatDate(tournament.startDate)}</dd>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0f1420] p-4">
            <dt className="text-xs uppercase tracking-wide text-slate-500">Финиш</dt>
            <dd className="mt-1 text-white">{formatDate(tournament.endDate)}</dd>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0f1420] p-4">
            <dt className="text-xs uppercase tracking-wide text-slate-500">Участники</dt>
            <dd className="mt-1 text-white">
              {tournament.teams.length}
              {tournament.maxTeams ? ` / ${tournament.maxTeams}` : ""}
            </dd>
          </div>
        </dl>

        {champion ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.07] p-4">
            <p className="text-xs uppercase tracking-wide text-emerald-400/80">Победитель</p>
            <p className="mt-1 text-lg font-semibold text-white">{champion.name}</p>
            {final && final.score1 !== null && final.score2 !== null ? (
              <p className="mt-1 text-sm text-slate-400">
                Финал: {final.team1?.name ?? "—"} {final.score1} : {final.score2}{" "}
                {final.team2?.name ?? "—"}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Сетка</h2>
        {tournament.matches.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
            {tournament.status === "REGISTRATION"
              ? "Сетка появится после закрытия регистрации и жеребьёвки."
              : "Матчи ещё не созданы."}
          </p>
        ) : (
          <Bracket matches={tournament.matches} totalRounds={totalRounds} />
        )}
        {tournament.matches.length > 0 && totalRounds > 0 ? (
          <p className="text-xs text-slate-600">
            Стадия: {roundLabel(totalRounds, totalRounds)} — последний раунд сетки.
          </p>
        ) : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Участники</h2>
        {tournament.teams.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
            Заявок пока нет.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {tournament.teams.map((entry, index) => (
              <li
                key={entry.id}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0f1420] px-4 py-3"
              >
                <span className="w-6 shrink-0 text-center text-xs tabular-nums text-slate-600">
                  {entry.seed ?? index + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-white">{entry.team.name}</span>
                {entry.team.tag ? (
                  <span className="shrink-0 text-xs text-slate-500">{entry.team.tag}</span>
                ) : null}
                {entry.status === "DISQUALIFIED" ? (
                  <span className="shrink-0 rounded border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 text-[10px] text-rose-300">
                    снята
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Матчи</h2>
        {tournament.matches.length === 0 ? (
          <p className="text-sm text-slate-500">Расписание матчей не опубликовано.</p>
        ) : (
          <ul className="divide-y divide-white/5 overflow-hidden rounded-xl border border-white/10 bg-[#0f1420]">
            {tournament.matches.map((match) => (
              <li key={match.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
                <span className="w-24 shrink-0 text-xs uppercase tracking-wide text-slate-600">
                  {roundLabel(match.round, totalRounds)}
                </span>
                <span className="flex-1 truncate text-slate-300">
                  {match.team1?.name ?? "—"} <span className="text-slate-600">vs</span>{" "}
                  {match.team2?.name ?? "—"}
                </span>
                <span className="tabular-nums text-slate-400">
                  {match.score1 !== null && match.score2 !== null
                    ? `${match.score1} : ${match.score2}`
                    : "— : —"}
                </span>
                <span className="w-28 shrink-0 text-right text-xs text-slate-600">
                  {match.scheduledAt ? formatDateTime(match.scheduledAt) : match.format}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
