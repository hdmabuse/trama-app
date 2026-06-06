# SPEC-MOBILE.md — TRAMA PWA + Mobile

> **Para uso com Claude Code.** Cada tarefa é autocontida, ordenada por dependência, com caminhos de arquivo exatos e código de referência. Execute as tarefas na ordem listada.

---

## Contexto do projeto

- **Repo:** `github.com/hdmabuse/trama-app`
- **Stack:** Next.js 14 (App Router), TypeScript, Tailwind 3, Prisma 6, NextAuth 4, next-intl, D3.js
- **Layout atual:** Desktop-only. Workspace usa 3 colunas fixas (`w-[20%] min-w-[180px]`, `flex-1`, `w-[28%] min-w-[260px]`). Zero breakpoints `sm:`/`md:` no workspace. Sidebar fixa `w-56`.
- **Objetivo:** Tornar o app funcional em mobile (375px+) como PWA instalável, sem regressão no desktop.
- **Routing:** Todas as páginas estão em `src/app/[locale]/`. O middleware usa next-intl com `localePrefix: 'as-needed'`.
- **Paleta de cores Tailwind:** `trama-500: #6366f1`, `argila: #C97B5D`. Usar CSS variables para theme-color.

### Regras globais

1. Nunca quebrar o layout desktop existente. Usar breakpoints Tailwind para adicionar comportamento mobile.
2. Áreas de toque mínimas: `min-h-[44px] min-w-[44px]` em botões e links interativos no mobile.
3. Inputs de texto: usar `text-base` (16px) no mobile para evitar auto-zoom no iOS.
4. Testar em viewport de 375px (iPhone SE) e 390px (iPhone 14).
5. `"use client"` em todos os componentes que usam hooks ou eventos.
6. Importar ícones de `@/components/workspace/icons` (arquivo é `icons.tsx`, não `icons.ts`).

---

## Dependências a instalar

```bash
npm install next-pwa react-window idb
npm install -D @types/react-window
```

---

## Tarefa 0 — Hook useBreakpoint

> Todos os componentes responsivos dependem deste hook. Criar primeiro.

**Criar:** `src/lib/useBreakpoint.ts`

```ts
"use client";
import { useState, useEffect } from "react";

export type Breakpoint = "mobile" | "tablet" | "desktop";

export function useBreakpoint(): Breakpoint {
  const [bp, setBp] = useState<Breakpoint>("desktop");

  useEffect(() => {
    function check() {
      const w = window.innerWidth;
      setBp(w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop");
    }
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  return bp;
}
```

**Verificação:** Importável sem erros de compilação.

---

## Tarefa 1 — PWA Manifest + Meta Tags

### 1a. Criar `public/manifest.json`

```json
{
  "name": "TRAMA — Pesquisa Qualitativa",
  "short_name": "TRAMA",
  "description": "Análise de dados qualitativos",
  "start_url": "/dashboard",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#fafaf9",
  "theme_color": "#6366f1",
  "categories": ["productivity", "education"],
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

### 1b. Criar ícones PWA

Gerar ícones a partir do logo TRAMA. Salvar em:
- `public/icons/icon-192.png` (192×192, fundo #6366f1, texto "T" branco)
- `public/icons/icon-512.png` (512×512, mesmo design)
- `public/icons/apple-touch-icon.png` (180×180)

Se não houver assets, criar ícone placeholder programaticamente com um canvas script ou SVG convertido.

### 1c. Alterar `src/app/[locale]/layout.tsx`

Dentro do `<html>` → `<body>`, antes do `{children}`, adicionar no `<head>` via metadata ou tags diretas:

```tsx
// Adicionar no export const metadata:
export const metadata: Metadata = {
  title: { default: 'TRAMA', template: '%s — TRAMA' },
  description: 'Análise qualitativa reflexiva. Sem IA. Seus dados ficam com você.',
  manifest: '/manifest.json',
  themeColor: '#6366f1',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'TRAMA',
  },
  viewport: {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
  },
}
```

**Nota:** Se a versão do Next.js não suporta `viewport` no metadata, usar `<meta>` tag no layout:
```tsx
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

