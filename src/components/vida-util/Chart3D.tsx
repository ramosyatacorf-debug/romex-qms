"use client";

import { useCallback, useEffect, useRef } from "react";
import { formatVal } from "@/lib/vida-util/helpers";
import type { ParamDef, ProductDef, RecordRow } from "@/lib/vida-util/types";

type Cam = { yaw: number; pitch: number; zoom: number };

type Palette = { front: string; top: string; side: string; left: string };

interface Chart3DProps {
  product: ProductDef;
  baseline: RecordRow;
  compRecord: RecordRow;
  params: ParamDef[];
  compareLabel: string;
}

function project3D(nx: number, ny: number, nz: number, w: number, h: number, cam: Cam) {
  const cosY = Math.cos(cam.yaw), sinY = Math.sin(cam.yaw);
  const cosP = Math.cos(cam.pitch), sinP = Math.sin(cam.pitch);
  const x1 = nx * cosY - ny * sinY;
  const y1 = nx * sinY + ny * cosY;
  const z1 = nz;
  const y2 = y1 * cosP - z1 * sinP;
  const z2 = y1 * sinP + z1 * cosP;
  const scale = Math.min(w, h) * 0.34 * cam.zoom;
  const persp = 3.8 / (3.8 + y2 * 0.5);
  return { sx: w * 0.5 + x1 * scale * persp, sy: h * 0.53 - z2 * scale * persp, depth: y2 };
}

