"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { fallbackSlug, slugify } from "@/lib/slug";

export type NewsFormState = { error?: string };

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function isSafeCoverUrl(value: string): boolean {
  return /^https?:\/\//i.test(value) || value.startsWith("/");
}

function parseDateValue(value: string): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Подбирает свободный адрес страницы: itogi-turnira, itogi-turnira-2, ... */
async function uniqueSlug(base: string, exceptId?: string): Promise<string> {
  let candidate = base;
  let counter = 2;

  while (
    await prisma.news.findFirst({
      where: {
        slug: candidate,
        ...(exceptId ? { NOT: { id: exceptId } } : {}),
      },
      select: { id: true },
    })
  ) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }

  return candidate;
}

function readForm(formData: FormData) {
  const title = text(formData, "title");
  const excerpt = text(formData, "excerpt");
  const body = text(formData, "body");
  const coverUrl = text(formData, "coverUrl");
  const slugInput = text(formData, "slug");
  const status = text(formData, "status") === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
  const publishedAtInput = text(formData, "publishedAt");

  return { title, excerpt, body, coverUrl, slugInput, status, publishedAtInput };
}

function validate(values: ReturnType<typeof readForm>): string | null {
  if (values.title.length < 3) {
    return "Заголовок должен быть не короче 3 символов.";
  }
  if (values.excerpt.length < 3) {
    return "Короткое описание должно быть не короче 3 символов.";
  }
  if (values.body.length < 3) {
    return "Текст новости не может быть пустым.";
  }
  if (values.coverUrl && !isSafeCoverUrl(values.coverUrl)) {
    return "Ссылка на обложку должна начинаться с http://, https:// или /.";
  }
  return null;
}

export async function createNewsAction(
  _prevState: NewsFormState,
  formData: FormData,
): Promise<NewsFormState> {
  await requireAdmin();

  const values = readForm(formData);
  const error = validate(values);
  if (error) return { error };

  const base = slugify(values.slugInput || values.title) || fallbackSlug();
  const slug = await uniqueSlug(base);

  const publishedAt =
    parseDateValue(values.publishedAtInput) ??
    (values.status === "PUBLISHED" ? new Date() : null);

  await prisma.news.create({
    data: {
      title: values.title,
      excerpt: values.excerpt,
      body: values.body,
      coverUrl: values.coverUrl || null,
      status: values.status,
      slug,
      publishedAt,
    },
  });

  revalidatePath("/news");
  revalidatePath("/");
  redirect("/admin/news?ok=created");
}

export async function updateNewsAction(
  _prevState: NewsFormState,
  formData: FormData,
): Promise<NewsFormState> {
  await requireAdmin();

  const id = text(formData, "id");
  if (!id) return { error: "Не удалось определить новость." };

  const existing = await prisma.news.findUnique({ where: { id } });
  if (!existing) return { error: "Новость не найдена — возможно, её уже удалили." };

  const values = readForm(formData);
  const error = validate(values);
  if (error) return { error };

  const base = slugify(values.slugInput || values.title) || fallbackSlug();
  const slug = await uniqueSlug(base, id);

  const publishedAt =
    parseDateValue(values.publishedAtInput) ??
    (values.status === "PUBLISHED" ? (existing.publishedAt ?? new Date()) : null);

  await prisma.news.update({
    where: { id },
    data: {
      title: values.title,
      excerpt: values.excerpt,
      body: values.body,
      coverUrl: values.coverUrl || null,
      status: values.status,
      slug,
      publishedAt,
    },
  });

  revalidatePath("/news");
  revalidatePath(`/news/${slug}`);
  revalidatePath("/");
  redirect("/admin/news?ok=updated");
}

/** Быстрое переключение: опубликовать / снять с публикации. */
export async function toggleNewsStatusAction(formData: FormData) {
  await requireAdmin();

  const id = text(formData, "id");
  if (!id) redirect("/admin/news?error=missing");

  const news = await prisma.news.findUnique({ where: { id } });
  if (!news) redirect("/admin/news?error=missing");

  const nextStatus = news.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";

  await prisma.news.update({
    where: { id },
    data: {
      status: nextStatus,
      publishedAt:
        nextStatus === "PUBLISHED"
          ? (news.publishedAt ?? new Date())
          : news.publishedAt,
    },
  });

  revalidatePath("/news");
  revalidatePath(`/news/${news.slug}`);
  revalidatePath("/");
  redirect(`/admin/news?ok=${nextStatus === "PUBLISHED" ? "published" : "unpublished"}`);
}

export async function deleteNewsAction(formData: FormData) {
  await requireAdmin();

  const id = text(formData, "id");
  if (!id) redirect("/admin/news?error=missing");

  const news = await prisma.news.findUnique({ where: { id } });
  if (!news) redirect("/admin/news?error=missing");

  await prisma.news.delete({ where: { id } });

  revalidatePath("/news");
  revalidatePath(`/news/${news.slug}`);
  revalidatePath("/");
  redirect("/admin/news?ok=deleted");
}
