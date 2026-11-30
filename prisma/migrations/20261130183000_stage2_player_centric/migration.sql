-- Миграция к игроко-центричной модели (этап 2).
--
-- Порядок безопасный для существующих данных:
--   1. старые таблицы уводятся под имена _old_*;
--   2. создаются новые таблицы с финальными именами;
--   3. данные переносятся INSERT ... SELECT;
--   4. старые таблицы удаляются.
--
-- Перенос:
--   Team + TeamMember + TournamentTeam  ->  TournamentTeam + TournamentParticipant
--   Player.discord                      ->  удаляется (в новой модели есть telegram и steamId)
--   Tournament.name                     ->  Tournament.title
--   формат SINGLE_ELIMINATION           ->  SINGLE_ELIM
--   формат DOUBLE_ELIMINATION           ->  DOUBLE_ELIM
--   Match                               ->  пересоздаётся под стадии (таблица была пустой)
--   старые роли (IGL/AWPer/...)         ->  не переносятся: это роли CS, а не позиции Dota 1..5

PRAGMA foreign_keys=OFF;

-- ============ 1. Уводим старые таблицы ============

ALTER TABLE "Tournament" RENAME TO "_old_Tournament";
ALTER TABLE "Player" RENAME TO "_old_Player";
ALTER TABLE "TournamentTeam" RENAME TO "_old_TournamentTeam";
ALTER TABLE "Match" RENAME TO "_old_Match";

-- ============ 2. Создаём новые таблицы ============

CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "displayName" TEXT,
    "role" TEXT NOT NULL DEFAULT 'ORGANIZER',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "Player" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nickname" TEXT NOT NULL,
    "displayName" TEXT,
    "realName" TEXT,
    "telegram" TEXT,
    "steamId" TEXT,
    "dotabuffUrl" TEXT,
    "mmr" INTEGER,
    "mmrUpdatedAt" DATETIME,
    "hours" INTEGER,
    "isRegistered" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "PlayerRole" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "playerId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "PlayerRole_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "PlayerRatingHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "playerId" TEXT NOT NULL,
    "mmr" INTEGER,
    "hours" INTEGER,
    "rolesJson" TEXT,
    "source" TEXT NOT NULL,
    "changedBy" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PlayerRatingHistory_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "Tournament" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "description" TEXT,
    "game" TEXT,
    "format" TEXT NOT NULL DEFAULT 'SINGLE_ELIM',
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "matchFormat" TEXT NOT NULL DEFAULT 'BO1',
    "maxTeams" INTEGER,
    "startDate" DATETIME,
    "endDate" DATETIME,
    "settings" TEXT NOT NULL DEFAULT '{}',
    "seed" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "TournamentTeam" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tournamentId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "captainId" TEXT,
    "groupId" TEXT,
    "seed" INTEGER,
    "strength" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TournamentTeam_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TournamentTeam_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "TournamentGroup" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "TournamentGroup" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tournamentId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "advanceCount" INTEGER NOT NULL DEFAULT 2,
    CONSTRAINT "TournamentGroup_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "TournamentParticipant" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tournamentId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "mmrSnapshot" INTEGER,
    "hoursSnapshot" INTEGER,
    "rolesSnapshot" TEXT,
    "seed" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "joinedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "joinedAfterStart" BOOLEAN NOT NULL DEFAULT false,
    "replacedById" TEXT,
    "teamId" TEXT,
    "groupId" TEXT,
    CONSTRAINT "TournamentParticipant_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TournamentParticipant_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TournamentParticipant_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "TournamentTeam" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "TournamentParticipant_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "TournamentGroup" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "Stage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tournamentId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "config" TEXT NOT NULL DEFAULT '{}',
    "voidedAt" DATETIME,
    "voidReason" TEXT,
    CONSTRAINT "Stage_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "Match" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tournamentId" TEXT NOT NULL,
    "stageId" TEXT NOT NULL,
    "round" INTEGER NOT NULL,
    "slot" INTEGER NOT NULL,
    "isLosers" BOOLEAN NOT NULL DEFAULT false,
    "bestOf" INTEGER NOT NULL DEFAULT 1,
    "teamAId" TEXT,
    "teamBId" TEXT,
    "slotALabel" TEXT,
    "slotBLabel" TEXT,
    "scoreA" INTEGER,
    "scoreB" INTEGER,
    "winnerId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "nextMatchId" TEXT,
    "nextMatchSlot" TEXT,
    "loserNextMatchId" TEXT,
    "manualOverride" BOOLEAN NOT NULL DEFAULT false,
    "scheduledAt" DATETIME,
    "playedAt" DATETIME,
    "editedAt" DATETIME,
    "editedBy" TEXT,
    "note" TEXT,
    CONSTRAINT "Match_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Match_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "Stage" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Match_teamAId_fkey" FOREIGN KEY ("teamAId") REFERENCES "TournamentTeam" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Match_teamBId_fkey" FOREIGN KEY ("teamBId") REFERENCES "TournamentTeam" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Match_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "TournamentTeam" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Match_nextMatchId_fkey" FOREIGN KEY ("nextMatchId") REFERENCES "Match" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Match_loserNextMatchId_fkey" FOREIGN KEY ("loserNextMatchId") REFERENCES "Match" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "Snapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tournamentId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "reason" TEXT,
    "version" INTEGER NOT NULL,
    "state" TEXT NOT NULL,
    "checksum" TEXT NOT NULL,
    "isAuto" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Snapshot_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tournamentId" TEXT,
    "actorId" TEXT,
    "actorType" TEXT NOT NULL DEFAULT 'ADMIN',
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "beforeJson" TEXT,
    "afterJson" TEXT,
    "metaJson" TEXT,
    "ip" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "TournamentAccess" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tournamentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "level" TEXT NOT NULL DEFAULT 'EDITOR',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TournamentAccess_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "Tournament" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TournamentAccess_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- ============ 3. Перенос данных ============

