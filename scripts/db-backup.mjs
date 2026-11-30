#!/usr/bin/env node
/**
 * Резервная копия базы SQLite.
 *
 * Запуск:  node scripts/db-backup.mjs
 * Или:     npm run db:backup
 *
 * Скрипт на Node, а не на bash: проект разрабатывается на Windows,
 * где .sh-скрипты не запускаются без WSL или Git Bash.
 *
 * Копия кладётся в backups/dev-ГГГГММДД-ЧЧмм.db и в git не попадает.
 */
import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "prisma", "dev.db");
const backupDir = join(root, "backups");

if (!existsSync(source)) {
  console.error("❌ Не найдена база prisma/dev.db — бэкапить нечего.");
  process.exit(1);
}

mkdirSync(backupDir, { recursive: true });

const now = new Date();
const pad = (n) => String(n).padStart(2, "0");
const stamp =
  `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
  `-${pad(now.getHours())}${pad(now.getMinutes())}`;

const target = join(backupDir, `dev-${stamp}.db`);
copyFileSync(source, target);

const sizeKb = Math.round(statSync(target).size / 1024);
console.log(`✅ Бэкап создан: backups/dev-${stamp}.db (${sizeKb} КБ)`);
