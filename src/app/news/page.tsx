import Link from "next/link";
import { formatDate } from "@/lib/news";
import { getPublishedNews } from "@/lib/news";

// Новости меняются из админки — читаем базу на каждый запрос.
export const dynamic = "force-dynamic";

export default async function NewsListPage() {
  let news: Awaited<ReturnType<typeof getPublishedNews>> = [];
  try {
    news = await getPublishedNews();
  } catch {
    news = [];
  }

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Новости</h1>
        <p className="max-w-2xl text-slate-300">
          Анонсы турниров, итоги и всё, что происходит в клубе 2EASY.
        </p>
      </div>

      {news.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
          Опубликованных новостей пока нет.
        </p>
      ) : (
        <ul className="space-y-4">
          {news.map((item) => (
            <li
              key={item.id}
              className="overflow-hidden rounded-xl border border-white/10 bg-[#0f1420]"
            >
              <Link href={`/news/${item.slug}`} className="block p-5 transition-colors hover:bg-white/[0.03]">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-5">
                  {item.coverUrl ? (
                    // Обложка — внешний URL, поэтому обычный img без конфига домена.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.coverUrl}
                      alt=""
                      loading="lazy"
                      className="h-32 w-full shrink-0 rounded-lg object-cover sm:w-48"
                    />
                  ) : null}
                  <div className="min-w-0 space-y-2">
                    <time className="text-xs uppercase tracking-wide text-slate-500">
                      {formatDate(item.publishedAt ?? item.createdAt)}
                    </time>
                    <h2 className="text-lg font-semibold text-white">
                      {item.title}
                    </h2>
                    <p className="line-clamp-3 text-sm text-slate-400">
                      {item.excerpt}
                    </p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
