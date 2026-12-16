# Portfolio-CV Personal Homepage, Smooth CMS & Multi-Device Suite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformar o `portfolio-mjc` numa extensão viva e pessoal do CV de Marcelo Júnior Cumbe logo a partir do Início (`/`), com transições editoriais suaves (`motion` v12), upload de imagens blindado (multi-upload, preview instantâneo, 3 níveis de resiliência sem bug 401), edição super fluida no CMS (*drag-and-drop*, `Ctrl+S`, toasts, fotos 100% editáveis, invalidação imediata de cache e barra rápida no site público) e testes automatizados em Telemóvel, Tablet, PC e TV/4K.

**Architecture:** Mantém o schema relacional Prisma/PostgreSQL intacto, expandindo chaves em `SiteSettings` para sincronizar retrato, textos pessoais do Hero e fotos de atividades entre `/`, `/about` e `/admin/about`. Reestrutura o pipeline de upload (`api-client.ts` + `/api/admin/upload/token` + `/api/admin/upload`) com negociação automática OIDC -> Client Token -> Fallback Servidor/Local e invalidação centralizada via `revalidatePortfolioPaths`. Adiciona primitivos de animação `motion/react`, ordenação acessível com `@dnd-kit/sortable`, notificações `sonner` e suite E2E `@playwright/test` em 4 viewports.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript 5.7, Tailwind CSS 3.4, Prisma 6.4, `@vercel/blob` 2.8, `motion` 12.4, `@dnd-kit/core` + `@dnd-kit/sortable` + `@dnd-kit/utilities`, `sonner`, `vitest` 3, `@playwright/test`.

**Spec:** `docs/superpowers/specs/2026-12-16-portfolio-cv-cms-design.md`

## Global Constraints

- Preservar 100% dos 90 testes unitários existentes em `tests/*.test.ts` (limite de 50MB, bloqueio estrito de SVG e GIF, validação por Magic Bytes, proteção de ativos estáticos em `/images/`).
- No Windows PowerShell 5.1, executar comandos npm/npx através de `npm.cmd` e `npx.cmd`.
- Respeitar `prefers-reduced-motion` em todos os componentes animados (`useReducedMotion()`).
- Garantir zero *overflow* horizontal (`scrollWidth <= innerWidth`) nos 4 perfis de ecrã: Telemóvel (`390x844`), Tablet (`820x1180`), PC (`1440x900`) e TV/4K (`2560x1440`).

---

### Task 1: Instalar Dependências de UX, Drag-and-Drop e Playwright E2E

**Files:**
- Modify: `package.json`
- Create: `playwright.config.ts`
- Modify: `vitest.config.ts`

