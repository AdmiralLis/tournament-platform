import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const TEAMS: { name: string; tag: string }[] = [
  { name: "Nebula Five", tag: "NBL" },
  { name: "Iron Wolves", tag: "IRW" },
  { name: "Crimson Pact", tag: "CRP" },
  { name: "Zero Gravity", tag: "ZG" },
  { name: "Silent Storm", tag: "SST" },
  { name: "Frostbyte", tag: "FRB" },
  { name: "Rogue Legion", tag: "RGL" },
  { name: "Phantom Squad", tag: "PHS" },
];

const NICK_PREFIX = ["dr", "sh", "ka", "ni", "vor", "lin", "mo", "zek"];
const NICK_SUFFIX = ["eam", "adow", "tana", "ght", "tex", "x", "rphy", "kie"];
const ROLES = ["IGL", "AWPer", "Entry", "Support", "Anchor"];

function makeNickname(teamIndex: number, slot: number) {
  return `${NICK_PREFIX[teamIndex]}${NICK_SUFFIX[slot]}${teamIndex + 1}`.toLowerCase();
}

async function main() {
  console.log("🌱 Заполняем базу тестовыми данными...");

  const teamIds: string[] = [];

  for (const [teamIndex, team] of TEAMS.entries()) {
    const createdTeam = await prisma.team.upsert({
      where: { name: team.name },
      update: {},
      create: { name: team.name, tag: team.tag },
    });
    teamIds.push(createdTeam.id);

    for (let slot = 0; slot < 5; slot++) {
      const nickname = makeNickname(teamIndex, slot);
      const player = await prisma.player.upsert({
        where: { nickname },
        update: {},
        create: {
          nickname,
          realName: `Игрок ${team.tag} #${slot + 1}`,
          discord: `${nickname}#0001`,
        },
      });

      await prisma.teamMember.upsert({
        where: { teamId_playerId: { teamId: createdTeam.id, playerId: player.id } },
        update: {},
        create: {
          teamId: createdTeam.id,
          playerId: player.id,
          role: ROLES[slot],
          isCaptain: slot === 0,
        },
      });
    }
  }

  const tournament = await prisma.tournament.upsert({
    where: { slug: "test-cup-1" },
    update: {},
    create: {
      name: "Тестовый кубок #1",
      slug: "test-cup-1",
      description: "Черновой турнир для проверки каркаса платформы.",
      game: "Counter-Strike 2",
      status: "DRAFT",
      format: "SINGLE_ELIMINATION",
      matchFormat: "BO3",
      maxTeams: 8,
      startDate: new Date("2026-12-01T18:00:00Z"),
    },
  });

  for (const [index, teamId] of teamIds.entries()) {
    await prisma.tournamentTeam.upsert({
      where: { tournamentId_teamId: { tournamentId: tournament.id, teamId } },
      update: {},
      create: {
        tournamentId: tournament.id,
        teamId,
        seed: index + 1,
        status: "REGISTERED",
      },
    });
  }

  const [players, teams, members, tTeams] = await Promise.all([
    prisma.player.count(),
    prisma.team.count(),
    prisma.teamMember.count(),
    prisma.tournamentTeam.count(),
  ]);

  console.log(`✅ Готово: игроков ${players}, команд ${teams}, составов ${members}, заявок ${tTeams}`);
  console.log(`🏆 Турнир: "${tournament.name}" (${tournament.status})`);
}

main()
  .catch((e) => {
    console.error("❌ Ошибка сида:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
