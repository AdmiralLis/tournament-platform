import { z } from "zod";

/**
 * Единственный источник правды по статусам и ролям.
 *
 * SQLite не поддерживает enum, поэтому в схеме Prisma всё лежит строками.
 * Здесь — константы для кода, union-типы для TypeScript и zod-схемы для
 * валидации входных данных. Никогда не сравнивайте строки литералами в
 * страницах и экшенах: импортируйте из этого файла.
 */

/** Турнир. */
export const TOURNAMENT_STATUS = {
  DRAFT: "DRAFT",
  REGISTRATION: "REGISTRATION",
  ONGOING: "ONGOING",
  FINISHED: "FINISHED",
  CANCELLED: "CANCELLED",
} as const;
export type TournamentStatus = (typeof TOURNAMENT_STATUS)[keyof typeof TOURNAMENT_STATUS];
export const tournamentStatusSchema = z.enum([
  "DRAFT",
  "REGISTRATION",
  "ONGOING",
  "FINISHED",
  "CANCELLED",
]);

/** Статусы, при которых турнир виден публике. */
export const PUBLIC_TOURNAMENT_STATUSES: TournamentStatus[] = [
  TOURNAMENT_STATUS.REGISTRATION,
  TOURNAMENT_STATUS.ONGOING,
  TOURNAMENT_STATUS.FINISHED,
  TOURNAMENT_STATUS.CANCELLED,
];

/** Формат проведения турнира. */
export const TOURNAMENT_FORMAT = {
  SINGLE_ELIM: "SINGLE_ELIM",
  DOUBLE_ELIM: "DOUBLE_ELIM",
  ROUND_ROBIN: "ROUND_ROBIN",
  GROUPS_PLAYOFF: "GROUPS_PLAYOFF",
  MIX_SESSION: "MIX_SESSION",
  CAPTAINS_DRAFT: "CAPTAINS_DRAFT",
} as const;
export type TournamentFormat = (typeof TOURNAMENT_FORMAT)[keyof typeof TOURNAMENT_FORMAT];
export const tournamentFormatSchema = z.enum([
  "SINGLE_ELIM",
  "DOUBLE_ELIM",
  "ROUND_ROBIN",
  "GROUPS_PLAYOFF",
  "MIX_SESSION",
  "CAPTAINS_DRAFT",
]);

/** Серия матча. */
export const MATCH_FORMAT = { BO1: "BO1", BO3: "BO3", BO5: "BO5" } as const;
export type MatchFormat = (typeof MATCH_FORMAT)[keyof typeof MATCH_FORMAT];
export const matchFormatSchema = z.enum(["BO1", "BO3", "BO5"]);

/** Статус участия игрока в турнире. */
export const PARTICIPANT_STATUS = {
  ACTIVE: "ACTIVE",
  WITHDRAWN: "WITHDRAWN",
  REPLACED: "REPLACED",
  LATE_ENTRY: "LATE_ENTRY",
  DISQUALIFIED: "DISQUALIFIED",
} as const;
export type ParticipantStatus = (typeof PARTICIPANT_STATUS)[keyof typeof PARTICIPANT_STATUS];
export const participantStatusSchema = z.enum([
  "ACTIVE",
  "WITHDRAWN",
  "REPLACED",
  "LATE_ENTRY",
  "DISQUALIFIED",
]);

/** Стадия турнира. */
export const STAGE_TYPE = {
  GROUP: "GROUP",
  SINGLE_ELIM: "SINGLE_ELIM",
  DOUBLE_ELIM: "DOUBLE_ELIM",
  ROUND_ROBIN: "ROUND_ROBIN",
} as const;
export type StageType = (typeof STAGE_TYPE)[keyof typeof STAGE_TYPE];
export const stageTypeSchema = z.enum(["GROUP", "SINGLE_ELIM", "DOUBLE_ELIM", "ROUND_ROBIN"]);

export const STAGE_STATUS = {
  PENDING: "PENDING",
  ACTIVE: "ACTIVE",
  VOID: "VOID",
  DONE: "DONE",
} as const;
export type StageStatus = (typeof STAGE_STATUS)[keyof typeof STAGE_STATUS];

/** Статус матча. */
export const MATCH_STATUS = {
  PENDING: "PENDING",
  LIVE: "LIVE",
  DONE: "DONE",
  WALKOVER: "WALKOVER",
  VOID: "VOID",
} as const;
export type MatchStatus = (typeof MATCH_STATUS)[keyof typeof MATCH_STATUS];

/** Роль пользователя в системе. */
export const USER_ROLE = {
  OWNER: "OWNER",
  ADMIN: "ADMIN",
  ORGANIZER: "ORGANIZER",
  VIEWER: "VIEWER",
} as const;
export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];
export const userRoleSchema = z.enum(["OWNER", "ADMIN", "ORGANIZER", "VIEWER"]);

/** Локальный уровень доступа к турниру. */
export const ACCESS_LEVEL = {
  OWNER: "OWNER",
  EDITOR: "EDITOR",
  SCORER: "SCORER",
  VIEWER: "VIEWER",
} as const;
export type AccessLevel = (typeof ACCESS_LEVEL)[keyof typeof ACCESS_LEVEL];

/** Причина создания снапшота. */
export const SNAPSHOT_REASON = {
  ROLLBACK: "ROLLBACK",
  SCORE_EDIT: "SCORE_EDIT",
  SHUFFLE: "SHUFFLE",
  MANUAL: "MANUAL",
  STAGE_VOID: "STAGE_VOID",
} as const;
export type SnapshotReason = (typeof SNAPSHOT_REASON)[keyof typeof SNAPSHOT_REASON];

