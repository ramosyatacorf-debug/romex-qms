import { redirect } from "next/navigation";

/** Compatibilidad: Registro de Prensas ahora vive dentro de Físico Químico */
export default function PrensasRedirectPage() {
  redirect("/dashboard/fisico-quimico/registro-prensas");
}
