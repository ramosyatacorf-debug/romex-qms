"use client";

import dynamic from "next/dynamic";

const GuiasManager = dynamic(() => import("@/components/GuiasManager"), { ssr: false });

export default function GuiasPage() {
  return <GuiasManager />;
}
