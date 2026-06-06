"use client";
import { useState, useEffect } from "react";

function formatPreco(v: number) {
  return (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function statusBadge(status: string) {
  const colors: Record<string, string> = {
    ACTIVE: "bg-green-100 text-green-700",
    PENDING: "bg-yellow-100 text-yellow-700",
    CANCELLED: "bg-red-100 text-red-500",
    PAST_DUE: "bg-amber-100 text-amber-700",
    EXPIRED: "bg-stone-100 text-stone-500",
    approved: "bg-green-100 text-green-700",
    pending: "bg-yellow-100 text-yellow-700",
    rejected: "bg-red-100 text-red-500",
    refunded: "bg-red-100 text-red-500",
    cancelled: "bg-stone-100 text-stone-500",
    in_process: "bg-blue-100 text-blue-700",
    ativa: "bg-green-100 text-green-700",
    pendente: "bg-yellow-100 text-yellow-700",
    cancelada: "bg-red-100 text-red-500",
    aprovado: "bg-green-100 text-green-700",
    recusado: "bg-red-100 text-red-500",
    processando: "bg-blue-100 text-blue-700",
  };
  const color = colors[status] || "bg-stone-100 text-stone-500";
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${color}`}>{status}</span>;
}

function FaturamentoTab() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetch("/api/admin/cobranca/faturamento").then(r => r.ok && r.json()).then(setData).catch(() => {});
  }, []);

  if (!data) return <p className="text-stone-400">Carregando...</p>;

  const cards = [
    { label: "Receita Total", value: formatPreco(data.receitaTotal), color: "text-green-600" },
    { label: "Receita (30 dias)", value: formatPreco(data.receitaMes), color: "text-amber-600" },
    { label: "Assinaturas Ativas", value: data.assinaturasAtivas, color: "text-green-600" },
    { label: "Canceladas", value: data.assinaturasCanceladas, color: "text-red-500" },
    { label: "Pagamentos Pendentes", value: data.pagamentosPendentes, color: "text-amber-600" },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {cards.map(c => (
          <div key={c.label} className="bg-white rounded-xl border border-stone-200 p-5">
            <p className={`text-lg font-semibold ${c.color}`}>{c.value}</p>
            <p className="text-xs text-stone-400 mt-1">{c.label}</p>
          </div>
        ))}
      </div>
      {data.pagamentosPorDia?.length > 0 && (
        <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
          <h3 className="text-sm font-semibold text-stone-700 px-4 py-3 border-b border-stone-100">Pagamentos (últimos 30 dias)</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100 bg-stone-50">
                <th className="text-left px-4 py-2 text-xs font-medium text-stone-500">Data</th>
                <th className="text-left px-4 py-2 text-xs font-medium text-stone-500">Total</th>
                <th className="text-left px-4 py-2 text-xs font-medium text-stone-500">Receita</th>
              </tr>
            </thead>
            <tbody>
              {data.pagamentosPorDia.map((r: any) => (
                <tr key={r.dia} className="border-b border-stone-50">
                  <td className="px-4 py-2 text-stone-600">{r.dia}</td>
                  <td className="px-4 py-2 text-stone-600">{r.total}</td>
                  <td className="px-4 py-2 text-stone-600 font-mono">{formatPreco(r.receita)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function PlanosTab() {
  const [planos, setPlanos] = useState<any[]>([]);
  const [showNovo, setShowNovo] = useState(false);
  const [novo, setNovo] = useState({ nome: "", descricao: "", preco: "", intervalo: "month" });

  function load() {
    fetch("/api/admin/cobranca/planos").then(r => r.ok && r.json()).then(setPlanos).catch(() => {});
  }

  useEffect(() => { load(); }, []);

  async function criar() {
    try {
      const r = await fetch("/api/admin/cobranca/planos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...novo, preco: parseFloat(novo.preco) }),
      });
      if (r.ok) { setShowNovo(false); setNovo({ nome: "", descricao: "", preco: "", intervalo: "month" }); load(); }
      else alert((await r.json()).error);
    } catch { alert("Erro ao criar plano"); }
  }

  async function toggleAtivo(id: string, ativo: boolean) {
    try {
      await fetch(`/api/admin/cobranca/planos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ativo: !ativo }),
      });
      load();
    } catch { alert("Erro ao atualizar plano"); }
  }

  return (
    <div>
      <div className="mb-4">
        <button onClick={() => setShowNovo(!showNovo)}
          className="px-4 py-2 bg-trama-500 hover:bg-trama-600 text-white text-sm font-medium rounded-lg">
          {showNovo ? "Cancelar" : "+ Novo Plano"}
        </button>
      </div>
      {showNovo && (
        <div className="flex gap-3 flex-wrap mb-4 p-4 bg-white rounded-xl border border-stone-200">
          <input className="px-3 py-2 rounded-lg border border-stone-200 text-sm" placeholder="Nome" value={novo.nome}
            onChange={e => setNovo(p => ({ ...p, nome: e.target.value }))} />
          <input className="px-3 py-2 rounded-lg border border-stone-200 text-sm" placeholder="Descrição" value={novo.descricao}
            onChange={e => setNovo(p => ({ ...p, descricao: e.target.value }))} />
          <input className="px-3 py-2 rounded-lg border border-stone-200 text-sm" type="number" step="0.01" placeholder="Preço (R$)" value={novo.preco}
            onChange={e => setNovo(p => ({ ...p, preco: e.target.value }))} />
          <button onClick={criar} className="px-4 py-2 bg-trama-500 hover:bg-trama-600 text-white text-sm font-medium rounded-lg">Criar</button>
        </div>
      )}
      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-100 bg-stone-50">
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Nome</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Preço</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Intervalo</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Ativo</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Ações</th>
            </tr>
          </thead>
          <tbody>
            {planos.map((p: any) => (
              <tr key={p.id} className="border-b border-stone-50 hover:bg-stone-50/50">
                <td className="px-4 py-3 text-stone-700 font-medium">{p.name}</td>
                <td className="px-4 py-3 text-stone-600 font-mono">{formatPreco(p.price_cents || p.preco * 100)}</td>
                <td className="px-4 py-3 text-stone-500">{p.interval === "month" || p.intervalo === "month" ? "mensal" : p.interval || p.intervalo}</td>
                <td className="px-4 py-3">{p.ativo !== false ? statusBadge("ACTIVE") : <span className="text-stone-400">—</span>}</td>
                <td className="px-4 py-3">
                  <button onClick={() => toggleAtivo(p.id, p.ativo !== false)}
                    className="text-xs text-stone-500 hover:text-stone-700 px-2 py-1 rounded border border-stone-200">
                    {p.ativo !== false ? "Desativar" : "Ativar"}
                  </button>
                </td>
              </tr>
            ))}
            {planos.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-stone-400">Nenhum plano encontrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AssinaturasTab() {
  const [data, setData] = useState<any>({ rows: [], total: 0 });
  const [page, setPage] = useState(1);
  const limit = 20;

  function load() {
    fetch(`/api/admin/cobranca/assinaturas?page=${page}&limit=${limit}`)
      .then(r => r.ok && r.json()).then(setData).catch(() => {});
  }

  useEffect(() => { load(); }, [page]);

  async function cancelar(id: string) {
    if (!confirm("Cancelar assinatura?")) return;
    try {
      await fetch(`/api/admin/cobranca/assinaturas/${id}/cancelar`, { method: "POST" });
      load();
    } catch { alert("Erro ao cancelar"); }
  }

  const totalPages = Math.ceil(data.total / limit);

  return (
    <div>
      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-100 bg-stone-50">
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Usuário</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Plano</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Status</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Início</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Expira</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Ações</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((a: any) => (
              <tr key={a.id} className="border-b border-stone-50 hover:bg-stone-50/50">
                <td className="px-4 py-3">
                  <div className="text-stone-700 font-medium">{a.user_name || "—"}</div>
                  <div className="text-xs text-stone-400">{a.user_email}</div>
                </td>
                <td className="px-4 py-3 text-stone-600">{a.plan}</td>
                <td className="px-4 py-3">{statusBadge(a.status)}</td>
                <td className="px-4 py-3 text-stone-400 text-xs">{new Date(a.inicio_em).toLocaleDateString("pt-BR")}</td>
                <td className="px-4 py-3 text-stone-400 text-xs">{a.expira_em ? new Date(a.expira_em).toLocaleDateString("pt-BR") : "—"}</td>
                <td className="px-4 py-3">
                  {(a.status === "ACTIVE" || a.status === "ativa" || a.status === "PENDING" || a.status === "pendente") && (
                    <button onClick={() => cancelar(a.id)}
                      className="text-xs text-red-500 hover:text-red-700 px-2 py-1 rounded border border-red-200 hover:bg-red-50">
                      Cancelar
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {data.rows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-stone-400">Nenhuma assinatura encontrada.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="flex gap-2 items-center mt-4">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
            className="px-3 py-1 text-sm border border-stone-200 rounded-lg disabled:opacity-50 hover:bg-stone-50">Anterior</button>
          <span className="text-sm text-stone-500">{page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}
            className="px-3 py-1 text-sm border border-stone-200 rounded-lg disabled:opacity-50 hover:bg-stone-50">Próximo</button>
        </div>
      )}
    </div>
  );
}

function PagamentosTab() {
  const [data, setData] = useState<any>({ rows: [], total: 0 });
  const [page, setPage] = useState(1);
  const limit = 20;

  function load() {
    fetch(`/api/admin/cobranca/pagamentos?page=${page}&limit=${limit}`)
      .then(r => r.ok && r.json()).then(setData).catch(() => {});
  }

  useEffect(() => { load(); }, [page]);

  const totalPages = Math.ceil(data.total / limit);

  return (
    <div>
      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-100 bg-stone-50">
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Usuário</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Plano</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Valor</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Status</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Forma</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-stone-500">Data</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((pg: any) => (
              <tr key={pg.id} className="border-b border-stone-50 hover:bg-stone-50/50">
                <td className="px-4 py-3">
                  <div className="text-stone-700 font-medium">{pg.user_name || "—"}</div>
                  <div className="text-xs text-stone-400">{pg.user_email}</div>
                </td>
                <td className="px-4 py-3 text-stone-600">{pg.plan}</td>
                <td className="px-4 py-3 text-stone-600 font-mono">{formatPreco(pg.valor)}</td>
                <td className="px-4 py-3">{statusBadge(pg.status)}</td>
                <td className="px-4 py-3 text-stone-400 text-xs">{pg.forma_pagamento || "—"}</td>
                <td className="px-4 py-3 text-stone-400 text-xs">{new Date(pg.criado_em).toLocaleDateString("pt-BR")}</td>
              </tr>
            ))}
            {data.rows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-stone-400">Nenhum pagamento encontrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="flex gap-2 items-center mt-4">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
            className="px-3 py-1 text-sm border border-stone-200 rounded-lg disabled:opacity-50 hover:bg-stone-50">Anterior</button>
          <span className="text-sm text-stone-500">{page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}
            className="px-3 py-1 text-sm border border-stone-200 rounded-lg disabled:opacity-50 hover:bg-stone-50">Próximo</button>
        </div>
      )}
    </div>
  );
}

export default function AdminCobrancaPage() {
  const [tab, setTab] = useState("faturamento");

  const tabs = [
    { key: "faturamento", label: "Faturamento" },
    { key: "planos", label: "Planos" },
    { key: "assinaturas", label: "Assinaturas" },
    { key: "pagamentos", label: "Pagamentos" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-semibold text-stone-800 mb-6">Cobrança</h1>
      <div className="flex gap-2 mb-6">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              tab === t.key
                ? "bg-trama-500 text-white"
                : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
            }`}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "faturamento" && <FaturamentoTab />}
      {tab === "planos" && <PlanosTab />}
      {tab === "assinaturas" && <AssinaturasTab />}
      {tab === "pagamentos" && <PagamentosTab />}
    </div>
  );
}
