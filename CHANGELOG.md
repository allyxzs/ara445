# Changelog

Todas as mudanças relevantes do ARA 445 Costura, no formato
[Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e
versionamento semântico.

## [1.0.0] - 2026-12-14

### Adicionado

- Detector local de inconsistências entre front e back em TypeScript
  (Node 22+, type stripping nativo, zero dependências), só leitura:
  nenhum código sai da máquina.
- Leitura de chamadas do front: `fetch` (método nas opções, template
  literal, concatenação), `axios`/`api`/`cliente`/`client`/`http` e
  `XMLHttpRequest.open`.
- Leitura de rotas do back: Express/Fastify/Hono, FastAPI, Flask, Nest,
  Django e route handlers do Next, com parâmetros normalizados
  (`:id`, `{id}`, `<int:id>`, `${id}`, `[id]` → `:param`).
- Comparação de tipos compartilhados (`interface`/`type`, Pydantic/
  dataclass, struct Go com tag `json`) com tradução de tipos entre
  línguas (`int` → `number`, `str` → `string`, …).
- Marcas de giz: rota sem definição, método HTTP divergente, rota sem
  chamada e campo divergente, sempre com arquivo e linha; alinhamento
  percentual das chamadas.
- CLI `bin/ara445` com `demo`, `scan [--json]`, `serve`, `grafico` e
  `help`; códigos de saída 0/1/2 no scan para uso em CI.
- Ateliê web em `127.0.0.1:4450`: molde de papel pardo com alfinetes,
  fita métrica, retalhos do front e do back alinhavados, quadro de giz
  com filtros e destaque da linha, moldes de tipos campo a campo.
- API JSON local (`/api/saude`, `/api/exemplo`, `/api/scan`) com erros
  400/404/405.
- Molde de exemplo determinístico em `exemplo/` (9 chamadas, 8 rotas,
  6 costuras firmes, 7 marcas de giz, alinhamento de 66,7%) e gráfico
  SVG gerado pelo programa, conferido byte a byte no CI.
- Testes com `node:test`, Makefile, CI em `ubuntu-24.04` com Node 22 e
  licença MIT.
