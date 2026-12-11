"use client";

import { useId, useMemo, useRef, useState } from "react";

export type ComboOption = { id: number; name: string; hint?: string };
export type ComboValue = { id: number | null; name: string };

/**
 * Dropdown yang bisa diketik untuk mencari. Jika nama tidak ada di daftar,
 * muncul pilihan "Tambah ... sebagai baru" (id = null).
 */
export function Combobox({
  options,
  value,
  onChange,
  placeholder,
  createLabel,
  allowCreate = true,
  invalid,
}: {
  options: ComboOption[];
  value: ComboValue;
  onChange: (v: ComboValue) => void;
  placeholder?: string;
  createLabel?: (name: string) => string;
  allowCreate?: boolean;
  invalid?: boolean;
}) {
  const [query, setQuery] = useState(value.name);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const listId = useId();
  const blurTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      (q ? options.filter((o) => o.name.toLowerCase().includes(q)) : options).slice(0, 50),
    [options, q],
  );
  const exact = options.find((o) => o.name.toLowerCase() === q);
  const showCreate = allowCreate && q.length > 0 && !exact;
  const total = filtered.length + (showCreate ? 1 : 0);

  const pick = (index: number) => {
    if (index < filtered.length) {
      const o = filtered[index];
      setQuery(o.name);
      onChange({ id: o.id, name: o.name });
    } else if (showCreate) {
      const name = query.trim().replace(/\s+/g, " ");
      setQuery(name);
      onChange({ id: null, name });
    }
    setOpen(false);
  };

  return (
    <div className="relative">
      <input
        className={`input ${invalid ? "border-red-400" : ""}`}
        value={query}
        placeholder={placeholder}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => {
          blurTimer.current = setTimeout(() => {
            setOpen(false);
            // Teks yang cocok persis dengan daftar langsung dipilih.
            if (exact) {
              setQuery(exact.name);
              onChange({ id: exact.id, name: exact.name });
            } else if (q && value.name.toLowerCase() !== q) {
              onChange(allowCreate ? { id: null, name: query.trim() } : value);
              if (!allowCreate) setQuery(value.name);
            } else if (!q) {
              onChange({ id: null, name: "" });
            }
          }, 150);
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setHighlight(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setHighlight((h) => Math.min(h + 1, total - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
          } else if (e.key === "Enter" && open && total > 0) {
            e.preventDefault();
            pick(highlight);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {open && total > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-stone-200 bg-white py-1 shadow-lg"
          onMouseDown={(e) => {
            e.preventDefault();
            clearTimeout(blurTimer.current);
          }}
        >
          {filtered.map((o, i) => (
            <li
              key={o.id}
              role="option"
              aria-selected={i === highlight}
              className={`flex cursor-pointer justify-between gap-2 px-3 py-2 text-sm ${
                i === highlight ? "bg-emerald-50" : ""
              }`}
              onMouseEnter={() => setHighlight(i)}
              onClick={() => pick(i)}
            >
              <span>{o.name}</span>
              {o.hint && <span className="text-stone-400">{o.hint}</span>}
            </li>
          ))}
          {showCreate && (
            <li
              role="option"
              aria-selected={highlight === filtered.length}
              className={`cursor-pointer px-3 py-2 text-sm font-medium text-emerald-700 ${
                highlight === filtered.length ? "bg-emerald-50" : ""
              }`}
              onMouseEnter={() => setHighlight(filtered.length)}
              onClick={() => pick(filtered.length)}
            >
              + {createLabel ? createLabel(query.trim()) : query.trim()}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
