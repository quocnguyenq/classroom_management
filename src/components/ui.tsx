import type { ButtonHTMLAttributes, ReactNode } from "react";
import Link from "next/link";

export const inputCls =
  "w-full rounded border border-line bg-white px-3 py-2 text-base text-ink outline-none focus:border-teal";

export function Button({
  children,
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" }) {
  const look =
    variant === "primary"
      ? "border border-teal bg-teal text-[#142c4c] hover:bg-teal-deep"
      : variant === "danger"
        ? "border border-[#c4342d] bg-[#d92916] text-white hover:bg-[#b42312]"
        : "border border-line bg-white text-ink shadow-[1px_4px_8px_rgba(20,44,76,0.06)] hover:border-teal";
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-base font-bold transition duration-200 hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-60 ${look} ${props.className ?? ""}`}
    >
      {children}
    </button>
  );
}

export function Alert({ kind = "info", children }: { kind?: "info" | "ok" | "error"; children: ReactNode }) {
  const look =
    kind === "error"
      ? "border-[#f0c2bc] bg-[#fff4f2] text-[#8a1c12]"
      : kind === "ok"
        ? "border-[#b7e0c2] bg-[#f3fbf6] text-[#146c36]"
        : "border-[#c9dbff] bg-[#f3f7ff] text-ink";
  return <div className={`rounded border px-4 py-3 text-base ${look}`}>{children}</div>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-base">
      <span className="font-bold">{label}</span>
      {children}
    </label>
  );
}

export function PageHeader({ title, lede }: { title: string; lede?: string }) {
  return (
    <header className="rise mb-8">
      <div className="mb-3 h-1 w-14 rounded-full bg-teal" />
      <h1 className="text-3xl font-bold tracking-tight text-[#142c4c] md:text-4xl">{title}</h1>
      {lede ? <p className="mt-2 max-w-2xl text-base leading-7 text-muted">{lede}</p> : null}
    </header>
  );
}

export function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="px-2 py-1">
      <div className="text-2xl font-bold tracking-tight text-ink">{value}</div>
      <div className="mt-1 text-sm text-muted">{label}</div>
    </div>
  );
}

export function ChoiceCard({ href, title, text }: { href: string; title: string; text: string }) {
  return (
    <Link href={href} className="card-lift group flex items-center justify-between gap-4 rounded-lg border border-line bg-white px-5 py-4 shadow-[1px_5px_12px_rgba(20,44,76,0.08)] hover:border-teal">
      <span>
        <span className="block text-base font-bold text-ink">{title}</span>
        <span className="mt-0.5 block text-sm text-muted">{text}</span>
      </span>
      <span aria-hidden="true" className="text-2xl leading-none text-[#9aa0a6] group-hover:text-teal">›</span>
    </Link>
  );
}
