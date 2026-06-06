"use client";

import React from "react";
import { Ic, ic } from "./icons";

interface MobileBottomNavProps {
  activeTab: "docs" | "text" | "codes" | "themes";
  onTabChange: (tab: "docs" | "text" | "codes" | "themes") => void;
  hasSelection?: boolean;
}

const tabs = [
  { key: "docs" as const, label: "Docs", icon: ic.doc },
  { key: "text" as const, label: "Texto", icon: ic.memo },
  { key: "codes" as const, label: "Códigos", icon: ic.tag },
  { key: "themes" as const, label: "Temas", icon: ic.grid },
];

export function MobileBottomNav({ activeTab, onTabChange, hasSelection }: MobileBottomNavProps) {
  return (
    <nav
      className="h-14 border-t border-stone-200 bg-white flex shrink-0"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {tabs.map((tab) => (
        <button
          key={tab.key}
          onClick={() => onTabChange(tab.key)}
          className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition min-h-[44px] ${
            activeTab === tab.key ? "text-trama-500" : "text-stone-400"
          }`}
        >
          <div className="relative">
            <Ic d={tab.icon} className="w-5 h-5" />
            {tab.key === "text" && hasSelection && (
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-argila rounded-full" />
            )}
          </div>
          <span className={`text-[10px] ${activeTab === tab.key ? "font-medium" : ""}`}>{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}
