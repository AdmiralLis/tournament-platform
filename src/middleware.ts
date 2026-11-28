import { NextRequest, NextResponse } from "next/server";

const REALM = 'Basic realm="Admin", charset="UTF-8"';

function unauthorized() {
  return new NextResponse("Требуется авторизация", {
    status: 401,
    headers: { "WWW-Authenticate": REALM },
  });
}

export function middleware(req: NextRequest) {
  const user = process.env.ADMIN_USER;
  const password = process.env.ADMIN_PASSWORD;

  // Если доступ не настроен — не пускаем никого (fail closed).
  if (!user || !password) {
    return new NextResponse(
      "Доступ в админку не настроен: задайте ADMIN_USER и ADMIN_PASSWORD в .env",
      { status: 500 },
    );
  }

  const header = req.headers.get("authorization");
  if (!header?.startsWith("Basic ")) return unauthorized();

  let decoded = "";
  try {
    decoded = atob(header.slice("Basic ".length));
  } catch {
    return unauthorized();
  }

  const sep = decoded.indexOf(":");
  const givenUser = sep === -1 ? "" : decoded.slice(0, sep);
  const givenPassword = sep === -1 ? "" : decoded.slice(sep + 1);

  if (givenUser !== user || givenPassword !== password) return unauthorized();

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