### 1d. Configurar next-pwa no `next.config.js`

```js
const withNextIntl = require('next-intl/plugin')('./i18n.ts')
const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
})

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  staticPageGenerationTimeout: 180,
}

module.exports = withPWA(withNextIntl(nextConfig))
```

**Verificação:** `npm run build` passa sem erros. `public/sw.js` é gerado. Lighthouse PWA audit ≥ 90.

---

## Tarefa 2 — BottomSheet reutilizável

> Componente base para todos os modals mobile. Criar antes das tarefas que dependem dele.

**Criar:** `src/components/workspace/BottomSheet.tsx`

Comportamento:
- Prop `isOpen: boolean`, `onClose: () => void`, `snapPoints?: number[]` (frações da tela, default `[0.7]`)
- Drag handle no topo (barra cinza 40×4px centralizada)
- Backdrop escuro com click-to-close
- Swipe down para fechar (touchstart/touchmove/touchend no drag handle e conteúdo)
- Animação: `transform: translateY()` com `transition: transform 0.3s ease-out`
- `padding-bottom: env(safe-area-inset-bottom)` para iPhones com notch
- `overflow-y: auto` no conteúdo
- `z-index: 50`

Estrutura JSX:
```tsx
<div className="fixed inset-0 z-50">
  {/* Backdrop */}
  <div className="absolute inset-0 bg-black/40" onClick={onClose} />
  {/* Sheet */}
  <div
    className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl"
    style={{ height: `${snapPoint * 100}%`, transform: `translateY(${offset}px)` }}
  >
    {/* Drag handle */}
    <div className="flex justify-center py-3" onTouchStart={...} onTouchMove={...} onTouchEnd={...}>
      <div className="w-10 h-1 rounded-full bg-stone-300" />
    </div>
    {/* Content */}
    <div className="flex-1 overflow-y-auto px-4 pb-safe">
      {children}
    </div>
  </div>
</div>
```

**Exportar de:** `src/components/workspace/index.ts` — adicionar `export { BottomSheet } from "./BottomSheet";`

**Verificação:** Renderiza visualmente. Swipe down fecha. Backdrop click fecha.

---

## Tarefa 3 — MobileBottomNav

> Barra de navegação inferior para o workspace mobile.

**Criar:** `src/components/workspace/MobileBottomNav.tsx`

Props:
```ts
interface MobileBottomNavProps {
  activeTab: "docs" | "text" | "codes" | "themes";
  onTabChange: (tab: "docs" | "text" | "codes" | "themes") => void;
  hasSelection?: boolean; // mostra badge no tab "text" quando há texto selecionado
}
```

Layout: 4 tabs com ícones + labels, fixo no bottom, `h-14`, `border-t border-stone-200`, `bg-white`, `padding-bottom: env(safe-area-inset-bottom)`.

Ícones (usar do `icons.tsx`):
- Docs: `ic.doc`
- Texto: `ic.memo`
- Códigos: `ic.tag`
- Temas: `ic.grid`

Tab ativo: `text-trama-500 font-medium`, inativo: `text-stone-400`.

**Exportar de:** `src/components/workspace/index.ts`

---

## Tarefa 4 — MobileHeader

> Header compacto para o workspace mobile.

**Criar:** `src/components/workspace/MobileHeader.tsx`

Props:
```ts
interface MobileHeaderProps {
  projectName: string;
  onMenuOpen: () => void;    // abre sidebar drawer
  onSearchOpen: () => void;  // abre SearchModal
  onMoreOpen: () => void;    // abre menu de ações (exportar, etc.)
}
```

Layout: `h-12`, `px-3`, `bg-white border-b border-stone-200`, flex row.
- Esquerda: botão hamburger (`ic.grid` ou 3 barras)
- Centro: nome do projeto (truncado)
- Direita: botão busca (`ic.search`) + botão "mais" (`ic.chevD` ou 3 pontos)

