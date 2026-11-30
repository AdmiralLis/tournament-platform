"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { AUDIT_ACTION, AUDIT_ENTITY, PARTICIPANT_STATUS, RATING_SOURCE } from "@/lib/domain/enums";
import {
  findDuplicateNicknames,
  parseRoster,
  type PreviewRow,
  type PreviewSummary,
} from "@/lib/import-roster";

export type RosterPreviewState = { error?: string; summary?: PreviewSummary };
export type RosterApplyState = {
  error?: string;
  result?: { added: number; created: number; teamsCreated: number; skipped: number };
};

const MAX_ROWS = 500;

function readRoster(formData: FormData): string {
  return String(formData.get("roster") ?? "");
}

/**
 * Предпросмотр ничего не пишет в базу: он только сопоставляет строки списка
 * с текущим состоянием турнира, чтобы организатор увидел результат до применения.
 */
export async function previewRosterAction(
  _prev: RosterPreviewState,
  formData: FormData,
): Promise<RosterPreviewState> {
  await requireAdmin();

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const text = readRoster(formData);

  if (!tournamentId) return { error: "Не указан турнир" };
  if (text.trim() === "") return { error: "Вставьте список игроков" };

  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    include: {
      teams: { select: { name: true } },
      participants: { select: { player: { select: { nickname: true } } } },
    },
  });
  if (!tournament) return { error: "Турнир не найден" };

  const parsed = parseRoster(text);
  if (parsed.length === 0) return { error: "В списке нет ни одной строки с ником" };
  if (parsed.length > MAX_ROWS) return { error: `Слишком много строк: ${parsed.length}. Максимум ${MAX_ROWS}.` };

  const duplicates = findDuplicateNicknames(parsed);

  const existingPlayers = await prisma.player.findMany({
    where: { nickname: { in: parsed.map((row) => row.nickname) } },
    select: { nickname: true },
  });
  const knownNicknames = new Set(existingPlayers.map((player) => player.nickname.toLowerCase()));
  const inTournament = new Set(tournament.participants.map((entry) => entry.player.nickname.toLowerCase()));
  const existingTeams = new Set(tournament.teams.map((team) => team.name.toLowerCase()));

  const rows: PreviewRow[] = [];
  const newTeams = new Set<string>();
  let createPlayers = 0;
  let addExisting = 0;
  let skipped = 0;
  let errors = 0;

  for (const row of parsed) {
    const lower = row.nickname.toLowerCase();

    if (row.error) {
      rows.push({ ...row, action: "error", message: row.error });
      errors += 1;
      continue;
    }

    if (duplicates.has(row.line)) {
      rows.push({ ...row, action: "skip", message: "Дубль в списке — строка пропущена" });
      skipped += 1;
      continue;
    }

    if (inTournament.has(lower)) {
      rows.push({ ...row, action: "skip", message: "Уже участвует в этом турнире" });
      skipped += 1;
      continue;
    }

    if (row.team && !existingTeams.has(row.team.toLowerCase())) {
      newTeams.add(row.team);
    }

    if (knownNicknames.has(lower)) {
      rows.push({ ...row, action: "add-existing", message: "Игрок есть в базе — добавим в турнир" });
      addExisting += 1;
    } else {
      rows.push({ ...row, action: "create-player", message: "Новый игрок — создадим карточку" });
      createPlayers += 1;
    }
  }

  const totalPlayers = tournament.participants.length + createPlayers + addExisting;
  const warnings: string[] = [];

  if (tournament.maxTeams) {
    const totalTeams = existingTeams.size + newTeams.size;
    if (totalTeams > tournament.maxTeams) {
      warnings.push(
        `Команд получится ${totalTeams}, а лимит турнира — ${tournament.maxTeams}. Проверьте состав.`,
      );
    }
  }

  if (tournament.status === "ONGOING" || tournament.status === "ACTIVE") {
    warnings.push("Турнир уже идёт: игроки будут отмечены как добавленные после старта.");
  }

  return {
    summary: {
      rows,
      createPlayers,
      addExisting,
      skipped,
      errors,
      newTeams: [...newTeams],
      totalPlayers,
      warnings,
    },
  };
}

