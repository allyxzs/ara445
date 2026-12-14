<p align="center">
  <img src="assets/demo.gif" alt="ARA 445 Costura em ação: a agulha desce costurando a junção entre o retalho do front e o do back, e as costuras tortas ganham marca de giz" width="820">
</p>

<p align="center">
  <img src="assets/logo.svg" alt="Logo do ARA 445 Costura" width="140">
</p>

# ARA 445 Costura

**Front e back, na mesma medida**

Detector de inconsistências entre o front e o back do seu projeto local:
as **rotas que o front chama** contra as **rotas que o back define**, os
**métodos HTTP** de cada costura e os **campos dos tipos compartilhados**
medidos dos dois lados. Onde a medida não bate — rota chamada que não
existe, `PATCH` onde o back só aceita `PUT`, `idade: string` na tela e
`idade: number` na API — o Costura marca com giz, com arquivo e linha.

Tudo roda **100% local**: TypeScript no Node 22+ com type stripping
nativo, **zero dependências**, servidor web apenas em `127.0.0.1:4450`,
nenhuma rede externa. O Costura **só lê** os arquivos do projeto: não
executa código, não escreve nada neles e não manda código para a nuvem.

![A mesa do ateliê do ARA 445 Costura](assets/print.png)

## A mesa do ateliê

A interface é a **mesa de corte de um ateliê de costura**: a **fita
métrica amarela** esticada no topo, o **molde de papel pardo** com a
linha de corte tracejada preso por **alfinetes** de cabeça vermelha e
azul, e dois retalhos alinhavados no meio — o **xadrez azul do front** e
o **listrado verde do back** — unidos pela linha de alinhavo, com um
ponto ✓ para cada costura firme e um ✗ para cada costura torta. As
inconsistências vão para o **quadro de giz** de moldura de madeira:
clique numa marca e o retalho destaca a linha onde ela está alinhavada;
os filtros separam sem definição, método torto, sem chamada e campos.
Embaixo, os **moldes dos tipos compartilhados** comparam campo a campo,
tingindo a linha cuja medida diverge. Fontes do sistema, sem CDN.

## O que ele confere

| Marca de giz | O que significa |
| --- | --- |
| ✗ rota sem definição | o front chama uma rota que o back não define |
| ✗ método torto | o caminho existe, mas não com o método HTTP chamado |
| ○ retalho esquecido | o back define uma rota que o front nunca chama |
| ✗ medida divergente | campo que só existe de um lado, ou com tipo diferente |

**Chamadas lidas no front:** `fetch` (com `method` nas opções, template
literal e concatenação), `axios`/`api`/`cliente`/`client`/`http`
(`.get`, `.post`, …) e `XMLHttpRequest.open`. URLs externas são
ignoradas; `localhost` é aceito e a origem é descartada.

**Rotas lidas no back:** Express/Fastify/Hono (`app.get`, `router.post`,
…), FastAPI (`@app.get`, `@router.post`), Flask (`@app.route` com
`methods=[...]`), Nest (`@Controller` + `@Get`/`@Post`/…), Django
(`path("api/.../<int:id>/")`, método livre) e route handlers do Next
(`app/api/.../route.ts` exportando `GET`/`POST`/…).

**Tipos compartilhados:** `interface`/`type` do TypeScript, modelos
`BaseModel`/`dataclass`/`TypedDict` do Python e `struct` do Go com tag
`json`. Tipos são traduzidos para uma medida comum antes de comparar
(`int`/`float` → `number`, `str` → `string`, `bool` → `boolean`,
`Optional[X]`/`X | null` → `X`), para o molde não acusar diferença onde
só muda a língua. Parâmetros de rota também são normalizados:
`:id`, `{id}`, `<int:id>`, `${id}` e `[id]` viram todos `:param`.

O **alinhamento** é a fração das chamadas do front que encontram uma
definição com o mesmo caminho e o mesmo método.

## Como usar

