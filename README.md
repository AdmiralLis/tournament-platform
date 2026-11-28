# Турнирная платформа (этап 1 — каркас)

Next.js (App Router, TypeScript, Tailwind CSS) + Prisma + SQLite.

## Запуск

```bash
npm install                 # зависимости
npx prisma migrate dev      # применить миграции (или: npm run prisma:migrate)
npm run prisma:seed         # тестовые данные: 8 команд по 5 игроков + 1 турнир (DRAFT)
npm run dev                 # http://localhost:3000
```

Если нужно начать с чистой базы: `npm run db:reset` (сброс + миграции + сид).

## Страницы

- `/` — главная
- `/tournaments` — турниры
- `/archive` — архив
- `/winners` — победители
- `/admin` — админка (HTTP Basic Auth)

## Доступ в админку

Логин и пароль берутся из `.env`:

```
ADMIN_USER="admin"
ADMIN_PASSWORD="change-me-please"
```

`.env` и файл базы `prisma/dev.db` в Git не попадают (см. `.gitignore`).
Для нового окружения скопируйте `.env.example` в `.env` и смените пароль.

## Статус

- Этап 1 — каркас проекта готов.
- Далее — вывод турниров и команд из базы на страницы.
