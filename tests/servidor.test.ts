// servidor.test.ts — API JSON 200/400/404/405 em porta efêmera local.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { criarServidor, PASTA_EXEMPLO } from "../src/servidor.ts";

let servidor: Server;
let base = "";

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address() as AddressInfo;
  base = `http://127.0.0.1:${endereco.port}`;
});

after(async () => {
  await new Promise<void>((resolve) => servidor.close(() => resolve()));
});

test("GET / entrega a mesa do ateliê", async () => {
  const r = await fetch(base + "/");
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /<html lang="pt-BR">/);
  assert.match(html, /<title>ARA 445 Costura/);
  assert.match(html, /Front e back, na mesma medida/);
  assert.match(html, /Retalho do front/);
  assert.match(html, /Retalho do back/);
  assert.match(html, /Marcas de giz/);
  assert.match(html, /fita/);
  assert.doesNotMatch(html, /https?:\/\/cdn/);
  assert.doesNotMatch(html, /<link[^>]+href="http/);
});

test("GET /api/saude responde 200", async () => {
  const r = await fetch(base + "/api/saude");
  assert.equal(r.status, 200);
  const dados = await r.json();
  assert.equal(dados.ok, true);
  assert.equal(dados.servico, "ara445-costura");
});

test("GET /api/exemplo traz os valores-âncora", async () => {
  const r = await fetch(base + "/api/exemplo");
  assert.equal(r.status, 200);
  const dados = await r.json();
  assert.equal(dados.resumo.chamadas, 9);
  assert.equal(dados.resumo.definidas, 8);
  assert.equal(dados.resumo.costurasFirmes, 6);
  assert.equal(dados.resumo.achados, 7);
  assert.equal(dados.resumo.alinhamento, 66.7);
});

test("POST /api/scan alinhava a pasta do exemplo", async () => {
  const r = await fetch(base + "/api/scan", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ pasta: PASTA_EXEMPLO }),
  });
  assert.equal(r.status, 200);
  const dados = await r.json();
  assert.equal(dados.resumo.camposDivergentes, 3);
});

test("GET /api/scan?pasta= também alinhava", async () => {
  const r = await fetch(
    base + "/api/scan?pasta=" + encodeURIComponent(PASTA_EXEMPLO),
  );
  assert.equal(r.status, 200);
  assert.equal((await r.json()).resumo.chamadas, 9);
});

test("scan sem pasta, com pasta inexistente ou JSON torto é 400", async () => {
  assert.equal((await fetch(base + "/api/scan")).status, 400);
  const inexistente = await fetch(base + "/api/scan", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ pasta: "/nao/existe/este/molde" }),
  });
  assert.equal(inexistente.status, 400);
  assert.ok((await inexistente.json()).erro);
  const torto = await fetch(base + "/api/scan", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{isto nao e json",
  });
  assert.equal(torto.status, 400);
});

test("caminho desconhecido é 404 e método errado é 405", async () => {
  const naoAchou = await fetch(base + "/api/tesoura");
  assert.equal(naoAchou.status, 404);
  assert.ok((await naoAchou.json()).erro);
  assert.equal(
    (await fetch(base + "/api/exemplo", { method: "DELETE" })).status,
    405,
  );
  assert.equal(
    (await fetch(base + "/api/scan", { method: "PUT" })).status,
    405,
  );
  assert.equal((await fetch(base + "/", { method: "POST" })).status, 405);
});
