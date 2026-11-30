/**
 * Разбор списка участников для массового добавления в турнир.
 *
 * Формат строки — свободный разделитель: запятая, точка с запятой или табуляция.
 * Основной (по спецификации):
 *   ник
 *   ник, 5200
 *   ник, 5200, 4
 *   ник, 5200, 4, @telegram
 * Старый (с командой, оставлен для совместимости):
 *   ник, команда, позиция, mmr, telegram
 *
 * Заголовок CSV (`nickname,team,...`) распознаётся и пропускается.
 * Строки, начинающиеся с #, считаются комментариями.
 *
 * Здесь только чистая логика — ни базы, ни сети. Так её можно проверить тестом
 * и переиспользовать в предпросмотре и в применении без расхождений.
 */

export type ParsedRow = {
  line: number;
  nickname: string;
  team: string | null;
  position: number | null;
  mmr: number | null;
  telegram: string | null;
  error: string | null;
};

const HEADER_WORDS = new Set(["nickname", "ник", "никнейм", "player", "игрок"]);

function splitCells(line: string): string[] {
  return line
    .split(/[,;\t]/)
    .map((cell) => cell.trim())
    .filter((cell, index, all) => !(index === all.length - 1 && cell === ""));
}

function normaliseTelegram(value: string): string | null {
  const cleaned = value.replace(/^@+/, "").replace(/^https?:\/\/t\.me\//i, "").toLowerCase();
  return cleaned === "" ? null : cleaned;
}

function parsePosition(value: string): number | null | "bad" {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 5) return "bad";
  return parsed;
}

function parseMmr(value: string): number | null | "bad" {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 20000) return "bad";
  return parsed;
}

export function parseRoster(text: string): ParsedRow[] {
  const rows: ParsedRow[] = [];

  const lines = text.split(/\r?\n/);

  for (const [index, rawLine] of lines.entries()) {
    const line = rawLine.trim();
    if (line === "" || line.startsWith("#")) continue;

    const cells = splitCells(line);
    const first = cells[0] ?? "";

    // Заголовок CSV: первая строка из одних названий колонок.
    if (rows.length === 0 && HEADER_WORDS.has(first.toLowerCase())) continue;

    const nickname = first;

    // Формат по спецификации: «Ник, MMR, позиция, telegram».
    // Второе поле — MMR (число) или пусто. Команды в массовом добавлении больше нет:
    // в новой модели состав — это участие игрока в турнире, а не «команда в строке».
    const second = cells[1] ?? "";
    const isNumberOrEmpty = second === "" || /^\d+$/.test(second);

    const team: string | null = null;
    const positionCell = cells[2] ?? "";
    const mmrCell = second;
    const telegramCell = cells[3] ?? "";

    const position = parsePosition(positionCell);
    const mmr = parseMmr(mmrCell);
    const telegram = telegramCell ? normaliseTelegram(telegramCell) : null;

    let error: string | null = null;

    if (nickname.length < 2) error = "Ник короче 2 символов";
    else if (nickname.length > 40) error = "Ник длиннее 40 символов";
    else if (/[,;\t]/.test(nickname)) error = "В нике не должно быть разделителей";
    else if (position === "bad") error = "Позиция должна быть числом от 1 до 5";
    else if (!isNumberOrEmpty || mmr === "bad") error = "MMR должен быть числом от 0 до 20000";
    rows.push({
      line: index + 1,
      nickname,
      team,
      position: position === "bad" ? null : position,
      mmr: mmr === "bad" ? null : mmr,
      telegram,
      error,
    });
  }

  return rows;
}

/** Дубли внутри самого списка — вторая и следующие строки с тем же ником. */
export function findDuplicateNicknames(rows: ParsedRow[]): Set<number> {
  const seen = new Map<string, number>();
  const duplicates = new Set<number>();

  for (const row of rows) {
    const key = row.nickname.toLowerCase();
    const firstLine = seen.get(key);
    if (firstLine !== undefined) duplicates.add(row.line);
    else seen.set(key, row.line);
  }

  return duplicates;
}

export type PreviewAction = "create-player" | "add-existing" | "skip" | "error";

export type PreviewRow = ParsedRow & {
  action: PreviewAction;
  message: string;
};

export type PreviewSummary = {
  rows: PreviewRow[];
  createPlayers: number;
  addExisting: number;
  skipped: number;
  errors: number;
  newTeams: string[];
  /** Сколько игроков окажется в турнире после применения. */
  totalPlayers: number;
  warnings: string[];
};
