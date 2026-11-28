"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { NewsFormState } from "./actions";

type NewsValues = {
  id?: string;
  slug?: string;
  title?: string;
  excerpt?: string;
  body?: string;
  coverUrl?: string | null;
  status?: string;
  publishedAt?: Date | null;
};

type Props = {
  action: (state: NewsFormState, formData: FormData) => Promise<NewsFormState>;
  news?: NewsValues;
  submitLabel: string;
  cancelHref: string;
};

const fieldClass =
  "w-full rounded-lg border border-white/10 bg-[#0b0e14] px-3 py-2 text-sm text-slate-100 outline-none transition-colors placeholder:text-slate-600 focus:border-white/30";
const labelClass = "block space-y-1.5";
const hintClass = "text-xs text-slate-500";

/** Значение для <input type="datetime-local">: YYYY-MM-DDTHH:mm в локальном времени. */
function toDateTimeInput(date?: Date | null): string {
  if (!date) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function NewsForm({ action, news, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-5">
      {news?.id ? <input type="hidden" name="id" value={news.id} /> : null}

      {state.error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {state.error}
        </p>
      ) : null}

      <div className="space-y-5 rounded-xl border border-white/10 bg-[#0f1420] p-5">
        <label className={labelClass}>
          <span className="text-sm text-slate-300">Заголовок *</span>
          <input
            type="text"
            name="title"
            required
            defaultValue={news?.title ?? ""}
            placeholder="Итоги осеннего кубка 2EASY"
            className={fieldClass}
          />
        </label>

        <label className={labelClass}>
          <span className="text-sm text-slate-300">Адрес страницы (slug)</span>
          <input
            type="text"
            name="slug"
            defaultValue={news?.slug ?? ""}
            placeholder="itogi-osennogo-kubka"
            className={fieldClass}
          />
          <span className={hintClass}>
            Можно оставить пустым — сгенерируется из заголовка автоматически.
          </span>
        </label>

        <label className={labelClass}>
          <span className="text-sm text-slate-300">Короткое описание *</span>
          <textarea
            name="excerpt"
            required
            rows={2}
            defaultValue={news?.excerpt ?? ""}
            placeholder="Одно-два предложения для списка новостей"
            className={fieldClass}
          />
        </label>

        <label className={labelClass}>
          <span className="text-sm text-slate-300">Текст новости *</span>
          <textarea
            name="body"
            required
            rows={14}
            defaultValue={news?.body ?? ""}
            placeholder="Полный текст. Пустая строка — новый абзац."
            className={fieldClass}
          />
          <span className={hintClass}>
            Абзацы разделяются пустой строкой.
          </span>
        </label>

        <label className={labelClass}>
          <span className="text-sm text-slate-300">Обложка (ссылка)</span>
          <input
            type="text"
            name="coverUrl"
            defaultValue={news?.coverUrl ?? ""}
            placeholder="https://example.com/cover.jpg"
            className={fieldClass}
          />
          <span className={hintClass}>
            Необязательно. Пока только ссылка на картинку — загрузка файлов
            появится позже.
          </span>
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className={labelClass}>
            <span className="text-sm text-slate-300">Статус</span>
            <select
              name="status"
              defaultValue={news?.status ?? "DRAFT"}
              className={fieldClass}
            >
              <option value="DRAFT">Черновик</option>
              <option value="PUBLISHED">Опубликована</option>
            </select>
          </label>

          <label className={labelClass}>
            <span className="text-sm text-slate-300">Дата публикации</span>
            <input
              type="datetime-local"
              name="publishedAt"
              defaultValue={toDateTimeInput(news?.publishedAt)}
              className={fieldClass}
            />
            <span className={hintClass}>
              Пусто — подставится текущая дата при публикации.
            </span>
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-200 disabled:opacity-60"
        >
          {pending ? "Сохраняем…" : submitLabel}
        </button>
        <Link
          href={cancelHref}
          className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 transition-colors hover:border-white/25 hover:text-white"
        >
          Отмена
        </Link>
      </div>
    </form>
  );
}

export default NewsForm;
