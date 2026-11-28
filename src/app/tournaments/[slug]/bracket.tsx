import { roundLabel } from "@/lib/tournaments";

export type BracketTeamView = { id: string; name: string; tag: string | null };

export type BracketMatchView = {
  id: string;
  round: number;
  position: number;
  format: string;
  score1: number | null;
  score2: number | null;
  team1: BracketTeamView | null;
  team2: BracketTeamView | null;
  winner: { id: string } | null;
};

function TeamRow({
  team,
  score,
  isWinner,
  isLoser,
}: {
  team: BracketTeamView | null;
  score: number | null;
  isWinner: boolean;
  isLoser: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span
        className={`truncate text-sm ${
          team ? (isLoser ? "text-slate-500" : "text-white") : "text-slate-600 italic"
        }`}
      >
        {team ? team.name : "Ожидание"}
      </span>
      <span
        className={`w-6 shrink-0 rounded text-center text-sm tabular-nums ${
          isWinner ? "bg-emerald-500/15 font-semibold text-emerald-300" : "text-slate-400"
        }`}
      >
        {score ?? "—"}
      </span>
    </div>
  );
}

export function Bracket({
  matches,
  totalRounds,
}: {
  matches: BracketMatchView[];
  totalRounds: number;
}) {
  const rounds = new Map<number, BracketMatchView[]>();
  for (const match of matches) {
    const bucket = rounds.get(match.round);
    if (bucket) bucket.push(match);
    else rounds.set(match.round, [match]);
  }
  const ordered = [...rounds.entries()].sort((a, b) => a[0] - b[0]);

  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-full gap-4">
        {ordered.map(([round, items]) => (
          <div key={round} className="flex min-w-[210px] flex-1 flex-col gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {roundLabel(round, totalRounds)}
            </h3>
            {items.map((match) => {
              const winnerId = match.winner?.id ?? null;
              return (
                <div
                  key={match.id}
                  className="space-y-1 rounded-lg border border-white/10 bg-[#0f1420] px-3 py-2"
                >
                  <TeamRow
                    team={match.team1}
                    score={match.score1}
                    isWinner={!!winnerId && match.team1?.id === winnerId}
                    isLoser={!!winnerId && !!match.team1 && match.team1.id !== winnerId}
                  />
                  <div className="border-t border-white/5" />
                  <TeamRow
                    team={match.team2}
                    score={match.score2}
                    isWinner={!!winnerId && match.team2?.id === winnerId}
                    isLoser={!!winnerId && !!match.team2 && match.team2.id !== winnerId}
                  />
                  <div className="pt-0.5 text-[10px] uppercase tracking-wide text-slate-600">
                    {match.format}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
