"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import {
  FolderOpen, Folder, Upload, Search, FileText, ChevronRight, X, Trash2, Eye,
  ArrowLeft, Package, Scale, Download, Layers, CheckSquare, Square, Tag,
  ShieldCheck, Combine, AlertTriangle, MoreVertical,
} from "lucide-react";
import {
  type Guia, type Compilado, type CompiladoFuente, type HojaTipo,
  STORAGE_GUIAS, STORAGE_COMPILADOS, autoEtiquetarPaginas, paginasDeTipo, labelHoja,
} from "@/lib/guias-types";
import { LabelModal, CalidadModal } from "@/components/GuiasModals";
import { UnirModal } from "@/components/GuiasUnirModal";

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
      (await out.copyPages(doc, doc.getPageIndices())).forEach((p) => out.addPage(p));
    }
    const merged = await out.save();
    let s = "";
    for (let i = 0; i < merged.length; i += 0x8000) s += String.fromCharCode(...merged.subarray(i, i + 0x8000));
    return `data:application/pdf;base64,${btoa(s)}`;
  } catch { return urls[0] || null; }
}
function calStyle(e: string) {
  if (e === "aprobado") return { bg: "#d1fae5", fg: "#065f46", label: "Aprobado" };
  if (e === "observado") return { bg: "#fef3c7", fg: "#92400e", label: "Observado" };
  if (e === "rechazado") return { bg: "#fee2e2", fg: "#991b1b", label: "Rechazado" };
  return { bg: "#f3f4f6", fg: "#4b5563", label: "Pendiente" };
}