**Interfaces:**
- Produces: Pacotes `sonner`, `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `@playwright/test`; scripts `test:e2e` em `package.json`; exclusão de `e2e/**` no `vitest.config.ts`.

- [ ] **Step 1: Instalar pacotes runtime e dev**
  Run: `npm.cmd install sonner @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities` e `npm.cmd install -D @playwright/test`
- [ ] **Step 2: Configurar `vitest.config.ts` para ignorar pasta `e2e/` e criar `playwright.config.ts` com 4 projetos (`mobile`, `tablet`, `desktop`, `tv-4k`)**
- [ ] **Step 3: Instalar browser Chromium do Playwright (`npx.cmd playwright install chromium`) e correr `npm.cmd test` para confirmar baseline verde**

---

### Task 2: Blindar Pipeline de Upload de Imagens, Cache Revalidation e Batch Reorder APIs (TDD)

**Files:**
- Create: `src/lib/revalidate.ts`
- Modify: `src/app/api/admin/upload/token/route.ts`
- Modify: `src/lib/api-client.ts`
- Modify: `src/app/api/admin/projects/route.ts`
- Modify: `src/app/api/admin/projects/[id]/route.ts`
- Modify: `src/app/api/admin/settings/route.ts`
- Modify: `src/app/api/admin/experience/route.ts`
- Modify: `src/app/api/admin/experience/[id]/route.ts`
- Modify: `src/app/api/admin/education/route.ts`
- Modify: `src/app/api/admin/education/[id]/route.ts`
- Modify: `src/app/api/admin/skills/route.ts`
- Modify: `src/app/api/admin/skills/[id]/route.ts`
- Create: `src/app/api/admin/projects/by-slug/[slug]/route.ts`
- Test: `tests/token-route.test.ts`, `tests/upload-resilience.test.ts`

**Interfaces:**
- Produces:
  - `revalidatePortfolioPaths(extraPaths?: string[]): void` em `src/lib/revalidate.ts`
  - `uploadAssetDirectly(file: File, options?: DirectUploadOptions): Promise<DirectUploadResult>` (3 níveis: OIDC Presigned -> Client Token -> Server/Local Fallback)
  - `uploadMultipleAssets(files: File[], options?: MultiUploadOptions): Promise<MultiUploadItemResult[]>`
  - `PATCH /api/admin/experience`, `PATCH /api/admin/education`, `PATCH /api/admin/skills`, `PATCH /api/admin/projects` aceitando `{ orderedIds: string[] }` para reordenação atómica instantânea.

- [ ] **Step 1: Escrever testes falhantes em `tests/token-route.test.ts` e `tests/upload-resilience.test.ts`** (webhook `blob.upload-completed` sem cookie de sessão retorna `200`, fallback automático funciona mesmo após *probe* devolver mensagem em português, fallback para `upload()` quando `BLOB_PREFER_CLIENT_TOKEN`, e upload múltiplo em lote).
- [ ] **Step 2: Executar `npm.cmd test` e verificar falha esperada (RED).**
- [ ] **Step 3: Implementar `src/lib/revalidate.ts`, atualizar `/api/admin/upload/token/route.ts`, `src/lib/api-client.ts` e adicionar `revalidatePortfolioPaths` + `PATCH` de reordenação nas rotas `/api/admin/*` + limpeza segura de órfãos em `PUT /api/admin/settings`.**
- [ ] **Step 4: Executar `npm.cmd test` e verificar todos os testes verdes (GREEN).**

---

### Task 3: Experiência de Edição Ultra-Suave no CMS + Barra Rápida no Site Público

**Files:**
- Create: `src/hooks/useSaveShortcut.ts`
- Create: `src/components/admin/AdminToaster.tsx`
- Create: `src/components/admin/AdminFloatingBar.tsx`
- Modify: `src/app/admin/layout.tsx`
- Modify: `src/components/admin/ImageUploader.tsx`
- Modify: `src/components/admin/ProjectMediaManager.tsx`
- Modify: `src/components/admin/ProjectForm.tsx`
- Modify: `src/components/admin/ProjectsTable.tsx`
- Modify: `src/app/admin/about/page.tsx`
- Modify: `src/app/admin/settings/page.tsx`
- Modify: `src/app/admin/experience/page.tsx`
- Modify: `src/app/admin/education/page.tsx`
- Modify: `src/app/admin/skills/page.tsx`

**Interfaces:**
- Consumes: `uploadAssetDirectly`, `uploadMultipleAssets`, `PATCH` batch reorder endpoints, `@dnd-kit/sortable`, `sonner`.
- Produces: Drag-and-drop e preview instantâneo em `ImageUploader` e `ProjectMediaManager`, upload múltiplo simultâneo, reordenação otimista *drag-and-drop* sem recarregar página, edição completa das 3 fotos de atividades + Hero + introdução pessoal em `/admin/about`, atalho `Ctrl+S` + aviso de alterações pendentes, e `AdminFloatingBar` para acesso rápido no site público.

- [ ] **Step 1: Criar `useSaveShortcut.ts`, `AdminToaster.tsx` e integrar no `src/app/admin/layout.tsx`.**
- [ ] **Step 2: Renovar `ImageUploader.tsx` (drag-and-drop, preview instantâneo `URL.createObjectURL`, retry, remover imagem opcional) e `ProjectMediaManager.tsx` (seleção/drop de múltiplos ficheiros em paralelo com fila visual + reordenação *drag-and-drop* com `@dnd-kit/sortable`).**
- [ ] **Step 3: Atualizar `ProjectForm.tsx`, `AdminAboutPage` (adicionando introdução pessoal da Home, fundo do Hero e as 3 fotos + legendas de atividades em campo), `AdminSettingsPage`, e modernizar `AdminExperiencePage`, `AdminEducationPage`, `AdminSkillsPage` e `ProjectsTable` com reordenação otimista instantânea + toasts.**
- [ ] **Step 4: Criar `AdminFloatingBar.tsx` contextual por rota para utilizadores autenticados.**

---

### Task 4: Primitivos de Transição (`motion` v12), Responsividade Multi-Ecrã (Mobile a TV 4K) e Novo Início CV-Portfólio

**Files:**
- Create: `src/components/motion/MotionPrimitives.tsx`
- Create: `src/app/(public)/template.tsx`
- Modify: `src/app/globals.css`
- Modify: `src/app/(public)/layout.tsx`
- Modify: `src/app/(public)/page.tsx`
- Modify: `src/app/(public)/about/page.tsx`
- Modify: `src/app/(public)/experience/page.tsx`
- Modify: `src/components/projects/ProjectCard.tsx`
- Modify: `src/components/projects/ProjectsCatalog.tsx`
- Modify: `src/components/gallery/Lightbox.tsx`
- Modify: `src/components/layout/Header.tsx`

**Interfaces:**
- Consumes: `motion/react`, `SiteSettings`, `Education`, `Experience`, `Skill`, `Project`, `AdminFloatingBar`.
- Produces: Página `Início` (`/`) pessoal e humana funcionando como extensão viva do CV + Portfólio; `AboutPage` sincronizada com fotos de atividades editáveis no CMS; transições suaves entre páginas, secções, filtros de catálogo e Lightbox; suporte CSS dedicado a ecrãs Telemóvel, Tablet, PC e TV/4K.

- [ ] **Step 1: Criar `MotionPrimitives.tsx` (`PageTransition`, `RevealSection`, `StaggerGrid`, `StaggerItem`) e `src/app/(public)/template.tsx`, respeitando `useReducedMotion`.**
- [ ] **Step 2: Refinar `src/app/globals.css` para escala multi-ecrã (Telemóvel 360px+, Tablet, PC 1540px e TV/4K 2200px–3840px com `:focus-visible` arquitetónico e prevenção de overflow).**
- [ ] **Step 3: Redesenhar `src/app/(public)/page.tsx` como CV-Portfólio Pessoal (Hero com retrato e voz pessoal + acesso direto ao CV, Snapshot Vivo de Formação/Experiência/Software, Obras em Destaque com papel do autor, Registos Reais em Campo & Ensino sincronizados com o CMS, Disciplinas e Convite Pessoal) e sincronizar `src/app/(public)/about/page.tsx`.**
- [ ] **Step 4: Integrar animações fluidas em `ProjectsCatalog.tsx` (incluindo categoria `'BIM & Técnico'` e categorias dinâmicas), `ProjectCard.tsx` (exibindo `role`), `Lightbox.tsx` e `PublicLayout` (com `AdminFloatingBar`).**

---

### Task 5: Suite E2E Multi-Dispositivo (Telemóvel, Tablet, PC e TV/4K) & Verificação Completa de Produção

**Files:**
- Create: `e2e/portfolio-multidevice.spec.ts`
- Create: `e2e/cms-edit-upload.spec.ts`

**Interfaces:**
- Verifica todos os fluxos reais em navegador Chromium nos 4 perfis (`mobile`, `tablet`, `desktop`, `tv-4k`), `vitest`, `tsc --noEmit`, `npm.cmd run lint` e `npm.cmd run build`.

- [ ] **Step 1: Escrever `e2e/portfolio-multidevice.spec.ts` testando nos 4 dispositivos (Telemóvel, Tablet, PC, TV/4K): presença pessoal e CV no Início, ausência total de scroll horizontal, navegação entre páginas, filtros de projetos e Lightbox.**
- [ ] **Step 2: Escrever `e2e/cms-edit-upload.spec.ts` testando login Admin, barra flutuante no site público, upload real de imagem (única e múltipla), edição do perfil/atividades e verificação imediata no site público.**
- [ ] **Step 3: Executar `npm.cmd test`, `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run build` e `npx.cmd playwright test` e confirmar 0 falhas com evidência real.**
