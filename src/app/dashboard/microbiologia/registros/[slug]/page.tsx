"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Search,
  Trash2,
  Eye,
  CheckCircle2,
  XCircle,
  Save,
  Microscope,
} from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import { getMicroModule, type MicroModuleDef } from "@/lib/micro-modules";
import type { MicroRow, Turno } from "@/lib/micro-types";
import { assayFromInput, assayToDisplay, emptyAssay, makeId } from "@/lib/micro-types";
import MicroLoteChart from "@/components/MicroLoteChart";

type Vista = "lista" | "nuevo" | "ver";

function loadList(key: string): MicroRow[] {
  const data = safeGetJSON<unknown>(key, []);
  if (!Array.isArray(data)) return [];
  return data.filter((item): item is MicroRow => {
    if (!item || typeof item !== "object") return false;
    const r = item as Record<string, unknown>;
    return typeof r.id === "string" && typeof r.fechaAnalisis === "string";
  });
}

function emptyForm() {
  return {
    fechaAnalisis: "",
    fechaProduccion: "",
    turno: "I" as Turno,
    parrilla: "",
    lote: "",
    rtaw: "",
    mohos: "",
    analista: "",
    observaciones: "",
    liberado: false,
  };
}

const inputCls =
  "w-full h-10 px-3 rounded-xl border border-slate-200/90 bg-white text-[13.5px] text-slate-800 placeholder:text-slate-400 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/10";

