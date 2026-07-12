"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

export function ModalShell({
  open,
  onClose,
  title,
  subtitle,
  width = "max-w-3xl",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  width?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-6 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`my-auto w-full ${width} overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl`}>
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 px-5 py-4">
          <div>
            <h2 className="text-[17px] font-bold tracking-tight text-zinc-100">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-[12.5px] text-zinc-500">{subtitle}</p> : null}
          </div>
          <button onClick={onClose} className="grid size-8 shrink-0 place-items-center rounded-lg border border-zinc-700 text-zinc-400 hover:bg-zinc-900">
            <X className="size-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
