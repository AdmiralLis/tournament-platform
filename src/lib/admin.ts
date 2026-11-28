import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, isValidSession } from "./session";

/** Залогинен ли текущий посетитель как организатор. */
export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return isValidSession(store.get(ADMIN_COOKIE)?.value);
}

/**
 * Защита страниц и server actions: без валидной сессии — редирект на вход.
 * Middleware закрывает /admin, но действия проверяют доступ ещё раз.
 */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}
