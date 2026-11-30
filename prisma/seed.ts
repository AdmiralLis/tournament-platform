import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Сид рассчитан на пустую базу. Если данные уже есть (например, после переноса
 * реальных турниров), скрипт ничего не трогает — только печатает счётчики.
 * Это защита от случайного `prisma db seed` на рабочей базе.
 */

const TEAM_NAMES = [
  "Nebula Five",
  "Iron Wolves",
  "Crimson Pact",
  "Zero Gravity",
  "Silent Storm",
  "Frostbyte",
  "Rogue Legion",
  "Phantom Squad",
];

const NICK_STEMS = ["volk", "kir", "zmei", "lans", "mor", "nest", "orca", "pyx", "raven", "sokol", "tih", "ural"];

async function isEmpty() {
  const [players, tournaments] = await Promise.all([prisma.player.count(), prisma.tournament.count()]);
  return players === 0 && tournaments === 0;
}

async function main() {
  if (!(await isEmpty())) {
    const [players, tournaments, teams, participants] = await Promise.all([
      prisma.player.count(),
      prisma.tournament.count(),
      prisma.tournamentTeam.count(),
      prisma.tournamentParticipant.count(),
    ]);
    console.log(
      `ℹ️  В базе уже есть данные (игроков ${players}, турниров ${tournaments}, команд ${teams}, участий ${participants}). Сид пропущен.`,
    );
    return;
  }

  console.log("🌱 База пустая — создаём демо-турнир...");

  const tournament = await prisma.tournament.create({
    data: {
      slug: "2easy-open-1",
      title: "2EASY Open #1",
      subtitle: "Первый открытый турнир клуба",
      description:
        "Демонстрационный турнир для проверки платформы: восемь команд, single elimination, серии до двух побед.",
      game: "Dota 2",
      format: "SINGLE_ELIM",
      status: "REGISTRATION",
      matchFormat: "BO3",
      maxTeams: 8,
      startDate: new Date("2026-12-12T15:00:00Z"),
      isPublic: true,
    },
  });

  // --- Команды турнира ---
  const teamIds: string[] = [];
  for (const [teamIndex, name] of TEAM_NAMES.entries()) {
    const team = await prisma.tournamentTeam.create({
      data: { tournamentId: tournament.id, name, seed: teamIndex + 1 },
    });
    teamIds.push(team.id);
  }

  // --- Составы: 5 игроков на команду, позиции 1–5 ---
  let nickIndex = 0;
  for (const [teamIndex, teamId] of teamIds.entries()) {
    for (let position = 1; position <= 5; position++) {
      const nickname = `${NICK_STEMS[nickIndex % NICK_STEMS.length]}${teamIndex + 1}${position}`;
      nickIndex++;

      const player = await prisma.player.create({
        data: {
          nickname,
          mmr: 3000 + ((teamIndex * 5 + position) % 7) * 450,
          hours: 1200 + position * 180,
          isRegistered: true,
          roles: { create: [{ position, priority: 0 }] },
        },
      });

      await prisma.tournamentParticipant.create({
        data: {
          tournamentId: tournament.id,
          playerId: player.id,
          teamId,
          seed: teamIndex * 5 + position,
          mmrSnapshot: player.mmr,
          hoursSnapshot: player.hours,
        },
      });
    }
  }

  console.log(`✅ Готово: турнир «${tournament.title}», команд ${teamIds.length}, игроков ${teamIds.length * 5}`);
  console.log("   Статус — REGISTRATION: сетка появится после жеребьёвки в админке.");
}

main()
  .catch((error) => {
    console.error("❌ Ошибка сида:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
