"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";

const ALLOWED_STATUSES = ["DRAFT", "REGISTRATION", "ONGOING", "FINISHED", "CANCELLED"] as const;

/** Смена статуса турнира: DRAFT скрыт от публики, остальные видны в /tournaments и /archive. */
export async function updateTournamentStatus(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !ALLOWED_STATUSES.includes(status as (typeof ALLOWED_STATUSES)[number])) return;

  const tournament = await prisma.tournament.findUnique({ where: { id }, select: { slug: true } });
  if (!tournament) return;

  await prisma.tournament.update({ where: { id }, data: { status } });

  revalidatePath("/admin/tournaments");
  revalidatePath("/admin");
  revalidatePath("/tournaments");
  revalidatePath("/archive");
  revalidatePath("/winners");
  revalidatePath(`/tournaments/${tournament.slug}`);
}
