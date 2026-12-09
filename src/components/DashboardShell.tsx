"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Sidebar from "@/components/Sidebar";

export default function DashboardShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen bg-[var(--md-surface)]">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
      <div className="min-w-0 min-h-screen flex-1">{children}</div>
    </div>
  );
}
