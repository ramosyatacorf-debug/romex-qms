"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Ruta legacy: redirige al hub de registros (sin año en el nombre). */
export default function MicroAnio2026RedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/dashboard/microbiologia/registros");
  }, [router]);
  return (
    <div className="min-h-screen flex items-center justify-center text-[13px] text-slate-500">
      Redirigiendo a registros microbiológicos…
    </div>
  );
}
