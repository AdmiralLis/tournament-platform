import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton } from "../components/confirm-button";
import { requireAdmin } from "@/lib/admin";
import { formatDateTime } from "@/lib/news";
import { prisma } from "@/lib/prisma";
import { deleteNewsAction, toggleNewsStatusAction } from "./actions";

export const metadata: Metadata = {
  title: "Новости — админка 2EASY",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ ok?: string; error?: string }>;
};

const SUCCESS_MESSAGES: Record<string, string> = {
  created: "Новость создана.",
  updated: "Изменения сохранены.",
  deleted: "Новость удалена.",
  published: "Новость опубликована.",
  unpublished: "Новость снята с публикации.",
};

const ERROR_MESSAGES: Record<string, string> = {
  missing: "Новость не найдена — возможно, её уже удалили.",
};

export default async function AdminNewsPage({ searchParams }: PageProps) {
  await requireAdmin();

  const { ok, error } = await searchParams;
  const successText = ok ? SUCCESS_MESSAGES[ok] : undefined;
  const errorText = error ? ERROR_MESSAGES[error] : undefined;

  let news: Awaited<ReturnType<typeof prisma.news.findMany>> = [];
  try {
    news = await prisma.news.findMany({
      orderBy: [{ createdAt: "desc" }],
    });
  } catch {
    news = [];
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link href="/admin" className="text-sm text-slate-400 hover:text-white">
            ← Админка
          </Link>
          <h1 className="text-2xl font-bold">Новости</h1>
        </div>
        <Link
          href="/admin/news/new"
          className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-200"
        >
          Новая новость
        </Link>
      </div>

      {successText ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {successText}
        </p>
      ) : null}

      {errorText ? (
        <p
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {errorText}
        </p>
      ) : null}

      {news.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
          Новостей пока нет. Создайте первую — она появится здесь черновиком.
        </p>
      ) : (
        <ul className="space-y-3">
          {news.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-white/10 bg-[#0f1420] p-4"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-white">{item.title}</h2>
                    <span
                      className={
                        item.status === "PUBLISHED"
                          ? "rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-300"
                          : "rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-300"
                      }
                    >
                      {item.status === "PUBLISHED" ? "опубликована" : "черновик"}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-sm text-slate-400">
                    {item.excerpt}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.status === "PUBLISHED"
                      ? `Публикация: ${formatDateTime(item.publishedAt)}`
                      : `Создана: ${formatDateTime(item.createdAt)}`}
                    {" · /news/"}
                    {item.slug}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <Link
                    href={`/admin/news/${item.id}`}
                    className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-white/25 hover:text-white"
                  >
                    Изменить
                  </Link>

                  <form action={toggleNewsStatusAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <button
                      type="submit"
                      className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-white/25 hover:text-white"
                    >
                      {item.status === "PUBLISHED"
                        ? "Снять с публикации"
                        : "Опубликовать"}
                    </button>
                  </form>

                  <form action={deleteNewsAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <ConfirmButton
                      message={`Удалить новость «${item.title}»? Это действие нельзя отменить.`}
                      className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs text-red-300 transition-colors hover:border-red-500/60 hover:bg-red-500/10"
                    >
                      Удалить
                    </ConfirmButton>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