**Exportar de:** `src/components/workspace/index.ts`

---

## Tarefa 5 — MobileSidebar (Drawer)

> Sidebar como drawer lateral em mobile/tablet.

**Criar:** `src/components/MobileSidebar.tsx`

Props:
```ts
interface MobileSidebarProps {
  projects: { id: string; name: string; color: string }[];
  isOpen: boolean;
  onClose: () => void;
}
```

Comportamento:
- Overlay escuro + painel deslizando da esquerda (slide `translateX(-100%)` → `translateX(0)`)
- Mesma lista de projetos do `Sidebar.tsx` existente
- `w-72` em mobile, com backdrop click-to-close
- Swipe left para fechar
- Link para dashboard no topo, link para billing no rodapé

**Verificação:** Abre e fecha com animação. Links navegam corretamente.

---

## Tarefa 6 — MobileWorkspace

> Orquestrador do workspace em mobile — substitui o layout de 3 colunas por navegação por tabs.

**Criar:** `src/components/workspace/MobileWorkspace.tsx`

Props (mesmas do `Workspace.tsx` atual):
```ts
interface MobileWorkspaceProps {
  project: Project;
  userId: string;
}
```

Estrutura:
```
MobileHeader
├── Tab "docs" → DocumentPanel (full width, sem min-w)
├── Tab "text" → TextReader (full width) + CodingFAB
├── Tab "codes" → CodePanel (full width)
└── Tab "themes" → ThemePanel / ThemeManager / ThemeGraph
MobileBottomNav
```

State:
- `activeTab: "docs" | "text" | "codes" | "themes"`
- `showSidebar: boolean`
- `showSearch: boolean`
- `showMoreMenu: boolean`
- Todos os states de codificação e memo que existem no Workspace.tsx atual

**Importante:** Este componente reutiliza TODOS os handlers existentes do Workspace.tsx (applyCoding, removeCoding, createMemo, saveMemo, etc.). Extrair os handlers para um hook customizado para evitar duplicação:

**Criar:** `src/lib/useWorkspaceHandlers.ts`

Este hook recebe `project` e `userId`, retorna todos os handlers e states (codings, selection, etc.). Ambos `Workspace.tsx` e `MobileWorkspace.tsx` usam este hook.

---

## Tarefa 7 — Adaptar Workspace.tsx como roteador

> O Workspace.tsx existente deve detectar o breakpoint e renderizar o layout correto.

**Alterar:** `src/components/Workspace.tsx`

```tsx
import { useBreakpoint } from "@/lib/useBreakpoint";
import { MobileWorkspace } from "./workspace/MobileWorkspace";

export function Workspace({ project, userId }: { project: Project; userId: string }) {
  const bp = useBreakpoint();

  if (bp === "mobile") {
    return <MobileWorkspace project={project} userId={userId} />;
  }

  // Layout desktop/tablet atual (manter intacto)
  // ... todo o código existente ...
}
```

**Importante:** NÃO remover nem alterar o layout desktop existente. Apenas adicionar o `if (bp === "mobile")` no topo.

**Verificação:** Em viewport > 1024px, layout não muda. Em viewport < 640px, renderiza MobileWorkspace.

---

## Tarefa 8 — CodingFAB

> Botão flutuante que aparece quando há texto selecionado em mobile.

**Criar:** `src/components/workspace/CodingFAB.tsx`

Props:
```ts
interface CodingFABProps {
  visible: boolean;
  onClick: () => void;
}
```

Layout:
- Posição: `fixed bottom-20 right-4` (acima do MobileBottomNav)
- Aparência: círculo `w-14 h-14`, `bg-trama-500`, `shadow-lg`, ícone `ic.tag` branco
- Animação: scale 0→1 ao aparecer, 1→0 ao desaparecer
- `z-index: 40`

**Verificação:** Aparece quando `visible=true`, desaparece quando `false`.

