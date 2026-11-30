"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { parseTextOrNull } from "@/lib/domain/json";
import { nicknameSchema, RATING_SOURCE, telegramSchema } from "@/lib/domain/enums";
import { z } from "zod";

export type PlayerFormState = { error?: string; ok?: boolean };

const formSchema = z.object({
  nickname: nicknameSchema,
  displayName: z.string().trim().max(60).optional().nullable(),
  realName: z.string().trim().max(80).optional().nullable(),
  dotabuffUrl: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine((value) => !value || /^https?:\/\//i.test(value), {
      message: "Ссылка на Dotabuff должна начинаться с http:// или https://",
    }),
  steamId: z.string().trim().max(64).optional().nullable(),
  mmr: z.number().int().min(0).max(20000).nullable(),
  hours: z.number().int().min(0).max(100000).nullable(),
  telegram: z.string().optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
  isRegistered: z.boolean(),
  isActive: z.boolean(),
});

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function flag(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

/** Пустое поле MMR/часов — это «неизвестно», а не ноль. */
function optionalInt(formData: FormData, key: string, min: number, max: number): number | null {
  const raw = text(formData, key);
  if (raw === "") return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return Number.NaN;
  return parsed;
}

/** Позиции из чекбоксов, основной — первой. */
function readPositions(formData: FormData): { position: number; priority: number }[] {
  const primary = Number.parseInt(text(formData, "primaryPosition"), 10);
  const selected = formData
    .getAll("positions")
    .map((value) => Number.parseInt(String(value), 10))
    .filter((value) => Number.isInteger(value) && value >= 1 && value <= 5);

  const ordered: number[] = [];
  if (Number.isInteger(primary) && primary >= 1 && primary <= 5) ordered.push(primary);
  for (const position of selected) {
    if (!ordered.includes(position)) ordered.push(position);
  }

  return ordered.map((position, index) => ({ position, priority: index }));
}

function readForm(formData: FormData) {
  const mmr = optionalInt(formData, "mmr", 0, 20000);
  const hours = optionalInt(formData, "hours", 0, 100000);

  const parsed = formSchema.safeParse({
    nickname: text(formData, "nickname"),
    displayName: parseTextOrNull(formData.get("displayName")),
    realName: parseTextOrNull(formData.get("realName")),
    dotabuffUrl: parseTextOrNull(formData.get("dotabuffUrl")),
    steamId: parseTextOrNull(formData.get("steamId")),
    mmr: Number.isNaN(mmr) ? null : mmr,
    hours: Number.isNaN(hours) ? null : hours,
    telegram: text(formData, "telegram"),
    notes: parseTextOrNull(formData.get("notes")),
    isRegistered: flag(formData, "isRegistered"),
    isActive: flag(formData, "isActive"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Проверьте поля формы" } as const;
  }

  const telegram = telegramSchema.safeParse(parsed.data.telegram ?? "");
  if (!telegram.success) {
    return { error: telegram.error.issues[0]?.message ?? "Некорректный Telegram" } as const;
  }

  const explicitMmrError = Number.isNaN(mmr);
  const explicitHoursError = Number.isNaN(hours);
  if (explicitMmrError || explicitHoursError) {
    return {
      error: explicitMmrError ? "MMR: число от 0 до 20000" : "Часы: число от 0 до 100000",
    } as const;
  }

  return {
    data: {
      ...parsed.data,
      telegram: telegram.data,
      positions: readPositions(formData),
    },
  } as const;
}

function prismaMessage(error: unknown): string | null {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return null;
  if (error.code !== "P2002") return null;
  const target = Array.isArray(error.meta?.target) ? error.meta?.target.join(", ") : String(error.meta?.target ?? "");
  if (target.includes("telegram")) return "Этот Telegram уже привязан к другому игроку";
  if (target.includes("steamId")) return "Этот Steam ID уже привязан к другому игроку";
  if (target.includes("nickname")) return "Игрок с таким ником уже существует";
  return "Запись с такими уникальными полями уже существует";
}

export async function createPlayerAction(
  _prev: PlayerFormState,
  formData: FormData,
): Promise<PlayerFormState> {
  await requireAdmin();

  const parsed = readForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const { positions, ...fields } = parsed.data;

  try {
    const player = await prisma.player.create({
      data: {
        ...fields,
        roles: positions.length ? { create: positions } : undefined,
        mmrHistory: fields.mmr
          ? { create: { mmr: fields.mmr, hours: fields.hours, source: RATING_SOURCE.MANUAL } }
          : undefined,
      },
      select: { id: true },
    });

    revalidatePath("/admin/players");
    redirect(`/admin/players/${player.id}?created=1`);
  } catch (error) {
    const message = prismaMessage(error);
    if (message) return { error: message };
    throw error;
  }
}

export async function updatePlayerAction(
  _prev: PlayerFormState,
  formData: FormData,
): Promise<PlayerFormState> {
  await requireAdmin();

  const id = text(formData, "id");
  if (!id) return { error: "Не указан игрок" };

  const parsed = readForm(formData);
  if ("error" in parsed) return { error: parsed.error };

  const { positions, ...fields } = parsed.data;

  try {
    const before = await prisma.player.findUnique({
      where: { id },
      select: { mmr: true, hours: true },
    });
    if (!before) return { error: "Игрок не найден" };

    await prisma.$transaction([
      prisma.playerRole.deleteMany({ where: { playerId: id } }),
      prisma.player.update({
        where: { id },
        data: {
          ...fields,
          mmrUpdatedAt: fields.mmr === before.mmr ? undefined : new Date(),
          roles: positions.length ? { create: positions } : undefined,
        },
      }),
    ]);

    // История рейтинга — только на реальные изменения, чтобы не засорять журнал.
    if (before.mmr !== fields.mmr || before.hours !== fields.hours) {
      await prisma.playerRatingHistory.create({
        data: {
          playerId: id,
          mmr: fields.mmr,
          hours: fields.hours,
          rolesJson: positions.length ? JSON.stringify(positions.map((role) => role.position)) : null,
          source: RATING_SOURCE.MANUAL,
        },
      });
    }

    revalidatePath("/admin/players");
    revalidatePath(`/admin/players/${id}`);
    return { ok: true };
  } catch (error) {
    const message = prismaMessage(error);
    if (message) return { error: message };
    throw error;
  }
}

/**
 * Удаление без потери истории: если игрок где-то участвовал — только
 * деактивируем, иначе он останется в сетках прошлых турниров как призрак.
 */
export async function deletePlayerAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = text(formData, "id");
  if (!id) return;

  const participations = await prisma.tournamentParticipant.count({ where: { playerId: id } });

  if (participations > 0) {
    await prisma.player.update({ where: { id }, data: { isActive: false } });
    revalidatePath("/admin/players");
    redirect(`/admin/players/${id}?archived=1`);
  }

  await prisma.player.delete({ where: { id } });
  revalidatePath("/admin/players");
  redirect("/admin/players?deleted=1");
}