Requer Node 22 ou mais novo. Sem `npm install`, sem build.

```sh
./bin/ara445 demo                 # alinhava o molde de exemplo embutido
./bin/ara445 scan ~/meu-projeto   # alinhava um projeto local (só leitura)
./bin/ara445 scan ~/meu-projeto --json
./bin/ara445 serve                # ateliê em http://127.0.0.1:4450
./bin/ara445 grafico              # imprime assets/grafico.svg
./bin/ara445 help
```

Ou pelos atalhos do `Makefile`: `make demo`, `make scan PASTA=~/meu-projeto`,
`make serve`, `make test`, `make grafico`.

Códigos de saída do `scan`: **0** sem marca de giz de erro, **1** com
costura torta (sem definição, método divergente ou campo divergente —
dá para pendurar no CI do seu projeto), **2** uso incorreto ou pasta
ilegível. Rota sem chamada é só aviso (○) e não derruba o código.

### API local

| Rota | Resposta |
| --- | --- |
| `GET /` | a mesa do ateliê |
| `GET /api/saude` | `{ ok, servico, versao }` |
| `GET /api/exemplo` | relatório do molde de exemplo |
| `GET /api/scan?pasta=<pasta>` | relatório da pasta local |
| `POST /api/scan` com `{ "pasta": "..." }` | idem |

Erros em JSON: **400** pedido torto (sem pasta, pasta inexistente, JSON
inválido), **404** caminho desconhecido, **405** método que não cabe no
molde. Sem CORS: a API só conversa com a própria página.

## O molde de exemplo

A pasta `exemplo/` traz um projeto de propósito desalinhado — front em
`exemplo/front/`, back em `exemplo/back/` — e a prova é determinística:

```text
ARA 445 Costura — molde de exemplo
==================================
Medida: 9 chamada(s) do front · 8 rota(s) do back · 5 arquivo(s) lido(s)
Alinhamento: 66,7% — 6 costura(s) firme(s), 7 marca(s) de giz

Costuras (front → back):
  GET    /api/cupons — ✗ sem definição no back  [front/src/pedidos.ts:16]
  GET    /api/pedidos — ✓ firme  [front/src/pedidos.ts:5]
  POST   /api/pedidos — ✓ firme  [front/src/pedidos.ts:10]
  GET    /api/usuarios — ✓ firme  [front/src/usuarios.ts:3]
  POST   /api/usuarios — ✓ firme  [front/src/usuarios.ts:13]
  DELETE /api/usuarios/:param — ✓ firme  [front/src/usuarios.ts:32]
  GET    /api/usuarios/:param — ✓ firme  [front/src/usuarios.ts:8]
  PATCH  /api/usuarios/:param — ✗ método torto (o back não define PATCH nesse molde)  [front/src/usuarios.ts:23]
  GET    /api/usuarios/:param/favoritos — ✗ sem definição no back  [front/src/usuarios.ts:38]

Moldes dos tipos compartilhados:
  ✓ Pedido — mesma medida dos dois lados
  ✗ Usuario — 3 medida(s) divergente(s)
      apelido: front string · back — falta —
      criadoEm: front — falta — · back string
      idade: front string · back number

Marcas de giz:
  ✗ [rota-sem-definicao] GET /api/cupons — sem molde no back
      o front chama uma rota que nenhuma definição do back cobre (front/src/pedidos.ts:16)
  ✗ [metodo-divergente] PATCH /api/usuarios/:param — método torto
      o front chama com PATCH, mas o back só define DELETE, GET, PUT para esse molde (front/src/usuarios.ts:23)
  ✗ [rota-sem-definicao] GET /api/usuarios/:param/favoritos — sem molde no back
      o front chama uma rota que nenhuma definição do back cobre (front/src/usuarios.ts:38)
  ○ [rota-sem-chamada] GET /api/relatorios — retalho esquecido
      o back define a rota, mas nenhuma chamada do front a usa (back/src/rotas.ts:18)
  ✗ [campo-divergente] Usuario.apelido — medida divergente
      campo apelido (string) existe no molde do front e não no do back (front/src/tipos.ts:1)
  ✗ [campo-divergente] Usuario.criadoEm — medida divergente
      campo criadoEm (string) existe no molde do back e não no do front (front/src/tipos.ts:1)
  ✗ [campo-divergente] Usuario.idade — medida divergente
      campo idade: front espera string, back entrega number (front/src/tipos.ts:1)
```

