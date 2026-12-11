"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function MainNav({ items, unread = 0, onDark = false }: { items: { href: string; label: string }[]; unread?: number; onDark?: boolean }) {
  const path = usePathname();
  return (
    <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Chính">
      {items.map((item) => {
        const active = item.href === "/" || item.href === "/gv" ? path === item.href : path === item.href || path.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={
              active
                ? "font-bold text-[#f8b115]"
                : onDark
                  ? "font-semibold text-white/85 transition-colors hover:text-[#f8b115]"
                  : "font-semibold text-[#142c4c] transition-colors hover:text-[#d89a08]"
            }
          >
            {item.label}
            {item.href.endsWith("thong-bao") && unread > 0 ? (
              <span className="ml-1 rounded-full bg-[#f8b115] px-1.5 text-xs font-bold text-[#142c4c]">{unread}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
