"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

function fold(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase();
}

export function ClassFilter({
  classes,
  value,
}: {
  classes: { id: string; code: string; name: string }[];
  value: string;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(value);
  const current = classes.find((item) => item.id === selected);
  const label = current ? `${current.code} · ${current.name}` : "Mọi lớp";
  const results = useMemo(() => {
    const needle = fold(query.trim());
    if (!needle) return classes;
    return classes.filter((item) => fold(`${item.code} ${item.name}`).includes(needle));
  }, [classes, query]);

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  function choose(id: string) {
    setSelected(id);
    setQuery("");
    setOpen(false);
    const form = rootRef.current?.closest("form");
    const input = form?.querySelector<HTMLInputElement>('input[name="lop"]');
    if (input) input.value = id;
    form?.requestSubmit();
  }

  return (
    <div ref={rootRef} className="relative min-w-72">
      <input type="hidden" name="lop" value={selected} />
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 rounded-lg border border-line bg-white px-3 py-2 text-left text-sm"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((currentOpen) => !currentOpen)}
      >
        <span className="truncate">{label}</span>
        <span aria-hidden="true" className="text-[#5c6570]">▾</span>
      </button>
      {open ? (
        <div className="absolute z-30 mt-1 w-full rounded-lg border border-line bg-white p-2 shadow-[1px_8px_18px_rgba(20,44,76,0.12)]">
          <input
            autoFocus
            className="w-full rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-[#f8b115]"
            placeholder="Tìm mã hoặc tên lớp"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Tìm lớp"
          />
          <ul id={listId} role="listbox" className="mt-2 max-h-64 overflow-y-auto">
            <li>
              <button type="button" className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-[#fff8e8]" onClick={() => choose("")}>
                Mọi lớp
              </button>
            </li>
            {results.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={item.id === selected}
                  className={`w-full rounded-md px-3 py-2 text-left text-sm hover:bg-[#fff8e8] ${item.id === selected ? "bg-[#fff8e8] font-bold" : ""}`}
                  onClick={() => choose(item.id)}
                >
                  <span className="font-bold text-[#142c4c]">{item.code}</span>
                  <span className="text-[#5c6570]"> · {item.name}</span>
                </button>
              </li>
            ))}
            {results.length === 0 ? <li className="px-3 py-2 text-sm text-muted">Không có lớp khớp.</li> : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