INSERT INTO "Player" (
    "id", "nickname", "displayName", "realName", "telegram", "steamId", "dotabuffUrl",
    "mmr", "mmrUpdatedAt", "hours", "isRegistered", "isActive", "notes", "createdAt", "updatedAt"
)
SELECT
    "id", "nickname", NULL, "realName", "telegram", NULL, NULL,
    NULL, NULL, NULL, 0, 1, NULL, "createdAt", "updatedAt"
FROM "_old_Player";

INSERT INTO "Tournament" (
    "id", "slug", "title", "subtitle", "description", "game", "format", "status",
    "matchFormat", "maxTeams", "startDate", "endDate", "settings", "seed", "version",
    "isPublic", "createdAt", "updatedAt"
)
SELECT
    "id",
    "slug",
    "name",
    NULL,
    "description",
    "game",
    CASE "format"
        WHEN 'SINGLE_ELIMINATION' THEN 'SINGLE_ELIM'
        WHEN 'DOUBLE_ELIMINATION' THEN 'DOUBLE_ELIM'
        ELSE "format"
    END,
    "status",
    "matchFormat",
    "maxTeams",
    "startDate",
    "endDate",
    '{}',
    NULL,
    1,
    1,
    "createdAt",
    "updatedAt"
FROM "_old_Tournament";

-- Команды: старая связка TournamentTeam -> Team превращается в одну сущность.
INSERT INTO "TournamentTeam" ("id", "tournamentId", "name", "captainId", "groupId", "seed", "strength", "createdAt")
SELECT
    tt."id",
    tt."tournamentId",
    t."name",
    NULL,
    NULL,
    tt."seed",
    NULL,
    tt."createdAt"
FROM "_old_TournamentTeam" tt
JOIN "Team" t ON t."id" = tt."teamId";

-- Участники: состав команд переносится с дедупликацией по паре (турнир, игрок).
INSERT INTO "TournamentParticipant" (
    "id", "tournamentId", "playerId", "mmrSnapshot", "hoursSnapshot", "rolesSnapshot",
    "seed", "status", "joinedAt", "joinedAfterStart", "replacedById", "teamId", "groupId"
)
SELECT
    lower(hex(randomblob(16))),
    tt."tournamentId",
    tm."playerId",
    NULL,
    NULL,
    NULL,
    NULL,
    'ACTIVE',
    tm."joinedAt",
    0,
    NULL,
    tt."id",
    NULL
FROM "TeamMember" tm
JOIN "Team" t ON t."id" = tm."teamId"
JOIN "_old_TournamentTeam" tt ON tt."teamId" = t."id"
WHERE tm."playerId" IS NOT NULL
GROUP BY tt."tournamentId", tm."playerId";

-- ============ 4. Удаляем старое ============

DROP TABLE "_old_Match";
DROP TABLE "_old_TournamentTeam";
DROP TABLE "_old_Tournament";
DROP TABLE "_old_Player";
DROP TABLE "TeamMember";
DROP TABLE "Team";

-- ============ 5. Индексы и уникальные ограничения ============

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

CREATE UNIQUE INDEX "Player_nickname_key" ON "Player"("nickname");
CREATE UNIQUE INDEX "Player_telegram_key" ON "Player"("telegram");
CREATE UNIQUE INDEX "Player_steamId_key" ON "Player"("steamId");
CREATE INDEX "Player_isActive_idx" ON "Player"("isActive");
CREATE INDEX "Player_mmr_idx" ON "Player"("mmr");

CREATE UNIQUE INDEX "PlayerRole_playerId_position_key" ON "PlayerRole"("playerId", "position");
CREATE INDEX "PlayerRole_position_priority_idx" ON "PlayerRole"("position", "priority");

CREATE INDEX "PlayerRatingHistory_playerId_createdAt_idx" ON "PlayerRatingHistory"("playerId", "createdAt");

CREATE UNIQUE INDEX "Tournament_slug_key" ON "Tournament"("slug");

CREATE UNIQUE INDEX "TournamentParticipant_tournamentId_playerId_key" ON "TournamentParticipant"("tournamentId", "playerId");
CREATE INDEX "TournamentParticipant_tournamentId_status_idx" ON "TournamentParticipant"("tournamentId", "status");

CREATE INDEX "TournamentTeam_tournamentId_idx" ON "TournamentTeam"("tournamentId");

CREATE UNIQUE INDEX "TournamentGroup_tournamentId_name_key" ON "TournamentGroup"("tournamentId", "name");

CREATE INDEX "Stage_tournamentId_order_idx" ON "Stage"("tournamentId", "order");

CREATE UNIQUE INDEX "Match_stageId_round_slot_isLosers_key" ON "Match"("stageId", "round", "slot", "isLosers");
CREATE INDEX "Match_tournamentId_round_idx" ON "Match"("tournamentId", "round");
CREATE INDEX "Match_stageId_round_slot_idx" ON "Match"("stageId", "round", "slot");

CREATE INDEX "Snapshot_tournamentId_createdAt_idx" ON "Snapshot"("tournamentId", "createdAt");

CREATE INDEX "AuditLog_tournamentId_createdAt_idx" ON "AuditLog"("tournamentId", "createdAt");
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");

CREATE UNIQUE INDEX "TournamentAccess_tournamentId_userId_key" ON "TournamentAccess"("tournamentId", "userId");

PRAGMA foreign_keys=ON;
