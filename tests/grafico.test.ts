// grafico.test.ts — o SVG gerado confere byte a byte com o asset.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { analisarPasta } from "../src/costura.ts";
import { gerarGrafico } from "../src/grafico.ts";
import { PASTA_EXEMPLO } from "../src/servidor.ts";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");

test("grafico do exemplo é determinístico e igual ao asset", () => {
  const svg = gerarGrafico(analisarPasta(PASTA_EXEMPLO));
  assert.equal(svg, gerarGrafico(analisarPasta(PASTA_EXEMPLO)));
  assert.equal(svg, readFileSync(join(RAIZ, "assets", "grafico.svg"), "utf8"));
  assert.match(svg, /ARA 445 · Costura/);
  assert.match(svg, /66,7%/);
  assert.match(svg, /9 chamadas · 8 rotas definidas/);
});
