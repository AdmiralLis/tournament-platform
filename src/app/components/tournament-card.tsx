import Link from "next/link";
import { formatDate } from "@/lib/news";
import { formatLabel, statusMeta } from "@/lib/tournaments";

type TournamentCardProps = {
  tournament: {
    slug: string;
    title: string;
    subtitle?: string | null;
    game: string | null;
    status: string;
    format: string;
    matchFormat: string;
    startDate: Date | null;
    endDate: Date | null;
    maxTeams: number | null;
    _count: { teams: number; participants: number };
  };
};

export function TournamentCard({ tournament }: TournamentCardProps) {
  const status = statusMeta(tournament.status);
  const participants = tournament.maxTeams
    ? `${tournament._count.teams} / ${tournament.maxTeams}`
    : String(tournament._count.teams);

  return (
    <li className="overflow-hidden rounded-xl border border-white/10 bg-[#0f1420]">
      <Link href={`/tournaments/${tournament.slug}`} className="block p-5 transition-colors hover:bg-white/[0.03]">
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
            {formatLabel(tournament.format)}
          </span>
        </div>

        <h2 className="mt-3 text-lg font-semibold text-white">{tournament.title}</h2>
        {tournament.subtitle ? (
          <p className="mt-1 text-sm text-slate-400">{tournament.subtitle}</p>
        ) : null}

        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-400">
          <div className="flex gap-1.5">
            <dt className="text-slate-500">Начало:</dt>
            <dd>{formatDate(tournament.startDate)}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="text-slate-500">Команды:</dt>
            <dd>{participants}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="text-slate-500">Игроки:</dt>
            <dd>{tournament._count.participants}</dd>
          </div>
        </dl>
      </Link>
    </li>
  );
}
