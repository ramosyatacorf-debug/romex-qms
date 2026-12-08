"use client";

import type { FormEvent } from "react";
import { MONTHS, PRODUCTS, YEARS } from "@/lib/vida-util/constants";

interface EntryModalProps {
  open: boolean;
  defaultProductId: string;
  defaultYear: number;
  defaultMonth: string;
  defaultLot: string;
  onClose: () => void;
  onSubmit: (payload: {
    productId: string;
    year: number;
    month: string;
    lot: string;
    rtamv: number | null;
    mohos: number | null;
    humedad: number | null;
    phAcidez: number | undefined;
    isNewBaseline: boolean;
  }) => void;
}

export default function EntryModal({
  open,
  defaultProductId,
  defaultYear,
  defaultMonth,
  defaultLot,
  onClose,
  onSubmit,
}: EntryModalProps) {
  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    onSubmit({
      productId: String(fd.get("product") || defaultProductId),
      year: Number(fd.get("year") || defaultYear),
      month: String(fd.get("month") || defaultMonth),
      lot: String(fd.get("lot") || "").trim(),
      rtamv: fd.get("rtamv") !== "" ? Number(fd.get("rtamv")) : null,
      mohos: fd.get("mohos") !== "" ? Number(fd.get("mohos")) : null,
      humedad: fd.get("humedad") !== "" ? Number(fd.get("humedad")) : null,
      phAcidez: fd.get("phAcidez") !== "" ? Number(fd.get("phAcidez")) : undefined,
      isNewBaseline: fd.get("isNewBaseline") === "on",
    });
    form.reset();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="md-card max-w-lg w-full p-5 space-y-4 shadow-xl">
        <div
          className="flex items-center justify-between border-b pb-3"
          style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}
        >
          <h3 className="text-[15px] font-bold text-[var(--md-on-surface)]">
            Registrar nuevo lote o control mensual
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] text-lg font-bold px-2"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-[13.5px]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11.5px] font-semibold text-[var(--md-on-surface-variant)] mb-1">
                Producto
              </label>
              <select name="product" defaultValue={defaultProductId} className="qms-input h-10 text-[13px]">
                {PRODUCTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[var(--md-on-surface-variant)] mb-1">
                Año
              </label>
              <select name="year" defaultValue={defaultYear} className="qms-input h-10 text-[13px]">
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[var(--md-on-surface-variant)] mb-1">
                Mes
              </label>
              <select name="month" defaultValue={defaultMonth} className="qms-input h-10 text-[13px]">
                {MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] font-semibold text-[var(--md-on-surface-variant)] mb-1">
                Código de lote
              </label>
              <input
                name="lot"
                type="text"
                required
                placeholder="Ej. 44270115"
                defaultValue={defaultLot}
                className="qms-input h-10 text-[13px] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[var(--md-on-surface-variant)] mb-1">
                RTAMV (ufc/g)
              </label>
              <input
                name="rtamv"
                type="number"
                step="1"
                min="0"
                placeholder="Ej. 950"
                className="qms-input h-10 text-[13px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11.5px] font-semibold text-[var(--md-on-surface-variant)] mb-1">
                Mohos (ufc/g)
              </label>
              <input
                name="mohos"
                type="number"
                step="1"
                min="0"
                placeholder="Ej. 10"
                className="qms-input h-10 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[var(--md-on-surface-variant)] mb-1">
                % Humedad
              </label>
              <input
                name="humedad"
                type="number"
                step="0.01"
                min="0"
                placeholder="Ej. 2.35"
                className="qms-input h-10 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-semibold text-[var(--md-on-surface-variant)] mb-1">
                pH (o % Acidez)
              </label>
              <input
                name="phAcidez"
                type="number"
                step="0.01"
                min="0"
                placeholder="Ej. 5.45"
                className="qms-input h-10 text-[13px]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 pt-1 text-[12.5px] text-[var(--md-on-surface)] cursor-pointer">
            <input
              name="isNewBaseline"
              type="checkbox"
              className="rounded border-[var(--md-outline)] text-[var(--md-primary)] focus:ring-[var(--md-primary)]"
            />
            <span>
              Registrar este lote como <strong>nuevo punto de partida fijo</strong> (nuevo estudio
              2027/2028)
            </span>
          </label>

          <div
            className="flex justify-end gap-2 pt-3 border-t"
            style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}
          >
            <button type="button" onClick={onClose} className="qms-btn-ghost h-9 px-4 text-[12.5px]">
              Cancelar
            </button>
            <button type="submit" className="qms-btn-primary h-9 px-4 text-[12.5px]">
              Guardar registro
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
