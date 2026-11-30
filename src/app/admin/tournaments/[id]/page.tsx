import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { ConfirmButton } from "@/app/admin/components/confirm-button";
import { removeParticipantAction } from "./actions";
import { RosterForm } from "./roster-form";

export const metadata: Metadata = {
  title: "Участники турнира — админка 2EASY",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export default async function AdminTournamentPage({ params }: { params: Params }) {
  await requireAdmin();
  const { id } = await params;

  const tournament = await prisma.tournament.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      participants: {
        orderBy: [{ seed: "asc" }, { joinedAt: "asc" }],
        select: {
          id: true,
          status: true,
          mmrSnapshot: true,
          player: { select: { nickname: true, telegram: true } },
        },
      },
    },
  });

  if (!tournament) notFound();

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <Link href="/admin/tournaments" className="text-sm text-slate-400 hover:text-white">
          ← Все турниры
        </Link>
        <h1 className="text-2xl font-bold">{tournament.title}</h1>
        <p className="text-sm text-slate-400">
          Статус: {tournament.status} · Участников: {tournament.participants.length} ·{" "}
          <Link href={`/tournaments/${tournament.slug}`} className="text-slate-300 underline hover:text-white">
            Открыть публичную страницу
          </Link>
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Добавить участников</h2>
        <div className="rounded-xl border border-white/10 bg-[#0f1420] p-5">
          <RosterForm tournamentId={tournament.id} />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Состав</h2>
        {tournament.participants.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
            Участников пока нет.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0f1420] text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3">Ник</th>
                  <th className="px-4 py-3">MMR при входе</th>
                  <th className="px-4 py-3">Telegram</th>
                  <th className="px-4 py-3">Статус</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {tournament.participants.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-3 text-slate-100">{entry.player.nickname}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-300">{entry.mmrSnapshot ?? "—"}</td>
                    <td className="px-4 py-3 text-slate-400">{entry.player.telegram ?? "—"}</td>
                    <td className="px-4 py-3 text-slate-400">{entry.status}</td>
                    <td className="px-4 py-3 text-right">
                      <form action={removeParticipantAction}>
                        <input type="hidden" name="participantId" value={entry.id} />
                        <input type="hidden" name="tournamentId" value={tournament.id} />
                        <ConfirmButton
                          message={`Убрать ${entry.player.nickname} из турнира? Игрок останется в базе.`}
                          className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs text-red-300 transition-colors hover:border-red-500/60 hover:bg-red-500/10"
                        >
                          Убрать
                        </ConfirmButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
