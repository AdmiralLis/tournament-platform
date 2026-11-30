"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { PlayerFormState } from "./actions";
import { POSITIONS, positionLabel } from "@/lib/domain/enums";

type PlayerValues = {
  id?: string;
  nickname?: string;
  displayName?: string | null;
  realName?: string | null;
  telegram?: string | null;
  steamId?: string | null;
  dotabuffUrl?: string | null;
  mmr?: number | null;
  hours?: number | null;
  notes?: string | null;
  isRegistered?: boolean;
  isActive?: boolean;
  roles?: { position: number; priority: number }[];
};

type Props = {
  action: (state: PlayerFormState, formData: FormData) => Promise<PlayerFormState>;
  player?: PlayerValues;
  submitLabel: string;
  cancelHref: string;
};

const fieldClass =
  "w-full rounded-lg border border-white/10 bg-[#0b0e14] px-3 py-2 text-sm text-slate-100 outline-none transition-colors placeholder:text-slate-600 focus:border-white/30";
const labelClass = "block space-y-1.5";
const hintClass = "text-xs text-slate-500";

export function PlayerForm({ action, player, submitLabel, cancelHref }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const initialPrimary = player?.roles?.[0]?.position ?? 0;
  const [primary, setPrimary] = useState<number>(initialPrimary);
  const extraPositions = (player?.roles ?? []).slice(1).map((role) => role.position);

  return (
    <form action={formAction} className="space-y-5">
      {player?.id ? <input type="hidden" name="id" value={player.id} /> : null}

      {state.error ? (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {state.error}
        </p>
      ) : null}

      {state.ok ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          Изменения сохранены.
        </p>
      ) : null}

      <section className="space-y-5 rounded-xl border border-white/10 bg-[#0f1420] p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Основное</h2>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className={labelClass}>
            <span className="text-sm text-slate-300">Ник в игре *</span>
            <input
              type="text"
              name="nickname"
              required
              defaultValue={player?.nickname ?? ""}
              placeholder="shadowz"
              className={fieldClass}
            />
            <span className={hintClass}>Уникальный. По нему игрок ищется в заявках.</span>
          </label>

          <label className={labelClass}>
            <span className="text-sm text-slate-300">Отображаемое имя</span>
            <input
              type="text"
              name="displayName"
              defaultValue={player?.displayName ?? ""}
              placeholder="Алексей"
              className={fieldClass}
            />
            <span className={hintClass}>Если пусто — везде показывается ник.</span>
          </label>

          <label className={labelClass}>
            <span className="text-sm text-slate-300">Настоящее имя</span>
            <input
              type="text"
              name="realName"
              defaultValue={player?.realName ?? ""}
              className={fieldClass}
            />
          </label>

          <label className={labelClass}>
            <span className="text-sm text-slate-300">Telegram</span>
            <input
              type="text"
              name="telegram"
              defaultValue={player?.telegram ?? ""}
              placeholder="shadowz"
              className={fieldClass}
            />
            <span className={hintClass}>Без @. Только латиница, цифры и подчёркивание.</span>
          </label>
        </div>
      </section>

      <section className="space-y-5 rounded-xl border border-white/10 bg-[#0f1420] p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Статистика</h2>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className={labelClass}>
            <span className="text-sm text-slate-300">MMR</span>
            <input
              type="number"
              name="mmr"
              min={0}
              max={20000}
              step={1}
              defaultValue={player?.mmr ?? ""}
              placeholder="4500"
              className={fieldClass}
            />
            <span className={hintClass}>Пусто — «неизвестно». Изменение попадёт в историю рейтинга.</span>
          </label>

          <label className={labelClass}>
            <span className="text-sm text-slate-300">Часов в игре</span>
            <input
              type="number"
              name="hours"
              min={0}
              max={100000}
              step={1}
              defaultValue={player?.hours ?? ""}
              placeholder="2400"
              className={fieldClass}
            />
          </label>

          <label className={labelClass}>
            <span className="text-sm text-slate-300">Steam ID</span>
            <input
              type="text"
              name="steamId"
              defaultValue={player?.steamId ?? ""}
              placeholder="76561198000000000"
              className={fieldClass}
            />
            <span className={hintClass}>Уникальный, чтобы не завести дубль.</span>
          </label>

          <label className={labelClass}>
            <span className="text-sm text-slate-300">Dotabuff</span>
            <input
              type="url"
              name="dotabuffUrl"
              defaultValue={player?.dotabuffUrl ?? ""}
              placeholder="https://www.dotabuff.com/players/..."
              className={fieldClass}
            />
          </label>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-white/10 bg-[#0f1420] p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Позиции</h2>

        <label className={labelClass}>
          <span className="text-sm text-slate-300">Основная позиция</span>
          <select
            name="primaryPosition"
            value={primary || ""}
            onChange={(event) => setPrimary(Number.parseInt(event.target.value, 10) || 0)}
            className={fieldClass}
          >
            <option value="">Не указана</option>
            {POSITIONS.map((position) => (
              <option key={position} value={position}>
                {positionLabel(position)}
              </option>
            ))}
          </select>
          <span className={hintClass}>По ней игрок подбирается в команду при шафле.</span>
        </label>

        <fieldset className="space-y-2">
          <legend className="text-sm text-slate-300">Может играть также</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {POSITIONS.filter((position) => position !== primary).map((position) => (
              <label
                key={position}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-200 transition-colors hover:border-white/25"
              >
                <input
                  type="checkbox"
                  name="positions"
                  value={position}
                  defaultChecked={extraPositions.includes(position)}
                  className="size-4 accent-emerald-500"
                />
                {positionLabel(position)}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="space-y-4 rounded-xl border border-white/10 bg-[#0f1420] p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Статус и заметки</h2>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-200">
            <input
              type="checkbox"
              name="isRegistered"
              defaultChecked={player?.isRegistered ?? false}
              className="size-4 accent-emerald-500"
            />
            Зарегистрирован в клубе
          </label>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-200">
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={player?.isActive ?? true}
              className="size-4 accent-emerald-500"
            />
            Активен (доступен для заявок)
          </label>
        </div>

        <label className={labelClass}>
          <span className="text-sm text-slate-300">Заметки организатора</span>
          <textarea
            name="notes"
            rows={4}
            defaultValue={player?.notes ?? ""}
            placeholder="Договорённости, ограничения по времени, история дисциплины…"
            className={`${fieldClass} resize-y`}
          />
        </label>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-emerald-950 transition-colors hover:bg-emerald-400 disabled:opacity-60"
        >
          {pending ? "Сохраняем…" : submitLabel}
        </button>
        <Link
          href={cancelHref}
          className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 transition-colors hover:border-white/25 hover:text-white"
        >
          Отмена
        </Link>
      </div>
    </form>
  );
}
