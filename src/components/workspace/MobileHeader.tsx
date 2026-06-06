"use client";

import React from "react";
import { Ic, ic } from "./icons";

interface MobileHeaderProps {
  projectName: string;
  onMenuOpen: () => void;
  onSearchOpen: () => void;
  onMoreOpen: () => void;
}

export function MobileHeader({ projectName, onMenuOpen, onSearchOpen, onMoreOpen }: MobileHeaderProps) {
  return (
    <header className="h-12 bg-white border-b border-stone-200 flex items-center px-3 gap-2 shrink-0">
      <button
        onClick={onMenuOpen}
        className="min-w-[44px] min-h-[44px] flex items-center justify-center -ml-2 text-stone-500 hover:text-stone-700 transition"
        aria-label="Abrir menu"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <span className="flex-1 text-sm font-semibold text-stone-800 truncate text-center">{projectName}</span>

      <div className="flex gap-1">
        <button
          onClick={onSearchOpen}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-500 hover:text-trama-500 transition"
          aria-label="Buscar"
        >
          <Ic d={ic.search} className="w-5 h-5" />
        </button>
        <button
          onClick={onMoreOpen}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-500 hover:text-stone-700 transition"
          aria-label="Mais opcoes"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <circle cx="12" cy="5" r="1.5" fill="currentColor" />
            <circle cx="12" cy="12" r="1.5" fill="currentColor" />
            <circle cx="12" cy="19" r="1.5" fill="currentColor" />
          </svg>
        </button>
      </div>
    </header>
  );
}
