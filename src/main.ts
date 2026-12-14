// main.ts — CLI do ARA 445 Costura.
//
//   bin/ara445 demo            alinhava o molde de exemplo embutido
//   bin/ara445 scan <pasta>    alinhava um projeto local (só leitura)
//   bin/ara445 serve [porta]   ateliê web em 127.0.0.1:4450
//   bin/ara445 grafico         imprime assets/grafico.svg (determinístico)
//   bin/ara445 help            esta ajuda
//
// Tudo local: nenhum arquivo analisado sai da máquina.

import { writeFileSync } from "node:fs";
import { analisarPasta } from "./costura.ts";
import type { Relatorio } from "./costura.ts";
import { gerarGrafico } from "./grafico.ts";
import { PASTA_EXEMPLO, PORTA_PADRAO, VERSAO, servir } from "./servidor.ts";

const AJUDA = `ARA 445 · Costura ${VERSAO}
Front e back, na mesma medida.

Detector local de inconsistências entre front e back, em TypeScript
(Node 22+, zero dependências): lê os arquivos do projeto — só lê — e
confere as rotas que o front chama (fetch, axios, cliente HTTP) contra
as rotas que o back define (Express/Fastify, FastAPI, Flask, Nest,
Django, route handlers do Next), os métodos HTTP de cada costura e os
campos dos tipos compartilhados (interface/type, Pydantic, struct Go).
Nada é executado, nada é escrito nos arquivos analisados e nada é
enviado a serviço nenhum.

Uso:
  bin/ara445 demo              alinhava o molde de exemplo embutido
  bin/ara445 scan <pasta>      alinhava o projeto na pasta (recursivo)
  bin/ara445 scan <pasta> --json
                               o mesmo, em JSON
  bin/ara445 serve [porta]     ateliê web em http://127.0.0.1:${PORTA_PADRAO}
  bin/ara445 grafico [arquivo] imprime (ou grava) o SVG determinístico
  bin/ara445 help              esta ajuda
  bin/ara445 --version         versão

Códigos de saída do scan: 0 sem marcas de giz de erro,
1 com costura torta (sem definição, método divergente ou campo
divergente), 2 uso incorreto ou pasta ilegível.
`;

export function formatarRelatorio(relatorio: Relatorio, titulo: string): string {
  const r = relatorio.resumo;
  const linhas: string[] = [];
  linhas.push(titulo);
  linhas.push("=".repeat(titulo.length));
  linhas.push(
    `Medida: ${r.chamadas} chamada(s) do front · ${r.definidas} rota(s) do back · ` +
      `${r.arquivos} arquivo(s) lido(s)`,
  );
  linhas.push(
    `Alinhamento: ${String(r.alinhamento).replace(".", ",")}% — ` +
      `${r.costurasFirmes} costura(s) firme(s), ${r.achados} marca(s) de giz`,
  );
  linhas.push("");
  linhas.push("Costuras (front → back):");
  if (relatorio.costuras.length === 0) {
    linhas.push("  (nenhuma chamada encontrada para alinhavar)");
  }
  for (const costura of relatorio.costuras) {
    const marca =
      costura.estado === "firme"
        ? "✓ firme"
        : costura.estado === "metodo-divergente"
          ? `✗ método torto (o back não define ${costura.metodo} nesse molde)`
          : "✗ sem definição no back";
    linhas.push(
      `  ${costura.metodo.padEnd(6)} ${costura.rota} — ${marca}` +
        `  [${costura.chamada.arquivo}:${costura.chamada.linha}]`,
    );
  }
  linhas.push("");
  linhas.push("Moldes dos tipos compartilhados:");
  if (relatorio.tipos.length === 0) {
    linhas.push("  (nenhum tipo com o mesmo nome dos dois lados)");
  }
  for (const tipo of relatorio.tipos) {
    if (tipo.divergencias.length === 0) {
      linhas.push(`  ✓ ${tipo.nome} — mesma medida dos dois lados`);
    } else {
      linhas.push(`  ✗ ${tipo.nome} — ${tipo.divergencias.length} medida(s) divergente(s)`);
      for (const d of tipo.divergencias) {
        linhas.push(
          `      ${d.campo}: front ${d.front ?? "— falta —"} · back ${d.back ?? "— falta —"}`,
        );
      }
    }
  }
  linhas.push("");
  linhas.push("Marcas de giz:");
  if (relatorio.achados.length === 0) {
    linhas.push("  Nenhuma — a peça vestiu de primeira. ✓");
  }
  for (const achado of relatorio.achados) {
    const sinal = achado.gravidade === "erro" ? "✗" : "○";
    linhas.push(`  ${sinal} [${achado.tipo}] ${achado.titulo}`);
    linhas.push(`      ${achado.detalhe} (${achado.arquivo}:${achado.linha})`);
  }
  return linhas.join("\n") + "\n";
}

function principal(argv: string[]): number {
  const [comando, ...resto] = argv;
  if (
    comando === undefined ||
    comando === "help" ||
    comando === "--help" ||
    comando === "-h"
  ) {
    process.stdout.write(AJUDA);
    return 0;
  }
  if (comando === "--version" || comando === "-v") {
    console.log(`ara445-costura ${VERSAO}`);
    return 0;
  }
  if (comando === "demo") {
    const relatorio = analisarPasta(PASTA_EXEMPLO);
    process.stdout.write(
      formatarRelatorio(relatorio, "ARA 445 Costura — molde de exemplo"),
    );
    return 0;
  }
  if (comando === "scan") {
    const json = resto.includes("--json");
    const pasta = resto.find((a) => !a.startsWith("--"));
    if (!pasta) {
      console.error("uso: bin/ara445 scan <pasta> [--json]");
      return 2;
    }
    let relatorio: Relatorio;
    try {
      relatorio = analisarPasta(pasta);
    } catch {
      console.error(`pasta ilegível ou inexistente: ${pasta}`);
      return 2;
    }
    if (json) {
      console.log(JSON.stringify(relatorio, null, 2));
    } else {
      process.stdout.write(
        formatarRelatorio(relatorio, `ARA 445 Costura — ${pasta}`),
      );
    }
    return relatorio.achados.some((a) => a.gravidade === "erro") ? 1 : 0;
  }
  if (comando === "grafico") {
    const svg = gerarGrafico(analisarPasta(PASTA_EXEMPLO));
    const destino = resto.find((a) => !a.startsWith("--"));
    if (destino) writeFileSync(destino, svg);
    else process.stdout.write(svg);
    return 0;
  }
  if (comando === "serve") {
    const porta = resto[0] ? Number(resto[0]) : PORTA_PADRAO;
    if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
      console.error(`porta inválida: ${resto[0]}`);
      return 2;
    }
    servir(porta);
    return 0;
  }
  console.error(`comando desconhecido: ${comando}\n`);
  process.stderr.write(AJUDA);
  return 2;
}

process.exitCode = principal(process.argv.slice(2));
