/**
 * SQLite в Prisma не даёт надёжного типа Json, поэтому JSON-поля в схеме
 * хранятся строками. Эти помощники убирают повторяющийся try/catch.
 */

export function serializeJson(value: unknown): string {
  return JSON.stringify(value ?? null);
}

/** Разбор JSON с запасным значением: битые данные не должны ронять страницу. */
export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return (parsed ?? fallback) as T;
  } catch {
    return fallback;
  }
}

/** Безопасное чтение числа из строки формы. */
export function parseIntOrNull(value: FormDataEntryValue | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (text === "") return null;
  const parsed = Number.parseInt(text, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Строка формы, обрезанная по краям; пустая превращается в null. */
export function parseTextOrNull(value: FormDataEntryValue | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text === "" ? null : text;
}
