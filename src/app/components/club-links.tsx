import type { ClubLink } from "@/lib/club-links";

function Icon({ id }: { id: ClubLink["id"] }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    "aria-hidden": true as const,
    focusable: "false" as const,
  };

  if (id === "telegram") {
    return (
      <svg {...common} fill="currentColor">
        <path d="M21.9 4.3 18.8 19c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.4 12.9 1.6 11.4c-1-.3-1-1 .2-1.5L20.4 2.8c.9-.3 1.7.2 1.5 1.5Z" />
      </svg>
    );
  }

  if (id === "vk") {
    return (
      <svg
        {...common}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3.6 6.2 7.6 17.4 11.6 6.2" />
        <path d="M14.4 6.2v11.2" />
        <path d="M20.9 6.2 15.6 11.8 20.9 17.4" />
      </svg>
    );
  }

  // Клуб / Taplink — это не соцсеть, поэтому иконка «информация».
  return (
    <svg
      {...common}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 11v5.4" />
      <path d="M12 7.6h.01" />
    </svg>
  );
}

/**
 * Ссылки клуба.
 * header — компактные иконки, только на широких экранах, чтобы не ломать мобильную навигацию.
 *          На телефоне эти же ссылки живут в футере, в виде кнопок с подписями.
 * footer — полноценные кнопки с подписями, доступны на любом размере экрана.
 *
 * Ссылки приходят из layout (см. getClubLinks) — их можно менять в /admin/settings.
 */
export function ClubLinks({ variant, links }: { variant: "header" | "footer"; links: ClubLink[] }) {
  if (variant === "header") {
    return (
      <div className="hidden items-center gap-1 md:flex">
        {links.map((link) => (
          <a
            key={link.id}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            title={link.hint}
            aria-label={link.hint}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition-colors hover:border-white/25 hover:text-white"
          >
            <Icon id={link.id} />
          </a>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {links.map((link) => (
        <LinkPill key={link.id} link={link} />
      ))}
    </div>
  );
}

function LinkPill({ link }: { link: ClubLink }) {
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={link.hint}
      className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-300 transition-colors hover:border-white/25 hover:bg-white/[0.06] hover:text-white"
    >
      <span className="text-slate-400">
        <Icon id={link.id} />
      </span>
      <span className="hidden sm:inline">{link.label}</span>
      <span className="sm:hidden">{link.shortLabel}</span>
    </a>
  );
}

export default ClubLinks;
