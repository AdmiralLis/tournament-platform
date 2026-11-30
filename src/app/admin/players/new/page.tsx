import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { createPlayerAction } from "../actions";
import { PlayerForm } from "../player-form";

export const metadata: Metadata = {
  title: "Новый игрок — админка 2EASY",
  robots: { index: false, follow: false },
};

export default async function NewPlayerPage() {
  await requireAdmin();

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <Link href="/admin/players" className="text-sm text-slate-400 transition-colors hover:text-white">
          ← Игроки
        </Link>
        <h1 className="text-2xl font-bold">Новый игрок</h1>
        <p className="text-sm text-slate-400">
          Ник обязателен. Позиции влияют на то, как игрок попадёт в команду при шафле.
        </p>
      </div>

      <PlayerForm
        action={createPlayerAction}
        submitLabel="Создать игрока"
        cancelHref="/admin/players"
        player={{ isActive: true }}
      />
    </section>
  );
}
