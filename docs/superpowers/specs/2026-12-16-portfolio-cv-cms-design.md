# MJC Portfolio-CV & Smooth CMS Redesign — Design Specification

**Date:** 2026-12-16
**Author:** Marcelo Júnior Cumbe & Antigravity
**Project:** `E:\Antigravity\portfolio-mjc` (Next.js 15 App Router, React 19, TypeScript, Tailwind CSS, Prisma ORM, Vercel Blob, `motion` v12)

---

## 1. Context & Problem Statement

O portfólio **MJC Architecture** possui uma base técnica sólida (Next.js 15, Prisma, autenticação JWT/RBAC, catálogo de 12 projetos). No entanto, apresenta três problemas centrais identificados pelo autor:

1. **Página "Início" (`/`) impessoal vs. Página "Sobre" (`/about`) pessoal:**
   - Entrar por `/about` transmite imediatamente quem é Marcelo Júnior Cumbe (história pessoal, retrato, formação na UEM, docência nos CFM-Beira, workshop GIZ, liderança na YouthMappers, caixa de ferramentas BIM/GIS e CV).
   - Entrar por `/` parece um portal corporativo genérico ("ARQUITETURA & PLANEAMENTO"), escondendo o autor a meio da página com imagens estáticas fixas no código (`/images/about_portrait.jpg`) que ignoram as alterações feitas no CMS.
2. **Falta de transições fluidas e garantia multi-ecrã:**
   - Embora `motion` (`^12.4.0`) esteja instalado no `package.json`, nenhum componente o utiliza.
   - O layout e a experiência precisam de validação rigorosa e testes automatizados em **Telemóvel**, **Tablet**, **PC** e **TV / Ecrãs 4K**.
3. **Bugs de Upload de Imagens e Atrito na Edição do CMS:**
   - **Bug Crítico 1 (`401` e `DUMMY_WEBHOOK_PUBLIC_KEY` em `/api/admin/upload/token`):** O endpoint verifica o cookie `getSession()` *antes* de tratar o webhook `blob.upload-completed` disparado pelos servidores da Vercel (que não enviam cookies de navegador), devolvendo `401`. Além disso, passa `onUploadCompleted` mesmo quando `BLOB_WEBHOOK_PUBLIC_KEY` não existe (usando uma chave dummy inválida), quebrando o callback do Vercel Blob.
   - **Bug Crítico 2 (Negociação OIDC vs. RW Token e Quebra de Fallback em `api-client.ts`):** O cliente tenta apenas `uploadPresigned` e, ao falhar, faz um *probe* que sobrescreve a mensagem de erro original em inglês por uma mensagem em português — impedindo a condição de fallback (`errorMsg.includes('Failed to retrieve')`) de disparar.
   - **Bug Crítico 3 (Cache Estagnado):** As rotas de escrita do CMS (`projects`, `settings`, `experience`, `education`, `skills`) não invocam `revalidatePath`, deixando imagens e textos antigos visíveis após guardar.
   - **Atrito de UX:** Upload limitado a 1 ficheiro por vez, ausência de pré-visualização instantânea (`URL.createObjectURL`) durante o envio, reordenação lenta por setas que recarregam a página inteira, ausência de *drag-and-drop*, ausência de atalho `Ctrl+S`/toasts, ausência de barra rápida de edição no site público e impossibilidade de editar no CMS as 3 fotografias de atividades em campo e o fundo do Hero.

---

## 2. Goals & Non-Goals

### Goals
- Transformar a página **Início (`/`)** numa **extensão viva e pessoal do CV + Portfólio** de Marcelo Júnior Cumbe, mantendo `/projects`, `/about`, `/experience` e `/contact` como páginas dedicadas de aprofundamento.
- Implementar **transições editoriais suaves** com `motion` v12 (transição de página, revelação progressiva no scroll, animação de grelha filtrável em `/projects` e Lightbox fluido), respeitando `prefers-reduced-motion`.
- Garantir responsividade exemplar e testada automaticamente em **Telemóvel** (`390x844`), **Tablet** (`820x1180`), **PC** (`1440x900`) e **TV / 4K** (`2560x1440`).
- Tornar o **upload de imagens 100% resiliente** (suporte automático a Vercel Blob Presigned OIDC, Client Token `BLOB_READ_WRITE_TOKEN` e fallback seguro para upload servidor/disco local, upload múltiplo simultâneo e pré-visualização instantânea).
- Tornar a **edição muito mais suave**: reordenação *drag-and-drop* (`@dnd-kit`), toasts editoriais (`sonner`), atalho `Ctrl+S` / `Cmd+S`, indicador de alterações pendentes, edição das fotos de atividades e Hero no CMS, invalidação instantânea de cache (`revalidatePath`) e **Barra Flutuante de Edição Rápida** no site público para administradores autenticados.

