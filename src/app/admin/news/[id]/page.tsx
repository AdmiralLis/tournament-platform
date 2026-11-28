import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "../../components/confirm-button";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { deleteNewsAction, updateNewsAction } from "../actions";
import { NewsForm } from "../news-form";

export const metadata: Metadata = {
  title: "Редактирование новости — админка 2EASY",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export default async function EditNewsPage({ params }: PageProps) {
  await requireAdmin();

  const { id } = await params;
  const news = await prisma.news.findUnique({ where: { id } });
  if (!news) notFound();

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/admin/news"
            className="text-sm text-slate-400 hover:text-white"
          >
            ← Новости
          </Link>
          <h1 className="text-2xl font-bold">Редактирование новости</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {news.status === "PUBLISHED" ? (
            <Link
              href={`/news/${news.slug}`}
              className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 transition-colors hover:border-white/25 hover:text-white"
            >
              Открыть на сайте
            </Link>
          ) : (
            <span className="rounded-lg border border-amber-500/30 px-3 py-2 text-sm text-amber-300">
              Черновик — на сайте не виден
            </span>
          )}

          <form action={deleteNewsAction}>
            <input type="hidden" name="id" value={news.id} />
            <ConfirmButton
              message={`Удалить новость «${news.title}»? Это действие нельзя отменить.`}
              className="rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-300 transition-colors hover:border-red-500/60 hover:bg-red-500/10"
            >
              Удалить
            </ConfirmButton>
          </form>
        </div>
      </div>

      <NewsForm
        action={updateNewsAction}
        news={news}
        submitLabel="Сохранить изменения"
        cancelHref="/admin/news"
      />
    </section>
  );
}