/** Применение: всё в одной транзакции, чтобы не оставить полу-заполненный турнир. */
export async function applyRosterAction(
  _prev: RosterApplyState,
  formData: FormData,
): Promise<RosterApplyState> {
  await requireAdmin();

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const text = readRoster(formData);

  if (!tournamentId) return { error: "Не указан турнир" };
  if (text.trim() === "") return { error: "Пустой список" };

  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    select: { id: true, slug: true, status: true },
  });
  if (!tournament) return { error: "Турнир не найден" };

  const parsed = parseRoster(text);
  if (parsed.length === 0) return { error: "В списке нет ни одной строки с ником" };
  if (parsed.length > MAX_ROWS) return { error: `Слишком много строк: максимум ${MAX_ROWS}` };

  const duplicates = findDuplicateNicknames(parsed);
  const clean = parsed.filter((row) => !row.error && !duplicates.has(row.line));

  if (clean.length === 0) return { error: "Нет ни одной корректной строки для добавления" };

  const afterStart = tournament.status === "ONGOING" || tournament.status === "ACTIVE";
  const nicknames = clean.map((row) => row.nickname);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const teamRows = await tx.tournamentTeam.findMany({
        where: { tournamentId },
        select: { id: true, name: true },
      });
      const teamByName = new Map(teamRows.map((team) => [team.name.toLowerCase(), team.id]));

      const playerRows = await tx.player.findMany({
        where: { nickname: { in: nicknames } },
        select: { id: true, nickname: true, mmr: true, hours: true },
      });
      const playerByNick = new Map(playerRows.map((player) => [player.nickname.toLowerCase(), player]));

      const participantRows = await tx.tournamentParticipant.findMany({
        where: { tournamentId },
        select: { playerId: true, seed: true },
      });
      const taken = new Set(participantRows.map((entry) => entry.playerId));
      let nextSeed = participantRows.reduce((max, entry) => Math.max(max, entry.seed ?? 0), 0) + 1;

      let created = 0;
      let added = 0;
      let teamsCreated = 0;
      let skipped = 0;

      for (const row of clean) {
        const lower = row.nickname.toLowerCase();

        let player = playerByNick.get(lower);
        if (!player) {
          const fresh = await tx.player.create({
            data: {
              nickname: row.nickname,
              telegram: row.telegram,
              mmr: row.mmr,
              isRegistered: false,
              roles: row.position ? { create: [{ position: row.position, priority: 0 }] } : undefined,
              mmrHistory: row.mmr
                ? { create: { mmr: row.mmr, source: RATING_SOURCE.IMPORT } }
                : undefined,
            },
            select: { id: true, nickname: true, mmr: true, hours: true },
          });
          playerByNick.set(lower, fresh);
          player = fresh;
          created += 1;
        }

        if (taken.has(player.id)) {
          skipped += 1;
          continue;
        }

        let teamId: string | null = null;
        if (row.team) {
          const key = row.team.toLowerCase();
          const existing = teamByName.get(key);
          if (existing) {
            teamId = existing;
          } else {
            const team = await tx.tournamentTeam.create({
              data: { tournamentId, name: row.team },
              select: { id: true },
            });
            teamByName.set(key, team.id);
            teamId = team.id;
            teamsCreated += 1;
          }
        }

        await tx.tournamentParticipant.create({
          data: {
            tournamentId,
            playerId: player.id,
            teamId,
            seed: nextSeed,
            mmrSnapshot: player.mmr ?? row.mmr,
            hoursSnapshot: player.hours,
            rolesSnapshot: row.position ? JSON.stringify([row.position]) : null,
            status: PARTICIPANT_STATUS.ACTIVE,
            joinedAfterStart: afterStart,
            joinedAt: new Date(),
          },
        });

        taken.add(player.id);
        nextSeed += 1;
        added += 1;
      }

      await tx.auditLog.create({
        data: {
          tournamentId,
          actorType: "ADMIN",
          action: AUDIT_ACTION.PARTICIPANT_ADDED,
          entityType: AUDIT_ENTITY.PARTICIPANT,
          metaJson: JSON.stringify({
            added,
            created,
            teamsCreated,
            skipped,
            source: "bulk-import",
            nicknames: clean.slice(0, 50).map((row) => row.nickname),
          }),
        },
      });

      return { added, created, teamsCreated, skipped };
    });

    revalidatePath("/admin/tournaments");
    revalidatePath(`/admin/tournaments/${tournamentId}`);
    revalidatePath("/tournaments");
    revalidatePath(`/tournaments/${tournament.slug}`);

    return { result };
  } catch (error) {
    console.error("Ошибка массового добавления участников:", error);
    return { error: "Не удалось добавить участников. Проверьте данные и попробуйте снова." };
  }
}

/** Удаление участника из турнира. Игрок остаётся в картотеке клуба. */
export async function removeParticipantAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const participantId = String(formData.get("participantId") ?? "");
  const tournamentId = String(formData.get("tournamentId") ?? "");
  if (!participantId) return;

  const participant = await prisma.tournamentParticipant.findUnique({
    where: { id: participantId },
    select: { playerId: true, tournamentId: true, player: { select: { nickname: true } } },
  });
  if (!participant) return;

  await prisma.$transaction([
    prisma.tournamentParticipant.delete({ where: { id: participantId } }),
    prisma.auditLog.create({
      data: {
        tournamentId: participant.tournamentId,
        actorType: "ADMIN",
        action: AUDIT_ACTION.PARTICIPANT_REMOVED,
        entityType: AUDIT_ENTITY.PARTICIPANT,
        entityId: participantId,
        metaJson: JSON.stringify({ nickname: participant.player.nickname }),
      },
    }),
  ]);

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/tournaments");
}
