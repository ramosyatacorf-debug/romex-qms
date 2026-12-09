"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock, Download, Upload, Plus } from "lucide-react";
import { PRODUCTS, YEARS, MONTHS, MICRO_PARAMS, FISICO_PARAMS } from "@/lib/vida-util/constants";
import {
  loadStore,
  persistStore,
  getProductLots,
  getActiveBaseline,
  getComparisonRecord,
} from "@/lib/vida-util/helpers";
import type { AreaMode, RecordRow, Store } from "@/lib/vida-util/types";
import SideNav from "@/components/vida-util/SideNav";
import ProductList from "@/components/vida-util/ProductList";
import Chart3D from "@/components/vida-util/Chart3D";
import ComparisonTable from "@/components/vida-util/ComparisonTable";
import EntryModal from "@/components/vida-util/EntryModal";

export default function EstudioVidaUtilPage() {
  const [store, setStore] = useState<Store>({ entries: {}, customBaselines: {} });
  const [area, setArea] = useState<AreaMode>("micro");
  const [productId, setProductId] = useState(PRODUCTS[0].id);
  const [lotCode, setLotCode] = useState(PRODUCTS[0].baseLot);
  const [compareYear, setCompareYear] = useState(2026);
  const [compareMonth, setCompareMonth] = useState("Diciembre");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    setStore(loadStore());
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const persist = useCallback((next: Store) => {
    setStore(next);
    persistStore(next);
  }, []);

  const product = useMemo(
    () => PRODUCTS.find((p) => p.id === productId) ?? PRODUCTS[0],
    [productId]
  );

  const baseline = useMemo(
    () => getActiveBaseline(product, lotCode, store),
    [product, lotCode, store]
  );

  const compRecord = useMemo(
    () => getComparisonRecord(product, baseline, compareYear, compareMonth, lotCode, store),
    [product, baseline, compareYear, compareMonth, lotCode, store]
  );

  const activeParams = useMemo(() => {
    if (area === "micro") return [...MICRO_PARAMS];
    return FISICO_PARAMS.filter(
      (p) =>
        baseline[p.key as keyof RecordRow] !== undefined &&
        baseline[p.key as keyof RecordRow] !== null
    );
  }, [area, baseline]);

  const fqCards = useMemo(() => {
    const cards: { label: string; val: string }[] = [];
    if (baseline.humedad != null) cards.push({ label: "% Humedad Base", val: `${baseline.humedad}%` });
    if (baseline.ph !== undefined) cards.push({ label: "pH Base", val: String(baseline.ph) });
    if (baseline.acidez !== undefined) cards.push({ label: "% Acidez Base", val: `${baseline.acidez}%` });
    if (baseline.grasa !== undefined) cards.push({ label: "% Grasa", val: `${baseline.grasa}%` });
    if (baseline.ceniza !== undefined) cards.push({ label: "% Ceniza", val: `${baseline.ceniza}%` });
    if (baseline.fineza !== undefined) cards.push({ label: "% Fineza", val: `${baseline.fineza}%` });
    return cards.slice(0, 4);
  }, [baseline]);

  const handleSaveMonth = () => {
    const lotInput = document.getElementById("inlineLotInput") as HTMLInputElement | null;
    const lot = lotInput?.value.trim() || lotCode;
    const existing = getComparisonRecord(product, baseline, compareYear, compareMonth, lotCode, store);
    const newRec: RecordRow = {
      ...existing,
      year: compareYear,
      month: compareMonth,
      lot,
      source: "Real (Editado)",
    };

    document.querySelectorAll<HTMLInputElement>(".inline-param-input").forEach((inp) => {
      const key = inp.getAttribute("data-param-key");
      if (!key) return;
      const val = inp.value.trim();
      if (val !== "") {
        (newRec as unknown as Record<string, unknown>)[key] = Number(val);
        if (newRec.ltFlags?.[key]) delete newRec.ltFlags[key];
      } else {
        (newRec as unknown as Record<string, unknown>)[key] = null;
      }
    });

    const next: Store = {
      ...store,
      entries: { ...store.entries },
    };
    if (!next.entries[product.id]) next.entries[product.id] = [];
    next.entries[product.id] = next.entries[product.id].filter(
      (r) => !(r.lot === lotCode && r.year === compareYear && r.month === compareMonth)
    );
    next.entries[product.id].push(newRec);
    persist(next);
    setToast("Datos guardados y actualizados en el gráfico 3D.");
    setTimeout(() => setToast(""), 2500);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `estudio_vida_util_respaldo_${compareYear}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result));
        if (parsed?.entries) {
          persist(parsed);
          setToast("Respaldo importado correctamente.");
          setTimeout(() => setToast(""), 2500);
        }
      } catch {
        setToast("Archivo JSON inválido.");
        setTimeout(() => setToast(""), 2500);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleModalSubmit = (payload: {
    productId: string;
    year: number;
    month: string;
    lot: string;
    rtamv: number | null;
    mohos: number | null;
    humedad: number | null;
    phAcidez: number | undefined;
    isNewBaseline: boolean;
  }) => {
    if (!payload.lot) return;
    const isManteca = payload.productId === "manteca_cacao";
    const rec: RecordRow = {
      year: payload.year,
      month: payload.month,
      lot: payload.lot,
      source: payload.isNewBaseline ? "Fijo (No editable)" : "Real (Ingresado)",
      rtamv: payload.rtamv,
      mohos: payload.mohos,
      coliformes: 0,
      ecoli: 0,
      enterobact: 0,
      levaduras: 0,
      saureus: 0,
      humedad: payload.humedad,
      ph: isManteca ? undefined : payload.phAcidez,
      acidez: isManteca ? payload.phAcidez : undefined,
    };

    const next: Store = {
      entries: { ...store.entries },
      customBaselines: { ...store.customBaselines },
    };

    if (payload.isNewBaseline) {
      if (!next.customBaselines[payload.productId]) next.customBaselines[payload.productId] = {};
      next.customBaselines[payload.productId][payload.lot] = rec;
    } else {
      if (!next.entries[payload.productId]) next.entries[payload.productId] = [];
      next.entries[payload.productId] = next.entries[payload.productId].filter(
        (r) => !(r.lot === payload.lot && r.year === payload.year && r.month === payload.month)
      );
      next.entries[payload.productId].push(rec);
    }

    persist(next);
    setProductId(payload.productId);
    setLotCode(payload.lot);
    setCompareYear(payload.year);
    setCompareMonth(payload.month);
    setModalOpen(false);
  };

  const fecha = now.toLocaleDateString("es-PE", { day: "2-digit", month: "long", year: "numeric" });
  const hora = now.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false });

  return (
    <div className="min-h-screen flex bg-[var(--md-surface)]">
      <SideNav
        collapsed={sidebarCollapsed}
        area={area}
        onToggle={() => setSidebarCollapsed((v) => !v)}
        onAreaChange={setArea}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header
          className="h-[64px] backdrop-blur border-b px-4 sm:px-6 flex items-center justify-between gap-4"
          style={{
            background: "color-mix(in srgb, var(--md-surface-container-lowest) 90%, transparent)",
            borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)",
          }}
        >
          <div className="min-w-0">
            <p className="text-[12px] text-[var(--md-on-surface-variant)] font-medium">
              Exportadora RomEx S.A.
            </p>
            <h1
              className="text-[20px] sm:text-[22px] font-bold tracking-tight leading-none"
              style={{ color: "var(--md-on-surface)" }}
            >
              Estudio de vida útil
            </h1>
          </div>
          <div className="hidden lg:flex items-center gap-4 text-[12.5px] text-[var(--md-on-surface-variant)]">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={14} /> {fecha}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock size={14} /> {hora}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleExport} className="qms-btn-ghost h-9 px-3 text-[12.5px]">
              <Download size={14} /> Exportar
            </button>
            <label className="qms-btn-ghost h-9 px-3 text-[12.5px] cursor-pointer">
              <Upload size={14} /> Importar
              <input type="file" accept=".json" className="hidden" onChange={handleImport} />
            </label>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="qms-btn-primary h-9 px-3.5 text-[12.5px]"
            >
              <Plus size={14} /> Registrar
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-5 space-y-5 overflow-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start max-w-[1400px]">
            <div className="lg:col-span-3">
              <ProductList
                selectedId={productId}
                store={store}
                onSelect={(id, baseLot) => {
                  setProductId(id);
                  setLotCode(baseLot);
                }}
              />
            </div>

            <div className="lg:col-span-9 space-y-5">
              <section className="md-card p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-[17px] font-bold text-[var(--md-on-surface)]">{product.name}</h2>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${
                        area === "fisico"
                          ? "bg-sky-50 text-sky-800 border-sky-200"
                          : "bg-emerald-50 text-emerald-800 border-emerald-200"
                      }`}
                    >
                      {area === "fisico" ? "Físico químico" : "Microbiología"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={lotCode}
                      onChange={(e) => setLotCode(e.target.value)}
                      className="qms-input h-10 text-[13px] font-mono font-semibold w-auto min-w-[140px]"
                      aria-label="Lote en estudio"
                    >
                      {getProductLots(product, store).map((l) => (
                        <option key={l} value={l}>
                          Lote {l}
                        </option>
                      ))}
                    </select>
                    <select
                      value={compareYear}
                      onChange={(e) => setCompareYear(Number(e.target.value))}
                      className="qms-input h-10 text-[13px] font-semibold w-auto"
                      aria-label="Año a comparar"
                    >
                      {YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                    <select
                      value={compareMonth}
                      onChange={(e) => setCompareMonth(e.target.value)}
                      className="qms-input h-10 text-[13px] font-semibold w-auto"
                      aria-label="Mes a comparar"
                    >
                      {MONTHS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {fqCards.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl px-3.5 py-2.5 border"
                      style={{
                        background: "var(--md-surface-container)",
                        borderColor: "color-mix(in srgb, var(--md-outline-variant) 50%, transparent)",
                      }}
                    >
                      <div className="text-[11px] font-medium text-[var(--md-on-surface-variant)]">
                        {item.label}
                      </div>
                      <div className="text-[16px] font-bold font-mono text-[var(--md-on-surface)] mt-0.5">
                        {item.val}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section
                className="md-card p-4 sm:p-5 space-y-3 border-2"
                style={{ borderColor: "color-mix(in srgb, var(--md-outline) 35%, transparent)" }}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <h3 className="text-[13.5px] font-bold text-[var(--md-on-surface)]">
                    Estudio de Vida Útil · {product.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4 text-[12px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-blue-900">
                      <span className="w-3.5 h-3.5 rounded-sm bg-blue-600 border border-slate-900/30 inline-block" />
                      Base fija ({baseline.month} {baseline.year} · {baseline.lot})
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-rose-900">
                      <span className="w-3.5 h-3.5 rounded-sm bg-rose-700 border border-slate-900/30 inline-block" />
                      {compareMonth} {compareYear} (Lote {compRecord.lot})
                    </span>
                  </div>
                </div>
                <Chart3D
                  product={product}
                  baseline={baseline}
                  compRecord={compRecord}
                  params={activeParams}
                  compareLabel={`${compareMonth} ${compareYear}`}
                />
                <p className="text-[11px] text-[var(--md-on-surface-variant)]">
                  Arrastra para rotar · Rueda para zoom · Pasa el cursor sobre las barras para ver
                  valores
                </p>
              </section>

              <ComparisonTable
                baseline={baseline}
                compRecord={compRecord}
                params={activeParams}
                compareYear={compareYear}
                compareMonth={compareMonth}
                toast={toast}
                onSave={handleSaveMonth}
              />
            </div>
          </div>
        </main>

        <footer
          className="px-4 sm:px-6 py-3 flex items-center justify-between text-[11.5px] text-[var(--md-on-surface-variant)] border-t"
          style={{
            borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)",
            background: "color-mix(in srgb, var(--md-surface-container-lowest) 80%, transparent)",
          }}
        >
          <span>Estudio de vida útil · RomEx QMS</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {PRODUCTS.length} productos
          </span>
        </footer>
      </div>

      <EntryModal
        open={modalOpen}
        defaultProductId={productId}
        defaultYear={compareYear}
        defaultMonth={compareMonth}
        defaultLot={lotCode}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
      />
    </div>
  );
}
