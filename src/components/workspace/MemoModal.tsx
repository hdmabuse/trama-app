"use client";

import React, { useState } from "react";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { BottomSheet } from "./BottomSheet";
import { Ic, ic } from "./icons";
import type { Doc } from "./types";

interface MemoModalProps {
  documents: Doc[];
  defaultLinkedDocId?: string | null;
  onClose: () => void;
  onSave: (title: string, content: string, linkedDocumentId: string | null) => Promise<boolean>;
}

export function MemoModal({ documents, defaultLinkedDocId, onClose, onSave }: MemoModalProps) {
  const bp = useBreakpoint();
  const [title, setTitle] = useState("");
  const [memoContent, setMemoContent] = useState("");
  const [linkedDocId, setLinkedDocId] = useState<string | null>(defaultLinkedDocId || null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const linkableDocs = documents.filter((d) => d.type !== "MEMO");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !memoContent.trim()) return;
    setError(null);
    setSaving(true);
    try {
      const success = await onSave(title.trim(), memoContent.trim(), linkedDocId);
      if (!success) {
        setError("Erro ao criar memorando. Tente novamente.");
        setSaving(false);
      }
    } catch (err) {
      setError("Erro inesperado ao criar memorando.");
      setSaving(false);
    }
  }

  const modalContent = (
    <div className={bp === "mobile" ? "" : "bg-white rounded-xl shadow-xl p-6 w-full max-w-lg"}>
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <Ic d={ic.memo} className="w-4 h-4 text-amber-500" />
          <h3 className="text-base font-semibold text-stone-800">Novo Memorando</h3>
        </div>
        <button onClick={onClose} className="text-stone-400 hover:text-stone-600">
          <Ic d={ic.x} className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-stone-400 mb-4">
        Memorandos são reflexões analíticas que podem ser codificados como qualquer documento.
      </p>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg px-3 py-2 mb-3">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
          required
          className={`w-full px-3 py-2 rounded-lg border border-stone-200 mb-3 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 ${bp === "mobile" ? "text-base" : "text-sm"}`}
          placeholder="Título do memorando"
        />

        <textarea
          value={memoContent}
          onChange={(e) => setMemoContent(e.target.value)}
          rows={8}
          required
          className={`w-full px-3 py-2 rounded-lg border border-stone-200 mb-3 resize-none focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-mono leading-relaxed ${bp === "mobile" ? "text-base" : "text-sm"}`}
          placeholder="Escreva sua reflexão, hipótese ou observação analítica..."
        />

        <div className="mb-4">
          <label className="text-[11px] font-medium text-stone-400 uppercase tracking-wider block mb-1.5">
            Vincular a documento (opcional)
          </label>
          <select
            value={linkedDocId || ""}
            onChange={(e) => setLinkedDocId(e.target.value || null)}
            className={`w-full px-3 py-2 rounded-lg border border-stone-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30 bg-white ${bp === "mobile" ? "text-base" : "text-sm"}`}
          >
            <option value="">Nenhum</option>
            {linkableDocs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[11px] text-stone-400">
            {memoContent.split(/\s+/).filter(Boolean).length} palavras
          </span>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={`px-3 py-1.5 text-stone-500 ${bp === "mobile" ? "min-h-[44px] py-2 text-base" : "text-sm"}`} disabled={saving}>
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!title.trim() || !memoContent.trim() || saving}
              className={`px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-lg disabled:opacity-50 transition flex items-center gap-1.5 ${bp === "mobile" ? "min-h-[44px] py-2 text-base" : "text-sm"}`}
            >
              <Ic d={ic.memo} className="w-3 h-3" />
              {saving ? "Salvando..." : "Criar memorando"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );

  if (bp === "mobile") {
    return (
      <BottomSheet isOpen={true} onClose={onClose} snapPoints={[0.8]}>
        {modalContent}
      </BottomSheet>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}>
        {modalContent}
      </div>
    </div>
  );
}
