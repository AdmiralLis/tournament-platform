# 2EASY — заметки для работы над проектом

Краткая карта проекта для тех, кто продолжает разработку. Держите этот файл в актуальном
состоянии, если меняете структуру.

## Стек

Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Prisma 6 + SQLite.

## Где что лежит

```
prisma/schema.prisma      схема базы (Player, Team, Tournament, Match, News, SiteSetting)
prisma/migrations/        миграции (только добавлять, не переписывать применённые)
prisma/seed.ts            тестовые данные: 8 команд по 5 игроков + турнир в статусе DRAFT
public/brand/2easy-logo.png  единственный файл брендинга: белый вордмарк, прозрачный фон

src/app/layout.tsx        шапка, футер, логотип, ссылки клуба (читает настройки из базы)
src/app/page.tsx          главная: турниры + последние новости
src/app/news/             публичные новости: список и /news/[slug]
src/app/tournaments/      публичные турниры: список, /tournaments/[slug] + bracket.tsx
src/app/archive/          завершённые турниры по годам
src/app/winners/          победители (финальный матч завершённого турнира)

src/app/admin/            админка; каждая страница начинается с requireAdmin()
src/app/admin/news/       CRUD новостей (форма общая для new и [id])
src/app/admin/settings/   ссылки клуба
src/app/admin/tournaments/ смена статуса турнира

src/lib/session.ts        HMAC-подписанная cookie сессии (Web Crypto, работает и в middleware)
src/lib/admin.ts          isAdmin() / requireAdmin()
src/lib/prisma.ts         синглтон Prisma-клиента
src/lib/news.ts           выборки новостей + форматирование дат
src/lib/tournaments.ts    выборки турниров, группировка сетки по раундам
src/lib/settings.ts       чтение/запись SiteSetting, ссылки клуба с фолбэком
src/lib/club-links.ts     ссылки по умолчанию + ключи настроек
src/lib/slug.ts           slug из заголовка
```

## Правила

- Ссылки клуба меняются в `/admin/settings`; `src/lib/club-links.ts` — только значения
  по умолчанию на случай пустой или недоступной базы.
- Турнирная логика (сетки, раунды, посев, статусы, статистика) не переписывается ради
  косметических задач. `Match`/`Tournament` трогаем только осознанно.
- Хранение файлов на сервере не настраиваем: обложка новости — внешний URL (`coverUrl`).
- Изменения базы — только новой миграцией (`npx prisma migrate dev --name ...`).
  Применённые миграции не редактируются, база не сбрасывается.
- Пароли и секреты — только в `.env`. В клиентские компоненты они не попадают.
- Публичные страницы читают базу в `try/catch` и показывают пустое состояние вместо 500.
- Внешние ссылки: `target="_blank"` + `rel="noopener noreferrer"`.
- Иконки — inline SVG (см. `club-links.tsx`), без эмодзи и внешних иконочных шрифтов.

## Проверка перед коммитом

```bash
npm run build
```

Сборка должна проходить без ошибок типов. Затем вручную: `/admin` без входа редиректит на
`/admin/login`, черновик новости не виден на `/news`, ссылки в шапке на мобильном не
ломают строку навигации.
