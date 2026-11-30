import Link from "next/link";
import { TournamentCard } from "@/app/components/tournament-card";
import { listPublicTournaments } from "@/lib/tournaments";

export const dynamic = "force-dynamic";

export default async function TournamentsPage() {
  let tournaments: Awaited<ReturnType<typeof listPublicTournaments>> = [];
  try {
    tournaments = await listPublicTournaments();
  } catch {
    tournaments = [];
  }

  // ONGOING — каноничный статус «Идёт сейчас»; ACTIVE оставлен как алиас для старых записей.
  const isLive = (status: string) => status === "ONGOING" || status === "ACTIVE";
  const live = tournaments.filter((t) => isLive(t.status));
  const open = tournaments.filter((t) => t.status === "REGISTRATION");
  const upcoming = tournaments.filter((t) => t.startDate && t.startDate > new Date() && !isLive(t.status) && t.status !== "FINISHED");
  const finished = tournaments.filter((t) => t.status === "FINISHED" || t.status === "CANCELLED");

  // Турнир из набора с будущей датой не должен дублироваться в «Предстоящих».
  const upcomingOnly = upcoming.filter((t) => t.status !== "REGISTRATION");

  const sections = [
    { title: "Идут сейчас", items: live, empty: "Сейчас нет активных турниров." },
    { title: "Открыт набор", items: open, empty: "Набор в новые турниры пока не открыт." },
    { title: "Скоро", items: upcomingOnly, empty: "Анонсов будущих турниров пока нет." },
  ];

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Турниры</h1>
        <p className="max-w-2xl text-slate-300">
          Расписание турниров клуба 2EASY: открытые наборы команд, текущие сетки и итоги прошедших кубков.
        </p>
      </div>

      {tournaments.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
          Турниров пока нет. Как только администратор опубликует первый — он появится здесь.
        </p>
      ) : (
        sections
          .filter((section) => section.items.length > 0)
          .map((section) => (
            <section key={section.title} className="space-y-4">
              <h2 className="text-xl font-semibold text-white">{section.title}</h2>
              <ul className="space-y-4">
                {section.items.map((tournament) => (
                  <TournamentCard key={tournament.id} tournament={tournament} />
                ))}
              </ul>
            </section>
          ))
      )}

      {finished.length > 0 ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold text-white">Завершённые</h2>
            <Link href="/archive" className="text-sm text-slate-400 transition-colors hover:text-white">
              Весь архив →
            </Link>
          </div>
          <ul className="space-y-4">
            {finished.slice(0, 3).map((tournament) => (
              <TournamentCard key={tournament.id} tournament={tournament} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
