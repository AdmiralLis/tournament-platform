export type ClubLink = {
  id: "telegram" | "vk" | "club";
  /** Подпись для футера и подсказок. */
  label: string;
  /** Короткая подпись, если места мало. */
  shortLabel: string;
  href: string;
  /** Что показать пользователю: соцсеть или страница клуба. */
  hint: string;
};

/**
 * Ссылки клуба по умолчанию.
 *
 * Менять их лучше в админке: /admin/settings — значения хранятся в таблице SiteSetting
 * и перекрывают то, что написано здесь. Этот файл нужен как запасной вариант:
 * если база пустая или недоступна, сайт всё равно покажет правильные ссылки,
 * а не пустые кнопки.
 *
 * Taplink — не соцсеть, а страница с информацией о клубе, поэтому подпись «О клубе».
 */
export const DEFAULT_CLUB_LINKS: ClubLink[] = [
  {
    id: "telegram",
    label: "Telegram",
    shortLabel: "Telegram",
    href: "https://t.me/TwoEasy72",
    hint: "Telegram клуба",
  },
  {
    id: "vk",
    label: "VK",
    shortLabel: "VK",
    href: "https://vk.ru/twoeasy72",
    hint: "VK клуба",
  },
  {
    id: "club",
    label: "Информация о клубе",
    shortLabel: "О клубе",
    href: "https://taplink.cc/2easy",
    hint: "Информация о клубе",
  },
];

/** Ключи в таблице SiteSetting. */
export const CLUB_LINK_KEYS = {
  telegram: "club.telegram.url",
  vk: "club.vk.url",
  club: "club.taplink.url",
  clubLabel: "club.taplink.label",
} as const;
