"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { saveClubLinkSettings } from "@/lib/settings";

/** Сохранение ссылок клуба. Пустое поле сбрасывает ссылку на значение по умолчанию. */
export async function saveSettingsAction(formData: FormData) {
  await requireAdmin();

  const result = await saveClubLinkSettings({
    telegram: String(formData.get("telegram") ?? "").trim(),
    vk: String(formData.get("vk") ?? "").trim(),
    club: String(formData.get("club") ?? "").trim(),
    clubLabel: String(formData.get("clubLabel") ?? "").trim(),
  });

  if (!result.ok) {
    redirect(`/admin/settings?error=${result.code}`);
  }

  // Ссылки живут в общем layout — обновляем всё дерево, чтобы шапка и футер перечитали настройки.
  revalidatePath("/", "layout");
  redirect("/admin/settings?ok=saved");
}
