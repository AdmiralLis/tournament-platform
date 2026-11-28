import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate, getPublishedNewsBySlug } from "@/lib/news";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const item = await getPublishedNewsBySlug(slug);
    if (!item) return { title: "Новость не найдена — 2EASY" };
    return { title: `${item.title} — 2EASY`, description: item.excerpt };
  } catch {
    return { title: "Новость — 2EASY" };
  }
}

export default async function NewsItemPage({ params }: PageProps) {
  const { slug } = await params;

  let item: Awaited<ReturnType<typeof getPublishedNewsBySlug>> = null;
  try {
    item = await getPublishedNewsBySlug(slug);
  } catch {
    item = null;
  }

  // Черновик по прямой ссылке тоже не открывается — для посетителя его не существует.
  if (!item) notFound();

  const paragraphs = item.body
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <article className="space-y-6">
      <Link href="/news" className="text-sm text-slate-400 hover:text-white">
        ← Все новости
      </Link>

      <header className="space-y-3">
        <time className="text-xs uppercase tracking-wide text-slate-500">
          {formatDate(item.publishedAt ?? item.createdAt)}
        </time>
        <h1 className="text-3xl font-bold leading-tight">{item.title}</h1>
        <p className="max-w-2xl text-lg text-slate-300">{item.excerpt}</p>
      </header>

      {item.coverUrl ? (
        // Обложка — внешний URL, поэтому обычный img без конфига домена.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.coverUrl}
          alt=""
          className="w-full rounded-xl border border-white/10 object-cover"
        />
      ) : null}

      <div className="max-w-2xl space-y-4 text-slate-300">
        {paragraphs.map((paragraph, index) => (
          <p key={index} className="whitespace-pre-line leading-relaxed">
            {paragraph}
          </p>
        ))}
      </div>
    </article>
  );
}