Valores-âncora: **9 chamadas, 8 rotas definidas, 6 costuras firmes,
2 sem definição, 1 método torto, 1 sem chamada, 2 tipos comparados,
3 campos divergentes, 7 marcas de giz, alinhamento de 66,7%**.

![Gráfico do ARA 445 Costura](assets/grafico.svg)

O gráfico acima é gerado pelo próprio programa (`bin/ara445 grafico`) e
confere byte a byte com `assets/grafico.svg` — o CI reprova se divergir.

## Estrutura

```text
bin/ara445              lançador (sh → node src/main.ts)
src/costura.ts          núcleo: leitura de chamadas, rotas e tipos; a prova
src/pagina.ts           a mesa do ateliê (HTML/CSS/JS, fontes do sistema)
src/servidor.ts         servidor local 127.0.0.1:4450 e API JSON
src/grafico.ts          SVG determinístico do exemplo
src/main.ts             CLI demo/scan/serve/grafico/help
exemplo/front, exemplo/back
                        projeto desalinhado de propósito (valores-âncora)
tests/                  testes com node:test (núcleo, servidor, gráfico)
tools/gerar_assets.py   gera print.png e demo.gif (Pillow, 820×460)
assets/                 demo.gif · print.png · logo.svg · grafico.svg
```

## Privacidade

- **100% local.** Nenhuma chamada de rede externa, nenhuma telemetria,
  nenhum CDN. O servidor escuta só em `127.0.0.1:4450`.
- **Só leitura.** A varredura lê os arquivos-fonte da pasta indicada e
  não escreve, não executa e não altera nada no projeto analisado.
- A varredura ignora `node_modules`, `.git`, `dist`, `build`, pastas
  ocultas e afins, com teto de 2.000 arquivos de até 512 KB cada.
- O relatório cita caminhos relativos e números de linha — confira antes
  de colar a saída num lugar público, como faria com qualquer log local.

## Limitações

- A leitura é **textual** (expressões regulares sobre o código-fonte),
  não um compilador: rotas montadas dinamicamente (`app.get(base + "/x")`,
  variáveis, constantes importadas de outro arquivo) não são vistas, e
  um `fetch` com URL vinda de variável também não.
- Prefixos de montagem não são resolvidos: se o back faz
  `app.use("/api", router)` e define `router.get("/usuarios")`, o molde
  lido é `/usuarios`, sem o `/api` — defina as rotas com o caminho
  completo ou ajuste a leitura.
- Tipos só são comparados quando têm **o mesmo nome** dos dois lados e o
  lado é reconhecível pelo caminho (`front/`, `back/`, `client/`,
  `server/`, `api/`, …) ou pelo conteúdo do arquivo. Herança de
  interfaces (`extends`) não é expandida.
- O corpo das respostas e dos pedidos (JSON de verdade) não é conferido
  — só rotas, métodos e os moldes de tipo declarados.
- GraphQL, gRPC e WebSocket ficam fora desta versão do molde.

## Testes

```sh
node --test tests/*.test.ts   # ou: make test
```

A suíte cobre a normalização de rotas e tipos, a leitura de chamadas e
definições em cada framework, os valores-âncora do exemplo, a API
200/400/404/405 em porta efêmera e o gráfico byte a byte. O CI roda em
`ubuntu-24.04` com Node 22.

## Licença

MIT © 2026 allyxzs — veja [LICENSE](LICENSE).
