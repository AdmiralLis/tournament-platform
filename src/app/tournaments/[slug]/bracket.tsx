import { roundLabel } from "@/lib/tournaments";
import { MATCH_STATUS } from "@/lib/domain/enums";

export type BracketTeamView = { id: string; name: string };

export type BracketMatchView = {
  id: string;
  round: number;
  slot: number;
  isLosers: boolean;
  bestOf: number;
  scoreA: number | null;
  scoreB: number | null;
  status: string;
  slotALabel: string | null;
  slotBLabel: string | null;
  teamA: BracketTeamView | null;
  teamB: BracketTeamView | null;
  winnerId: string | null;
};

function TeamRow({
  team,
  label,
  score,
  isWinner,
  isLoser,
  isVoid,
}: {
  team: BracketTeamView | null;
  label: string | null;
  score: number | null;
  isWinner: boolean;
  isLoser: boolean;
  isVoid: boolean;
}) {
  const placeholder = label ?? "Ожидание";
  return (
    <div className={`flex items-center justify-between gap-3 ${isVoid ? "opacity-50" : ""}`}>
      <span
        className={`truncate text-sm ${
          team ? (isLoser ? "text-slate-500" : "text-white") : "text-slate-600 italic"
        }`}
      >
        {team ? team.name : placeholder}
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
              const isVoid = match.status === MATCH_STATUS.VOID;
              return (
                <div
                  key={match.id}
                  className={`space-y-1 rounded-lg border px-3 py-2 ${
                    isVoid ? "border-white/5 bg-[#0d1119]" : "border-white/10 bg-[#0f1420]"
                  }`}
                >
                  <TeamRow
                    team={match.teamA}
                    label={match.slotALabel}
                    score={match.scoreA}
                    isWinner={!!match.winnerId && match.teamA?.id === match.winnerId}
                    isLoser={!!match.winnerId && !!match.teamA && match.teamA.id !== match.winnerId}
                    isVoid={isVoid}
                  />
                  <div className="border-t border-white/5" />
                  <TeamRow
                    team={match.teamB}
                    label={match.slotBLabel}
                    score={match.scoreB}
                    isWinner={!!match.winnerId && match.teamB?.id === match.winnerId}
                    isLoser={!!match.winnerId && !!match.teamB && match.teamB.id !== match.winnerId}
                    isVoid={isVoid}
                  />
                  <div className="flex items-center justify-between pt-0.5 text-[10px] uppercase tracking-wide text-slate-600">
                    <span>BO{match.bestOf}</span>
                    {isVoid ? <span className="text-rose-400/70">Отменён</span> : null}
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
