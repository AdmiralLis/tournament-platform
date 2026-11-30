import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { POSITIONS, positionLabel } from "@/lib/domain/enums";

export const metadata: Metadata = {
  title: "Игроки — админка 2EASY",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

type SearchParams = Promise<{ q?: string; position?: string; status?: string; page?: string }>;

export default async function AdminPlayersPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();

  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const position = Number.parseInt(params.position ?? "", 10);
  const status = params.status ?? "active";
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const where = {
    ...(q
      ? {
          OR: [
            { nickname: { contains: q } },
            { displayName: { contains: q } },
            { realName: { contains: q } },
            { telegram: { contains: q } },
          ],
        }
      : {}),
    ...(Number.isInteger(position) && position >= 1 && position <= 5 ? { roles: { some: { position } } } : {}),
    ...(status === "active" ? { isActive: true } : {}),
    ...(status === "inactive" ? { isActive: false } : {}),
    ...(status === "registered" ? { isRegistered: true } : {}),
  };

  const [total, players] = await Promise.all([
    prisma.player.count({ where }),
    prisma.player.findMany({
      where,
      orderBy: [{ mmr: "desc" }, { nickname: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        roles: { orderBy: { priority: "asc" } },
        _count: { select: { participations: true } },
      },
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function pageHref(target: number) {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    if (Number.isInteger(position)) search.set("position", String(position));
    if (status !== "active") search.set("status", status);
    search.set("page", String(target));
    return `/admin/players?${search.toString()}`;
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link href="/admin" className="text-sm text-slate-400 transition-colors hover:text-white">
            ← Админка
          </Link>
          <h1 className="text-2xl font-bold">Игроки</h1>
          <p className="text-sm text-slate-400">
            Картотека клуба. Найдено: {total}. На странице до {PAGE_SIZE}.
          </p>
        </div>

        <Link
          href="/admin/players/new"
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-emerald-950 transition-colors hover:bg-emerald-400"
        >
          + Добавить игрока
        </Link>
      </div>

      <form
        method="get"
        className="flex flex-wrap items-end gap-3 rounded-xl border border-white/10 bg-[#0f1420] p-4"
      >
        <label className="min-w-[220px] flex-1 space-y-1.5">
          <span className="text-xs uppercase tracking-wide text-slate-500">Поиск</span>
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="ник, имя, Telegram"
            className="w-full rounded-lg border border-white/10 bg-[#0b0e14] px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-white/30"
          />
        </label>

        <label className="space-y-1.5">
          <span className="text-xs uppercase tracking-wide text-slate-500">Позиция</span>
          <select
            name="position"
            defaultValue={Number.isInteger(position) ? String(position) : ""}
            className="rounded-lg border border-white/10 bg-[#0b0e14] px-3 py-2 text-sm text-slate-100 outline-none focus:border-white/30"
          >
            <option value="">Любая</option>
            {POSITIONS.map((value) => (
              <option key={value} value={value}>
                {positionLabel(value)}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5">
          <span className="text-xs uppercase tracking-wide text-slate-500">Статус</span>
          <select
            name="status"
            defaultValue={status}
            className="rounded-lg border border-white/10 bg-[#0b0e14] px-3 py-2 text-sm text-slate-100 outline-none focus:border-white/30"
          >
            <option value="active">Активные</option>
            <option value="inactive">Архив</option>
            <option value="registered">Зарегистрированные</option>
            <option value="all">Все</option>
          </select>
        </label>

        <button
          type="submit"
          className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-200 transition-colors hover:border-white/25 hover:text-white"
        >
          Применить
        </button>

        {q || status !== "active" || Number.isInteger(position) ? (
          <Link href="/admin/players" className="text-sm text-slate-500 transition-colors hover:text-slate-300">
            Сбросить
          </Link>
        ) : null}
      </form>

      {players.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
          Ничего не найдено. Измените фильтры или добавьте первого игрока.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[820px] border-collapse text-sm">
            <thead className="bg-[#0f1420] text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Ник</th>
                <th className="px-4 py-3 font-medium">Позиции</th>
                <th className="px-4 py-3 text-right font-medium">MMR</th>
                <th className="px-4 py-3 text-right font-medium">Часы</th>
                <th className="px-4 py-3 font-medium">Telegram</th>
                <th className="px-4 py-3 text-center font-medium">Турниров</th>
                <th className="px-4 py-3 font-medium">Статус</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {players.map((player) => (
                <tr key={player.id} className="bg-[#0b0e14] transition-colors hover:bg-white/[0.03]">
                  <td className="px-4 py-3">
                    <Link href={`/admin/players/${player.id}`} className="font-medium text-white hover:underline">
                      {player.nickname}
                    </Link>
                    {player.displayName || player.realName ? (
                      <p className="text-xs text-slate-500">{player.displayName ?? player.realName}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    {player.roles.length === 0 ? (
                      <span className="text-slate-600">—</span>
                    ) : (
                      player.roles.map((role) => role.position).join(" / ")
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-200">{player.mmr ?? "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-400">{player.hours ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-400">
                    {player.telegram ? (
                      <a
                        href={`https://t.me/${player.telegram}`}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:text-white"
                      >
                        @{player.telegram}
                      </a>
                    ) : (
                      <span className="text-slate-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center tabular-nums text-slate-400">
                    {player._count.participations}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-md border px-2 py-0.5 text-xs ${
                        !player.isActive
                          ? "border-white/10 bg-white/5 text-slate-500"
                          : player.isRegistered
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                            : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                      }`}
                    >
                      {!player.isActive ? "Архив" : player.isRegistered ? "В клубе" : "Не зарегистрирован"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 ? (
        <nav className="flex items-center justify-between gap-3 text-sm">
          {page > 1 ? (
            <Link
              href={pageHref(page - 1)}
              className="rounded-lg border border-white/10 px-3 py-1.5 text-slate-300 hover:border-white/25"
            >
              ← Назад
            </Link>
          ) : (
            <span />
          )}
          <span className="text-slate-500">
            Страница {page} из {pages}
          </span>
          {page < pages ? (
            <Link
              href={pageHref(page + 1)}
              className="rounded-lg border border-white/10 px-3 py-1.5 text-slate-300 hover:border-white/25"
            >
              Вперёд →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </section>
  );
}
