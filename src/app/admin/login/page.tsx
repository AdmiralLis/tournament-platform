import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { isAdminConfigured } from "@/lib/session";
import { loginAction } from "./actions";

export const metadata: Metadata = {
  title: "Вход в админку — 2EASY",
  robots: { index: false, follow: false },
};

const inputClass =
  "w-full rounded-lg border border-white/10 bg-[#0b0e14] px-3 py-2 text-sm text-slate-100 outline-none transition-colors placeholder:text-slate-600 focus:border-white/30";

type PageProps = {
  searchParams: Promise<{ error?: string; out?: string }>;
};

export default async function AdminLoginPage({ searchParams }: PageProps) {
  // Уже вошли — незачем показывать форму.
  if (await isAdmin()) redirect("/admin");

  const { error, out } = await searchParams;
  const configured = isAdminConfigured();

  return (
    <section className="mx-auto max-w-sm space-y-5">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Вход для организаторов</h1>
        <p className="text-sm text-slate-400">
          Только для администраторов клуба. Публичной регистрации нет.
        </p>
      </div>

      {out ? (
        <p className="rounded-lg border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-300">
          Вы вышли из админки.
        </p>
      ) : null}

      {error === "credentials" ? (
        <p
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          Неверный логин или пароль.
        </p>
      ) : null}

      {error === "config" || !configured ? (
        <p
          role="alert"
          className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
        >
          Доступ не настроен: задайте <code>ADMIN_USER</code> и{" "}
          <code>ADMIN_PASSWORD</code> в файле <code>.env</code>.
        </p>
      ) : null}

      <form
        action={loginAction}
        className="space-y-4 rounded-xl border border-white/10 bg-[#0f1420] p-5"
      >
        <label className="block space-y-1.5">
          <span className="text-sm text-slate-300">Логин</span>
          <input
            type="text"
            name="username"
            autoComplete="username"
            required
            className={inputClass}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-sm text-slate-300">Пароль</span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            className={inputClass}
          />
        </label>

        <button
          type="submit"
          className="w-full rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-200"
        >
          Войти
        </button>
      </form>
    </section>
  );
}