---

## Tarefa 9 — CodingPopup como BottomSheet em mobile

> Em mobile, o CodingPopup deve renderizar dentro de um BottomSheet.

**Alterar:** `src/components/workspace/CodingPopup.tsx`

```tsx
import { useBreakpoint } from "@/lib/useBreakpoint";
import { BottomSheet } from "./BottomSheet";

export function CodingPopup({ ... }) {
  const bp = useBreakpoint();

  const content = (
    // Todo o conteúdo atual do popup (header, search, lista de códigos, memo, botões)
    // Remover padding em mobile (o BottomSheet já tem px-4)
  );

  if (bp === "mobile") {
    return (
      <BottomSheet isOpen={true} onClose={onClose} snapPoints={[0.75]}>
        {content}
      </BottomSheet>
    );
  }

  // Layout desktop atual (modal centralizado)
  return (
    <div className="fixed inset-0 bg-black/30 ...">
      {content}
    </div>
  );
}
```

Aplicar o mesmo padrão a:
- `MemoModal.tsx`
- `ExportModal.tsx`
- `SearchModal.tsx` → em mobile, usar full-screen overlay em vez de bottom sheet

**Verificação:** Em mobile, modals aparecem como bottom sheet. Em desktop, não muda.

---

## Tarefa 10 — Subcomponentes responsivos

> Adicionar breakpoints Tailwind aos componentes do workspace.

### 10a. DocumentPanel.tsx

Mudanças:
- Remover `w-[20%] min-w-[180px]` → `w-full lg:w-[20%] lg:min-w-[180px]`
- Em mobile (quando renderizado pelo MobileWorkspace), não tem border-r
- Botão de novo memo: `min-h-[44px]` em mobile
- Items da lista: `py-3` em mobile (mais espaço para toque)

### 10b. TextReader.tsx

Mudanças:
- Padding do texto: `p-4 sm:p-8`
- Header: flex-wrap em mobile, badges em nova linha
- Botão "Editar" (memo): `min-h-[44px]` em mobile

### 10c. CodePanel.tsx

Mudanças:
- Full width quando renderizado no MobileWorkspace
- Items: `py-2.5 sm:py-2` (mais espaço para toque)
- Busca: `text-base sm:text-xs` (evitar auto-zoom iOS)

### 10d. ThemePanel.tsx

Mudanças:
- Full width em mobile
- Botões de ação: `min-h-[44px]`

### 10e. ThemeGraph.tsx (touch)

Mudanças:
- D3 drag já suporta touch nativamente via d3-drag
- Nós: `radius * 1.5` quando `bp === "mobile"` (mais fácil de tocar)
- Painel de detalhes: renderizar como BottomSheet em mobile em vez de sidebar fixa

### 10f. Header.tsx

Mudanças:
- Esconder no mobile dentro do projeto (MobileHeader substitui)
- Mostrar no dashboard: adicionar hamburger menu em mobile

### 10g. DashboardClient.tsx

Mudanças:
- Grid: já usa `md:grid-cols-2 lg:grid-cols-3`, verificar se funciona
- Botão "Novo projeto": como FAB em mobile (`fixed bottom-6 right-6`)
- Inputs: `text-base` em mobile

**Verificação por componente:** Viewport 375px sem scroll horizontal, sem elementos cortados, sem sobreposição de texto.

---

## Tarefa 11 — Swipe entre documentos

> Na tab "Texto" do mobile, swipe horizontal navega entre documentos.

**Criar:** `src/lib/useSwipe.ts`

```ts
export function useSwipe(onLeft: () => void, onRight: () => void, threshold = 50) {
  // Track touchstart x, touchmove x, touchend
  // Se deltaX > threshold: onLeft (próximo doc) ou onRight (doc anterior)
  // Retornar { onTouchStart, onTouchMove, onTouchEnd } para aplicar no container
}
```

**Aplicar em:** `MobileWorkspace.tsx` no container da tab "text".

