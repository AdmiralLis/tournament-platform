import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/news";
import { statusMeta } from "@/lib/tournaments";
import { updateTournamentStatus } from "./actions";

export const metadata: Metadata = {
  title: "Турниры — админка 2EASY",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const STATUS_OPTIONS = [
  { value: "DRAFT", label: "Черновик (скрыт)" },
  { value: "REGISTRATION", label: "Регистрация открыта" },
  { value: "ONGOING", label: "Идёт сейчас" },
  { value: "FINISHED", label: "Завершён" },
  { value: "CANCELLED", label: "Отменён" },
];

async function loadTournaments() {
  return prisma.tournament.findMany({
    orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
    include: { _count: { select: { teams: true, matches: true } } },
  });
}

export default async function AdminTournamentsPage() {
  await requireAdmin();

  let tournaments: Awaited<ReturnType<typeof loadTournaments>> = [];
  try {
    tournaments = await loadTournaments();
  } catch {
    tournaments = [];
  }

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link href="/admin" className="text-sm text-slate-400 transition-colors hover:text-white">
            ← Админка
          </Link>
          <h1 className="text-3xl font-bold">Турниры</h1>
          <p className="max-w-2xl text-sm text-slate-400">
            Статус определяет, где турнир виден: «Черновик» скрыт, «Регистрация» и «Идёт сейчас» попадают
            в раздел турниров, «Завершён» и «Отменён» — в архив и зал победителей.
          </p>
        </div>
      </div>

      {tournaments.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
          В базе нет турниров. Создайте его через Prisma Studio или seed.
        </p>
      ) : (
        <ul className="space-y-3">
          {tournaments.map((tournament) => {
            const meta = statusMeta(tournament.status);
            return (
              <li
                key={tournament.id}
                className="rounded-xl border border-white/10 bg-[#0f1420] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-md border px-2 py-0.5 text-xs ${meta.className}`}>
                        {meta.label}
                      </span>
                      {tournament.game ? (
                        <span className="text-xs text-slate-500">{tournament.game}</span>
                      ) : null}
                    </div>
                    <p className="truncate text-base font-semibold text-white">{tournament.title}</p>
                    <p className="text-xs text-slate-500">
                      /tournaments/{tournament.slug} · команд: {tournament._count.teams} · матчей:{" "}
                      {tournament._count.matches} · старт: {formatDate(tournament.startDate)}
                    </p>
                  </div>

                  <form action={updateTournamentStatus} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={tournament.id} />
                    <select
                      name="status"
                      defaultValue={tournament.status}
                      className="rounded-lg border border-white/10 bg-[#0b0e14] px-2 py-1.5 text-sm text-slate-200"
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="rounded-lg border border-white/10 px-3 py-1.5 text-sm text-slate-300 transition-colors hover:border-white/25 hover:text-white"
                    >
                      Сохранить
                    </button>
                  </form>
                </div>

                <div className="mt-3 flex flex-wrap gap-4">
                  <Link
                    href={`/admin/tournaments/${tournament.id}`}
                    className="inline-block text-xs text-slate-300 underline-offset-4 transition-colors hover:text-white hover:underline"
                  >
                    Участники и заявки →
                  </Link>
                  {tournament.status !== "DRAFT" ? (
                    <Link
                      href={`/tournaments/${tournament.slug}`}
                      className="inline-block text-xs text-slate-400 underline-offset-4 transition-colors hover:text-white hover:underline"
                    >
                      Открыть публичную страницу →
                    </Link>
                  ) : null}
                </div>

              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
