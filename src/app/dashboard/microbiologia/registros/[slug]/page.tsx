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
  CheckCircle2,
  XCircle,
  Save,
  Microscope,
} from "lucide-react";
import { safeGetJSON, safeSetJSON } from "@/lib/safe-storage";
import { getMicroModule, type MicroModuleDef } from "@/lib/micro-modules";
import type { MicroRow, Turno } from "@/lib/micro-types";
import { assayFromInput, assayToDisplay, emptyAssay, makeId, assayToChart } from "@/lib/micro-types";
import MicroLoteChart from "@/components/MicroLoteChart";

type Vista = "lista" | "nuevo";

function loadList(key: string): MicroRow[] {
  const data = safeGetJSON<unknown>(key, []);
  if (!Array.isArray(data)) return [];
  return data.filter((item): item is MicroRow => {
    if (!item || typeof item !== "object") return false;
    const r = item as Record<string, unknown>;
    return typeof r.id === "string" && typeof r.fechaAnalisis === "string";
  });
}