function drawSolidPrism(
  ctx: CanvasRenderingContext2D,
  x0: number, x1: number, y0: number, y1: number, z0: number, z1: number,
  colors: Palette,
  w: number, h: number, cam: Cam
) {
  const p000 = project3D(x0, y0, z0, w, h, cam);
  const p100 = project3D(x1, y0, z0, w, h, cam);
  const p110 = project3D(x1, y1, z0, w, h, cam);
  const p010 = project3D(x0, y1, z0, w, h, cam);
  const p001 = project3D(x0, y0, z1, w, h, cam);
  const p101 = project3D(x1, y0, z1, w, h, cam);
  const p111 = project3D(x1, y1, z1, w, h, cam);
  const p011 = project3D(x0, y1, z1, w, h, cam);

  const faces = [
    { pts: [p000, p100, p110, p010], color: colors.side, avgDepth: 0 },
    { pts: [p010, p110, p111, p011], color: colors.side, avgDepth: 0 },
    { pts: [p000, p010, p011, p001], color: colors.left, avgDepth: 0 },
    { pts: [p100, p110, p111, p101], color: colors.side, avgDepth: 0 },
    { pts: [p000, p100, p101, p001], color: colors.front, avgDepth: 0 },
    { pts: [p001, p101, p111, p011], color: colors.top, avgDepth: 0 },
  ];
  faces.forEach((f) => {
    f.avgDepth = f.pts.reduce((s, p) => s + p.depth, 0) / 4;
  });
  faces.sort((a, b) => b.avgDepth - a.avgDepth);

  faces.forEach((f) => {
    ctx.beginPath();
    f.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
    ctx.closePath();
    ctx.fillStyle = f.color;
    ctx.fill();
    ctx.strokeStyle = "rgba(15, 23, 42, 0.45)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  });
}

export default function Chart3D({
  product,
  baseline,
  compRecord,
  params,
  compareLabel,
}: Chart3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const camRef = useRef<Cam>({ yaw: -0.42, pitch: 0.34, zoom: 1.08 });
  const isDragging = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });
  const projectedBars = useRef<
    Array<{ hitX: number; hitY: number; pm: ParamDef; rec: RecordRow; series: string }>
  >([]);
  const ctxData = useRef({ product, baseline, compRecord, params, compareLabel });
  ctxData.current = { product, baseline, compRecord, params, compareLabel };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(360, rect.width);
    const h = Math.max(380, rect.height);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const cam = camRef.current;
    const { baseline: baseRec, compRecord: compRec, params: activeParams, compareLabel: cLabel } =
      ctxData.current;
    const zFloor = -0.6;
    const zCeil = 0.8;

    // Grid
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const t = -1.05 + (i * 2.1) / 4;
      const f1 = project3D(t, -0.75, zFloor, w, h, cam);
      const f2 = project3D(t, 0.75, zFloor, w, h, cam);
      ctx.beginPath();
      ctx.moveTo(f1.sx, f1.sy);
      ctx.lineTo(f2.sx, f2.sy);
      ctx.stroke();
      const zLevel = zFloor + (i / 4) * (zCeil - zFloor);
      const b1 = project3D(-1.05, 0.75, zLevel, w, h, cam);
      const b2 = project3D(1.05, 0.75, zLevel, w, h, cam);
      ctx.beginPath();
      ctx.moveTo(b1.sx, b1.sy);
      ctx.lineTo(b2.sx, b2.sy);
      ctx.stroke();
    }
    [-0.75, 0, 0.75].forEach((ny) => {
      const f3 = project3D(-1.05, ny, zFloor, w, h, cam);
      const f4 = project3D(1.05, ny, zFloor, w, h, cam);
      ctx.beginPath();
      ctx.moveTo(f3.sx, f3.sy);
      ctx.lineTo(f4.sx, f4.sy);
      ctx.stroke();
    });

    const allVals: number[] = [];
    activeParams.forEach((p) => {
      const v1 = (baseRec as unknown as Record<string, unknown>)[p.key];
      if (typeof v1 === "number") allVals.push(v1);
      const v2 = (compRec as unknown as Record<string, unknown>)[p.key];
      if (typeof v2 === "number") allVals.push(v2);
    });
    const maxV = Math.max(...allVals, 1) * 1.15;

    // Axis labels
    const zBot = project3D(-1.05, 0.75, zFloor, w, h, cam);
    const zTop = project3D(-1.05, 0.75, zCeil, w, h, cam);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(zBot.sx, zBot.sy);
    ctx.lineTo(zTop.sx, zTop.sy);
    ctx.stroke();
    ctx.fillStyle = "#334155";
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) {
      const zLevel = zFloor + (i / 4) * (zCeil - zFloor);
      const pt = project3D(-1.08, 0.75, zLevel, w, h, cam);
      const tickVal = (i / 4) * maxV;
      const fmt = tickVal >= 10 ? Math.round(tickVal) : tickVal.toFixed(1);
      ctx.fillText(String(fmt), pt.sx - 6, pt.sy + 4);
    }

    const bluePalette: Palette = { front: "#3b82f6", top: "#60a5fa", side: "#1d4ed8", left: "#2563eb" };
    const redPalette: Palette = { front: "#be123c", top: "#e11d48", side: "#881337", left: "#9f1239" };

    type Bar = {
      pm: ParamDef;
      rec: RecordRow;
      series: string;
      nx: number;
      ny: number;
      nz: number;
      palette: Palette;
      depth: number;
    };
    const bars: Bar[] = [];
    const halfW = Math.min(0.095, 0.85 / Math.max(1, activeParams.length));
    const halfD = 0.16;

    activeParams.forEach((pm, idx) => {
      const nx = activeParams.length === 1 ? 0 : -0.88 + (idx / (activeParams.length - 1)) * 1.76;
      const cVal = (compRec as unknown as Record<string, unknown>)[pm.key];
      if (typeof cVal === "number") {
        const normH = cVal === 0 ? 0.014 : Math.max(0.03, cVal / maxV);
        const nz = zFloor + normH * (zCeil - zFloor);
        const centerProj = project3D(nx, 0.35, nz, w, h, cam);
        bars.push({
          pm, rec: compRec, series: cLabel,
          nx, ny: 0.35, nz, palette: redPalette, depth: centerProj.depth,
        });
      }
      const bVal = (baseRec as unknown as Record<string, unknown>)[pm.key];
      if (typeof bVal === "number") {
        const normH = bVal === 0 ? 0.014 : Math.max(0.03, bVal / maxV);
        const nz = zFloor + normH * (zCeil - zFloor);
        const centerProj = project3D(nx, -0.35, nz, w, h, cam);
        bars.push({
          pm, rec: baseRec, series: "Base fija",
          nx, ny: -0.35, nz, palette: bluePalette, depth: centerProj.depth,
        });
      }
    });

    bars.sort((a, b) => b.depth - a.depth);
    projectedBars.current = [];

    bars.forEach((b) => {
      drawSolidPrism(
        ctx,
        b.nx - halfW, b.nx + halfW,
        b.ny - halfD, b.ny + halfD,
        zFloor, b.nz,
        b.palette, w, h, cam
      );
      const topCenter = project3D(b.nx, b.ny, b.nz, w, h, cam);
      const txt = formatVal(b.rec, b.pm.key);
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(255,255,255,0.92)";
      ctx.strokeText(txt, topCenter.sx, topCenter.sy - 8);
      ctx.fillStyle = "#0f172a";
      ctx.fillText(txt, topCenter.sx, topCenter.sy - 8);
      projectedBars.current.push({ ...b, hitX: topCenter.sx, hitY: topCenter.sy });
    });

    activeParams.forEach((pm, idx) => {
      const nx = activeParams.length === 1 ? 0 : -0.88 + (idx / (activeParams.length - 1)) * 1.76;
      const lblPt = project3D(nx, -0.85, zFloor, w, h, cam);
      ctx.fillStyle = "#1e293b";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(pm.label, lblPt.sx, lblPt.sy + 16);
    });
  }, []);

  useEffect(() => {
    draw();
  }, [draw, product, baseline, compRecord, params, compareLabel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onDown = (e: MouseEvent) => {
      isDragging.current = true;
      lastMouse.current = { x: e.clientX, y: e.clientY };
    };
    const onUp = () => {
      isDragging.current = false;
    };
    const onMove = (e: MouseEvent) => {
      if (isDragging.current) {
        camRef.current.yaw += (e.clientX - lastMouse.current.x) * 0.008;
        camRef.current.pitch = Math.max(
          -1,
          Math.min(1, camRef.current.pitch + (e.clientY - lastMouse.current.y) * 0.008)
        );
        lastMouse.current = { x: e.clientX, y: e.clientY };
        draw();
        tipRef.current?.classList.add("hidden");
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const hit = projectedBars.current.find(
        (b) => Math.abs(b.hitX - mx) <= 24 && Math.abs(b.hitY - my) <= 50
      );
      const tip = tipRef.current;
      if (hit && tip) {
        tip.innerHTML = `
          <div class="font-bold text-white">${ctxData.current.product.name} · ${hit.pm.label}</div>
          <div class="text-sky-300">${hit.series} (Lote ${hit.rec.lot})</div>
          <div class="text-amber-200 font-mono">Valor: ${formatVal(hit.rec, hit.pm.key)}</div>
        `;
        tip.style.left = `${Math.min(e.clientX + 12, window.innerWidth - 250)}px`;
        tip.style.top = `${Math.min(e.clientY + 12, window.innerHeight - 100)}px`;
        tip.classList.remove("hidden");
      } else {
        tip?.classList.add("hidden");
      }
    };
    const onLeave = () => tipRef.current?.classList.add("hidden");
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camRef.current.zoom = Math.max(0.65, Math.min(1.9, camRef.current.zoom - e.deltaY * 0.001));
      draw();
    };
    const onResize = () => draw();

    canvas.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("mousemove", onMove);
    canvas.addEventListener("mousemove", onMove);
    canvas.addEventListener("mouseleave", onLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", onResize);

    return () => {
      canvas.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("mousemove", onMove);
      canvas.removeEventListener("mousemove", onMove);
      canvas.removeEventListener("mouseleave", onLeave);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
    };
  }, [draw]);

  return (
    <div
      className="relative w-full h-[470px] rounded-xl border overflow-hidden select-none"
      style={{
        background: "color-mix(in srgb, var(--md-surface-container) 70%, transparent)",
        borderColor: "color-mix(in srgb, var(--md-outline-variant) 50%, transparent)",
      }}
    >
      <canvas ref={canvasRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <div
        ref={tipRef}
        className="fixed z-50 pointer-events-none hidden text-xs rounded-xl px-3 py-2 shadow-lg border border-slate-700 bg-slate-900 text-white"
      />
    </div>
  );
}
