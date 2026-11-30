import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate } from "@/lib/news";
import { formatLabel, getTournamentBySlug, roundLabel, statusMeta, bestOfLabel } from "@/lib/tournaments";
import { TOURNAMENT_STATUS } from "@/lib/domain/enums";
import { Bracket, type BracketMatchView } from "./bracket";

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
  const champion = tournament.status === TOURNAMENT_STATUS.FINISHED ? final?.winner ?? null : null;

  const bracketMatches: BracketMatchView[] = tournament.matches.map((match) => ({
    id: match.id,
    round: match.round,
    slot: match.slot,
    isLosers: match.isLosers,
    bestOf: match.bestOf,
    scoreA: match.scoreA,
    scoreB: match.scoreB,
    status: match.status,
    slotALabel: match.slotALabel,
    slotBLabel: match.slotBLabel,
    teamA: match.teamA ? { id: match.teamA.id, name: match.teamA.name } : null,
    teamB: match.teamB ? { id: match.teamB.id, name: match.teamB.name } : null,
    winnerId: match.winnerId,
  }));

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

        <h1 className="text-3xl font-bold">{tournament.title}</h1>
        {tournament.subtitle ? <p className="text-lg text-slate-300">{tournament.subtitle}</p> : null}

        {tournament.description ? (
          <p className="max-w-2xl whitespace-pre-line text-slate-300">{tournament.description}</p>
        ) : null}

        <dl className="grid gap-4 text-sm sm:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#0f1420] p-4">
            <dt className="text-xs uppercase tracking-wide text-slate-500">Старт</dt>
            <dd className="mt-1 text-white">{formatDate(tournament.startDate)}</dd>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0f1420] p-4">
            <dt className="text-xs uppercase tracking-wide text-slate-500">Финиш</dt>
            <dd className="mt-1 text-white">{formatDate(tournament.endDate)}</dd>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0f1420] p-4">
            <dt className="text-xs uppercase tracking-wide text-slate-500">Команды</dt>
            <dd className="mt-1 text-white">
              {tournament.teams.length}
              {tournament.maxTeams ? ` / ${tournament.maxTeams}` : ""}
            </dd>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0f1420] p-4">
            <dt className="text-xs uppercase tracking-wide text-slate-500">Игроки</dt>
            <dd className="mt-1 text-white">{tournament.participants.length}</dd>
          </div>
        </dl>

        {champion ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.07] p-4">
            <p className="text-xs uppercase tracking-wide text-emerald-400/80">Победитель</p>
            <p className="mt-1 text-lg font-semibold text-white">{champion.name}</p>
            {final && final.scoreA !== null && final.scoreB !== null ? (
              <p className="mt-1 text-sm text-slate-400">
                Финальная серия {bestOfLabel(final.bestOf)}: {final.teamA?.name ?? "—"} {final.scoreA} :{" "}
                {final.scoreB} {final.teamB?.name ?? "—"}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Сетка</h2>
        {bracketMatches.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
            {tournament.status === TOURNAMENT_STATUS.REGISTRATION
              ? "Сетка появится после закрытия регистрации и жеребьёвки."
              : "Матчи ещё не созданы."}
          </p>
        ) : (
          <Bracket matches={bracketMatches} totalRounds={totalRounds} />
        )}
        {bracketMatches.length > 0 && totalRounds > 0 ? (
          <p className="text-xs text-slate-500">
            Полная сетка от {roundLabel(1, totalRounds)} до {roundLabel(totalRounds, totalRounds)}.
          </p>
        ) : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Участники</h2>
        {tournament.teams.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
            Участники пока не зарегистрированы.
          </p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {tournament.teams.map((entry) => (
              <li key={entry.id} className="rounded-xl border border-white/10 bg-[#0f1420] p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold text-white">{entry.name}</h3>
                  {entry.seed ? (
                    <span className="rounded border border-white/10 px-1.5 py-0.5 text-[11px] text-slate-400">
                      сид {entry.seed}
                    </span>
                  ) : null}
                </div>
                {entry.members.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-500">Состав не указан.</p>
                ) : (
                  <ul className="mt-3 space-y-1.5">
                    {entry.members.map((member) => (
                      <li key={member.id} className="flex items-center justify-between gap-2 text-sm">
                        <span className="flex items-center gap-2 truncate">
                          <span className="truncate text-slate-200">{member.player.nickname}</span>
                          {entry.captainId === member.playerId ? (
                            <span className="rounded bg-amber-500/15 px-1 text-[10px] uppercase text-amber-300">
                              кап
                            </span>
                          ) : null}
                        </span>
                        <span className="shrink-0 text-xs text-slate-500">
                          {member.player.roles.length > 0
                            ? `поз. ${member.player.roles.map((role) => role.position).join("/")}`
                            : "позиция не указана"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Матчи</h2>
        {tournament.matches.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
            Расписание матчей появится позже.
          </p>
        ) : (
          <ul className="divide-y divide-white/5 overflow-hidden rounded-xl border border-white/10 bg-[#0f1420]">
            {tournament.matches.map((match) => (
              <li key={match.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <span className="w-24 shrink-0 text-xs uppercase tracking-wide text-slate-500">
                  {roundLabel(match.round, totalRounds)}
                </span>
                <span
                  className={`flex-1 truncate ${
                    match.winnerId && match.teamA?.id === match.winnerId ? "text-white" : "text-slate-300"
                  }`}
                >
                  {match.teamA?.name ?? match.slotALabel ?? "Ожидание"}
                </span>
                <span className="shrink-0 tabular-nums text-slate-400">
                  {match.scoreA ?? "—"} : {match.scoreB ?? "—"}
                </span>
                <span
                  className={`flex-1 truncate text-right ${
                    match.winnerId && match.teamB?.id === match.winnerId ? "text-white" : "text-slate-300"
                  }`}
                >
                  {match.teamB?.name ?? match.slotBLabel ?? "Ожидание"}
                </span>
                <span className="w-10 shrink-0 text-right text-[11px] uppercase text-slate-600">
                  {bestOfLabel(match.bestOf)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