/** Источник изменения рейтинга игрока. */
export const RATING_SOURCE = { MANUAL: "MANUAL", IMPORT: "IMPORT", LINKED: "LINKED" } as const;
export type RatingSource = (typeof RATING_SOURCE)[keyof typeof RATING_SOURCE];

/** Что именно изменилось — для журнала действий. */
export const AUDIT_ENTITY = {
  MATCH: "MATCH",
  PARTICIPANT: "PARTICIPANT",
  TEAM: "TEAM",
  STAGE: "STAGE",
  SHUFFLE: "SHUFFLE",
  TOURNAMENT: "TOURNAMENT",
} as const;
export type AuditEntity = (typeof AUDIT_ENTITY)[keyof typeof AUDIT_ENTITY];

export const AUDIT_ACTION = {
  PARTICIPANT_ADDED: "PARTICIPANT_ADDED",
  PARTICIPANT_REMOVED: "PARTICIPANT_REMOVED",
  PLAYER_CREATED: "PLAYER_CREATED",
  PLAYER_UPDATED: "PLAYER_UPDATED",
  SHUFFLE_APPLIED: "SHUFFLE_APPLIED",
  MATCH_SCORE_UPDATED: "MATCH_SCORE_UPDATED",
  STAGE_VOIDED: "STAGE_VOIDED",
  SNAPSHOT_RESTORE: "SNAPSHOT_RESTORE",
  TOURNAMENT_STATUS_CHANGED: "TOURNAMENT_STATUS_CHANGED",
} as const;
export type AuditAction = (typeof AUDIT_ACTION)[keyof typeof AUDIT_ACTION];

/** Позиции в Dota: 1 — carry, 2 — mid, 3 — offlane, 4 — support, 5 — hard support. */
export const POSITIONS = [1, 2, 3, 4, 5] as const;
export type Position = (typeof POSITIONS)[number];

export const POSITION_LABELS: Record<number, string> = {
  1: "Керри (1)",
  2: "Мидер (2)",
  3: "Оффлейнер (3)",
  4: "Саппорт (4)",
  5: "Фулл-саппорт (5)",
};

export function positionLabel(position: number): string {
  return POSITION_LABELS[position] ?? `Позиция ${position}`;
}

// ---------- Человекочитаемые подписи ----------

export const TOURNAMENT_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Черновик",
  REGISTRATION: "Регистрация открыта",
  ONGOING: "Идёт сейчас",
  FINISHED: "Завершён",
  CANCELLED: "Отменён",
  ACTIVE: "Идёт сейчас", // историческое значение из первой версии схемы
};

export const TOURNAMENT_FORMAT_LABELS: Record<string, string> = {
  SINGLE_ELIM: "Single Elimination",
  DOUBLE_ELIM: "Double Elimination",
  ROUND_ROBIN: "Round Robin",
  GROUPS_PLAYOFF: "Группы + плей-офф",
  MIX_SESSION: "Mix-сессия",
  CAPTAINS_DRAFT: "Драфт капитанов",
  // исторические значения
  SINGLE_ELIMINATION: "Single Elimination",
  DOUBLE_ELIMINATION: "Double Elimination",
};

export const PARTICIPANT_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Участвует",
  WITHDRAWN: "Снялся",
  REPLACED: "Заменён",
  LATE_ENTRY: "Добавлен после старта",
  DISQUALIFIED: "Дисквалифицирован",
};

export const MATCH_STATUS_LABELS: Record<string, string> = {
  PENDING: "Ожидает",
  LIVE: "Идёт",
  DONE: "Завершён",
  WALKOVER: "Техническая победа",
  VOID: "Отменён",
};

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  PARTICIPANT_ADDED: "Добавлен участник",
  PARTICIPANT_REMOVED: "Удалён участник",
  PLAYER_CREATED: "Создан игрок",
  PLAYER_UPDATED: "Изменён игрок",
  SHUFFLE_APPLIED: "Применён шафл",
  MATCH_SCORE_UPDATED: "Изменён счёт матча",
  STAGE_VOIDED: "Отменена стадия",
  SNAPSHOT_RESTORE: "Откат к снапшоту",
  TOURNAMENT_STATUS_CHANGED: "Изменён статус турнира",
};

// ---------- Схемы валидации ----------

export const nicknameSchema = z
  .string()
  .trim()
  .min(2, "Ник должен быть не короче 2 символов")
  .max(40, "Ник должен быть не длиннее 40 символов");

/** Telegram храним без @ и в нижнем регистре — так проще сравнивать. */
export const telegramSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/^@+/, "").toLowerCase())
  .refine((value) => value === "" || /^[a-z0-9_]{4,32}$/.test(value), {
    message: "Telegram: 4–32 символа, латиница, цифры и подчёркивание",
  })
  .transform((value) => (value === "" ? null : value));

export const mmrSchema = z
  .number()
  .int("MMR должен быть целым числом")
  .min(0, "MMR не может быть отрицательным")
  .max(20000, "MMR выглядит нереально большим")
  .nullable();

export const hoursSchema = z
  .number()
  .int("Часы должны быть целым числом")
  .min(0, "Часов не может быть отрицательно")
  .max(100000, "Слишком много часов")
  .nullable();

export const scoreSchema = z
  .number()
  .int("Счёт должен быть целым числом")
  .min(0, "Счёт не может быть отрицательным")
  .max(9, "Слишком большой счёт для серии");
