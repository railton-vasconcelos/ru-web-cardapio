# Plano Técnico — Cardápio do RU (`/ru`)

## 1. Objetivo
Unificar no repositório `RU-WEB-CARDAPIO`:
1. O **bot autônomo do WhatsApp** (já em produção no HAIKU via Docker Compose + Evolution API).
2. A **API HTTP JSON** servindo o cardápio semanal armazenado em `MenuStore`, o regime de funcionamento (`vacationSchedule.ts`) e o link de convite do grupo resolvido automaticamente via Evolution API.
3. O **app Web/PWA oficial do Facilita** em `https://facilita.dev/ru`, seguindo o Design System **02. Instrumento** (Dark Mode default + Light Mode fosco).

## 2. Arquitetura Escolhida (Convenção Facilita)
- **Web/PWA (`web/`):** Vite + React + TypeScript + `vite-plugin-pwa`, publicado na Cloudflare Workers Static Assets (`facilita-ru`) em `facilita.dev/ru*` com `VITE_BASE_PATH=/ru/`.
- **Backend Bot + API (`src/`):** Node 22 + TypeScript + `node:http` nativo rodando no **HAIKU** (`127.0.0.1:3000`), exposto via Cloudflare Tunnel/Proxy em `https://ru-api.facilita.dev`.
- **Resolução do Grupo WhatsApp:** `GET /group/inviteCode/{instance}?groupJid=120363415373960410@g.us` na Evolution API com cache em memória (TTL 6h) e fallback opcional em `WHATSAPP_GROUP_URL`.
- **Offline-first no navegador:** Service Worker Workbox (`NetworkFirst` em `/api/menu/*`) + espelho em `localStorage` com timestamp de última sincronização.

## 3. Fonte Oficial de Dados
- Portal da UFC: `https://ufc2012.ufc.br/restaurante/cardapio/1-restaurante-universitario-de-fortaleza`
- Regras de recesso (21/12 a 03/01) e férias (04/01 a 28/02): `src/config/vacationSchedule.ts` (espelhadas no cliente para funcionamento offline).

## 4. Fora de Escopo (desta entrega)
- Alertas individuais por prato favorito (planejado para `/ru/alerta`).
- Autenticação ou contas de usuário.
