"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import {
  FolderOpen, Folder, Upload, Search, FileText, ChevronRight, X, Trash2, Eye,
  ArrowLeft, Package, Scale, Download, Layers, CheckSquare, Square, Tag,
  ShieldCheck, Link2, Combine, AlertTriangle,
} from "lucide-react";
import {
  type Guia, type Compilado, type CompiladoFuente, type HojaTipo, type PageLabel,
  HOJA_TIPOS, STORAGE_GUIAS, STORAGE_COMPILADOS, autoEtiquetarPaginas, paginasDeTipo,
  validarCalidad, labelHoja,
} from "@/lib/guias-types";
import { LabelModal, CalidadModal } from "@/components/GuiasModals";

type Vista = "inicio" | "carpetas" | "buscar" | "compilados";
const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

function uid() {
  return typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
function toBlob(fileData: string): Blob | null {
  try {
    const b64 = fileData.split(",")[1] || fileData;
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: "application/pdf" });
  } catch { return null; }
}
function openPdf(fileData: string) {
  const blob = toBlob(fileData);
  if (!blob) return alert("No se pudo abrir el PDF.");
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function downloadPdf(fileData: string, name: string) {
  const blob = toBlob(fileData);
  if (!blob) return alert("No se pudo descargar.");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name || "doc.pdf"; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function mergePdfs(urls: string[]): Promise<string | null> {
  try {
    const pdfLib = await import("pdf-lib").catch(() => null);
    if (!pdfLib) return urls[0] || null;
    const { PDFDocument } = pdfLib;
    const out = await PDFDocument.create();
    for (const u of urls) {
      const b64 = u.split(",")[1] || u;
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const pages = await out.copyPages(doc, doc.getPageIndices());
      pages.forEach((p) => out.addPage(p));
    }
    const merged = await out.save();
    let s = "";
    for (let i = 0; i < merged.length; i += 0x8000) s += String.fromCharCode(...merged.subarray(i, i + 0x8000));
    return `data:application/pdf;base64,${btoa(s)}`;
  } catch { return urls[0] || null; }
}

export default function GuiasManager() {
  const sp = useSearchParams();
  const vista = (["carpetas","buscar","compilados"].includes(sp.get("vista") || "") ? sp.get("vista") : "inicio") as Vista;

  const [guias, setGuias] = useState<Guia[]>([]);
  const [compilados, setCompilados] = useState<Compilado[]>([]);
  const [anioSel, setAnioSel] = useState<number | null>(null);
  const [mesSel, setMesSel] = useState<number | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [labelGuia, setLabelGuia] = useState<Guia | null>(null);
  const [calidadGuia, setCalidadGuia] = useState<Guia | null>(null);
  const [showUnir, setShowUnir] = useState(false);
  const [unirStep, setUnirStep] = useState<1 | 2 | 3>(1);
  const [unirTipo, setUnirTipo] = useState<HojaTipo | "todo">("proveedores");
  const [unirNombre, setUnirNombre] = useState("");
  const [unirDesc, setUnirDesc] = useState("");
  const [unirLote, setUnirLote] = useState("");
  const [unirPages, setUnirPages] = useState<Record<string, number[]>>({});
  const [unirBusy, setUnirBusy] = useState(false);
  const [numero, setNumero] = useState("");
  const [zona, setZona] = useState("");
  const [sacos, setSacos] = useState("");
  const [kilos, setKilos] = useState("");
  const [fecha, setFecha] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [totalPaginasUpload, setTotalPaginasUpload] = useState("8");
  const [autoLabelUpload, setAutoLabelUpload] = useState(true);

  useEffect(() => {
    const g = safeGetJSON<Guia[]>(STORAGE_GUIAS, []);
    setGuias(Array.isArray(g) ? g : []);
    const c = safeGetJSON<Compilado[]>(STORAGE_COMPILADOS, []);
    setCompilados(Array.isArray(c) ? c : []);
  }, []);
  useEffect(() => { if (vista !== "carpetas") { setAnioSel(null); setMesSel(null); } }, [vista]);

  const anios = useMemo(() => [...new Set(guias.map((g) => g.anio))].sort((a, b) => b - a), [guias]);
  const mesesEnAnio = useMemo(() => {
    if (anioSel == null) return [];
    return [...new Set(guias.filter((g) => g.anio === anioSel).map((g) => g.mes))].sort((a, b) => a - b);
  }, [guias, anioSel]);

  const guiasFiltradas = useMemo(() => {
    let list = guias;
    if (vista === "carpetas" && anioSel != null) {
      list = list.filter((g) => g.anio === anioSel);
      if (mesSel != null) list = list.filter((g) => g.mes === mesSel);
    }
    if (vista === "buscar" && busqueda.trim()) {
      const q = busqueda.toLowerCase();
      list = list.filter((g) =>
        g.numeroGuia.toLowerCase().includes(q) || g.zona.toLowerCase().includes(q) ||
        g.fileName.toLowerCase().includes(q) || (g.lotesVinculados || []).some((l) => l.toLowerCase().includes(q))
      );
    }
    return list.sort((a, b) => b.fechaRecepcion.localeCompare(a.fechaRecepcion));
  }, [guias, vista, anioSel, mesSel, busqueda]);

  const selectedGuias = useMemo(() => guias.filter((g) => selectedIds.has(g.id)), [guias, selectedIds]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }
  function persist(next: Guia[]) {
    const r = safeSetJSON(STORAGE_GUIAS, next);
    if (!r.ok) { alert(r.error || "Error al guardar"); return false; }
    setGuias(next); return true;
  }
  function persistGuia(u: Guia) { persist(guias.map((g) => (g.id === u.id ? u : g))); }

  async function handleUpload(e: FormEvent) {
    e.preventDefault();
    if (!file || !numero.trim() || !fecha) return;
    setUploading(true); setSaveError("");
    try {
      const data = await new Promise<string>((res, rej) => {
        const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(file);
      });
      const [ys, ms] = fecha.split("-");
      const nPag = Math.max(1, Number(totalPaginasUpload) || 8);
      const nueva: Guia = {
        id: uid(), numeroGuia: numero.trim(), zona: zona.trim() || "Sin zona",
        sacos: Number(sacos) || 0, kilos: Number(kilos) || 0, fechaRecepcion: fecha,
        anio: Number(ys) || new Date().getFullYear(), mes: (Number(ms) || 1) - 1,
        fileName: file.name, fileData: data, createdAt: new Date().toISOString(),
        totalPaginas: nPag, pageLabels: autoLabelUpload ? autoEtiquetarPaginas(nPag) : [],
        calidad: { estado: "pendiente" }, lotesVinculados: [],
      };
      if (!persist([nueva, ...guias])) { setSaveError("No se pudo guardar"); return; }
      setShowUpload(false); setNumero(""); setZona(""); setSacos(""); setKilos(""); setFecha(""); setFile(null);
    } catch { setSaveError("Error al procesar archivo"); }
    finally { setUploading(false); }
  }

  function initPages(tipo: HojaTipo | "todo") {
    setUnirTipo(tipo);
    const pages: Record<string, number[]> = {};
    for (const g of selectedGuias) {
      pages[g.id] = tipo === "todo"
        ? Array.from({ length: g.totalPaginas || 1 }, (_, i) => i + 1)
        : paginasDeTipo(g, tipo);
    }
    setUnirPages(pages);
    setUnirNombre(tipo === "todo" ? `Compilado · ${selectedGuias.length} guías` : `${labelHoja(tipo)} · ${selectedGuias.length} guías`);
  }

  function openUnir() {
    if (selectedGuias.length < 2) return alert("Selecciona al menos 2 guías.");
    initPages("proveedores"); setUnirDesc(""); setUnirLote(""); setUnirStep(1); setShowUnir(true);
  }

  function togglePage(gid: string, p: number) {
    setUnirPages((prev) => {
      const s = new Set(prev[gid] || []);
      if (s.has(p)) s.delete(p); else s.add(p);
      return { ...prev, [gid]: [...s].sort((a, b) => a - b) };
    });
  }

  async function confirmarUnir() {
    if (!unirNombre.trim()) return alert("Indica un nombre.");
    const fuentes: CompiladoFuente[] = [];
    const urls: string[] = [];
    for (const g of selectedGuias) {
      const pags = unirPages[g.id] || [];
      if (!pags.length) continue;
      fuentes.push({
        guiaId: g.id, numeroGuia: g.numeroGuia, zona: g.zona, paginas: pags,
        tipos: unirTipo === "todo" ? (g.pageLabels || []).map((l) => l.tipo) : [unirTipo as HojaTipo],
      });
      urls.push(g.fileData);
    }
    if (!fuentes.length) return alert("Elige al menos una página.");
    setUnirBusy(true);
    try {
      const merged = await mergePdfs(urls);
      const comp: Compilado = {
        id: uid(), nombre: unirNombre.trim(), descripcion: unirDesc.trim(), fuentes,
        tipoHojaPrincipal: unirTipo === "todo" ? "mixto" : unirTipo,
        loteVinculado: unirLote.trim() || undefined, fileData: merged || undefined,
        fileName: `${unirNombre.trim().replace(/\s+/g, "_")}.pdf`,
        sacosTotal: selectedGuias.reduce((s, g) => s + g.sacos, 0),
        kilosTotal: selectedGuias.reduce((s, g) => s + g.kilos, 0),
        createdAt: new Date().toISOString(),
      };
      const next = [comp, ...compilados];
      const r = safeSetJSON(STORAGE_COMPILADOS, next);
      if (!r.ok) return alert(r.error || "No se pudo guardar compilado");
      if (unirLote.trim()) {
        const lote = unirLote.trim();
        persist(guias.map((g) => selectedIds.has(g.id)
          ? { ...g, lotesVinculados: [...new Set([...(g.lotesVinculados || []), lote])] }
          : g));
      }
      setCompilados(next); setShowUnir(false); setSelectedIds(new Set());
      alert("Compilado creado.");
    } finally { setUnirBusy(false); }
  }

  const showList = vista === "inicio" || vista === "buscar" || (vista === "carpetas" && anioSel != null && mesSel != null);
  const calStats = useMemo(() => {
    const s = { pendiente: 0, aprobado: 0, observado: 0, rechazado: 0 };
    for (const g of guias) s[(g.calidad?.estado || "pendiente") as keyof typeof s]++;
    return s;
  }, [guias]);

  return (
    <DashboardShell>
      <div className="min-h-screen" style={{ background: "var(--md-surface)" }}>
        <header className="sticky top-0 z-10 flex items-center gap-3 px-4 py-3 border-b"
          style={{ background: "var(--md-surface-container-low)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 50%, transparent)" }}>
          <Link href="/dashboard" className="p-2 rounded-full hover:bg-[var(--md-surface-container)]"><ArrowLeft size={18} /></Link>
          <FolderOpen size={20} className="text-[var(--md-primary)]" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[18px] font-medium" style={{ color: "var(--md-on-surface)" }}>Gestión de Guías de Remisión</h1>
            <p className="text-[11px]" style={{ color: "var(--md-on-surface-variant)" }}>Guías · hojas · calidad · compilados por lote</p>
          </div>
          <div className="ml-auto flex flex-wrap gap-2">
            {selectedIds.size >= 2 && (
              <button type="button" onClick={openUnir} className="md-btn-filled !h-9 !px-4 text-[13px]"><Combine size={15} /> Unir ({selectedIds.size})</button>
            )}
            <button type="button" onClick={() => setShowUpload(true)} className="md-btn-filled !h-9 !px-4 text-[13px]"><Upload size={15} /> Subir PDF</button>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 py-6">
          {saveError && <p className="mb-4 text-[13px] text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{saveError}</p>}

          <div className="flex flex-wrap gap-2 mb-4">
            {(["inicio","carpetas","buscar","compilados"] as const).map((v) => (
              <Link key={v} href={`/dashboard/guias?vista=${v}`} className="px-3 py-1.5 rounded-full text-[13px] border capitalize"
                style={{ background: vista === v ? "var(--md-primary)" : "var(--md-surface-container-lowest)",
                  color: vista === v ? "var(--md-on-primary)" : "var(--md-on-surface)",
                  borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)" }}>
                {v}{v === "compilados" && compilados.length ? ` (${compilados.length})` : ""}
              </Link>
            ))}
          </div>

          {vista === "buscar" && (
            <div className="relative mb-4">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Número, zona, lote…" className="md-field md-field-with-leading w-full" />
            </div>
          )}

          {vista === "carpetas" && (
            <div className="flex flex-wrap gap-2 mb-4 items-center">
              {anioSel == null ? anios.map((a) => (
                <button key={a} type="button" onClick={() => setAnioSel(a)} className="flex items-center gap-2 px-4 py-3 rounded-2xl border bg-white" style={{ borderColor: "var(--md-outline-variant)" }}>
                  <Folder size={18} className="text-[var(--md-primary)]" /><span className="font-medium">{a}</span><ChevronRight size={14} />
                </button>
              )) : mesSel == null ? (
                <>
                  <button type="button" onClick={() => setAnioSel(null)} className="text-[13px] underline">← Años</button>
                  {mesesEnAnio.map((m) => (
                    <button key={m} type="button" onClick={() => setMesSel(m)} className="flex items-center gap-2 px-4 py-3 rounded-2xl border bg-white" style={{ borderColor: "var(--md-outline-variant)" }}>
                      <Folder size={18} /><span>{MESES[m]}</span><ChevronRight size={14} />
                    </button>
                  ))}
                </>
              ) : <button type="button" onClick={() => setMesSel(null)} className="text-[13px] underline">← Meses</button>}
            </div>
          )}

          {showList && guiasFiltradas.length > 0 && (
            <div className="flex gap-2 mb-3 text-[13px]">
              <button type="button" onClick={() => setSelectedIds(new Set(guiasFiltradas.map((g) => g.id)))} className="underline" style={{ color: "var(--md-primary)" }}>Seleccionar todas</button>
              {selectedIds.size > 0 && <button type="button" onClick={() => setSelectedIds(new Set())} className="underline text-slate-500">Limpiar ({selectedIds.size})</button>}
              <span className="text-slate-500">· Marca 2+ y Unir</span>
            </div>
          )}

          {showList && (
            <div className="space-y-2">
              {guiasFiltradas.length === 0 ? (
                <p className="text-center py-8 text-[14px] text-slate-500">{vista === "inicio" ? "Sube la primera guía." : "Sin resultados."}</p>
              ) : guiasFiltradas.map((g) => {
                const sel = selectedIds.has(g.id);
                const cal = g.calidad?.estado || "pendiente";
                return (
                  <div key={g.id} className="flex items-center gap-2 p-3 rounded-2xl border bg-white"
                    style={{ borderColor: sel ? "var(--md-primary)" : "color-mix(in srgb, var(--md-outline-variant) 60%, transparent)", boxShadow: sel ? "0 0 0 1px var(--md-primary)" : undefined }}>
                    <button type="button" onClick={() => toggleSelect(g.id)} className="p-1">
                      {sel ? <CheckSquare size={18} className="text-[var(--md-primary)]" /> : <Square size={18} className="text-slate-400" />}
                    </button>
                    <FileText size={20} className="text-[var(--md-primary)] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{g.numeroGuia} · {g.zona}</p>
                      <p className="text-[12px] text-slate-500">{g.fechaRecepcion} · {g.sacos} sacos · {g.kilos} kg{g.totalPaginas ? ` · ${g.totalPaginas} pág.` : ""}{g.pageLabels?.length ? ` · ${g.pageLabels.length} etiquetas` : " · sin etiquetar"}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                          style={{ background: cal === "aprobado" ? "#d1fae5" : cal === "observado" ? "#fef3c7" : cal === "rechazado" ? "#fee2e2" : "#f3f4f6",
                            color: cal === "aprobado" ? "#065f46" : cal === "observado" ? "#92400e" : cal === "rechazado" ? "#991b1b" : "#4b5563" }}>
                          Calidad: {cal}
                        </span>
                        {(g.lotesVinculados || []).slice(0, 3).map((l) => (
                          <span key={l} className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600">Lote {l}</span>
                        ))}
                      </div>
                    </div>
                    <button type="button" onClick={() => setLabelGuia(g)} className="p-2 rounded-full hover:bg-slate-100" title="Etiquetar"><Tag size={16} /></button>
                    <button type="button" onClick={() => setCalidadGuia(g)} className="p-2 rounded-full hover:bg-slate-100" title="Calidad"><ShieldCheck size={16} /></button>
                    <button type="button" onClick={() => openPdf(g.fileData)} className="p-2 rounded-full hover:bg-slate-100"><Eye size={16} /></button>
                    <button type="button" onClick={() => downloadPdf(g.fileData, g.fileName)} className="p-2 rounded-full hover:bg-slate-100"><Download size={16} /></button>
                    <button type="button" onClick={() => { if (confirm("¿Eliminar?")) persist(guias.filter((x) => x.id !== g.id)); }} className="p-2 rounded-full hover:bg-red-50 text-red-600"><Trash2 size={16} /></button>
                  </div>
                );
              })}
            </div>
          )}

          {vista === "inicio" && guias.length > 0 && (
            <>
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Stat label="Total guías" value={guias.length} icon={<FileText size={16} />} />
                <Stat label="Compilados" value={compilados.length} icon={<Layers size={16} />} />
                <Stat label="Sacos" value={guias.reduce((s, g) => s + g.sacos, 0)} icon={<Package size={16} />} />
                <Stat label="Kilos" value={guias.reduce((s, g) => s + g.kilos, 0)} icon={<Scale size={16} />} />
              </div>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Stat label="Calidad pendiente" value={calStats.pendiente} icon={<AlertTriangle size={16} />} />
                <Stat label="Aprobadas" value={calStats.aprobado} icon={<ShieldCheck size={16} />} />
                <Stat label="Observadas" value={calStats.observado} icon={<Tag size={16} />} />
                <Stat label="Rechazadas" value={calStats.rechazado} icon={<X size={16} />} />
              </div>
            </>
          )}

          {vista === "compilados" && (
            <div className="space-y-2">
              {compilados.length === 0 ? (
                <p className="text-center py-8 text-[14px] text-slate-500">Selecciona 2+ guías y pulsa <strong>Unir</strong>.</p>
              ) : compilados.map((c) => (
                <div key={c.id} className="flex items-center gap-3 p-3 rounded-2xl border bg-white" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 60%, transparent)" }}>
                  <Layers size={20} className="text-[var(--md-primary)] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">{c.nombre}</p>
                    <p className="text-[12px] text-slate-500">{c.fuentes.length} guías · {c.sacosTotal} sacos · {c.kilosTotal} kg{c.loteVinculado ? ` · Lote ${c.loteVinculado}` : ""} · {c.tipoHojaPrincipal === "mixto" ? "Mixtas" : labelHoja(c.tipoHojaPrincipal)}</p>
                    {c.descripcion && <p className="text-[12px] text-slate-500 mt-0.5">{c.descripcion}</p>}
                    <p className="text-[11px] text-slate-400 mt-1">Orígenes: {c.fuentes.map((f) => `${f.numeroGuia} (${f.zona})`).join(" · ")}</p>
                  </div>
                  {c.fileData && (
                    <>
                      <button type="button" onClick={() => openPdf(c.fileData!)} className="p-2 rounded-full hover:bg-slate-100"><Eye size={16} /></button>
                      <button type="button" onClick={() => downloadPdf(c.fileData!, c.fileName)} className="p-2 rounded-full hover:bg-slate-100"><Download size={16} /></button>
                    </>
                  )}
                  <button type="button" onClick={() => { if (confirm("¿Eliminar compilado?")) { const n = compilados.filter((x) => x.id !== c.id); safeSetJSON(STORAGE_COMPILADOS, n); setCompilados(n); } }} className="p-2 rounded-full hover:bg-red-50 text-red-600"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          )}
        </main>

        {showUpload && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between mb-4"><h2 className="text-[18px] font-medium">Subir guía</h2>
                <button type="button" onClick={() => setShowUpload(false)} className="p-1 rounded-full hover:bg-slate-100"><X size={18} /></button></div>
              <form onSubmit={handleUpload} className="space-y-3">
                <input required value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="Número de guía" className="md-field w-full" />
                <input value={zona} onChange={(e) => setZona(e.target.value)} placeholder="Zona (Juanjuí, Tarapoto…)" className="md-field w-full" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" value={sacos} onChange={(e) => setSacos(e.target.value)} placeholder="Sacos" className="md-field w-full" />
                  <input type="number" value={kilos} onChange={(e) => setKilos(e.target.value)} placeholder="Kilos" className="md-field w-full" />
                </div>
                <input required type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="md-field w-full" />
                <div className="grid grid-cols-2 gap-2 items-end">
                  <div>
                    <label className="text-[12px] font-medium">Nº hojas</label>
                    <input type="number" min={1} value={totalPaginasUpload} onChange={(e) => setTotalPaginasUpload(e.target.value)} className="md-field w-full" />
                  </div>
                  <label className="flex items-center gap-2 text-[13px] pb-2"><input type="checkbox" checked={autoLabelUpload} onChange={(e) => setAutoLabelUpload(e.target.checked)} />Etiquetado auto</label>
                </div>
                <input required type="file" accept="application/pdf,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="block w-full text-[13px] file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-[var(--md-primary)] file:text-white" />
                <button type="submit" disabled={uploading} className="md-btn-filled w-full">{uploading ? "Guardando…" : "Guardar guía"}</button>
              </form>
            </div>
          </div>
        )}

        {labelGuia && (
          <LabelModal guia={labelGuia} onClose={() => setLabelGuia(null)}
            onAuto={() => { const n = labelGuia.totalPaginas || 8; const u = { ...labelGuia, totalPaginas: n, pageLabels: autoEtiquetarPaginas(n) }; persistGuia(u); setLabelGuia(u); }}
            onSave={(total, labels) => { persistGuia({ ...labelGuia, totalPaginas: total, pageLabels: labels }); setLabelGuia(null); }} />
        )}
        {calidadGuia && (
          <CalidadModal guia={calidadGuia} onClose={() => setCalidadGuia(null)}
            onSave={(calidad) => { persistGuia({ ...calidadGuia, calidad }); setCalidadGuia(null); }} />
        )}

        {showUnir && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl max-h-[92vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b px-5 py-3 flex justify-between rounded-t-3xl">
                <div><h2 className="text-[17px] font-medium">Unir guías / hojas</h2><p className="text-[12px] text-slate-500">Paso {unirStep}/3 · {selectedGuias.length} guías</p></div>
                <button type="button" onClick={() => setShowUnir(false)} className="p-1 rounded-full hover:bg-slate-100"><X size={18} /></button>
              </div>
              <div className="p-5 space-y-4">
                {unirStep === 1 && (
                  <>
                    <p className="text-[13px] text-slate-600">Tipo de hoja a compilar:</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {HOJA_TIPOS.map((h) => (
                        <button key={h.id} type="button" onClick={() => initPages(h.id)} className="text-left p-3 rounded-2xl border text-[13px]"
                          style={{ borderColor: unirTipo === h.id ? h.color : "var(--md-outline-variant)", background: unirTipo === h.id ? `${h.color}14` : "white" }}>
                          <span className="font-medium block">{h.label}</span>
                        </button>
                      ))}
                      <button type="button" onClick={() => initPages("todo")} className="text-left p-3 rounded-2xl border text-[13px]"
                        style={{ borderColor: unirTipo === "todo" ? "var(--md-primary)" : "var(--md-outline-variant)" }}>
                        <span className="font-medium block">PDF completo</span>
                      </button>
                    </div>
                    <div className="flex justify-end"><button type="button" className="md-btn-filled !h-9 !px-4 text-[13px]" onClick={() => setUnirStep(2)}>Siguiente</button></div>
                  </>
                )}
                {unirStep === 2 && (
                  <>
                    <p className="text-[13px] text-slate-600">Páginas por guía:</p>
                    {selectedGuias.map((g) => {
                      const n = g.totalPaginas || 8;
                      const sel = new Set(unirPages[g.id] || []);
                      return (
                        <div key={g.id} className="rounded-2xl border p-3" style={{ borderColor: "var(--md-outline-variant)" }}>
                          <p className="text-[13px] font-medium mb-2">{g.numeroGuia} · {g.zona} <span className="text-slate-500 font-normal">({sel.size} pág.)</span></p>
                          <div className="flex flex-wrap gap-1.5">
                            {Array.from({ length: n }, (_, i) => i + 1).map((p) => {
                              const on = sel.has(p);
                              return (
                                <button key={p} type="button" onClick={() => togglePage(g.id, p)}
                                  className="min-w-[2.25rem] h-9 px-1 rounded-lg border text-[12px] font-medium"
                                  style={{ background: on ? "var(--md-primary)" : "white", color: on ? "var(--md-on-primary)" : "inherit" }}>{p}</button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                    <div className="flex justify-between">
                      <button type="button" className="text-[13px] underline" onClick={() => setUnirStep(1)}>Atrás</button>
                      <button type="button" className="md-btn-filled !h-9 !px-4 text-[13px]" onClick={() => setUnirStep(3)}>Siguiente</button>
                    </div>
                  </>
                )}
                {unirStep === 3 && (
                  <>
                    <input value={unirNombre} onChange={(e) => setUnirNombre(e.target.value)} className="md-field w-full" placeholder="Nombre del compilado *" />
                    <textarea value={unirDesc} onChange={(e) => setUnirDesc(e.target.value)} rows={3} className="md-field w-full" placeholder="Observación / descripción" />
                    <div>
                      <label className="text-[12px] font-medium flex items-center gap-1 mb-1"><Link2 size={14} /> Lote de producción</label>
                      <input value={unirLote} onChange={(e) => setUnirLote(e.target.value)} className="md-field w-full" placeholder="Ej. 2324025235535" />
                    </div>
                    <div className="flex justify-between">
                      <button type="button" className="text-[13px] underline" onClick={() => setUnirStep(2)}>Atrás</button>
                      <button type="button" disabled={unirBusy} className="md-btn-filled !h-9 !px-4 text-[13px]" onClick={confirmarUnir}>{unirBusy ? "Generando…" : "Crear compilado"}</button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

function Stat({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return (
    <div className="p-4 rounded-2xl border bg-white flex items-center gap-3" style={{ borderColor: "var(--md-outline-variant)" }}>
      <div className="text-[var(--md-primary)]">{icon}</div>
      <div>
        <p className="text-[20px] font-semibold">{value.toLocaleString()}</p>
        <p className="text-[12px] text-slate-500">{label}</p>
      </div>
    </div>
  );
}