export default function MicroRegistroSlugPage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  const mod: MicroModuleDef | undefined = getMicroModule(slug);

  const [list, setList] = useState<MicroRow[]>([]);
  const [ready, setReady] = useState(false);
  const [vista, setVista] = useState<Vista>("lista");
  const [selected, setSelected] = useState<MicroRow | null>(null);
  const [q, setQ] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const storageKey = mod?.storageKey ?? "";

  useEffect(() => {
    if (!storageKey) return;
    setList(loadList(storageKey));
    setReady(true);
  }, [storageKey]);

  const filtered = useMemo(() => {
    if (!q.trim()) return list;
    const s = q.toLowerCase();
    return list.filter(
      (r) =>
        r.lote.toLowerCase().includes(s) ||
        r.parrilla.toLowerCase().includes(s) ||
        r.analista.toLowerCase().includes(s)
    );
  }, [list, q]);

  const sorted = useMemo(
    () => [...filtered].sort((a, b) => b.fechaAnalisis.localeCompare(a.fechaAnalisis) || b.createdAt.localeCompare(a.createdAt)),
    [filtered]
  );

  const lotes = useMemo(() => {
    const map = new Map<string, MicroRow[]>();
    for (const r of list) {
      const key = r.lote || "(sin lote)";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(r);
    }
    return map;
  }, [list]);

  const setF = useCallback(<K extends keyof ReturnType<typeof emptyForm>>(key: K, value: ReturnType<typeof emptyForm>[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleSave = (ev: FormEvent) => {
    ev.preventDefault();
    if (!form.fechaAnalisis || !form.lote.trim()) {
      setSaveError("Fecha de análisis y lote son obligatorios.");
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const nuevo: MicroRow = {
        id: makeId(),
        fechaAnalisis: form.fechaAnalisis,
        fechaProduccion: form.fechaProduccion,
        turno: form.turno,
        parrilla: form.parrilla.trim().slice(0, 32),
        lote: form.lote.trim().slice(0, 64),
        rtaw: assayFromInput(form.rtaw),
        mohos: assayFromInput(form.mohos),
        cTotales: emptyAssay(),
        eColi: emptyAssay(),
        enterobacterias: emptyAssay(),
        levaduras: emptyAssay(),
        sAureus: emptyAssay(),
        analista: form.analista.trim().slice(0, 80),
        liberado: form.liberado,
        liberadoPor: form.liberado ? "Sistema" : "",
        fechaLiberacion: form.liberado ? new Date().toISOString().slice(0, 10) : "",
        observaciones: form.observaciones.trim().slice(0, 1000),
        createdAt: new Date().toISOString(),
      };
      const next = [nuevo, ...list];
      const res = safeSetJSON(storageKey, next);
      if (!res.ok) {
        setSaveError(res.error || "No se pudo guardar");
        return;
      }
      setList(next);
      setForm(emptyForm());
      setVista("lista");
    } catch {
      setSaveError("Error inesperado al guardar.");
    } finally {
      setSaving(false);
    }
  };

  const toggleLiberado = useCallback(
    (id: string) => {
      setList((prev) => {
        const next = prev.map((r) => {
          if (r.id !== id) return r;
          const liberado = !r.liberado;
          return {
            ...r,
            liberado,
            liberadoPor: liberado ? "Sistema" : "",
            fechaLiberacion: liberado ? new Date().toISOString().slice(0, 10) : "",
          };
        });
        const res = safeSetJSON(storageKey, next);
        if (!res.ok) {
          alert(res.error || "No se pudo actualizar");
          return prev;
        }
        setSelected((sel) => (sel && sel.id === id ? next.find((x) => x.id === id) || sel : sel));
        return next;
      });
    },
    [storageKey]
  );

  const handleDelete = useCallback(
    (id: string) => {
      if (!confirm("¿Eliminar este registro?")) return;
      setList((prev) => {
        const next = prev.filter((r) => r.id !== id);
        const res = safeSetJSON(storageKey, next);
        if (!res.ok) {
          alert(res.error || "No se pudo eliminar");
          return prev;
        }
        setSelected((sel) => {
          if (sel && sel.id === id) {
            setVista("lista");
            return null;
          }
          return sel;
        });
        return next;
      });
    },
    [storageKey]
  );

  if (!mod) {
    return (
      <DashboardShell>
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--md-surface)" }}>
        <div className="text-center max-w-md px-4">
          <Microscope size={40} className="mx-auto mb-3 text-slate-400" />
          <h1 className="text-lg font-medium mb-2" style={{ color: "var(--md-on-surface)" }}>Módulo no encontrado</h1>
          <p className="text-sm mb-4" style={{ color: "var(--md-on-surface-variant)" }}>El registro microbiológico solicitado no existe.</p>
          <Link href="/dashboard/microbiologia/registros" className="inline-flex items-center gap-1 text-blue-600 text-sm">
            <ArrowLeft size={16} /> Volver a registros
          </Link>
        </div>
      </div>
      </DashboardShell>
    );
  }

  if (!mod.ready) {
    return (
      <DashboardShell>
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--md-surface)" }}>
        <div className="text-center max-w-md px-4">
          <Microscope size={40} className="mx-auto mb-3 text-slate-400" />
          <h1 className="text-lg font-medium mb-2" style={{ color: "var(--md-on-surface)" }}>{mod.title}</h1>
          <p className="text-sm mb-4" style={{ color: "var(--md-on-surface-variant)" }}>Este módulo estará disponible próximamente.</p>
          <Link href="/dashboard/microbiologia/registros" className="inline-flex items-center gap-1 text-blue-600 text-sm">
            <ArrowLeft size={16} /> Volver a registros
          </Link>
        </div>
      </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
    <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
      <header
        className="sticky top-0 z-10 h-[64px] flex items-center gap-2.5 px-4 sm:px-6 border-b"
        style={{
          background: "var(--md-surface-container-low)",
          borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
        }}
      >
        <Link href="/dashboard/microbiologia/registros" className="p-2 rounded-full hover:bg-[var(--md-surface-container)] shrink-0" aria-label="Volver">
          <ArrowLeft size={18} />
        </Link>
        <Microscope size={18} className="text-blue-600 shrink-0" />
        <div className="min-w-0">
          <h1 className="text-[16px] font-medium truncate" style={{ color: "var(--md-on-surface)" }}>
            {mod.title}
          </h1>
          <p className="text-[11px]" style={{ color: "var(--md-on-surface-variant)" }}>{mod.short}</p>
        </div>
        {vista === "lista" && (
          <button
            type="button"
            onClick={() => {
              setForm(emptyForm());
              setVista("nuevo");
            }}
            className="ml-auto inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-medium shrink-0"
          >
            <Plus size={15} /> Nuevo
          </button>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {vista === "lista" && (
          <>
            <div className="relative mb-4">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar lote, parrilla, analista…"
                className={`${inputCls} pl-9`}
                autoComplete="off"
              />
            </div>

            {!ready ? (
              <div className="py-20 text-center text-[13px] text-slate-400">Cargando…</div>
            ) : sorted.length === 0 ? (
              <div className="flex flex-col items-center py-14 px-4">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center mb-4">
                  <Microscope size={26} />
                </div>
                <p className="text-[15px] font-medium text-slate-800 mb-1">Sin registros en {mod.title}</p>
                <p className="text-[13px] text-slate-500 mb-6 text-center max-w-sm">{mod.description}</p>
                <button
                  type="button"
                  onClick={() => setVista("nuevo")}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-blue-600 text-white text-[13.5px] font-medium"
                >
                  <Plus size={16} /> Crear primer registro
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {sorted.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center gap-3 p-3.5 bg-white border border-slate-200/80 rounded-xl"
                  >
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Microscope size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-[13.5px] font-semibold text-slate-900 truncate">{r.lote || "Sin lote"}</p>
                        {r.liberado ? (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-emerald-700 font-medium">
                            <CheckCircle2 size={12} /> Liberado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-700 font-medium">
                            <XCircle size={12} /> Pendiente
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] text-slate-500 mt-0.5 truncate">
                        {r.fechaAnalisis} · {r.parrilla || "—"} · RTAW {assayToDisplay(r.rtaw)} · Mohos {assayToDisplay(r.mohos)}
                        {r.analista ? ` · ${r.analista}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleLiberado(r.id)}
                        className="p-2 rounded-lg text-slate-400 hover:bg-emerald-50 hover:text-emerald-600"
                        title={r.liberado ? "Anular liberación" : "Liberar"}
                      >
                        {r.liberado ? <XCircle size={15} /> : <CheckCircle2 size={15} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(r);
                          setVista("ver");
                        }}
                        className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        title="Ver"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        className="p-2 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Eliminar"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {vista === "nuevo" && (
          <form onSubmit={handleSave} className="max-w-xl space-y-4">
            <h2 className="text-[17px] font-medium" style={{ color: "var(--md-on-surface)" }}>Nuevo registro</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] text-slate-500 mb-1">Fecha análisis *</label>
                <input type="date" value={form.fechaAnalisis} onChange={(e) => setF("fechaAnalisis", e.target.value)} className={inputCls} required />
              </div>
              <div>
                <label className="block text-[12px] text-slate-500 mb-1">Fecha producción</label>
                <input type="date" value={form.fechaProduccion} onChange={(e) => setF("fechaProduccion", e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block text-[12px] text-slate-500 mb-1">Lote *</label>
                <input value={form.lote} onChange={(e) => setF("lote", e.target.value)} className={inputCls} placeholder="Ej. 3260109" required />
              </div>
              <div>
                <label className="block text-[12px] text-slate-500 mb-1">Parrilla</label>
                <input value={form.parrilla} onChange={(e) => setF("parrilla", e.target.value)} className={inputCls} placeholder="N-1" />
              </div>
              <div>
                <label className="block text-[12px] text-slate-500 mb-1">Turno</label>
                <select value={form.turno} onChange={(e) => setF("turno", e.target.value as Turno)} className={inputCls}>
                  <option value="I">I</option>
                  <option value="II">II</option>
                  <option value="I-II">I-II</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] text-slate-500 mb-1">Analista</label>
                <input value={form.analista} onChange={(e) => setF("analista", e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block text-[12px] text-slate-500 mb-1">RTAW</label>
                <input value={form.rtaw} onChange={(e) => setF("rtaw", e.target.value)} className={inputCls} placeholder="0, <10, NPC" />
              </div>
              <div>
                <label className="block text-[12px] text-slate-500 mb-1">Mohos</label>
                <input value={form.mohos} onChange={(e) => setF("mohos", e.target.value)} className={inputCls} placeholder="0, <10, NPC" />
              </div>
            </div>
            <div>
              <label className="block text-[12px] text-slate-500 mb-1">Observaciones</label>
              <textarea value={form.observaciones} onChange={(e) => setF("observaciones", e.target.value)} rows={3} className={`${inputCls} h-auto py-2`} />
            </div>
            <label className="inline-flex items-center gap-2 text-[13px]">
              <input type="checkbox" checked={form.liberado} onChange={(e) => setF("liberado", e.target.checked)} />
              Marcar como liberado
            </label>
            {saveError && <p className="text-[13px] text-red-600">{saveError}</p>}
            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-blue-600 text-white text-[13.5px] font-medium disabled:opacity-60">
                <Save size={15} /> {saving ? "Guardando…" : "Guardar"}
              </button>
              <button type="button" onClick={() => setVista("lista")} className="h-10 px-4 rounded-full border border-slate-200 text-[13.5px]">
                Cancelar
              </button>
            </div>
          </form>
        )}

        {vista === "ver" && selected && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-medium" style={{ color: "var(--md-on-surface)" }}>Lote {selected.lote}</h2>
              <button type="button" onClick={() => setVista("lista")} className="text-[13px] text-blue-600">
                Volver a lista
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[13px]">
              <div><span className="text-slate-500">Fecha análisis</span><br />{selected.fechaAnalisis}</div>
              <div><span className="text-slate-500">Parrilla</span><br />{selected.parrilla || "—"}</div>
              <div><span className="text-slate-500">Analista</span><br />{selected.analista || "—"}</div>
              <div><span className="text-slate-500">RTAW</span><br />{assayToDisplay(selected.rtaw)}</div>
              <div><span className="text-slate-500">Mohos</span><br />{assayToDisplay(selected.mohos)}</div>
              <div>
                <span className="text-slate-500">Estado</span><br />
                {selected.liberado ? "Liberado" : "Pendiente"}
              </div>
            </div>
            {selected.observaciones && (
              <p className="text-[13.5px] text-slate-700 whitespace-pre-wrap">{selected.observaciones}</p>
            )}
            {mod.chartSeries.includes("rtaw") && lotes.get(selected.lote) && (
              <MicroLoteChart lote={selected.lote} rows={lotes.get(selected.lote) || []} />
            )}
          </div>
        )}
      </main>
    </div>
    </DashboardShell>
  );
}