export default function GuiasManager() {
  const sp = useSearchParams();
  const vista = (["carpetas", "buscar", "compilados"].includes(sp.get("vista") || "") ? sp.get("vista") : "inicio") as Vista;
  const [guias, setGuias] = useState<Guia[]>([]);
  const [compilados, setCompilados] = useState<Compilado[]>([]);
  const [anioSel, setAnioSel] = useState<number | null>(null);
  const [mesSel, setMesSel] = useState<number | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [menuId, setMenuId] = useState<string | null>(null);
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
  useEffect(() => {
    const close = () => setMenuId(null);
    if (menuId) document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menuId]);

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
  const showList = vista === "inicio" || vista === "buscar" || (vista === "carpetas" && anioSel != null && mesSel != null);
  const calStats = useMemo(() => {
    const s = { pendiente: 0, aprobado: 0, observado: 0, rechazado: 0 };
    for (const g of guias) s[(g.calidad?.estado || "pendiente") as keyof typeof s]++;
    return s;
  }, [guias]);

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

  const card = { background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)", boxShadow: "var(--md-elevation-1)" };
  const vistaHint = vista === "carpetas" ? "Archivo por año y mes" : vista === "buscar" ? "Búsqueda de guías" : vista === "compilados" ? "Expedientes unidos" : "Resumen y guías recientes";

  return (
    <DashboardShell>
      <div className="min-h-screen flex flex-col" style={{ background: "var(--md-surface)" }}>
        <header className="sticky top-0 z-20 border-b h-16" style={{ background: "var(--md-surface-container-low)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 45%, transparent)" }}>
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center gap-3">
            <Link href="/dashboard" className="p-2 rounded-full hover:bg-[var(--md-surface-container)]"><ArrowLeft size={18} /></Link>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "color-mix(in srgb, #f9a825 18%, transparent)" }}>
              <FolderOpen size={18} style={{ color: "#f9a825" }} />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-[16px] font-semibold truncate">Gestión de Guías</h1>
              <p className="text-[11px]" style={{ color: "var(--md-on-surface-variant)" }}>{vistaHint}</p>
            </div>
            <button type="button" onClick={() => setShowUpload(true)} className="md-btn-filled !h-10 !px-4 text-[13px]">
              <Upload size={15} /> <span className="hidden sm:inline">Subir guía</span>
            </button>
          </div>
        </header>

        {selectedIds.size > 0 && showList && (
          <div className="border-b sticky top-16 z-10" style={{ background: "color-mix(in srgb, var(--md-primary) 8%, var(--md-surface))", borderColor: "color-mix(in srgb, var(--md-primary) 25%, transparent)" }}>
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-3">
              <span className="text-[13px] font-medium" style={{ color: "var(--md-primary)" }}>{selectedIds.size} seleccionada(s)</span>
              <div className="flex-1" />
              <button type="button" onClick={() => setSelectedIds(new Set())} className="text-[13px] px-3 py-1.5 rounded-full border" style={{ borderColor: "var(--md-outline-variant)" }}>Cancelar</button>
              <button type="button" onClick={openUnir} disabled={selectedIds.size < 2} className="md-btn-filled !h-9 !px-4 text-[13px] disabled:opacity-40"><Combine size={15} /> Unir hojas</button>
            </div>
          </div>
        )}

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
          {saveError && <p className="text-[13px] text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-3">{saveError}</p>}

          {vista === "inicio" && (
            <section className="space-y-6">
              <div>
                <h2 className="text-[12px] font-medium uppercase tracking-[0.08em] mb-3" style={{ color: "var(--md-on-surface-variant)" }}>Indicadores</h2>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <Kpi icon={<FileText size={18} />} label="Guías" value={guias.length} accent="#f9a825" />
                  <Kpi icon={<Layers size={18} />} label="Compilados" value={compilados.length} accent="var(--md-primary)" />
                  <Kpi icon={<Package size={18} />} label="Sacos" value={guias.reduce((s, g) => s + g.sacos, 0)} accent="#00838f" />
                  <Kpi icon={<Scale size={18} />} label="Kilos" value={guias.reduce((s, g) => s + g.kilos, 0)} accent="#2e7d32" />
                </div>
              </div>
              <div>
                <h2 className="text-[12px] font-medium uppercase tracking-[0.08em] mb-3" style={{ color: "var(--md-on-surface-variant)" }}>Calidad de grano</h2>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <Kpi icon={<AlertTriangle size={18} />} label="Pendiente" value={calStats.pendiente} accent="#6b7280" />
                  <Kpi icon={<ShieldCheck size={18} />} label="Aprobado" value={calStats.aprobado} accent="#059669" />
                  <Kpi icon={<Tag size={18} />} label="Observado" value={calStats.observado} accent="#d97706" />
                  <Kpi icon={<X size={18} />} label="Rechazado" value={calStats.rechazado} accent="#dc2626" />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <h2 className="text-[12px] font-medium uppercase tracking-[0.08em]" style={{ color: "var(--md-on-surface-variant)" }}>Guías recientes</h2>
                {guiasFiltradas.length > 0 && (
                  <button type="button" onClick={() => setSelectedIds(new Set(guiasFiltradas.map((g) => g.id)))} className="text-[12px] font-medium" style={{ color: "var(--md-primary)" }}>Seleccionar todas</button>
                )}
              </div>
            </section>
          )}

          {vista === "buscar" && (
            <section className="space-y-3">
              <h2 className="text-[12px] font-medium uppercase tracking-[0.08em]" style={{ color: "var(--md-on-surface-variant)" }}>Buscar</h2>
              <div className="relative max-w-xl">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Número, zona, lote…" className="md-field w-full !pl-10 !h-11" autoFocus />
              </div>
            </section>
          )}

          {vista === "carpetas" && (
            <section className="space-y-4">
              <h2 className="text-[12px] font-medium uppercase tracking-[0.08em]" style={{ color: "var(--md-on-surface-variant)" }}>Archivo por fecha</h2>
              {anioSel == null ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {anios.length === 0 ? <p className="col-span-full text-center py-8 text-slate-500">No hay años.</p> : anios.map((a) => (
                    <button key={a} type="button" onClick={() => setAnioSel(a)} className="flex items-center gap-3 p-4 rounded-2xl border text-left" style={card}>
                      <Folder size={22} style={{ color: "#f9a825" }} />
                      <div><p className="font-semibold text-[16px]">{a}</p><p className="text-[11px] text-slate-500">{guias.filter((g) => g.anio === a).length} guías</p></div>
                      <ChevronRight size={16} className="ml-auto opacity-40" />
                    </button>
                  ))}
                </div>
              ) : mesSel == null ? (
                <div className="space-y-3">
                  <button type="button" onClick={() => setAnioSel(null)} className="text-[13px] font-medium" style={{ color: "var(--md-primary)" }}>← Años</button>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {mesesEnAnio.map((m) => (
                      <button key={m} type="button" onClick={() => setMesSel(m)} className="flex items-center gap-3 p-4 rounded-2xl border text-left" style={card}>
                        <Folder size={20} className="text-[var(--md-primary)]" />
                        <div><p className="font-medium">{MESES[m]}</p><p className="text-[11px] text-slate-500">{guias.filter((g) => g.anio === anioSel && g.mes === m).length} guías</p></div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setMesSel(null)} className="text-[13px] font-medium" style={{ color: "var(--md-primary)" }}>← {anioSel} / {MESES[mesSel]}</button>
              )}
            </section>
          )}

          {showList && (
            <section className="space-y-3">
              {guiasFiltradas.length === 0 ? (
                <div className="rounded-2xl border border-dashed py-14 text-center" style={{ borderColor: "var(--md-outline-variant)", background: "var(--md-surface-container-low)" }}>
                  <FileText size={32} className="mx-auto mb-3 opacity-30" />
                  <p className="font-medium mb-1">{vista === "inicio" ? "Aún no hay guías" : "Sin resultados"}</p>
                  {vista === "inicio" && <button type="button" onClick={() => setShowUpload(true)} className="md-btn-filled !h-10 !px-5 text-[13px] mt-4"><Upload size={15} /> Subir guía</button>}
                </div>
              ) : guiasFiltradas.map((g) => {
                const sel = selectedIds.has(g.id);
                const cal = calStyle(g.calidad?.estado || "pendiente");
                const open = menuId === g.id;
                return (
                  <article key={g.id} className="rounded-2xl border overflow-hidden" style={{ ...card, borderColor: sel ? "var(--md-primary)" : card.borderColor, boxShadow: sel ? "0 0 0 1px var(--md-primary)" : card.boxShadow }}>
                    <div className="flex">
                      <button type="button" onClick={() => toggleSelect(g.id)} className="w-12 shrink-0 flex items-center justify-center border-r" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 40%, transparent)", background: sel ? "color-mix(in srgb, var(--md-primary) 8%, transparent)" : undefined }}>
                        {sel ? <CheckSquare size={18} style={{ color: "var(--md-primary)" }} /> : <Square size={18} className="text-slate-400" />}
                      </button>
                      <div className="flex-1 min-w-0 p-4">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <p className="text-[15px] font-semibold">{g.numeroGuia}</p>
                          <span className="text-[12px] px-2 py-0.5 rounded-full" style={{ background: "var(--md-surface-container)" }}>{g.zona}</span>
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-medium" style={{ background: cal.bg, color: cal.fg }}>{cal.label}</span>
                        </div>
                        <p className="text-[12px] text-slate-500">{g.fechaRecepcion} · {g.sacos} sacos · {g.kilos.toLocaleString()} kg</p>
                      </div>
                      <div className="hidden sm:flex items-center px-2 border-l" style={{ borderColor: "color-mix(in srgb, var(--md-outline-variant) 40%, transparent)" }}>
                        <button type="button" onClick={() => openPdf(g.fileData)} className="p-2 rounded-full hover:bg-[var(--md-surface-container)]"><Eye size={16} /></button>
                        <button type="button" onClick={() => downloadPdf(g.fileData, g.fileName)} className="p-2 rounded-full hover:bg-[var(--md-surface-container)]"><Download size={16} /></button>
                      </div>
                      <div className="relative flex items-center px-2">
                        <button type="button" onClick={(e) => { e.stopPropagation(); setMenuId(open ? null : g.id); }} className="p-2 rounded-full hover:bg-[var(--md-surface-container)]"><MoreVertical size={18} /></button>
                        {open && (
                          <div className="absolute right-2 top-full mt-1 z-30 w-52 rounded-xl border bg-white py-1 shadow-lg" onClick={(e) => e.stopPropagation()}>
                            <button type="button" className="w-full flex items-center gap-2 px-3 py-2 text-[13px] hover:bg-slate-50" onClick={() => { setLabelGuia(g); setMenuId(null); }}><Tag size={15} /> Etiquetar</button>
                            <button type="button" className="w-full flex items-center gap-2 px-3 py-2 text-[13px] hover:bg-slate-50" onClick={() => { setCalidadGuia(g); setMenuId(null); }}><ShieldCheck size={15} /> Calidad</button>
                            <button type="button" className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-red-600 hover:bg-red-50" onClick={() => { setMenuId(null); if (confirm("¿Eliminar?")) persist(guias.filter((x) => x.id !== g.id)); }}><Trash2 size={15} /> Eliminar</button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {vista === "compilados" && (
            <section className="space-y-4">
              <h2 className="text-[12px] font-medium uppercase tracking-[0.08em]" style={{ color: "var(--md-on-surface-variant)" }}>Expedientes unidos</h2>
              {compilados.length === 0 ? (
                <p className="text-center py-12 text-slate-500">Selecciona 2+ guías y usa Unir hojas.</p>
              ) : compilados.map((c) => (
                <article key={c.id} className="rounded-2xl border p-4 flex gap-3" style={card}>
                  <Layers size={18} className="text-[var(--md-primary)] shrink-0 mt-1" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">{c.nombre}</p>
                    <p className="text-[12px] text-slate-500">{c.fuentes.length} guías · {c.sacosTotal} sacos · {c.kilosTotal.toLocaleString()} kg</p>
                  </div>
                  {c.fileData && <button type="button" onClick={() => openPdf(c.fileData!)} className="p-2"><Eye size={16} /></button>}
                  <button type="button" className="p-2 text-red-600" onClick={() => { if (confirm("¿Eliminar?")) { const n = compilados.filter((x) => x.id !== c.id); safeSetJSON(STORAGE_COMPILADOS, n); setCompilados(n); } }}><Trash2 size={16} /></button>
                </article>
              ))}
            </section>
          )}
        </main>

        {showUpload && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-5">
              <div className="flex justify-between mb-4"><h2 className="text-[17px] font-semibold">Nueva guía</h2><button type="button" onClick={() => setShowUpload(false)}><X size={18} /></button></div>
              <form onSubmit={handleUpload} className="space-y-3">
                <input required value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="Número *" className="md-field w-full" />
                <input value={zona} onChange={(e) => setZona(e.target.value)} placeholder="Zona" className="md-field w-full" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" value={sacos} onChange={(e) => setSacos(e.target.value)} placeholder="Sacos" className="md-field w-full" />
                  <input type="number" value={kilos} onChange={(e) => setKilos(e.target.value)} placeholder="Kilos" className="md-field w-full" />
                </div>
                <input required type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="md-field w-full" />
                <input required type="file" accept="application/pdf,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="block w-full text-[13px]" />
                <button type="submit" disabled={uploading} className="md-btn-filled w-full">{uploading ? "…" : "Guardar"}</button>
              </form>
            </div>
          </div>
        )}

        {labelGuia && <LabelModal guia={labelGuia} onClose={() => setLabelGuia(null)} onAuto={() => { const n = labelGuia.totalPaginas || 8; const u = { ...labelGuia, totalPaginas: n, pageLabels: autoEtiquetarPaginas(n) }; persistGuia(u); setLabelGuia(u); }} onSave={(total, labels) => { persistGuia({ ...labelGuia, totalPaginas: total, pageLabels: labels }); setLabelGuia(null); }} />}
        {calidadGuia && <CalidadModal guia={calidadGuia} onClose={() => setCalidadGuia(null)} onSave={(calidad) => { persistGuia({ ...calidadGuia, calidad }); setCalidadGuia(null); }} />}

        <UnirModal open={showUnir} onClose={() => setShowUnir(false)} selectedGuias={selectedGuias} unirStep={unirStep} setUnirStep={setUnirStep} unirTipo={unirTipo} initPages={initPages} unirPages={unirPages} togglePage={togglePage} unirNombre={unirNombre} setUnirNombre={setUnirNombre} unirDesc={unirDesc} setUnirDesc={setUnirDesc} unirLote={unirLote} setUnirLote={setUnirLote} unirBusy={unirBusy} confirmarUnir={confirmarUnir} />
      </div>
    </DashboardShell>
  );
}

function Kpi({ icon, label, value, accent }: { icon: ReactNode; label: string; value: number; accent: string }) {
  return (
    <div className="p-4 rounded-2xl border flex flex-col gap-2" style={{ background: "var(--md-surface-container-lowest)", borderColor: "color-mix(in srgb, var(--md-outline-variant) 55%, transparent)", boxShadow: "var(--md-elevation-1)" }}>
      <div style={{ color: accent }}>{icon}</div>
      <p className="text-[22px] font-semibold tabular-nums leading-none">{value.toLocaleString()}</p>
      <p className="text-[12px] font-medium text-slate-500">{label}</p>
    </div>
  );
}
