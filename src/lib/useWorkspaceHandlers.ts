"use client";
import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { Project, Coding, WorkspaceView, Doc } from "@/components/workspace/types";

export function useWorkspaceHandlers(project: Project, userId: string) {
  const router = useRouter();
  const [activeDocIdx, setActiveDocIdx] = useState(0);
  const [codings, setCodings] = useState<Coding[]>([]);
  const [showCodingPopup, setShowCodingPopup] = useState(false);
  const [selection, setSelection] = useState<{ text: string; start: number; end: number } | null>(null);
  const [rightTab, setRightTab] = useState<"codes" | "themes">("codes");
  const [themeFilter, setThemeFilter] = useState<string | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [view, setView] = useState<WorkspaceView>("document");
  const [showUpload, setShowUpload] = useState(false);
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [showNewCode, setShowNewCode] = useState(false);
  const [showNewTheme, setShowNewTheme] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showNewMemo, setShowNewMemo] = useState(false);
  const [newCodeName, setNewCodeName] = useState("");
  const [newCodeColor, setNewCodeColor] = useState("#6366f1");
  const [newDocTitle, setNewDocTitle] = useState("");
  const [newDocContent, setNewDocContent] = useState("");
  const [newThemeName, setNewThemeName] = useState("");
  const [newThemeColor, setNewThemeColor] = useState("#8b5cf6");
  const [newThemeDesc, setNewThemeDesc] = useState("");

  const activeDoc = project.documents[activeDocIdx];

  const loadCodings = useCallback(async () => {
    if (!activeDoc) { setCodings([]); return; }
    try {
      const r = await fetch(`/api/codificacoes?documentId=${activeDoc.id}`);
      if (r.ok) {
        const data = await r.json();
        setCodings(data);
      }
    } catch (err) {
      console.error("Erro ao carregar codificações:", err);
    }
  }, [activeDoc?.id]);

  useEffect(() => {
    loadCodings();
  }, [loadCodings]);

  const filteredCodeIds = themeFilter
    ? project.themes.find((t) => t.id === themeFilter)?.themeCodes.map((tc) => tc.code.id) || []
    : null;

  function handleTextSelect() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.toString().trim()) return;
    const reader = document.getElementById("text-reader");
    if (!reader) return;
    const selectedText = sel.toString();
    const range = sel.getRangeAt(0);
    const preRange = document.createRange();
    preRange.selectNodeContents(reader);
    preRange.setEnd(range.startContainer, range.startOffset);
    const startOffset = preRange.toString().length;
    const endOffset = startOffset + selectedText.length;
    setSelection({ text: selectedText, start: startOffset, end: endOffset });
    setShowCodingPopup(true);
  }

  async function applyCoding(codeId: string, memo: string): Promise<void> {
    if (!activeDoc || !selection) return;
    const payload = {
      documentId: activeDoc.id,
      codeId,
      startOffset: selection.start,
      endOffset: selection.end,
      selectedText: selection.text,
      memo: memo || null,
    };
    try {
      const r = await fetch("/api/codificacoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!r.ok) {
        const err = await r.text();
        console.error("Erro ao aplicar codificação:", err);
        return;
      }
    } catch (err) {
      console.error("Erro ao aplicar codificação:", err);
      return;
    }
    setShowCodingPopup(false);
    setSelection(null);
    window.getSelection()?.removeAllRanges();
    await loadCodings();
    router.refresh();
  }

  async function removeCoding(id: string) {
    try {
      await fetch(`/api/codificacoes?id=${id}`, { method: "DELETE" });
    } catch (err) {
      console.error("Erro ao remover codificação:", err);
    }
    await loadCodings();
    router.refresh();
  }

  async function createCodeInline(name: string, color: string): Promise<string | null> {
    try {
      const r = await fetch("/api/codigos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, color, projectId: project.id }),
      });
      if (!r.ok) return null;
      const c = await r.json();
      router.refresh();
      return c.id;
    } catch {
      return null;
    }
  }

  async function createCode(e: React.FormEvent) {
    e.preventDefault();
    try {
      await fetch("/api/codigos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCodeName, color: newCodeColor, projectId: project.id }),
      });
    } catch (err) {
      console.error("Erro ao criar código:", err);
    }
    setShowNewCode(false);
    setNewCodeName("");
    router.refresh();
  }

  async function addDocument(e: React.FormEvent) {
    e.preventDefault();
    try {
      await fetch("/api/documentos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newDocTitle, content: newDocContent, projectId: project.id }),
      });
    } catch (err) {
      console.error("Erro ao adicionar documento:", err);
    }
    setShowAddDoc(false);
    setNewDocTitle("");
    setNewDocContent("");
    router.refresh();
  }

  async function createTheme(e: React.FormEvent) {
    e.preventDefault();
    try {
      await fetch("/api/temas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newThemeName, color: newThemeColor, description: newThemeDesc || null, projectId: project.id }),
      });
    } catch (err) {
      console.error("Erro ao criar tema:", err);
    }
    setShowNewTheme(false);
    setNewThemeName("");
    setNewThemeDesc("");
    router.refresh();
  }

  async function deleteTheme(id: string) {
    try {
      await fetch(`/api/temas/${id}`, { method: "DELETE" });
    } catch (err) {
      console.error("Erro ao deletar tema:", err);
    }
    if (themeFilter === id) setThemeFilter(null);
    router.refresh();
  }

  async function toggleThemeCode(themeId: string, codeId: string, has: boolean) {
    try {
      if (has) {
        await fetch(`/api/temas/${themeId}/codigos?codeId=${codeId}`, { method: "DELETE" });
      } else {
        await fetch(`/api/temas/${themeId}/codigos`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ codeIds: [codeId] }),
        });
      }
    } catch (err) {
      console.error("Erro ao alterar código do tema:", err);
    }
    router.refresh();
  }

  async function createMemo(title: string, content: string, linkedDocumentId: string | null): Promise<boolean> {
    try {
      const r = await fetch("/api/memorandos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, projectId: project.id, linkedDocumentId }),
      });
      if (!r.ok) {
        const err = await r.text();
        console.error("Erro ao criar memorando:", err);
        return false;
      }
    } catch (err) {
      console.error("Erro ao criar memorando:", err);
      return false;
    }
    setShowNewMemo(false);
    router.refresh();
    return true;
  }

  async function saveMemo(id: string, title: string, content: string) {
    try {
      const r = await fetch(`/api/memorandos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
      });
      if (!r.ok) console.error("Erro ao salvar memorando:", await r.text());
    } catch (err) {
      console.error("Erro ao salvar memorando:", err);
    }
    await loadCodings();
    router.refresh();
  }

  function navigateToDoc(docId: string) {
    const idx = project.documents.findIndex((d) => d.id === docId);
    if (idx >= 0) {
      setActiveDocIdx(idx);
      setView("document");
    }
  }

  async function createThemeWithCodes(name: string, description: string, color: string, codeIds: string[]) {
    try {
      const r = await fetch("/api/temas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, color, description: description || null, projectId: project.id }),
      });
      if (!r.ok) return;
      const theme = await r.json();
      if (codeIds.length > 0) {
        await fetch(`/api/temas/${theme.id}/codigos`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ codeIds }),
        });
      }
    } catch (err) {
      console.error("Erro ao criar tema:", err);
    }
    router.refresh();
  }

  async function updateTheme(id: string, name: string, description: string, color: string) {
    try {
      await fetch(`/api/temas/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description: description || null, color }),
      });
    } catch (err) {
      console.error("Erro ao atualizar tema:", err);
    }
    router.refresh();
  }

  async function handleExport(fmt: "pdf" | "md") {
    setShowExportMenu(false);
    const allCodings: { documentTitle: string; codeName: string; selectedText: string; memo: string | null; isMemo: boolean }[] = [];
    for (const doc of project.documents) {
      try {
        const r = await fetch(`/api/codificacoes?documentId=${doc.id}`);
        if (r.ok) {
          const cs: Coding[] = await r.json();
          cs.forEach((c) =>
            allCodings.push({
              documentTitle: doc.title,
              codeName: c.code.name,
              selectedText: c.selectedText,
              memo: c.memo,
              isMemo: doc.type === "MEMO",
            })
          );
        }
      } catch (err) {
        console.error(`Erro ao carregar codificações de ${doc.title}:`, err);
      }
    }
    const allCodes = project.codes.flatMap((c) => [c, ...(c.children || [])]);
    const { exportPDF, exportMarkdown } = require("@/lib/export");
    const data = {
      projectName: project.name,
      projectDescription: project.description,
      documents: project.documents.filter((d) => d.type !== "MEMO").map((d) => ({ title: d.title, content: d.content, wordCount: d.wordCount, type: d.type })),
      memos: project.documents.filter((d) => d.type === "MEMO").map((d) => ({ title: d.title, content: d.content, wordCount: d.wordCount })),
      codes: allCodes.map((c) => ({ name: c.name, color: c.color, count: c._count.codings })),
      codings: allCodings,
      themes: project.themes.map((t) => ({ name: t.name, color: t.color, description: t.description, codes: t.themeCodes.map((tc) => tc.code.name) })),
    };
    if (fmt === "pdf") exportPDF(data);
    else exportMarkdown(data);
  }

  return {
    activeDocIdx, setActiveDocIdx,
    codings, loadCodings,
    showCodingPopup, setShowCodingPopup,
    selection, setSelection,
    rightTab, setRightTab,
    themeFilter, setThemeFilter,
    showExportMenu, setShowExportMenu,
    view, setView,
    showUpload, setShowUpload,
    showAddDoc, setShowAddDoc,
    showNewCode, setShowNewCode,
    showNewTheme, setShowNewTheme,
    showSearch, setShowSearch,
    showNewMemo, setShowNewMemo,
    newCodeName, setNewCodeName,
    newCodeColor, setNewCodeColor,
    newDocTitle, setNewDocTitle,
    newDocContent, setNewDocContent,
    newThemeName, setNewThemeName,
    newThemeColor, setNewThemeColor,
    newThemeDesc, setNewThemeDesc,
    activeDoc,
    filteredCodeIds,
    handleTextSelect,
    applyCoding,
    removeCoding,
    createCodeInline,
    createCode,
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
  };
}