Indicador visual: dots abaixo do header mostrando documento atual / total.

---

## Tarefa 12 — Offline Queue

**Criar:** `src/lib/offlineQueue.ts`

```ts
import { openDB } from 'idb';

interface QueuedMutation {
  id: string;
  url: string;
  method: 'POST' | 'PATCH' | 'DELETE';
  body?: string;
  timestamp: number;
}

// Salvar mutação na fila quando offline
export async function queueMutation(mutation: Omit<QueuedMutation, 'id' | 'timestamp'>): Promise<void>

// Processar fila quando voltar online
export async function processQueue(): Promise<{ success: number; failed: number }>

// Contar mutações pendentes
export async function pendingCount(): Promise<number>
```

**Criar:** `src/components/OfflineIndicator.tsx`

Barra no topo: `"Offline — N mudanças pendentes"` em amarelo. Aparece quando `!navigator.onLine`. Desaparece ao reconectar (e processa fila automaticamente).

**Integrar em:** `src/app/[locale]/layout.tsx` — renderizar `<OfflineIndicator />` dentro do body.

---

## Tarefa 13 — Virtualização de listas longas

**Alterar:** `src/components/workspace/DocumentPanel.tsx` e `CodePanel.tsx`

Quando a lista tem mais de 50 itens, usar `react-window` em vez de `.map()`:

```tsx
import { FixedSizeList } from 'react-window';

// Só usar virtualização se lista é grande
{items.length > 50 ? (
  <FixedSizeList height={containerHeight} itemCount={items.length} itemSize={56}>
    {({ index, style }) => <DocItem doc={items[index]} style={style} />}
  </FixedSizeList>
) : (
  items.map(doc => <DocItem key={doc.id} doc={doc} />)
)}
```

---

## Tarefa 14 — Lazy loading de componentes pesados

**Alterar:** `src/components/Workspace.tsx` e `MobileWorkspace.tsx`

```tsx
import dynamic from 'next/dynamic';

const ThemeGraph = dynamic(() => import('./workspace/ThemeGraph').then(m => ({ default: m.ThemeGraph })), {
  ssr: false,
  loading: () => <div className="flex-1 flex items-center justify-center text-stone-400">Carregando grafo...</div>,
});

const ThemeManager = dynamic(() => import('./workspace/ThemeManager').then(m => ({ default: m.ThemeManager })), {
  ssr: false,
});

const ExportModal = dynamic(() => import('./workspace/ExportModal').then(m => ({ default: m.ExportModal })), {
  ssr: false,
});
```

**Remover** esses componentes dos imports estáticos no topo do arquivo e do `workspace/index.ts` (manter os exports para quem importar diretamente).

---

## Tarefa 15 — Páginas de suporte responsivas

### 15a. Login/Cadastro

**Alterar:** `src/app/[locale]/login/page.tsx` e `cadastro/page.tsx`

- Inputs: `text-base` (não `text-sm`) para evitar auto-zoom iOS
- Botão: `min-h-[44px]`
- Container: `px-4 sm:px-0`
- Card: `mx-4 sm:mx-auto`

### 15b. Billing

**Alterar:** `src/app/[locale]/pricing/page.tsx`

- Grid de planos: `grid-cols-1 md:grid-cols-3` (já deve ter, verificar)
- Botões: `min-h-[44px]`

**Alterar:** `src/app/[locale]/billing/manage/page.tsx`

- Tabela de pagamentos: `overflow-x-auto` no container (scroll horizontal em mobile)
- Ou: trocar tabela por cards empilhados em mobile usando breakpoint

### 15c. Admin

**Alterar:** `src/app/[locale]/admin/convites/page.tsx`

- Tabela → cards em mobile:
```tsx
{bp === "mobile" ? (
  invites.map(inv => <InviteCard key={inv.id} invite={inv} />)
) : (
  <table>...</table>
)}
```

---

## Ordem de execução