### Non-Goals
- Não criar um construtor visual inline estilo Wix/Webflow na página pública (mantém-se a separação limpa entre site público rápido e CMS editorial fluido, ligados pela barra rápida de edição).
- Não alterar o modelo relacional existente em `prisma/schema.prisma` de forma destrutiva (novas configurações visuais usam `SiteSettings` chave-valor já existente, garantindo compatibilidade total com Neon PostgreSQL e SQLite local).

---

## 3. Architecture & Component Design

### 3.1. Homepage (`/`) como Extensão Viva do CV + Portfólio
A página `src/app/(public)/page.tsx` passa a consumir em paralelo: `featuredProjects`, `allProjectsCount`, `experiences`, `educations`, `skills` e `siteSettings`.

Estrutura narrativa em 6 capítulos pessoais e editoriais:
1. **Hero Pessoal & Assinatura de Autor (CV Header Vivo):**
   - Layout assimétrico de 12 colunas:
     - **Coluna Principal (7 cols):** Badge de disponibilidade/estado configurável (`settings.author_availability` — ex.: *"Disponível para Projetos, Estágio Profissional & Consultoria BIM"*), Nome do Autor (`Marcelo Júnior Cumbe`), título/posicionamento pessoal (`settings.about_presentation_title`), síntese autobiográfica em 1.ª pessoa (`settings.hero_personal_intro` com fallback inteligente para `about_bio_p1`), localização (`Catembe, Maputo · Moçambique`) e 3 ações claras: **Ver Obras (`allProjectsCount`)**, **Baixar CV (PDF)** e **Iniciar Conversa**.
     - **Coluna Retrato Editorial (5 cols):** Fotografia real do autor (`settings.about_portrait`, sincronizada com o CMS!), moldura arquitetónica com cartão de dados rápidos (*Base*, *Foco*, *Formação Principal*) e assinatura visual.
   - Fundo atmosférico subtil com `settings.hero_bg_image || '/images/hero_bg.jpg'` e textura arquitetónica.
2. **Snapshot Executivo do CV (Quem Sou em 3 Pilares + Métricas):**
   - Barra de 4 indicadores configuráveis (`hero_stat_1..4`).
   - Grelha de 3 cartões vivos alimentados pela BD:
     - **Percurso Académico** (destaque da formação principal da tabela `Education`, com link para `/about#educacao`).
     - **Experiência & Docência Recente** (últimos cargos da tabela `Experience`, com link para `/experience`).
     - **Arsenal Técnico BIM · GIS · 3D** (chips reais da tabela `Skill` agrupados por nível/categoria, com link para `/about#ferramentas`).
3. **Obras Selecionadas (O Que Já Fiz):**
   - Grelha animada dos projetos em destaque (`ProjectCard` enriquecido com exibição opcional do `role` — papel desempenhado por Marcelo na obra, reforçando o caráter de CV prático).
4. **Prática em Campo, Docência & Comunidade:**
   - As 3 fotografias documentais (`settings.activity_1_img`, `activity_2_img`, `activity_3_img` e respetivas legendas/títulos `activity_1_caption..3`, com fallback para `/images/activity_1..3.jpg`), mostrando Marcelo em ação real (CFM-Beira, GIZ, YouthMappers) + filosofia de trabalho e link direto para a história completa em `/about`.
5. **Domínios de Prática Integrada:**
   - Os 4 domínios (Projeto Arquitetónico, Planeamento Urbano, Modelação BIM, Cartografia & GIS) com micro-interações subtis.
6. **Convite Pessoal para Colaboração / Recrutamento:**
   - CTA final com canais rápidos (Formulário, WhatsApp, Email, LinkedIn e Download direto do CV).

### 3.2. Sistema de Transições (`motion` v12) & Multi-Ecrã (Mobile, Tablet, PC, TV/4K)
- **`src/components/motion/MotionPrimitives.tsx`:**
  - `PageTransition`: Transição suave de entrada (`opacity` + `y` subtil de `12px`, curva `cubic-bezier(0.22, 1, 0.36, 1)`, duração `0.38s`), integrada em `src/app/(public)/template.tsx`.
  - `RevealSection` & `StaggerGrid` / `StaggerItem`: Revelação editorial ao entrar no viewport (`whileInView`, `viewport={{ once: true, margin: '-60px' }}`), respeitando `useReducedMotion()`.
