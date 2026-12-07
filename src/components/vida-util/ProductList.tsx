"use client";

import { PRODUCTS } from "@/lib/vida-util/constants";
import type { Store } from "@/lib/vida-util/types";

interface ProductListProps {
  selectedId: string;
  store: Store;
  onSelect: (id: string, baseLot: string) => void;
}

export default function ProductList({ selectedId, store, onSelect }: ProductListProps) {
  return (
    <section className="md-card overflow-hidden">
      <div
        className="px-4 py-2.5 border-b"
        style={{
          background: "var(--md-surface-container)",
          borderColor: "color-mix(in srgb, var(--md-outline-variant) 50%, transparent)",
        }}
      >
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--md-on-surface-variant)]">
          Productos ({PRODUCTS.length})
        </h2>
      </div>
      <div
        className="divide-y"
        style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 40%, transparent)" }}
      >
        {PRODUCTS.map((p) => {
          const active = p.id === selectedId;
          const count = (store.entries[p.id] || []).length;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelect(p.id, p.baseLot)}
              className={`w-full text-left px-4 py-3 transition flex flex-col gap-0.5 ${
                active
                  ? "bg-[var(--md-primary)] text-[var(--md-on-primary)]"
                  : "bg-[var(--md-surface-container-lowest)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[13.5px]">{p.name}</span>
                <span
                  className={`text-[11px] font-mono px-1.5 py-0.5 rounded ${
                    active
                      ? " exbg-white/20 text-white"
                      : "bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)]"
                  }`}
                >
                  Base + {count}
                </span>
              </div>
              <div
                className={`text-[11.5px] font-mono ${
                  active ? "text-white/80" : "text-[var(--md-on-surface-variant)]"
                }`}
              >
                Lote: {p.baseLot}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
