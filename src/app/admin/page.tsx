import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { logoutAction } from "./login/actions";

export const metadata: Metadata = {
  title: "Админка — 2EASY",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();

  let published = 0;
  let drafts = 0;
  let tournamentCount = 0;
  let publicTournaments = 0;
  let playerCount = 0;
  let activePlayers = 0;

  try {
    [published, drafts, tournamentCount, publicTournaments, playerCount, activePlayers] = await Promise.all([
      prisma.news.count({ where: { status: "PUBLISHED" } }),
      prisma.news.count({ where: { status: "DRAFT" } }),
      prisma.tournament.count(),
      prisma.tournament.count({
        where: { status: { in: ["REGISTRATION", "ONGOING", "ACTIVE", "FINISHED", "CANCELLED"] } },
      }),
      prisma.player.count(),
      prisma.player.count({ where: { isActive: true } }),
    ]);
  } catch {
    published = 0;
    drafts = 0;
    tournamentCount = 0;
    publicTournaments = 0;
    playerCount = 0;
    activePlayers = 0;
  }

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Админка</h1>
          <p className="text-sm text-slate-400">Управление содержимым сайта 2EASY.</p>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 transition-colors hover:border-white/25 hover:text-white"
          >
            Выйти
          </button>
        </form>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/admin/news"
          className="rounded-xl border border-white/10 bg-[#0f1420] p-5 transition-colors hover:border-white/25"
        >
          <h2 className="text-lg font-semibold">Новости</h2>
          <p className="mt-1 text-sm text-slate-400">
            Создание, редактирование, черновики и публикация.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Опубликовано: {published} · Черновиков: {drafts}
          </p>
        </Link>

        <Link
          href="/admin/tournaments"
          className="rounded-xl border border-white/10 bg-[#0f1420] p-5 transition-colors hover:border-white/25"
        >
          <h2 className="text-lg font-semibold">Турниры</h2>
          <p className="mt-1 text-sm text-slate-400">
            Публикация турниров: черновик, регистрация, активный, завершён.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Всего в базе: {tournamentCount} · На публике: {publicTournaments}
          </p>
        </Link>

        <Link
          href="/admin/players"
          className="rounded-xl border border-white/10 bg-[#0f1420] p-5 transition-colors hover:border-white/25"
        >
          <h2 className="text-lg font-semibold">Игроки</h2>
          <p className="mt-1 text-sm text-slate-400">
            Картотека клуба: ники, позиции, MMR, Telegram и участие в турнирах.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Всего в базе: {playerCount} · Активных: {activePlayers}
          </p>
        </Link>

        <Link
          href="/admin/settings"
          className="rounded-xl border border-white/10 bg-[#0f1420] p-5 transition-colors hover:border-white/25"
        >
          <h2 className="text-lg font-semibold">Ссылки клуба</h2>
          <p className="mt-1 text-sm text-slate-400">
            Telegram, VK и страница клуба в шапке и футере.
          </p>
          <p className="mt-3 text-xs text-slate-500">Меняются без правки кода и перезапуска.</p>
        </Link>
      </div>

      <p className="text-xs text-slate-500">
        Публичные разделы:{" "}
        <Link href="/" className="text-slate-400 hover:text-white">
          главная
        </Link>
        ,{" "}
        <Link href="/news" className="text-slate-400 hover:text-white">
          новости
        </Link>
        ,{" "}
        <Link href="/tournaments" className="text-slate-400 hover:text-white">
          турниры
        </Link>
        ,{" "}
        <Link href="/archive" className="text-slate-400 hover:text-white">
          архив
        </Link>
        ,{" "}
        <Link href="/winners" className="text-slate-400 hover:text-white">
          победители
        </Link>
        .
      </p>
    </section>
  );
}