- **Animações Interativas em Componentes Existentes:**
  - `ProjectsCatalog.tsx`: `AnimatePresence` + `motion.div layout` nos cards filtrados + indicador animado `layoutId="activeCategoryTab"` nas abas de categoria (incluindo `'BIM & Técnico'` e categorias dinâmicas).
  - `Lightbox.tsx`: Transição suave de abertura/fecho e troca de imagens com suporte a gestos/teclado (`Escape`, `ArrowLeft`, `ArrowRight`) e botões com alvo de toque `>= 44x44px`.
- **Adaptação Multi-Ecrã (`globals.css` & Tailwind):**
  - **Telemóvel (`< 640px`):** Tipografia fluida (`clamp`), botões/links sem quebra feia, zero `overflow-x`, barras de ação sticky acessíveis no polegar.
  - **Tablet (`640px – 1024px`):** Grelhas de 2 colunas equilibradas, sidebar do admin em drawer deslizante suave.
  - **PC (`1024px – 1920px`):** Grelha editorial de 12 colunas (`max-width: 1540px`).
  - **TV / Ecrãs 4K (`>= 2200px`):** Escala proporcional dedicada (`.arch-container` expande harmoniosamente até `1920px` em ecrãs `2560px+` com escala tipográfica controlada e estados `:focus-visible` de alto contraste para navegação por teclado/comando).

### 3.3. Pipeline de Upload de Imagens Zero-Bugs
1. **Correção do Endpoint `/api/admin/upload/token` (`src/app/api/admin/upload/token/route.ts`):**
   - Ler o JSON do pedido primeiro (devolvendo `400` se malformado).
   - **Se `rawBody.type === 'blob.upload-completed'`:** Processar o callback **sem exigir cookie de sessão do utilizador** (pois a chamada vem dos servidores da Vercel), validando a assinatura criptográfica quando `BLOB_WEBHOOK_PUBLIC_KEY` ou `BLOB_READ_WRITE_TOKEN` estiver definido e registando `ActivityLog`.
   - **Para emissão (`blob.generate-presigned-url` ou `blob.generate-client-token`):** Exigir `getSession()` (`401`) e `requireRoles(session, ['ADMIN', 'EDITOR'])` (`403`).
   - Se `BLOB_STORE_ID` não estiver presente mas `BLOB_READ_WRITE_TOKEN` estiver (ou se `issueSignedToken` falhar por ausência de OIDC ativo), responder com código claro `BLOB_PREFER_CLIENT_TOKEN` (`409`) para que o cliente use imediatamente `upload()` (`handleUpload`) em vez de falhar!
   - Em `handleUploadPresigned`, anexar `onUploadCompleted` **apenas** quando `process.env.BLOB_WEBHOOK_PUBLIC_KEY` real estiver configurado, evitando callbacks órfãos ou falhas de assinatura com chave dummy.
2. **Cliente Resiliente & Multi-Upload (`src/lib/api-client.ts`):**
   - `uploadAssetDirectly(file, options)` com cascata inteligente de 3 níveis:
     1. **Nível 1 (OIDC Presigned):** `uploadPresigned` via `/api/admin/upload/token`.
     2. **Nível 2 (Client Token RW):** Se o servidor indicar `BLOB_PREFER_CLIENT_TOKEN` (ou `BLOB_READ_WRITE_TOKEN` ativo), executa `upload()` diretamente para o Vercel Blob.
     3. **Nível 3 (Server/Local Fallback):** Preserva o erro bruto original (`rawError`) separado da mensagem de *probe*. Em ambiente local (`localhost` / `127.0.0.1`) **ou** para imagens até `4.4 MB` quando o upload direto cliente-nuvem falhar por bloqueio de rede/CORS/OIDC, recorre automaticamente a `POST /api/admin/upload` (que grava no Vercel Blob via `put()` no servidor ou em `public/images/uploads/` localmente).
   - `uploadMultipleAssets(files, options)`: Processa múltiplos ficheiros com concorrência controlada (3 em paralelo) e callbacks individuais de progresso/estado.

### 3.4. UX de Edição Suave no CMS & Barra Rápida no Site Público
1. **Notificações Globais (`sonner`):**
   - `<Toaster theme="dark" position="bottom-right" richColors />` no layout do Admin, substituindo esperas silenciosas por feedback imediato e elegante.
