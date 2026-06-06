"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useWorkspaceHandlers } from "@/lib/useWorkspaceHandlers";
import { MobileHeader } from "./MobileHeader";
import { MobileBottomNav } from "./MobileBottomNav";
import { DocumentPanel } from "./DocumentPanel";
import { TextReader } from "./TextReader";
import { CodePanel } from "./CodePanel";
import { ThemePanel } from "./ThemePanel";
import { BottomSheet } from "./BottomSheet";
import { CodingFAB } from "./CodingFAB";
import type { Project } from "./types";
import { Ic, ic, COLORS } from "./icons";
import { Modal } from "./Modal";
import { UploadModal } from "./UploadModal";
import { MemoModal } from "./MemoModal";
import { SearchModal } from "./SearchModal";

const ThemeGraph = dynamic(() => import("./ThemeGraph").then(m => ({ default: m.ThemeGraph })), {
  ssr: false,
  loading: () => <div className="flex-1 flex items-center justify-center text-stone-400">Carregando grafo...</div>,
});

const ThemeManager = dynamic(() => import("./ThemeManager").then(m => ({ default: m.ThemeManager })), {
  ssr: false,
});

const ExportModal = dynamic(() => import("./ExportModal").then(m => ({ default: m.ExportModal })), {
  ssr: false,
});

type Tab = "docs" | "text" | "codes" | "themes";

interface MobileWorkspaceProps {
  project: Project;
  userId: string;
}

