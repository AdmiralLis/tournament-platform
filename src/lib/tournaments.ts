import { prisma } from "./prisma";

/** Статусы турнира, которые вообще можно показывать публике. Черновики скрыты. */
export const PUBLIC_STATUSES = ["REGISTRATION", "ACTIVE", "FINISHED", "CANCELLED"] as const;

type StatusMeta = { label: string; className: string };

const STATUS_META: Record<string, StatusMeta> = {
  DRAFT: { label: "Черновик", className: "border-white/10 bg-white/5 text-slate-400" },
  REGISTRATION: {
    label: "Регистрация открыта",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  ACTIVE: { label: "Идёт сейчас", className: "border-amber-500/30 bg-amber-500/10 text-amber-300" },
  FINISHED: { label: "Завершён", className: "border-sky-500/30 bg-sky-500/10 text-sky-300" },
  CANCELLED: { label: "Отменён", className: "border-rose-500/30 bg-rose-500/10 text-rose-300" },
};

export function statusMeta(status: string): StatusMeta {
  return STATUS_META[status] ?? { label: status, className: "border-white/10 bg-white/5 text-slate-400" };
}

const FORMAT_LABELS: Record<string, string> = {
  SINGLE_ELIMINATION: "Single Elimination",
  DOUBLE_ELIMINATION: "Double Elimination",
};

export function formatLabel(format: string): string {
  return FORMAT_LABELS[format] ?? format;
}

/** Турниры для публичного списка: активные, набор и завершённые (без черновиков). */
export async function listPublicTournaments() {
  return prisma.tournament.findMany({
    where: { status: { in: [...PUBLIC_STATUSES] } },
    orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
    include: { _count: { select: { teams: true } } },
  });
}

/** Завершённые и отменённые турниры для архива. */
export async function listArchivedTournaments() {
  return prisma.tournament.findMany({
    where: { status: { in: ["FINISHED", "CANCELLED"] } },
    orderBy: [{ endDate: "desc" }, { startDate: "desc" }, { createdAt: "desc" }],
    include: { _count: { select: { teams: true } } },
  });
}

/** Турнир по slug вместе с участниками и всеми матчами сетки. */
export async function getTournamentBySlug(slug: string) {
  return prisma.tournament.findFirst({
    where: { slug, status: { in: [...PUBLIC_STATUSES] } },
    include: {
      teams: {
        include: { team: true },
        orderBy: [{ seed: "asc" }, { createdAt: "asc" }],
      },
      matches: {
        include: { team1: true, team2: true, winner: true },
        orderBy: [{ round: "asc" }, { position: "asc" }],
      },
    },
  });
}

export type BracketMatch = Awaited<ReturnType<typeof getTournamentBySlug>> extends infer T
  ? T extends { matches: infer M } | null
    ? M extends Array<infer Item>
      ? Item
      : never
    : never
  : never;

/** Раскладка сетки по раундам: [{ round: 1, matches: [...] }, ...] */
export function groupByRound<T extends { round: number }>(matches: T[]) {
  const rounds = new Map<number, T[]>();
  for (const match of matches) {
    const bucket = rounds.get(match.round);
    if (bucket) bucket.push(match);
    else rounds.set(match.round, [match]);
  }
  return [...rounds.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([round, items]) => ({ round, matches: items }));
}

export function roundLabel(round: number, totalRounds: number): string {
  const left = totalRounds - round;
  if (left === 0) return "Финал";
  if (left === 1) return "1/2 финала";
  if (left === 2) return "1/4 финала";
  return `Раунд ${round}`;
}

/** Победители: финальный матч каждого завершённого турнира. */
export async function listWinners() {
  const tournaments = await prisma.tournament.findMany({
    where: { status: "FINISHED" },
    orderBy: [{ endDate: "desc" }, { startDate: "desc" }, { createdAt: "desc" }],
    include: {
      teams: { include: { team: true } },
      matches: {
        include: { team1: true, team2: true, winner: true },
        orderBy: [{ round: "desc" }, { position: "desc" }],
      },
    },
  });

  return tournaments.map((tournament) => {
    // Финальный матч — тот, у которого нет следующего (nextMatchId), либо последний по сетке.
    const final = tournament.matches.find((match) => !match.nextMatchId) ?? tournament.matches[0] ?? null;
    return { tournament, final };
  });
}
