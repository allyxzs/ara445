// costura.test.ts — moldes, chamadas, definições e a prova do exemplo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import {
  analisarArquivos,
  analisarPasta,
  extrairChamadas,
  extrairDefinicoes,
  extrairTipos,
  normalizarRota,
  normalizarTipo,
  rotasCompativeis,
} from "../src/costura.ts";
import { PASTA_EXEMPLO } from "../src/servidor.ts";

test("normalizarRota põe todo parâmetro na mesma medida", () => {
  assert.equal(normalizarRota("/api/usuarios/:id"), "/api/usuarios/:param");
  assert.equal(normalizarRota("/api/usuarios/{id}"), "/api/usuarios/:param");
  assert.equal(normalizarRota("/api/usuarios/<int:id>"), "/api/usuarios/:param");
  assert.equal(normalizarRota("/api/usuarios/${id}"), "/api/usuarios/:param");
  assert.equal(normalizarRota("/api/usuarios/[id]/"), "/api/usuarios/:param");
  assert.equal(normalizarRota("api/pedidos?pagina=2"), "/api/pedidos");
  assert.equal(
    normalizarRota("http://localhost:3000/api/pedidos"),
    "/api/pedidos",
  );
});

test("rotasCompativeis casa parâmetros e rejeita medidas diferentes", () => {
  assert.equal(rotasCompativeis("/api/usuarios/:param", "/api/usuarios/42"), true);
  assert.equal(rotasCompativeis("/api/usuarios", "/api/usuarios/:param"), false);
  assert.equal(rotasCompativeis("/api/*", "/api/a/b"), true);
  assert.equal(rotasCompativeis("/api/pedidos", "/api/cupons"), false);
});

test("extrairChamadas lê fetch com método, axios e ignora rede externa", () => {
  const texto = [
    'await fetch("/api/a");',
    'await fetch("/api/b", { method: "POST", body: "{}" });',
    "await axios.delete(`/api/c/${id}`);",
    'await fetch("https://exemplo.com/api/fora");',
    'await fetch("/api/d/" + id);',
  ].join("\n");
  const chamadas = extrairChamadas(texto, "front/src/x.ts");
  assert.deepEqual(
    chamadas.map((c) => `${c.metodo} ${c.normalizada}`),
    ["GET /api/a", "POST /api/b", "DELETE /api/c/:param", "GET /api/d/:param"],
  );
});

test("o método de um fetch não vaza para o fetch vizinho", () => {
  const texto = [
    'await fetch(`/api/usuarios/${id}`);',
    'await fetch("/api/usuarios", { method: "POST" });',
  ].join("\n");
  const chamadas = extrairChamadas(texto, "front/src/x.ts");
  assert.deepEqual(chamadas.map((c) => c.metodo), ["GET", "POST"]);
});

test("extrairDefinicoes lê Express, FastAPI, Flask, Nest, Django e Next", () => {
  const express = extrairDefinicoes(
    'app.get("/api/a", h);\nrouter.post("/api/b/:id", h);',
    "back/src/rotas.ts",
  );
  assert.deepEqual(
    express.map((d) => `${d.metodo} ${d.normalizada}`),
    ["GET /api/a", "POST /api/b/:param"],
  );

  const python = extrairDefinicoes(
    [
      '@app.get("/api/a")',
      "def a(): ...",
      '@app.route("/api/b", methods=["GET", "PUT"])',
      "def b(): ...",
      '@bp.route("/api/c")',
      "def c(): ...",
    ].join("\n"),
    "back/app.py",
  );
  assert.deepEqual(
    python.map((d) => `${d.metodo} ${d.normalizada}`),
    ["GET /api/a", "GET /api/b", "PUT /api/b", "GET /api/c"],
  );

  const nest = extrairDefinicoes(
    "@Controller('api/gatos')\nclass Gatos { @Get(':id') um() {} @Post() criar() {} }",
    "back/src/gatos.controller.ts",
  );
  assert.deepEqual(
    nest.map((d) => `${d.metodo} ${d.normalizada}`),
    ["GET /api/gatos/:param", "POST /api/gatos"],
  );

  const django = extrairDefinicoes(
    'path("api/livros/<int:id>/", views.livro)',
    "back/urls.py",
  );
  assert.deepEqual(
    django.map((d) => `${d.metodo} ${d.normalizada}`),
    ["* /api/livros/:param"],
  );

  const next = extrairDefinicoes(
    "export async function GET() {}\nexport const POST = () => {};",
    "app/api/usuarios/[id]/route.ts",
  );
  assert.deepEqual(
    next.map((d) => `${d.metodo} ${d.normalizada}`),
    ["GET /api/usuarios/:param", "POST /api/usuarios/:param"],
  );
});