```
Tarefa 0  (useBreakpoint)         — sem dependência
Tarefa 1  (PWA manifest)          — sem dependência
Tarefa 2  (BottomSheet)           — sem dependência
    ↓
Tarefa 3  (MobileBottomNav)       — sem dependência
Tarefa 4  (MobileHeader)          — sem dependência
Tarefa 5  (MobileSidebar)         — sem dependência
    ↓
Tarefa 6  (MobileWorkspace)       — depende de 0, 3, 4
Tarefa 7  (Workspace roteador)    — depende de 0, 6
    ↓
Tarefa 8  (CodingFAB)             — sem dependência
Tarefa 9  (CodingPopup mobile)    — depende de 0, 2
Tarefa 10 (Subcomponentes)        — depende de 0
    ↓
Tarefa 11 (Swipe)                 — depende de 6
Tarefa 12 (Offline queue)         — independente
Tarefa 13 (Virtualização)         — independente
Tarefa 14 (Lazy loading)          — independente
Tarefa 15 (Páginas suporte)       — depende de 0
```

**Grupo 1 (fundação):** Tarefas 0, 1, 2, 3, 4, 5
**Grupo 2 (workspace mobile):** Tarefas 6, 7, 8, 9, 10
**Grupo 3 (polish):** Tarefas 11, 12, 13, 14, 15

Executar na ordem dos grupos. Dentro de cada grupo, as tarefas podem ser paralelizadas respeitando as dependências.

---

## Verificação final

Após todas as tarefas, executar em viewport de 375px:

```
[ ] App instalável como PWA (manifest + service worker)
[ ] Workspace mobile: 4 tabs funcionam (docs, texto, códigos, temas)
[ ] Sidebar abre como drawer e fecha com swipe/backdrop
[ ] Selecionar texto → FAB aparece → toque no FAB → BottomSheet com códigos
[ ] Aplicar codificação → highlight aparece no texto
[ ] Criar memorando → aparece na lista com badge
[ ] Grafo de temas: pinch-to-zoom e drag funcionam
[ ] Busca (lupa no header) → overlay fullscreen funciona
[ ] Login/cadastro: inputs não causam auto-zoom
[ ] Nenhum scroll horizontal em nenhuma página
[ ] Desktop (>1024px): ZERO regressão visual ou funcional
```

---

## Referência de arquivos

### Criar (16 arquivos)

```
src/lib/useBreakpoint.ts
src/lib/useSwipe.ts
src/lib/offlineQueue.ts
src/lib/useWorkspaceHandlers.ts
src/components/workspace/BottomSheet.tsx
src/components/workspace/MobileBottomNav.tsx
src/components/workspace/MobileHeader.tsx
src/components/workspace/MobileWorkspace.tsx
src/components/workspace/CodingFAB.tsx
src/components/MobileSidebar.tsx
src/components/OfflineIndicator.tsx
public/manifest.json
public/icons/icon-192.png
public/icons/icon-512.png
public/icons/apple-touch-icon.png
```

### Alterar (15 arquivos)

```
next.config.js                                    — adicionar withPWA
src/app/[locale]/layout.tsx                        — meta tags PWA
src/components/Workspace.tsx                       — roteador mobile/desktop
src/components/workspace/index.ts                  — novos exports
src/components/workspace/CodingPopup.tsx            — BottomSheet em mobile
src/components/workspace/MemoModal.tsx              — BottomSheet em mobile
src/components/workspace/ExportModal.tsx            — BottomSheet em mobile
src/components/workspace/SearchModal.tsx            — fullscreen em mobile
src/components/workspace/DocumentPanel.tsx          — breakpoints responsivos
src/components/workspace/TextReader.tsx             — breakpoints responsivos
src/components/workspace/CodePanel.tsx              — breakpoints responsivos
src/components/workspace/ThemePanel.tsx             — breakpoints responsivos
src/components/workspace/ThemeGraph.tsx             — touch + nós maiores
src/components/Header.tsx                          — hamburger mobile
src/components/DashboardClient.tsx                 — FAB mobile
```
