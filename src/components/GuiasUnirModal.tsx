"use client";

import { X } from "lucide-react";
import { HOJA_TIPOS, type Guia, type HojaTipo } from "@/lib/guias-types";

type Props = {
  open: boolean;
  onClose: () => void;
  selectedGuias: Guia[];
  unirStep: 1 | 2 | 3;
  setUnirStep: (s: 1 | 2 | 3) => void;
  unirTipo: HojaTipo | "todo";
  initPages: (t: HojaTipo | "todo") => void;
  unirPages: Record<string, number[]>;
  togglePage: (id: string, p: number) => void;
  unirNombre: string;
  setUnirNombre: (v: string) => void;
  unirDesc: string;
  setUnirDesc: (v: string) => void;
  unirLote: string;
  setUnirLote: (v: string) => void;
  unirBusy: boolean;
  confirmarUnir: () => void;
};

export function UnirModal(p: Props) {
  if (!p.open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-5 py-4 rounded-t-3xl">
          <div className="flex justify-between">
            <div>
              <h2 className="text-[17px] font-semibold">Unir hojas</h2>
              <p className="text-[12px] text-slate-500">{p.selectedGuias.length} guías · paso {p.unirStep}/3</p>
            </div>
            <button type="button" onClick={p.onClose} className="p-1.5 rounded-full hover:bg-slate-100"><X size={18} /></button>
          </div>
          <div className="flex gap-1.5 mt-3">
            {[1, 2, 3].map((s) => (
              <div key={s} className="h-1 flex-1 rounded-full" style={{ background: s <= p.unirStep ? "var(--md-primary)" : "var(--md-surface-container)" }} />
            ))}
          </div>
        </div>
        <div className="p-5 space-y-4">
          {p.unirStep === 1 && (
            <>
              <p className="text-[13px] text-slate-500">Tipo de hoja a compilar</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {HOJA_TIPOS.map((h) => (
                  <button key={h.id} type="button" onClick={() => p.initPages(h.id)} className="text-left p-3 rounded-2xl border text-[13px]"
                    style={{ borderColor: p.unirTipo === h.id ? h.color : "var(--md-outline-variant)", background: p.unirTipo === h.id ? `${h.color}12` : "white" }}>
                    <span className="font-semibold block">{h.label}</span>
                  </button>
                ))}
                <button type="button" onClick={() => p.initPages("todo")} className="text-left p-3 rounded-2xl border text-[13px] font-semibold"
                  style={{ borderColor: p.unirTipo === "todo" ? "var(--md-primary)" : "var(--md-outline-variant)" }}>PDF completo</button>
              </div>
              <div className="flex justify-end">
                <button type="button" className="md-btn-filled !h-10 !px-5 text-[13px]" onClick={() => p.setUnirStep(2)}>Continuar</button>
              </div>
            </>
          )}
          {p.unirStep === 2 && (
            <>
              {p.selectedGuias.map((g) => {
                const n = g.totalPaginas || 8;
                const sel = new Set(p.unirPages[g.id] || []);
                return (
                  <div key={g.id} className="rounded-2xl border p-3" style={{ borderColor: "var(--md-outline-variant)" }}>
                    <p className="text-[13px] font-semibold mb-2">{g.numeroGuia} · {g.zona}{" "}
                      <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full ml-1" style={{ background: "var(--md-primary-container)" }}>{sel.size} pág.</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from({ length: n }, (_, i) => i + 1).map((pg) => (
                        <button key={pg} type="button" onClick={() => p.togglePage(g.id, pg)}
                          className="min-w-[2.4rem] h-9 rounded-lg border text-[12px] font-semibold"
                          style={{ background: sel.has(pg) ? "var(--md-primary)" : "white", color: sel.has(pg) ? "var(--md-on-primary)" : undefined }}>{pg}</button>
                      ))}
                    </div>
                  </div>
                );
              })}
              <div className="flex justify-between">
                <button type="button" className="text-[13px] font-medium" onClick={() => p.setUnirStep(1)}>Atrás</button>
                <button type="button" className="md-btn-filled !h-10 !px-5 text-[13px]" onClick={() => p.setUnirStep(3)}>Continuar</button>
              </div>
            </>
          )}
          {p.unirStep === 3 && (
            <>
              <input value={p.unirNombre} onChange={(e) => p.setUnirNombre(e.target.value)} className="md-field w-full" placeholder="Nombre del compilado *" />
              <textarea value={p.unirDesc} onChange={(e) => p.setUnirDesc(e.target.value)} rows={3} className="md-field w-full" placeholder="Observación" />
              <input value={p.unirLote} onChange={(e) => p.setUnirLote(e.target.value)} className="md-field w-full" placeholder="Lote de producción (opcional)" />
              <div className="flex justify-between">
                <button type="button" className="text-[13px] font-medium" onClick={() => p.setUnirStep(2)}>Atrás</button>
                <button type="button" disabled={p.unirBusy} className="md-btn-filled !h-10 !px-5 text-[13px]" onClick={p.confirmarUnir}>
                  {p.unirBusy ? "Generando…" : "Crear compilado"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