2. **`ImageUploader.tsx` Renovado:**
   - Suporte a **Drag-and-Drop** direto no cartão, **pré-visualização local instantânea** (`URL.createObjectURL`) durante o carregamento, barra de progresso percentual real, botão de *Tentar Novamente* e validação amigável.
   - Usado em `/admin/about` para:
     - Retrato de Perfil (`about_portrait`)
     - Imagem de Ambiente do Hero (`hero_bg_image`)
     - 3 Fotografias + Legendas de *Atividades, Formação & Comunidade* (`activity_1..3_img`, `activity_1..3_caption`).
3. **`ProjectMediaManager.tsx` com Multi-Upload & Drag-and-Drop:**
   - Input `multiple` + *drag-and-drop* de várias imagens em simultâneo, exibindo fila visual de uploads com miniaturas instantâneas e progresso individual.
   - Reordenação por arrastar (*drag-and-drop* com `@dnd-kit/sortable` + pega `GripVertical`), mantendo também botões acessíveis para cima/baixo.
4. **Reordenação Instantânea em Lote (`PATCH` batch reorder) & Atalho `Ctrl+S`:**
   - Novas ações `PATCH` em `/api/admin/experience`, `/api/admin/education`, `/api/admin/skills` e `/api/admin/projects` para gravar nova ordem numa única transação Prisma com **atualização otimista imediata na UI** (zero ecrãs de "A carregar..." ao mover itens!) e suporte a *drag-and-drop*.
   - Hook `useSaveShortcut` (`Ctrl+S` / `Cmd+S`) e indicador *"Alterações por guardar"* em `ProjectForm`, `AdminAboutPage` e `AdminSettingsPage`.
5. **Invalidação Instantânea de Cache (`src/lib/revalidate.ts`):**
   - Utilitário `revalidatePortfolioPaths` invocado após qualquer mutação nas APIs `/api/admin/*`, garantindo que o site público reflete as alterações no mesmo segundo.
6. **Barra Flutuante "Modo Editor" (`src/components/admin/AdminFloatingBar.tsx`):**
   - Renderizada em `src/app/(public)/layout.tsx` **apenas** quando `await getSession()` devolve sessão válida (`ADMIN` ou `EDITOR`).
   - Deteta a rota atual (`pathname`):
     - Em `/` → atalhos *"Editar Perfil & Início"* (`/admin/about`) e *"Métricas & Site"* (`/admin/settings`).
     - Em `/about` → *"Editar Página Sobre"* (`/admin/about`) e *"Competências"* (`/admin/skills`).
     - Em `/experience` → *"Editar Experiências"* (`/admin/experience`).
     - Em `/projects` → *"Novo Projeto"* (`/admin/projects/new`) e *"Gerir Projetos"* (`/admin/projects`).
     - Em `/projects/[slug]` → *"Editar Este Projeto"* (resolve o `id` pelo `slug` ou link direto `/admin/projects?editSlug=...` / endpoint rápido).

---

## 4. Verification & Multi-Device Automated Testing Strategy

1. **Unit & Integration Tests (`Vitest`):**
   - Manter os 90 testes existentes 100% verdes.
   - Novos testes cobrindo:
     - Webhook `blob.upload-completed` sem cookie de sessão (`200 OK`, não `401`).
     - Negociação automática OIDC Presigned -> Client Token -> Server/Local Fallback em `uploadAssetDirectly` (garantindo que o *probe* em português nunca bloqueia o fallback!).
     - Upload múltiplo (`uploadMultipleAssets`).
     - Reordenação transacional em lote (`PATCH`) e invalidação de cache (`revalidatePortfolioPaths`).
     - Validação de `isValidMediaUrl` e limpeza segura de órfãos em `SiteSettings`.
2. **End-to-End Multi-Device Tests (`Playwright`):**
   - Configuração `playwright.config.ts` com 4 projetos de dispositivo:
     - `mobile` (`390x844`, `isMobile: true`, `hasTouch: true`)
     - `tablet` (`820x1180`, `isMobile: true`, `hasTouch: true`)
     - `desktop` (`1440x900`)
     - `tv-4k` (`2560x1440`)
   - Testes E2E verificando:
     - Presença pessoal no **Início** (nome, retrato, resumo de CV, link de CV, projetos em destaque, competências, percurso e fotos de campo).
     - Zero *overflow* horizontal (`document.documentElement.scrollWidth <= window.innerWidth`) em todas as páginas principais nos 4 tamanhos de ecrã!
     - Navegação fluida entre `Início`, `Projetos` (com filtros), `Sobre`, `Experiência` e `Contacto` (menu mobile/tablet e barra desktop/TV).
     - Login no CMS (`/admin/login`), Barra Flutuante de Edição no site público, upload real de imagem PNG/JPG gerada em teste, reordenação e gravação refletida imediatamente no site público!
