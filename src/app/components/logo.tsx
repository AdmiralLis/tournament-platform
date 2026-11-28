"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

/**
 * Логотип клуба. Файл лежит в public/brand/2easy-logo.png.
 * Если файла нет — показываем текстовый «2EASY», а не пустое место и не ошибку.
 */
export function Logo({ variant = "header" }: { variant?: "header" | "footer" }) {
  const [broken, setBroken] = useState(false);

  const isHeader = variant === "header";
  const fallbackClass = isHeader
    ? "text-lg font-extrabold tracking-[0.22em] text-white"
    : "text-sm font-extrabold tracking-[0.22em] text-slate-200";

  if (broken) {
    return (
      <Link href="/" aria-label="2EASY — на главную" className={fallbackClass}>
        2EASY
      </Link>
    );
  }

  return (
    <Link href="/" aria-label="2EASY — на главную" className="inline-flex">
      <Image
        src="/brand/2easy-logo.png"
        alt="2EASY"
        width={1200}
        height={197}
        priority
        onError={() => setBroken(true)}
        className={
          isHeader ? "h-6 w-auto md:h-7" : "h-4 w-auto opacity-80 md:h-5"
        }
      />
    </Link>
  );
}
