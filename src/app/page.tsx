import Link from "next/link";
import { TournamentCard } from "@/app/components/tournament-card";
import { formatDate, getPublishedNews } from "@/lib/news";
import { listPublicTournaments } from "@/lib/tournaments";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let latest: Awaited<ReturnType<typeof getPublishedNews>> = [];
  let tournaments: Awaited<ReturnType<typeof listPublicTournaments>> = [];
  try {
    [latest, tournaments] = await Promise.all([getPublishedNews(3), listPublicTournaments()]);
  } catch {
    latest = [];
    tournaments = [];
  }

  // На главной — сначала то, что актуально: активные и открытые наборы.
  // ONGOING — каноничный статус; ACTIVE — алиас для старых записей.
  const isLive = (status: string) => status === "ONGOING" || status === "ACTIVE";
  const priority = tournaments.filter((t) => isLive(t.status) || t.status === "REGISTRATION");
  const upcoming = tournaments.filter((t) => !isLive(t.status) && t.status !== "REGISTRATION" && t.status !== "FINISHED" && t.status !== "CANCELLED");
  const highlight = [...priority, ...upcoming].slice(0, 3);

  return (
    <div className="space-y-12">
      <section className="space-y-4">
        <h1 className="text-3xl font-bold">Турнирная платформа</h1>
        <p className="max-w-2xl text-slate-300">
          Турниры клуба 2EASY: заявки команд, жеребьёвка, сетка плей-офф, результаты матчей, архив и зал
          победителей.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/tournaments"
            className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm text-white transition-colors hover:border-white/30 hover:bg-white/10"
          >
            Смотреть турниры
          </Link>
          <Link
            href="/news"
            className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 transition-colors hover:border-white/25 hover:text-white"
          >
            Новости клуба
          </Link>
        </div>
      </section>

      {highlight.length > 0 ? (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-semibold">Турниры</h2>
            <Link href="/tournaments" className="text-sm text-slate-400 hover:text-white">
              Все турниры →
            </Link>
          </div>
          <ul className="space-y-4">
            {highlight.map((tournament) => (
              <TournamentCard key={tournament.id} tournament={tournament} />
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-semibold">Последние новости</h2>
          <Link href="/news" className="text-sm text-slate-400 hover:text-white">
            Все новости →
          </Link>
        </div>

        {latest.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
            Опубликованных новостей пока нет.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/news/${item.slug}`}
                  className="flex h-full flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0f1420] transition-colors hover:border-white/25"
                >
                  {item.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.coverUrl}
                      alt=""
                      loading="lazy"
                      className="h-36 w-full object-cover"
                    />
                  ) : null}
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <time className="text-xs uppercase tracking-wide text-slate-500">
                      {formatDate(item.publishedAt ?? item.createdAt)}
                    </time>
                    <h3 className="font-semibold leading-snug text-white">
                      {item.title}
                    </h3>
                    <p className="line-clamp-3 text-sm text-slate-400">
                      {item.excerpt}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
