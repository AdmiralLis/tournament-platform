import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/news";
import { PARTICIPANT_STATUS_LABELS } from "@/lib/domain/enums";
import { ConfirmButton } from "../../components/confirm-button";
import { deletePlayerAction, updatePlayerAction } from "../actions";
import { PlayerForm } from "../player-form";

export const metadata: Metadata = {
  title: "Игрок — админка 2EASY",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; archived?: string }>;
};

export default async function EditPlayerPage({ params, searchParams }: Props) {
  await requireAdmin();

  const [{ id }, query] = await Promise.all([params, searchParams]);

  const player = await prisma.player.findUnique({
    where: { id },
    include: {
      roles: { orderBy: { priority: "asc" } },
      mmrHistory: { orderBy: { createdAt: "desc" }, take: 10 },
      participations: {
        orderBy: { joinedAt: "desc" },
        include: {
          tournament: { select: { slug: true, title: true, status: true } },
          team: { select: { name: true } },
        },
      },
    },
  });

  if (!player) notFound();

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <Link href="/admin/players" className="text-sm text-slate-400 transition-colors hover:text-white">
          ← Игроки
        </Link>
        <h1 className="text-2xl font-bold">{player.nickname}</h1>
        <p className="text-sm text-slate-400">
          Создан {formatDate(player.createdAt)} · Турниров: {player.participations.length}
        </p>
      </div>

      {query.created ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          Игрок создан. Можно добавить его в турнир.
        </p>
      ) : null}

      {query.archived ? (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
          Игрок уже участвовал в турнирах, поэтому удаление невозможно — он переведён в архив.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <PlayerForm
          action={updatePlayerAction}
          submitLabel="Сохранить изменения"
          cancelHref="/admin/players"
          player={{
            id: player.id,
            nickname: player.nickname,
            displayName: player.displayName,
            realName: player.realName,
            telegram: player.telegram,
            steamId: player.steamId,
            dotabuffUrl: player.dotabuffUrl,
            mmr: player.mmr,
            hours: player.hours,
            notes: player.notes,
            isRegistered: player.isRegistered,
            isActive: player.isActive,
            roles: player.roles.map((role) => ({ position: role.position, priority: role.priority })),
          }}
        />

        <aside className="space-y-6">
          <section className="space-y-3 rounded-xl border border-white/10 bg-[#0f1420] p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Участие</h2>
            {player.participations.length === 0 ? (
              <p className="text-sm text-slate-500">Ещё не играл ни в одном турнире.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {player.participations.map((entry) => (
                  <li key={entry.id} className="rounded-lg border border-white/5 bg-[#0b0e14] px-3 py-2">
                    <Link
                      href={`/tournaments/${entry.tournament.slug}`}
                      className="text-slate-200 hover:underline"
                    >
                      {entry.tournament.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {entry.team?.name ?? "без команды"} ·{" "}
                      {PARTICIPANT_STATUS_LABELS[entry.status] ?? entry.status}
                      {entry.mmrSnapshot ? ` · MMR на входе: ${entry.mmrSnapshot}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-3 rounded-xl border border-white/10 bg-[#0f1420] p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">История рейтинга</h2>
            {player.mmrHistory.length === 0 ? (
              <p className="text-sm text-slate-500">Изменений пока не было.</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {player.mmrHistory.map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500">{formatDate(entry.createdAt)}</span>
                    <span className="tabular-nums text-slate-300">
                      MMR {entry.mmr ?? "—"} · часов {entry.hours ?? "—"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-3 rounded-xl border border-rose-500/20 bg-rose-500/[0.04] p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-rose-300/80">Опасная зона</h2>
            <p className="text-xs text-slate-400">
              Если игрок уже участвовал в турнирах, он не удаляется — только уходит в архив, чтобы не портить
              историю сеток.
            </p>
            <form action={deletePlayerAction}>
              <input type="hidden" name="id" value={player.id} />
              <ConfirmButton
                message={
                  player.participations.length > 0
                    ? "Игрок участвовал в турнирах и будет переведён в архив. Продолжить?"
                    : "Удалить игрока безвозвратно?"
                }
                className="rounded-lg border border-rose-500/30 px-4 py-2 text-sm text-rose-300 transition-colors hover:bg-rose-500/10"
              >
                {player.participations.length > 0 ? "Убрать в архив" : "Удалить игрока"}
              </ConfirmButton>
            </form>
          </section>
        </aside>
      </div>
    </section>
  );
}
