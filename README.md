# RU Web Cardápio — Facilita (`/ru`)

Bot autônomo do WhatsApp + API JSON + Web/PWA oficial do **Cardápio do RU da UFC (Fortaleza)** em [`facilita.dev/ru`](https://facilita.dev/ru).

## Arquitetura

- **Backend Bot + API (`src/`):** Node.js · TypeScript (ESM) · `cheerio` · `zod` · `satori` · `@resvg/resvg-js` · `croner` · `node:http`. Roda no HAIKU via Docker Compose e expõe `https://ru-api.facilita.dev`.
- **Frontend Web/PWA (`web/`):** Vite · React 18 · TypeScript · `lucide-react` · `vite-plugin-pwa` · Design System **02. Instrumento** (Dark Mode default + Light Mode fosco). Publicado na Cloudflare Workers Static Assets (`facilita-ru`) em `https://facilita.dev/ru`.

### Endpoints da API (`ru-api.facilita.dev`)

- `GET /health` — status do serviço, regime atual e última sincronização.
- `GET /api/menu/week` — cardápio semanal completo, regime de funcionamento (`normal`, `closed_recess`, `vacation_special`) e link do grupo do WhatsApp resolvido automaticamente via Evolution API.
- `GET /api/menu/today` — cardápio do dia atual e spoiler do dia seguinte.
- `POST /api/menu/refresh` — sincronização sob demanda com cooldown (2 min) e bloqueio automático em recesso.

## Como Executar Localmente

### Backend (Bot + API)

```bash
cp .env.example .env   # mantenha DRY_RUN=true para testar localmente
npm ci
npm run sync:once      # baixa o cardápio da semana em ./data/latest.json
npm run dev            # sobe crons + API HTTP em http://127.0.0.1:3000
```

### Frontend Web/PWA (`web/`)

```bash
cd web
cp .env.example .env   # em dev, deixe VITE_API_URL vazio para usar o proxy do Vite
npm ci
npm run dev            # abre em http://localhost:5173
```

### Validação e Deploy

```bash
# Backend
npm run typecheck && npm test && npm run build

# Frontend Web/PWA
npm run web:typecheck && npm run web:test && npm run web:build

# Deploy Cloudflare (facilita.dev/ru)
npm run web:deploy:cf
```

## Fonte Oficial

- [Restaurante Universitário — UFC Fortaleza](https://ufc2012.ufc.br/restaurante/cardapio/1-restaurante-universitario-de-fortaleza)

## Licença

Distribuído sob a licença **MIT**. Consulte [LICENSE](LICENSE).
