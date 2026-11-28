import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Турнирная платформа",
  description: "Киберспортивные турниры: сетки, матчи, архив и победители",
};

const nav = [
  { href: "/", label: "Главная" },
  { href: "/tournaments", label: "Турниры" },
  { href: "/archive", label: "Архив" },
  { href: "/winners", label: "Победители" },
  { href: "/admin", label: "Админка" },
];

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body className="min-h-screen">
        <header className="border-b border-white/10 bg-[#0f1420]">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-6 px-4 py-4">
            <Link href="/" className="text-lg font-bold tracking-tight">
              🏆 Турниры
            </Link>
            <nav className="flex flex-wrap gap-4 text-sm text-slate-300">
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
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 py-10">{children}</main>

        <footer className="mx-auto max-w-5xl px-4 py-8 text-xs text-slate-500">
          Турнирная платформа — демо-проект, этап 1
        </footer>
      </body>
    </html>
  );
}
