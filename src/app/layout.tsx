import type { Metadata } from "next";
import Link from "next/link";
import { ClubLinks } from "./components/club-links";
import { Logo } from "./components/logo";
import { getClubLinks } from "@/lib/settings";
import "./globals.css";

export const metadata: Metadata = {
  title: "2EASY — турниры клуба",
  description:
    "Киберспортивные турниры клуба 2EASY: сетки, матчи, архив, победители и новости",
};

const nav = [
  { href: "/", label: "Главная" },
  { href: "/tournaments", label: "Турниры" },
  { href: "/news", label: "Новости" },
  { href: "/archive", label: "Архив" },
  { href: "/winners", label: "Победители" },
];

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Ссылки клуба редактируются в /admin/settings; при недоступной базе вернутся значения по умолчанию.
  const clubLinks = await getClubLinks();

  return (
    <html lang="ru">
      <body className="min-h-screen">
        <header className="border-b border-white/10 bg-[#0f1420]">
          <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 sm:gap-5">
            <Logo />

            <nav className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-300">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="transition-colors hover:text-white"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <ClubLinks variant="header" links={clubLinks} />

            <Link
              href="/admin"
              className="hidden rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-400 transition-colors hover:border-white/25 hover:text-white sm:inline-flex"
            >
              Админка
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 py-10">{children}</main>

        <footer className="mt-8 border-t border-white/10 bg-[#0f1420]">
          <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <Logo variant="footer" />
              <span className="text-xs text-slate-500">
                Турниры и новости клуба
              </span>
            </div>
            <ClubLinks variant="footer" links={clubLinks} />
          </div>
          <div className="mx-auto max-w-5xl px-4 pb-6 text-xs text-slate-600">
            © 2EASY · турнирная платформа
          </div>
        </footer>
      </body>
    </html>
  );
}
