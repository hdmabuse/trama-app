"use client";

import React, { useRef, useEffect } from "react";
import Link from "next/link";
import { Ic, ic } from "./workspace/icons";

interface MobileSidebarProps {
  projects: { id: string; name: string; color: string }[];
  isOpen: boolean;
  onClose: () => void;
}

export function MobileSidebar({ projects, isOpen, onClose }: MobileSidebarProps) {
  const startX = useRef(0);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  function handleTouchStart(e: React.TouchEvent) {
    startX.current = e.touches[0].clientX;
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (!panelRef.current) return;
    const currentX = e.touches[0].clientX;
    const delta = currentX - startX.current;
    if (delta < 0) {
      panelRef.current.style.transform = `translateX(${delta}px)`;
    }
  }

  function handleTouchEnd() {
    if (!panelRef.current) return;
    panelRef.current.style.transform = "";
    const transform = panelRef.current.style.transform;
    const match = transform.match(/translateX\(([-\d.]+)px\)/);
    if (match && parseFloat(match[1]) < -80) {
      onClose();
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        ref={panelRef}
        className="absolute top-0 left-0 bottom-0 w-72 max-w-[85vw] bg-stone-50 flex flex-col shadow-xl"
        style={{ transform: "translateX(-100%)" }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="p-4 border-b border-stone-200 flex items-center justify-between">
          <Link
            href="/dashboard"
            onClick={onClose}
            className="text-xl font-black text-trama-500 tracking-tight"
          >
            trama
          </Link>
          <button onClick={onClose} className="p-2 text-stone-400 hover:text-stone-600">
            <Ic d={ic.x} className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-3">
          <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider">Projetos</span>
        </div>

        <nav className="flex-1 overflow-y-auto px-2">
          {projects.map((p) => (
            <Link
              key={p.id}
              href={`/projeto/${p.id}`}
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2.5 text-sm text-stone-600 hover:bg-stone-100 rounded-lg mb-0.5"
            >
              <span className="w-2 h-2 rounded-sm" style={{ background: p.color }} />
              <span className="truncate">{p.name}</span>
            </Link>
          ))}
        </nav>

        <div className="border-t border-stone-200 p-4">
          <Link
            href="/billing/manage"
            onClick={onClose}
            className="flex items-center gap-2 text-sm text-stone-400 hover:text-stone-600"
          >
            <Ic d={ic.download} className="w-4 h-4" />
            Billing
          </Link>
        </div>
      </div>
    </div>
  );
}
