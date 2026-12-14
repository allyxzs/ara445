// servidor.ts — a mesa do ateliê servida só em 127.0.0.1:4450.
//
//   GET  /              a página do ateliê
//   GET  /api/saude     { ok, servico, versao }
//   GET  /api/exemplo   relatório do molde de exemplo embutido
//   GET  /api/scan?pasta=<pasta local>
//   POST /api/scan      { "pasta": "<pasta local>" }
//
// Erros em JSON: 400 pedido torto, 404 caminho desconhecido,
// 405 método que não cabe no molde. Sem CORS, sem rede externa,
// e a varredura é só leitura.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { analisarPasta } from "./costura.ts";
import { paginaHtml } from "./pagina.ts";

export const PORTA_PADRAO = 4450;
export const VERSAO = "1.0.0";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
export const PASTA_EXEMPLO = join(RAIZ, "exemplo");

function enviarJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "x-content-type-options": "nosniff",
    "cache-control": "no-store",
  });
  res.end(corpo);
}

function erroJson(res: ServerResponse, status: number, mensagem: string): void {
  enviarJson(res, status, { erro: mensagem });
}

function lerCorpo(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let corpo = "";
    req.on("data", (pedaco: Buffer) => {
      corpo += pedaco.toString("utf8");
      if (corpo.length > 16384) {
        reject(new Error("corpo grande demais para o molde"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(corpo));
    req.on("error", reject);
  });
}

function escanear(res: ServerResponse, pasta: unknown): void {
  if (typeof pasta !== "string" || pasta.trim() === "") {
    erroJson(res, 400, "informe a pasta local no campo pasta");
    return;
  }
  try {
    enviarJson(res, 200, analisarPasta(pasta.trim()));
  } catch {
    erroJson(res, 400, `pasta ilegível ou inexistente: ${pasta.trim()}`);
  }
}

export function criarServidor(): Server {
  return createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const caminho = url.pathname;
    const metodo = req.method ?? "GET";

    if (caminho === "/") {
      if (metodo !== "GET") return erroJson(res, 405, "a mesa só aceita GET");
      res.writeHead(200, {
        "content-type": "text/html; charset=utf-8",
        "x-content-type-options": "nosniff",
        "cache-control": "no-store",
      });
      res.end(paginaHtml());
      return;
    }

    if (caminho === "/api/saude") {
      if (metodo !== "GET") return erroJson(res, 405, "use GET em /api/saude");
      return enviarJson(res, 200, {
        ok: true,
        servico: "ara445-costura",
        versao: VERSAO,
      });
    }

    if (caminho === "/api/exemplo") {
      if (metodo !== "GET") return erroJson(res, 405, "use GET em /api/exemplo");
      return enviarJson(res, 200, analisarPasta(PASTA_EXEMPLO));
    }

    if (caminho === "/api/scan") {
      if (metodo === "GET") {
        return escanear(res, url.searchParams.get("pasta"));
      }
      if (metodo === "POST") {
        lerCorpo(req)
          .then((corpo) => {
            let dados: unknown;
            try {
              dados = JSON.parse(corpo);
            } catch {
              return erroJson(res, 400, "JSON inválido no corpo do pedido");
            }
            const pasta =
              dados !== null && typeof dados === "object"
                ? (dados as Record<string, unknown>).pasta
                : undefined;
            escanear(res, pasta);
          })
          .catch((e: Error) => erroJson(res, 400, e.message));
        return;
      }
      return erroJson(res, 405, "use GET ou POST em /api/scan");
    }

    return erroJson(res, 404, `caminho desconhecido no ateliê: ${caminho}`);
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 445 Costura na mesa: http://127.0.0.1:${porta}`);
    console.log("Front e back, na mesma medida. Ctrl+C para fechar o ateliê.");
  });
  return servidor;
}
