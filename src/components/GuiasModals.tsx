"use client";

import type { Guia, PageLabel, HojaTipo, CalidadGrano, CalidadEstado } from "@/lib/guias-types";
import { HOJA_TIPOS } from "@/lib/guias-types";
import { X, Trash2 } from "lucide-react";
import { useState } from "react";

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
    const n = Number(total) || 1;
    setLabels((prev) => [...prev, { from: 1, to: Math.min(1, n), tipo: "proveedores" }]);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg bg-white rounded-3xl p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[17px] font-medium">Etiquetado de hojas</h2>
          <button type="button" onClick={onClose} className="p-1 rounded-full hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <p className="text-[13px] mb-3 text-slate-600">
          {guia.numeroGuia} · {guia.zona}
        </p>
        <div className="flex gap-2 mb-3">
          <div className="flex-1">
            <label className="text-[12px] font-medium">Total páginas</label>
            <input type="number" min={1} value={total} onChange={(e) => setTotal(e.target.value)} className="md-field w-full" />
          </div>
          <button type="button" onClick={onAuto} className="self-end md-btn-filled !h-10 !px-3 text-[12px]">
            Etiquetado automático
          </button>
        </div>
        <div className="space-y-2 mb-3">
          {labels.map((L, idx) => (
            <div key={idx} className="flex flex-wrap gap-2 items-center border rounded-xl p-2">
              <input
                type="number"
                min={1}
                value={L.from}
                onChange={(e) => {
                  const v = Number(e.target.value) || 1;
                  setLabels((prev) => prev.map((x, i) => (i === idx ? { ...x, from: v } : x)));
                }}
                className="md-field w-16"
                title="Desde"
              />
              <span className="text-slate-400">–</span>
              <input
                type="number"
                min={1}
                value={L.to}
                onChange={(e) => {
                  const v = Number(e.target.value) || 1;
                  setLabels((prev) => prev.map((x, i) => (i === idx ? { ...x, to: v } : x)));
                }}
                className="md-field w-16"
                title="Hasta"
              />
              <select
                value={L.tipo}
                onChange={(e) => {
                  const tipo = e.target.value as HojaTipo;
                  setLabels((prev) => prev.map((x, i) => (i === idx ? { ...x, tipo } : x)));
                }}
                className="md-field flex-1 min-w-[8rem]"
              >
                {HOJA_TIPOS.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="text-red-600 p-1"
                onClick={() => setLabels((prev) => prev.filter((_, i) => i !== idx))}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={addLabel} className="text-[13px] underline mb-4">
          + Agregar rango
        </button>
        <button
          type="button"
          className="md-btn-filled w-full"
          onClick={() => onSave(Math.max(1, Number(total) || 1), labels)}
        >
          Guardar etiquetas
        </button>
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
      <div className="w-full max-w-md bg-white rounded-3xl p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[17px] font-medium">Validación de calidad de grano</h2>
          <button type="button" onClick={onClose} className="p-1 rounded-full hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <p className="text-[13px] mb-3 text-slate-600">
          {guia.numeroGuia} · {guia.zona}
        </p>
        <div className="space-y-3">
          <div>
            <label className="text-[12px] font-medium">Estado</label>
            <select value={estado} onChange={(e) => setEstado(e.target.value as CalidadEstado)} className="md-field w-full">
              <option value="pendiente">Pendiente</option>
              <option value="aprobado">Aprobado</option>
              <option value="observado">Observado</option>
              <option value="rechazado">Rechazado</option>
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[12px] font-medium">Humedad %</label>
              <input type="number" step="0.1" value={humedad} onChange={(e) => setHumedad(e.target.value)} className="md-field w-full" />
            </div>
            <div>
              <label className="text-[12px] font-medium">Defectos %</label>
              <input type="number" step="0.1" value={defectos} onChange={(e) => setDefectos(e.target.value)} className="md-field w-full" />
            </div>
            <div>
              <label className="text-[12px] font-medium">Grano sano %</label>
              <input type="number" step="0.1" value={sano} onChange={(e) => setSano(e.target.value)} className="md-field w-full" />
            </div>
          </div>
          <div>
            <label className="text-[12px] font-medium">Validado por</label>
            <input value={validadoPor} onChange={(e) => setValidadoPor(e.target.value)} className="md-field w-full" placeholder="Analista / responsable" />
          </div>
          <div>
            <label className="text-[12px] font-medium">Observaciones</label>
            <textarea value={obs} onChange={(e) => setObs(e.target.value)} rows={3} className="md-field w-full" />
          </div>
        </div>
        <button
          type="button"
          className="md-btn-filled w-full mt-4"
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
  );
}
