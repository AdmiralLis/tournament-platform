"use client";

import { useActionState, useEffect, useState, type ChangeEvent } from "react";
import {
  applyRosterAction,
  previewRosterAction,
  type RosterApplyState,
  type RosterPreviewState,
} from "./actions";

const ACTION_LABEL: Record<string, string> = {
  "create-player": "Будет создан",
  "add-existing": "Будет добавлен",
  skip: "Пропуск",
  error: "Ошибка",
};

const ACTION_CLASS: Record<string, string> = {
  "create-player": "text-emerald-300",
  "add-existing": "text-sky-300",
  skip: "text-slate-400",
  error: "text-red-300",
};

const inputClass =
  "w-full rounded-lg border border-white/10 bg-[#0b0e14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-white/30 focus:outline-none";
const buttonClass =
  "rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm text-white transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Массовое добавление участников: вставка текста или CSV-файла, предпросмотр,
 * и только после предпросмотра — кнопка «Добавить». Если текст поменяли после
 * предпросмотра, кнопка снова скрывается — нельзя применить то, что не смотрели.
 */
export function RosterForm({ tournamentId }: { tournamentId: string }) {
  const [text, setText] = useState("");
  const [previewedText, setPreviewedText] = useState<string | null>(null);
  const [preview, previewAction, previewPending] = useActionState<RosterPreviewState, FormData>(
    previewRosterAction,
    {},
  );
  const [applied, applyAction, applyPending] = useActionState<RosterApplyState, FormData>(
    applyRosterAction,
    {},
  );

  // После успешного добавления очищаем форму, чтобы не добавить то же дважды.
  useEffect(() => {
    if (applied.result) {
      setText("");
      setPreviewedText(null);
    }
  }, [applied.result]);

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result ?? ""));
    reader.readAsText(file, "utf-8");
  }

  const summary = preview.summary;
  const canApply = Boolean(summary) && !preview.error && previewedText === text && text.trim() !== "";

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-sm text-slate-400">
          По одной строке на игрока: <code className="text-slate-200">Ник, MMR, позиция, telegram</code>. Всё
          необязательно, кроме ника. Пример: <code className="text-slate-200">Nightshade, 5200, 4</code>
        </p>
        <textarea
          name="roster"
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={8}
          placeholder={"Nightshade, 5200, 4\ndrshadow, 4100, 1, @drshadow"}
          className={`${inputClass} font-mono`}
          form="roster-preview-form"
        />
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm text-slate-400">
            или загрузить CSV:{" "}
            <input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={handleFile} className="text-sm" />
          </label>
        </div>
      </div>

      <form id="roster-preview-form" action={previewAction} className="flex flex-wrap gap-3">
        <input type="hidden" name="tournamentId" value={tournamentId} />
        <button
          type="submit"
          className={buttonClass}
          disabled={previewPending || text.trim() === ""}
          onClick={() => setPreviewedText(text)}
        >
          {previewPending ? "Проверяем…" : "Предпросмотр"}
        </button>
      </form>

      {preview.error ? <p className="text-sm text-red-300">{preview.error}</p> : null}

      {summary ? (
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#0f1420] p-4">
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-300">
            <span>Будет создано игроков: <b className="text-emerald-300">{summary.createPlayers}</b></span>
            <span>Будет добавлено существующих: <b className="text-sky-300">{summary.addExisting}</b></span>
            <span>Пропустить: <b className="text-slate-400">{summary.skipped}</b></span>
            <span>С ошибкой: <b className="text-red-300">{summary.errors}</b></span>
          </div>

          {summary.warnings.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5 text-sm text-amber-300">
              {summary.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : null}

          <div className="max-h-96 overflow-auto rounded-lg border border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-[#0b0e14] text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-3 py-2">Стр.</th>
                  <th className="px-3 py-2">Ник</th>
                  <th className="px-3 py-2">MMR</th>
                  <th className="px-3 py-2">Позиция</th>
                  <th className="px-3 py-2">Действие</th>
                  <th className="px-3 py-2">Комментарий</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {summary.rows.map((row) => (
                  <tr key={`${row.line}-${row.nickname}`}>
                    <td className="px-3 py-2 tabular-nums text-slate-500">{row.line}</td>
                    <td className="px-3 py-2 text-slate-200">{row.nickname || "—"}</td>
                    <td className="px-3 py-2 tabular-nums text-slate-300">{row.mmr ?? "—"}</td>
                    <td className="px-3 py-2 tabular-nums text-slate-300">{row.position ?? "—"}</td>
                    <td className={`px-3 py-2 ${ACTION_CLASS[row.action] ?? ""}`}>
                      {ACTION_LABEL[row.action] ?? row.action}
                    </td>
                    <td className="px-3 py-2 text-slate-400">{row.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {canApply ? (
            <form action={applyAction} className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="tournamentId" value={tournamentId} />
              <input type="hidden" name="roster" value={text} />
              <button type="submit" className={buttonClass} disabled={applyPending}>
                {applyPending ? "Добавляем…" : `Добавить в турнир (${summary.totalPlayers})`}
              </button>
              <span className="text-xs text-slate-500">Всё сохранится одной транзакцией.</span>
            </form>
          ) : summary && previewedText !== text ? (
            <p className="text-sm text-amber-300">Текст изменился — проверьте предпросмотр ещё раз.</p>
          ) : null}
        </div>
      ) : null}

      {applied.error ? <p className="text-sm text-red-300">{applied.error}</p> : null}
      {applied.result ? (
        <p className="text-sm text-emerald-300">
          Готово: добавлено {applied.result.added}, создано новых игроков {applied.result.created}, пропущено{" "}
          {applied.result.skipped}.
        </p>
      ) : null}
    </div>
  );
}