export function MobileWorkspace({ project, userId }: MobileWorkspaceProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("docs");
  const [showSidebar, setShowSidebar] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showNewCode, setShowNewCode] = useState(false);
  const [showNewTheme, setShowNewTheme] = useState(false);
  const [newCodeName, setNewCodeName] = useState("");
  const [newCodeColor, setNewCodeColor] = useState("#6366f1");
  const [newThemeName, setNewThemeName] = useState("");
  const [newThemeColor, setNewThemeColor] = useState("#8b5cf6");
  const [newThemeDesc, setNewThemeDesc] = useState("");

  const {
    activeDocIdx, setActiveDocIdx,
    codings, loadCodings,
    showCodingPopup, setShowCodingPopup,
    selection, setSelection,
    themeFilter, setThemeFilter,
    showUpload, setShowUpload,
    showAddDoc, setShowAddDoc,
    showSearch, setShowSearch,
    showNewMemo, setShowNewMemo,
    view, setView,
    activeDoc,
    filteredCodeIds,
    handleTextSelect,
    applyCoding,
    removeCoding,
    createCodeInline,
    addDocument,
    createTheme,
    deleteTheme,
    toggleThemeCode,
    createMemo,
    saveMemo,
    navigateToDoc,
    createThemeWithCodes,
    updateTheme,
    handleExport,
    rightTab, setRightTab,
  } = useWorkspaceHandlers(project, userId);

  const hasSelection = selection !== null;

  function handleTabChange(tab: Tab) {
    setActiveTab(tab);
  }

  function renderContent() {
    switch (activeTab) {
      case "docs":
        return (
          <DocumentPanel
            documents={project.documents}
            activeDocIdx={activeDocIdx}
            onSelect={(idx) => { setActiveDocIdx(idx); setView("document"); setActiveTab("text"); }}
            onUpload={() => setShowUpload(true)}
            onAddDoc={() => setShowAddDoc(true)}
            onNewMemo={() => setShowNewMemo(true)}
          />
        );
      case "text":
        return (
          <TextReader
            doc={activeDoc}
            projectId={project.id}
            codings={codings}
            themes={project.themes}
            themeFilter={themeFilter}
            filteredCodeIds={filteredCodeIds}
            onThemeFilterChange={setThemeFilter}
            onTextSelect={handleTextSelect}
            onRemoveCoding={removeCoding}
            onUpload={() => setShowUpload(true)}
            onSaveMemo={saveMemo}
            onNavigateToDoc={(docId) => { navigateToDoc(docId); setActiveTab("text"); }}
          />
        );
      case "codes":
        return (
          <CodePanel
            codes={project.codes}
            onNewCode={() => setShowNewCode(true)}
          />
        );
      case "themes":
        return view === "graph" ? (
          <ThemeGraph
            themes={project.themes}
            codes={project.codes}
            onBack={() => setView("document")}
          />
        ) : view === "themes" ? (
          <ThemeManager
            themes={project.themes}
            codes={project.codes}
            projectId={project.id}
            onCreateTheme={createThemeWithCodes}
            onUpdateTheme={updateTheme}
            onDeleteTheme={deleteTheme}
            onToggleThemeCode={toggleThemeCode}
            onViewGraph={() => setView("graph")}
            onBack={() => setView("document")}
          />
        ) : (
          <ThemePanel
            themes={project.themes}
            codes={project.codes}
            onNewTheme={() => setShowNewTheme(true)}
            onDeleteTheme={deleteTheme}
            onToggleThemeCode={toggleThemeCode}
            onManageThemes={() => setView("themes")}
          />
        );
      default:
        return null;
    }
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <MobileHeader
        projectName={project.name}
        onMenuOpen={() => setShowSidebar(true)}
        onSearchOpen={() => setShowSearch(true)}
        onMoreOpen={() => setShowMoreMenu(true)}
      />

      <div className="flex-1 overflow-hidden">
        {renderContent()}
      </div>

      <CodingFAB visible={hasSelection && activeTab === "text"} onClick={() => setShowCodingPopup(true)} />

      <MobileBottomNav
        activeTab={activeTab}
        onTabChange={handleTabChange}
        hasSelection={hasSelection}
      />

      {showCodingPopup && selection && (
        <CodingPopupContent
          codes={project.codes}
          selectedText={selection.text}
          onApply={applyCoding}
          onCreateCode={createCodeInline}
          onClose={() => { setShowCodingPopup(false); setSelection(null); }}
        />
      )}

      {showUpload && (
        <UploadModal
          projectId={project.id}
          onClose={() => setShowUpload(false)}
          onDone={() => { setShowUpload(false); router.refresh(); }}
        />
      )}

      {showSearch && (
        <SearchModal
          projectId={project.id}
          documents={project.documents}
          onNavigate={(idx) => { setActiveDocIdx(idx); setShowSearch(false); setActiveTab("text"); }}
          onClose={() => setShowSearch(false)}
        />
      )}

      {showNewMemo && (
        <MemoModal
          documents={project.documents}
          defaultLinkedDocId={activeDoc?.type !== "MEMO" ? activeDoc?.id : null}
          onClose={() => setShowNewMemo(false)}
          onSave={createMemo}
        />
      )}

      {showAddDoc && (
        <Modal onClose={() => setShowAddDoc(false)}>
          <form onSubmit={addDocument} className="w-full max-w-lg">
            <h3 className="text-base font-semibold text-stone-800 mb-4">Colar texto</h3>
            <input value={""} onChange={(e) => {}} autoFocus required
              className="w-full px-3 py-2 rounded-lg border border-stone-200 text-base mb-3 focus:outline-none focus:ring-2 focus:ring-trama-500/30 focus:border-trama-500"
              placeholder="Título" />
            <textarea value={""} onChange={(e) => {}} rows={10} required
              className="w-full px-3 py-2 rounded-lg border border-stone-200 text-base mb-4 resize-none focus:outline-none focus:ring-2 focus:ring-trama-500/30 font-mono"
              placeholder="Cole o texto aqui..." />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAddDoc(false)} className="px-3 py-2 text-base text-stone-500 min-h-[44px]">Cancelar</button>
              <button type="submit"
                className="px-4 py-2 bg-trama-500 text-white text-base font-medium rounded-lg min-h-[44px]">Adicionar</button>
            </div>
          </form>
        </Modal>
      )}

      {showNewCode && (
        <BottomSheet isOpen={true} onClose={() => setShowNewCode(false)} snapPoints={[0.6]}>
          <h3 className="text-base font-semibold text-stone-800 mb-4">Novo código</h3>
          <input value={newCodeName} onChange={(e) => setNewCodeName(e.target.value)} autoFocus required
            className="w-full px-3 py-2 rounded-lg border border-stone-200 text-base mb-3 focus:outline-none focus:ring-2 focus:ring-trama-500/30 focus:border-trama-500"
            placeholder="Nome do código" />
          <div className="flex gap-2 mb-5">
            {COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setNewCodeColor(c)}
                className={`w-8 h-8 rounded-full transition ${newCodeColor === c ? "ring-2 ring-offset-2 ring-stone-400" : ""}`}
                style={{ background: c }} />
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowNewCode(false)} className="px-3 py-2 text-base text-stone-500 min-h-[44px]">Cancelar</button>
            <button onClick={async (e) => {
              e.preventDefault();
              await fetch("/api/codigos", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: newCodeName, color: newCodeColor, projectId: project.id }),
              });
              setShowNewCode(false);
              setNewCodeName("");
              router.refresh();
            }} disabled={!newCodeName} className="px-4 py-2 bg-trama-500 text-white text-base font-medium rounded-lg min-h-[44px] disabled:opacity-50">Criar</button>
          </div>
        </BottomSheet>
      )}

      {showNewTheme && (
        <BottomSheet isOpen={true} onClose={() => setShowNewTheme(false)} snapPoints={[0.7]}>
          <h3 className="text-base font-semibold text-stone-800 mb-4">Novo tema</h3>
          <input value={newThemeName} onChange={(e) => setNewThemeName(e.target.value)} autoFocus required
            className="w-full px-3 py-2 rounded-lg border border-stone-200 text-base mb-3 focus:outline-none focus:ring-2 focus:ring-trama-500/30 focus:border-trama-500"
            placeholder="Nome do tema" />
          <textarea value={newThemeDesc} onChange={(e) => setNewThemeDesc(e.target.value)} rows={2}
            className="w-full px-3 py-2 rounded-lg border border-stone-200 text-base mb-3 resize-none focus:outline-none focus:ring-2 focus:ring-trama-500/30"
            placeholder="Descrição (opcional)" />
          <div className="flex gap-2 mb-5">
            {COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setNewThemeColor(c)}
                className={`w-8 h-8 rounded-full transition ${newThemeColor === c ? "ring-2 ring-offset-2 ring-stone-400" : ""}`}
                style={{ background: c }} />
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowNewTheme(false)} className="px-3 py-2 text-base text-stone-500 min-h-[44px]">Cancelar</button>
            <button onClick={async (e) => {
              e.preventDefault();
              await fetch("/api/temas", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: newThemeName, color: newThemeColor, description: newThemeDesc || null, projectId: project.id }),
              });
              setShowNewTheme(false);
              setNewThemeName("");
              setNewThemeDesc("");
              router.refresh();
            }} disabled={!newThemeName} className="px-4 py-2 bg-trama-500 text-white text-base font-medium rounded-lg min-h-[44px] disabled:opacity-50">Criar</button>
          </div>
        </BottomSheet>
      )}

      {showMoreMenu && (
        <BottomSheet isOpen={true} onClose={() => setShowMoreMenu(false)} snapPoints={[0.5]}>
          <p className="text-sm font-semibold text-stone-500 mb-4">Ações do projeto</p>
          <div className="space-y-2">
            <button onClick={() => { setShowMoreMenu(false); handleExport("pdf"); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-left text-stone-700 hover:bg-stone-50 rounded-lg min-h-[44px]">
              <Ic d={ic.download} className="w-5 h-5" />
              Exportar PDF
            </button>
            <button onClick={() => { setShowMoreMenu(false); handleExport("md"); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-left text-stone-700 hover:bg-stone-50 rounded-lg min-h-[44px]">
              <Ic d={ic.download} className="w-5 h-5" />
              Exportar Markdown
            </button>
            <button onClick={() => { setShowMoreMenu(false); setActiveTab("themes"); setView("graph"); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-left text-stone-700 hover:bg-stone-50 rounded-lg min-h-[44px]">
              <Ic d={ic.graph} className="w-5 h-5" />
              Ver grafo de temas
            </button>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}

function CodingPopupContent({ codes, selectedText, onApply, onCreateCode, onClose }: {
  codes: { id: string; name: string; color: string; children?: any[] }[];
  selectedText: string;
  onApply: (codeId: string, memo: string) => Promise<void>;
  onCreateCode: (name: string, color: string) => Promise<string | null>;
  onClose: () => void;
}) {
  const [sel, setSel] = useState<string | null>(null);
  const [memo, setMemo] = useState("");
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [newN, setNewN] = useState("");
  const [newC, setNewC] = useState("#6366f1");
  const [saving, setSaving] = useState(false);
  const [applying, setApplying] = useState(false);

  const all = codes.flatMap((c) => [c, ...(c.children || [])]);
  const filtered = all.filter((c) => !search || c.name.toLowerCase().includes(search.toLowerCase()));

  async function handleCreate() {
    setSaving(true);
    const id = await onCreateCode(creating ? newN : search.trim(), newC);
    setSaving(false);
    if (id) {
      setSel(id);
      setCreating(false);
      setSearch("");
    }
  }

  async function handleApply() {
    if (!sel) return;
    setApplying(true);
    try {
      await onApply(sel, memo);
    } catch (err) {
      console.error("Erro ao aplicar codificação:", err);
      setApplying(false);
    }
  }

  return (
    <BottomSheet isOpen={true} onClose={onClose} snapPoints={[0.75]}>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-sm font-semibold text-stone-800">Codificar trecho</h3>
        <button onClick={onClose} className="text-stone-400 hover:text-stone-600">
          <Ic d={ic.x} className="w-4 h-4" />
        </button>
      </div>

      <div className="bg-stone-50 rounded-lg p-3 mb-4 border-l-[3px] border-argila">
        <p className="text-xs text-stone-500 italic leading-relaxed line-clamp-3">&ldquo;{selectedText}&rdquo;</p>
        <span className="text-[11px] text-stone-400 mt-1.5 block">{selectedText.length} caracteres</span>
      </div>

      <div className="flex items-center bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-2 gap-1.5 mb-3">
        <Ic d={ic.search} className="w-3 h-3 text-stone-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar ou criar código..."
          className="bg-transparent text-base flex-1 outline-none"
          autoFocus
        />
      </div>

      {!creating ? (
        <div className="max-h-48 overflow-y-auto mb-3">
          {filtered.map((c) => (
            <button
              key={c.id}
              onClick={() => setSel(c.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-3 rounded-md mb-0.5 transition text-left min-h-[44px] ${
                sel === c.id ? "bg-stone-100" : "hover:bg-stone-50"
              }`}
            >
              <span className="w-4 h-4 rounded-full" style={{ background: sel === c.id ? c.color : "transparent", border: sel === c.id ? "none" : "2px solid #d1d5db" }} />
              <span className="w-2 h-2 rounded-full" style={{ background: c.color }} />
              <span className="text-sm text-stone-700">{c.name}</span>
            </button>
          ))}

          {search.trim() && (
            <button
              onClick={() => {
                setCreating(true);
                setNewN(search.trim());
              }}
              className="w-full flex items-center gap-2.5 px-3 py-3 rounded-md text-left hover:bg-trama-50 border border-dashed border-stone-200 mt-2 transition min-h-[44px]"
            >
              <span className="w-4 h-4 rounded bg-trama-500 flex items-center justify-center">
                <Ic d={ic.plus} className="w-2.5 h-2.5 text-white" />
              </span>
              <span className="text-sm text-trama-600 font-medium">Criar &ldquo;{search.trim()}&rdquo;</span>
            </button>
          )}
        </div>
      ) : (
        <div className="bg-stone-50 rounded-lg p-3 mb-3 border border-stone-200">
          <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider mb-2">Novo código</p>
          <input
            value={newN}
            onChange={(e) => setNewN(e.target.value)}
            autoFocus
            className="w-full px-3 py-2 rounded-lg border border-stone-200 text-base mb-3 focus:outline-none focus:ring-2 focus:ring-trama-500/30 bg-white"
            placeholder="Nome"
          />
          <div className="flex gap-2 mb-3">
            {COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setNewC(c)}
                className={`w-7 h-7 rounded-full transition ${newC === c ? "ring-2 ring-offset-1 ring-stone-400" : ""}`}
                style={{ background: c }} />
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={() => setCreating(false)} className="px-3 py-2 text-sm text-stone-500 min-h-[44px]">Voltar</button>
            <button onClick={handleCreate} disabled={!newN.trim() || saving}
              className="px-3 py-2 bg-trama-500 text-white text-sm font-medium rounded-md disabled:opacity-50">Criar e selecionar</button>
          </div>
        </div>
      )}

      <label className="text-[11px] font-medium text-stone-400 uppercase tracking-wider block mb-1.5">Memo (opcional)</label>
      <textarea
        value={memo}
        onChange={(e) => setMemo(e.target.value)}
        rows={2}
        placeholder="Nota sobre este trecho..."
        className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm resize-none mb-4 focus:outline-none focus:ring-2 focus:ring-trama-500/30"
      />

      <div className="flex justify-end gap-2">
        <button onClick={onClose} className="px-3 py-2 text-sm text-stone-500 min-h-[44px]">Cancelar</button>
        <button onClick={handleApply} disabled={!sel || applying}
          className="px-4 py-2 bg-trama-500 text-white text-sm font-medium rounded-lg disabled:opacity-50 min-h-[44px]">
          {applying ? "Aplicando..." : "Aplicar"}
        </button>
      </div>
    </BottomSheet>
  );
}
