import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { DEFAULT_CLUB_LINKS } from "@/lib/club-links";
import { getClubLinkSettings } from "@/lib/settings";
import { saveSettingsAction } from "./actions";

export const metadata: Metadata = {
  title: "Настройки — админка 2EASY",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const inputClass =
  "w-full rounded-lg border border-white/10 bg-[#0b0e14] px-3 py-2 text-sm text-slate-100 outline-none transition-colors placeholder:text-slate-600 focus:border-white/30";
const labelClass = "block space-y-1.5";
const hintClass = "text-xs text-slate-500";

const ERRORS: Record<string, string> = {
  url: "Ссылка должна начинаться с http:// или https:// и не содержать пробелов.",
  label: "Подпись ссылки на клуб — не длиннее 40 символов.",
};

type PageProps = {
  searchParams: Promise<{ ok?: string; error?: string }>;
};

export default async function AdminSettingsPage({ searchParams }: PageProps) {
  await requireAdmin();

  const { ok, error } = await searchParams;
  const current = await getClubLinkSettings();

  const defaults = Object.fromEntries(DEFAULT_CLUB_LINKS.map((link) => [link.id, link.href]));

  return (
    <section className="max-w-2xl space-y-6">
      <div className="space-y-1">
        <Link href="/admin" className="text-sm text-slate-400 hover:text-white">
          ← Админка
        </Link>
        <h1 className="text-2xl font-bold">Ссылки клуба</h1>
        <p className="text-sm text-slate-400">
          Показываются в шапке (иконками на широких экранах) и в футере кнопками с подписями.
          Открываются в новой вкладке.
        </p>
      </div>

      {ok === "saved" ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          Настройки сохранены.
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          {ERRORS[error] ?? "Не удалось сохранить настройки."}
        </p>
      ) : null}

      <form action={saveSettingsAction} className="space-y-5 rounded-xl border border-white/10 bg-[#0f1420] p-5">
        <label className={labelClass}>
          <span className="text-sm text-slate-300">Telegram</span>
          <input
            type="url"
            name="telegram"
            defaultValue={current.telegram}
            placeholder={defaults.telegram}
            className={inputClass}
          />
          <span className={hintClass}>Пустое поле — используется {defaults.telegram}</span>
        </label>

        <label className={labelClass}>
          <span className="text-sm text-slate-300">VK</span>
          <input
            type="url"
            name="vk"
            defaultValue={current.vk}
            placeholder={defaults.vk}
            className={inputClass}
          />
          <span className={hintClass}>Пустое поле — используется {defaults.vk}</span>
        </label>

        <label className={labelClass}>
          <span className="text-sm text-slate-300">Страница клуба (Taplink)</span>
          <input
            type="url"
            name="club"
            defaultValue={current.club}
            placeholder={defaults.club}
            className={inputClass}
          />
          <span className={hintClass}>
            Это не соцсеть, а страница с информацией о клубе. Пустое поле — используется{" "}
            {defaults.club}
          </span>
        </label>

        <label className={labelClass}>
          <span className="text-sm text-slate-300">Подпись ссылки на клуб</span>
          <input
            type="text"
            name="clubLabel"
            defaultValue={current.clubLabel}
            placeholder="О клубе"
            maxLength={40}
            className={inputClass}
          />
          <span className={hintClass}>
            Не длиннее 40 символов. На телефоне показывается короткая форма, на широком экране —
            полная.
          </span>
        </label>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-200"
          >
            Сохранить
          </button>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 transition-colors hover:border-white/25 hover:text-white"
          >
            Посмотреть на сайте
          </Link>
        </div>
      </form>
    </section>
  );
}
