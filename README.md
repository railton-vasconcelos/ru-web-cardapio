# RU Web Cardápio

Automação autônoma do cardápio do **Restaurante Universitário da UFC (Fortaleza)** com scraping, geração de card semanal em PNG (alta resolução) e disparo via **Evolution API**.

## Stack

- **Runtime:** Node.js · TypeScript (ESM)
- **Scraping & Validação:** `cheerio` · `zod`
- **Renderização de Card:** `satori` · `@resvg/resvg-js`
- **Agendamento & Persistência:** `croner` · `write-file-atomic`
- **Testes & Infra:** `vitest` · Docker / Docker Compose · GitHub Actions

## Estrutura

```text
src/
├── config/      # Leitura e validação de ambiente
├── scraper/     # Coleta do cardápio oficial da UFC
├── formatter/   # Normalização e montagem das mensagens
├── renderer/    # Geração do card semanal em PNG (Satori + Resvg)
├── dispatcher/  # Envio via Evolution API
├── scheduler/   # Execução periódica (croner)
├── storage/     # Persistência atômica local
└── types/       # Contratos TypeScript
```

## Como Executar

```bash
cp .env.example .env   # preencha as variáveis e mantenha DRY_RUN=true para testar
npm ci
npm run typecheck
npm test

# Execução pontual
npm run sync:once
npm run dispatch:once

# Build e produção
npm run build
npm start
```

## Licença

Distribuído sob a licença **MIT**. Consulte [LICENSE](LICENSE).
