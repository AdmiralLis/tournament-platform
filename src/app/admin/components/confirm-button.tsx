"use client";

import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  message: string;
  className?: string;
};

/** Кнопка отправки формы с подтверждением — чтобы случайно не удалить новость. */
export function ConfirmButton({ children, message, className }: Props) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

export default ConfirmButton;
