"use client";

import React from "react";
import { Ic, ic } from "./icons";

interface CodingFABProps {
  visible: boolean;
  onClick: () => void;
}

export function CodingFAB({ visible, onClick }: CodingFABProps) {
  return (
    <button
      onClick={onClick}
      className={`fixed bottom-20 right-4 w-14 h-14 bg-trama-500 hover:bg-trama-600 text-white rounded-full shadow-lg flex items-center justify-center transition-all z-40 ${
        visible ? "scale-100 opacity-100" : "scale-0 opacity-0 pointer-events-none"
      }`}
      style={{ transition: "transform 0.2s ease-out, opacity 0.2s ease-out" }}
      aria-label="Codificar texto selecionado"
    >
      <Ic d={ic.tag} className="w-6 h-6" />
    </button>
  );
}