test("extrairTipos lê interface TS, BaseModel Python e struct Go", () => {
  const ts = extrairTipos(
    "export interface Usuario {\n  id: number;\n  apelido?: string;\n}",
    "front/src/tipos.ts",
    "front",
  );
  assert.equal(ts[0]?.nome, "Usuario");
  assert.deepEqual(ts[0]?.campos, [
    { nome: "id", tipo: "number", opcional: false },
    { nome: "apelido", tipo: "string", opcional: true },
  ]);

  const py = extrairTipos(
    "class Usuario(BaseModel):\n    id: int\n    nome: str\n    idade: Optional[int] = None\n",
    "back/modelos.py",
    "back",
  );
  assert.deepEqual(
    py[0]?.campos.map((c) => `${c.nome}:${c.tipo}`),
    ["id:number", "nome:string", "idade:number"],
  );

  const go = extrairTipos(
    'type Usuario struct {\n\tID int `json:"id"`\n\tNome string `json:"nome"`\n}',
    "back/modelo.go",
    "back",
  );
  assert.deepEqual(
    go[0]?.campos.map((c) => `${c.nome}:${c.tipo}`),
    ["id:number", "nome:string"],
  );
});

test("normalizarTipo traduz as medidas entre línguas", () => {
  assert.equal(normalizarTipo("int"), "number");
  assert.equal(normalizarTipo("str"), "string");
  assert.equal(normalizarTipo("bool"), "boolean");
  assert.equal(normalizarTipo("string | null"), "string");
  assert.equal(normalizarTipo("Array<number>"), "number[]");
  assert.equal(normalizarTipo("Optional[str]"), "string");
});

test("analisarArquivos marca método torto sem contar retalho esquecido duas vezes", () => {
  const relatorio = analisarArquivos([
    { caminho: "front/src/a.ts", texto: 'fetch("/api/x", { method: "PATCH" });' },
    { caminho: "back/src/b.ts", texto: 'app.put("/api/x", h);' },
  ]);
  assert.equal(relatorio.resumo.metodosDivergentes, 1);
  assert.equal(relatorio.resumo.rotasSemChamada, 0);
  assert.equal(relatorio.resumo.alinhamento, 0);
});

test("projeto alinhado não ganha marca de giz", () => {
  const relatorio = analisarArquivos([
    {
      caminho: "front/src/a.ts",
      texto:
        'fetch("/api/x");\ninterface Item { id: number; nome: string; }',
    },
    {
      caminho: "back/src/b.ts",
      texto:
        'app.get("/api/x", h);\ninterface Item { id: number; nome: string; }',
    },
  ]);
  assert.equal(relatorio.resumo.alinhamento, 100);
  assert.equal(relatorio.achados.length, 0);
  assert.equal(relatorio.tipos[0]?.divergencias.length, 0);
});

test("exemplo embutido reproduz os valores-âncora", () => {
  const relatorio = analisarPasta(PASTA_EXEMPLO);
  assert.deepEqual(relatorio.resumo, {
    arquivos: 5,
    chamadas: 9,
    definidas: 8,
    costurasFirmes: 6,
    metodosDivergentes: 1,
    rotasSemDefinicao: 2,
    rotasSemChamada: 1,
    tiposComparados: 2,
    camposDivergentes: 3,
    achados: 7,
    alinhamento: 66.7,
  });
  const titulos = relatorio.achados.map((a) => a.titulo);
  assert.ok(titulos.some((t) => t.includes("GET /api/cupons")));
  assert.ok(titulos.some((t) => t.includes("PATCH /api/usuarios/:param")));
  assert.ok(titulos.some((t) => t.includes("GET /api/relatorios")));
  assert.ok(titulos.some((t) => t.includes("Usuario.idade")));
  const usuario = relatorio.tipos.find((t) => t.nome === "Usuario");
  assert.deepEqual(
    usuario?.divergencias.map((d) => `${d.campo}:${d.tipo}`),
    ["apelido:so-no-front", "criadoEm:so-no-back", "idade:tipo-divergente"],
  );
  const pedido = relatorio.tipos.find((t) => t.nome === "Pedido");
  assert.equal(pedido?.divergencias.length, 0);
});

test("varredura ignora node_modules e pastas ocultas", () => {
  const relatorio = analisarPasta(join(PASTA_EXEMPLO, "..", "exemplo"));
  assert.equal(relatorio.resumo.arquivos, 5);
});
