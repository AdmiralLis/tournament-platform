const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh",
  з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o",
  п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts",
  ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu",
  я: "ya",
};

/** Делает читаемый адрес страницы: "Итоги турнира" -> "itogi-turnira". */
export function slugify(input: string): string {
  const transliterated = Array.from(input.toLowerCase())
    .map((char) => TRANSLIT[char] ?? char)
    .join("");

  return transliterated
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

/** Запасной вариант, если из заголовка не получилось ничего осмысленного. */
export function fallbackSlug(): string {
  return `news-${Date.now().toString(36)}`;
}
