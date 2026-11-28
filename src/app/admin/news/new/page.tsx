import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { createNewsAction } from "../actions";
import { NewsForm } from "../news-form";

export const metadata: Metadata = {
  title: "Новая новость — админка 2EASY",
  robots: { index: false, follow: false },
};

export default async function NewNewsPage() {
  await requireAdmin();

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <Link href="/admin/news" className="text-sm text-slate-400 hover:text-white">
          ← Новости
        </Link>
        <h1 className="text-2xl font-bold">Новая новость</h1>
        <p className="text-sm text-slate-400">
          Сохраните черновиком, чтобы доработать позже, или опубликуйте сразу.
        </p>
      </div>

      <NewsForm
        action={createNewsAction}
        submitLabel="Сохранить"
        cancelHref="/admin/news"
      />
    </section>
  );
}
