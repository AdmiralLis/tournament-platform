"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_COOKIE,
  SESSION_MAX_AGE,
  checkCredentials,
  createSession,
  isAdminConfigured,
} from "@/lib/session";

export async function loginAction(formData: FormData) {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!isAdminConfigured()) {
    redirect("/admin/login?error=config");
  }

  const valid = await checkCredentials(username, password);
  if (!valid) {
    redirect("/admin/login?error=credentials");
  }

  const store = await cookies();
  store.set(ADMIN_COOKIE, await createSession(username), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_MAX_AGE,
  });

  redirect("/admin");
}

export async function logoutAction() {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
  redirect("/admin/login?out=1");
}
