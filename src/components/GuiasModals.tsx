"use client";

import type { Guia, PageLabel, HojaTipo, CalidadGrano, CalidadEstado } from "@/lib/guias-types";
import { HOJA_TIPOS } from "@/lib/guias-types";
import { X, Trash2, Tag, ShieldCheck } from "lucide-react";
import { useState, type ReactNode } from "react";

export function LabelModal({
  guia,
  onClose,
  onAuto,
  onSave,
}: {
  guia: Guia;
  onClose: () => void;
  onAuto: () => void;
  onSave: (total: number, labels: PageLabel[]) => void;
}) {
  const [total, setTotal] = useState(String(guia.totalPaginas || 8));
  const [labels, setLabels] = useState<PageLabel[]>(guia.pageLabels?.length ? [...guia.pageLabels] : []);

  function addLabel() {
    setLabels((prev) => [...prev, { from: 1, to: 1, tipo: "proveedores" }]);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-5 py-4 flex items-start gap-3 rounded-t-3xl">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "color-mix(in srgb, var(--md-primary) 12%, transparent)" }}>
            <Tag size={16} style={{ color: "var(--md-primary)" }} />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-[17px] font-semibold">Etiquetado de hojas</h2>
            <p className="text-[12px] mt-0.5" style={{ color: "var(--md-on-surface-variant)" }}>
              {guia.numeroGuia} · {guia.zona}
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <p className="text-[13px]" style={{ color: "var(--md-on-surface-variant)" }}>
            Define rangos de páginas (transporte, proveedores, calidad…). Así al unir guías puedes elegir solo el tipo que necesitas.
          </p>
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>Total de páginas</label>
              <input type="number" min={1} value={total} onChange={(e) => setTotal(e.target.value)} className="md-field w-full" />
            </div>
            <button type="button" onClick={onAuto} className="md-btn-filled !h-10 !px-3 text-[12px] shrink-0">
              Auto
            </button>
          </div>
          <div className="space-y-2">
            <p className="text-[12px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>Rangos</p>
            {labels.length === 0 && (
              <p className="text-[13px] py-4 text-center rounded-xl border border-dashed" style={{ borderColor: "var(--md-outline-variant)", color: "var(--md-on-surface-variant)" }}>
                Sin etiquetas. Usa Auto o agrega un rango.
              </p>
            )}
            {labels.map((L, idx) => (
              <div key={idx} className="flex flex-wrap gap-2 items-center rounded-xl border p-2.5" style={{ borderColor: "var(--md-outline-variant)" }}>
                <input type="number" min={1} value={L.from} title="Desde"
                  onChange={(e) => { const v = Number(e.target.value) || 1; setLabels((prev) => prev.map((x, i) => (i === idx ? { ...x, from: v } : x))); }}
                  className="md-field w-14" />
                <span className="text-slate-400 text-[13px]">–</span>
                <input type="number" min={1} value={L.to} title="Hasta"
                  onChange={(e) => { const v = Number(e.target.value) || 1; setLabels((prev) => prev.map((x, i) => (i === idx ? { ...x, to: v } : x))); }}
                  className="md-field w-14" />
                <select value={L.tipo}
                  onChange={(e) => { const tipo = e.target.value as HojaTipo; setLabels((prev) => prev.map((x, i) => (i === idx ? { ...x, tipo } : x))); }}
                  className="md-field flex-1 min-w-[9rem]">
                  {HOJA_TIPOS.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
                </select>
                <button type="button" className="p-2 text-red-600 rounded-full hover:bg-red-50" onClick={() => setLabels((prev) => prev.filter((_, i) => i !== idx))}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
          <button type="button" onClick={addLabel} className="text-[13px] font-medium" style={{ color: "var(--md-primary)" }}>
            + Agregar rango
          </button>
          <button type="button" className="md-btn-filled w-full !h-11" onClick={() => onSave(Math.max(1, Number(total) || 1), labels)}>
            Guardar etiquetas
          </button>
        </div>
      </div>
    </div>
  );
}

export function CalidadModal({
  guia,
  onClose,
  onSave,
}: {
  guia: Guia;
  onClose: () => void;
  onSave: (c: CalidadGrano) => void;
}) {
  const base = guia.calidad || { estado: "pendiente" as CalidadEstado };
  const [estado, setEstado] = useState<CalidadEstado>(base.estado);
  const [humedad, setHumedad] = useState(base.humedadPct != null ? String(base.humedadPct) : "");
  const [defectos, setDefectos] = useState(base.defectosPct != null ? String(base.defectosPct) : "");
  const [sano, setSano] = useState(base.granoSanoPct != null ? String(base.granoSanoPct) : "");
  const [obs, setObs] = useState(base.observaciones || "");
  const [validadoPor, setValidadoPor] = useState(base.validadoPor || "");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-5 py-4 flex items-start gap-3 rounded-t-3xl">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "color-mix(in srgb, #059669 12%, transparent)" }}>
            <ShieldCheck size={16} style={{ color: "#059669" }} />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-[17px] font-semibold">Calidad de grano</h2>
            <p className="text-[12px] mt-0.5" style={{ color: "var(--md-on-surface-variant)" }}>
              {guia.numeroGuia} · {guia.zona}
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <Field label="Estado de liberación">
            <select value={estado} onChange={(e) => setEstado(e.target.value as CalidadEstado)} className="md-field w-full">
              <option value="pendiente">Pendiente</option>
              <option value="aprobado">Aprobado</option>
              <option value="observado">Observado</option>
              <option value="rechazado">Rechazado</option>
            </select>
          </Field>
          <div>
            <p className="text-[12px] font-medium mb-2" style={{ color: "var(--md-on-surface-variant)" }}>Parámetros (%)</p>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Humedad"><input type="number" step="0.1" value={humedad} onChange={(e) => setHumedad(e.target.value)} className="md-field w-full" /></Field>
              <Field label="Defectos"><input type="number" step="0.1" value={defectos} onChange={(e) => setDefectos(e.target.value)} className="md-field w-full" /></Field>
              <Field label="Grano sano"><input type="number" step="0.1" value={sano} onChange={(e) => setSano(e.target.value)} className="md-field w-full" /></Field>
            </div>
          </div>
          <Field label="Validado por">
            <input value={validadoPor} onChange={(e) => setValidadoPor(e.target.value)} className="md-field w-full" placeholder="Analista / responsable" />
          </Field>
          <Field label="Observaciones">
            <textarea value={obs} onChange={(e) => setObs(e.target.value)} rows={3} className="md-field w-full" />
          </Field>
          <button
            type="button"
            className="md-btn-filled w-full !h-11"
            onClick={() =>
              onSave({
                estado,
                humedadPct: humedad === "" ? null : Number(humedad),
                defectosPct: defectos === "" ? null : Number(defectos),
                granoSanoPct: sano === "" ? null : Number(sano),
                observaciones: obs.trim(),
                validadoPor: validadoPor.trim(),
                validadoEn: new Date().toISOString(),
              })
            }
          >
            Guardar validación
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div>
      <label className="block text-[12px] font-medium mb-1.5" style={{ color: "var(--md-on-surface-variant)" }}>{label}</label>
      {children}
    </div>
  );
}
