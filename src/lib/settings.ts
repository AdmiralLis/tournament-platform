import { prisma } from "./prisma";
import { CLUB_LINK_KEYS, DEFAULT_CLUB_LINKS, type ClubLink } from "./club-links";

/** Ссылки должны быть абсолютными и только http(s) — чтобы в шапку нельзя было вписать javascript:. */
export function isSafeHref(value: string): boolean {
  return /^https?:\/\/[^\s]+$/i.test(value);
}

async function readSettings(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  try {
    const rows = await prisma.siteSetting.findMany();
    for (const row of rows) map.set(row.key, row.value);
  } catch {
    // Базы нет или она ещё не мигрирована — работаем на значениях по умолчанию.
  }
  return map;
}

/**
 * Ссылки клуба для шапки и футера: значения из админки поверх дефолтных.
 * Никогда не падает — при любой проблеме возвращает DEFAULT_CLUB_LINKS.
 */
export async function getClubLinks(): Promise<ClubLink[]> {
  const settings = await readSettings();

  return DEFAULT_CLUB_LINKS.map((link) => {
    const key = CLUB_LINK_KEYS[link.id];
    const href = settings.get(key)?.trim();
    const label = link.id === "club" ? settings.get(CLUB_LINK_KEYS.clubLabel)?.trim() : undefined;

    return {
      ...link,
      href: href && isSafeHref(href) ? href : link.href,
      label: label ? label : link.label,
      // Короткая подпись для мобильной шапки — производная от основной.
      shortLabel: label ? label : link.shortLabel,
    };
  });
}

/** Значения для формы настроек: то, что реально сохранит админка. */
export async function getClubLinkSettings() {
  const settings = await readSettings();
  return {
    telegram: settings.get(CLUB_LINK_KEYS.telegram) ?? "",
    vk: settings.get(CLUB_LINK_KEYS.vk) ?? "",
    club: settings.get(CLUB_LINK_KEYS.club) ?? "",
    clubLabel: settings.get(CLUB_LINK_KEYS.clubLabel) ?? "",
  };
}

type SaveResult = { ok: true } | { ok: false; code: "url" | "label" };

/**
 * Сохраняет ссылки. Пустое поле = «вернуть значение по умолчанию» (строка удаляется),
 * поэтому организатор всегда может откатиться, не заходя в код.
 */
export async function saveClubLinkSettings(input: {
  telegram: string;
  vk: string;
  club: string;
  clubLabel: string;
}): Promise<SaveResult> {
  const urls: Array<[string, string]> = [
    [CLUB_LINK_KEYS.telegram, input.telegram],
    [CLUB_LINK_KEYS.vk, input.vk],
    [CLUB_LINK_KEYS.club, input.club],
  ];

  if (urls.some(([, value]) => value && !isSafeHref(value))) {
    return { ok: false, code: "url" };
  }

  if (input.clubLabel.length > 40) {
    return { ok: false, code: "label" };
  }

  const entries: Array<[string, string]> = [
    ...urls,
    [CLUB_LINK_KEYS.clubLabel, input.clubLabel],
  ];

  for (const [key, value] of entries) {
    if (value) {
      await prisma.siteSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
    } else {
      await prisma.siteSetting.deleteMany({ where: { key } });
    }
  }

  return { ok: true };
}
