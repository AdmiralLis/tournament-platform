import { prisma } from "./prisma";

export type NewsItem = Awaited<ReturnType<typeof getPublishedNews>>[number];

/** Опубликованные новости для публичной части. Черновики сюда не попадают. */
export async function getPublishedNews(limit?: number) {
  return prisma.news.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    ...(limit ? { take: limit } : {}),
  });
}

/** Одна опубликованная новость по адресу страницы. */
export async function getPublishedNewsBySlug(slug: string) {
  return prisma.news.findFirst({
    where: { slug, status: "PUBLISHED" },
  });
}

export function formatDate(date: Date | null | undefined): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(date: Date | null | undefined): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
