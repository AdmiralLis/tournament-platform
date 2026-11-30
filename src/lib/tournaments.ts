import { prisma } from "./prisma";
import {
  PUBLIC_TOURNAMENT_STATUSES,
  TOURNAMENT_FORMAT_LABELS,
  TOURNAMENT_STATUS_LABELS,
} from "./domain/enums";

/**
 * Статусы, которые видны публике. «Активный» из первой версии схемы
 * оставлен в списке, чтобы старые записи не исчезли с сайта до переименования.
 */
export const PUBLIC_STATUSES = PUBLIC_TOURNAMENT_STATUSES;

type StatusMeta = { label: string; className: string };

const STATUS_CLASS: Record<string, string> = {
  DRAFT: "border-white/10 bg-white/5 text-slate-400",
  REGISTRATION: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  ONGOING: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  ACTIVE: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  FINISHED: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  CANCELLED: "border-rose-500/30 bg-rose-500/10 text-rose-300",
};

export function statusMeta(status: string): StatusMeta {
  return {
    label: TOURNAMENT_STATUS_LABELS[status] ?? status,
    className: STATUS_CLASS[status] ?? "border-white/10 bg-white/5 text-slate-400",
  };
}

export function formatLabel(format: string): string {
  return TOURNAMENT_FORMAT_LABELS[format] ?? format;
}

/** Серия матча хранится числом карт, показываем как BO3. */
export function bestOfLabel(bestOf: number): string {
  return `BO${bestOf}`;
}

const teamInclude = {
  members: {
    include: { player: { include: { roles: { orderBy: { priority: "asc" as const } } } } },
    orderBy: { joinedAt: "asc" as const },
  },
};

const matchInclude = {
  teamA: true,
  teamB: true,
  winner: true,
};

/** Турниры для публичного списка: без черновиков. */
export async function listPublicTournaments() {
  return prisma.tournament.findMany({
    where: { status: { in: [...PUBLIC_STATUSES] }, isPublic: true },
    orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
    include: {
      _count: { select: { teams: true, participants: true } },
    },
  });
}

/** Завершённые и отменённые турниры для архива. */
export async function listArchivedTournaments() {
  return prisma.tournament.findMany({
    where: { status: { in: ["FINISHED", "CANCELLED"] }, isPublic: true },
    orderBy: [{ endDate: "desc" }, { startDate: "desc" }, { createdAt: "desc" }],
    include: {
      _count: { select: { teams: true, participants: true } },
    },
  });
}

/** Турнир по slug вместе с командами, участниками и матчами. */
export async function getTournamentBySlug(slug: string) {
  return prisma.tournament.findFirst({
    where: { slug, status: { in: [...PUBLIC_STATUSES] }, isPublic: true },
    include: {
      teams: { include: teamInclude, orderBy: [{ seed: "asc" }, { createdAt: "asc" }] },
      participants: { include: { player: true }, orderBy: { joinedAt: "asc" } },
      matches: { include: matchInclude, orderBy: [{ round: "asc" }, { slot: "asc" }] },
      stages: { orderBy: { order: "asc" } },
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
  if (left === 1) return "Полуфинал";
  if (left === 2) return "Четвертьфинал";
  return `Раунд ${round}`;
}

/** Победители: финальный матч каждого завершённого турнира. */
export async function listWinners() {
  const tournaments = await prisma.tournament.findMany({
    where: { status: "FINISHED" },
    orderBy: [{ endDate: "desc" }, { startDate: "desc" }, { createdAt: "desc" }],
    include: {
      teams: { include: teamInclude },
      matches: { include: matchInclude, orderBy: [{ round: "desc" }, { slot: "desc" }] },
    },
  });

  return tournaments.map((tournament) => {
    // Финальный матч — тот, у которого нет следующего, либо последний по сетке.
    const final = tournament.matches.find((match) => !match.nextMatchId) ?? tournament.matches[0] ?? null;
    return { tournament, final };
  });
}
